const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const XLSX = require('xlsx');

const app = express();
const PORT = process.env.PORT || 3000;

const IS_VERCEL = Boolean(process.env.VERCEL);
const DATA_DIR = IS_VERCEL ? '/tmp/aditi-data' : path.join(__dirname, 'data');
const UPLOADS_DIR = IS_VERCEL ? '/tmp/aditi-uploads' : path.join(__dirname, 'uploads');
const DB_FILE = path.join(DATA_DIR, 'database.json');
const SEED_DB_FILE = path.join(__dirname, 'data', 'database.json');
const EXCEL_FILE = path.join(DATA_DIR, 'Aditi_Boutique_Clients.xlsx');

const SEED_SETTINGS = {
  brandName: 'Aditi Boutique',
  logoUrl: '/public/Assets/Brand Logo.png',
  heroEyebrow: 'Autumn / Winter 2026',
  heroHeadline: 'Architectural Form, Quietly Tailored.',
  heroSubcopy: 'Precision-cut outerwear and fine-gauge knitwear crafted from natural fibers.',
  heroCtaText: 'Shop Collection',
  heroImage: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1800&q=85',
  heroImages: [
    'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1800&q=85',
    'https://images.unsplash.com/photo-1539533018447-63fcce2678e3?auto=format&fit=crop&w=1800&q=85',
    'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1800&q=85',
  ],
  heroSwipeMs: 5000,
  categories: [],
  categoryMenus: {},
  freeShippingThresholdUSD: 2500,
  defaultCurrency: 'INR',
  adminWhatsApp: '',
  footerCopyright: '© 2026 Aditi Boutique. All rights reserved.',
  newsletterCopy: 'Early access to seasonal drops, private viewings, and editorial notes.',
};


function ensureStorage() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    if (IS_VERCEL && fs.existsSync(SEED_DB_FILE)) {
      fs.copyFileSync(SEED_DB_FILE, DB_FILE);
      return;
    }
    const initialData = {
      settings: SEED_SETTINGS,
      products: [],
      customers: [],
      cart: [],
      orders: [],
      newsletter: [],
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2), 'utf8');
  }
}

function readDB() {
  ensureStorage();
  const data = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  if (!data.settings) {
    data.settings = { ...SEED_SETTINGS };
  }
  return data;
}

function writeDB(data) {
  ensureStorage();
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
}

function syncClientsExcel(customers) {
  ensureStorage();
  const rows = customers.map((c) => ({
    'Customer ID': c.customerId,
    'Full Name': c.fullName,
    'Email': c.email,
    'Phone': c.phone,
    'City / Address': c.address,
    'Created At': c.createdAt,
    'Last Login': c.lastLoginAt,
  }));
  const worksheet = XLSX.utils.json_to_sheet(rows);
  worksheet['!cols'] = [
    { wch: 14 },
    { wch: 22 },
    { wch: 28 },
    { wch: 18 },
    { wch: 26 },
    { wch: 24 },
    { wch: 24 },
  ];
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Clients');
  XLSX.writeFile(workbook, EXCEL_FILE);
}

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, storedHash) {
  const [salt, key] = String(storedHash || '').split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(key, 'hex'), Buffer.from(derived, 'hex'));
}

function sanitizeCustomer(c) {
  const { passwordHash, ...safe } = c;
  return safe;
}

function sanitizeSettings(s) {
  const { adminPasswordHash, ...safe } = s || {};
  return safe;
}

const ADMIN_USER = process.env.ADMIN_USERNAME || 'admin';
const DEFAULT_ADMIN_PASS = process.env.ADMIN_PASSWORD || 'aditi@2026';
const ADMIN_SECRET = process.env.ADMIN_SECRET || 'aditi-boutique-studio-secret-key';
const ADMIN_SETUP_KEY = process.env.ADMIN_SETUP_KEY || 'ADITI-STUDIO-2026';

