async function apiFetch(url, options = {}) {
  const res = await fetch(url, {
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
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
