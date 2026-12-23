const ADMIN_TOKEN_KEY = 'ab_admin_token';

export function getAdminToken() {
  try {
    return localStorage.getItem(ADMIN_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setAdminToken(token) {
  try {
    if (token) localStorage.setItem(ADMIN_TOKEN_KEY, token);
    else localStorage.removeItem(ADMIN_TOKEN_KEY);
  } catch {}
}

async function apiFetch(url, options = {}) {
  const token = getAdminToken();
  const res = await fetch(url, {
    cache: 'no-store',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  adminStatus: () => apiFetch('/api/admin/status'),
  adminLogin: (username, password) =>
    apiFetch('/api/admin/login', { method: 'POST', body: JSON.stringify({ username, password }) }),
  adminRegister: (payload) =>
    apiFetch('/api/admin/register', { method: 'POST', body: JSON.stringify(payload) }),
  adminForgotPassword: (payload) =>
    apiFetch('/api/admin/forgot-password', { method: 'POST', body: JSON.stringify(payload) }),
  adminVerify: () => apiFetch('/api/admin/verify'),
  adminChangePassword: (currentPassword, newPassword) =>
    apiFetch('/api/admin/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    }),
  getProducts: () => apiFetch('/api/products').then((d) => d.products || []),
  createProduct: (payload) => apiFetch('/api/products', { method: 'POST', body: JSON.stringify(payload) }),
  updateProduct: (id, payload) => apiFetch(`/api/products/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteProduct: (id) => apiFetch(`/api/products/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  getSettings: () => apiFetch('/api/settings').then((d) => d.settings || {}),
  saveSettings: (payload) => apiFetch('/api/settings', { method: 'PUT', body: JSON.stringify(payload) }),

  getCart: (products) =>
    apiFetch('/api/cart').then((d) =>
      (d.cart || [])
        .map((item) => {
          const product = products.find((p) => p.id === item.productId);
          return product ? { ...item, product } : null;
        })
        .filter(Boolean)
    ),
  saveCart: (cart) => {
    const serialized = cart.map((i) => ({
      key: i.key,
      productId: i.product.id,
      size: i.size,
      color: i.color,
      qty: i.qty,
    }));
    return apiFetch('/api/cart', { method: 'PUT', body: JSON.stringify({ cart: serialized }) });
  },

  getCustomers: () => apiFetch('/api/customers').then((d) => d.customers || []),
  registerCustomer: (payload) => apiFetch('/api/customers/register', { method: 'POST', body: JSON.stringify(payload) }),
  loginCustomer: (payload) => apiFetch('/api/customers/login', { method: 'POST', body: JSON.stringify(payload) }),

  getOrders: () => apiFetch('/api/orders').then((d) => d.orders || []),
  getOrderById: (orderId) => apiFetch(`/api/orders/${encodeURIComponent(orderId)}`).then((d) => d.order),
  createOrder: (payload) => apiFetch('/api/orders', { method: 'POST', body: JSON.stringify(payload) }).then((d) => d.order),
  updateOrderStatus: (orderId, status) =>
    apiFetch(`/api/orders/${encodeURIComponent(orderId)}`, { method: 'PATCH', body: JSON.stringify({ status }) }),

  getUploads: () => apiFetch('/api/uploads').then((d) => d.uploads || []),
  uploadImage: (filename, dataUrl) => apiFetch('/api/upload', { method: 'POST', body: JSON.stringify({ filename, dataUrl }) }),
  deleteUpload: (url) => apiFetch('/api/upload', { method: 'DELETE', body: JSON.stringify({ url }) }),

  subscribeNewsletter: (email) => apiFetch('/api/newsletter', { method: 'POST', body: JSON.stringify({ email }) }),
};