function signAdminToken(username) {
  const payload = Buffer.from(
    JSON.stringify({ user: username, exp: Date.now() + 24 * 60 * 60 * 1000 })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', ADMIN_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAdminToken(token) {
  try {
    const [payload, sig] = String(token || '').split('.');
    if (!payload || !sig) return null;
    const expected = crypto.createHmac('sha256', ADMIN_SECRET).update(payload).digest('base64url');
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data.exp || Date.now() > data.exp) return null;
    return data;
  } catch {
    return null;
  }
}

function extractAdminToken(req) {
  const auth = String(req.headers.authorization || '');
  if (auth.startsWith('Bearer ')) return auth.slice(7).trim();
  if (req.query?.token) return String(req.query.token);
  return '';
}

function requireAdmin(req, res, next) {
  const session = verifyAdminToken(extractAdminToken(req));
  if (!session) {
    return res.status(401).json({ ok: false, error: 'Admin authentication required.' });
  }
  const db = readDB();
  const admins = Array.isArray(db.admins) ? db.admins : [];
  if (admins.length > 0 && !admins.some((a) => a.username === session.user)) {
    return res.status(401).json({
      ok: false,
      error: 'Default admin login has been replaced. Please sign in with your registered account.',
    });
  }
  req.adminUser = session.user;
  return next();
}

const DIST_DIR = path.join(__dirname, 'dist');
const DIST_INDEX = path.join(DIST_DIR, 'index.html');

app.use(express.json({ limit: '15mb' }));
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
}
app.use('/Assets', express.static(path.join(__dirname, 'Assets')));
app.use('/uploads', express.static(UPLOADS_DIR));

// Admin CMS shortcut
app.get(['/admin', '/admin/*'], (req, res) => {
  if (fs.existsSync(DIST_INDEX)) {
    return res.sendFile(DIST_INDEX);
  }
  return res.sendFile(path.join(__dirname, 'admin.html'));
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ ok: true, service: 'aditi-boutique-api', timestamp: new Date().toISOString() });
});

// Admin Auth
app.get('/api/admin/status', (req, res) => {
  const db = readDB();
  const admins = Array.isArray(db.admins) ? db.admins : [];
  res.json({ ok: true, hasRegisteredAdmin: admins.length > 0 });
});

app.post('/api/admin/login', (req, res) => {
  const { username, password } = req.body || {};
  const inputUser = String(username || '').trim();
  const inputLower = inputUser.toLowerCase();
  const inputPass = String(password || '');
  const db = readDB();
  const admins = Array.isArray(db.admins) ? db.admins : [];

  // Once any admin is registered, disable the default admin username/password login
  if (admins.length > 0) {
    const matchedAdmin = admins.find(
      (a) => a.username?.toLowerCase() === inputLower || a.email?.toLowerCase() === inputLower
    );
    if (!matchedAdmin || !verifyPassword(inputPass, matchedAdmin.passwordHash)) {
      return res.status(401).json({ ok: false, error: 'Invalid admin username or password.' });
    }
    const token = signAdminToken(matchedAdmin.username);
    return res.json({ ok: true, token, username: matchedAdmin.username });
  }

  const customHash = db.settings?.adminPasswordHash;
  const userOk = inputUser === ADMIN_USER;
  const passOk = customHash
    ? verifyPassword(inputPass, customHash)
    : inputPass === DEFAULT_ADMIN_PASS;

  if (!userOk || !passOk) {
    return res.status(401).json({ ok: false, error: 'Invalid admin username or password.' });
  }
  const token = signAdminToken(ADMIN_USER);
  res.json({ ok: true, token, username: ADMIN_USER });
});

