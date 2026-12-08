(function () {
  'use strict';

  const DB_NAME = 'AditiBoutiqueDB';
  const DB_VERSION = 1;

  const SEED_PRODUCTS = [];

  const DEFAULT_CART = [];

  let dbInstance = null;

  function openDatabase() {
    return new Promise((resolve, reject) => {
      if (dbInstance) {
        resolve(dbInstance);
        return;
      }
      if (!('indexedDB' in window)) {
        reject(new Error('IndexedDB unavailable'));
        return;
      }

      const request = window.indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = event.target.result;

        if (!db.objectStoreNames.contains('products')) {
          const productStore = db.createObjectStore('products', { keyPath: 'id' });
          productStore.createIndex('category', 'category', { unique: false });
          productStore.createIndex('gender', 'gender', { unique: false });
        }
        if (!db.objectStoreNames.contains('cart')) {
          db.createObjectStore('cart', { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains('orders')) {
          const orderStore = db.createObjectStore('orders', { keyPath: 'orderId' });
          orderStore.createIndex('createdAt', 'createdAt', { unique: false });
        }
        if (!db.objectStoreNames.contains('customers')) {
          db.createObjectStore('customers', { keyPath: 'email' });
        }
        if (!db.objectStoreNames.contains('newsletter')) {
          db.createObjectStore('newsletter', { keyPath: 'email' });
        }
        if (!db.objectStoreNames.contains('preferences')) {
          db.createObjectStore('preferences', { keyPath: 'key' });
        }
      };

      request.onsuccess = (event) => {
        dbInstance = event.target.result;
        resolve(dbInstance);
      };

      request.onerror = () => reject(request.error);
    });
  }

  function runStore(storeName, mode, callback) {
    return openDatabase().then(
      (db) =>
        new Promise((resolve, reject) => {
          const tx = db.transaction(storeName, mode);
          const store = tx.objectStore(storeName);
          const req = callback(store);
          tx.oncomplete = () => resolve(req && req.result !== undefined ? req.result : undefined);
          tx.onerror = () => reject(tx.error);
        })
    );
  }

  function getAll(storeName) {
    return runStore(storeName, 'readonly', (store) => store.getAll());
  }

  function putItem(storeName, item) {
    return runStore(storeName, 'readwrite', (store) => store.put(item));
  }

  function clearAndPutAll(storeName, items) {
    return openDatabase().then(
      (db) =>
        new Promise((resolve, reject) => {
          const tx = db.transaction(storeName, 'readwrite');
          const store = tx.objectStore(storeName);
          store.clear();
          items.forEach((item) => store.put(item));
          tx.oncomplete = () => resolve(items);
          tx.onerror = () => reject(tx.error);
        })
    );
  }

  // LocalStorage fallback helpers
  function lsGet(key, fallback) {
    try {
      const raw = window.localStorage.getItem(`ab_${key}`);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function lsSet(key, val) {
    try {
      window.localStorage.setItem(`ab_${key}`, JSON.stringify(val));
    } catch {
      // Ignore storage quota errors
    }
  }

  function isHttpOrigin() {
    return window.location.protocol === 'http:' || window.location.protocol === 'https:';
  }

  async function apiFetch(endpoint, options = {}) {
    if (!isHttpOrigin()) throw new Error('Offline/file mode');
    const res = await fetch(endpoint, {
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options,
    });
    const data = await res.json();
    return { status: res.status, ok: res.ok, data };
  }

  const AditiDB = {
    async init() {
      try {
        const existingProducts = await getAll('products');
        if (!existingProducts || existingProducts.length === 0) {
          await clearAndPutAll('products', SEED_PRODUCTS);
        }

        const prefs = await getAll('preferences');
        const hasInitializedCart = prefs.some((p) => p.key === 'cartInitialized');
        if (!hasInitializedCart) {
          await clearAndPutAll('cart', DEFAULT_CART);
          await putItem('preferences', { key: 'cartInitialized', value: true });
        }
        return { engine: 'IndexedDB', ready: true };
      } catch {
        if (!lsGet('products', null)) lsSet('products', SEED_PRODUCTS);
        if (!lsGet('cartInitialized', false)) {
          lsSet('cart', DEFAULT_CART);
          lsSet('cartInitialized', true);
        }
        return { engine: 'localStorage', ready: true };
      }
    },

    async getSettings() {
      try {
        const res = await apiFetch('/api/settings');
        if (res.ok && res.data.settings) return res.data.settings;
      } catch {}
      return null;
    },

    async getProducts() {
      try {
        const res = await apiFetch('/api/products');
        if (res.ok && Array.isArray(res.data.products)) return res.data.products;
      } catch {}
      try {
        const items = await getAll('products');
        return items.length ? items : SEED_PRODUCTS;
      } catch {
        return lsGet('products', SEED_PRODUCTS);
      }
    },

    async getCart(productsList) {
      const catalog = productsList || SEED_PRODUCTS;
      let rawCart = null;
      try {
        const res = await apiFetch('/api/cart');
        if (res.ok && Array.isArray(res.data.cart)) rawCart = res.data.cart;
      } catch {}
      if (!rawCart) {
        try {
          rawCart = await getAll('cart');
        } catch {
          rawCart = lsGet('cart', DEFAULT_CART);
        }
      }
      return rawCart
        .map((entry) => {
          const product = catalog.find((p) => p.id === entry.productId);
          return product ? { key: entry.key, product, size: entry.size, color: entry.color, qty: entry.qty } : null;
        })
        .filter(Boolean);
    },

    async saveCart(cartItems) {
      const serialized = cartItems.map((item) => ({
        key: item.key,
        productId: item.product.id,
        size: item.size,
        color: item.color,
        qty: item.qty,
      }));
      try {
        await apiFetch('/api/cart', { method: 'PUT', body: JSON.stringify({ cart: serialized }) });
      } catch {}
      try {
        await clearAndPutAll('cart', serialized);
      } catch {
        lsSet('cart', serialized);
      }
    },

    async createOrder({ items, subtotalUSD, currency = 'INR', customerEmail = null, customerPhone = null, customerName = null }) {
      const serializedItems = items.map((i) => ({
        productId: i.product.id,
        title: i.product.title,
        size: i.size,
        color: i.color,
        qty: i.qty,
        unitPriceUSD: i.product.price,
      }));
      try {
        const res = await apiFetch('/api/orders', {
          method: 'POST',
          body: JSON.stringify({ items: serializedItems, subtotalUSD, currency, customerEmail, customerPhone, customerName }),
        });
        if (res.ok && res.data.order) {
          try { await clearAndPutAll('cart', []); } catch {}
          return res.data.order;
        }
      } catch {}
      const orderId = `AB-${Math.floor(100000 + Math.random() * 900000)}`;
      const order = {
        orderId,
        createdAt: new Date().toISOString(),
        customerEmail,
        customerPhone,
        customerName,
        currency,
        subtotalUSD,
        status: 'Pending Confirmation',
        items: serializedItems,
      };
      try {
        await putItem('orders', order);
        await clearAndPutAll('cart', []);
      } catch {
        const orders = lsGet('orders', []);
        orders.push(order);
        lsSet('orders', orders);
        lsSet('cart', []);
      }
      return order;
    },

    async getOrders() {
      try {
        const res = await apiFetch('/api/orders');
        if (res.ok && Array.isArray(res.data.orders)) return res.data.orders;
      } catch {}
      try {
        return await getAll('orders');
      } catch {
        return lsGet('orders', []);
      }
    },

    async getOrderById(orderId) {
      if (!orderId) return null;
      try {
        const res = await apiFetch(`/api/orders/${encodeURIComponent(orderId)}`);
        if (res.ok && res.data.order) return res.data.order;
      } catch {}
      const list = await this.getOrders();
      return list.find((o) => o.orderId === orderId) || null;
    },

    async subscribeNewsletter(email) {
      try {
        await apiFetch('/api/newsletter', { method: 'POST', body: JSON.stringify({ email }) });
      } catch {}
      const record = { email: email.toLowerCase(), subscribedAt: new Date().toISOString() };
      try {
        await putItem('newsletter', record);
      } catch {
        const list = lsGet('newsletter', []);
        if (!list.some((x) => x.email === record.email)) list.push(record);
        lsSet('newsletter', list);
      }
      return record;
    },

    async getAllCustomers() {
      try {
        return await getAll('customers');
      } catch {
        return lsGet('customers', []);
      }
    },

    async createCustomer({ fullName, email, phone, address, password }) {
      try {
        const res = await apiFetch('/api/customers/register', {
          method: 'POST',
          body: JSON.stringify({ fullName, email, phone, address, password }),
        });
        if (!res.ok) return { ok: false, error: res.data.error || 'Registration failed.' };
        const record = res.data.customer;
        try {
          await putItem('customers', record);
          await putItem('preferences', { key: 'activeCustomer', value: record.email });
        } catch {}
        return { ok: true, customer: record };
      } catch {}

      const normalizedEmail = email.trim().toLowerCase();
      const existingList = await this.getAllCustomers();
      if (existingList.some((c) => c.email === normalizedEmail)) {
        return { ok: false, error: 'An account with this email already exists. Please sign in.' };
      }
      const now = new Date().toISOString();
      const record = {
        customerId: `CL-${Math.floor(10000 + Math.random() * 90000)}`,
        fullName: fullName.trim(),
        email: normalizedEmail,
        phone: phone.trim(),
        address: address.trim(),
        password,
        createdAt: now,
        lastLoginAt: now,
      };
      try {
        await putItem('customers', record);
        await putItem('preferences', { key: 'activeCustomer', value: record.email });
      } catch {
        const list = lsGet('customers', []);
        list.push(record);
        lsSet('customers', list);
        lsSet('pref_activeCustomer', record.email);
      }
      return { ok: true, customer: record };
    },

    async authenticateCustomer(email, password) {
      try {
        const res = await apiFetch('/api/customers/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        if (!res.ok) return { ok: false, error: res.data.error || 'Authentication failed.' };
        const record = res.data.customer;
        try {
          await putItem('customers', record);
          await putItem('preferences', { key: 'activeCustomer', value: record.email });
        } catch {}
        return { ok: true, customer: record };
      } catch {}

      const normalizedEmail = email.trim().toLowerCase();
      const list = await this.getAllCustomers();
      const existing = list.find((c) => c.email === normalizedEmail);
      if (!existing) {
        return { ok: false, error: 'No account found for this email. Please create an account.' };
      }
      if (existing.password && existing.password !== password) {
        return { ok: false, error: 'Incorrect password. Please try again.' };
      }
      existing.lastLoginAt = new Date().toISOString();
      try {
        await putItem('customers', existing);
        await putItem('preferences', { key: 'activeCustomer', value: existing.email });
      } catch {
        const updated = list.map((c) => (c.email === existing.email ? existing : c));
        lsSet('customers', updated);
        lsSet('pref_activeCustomer', existing.email);
      }
      return { ok: true, customer: existing };
    },

    async getActiveCustomer() {
      const activeEmail = await this.getPreference('activeCustomer', null);
      if (!activeEmail) return null;
      const list = await this.getAllCustomers();
      return list.find((c) => c.email === activeEmail) || null;
    },

    async signOutCustomer() {
      await this.setPreference('activeCustomer', null);
    },

    async exportClientsToExcel() {
      if (isHttpOrigin()) {
        try {
          const check = await fetch('/api/health');
          if (check.ok) {
            const link = document.createElement('a');
            link.href = '/api/customers/export';
            link.download = 'Aditi_Boutique_Clients.xlsx';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            return { format: 'xlsx', count: (await this.getAllCustomers()).length };
          }
        } catch {}
      }

      const customers = await this.getAllCustomers();
      const rows = customers.map((c) => ({
        'Customer ID': c.customerId || '',
        'Full Name': c.fullName || '',
        'Email': c.email || '',
        'Phone': c.phone || '',
        'City / Address': c.address || '',
        'Created At': c.createdAt || '',
        'Last Login': c.lastLoginAt || '',
      }));

      if (window.XLSX && window.XLSX.utils && window.XLSX.writeFile) {
        const worksheet = window.XLSX.utils.json_to_sheet(rows);
        worksheet['!cols'] = [
          { wch: 14 },
          { wch: 22 },
          { wch: 28 },
          { wch: 18 },
          { wch: 26 },
          { wch: 24 },
          { wch: 24 },
        ];
        const workbook = window.XLSX.utils.book_new();
        window.XLSX.utils.book_append_sheet(workbook, worksheet, 'Clients');
        window.XLSX.writeFile(workbook, 'Aditi_Boutique_Clients.xlsx');
        return { format: 'xlsx', count: rows.length };
      }

      // Clean CSV fallback if SheetJS CDN is offline
      const headers = ['Customer ID', 'Full Name', 'Email', 'Phone', 'City / Address', 'Created At', 'Last Login'];
      const csvLines = [
        headers.join(','),
        ...rows.map((r) => headers.map((h) => `"${String(r[h] || '').replace(/"/g, '""')}"`).join(',')),
      ];
      const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'Aditi_Boutique_Clients.csv';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      return { format: 'csv', count: rows.length };
    },

    async getPreference(key, fallback = null) {
      try {
        const prefs = await getAll('preferences');
        const found = prefs.find((p) => p.key === key);
        return found ? found.value : fallback;
      } catch {
        return lsGet(`pref_${key}`, fallback);
      }
    },

    async setPreference(key, value) {
      try {
        await putItem('preferences', { key, value });
      } catch {
        lsSet(`pref_${key}`, value);
      }
    },
  };

  window.AditiDB = AditiDB;
})();