app.post('/api/admin/register', (req, res) => {
  const { username, email, password, studioKey } = req.body || {};
  const cleanUser = String(username || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanPass = String(password || '');

  if (!cleanUser || cleanUser.length < 3) {
    return res.status(400).json({ ok: false, error: 'Username must be at least 3 characters.' });
  }
  if (!cleanEmail || !cleanEmail.includes('@')) {
    return res.status(400).json({ ok: false, error: 'Valid email address is required.' });
  }
  if (cleanPass.length < 6) {
    return res.status(400).json({ ok: false, error: 'Password must be at least 6 characters.' });
  }
  if (String(studioKey || '').trim() !== ADMIN_SETUP_KEY) {
    return res.status(403).json({ ok: false, error: 'Invalid Studio Setup Key.' });
  }

  const db = readDB();
  db.admins = Array.isArray(db.admins) ? db.admins : [];
  const exists = db.admins.some(
    (a) => a.username?.toLowerCase() === cleanUser.toLowerCase() || a.email?.toLowerCase() === cleanEmail
  );
  if (exists) {
    return res.status(409).json({ ok: false, error: 'Admin username or email already exists.' });
  }

  // Replace/disable default admin password hash once a registered admin account is created
  if (db.settings && 'adminPasswordHash' in db.settings) {
    delete db.settings.adminPasswordHash;
  }

  db.admins.push({
    username: cleanUser,
    email: cleanEmail,
    passwordHash: hashPassword(cleanPass),
    createdAt: new Date().toISOString(),
  });
  writeDB(db);
  const token = signAdminToken(cleanUser);
  res.status(201).json({ ok: true, token, username: cleanUser, hasRegisteredAdmin: true });
});

app.post('/api/admin/forgot-password', (req, res) => {
  const { usernameOrEmail, studioKey, newPassword } = req.body || {};
  const target = String(usernameOrEmail || '').trim().toLowerCase();
  const nextPass = String(newPassword || '');

  if (!target) {
    return res.status(400).json({ ok: false, error: 'Enter your admin username or email.' });
  }
  if (String(studioKey || '').trim() !== ADMIN_SETUP_KEY) {
    return res.status(403).json({ ok: false, error: 'Invalid Studio Setup Key.' });
  }
  if (nextPass.length < 6) {
    return res.status(400).json({ ok: false, error: 'New password must be at least 6 characters.' });
  }

  const db = readDB();
  db.admins = Array.isArray(db.admins) ? db.admins : [];
  const adminIdx = db.admins.findIndex(
    (a) => a.username?.toLowerCase() === target || a.email?.toLowerCase() === target
  );

  if (adminIdx !== -1) {
    db.admins[adminIdx].passwordHash = hashPassword(nextPass);
    writeDB(db);
    return res.json({ ok: true });
  }

  if (db.admins.length === 0 && target === ADMIN_USER.toLowerCase()) {
    db.settings = { ...SEED_SETTINGS, ...(db.settings || {}), adminPasswordHash: hashPassword(nextPass) };
    writeDB(db);
    return res.json({ ok: true });
  }

  return res.status(404).json({ ok: false, error: 'No admin account found for that username or email.' });
});

app.get('/api/admin/verify', requireAdmin, (req, res) => {
  res.json({ ok: true, username: req.adminUser });
});

app.post('/api/admin/change-password', requireAdmin, (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (!newPassword || String(newPassword).length < 6) {
    return res.status(400).json({ ok: false, error: 'New password must be at least 6 characters.' });
  }
  const db = readDB();
  db.admins = Array.isArray(db.admins) ? db.admins : [];
  const adminIdx = db.admins.findIndex((a) => a.username === req.adminUser);

  if (adminIdx !== -1) {
    if (!verifyPassword(String(currentPassword || ''), db.admins[adminIdx].passwordHash)) {
      return res.status(401).json({ ok: false, error: 'Current password is incorrect.' });
    }
    db.admins[adminIdx].passwordHash = hashPassword(String(newPassword));
    writeDB(db);
    return res.json({ ok: true });
  }

  if (db.admins.length > 0) {
    return res.status(404).json({ ok: false, error: 'Admin account not found.' });
  }

  const customHash = db.settings?.adminPasswordHash;
  const currentOk = customHash
    ? verifyPassword(String(currentPassword || ''), customHash)
    : String(currentPassword || '') === DEFAULT_ADMIN_PASS;

  if (!currentOk) {
    return res.status(401).json({ ok: false, error: 'Current password is incorrect.' });
  }
  db.settings = { ...SEED_SETTINGS, ...(db.settings || {}), adminPasswordHash: hashPassword(String(newPassword)) };
  writeDB(db);
  res.json({ ok: true });
});

// Site Settings (CMS)
app.get('/api/settings', (req, res) => {
  const db = readDB();
  res.json({ settings: sanitizeSettings({ ...SEED_SETTINGS, ...(db.settings || {}) }) });
});

function deleteLocalUpload(url) {
  try {
    const clean = String(url || '').trim();
    if (clean.startsWith('/uploads/')) {
      const filePath = path.join(UPLOADS_DIR, path.basename(clean));
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }
  } catch {
    // Ignore locked/missing file errors
  }
}

app.put('/api/settings', requireAdmin, (req, res) => {
  const updates = req.body || {};
  delete updates.adminPasswordHash;
  const db = readDB();
  const prevLogoUrl = String(db.settings?.logoUrl || '').trim();
  db.settings = { ...SEED_SETTINGS, ...(db.settings || {}), ...updates };
  writeDB(db);
  if (updates.logoUrl !== undefined && String(updates.logoUrl).trim() !== prevLogoUrl) {
    deleteLocalUpload(prevLogoUrl);
  }
  res.json({ ok: true, settings: sanitizeSettings(db.settings) });
});

// Image Upload (writes base64 dataUrl to /uploads)
app.post('/api/upload', requireAdmin, (req, res) => {
  const { filename, dataUrl } = req.body || {};
  if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
    return res.status(400).json({ ok: false, error: 'Invalid image data.' });
  }
  const match = dataUrl.match(/^data:image\/([a-zA-Z0-9+]+);base64,(.+)$/);
  if (!match) {
    return res.status(400).json({ ok: false, error: 'Malformed image encoding.' });
  }
  const ext = match[1] === 'jpeg' ? 'jpg' : match[1].replace(/[^a-zA-Z0-9]/g, '');
  const safeBase = String(filename || 'image')
    .replace(/\.[^.]+$/, '')
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .slice(0, 40) || 'image';
  const outName = `${safeBase}-${Date.now()}.${ext}`;
  ensureStorage();
  fs.writeFileSync(path.join(UPLOADS_DIR, outName), Buffer.from(match[2], 'base64'));
  res.json({ ok: true, url: `/uploads/${outName}` });
});

app.get('/api/uploads', requireAdmin, (req, res) => {
  ensureStorage();
  const files = fs.readdirSync(UPLOADS_DIR)
    .filter((f) => /\.(jpg|jpeg|png|webp|avif|gif|svg)$/i.test(f))
    .map((f) => {
      const stat = fs.statSync(path.join(UPLOADS_DIR, f));
      return {
        filename: f,
        url: `/uploads/${f}`,
        sizeKB: Math.max(1, Math.round(stat.size / 1024)),
        uploadedAt: stat.mtime.toISOString(),
      };
    })
    .sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
  res.json({ uploads: files });
});

app.delete('/api/upload', requireAdmin, (req, res) => {
  const url = String(req.body?.url || '').trim();
  if (!url.startsWith('/uploads/')) {
    return res.json({ ok: true, skipped: true });
  }
  const fileName = path.basename(url);
  const filePath = path.join(UPLOADS_DIR, fileName);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
  res.json({ ok: true, deleted: fileName });
});

// Products CRUD
app.get('/api/products', (req, res) => {
  const db = readDB();
  res.json({ products: db.products });
});

app.post('/api/products', requireAdmin, (req, res) => {
  const body = req.body || {};
  if (!body.title || body.price === undefined) {
    return res.status(400).json({ ok: false, error: 'Title and price are required.' });
  }
  const db = readDB();
  const id = body.id || `ab-${Date.now().toString(36)}`;
  const product = {
    id,
    sku: body.sku || `AB-${Math.floor(1000 + Math.random() * 9000)}`,
    title: String(body.title).trim(),
    category: body.category || 'Collections',
    gender: body.gender || 'Women',
    isNew: Boolean(body.isNew),
    price: Number(body.price),
    originalPrice: body.originalPrice ? Number(body.originalPrice) : null,
    stock: Number(body.stock ?? 10),
    sizes: Array.isArray(body.sizes) && body.sizes.length ? body.sizes : ['S', 'M', 'L'],
    colors: Array.isArray(body.colors) && body.colors.length ? body.colors : [{ name: 'Obsidian', hex: '#111111' }],
    fabric: body.fabric || '',
    description: body.description || '',
    primaryImage: body.primaryImage || 'https://images.unsplash.com/photo-1539533018447-63fcce2678e3?auto=format&fit=crop&w=900&q=85',
    secondaryImage: body.secondaryImage || body.primaryImage || 'https://images.unsplash.com/photo-1548624313-0396c75e4b1a?auto=format&fit=crop&w=900&q=85',
  };
  db.products.unshift(product);
  writeDB(db);
  res.status(201).json({ ok: true, product });
});

app.put('/api/products/:id', requireAdmin, (req, res) => {
  const db = readDB();
  const idx = db.products.findIndex((p) => p.id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ ok: false, error: 'Product not found.' });
  }
  const updates = req.body || {};
  const existing = db.products[idx];
  db.products[idx] = {
    ...existing,
    ...updates,
    id: existing.id,
    price: updates.price !== undefined ? Number(updates.price) : existing.price,
    originalPrice:
      updates.originalPrice === null || updates.originalPrice === ''
        ? null
        : updates.originalPrice !== undefined
          ? Number(updates.originalPrice)
          : existing.originalPrice,
    stock: updates.stock !== undefined ? Number(updates.stock) : existing.stock,
  };
  writeDB(db);
  res.json({ ok: true, product: db.products[idx] });
});

app.delete('/api/products/:id', requireAdmin, (req, res) => {
  const db = readDB();
  const next = db.products.filter((p) => p.id !== req.params.id);
  if (next.length === db.products.length) {
    return res.status(404).json({ ok: false, error: 'Product not found.' });
  }
  db.products = next;
  writeDB(db);
  res.json({ ok: true });
});

// Customers: List (Admin)
app.get('/api/customers', requireAdmin, (req, res) => {
  const db = readDB();
  res.json({ customers: db.customers.map(sanitizeCustomer) });
});

// Customers: Register
app.post('/api/customers/register', (req, res) => {
  const { fullName, email, phone, address, password } = req.body || {};
  if (!fullName || !email || !phone || !address || !password) {
    return res.status(400).json({ ok: false, error: 'All fields are required.' });
  }
  const normalizedEmail = String(email).trim().toLowerCase();
  const db = readDB();

  if (db.customers.some((c) => c.email === normalizedEmail)) {
    return res.status(409).json({ ok: false, error: 'An account with this email already exists. Please sign in.' });
  }

  const now = new Date().toISOString();
  const newCustomer = {
    customerId: `CL-${Math.floor(10000 + Math.random() * 90000)}`,
    fullName: String(fullName).trim(),
    email: normalizedEmail,
    phone: String(phone).trim(),
    address: String(address).trim(),
    passwordHash: hashPassword(String(password)),
    createdAt: now,
    lastLoginAt: now,
  };

  db.customers.push(newCustomer);
  writeDB(db);
  syncClientsExcel(db.customers);

  res.status(201).json({ ok: true, customer: sanitizeCustomer(newCustomer) });
});

// Customers: Login
app.post('/api/customers/login', (req, res) => {
  const { email, password } = req.body || {};
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const db = readDB();
  const existing = db.customers.find((c) => c.email === normalizedEmail);

  if (!existing) {
    return res.status(404).json({ ok: false, error: 'No account found for this email. Please create an account.' });
  }
  if (!verifyPassword(String(password || ''), existing.passwordHash)) {
    return res.status(401).json({ ok: false, error: 'Incorrect password. Please try again.' });
  }

  existing.lastLoginAt = new Date().toISOString();
  writeDB(db);
  syncClientsExcel(db.customers);

  res.json({ ok: true, customer: sanitizeCustomer(existing) });
});

// Customers: Export Excel sheet from server
app.get(['/api/customers/export', '/api/customers/export.xlsx'], requireAdmin, (req, res) => {
  const db = readDB();
  syncClientsExcel(db.customers);
  res.download(EXCEL_FILE, 'Aditi_Boutique_Clients.xlsx');
});

// Cart
app.get('/api/cart', (req, res) => {
  const db = readDB();
  res.json({ cart: db.cart });
});

app.put('/api/cart', (req, res) => {
  const { cart } = req.body || {};
  if (!Array.isArray(cart)) {
    return res.status(400).json({ ok: false, error: 'Invalid cart payload.' });
  }
  const db = readDB();
  db.cart = cart;
  writeDB(db);
  res.json({ ok: true, cart: db.cart });
});

// Orders
app.get('/api/orders', requireAdmin, (req, res) => {
  const db = readDB();
  res.json({ orders: db.orders });
});

app.get('/api/orders/:orderId', (req, res) => {
  const db = readDB();
  const order = db.orders.find((o) => o.orderId === req.params.orderId);
  if (!order) {
    return res.status(404).json({ ok: false, error: 'Order not found.' });
  }
  res.json({ ok: true, order });
});

app.post('/api/orders', (req, res) => {
  const { items, subtotalUSD, currency, customerEmail, customerPhone, customerName } = req.body || {};
  if (!customerEmail) {
    return res.status(401).json({ ok: false, error: 'Please sign in or create an account before placing an order.' });
  }
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ ok: false, error: 'Order must contain at least one item.' });
  }
  const db = readDB();
  const order = {
    orderId: `AB-${Math.floor(100000 + Math.random() * 900000)}`,
    createdAt: new Date().toISOString(),
    customerEmail: customerEmail || null,
    customerPhone: customerPhone || null,
    customerName: customerName || null,
    currency: currency || 'INR',
    subtotalUSD: Number(subtotalUSD || 0),
    status: 'Pending Confirmation',
    items,
  };
  db.orders.push(order);
  db.cart = [];
  writeDB(db);
  res.status(201).json({ ok: true, order });
});

app.patch('/api/orders/:orderId', requireAdmin, (req, res) => {
  const { status } = req.body || {};
  const allowed = ['Pending Confirmation', 'Confirmed', 'Cancelled'];
  if (!allowed.includes(status)) {
    return res.status(400).json({ ok: false, error: 'Invalid order status.' });
  }
  const db = readDB();
  const order = db.orders.find((o) => o.orderId === req.params.orderId);
  if (!order) {
    return res.status(404).json({ ok: false, error: 'Order not found.' });
  }
  order.status = status;
  if (status === 'Confirmed') {
    order.confirmedAt = new Date().toISOString();
  }
  writeDB(db);
  res.json({ ok: true, order });
});

// Newsletter
app.post('/api/newsletter', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!email || !email.includes('@')) {
    return res.status(400).json({ ok: false, error: 'Please enter a valid email address.' });
  }
  const db = readDB();
  if (!db.newsletter.some((n) => n.email === email)) {
    db.newsletter.push({ email, subscribedAt: new Date().toISOString() });
    writeDB(db);
  }
  res.json({ ok: true, email });
});

// SPA fallback for React routes
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/')) {
    return next();
  }
  if (fs.existsSync(DIST_INDEX)) {
    return res.sendFile(DIST_INDEX);
  }
  return res.sendFile(path.join(__dirname, 'index.html'));
});

if (require.main === module) {
  app.listen(PORT, () => {
    ensureStorage();
    if (!fs.existsSync(DIST_INDEX)) {
      try {
        console.log('dist/index.html missing — building React bundle...');
        require('child_process').execSync('npm run build', { stdio: 'inherit' });
      } catch (err) {
        console.error('Auto-build failed:', err.message);
      }
    }
    console.log(`Aditi Boutique backend running at http://localhost:${PORT}`);
  });
}

module.exports = app;
