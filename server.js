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
  logoUrl: '',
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

const SEED_PRODUCTS = [
  {
    id: 'ab-01',
    sku: 'AB-OUT-001',
    title: 'Double-Breasted Wool Trench Coat',
    category: 'Outerwear',
    gender: 'Women',
    isNew: true,
    price: 385,
    originalPrice: null,
    stock: 14,
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    colors: [
      { name: 'Camel', hex: '#C2A382' },
      { name: 'Obsidian', hex: '#111111' },
      { name: 'Stone', hex: '#D6D3CD' },
    ],
    fabric: '100% Italian Virgin Wool, Cupro lining. Dry clean only.',
    description: 'Architectural tailoring meets fluid drape in our signature storm-flap trench. Cut for a relaxed, layer-ready silhouette.',
    primaryImage: 'https://images.unsplash.com/photo-1539533018447-63fcce2678e3?auto=format&fit=crop&w=900&q=85',
    secondaryImage: 'https://images.unsplash.com/photo-1548624313-0396c75e4b1a?auto=format&fit=crop&w=900&q=85',
  },
  {
    id: 'ab-02',
    sku: 'AB-KNT-002',
    title: 'Relaxed Cashmere Crewneck Knit',
    category: 'Knitwear',
    gender: 'Women',
    isNew: true,
    price: 240,
    originalPrice: null,
    stock: 22,
    sizes: ['XS', 'S', 'M', 'L'],
    colors: [
      { name: 'Oatmeal', hex: '#E5DEC9' },
      { name: 'Charcoal', hex: '#373737' },
    ],
    fabric: '100% Grade-A Mongolian Cashmere, 12-gauge knit.',
    description: 'Featherweight warmth with dropped shoulders and ribbed cuffs. Designed for effortless daily layering.',
    primaryImage: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=900&q=85',
    secondaryImage: 'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=900&q=85',
  },
  {
    id: 'ab-03',
    sku: 'AB-TLR-003',
    title: 'Structured Merino Blazer',
    category: 'Tailoring',
    gender: 'Men',
    isNew: true,
    price: 320,
    originalPrice: null,
    stock: 11,
    sizes: ['S', 'M', 'L', 'XL'],
    colors: [
      { name: 'Obsidian', hex: '#111111' },
      { name: 'Slate', hex: '#4B5563' },
    ],
    fabric: '96% Superfine Merino Wool, 4% Elastane.',
    description: 'Clean-lined single-breasted blazer with soft shoulder construction, horn buttons, and welt pockets.',
    primaryImage: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=900&q=85',
    secondaryImage: 'https://images.unsplash.com/photo-1593030761757-71fae45fa0e7?auto=format&fit=crop&w=900&q=85',
  },
  {
    id: 'ab-04',
    sku: 'AB-TLR-004',
    title: 'Pleated Wide-Leg Wool Trouser',
    category: 'Tailoring',
    gender: 'Women',
    isNew: false,
    price: 165,
    originalPrice: 210,
    stock: 19,
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    colors: [
      { name: 'Espresso', hex: '#3E2F28' },
      { name: 'Obsidian', hex: '#111111' },
      { name: 'Chalk', hex: '#EFECE6' },
    ],
    fabric: '100% Tropical Weight Wool Twill.',
    description: 'High-waisted silhouette with deep front pleats and an elongated full-length leg.',
    primaryImage: 'https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=900&q=85',
    secondaryImage: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=900&q=85',
  },
  {
    id: 'ab-05',
    sku: 'AB-OUT-005',
    title: 'Heavyweight Organic Cotton Overshirt',
    category: 'Outerwear',
    gender: 'Men',
    isNew: true,
    price: 175,
    originalPrice: null,
    stock: 27,
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    colors: [
      { name: 'Olive', hex: '#555D47' },
      { name: 'Obsidian', hex: '#111111' },
      { name: 'Ecru', hex: '#E8E4D9' },
    ],
    fabric: '100% GOTS-Certified Organic Cotton Canvas (420gsm).',
    description: 'Boxy utility overshirt finished with corozo nut buttons and twin chest patch pockets.',
    primaryImage: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=900&q=85',
    secondaryImage: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=900&q=85',
  },
  {
    id: 'ab-06',
    sku: 'AB-COL-006',
    title: 'Silk-Blend Bias Slip Dress',
    category: 'Collections',
    gender: 'Women',
    isNew: true,
    price: 260,
    originalPrice: null,
    stock: 9,
    sizes: ['XS', 'S', 'M', 'L'],
    colors: [
      { name: 'Obsidian', hex: '#111111' },
      { name: 'Champagne', hex: '#DECBB7' },
    ],
    fabric: '78% Mulberry Silk, 22% Acetate Satin.',
    description: 'Cut on the bias for a liquid drape with delicate rouleau straps and a clean midi hem.',
    primaryImage: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=85',
    secondaryImage: 'https://images.unsplash.com/photo-1496747611176-843222e1e57c?auto=format&fit=crop&w=900&q=85',
  },
  {
    id: 'ab-07',
    sku: 'AB-KNT-007',
    title: 'Fine-Gauge Mock Neck Tee',
    category: 'Knitwear',
    gender: 'Men',
    isNew: false,
    price: 85,
    originalPrice: null,
    stock: 40,
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    colors: [
      { name: 'White', hex: '#F3F3F3' },
      { name: 'Obsidian', hex: '#111111' },
      { name: 'Heather', hex: '#9CA3AF' },
    ],
    fabric: '100% Supima Cotton Jersey (260gsm).',
    description: 'Dense, silky-hand jersey with a structured mock collar that holds its shape wash after wash.',
    primaryImage: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=85',
    secondaryImage: 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=900&q=85',
  },
  {
    id: 'ab-08',
    sku: 'AB-ACC-008',
    title: 'Sculpted Leather Crossbody Bag',
    category: 'Accessories',
    gender: 'Women',
    isNew: true,
    price: 295,
    originalPrice: null,
    stock: 8,
    sizes: ['XS', 'S', 'M', 'L'],
    colors: [
      { name: 'Obsidian', hex: '#111111' },
      { name: 'Cognac', hex: '#8B4513' },
    ],
    fabric: 'Full-grain vegetable-tanned Italian calfskin.',
    description: 'Minimalist architectural profile with concealed magnetic closure and adjustable crossbody strap.',
    primaryImage: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=900&q=85',
    secondaryImage: 'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=900&q=85',
  },
  {
    id: 'ab-09',
    sku: 'AB-OUT-009',
    title: 'Cropped Bouclé Wool Jacket',
    category: 'Outerwear',
    gender: 'Women',
    isNew: false,
    price: 225,
    originalPrice: 290,
    stock: 13,
    sizes: ['XS', 'S', 'M', 'L'],
    colors: [
      { name: 'Ivory', hex: '#F2EFE9' },
      { name: 'Obsidian', hex: '#111111' },
    ],
    fabric: '85% Virgin Wool, 15% Polyamide Bouclé.',
    description: 'Boxy cropped silhouette with clean concealed placket and textured tactile finish.',
    primaryImage: 'https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?auto=format&fit=crop&w=900&q=85',
    secondaryImage: 'https://images.unsplash.com/photo-1525507119028-ed4c629a60a3?auto=format&fit=crop&w=900&q=85',
  },
  {
    id: 'ab-10',
    sku: 'AB-COL-010',
    title: 'Selvedge Straight Denim',
    category: 'Collections',
    gender: 'Men',
    isNew: false,
    price: 195,
    originalPrice: null,
    stock: 31,
    sizes: ['S', 'M', 'L', 'XL'],
    colors: [
      { name: 'Indigo', hex: '#1E293B' },
      { name: 'Washed Black', hex: '#27272A' },
    ],
    fabric: '14oz Japanese Kurabo Selvedge Denim.',
    description: 'Mid-rise straight leg woven on vintage shuttle looms. Clean tonal stitching and matte hardware.',
    primaryImage: 'https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=900&q=85',
    secondaryImage: 'https://images.unsplash.com/photo-1473966968600-fa801b869a1a?auto=format&fit=crop&w=900&q=85',
  },
  {
    id: 'ab-11',
    sku: 'AB-KNT-011',
    title: 'Ribbed Merino Cardigan',
    category: 'Knitwear',
    gender: 'Women',
    isNew: true,
    price: 185,
    originalPrice: null,
    stock: 16,
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    colors: [
      { name: 'Sand', hex: '#D8CBB8' },
      { name: 'Obsidian', hex: '#111111' },
    ],
    fabric: '100% Extra-Fine Australian Merino Wool.',
    description: 'Full-needle rib knit with a clean V-neckline and tonal matte buttons.',
    primaryImage: 'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?auto=format&fit=crop&w=900&q=85',
    secondaryImage: 'https://images.unsplash.com/photo-1485968579580-b6d095142e6e?auto=format&fit=crop&w=900&q=85',
  },
  {
    id: 'ab-12',
    sku: 'AB-TLR-012',
    title: 'Poplin Relaxed Studio Shirt',
    category: 'Tailoring',
    gender: 'Men',
    isNew: false,
    price: 115,
    originalPrice: 145,
    stock: 25,
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    colors: [
      { name: 'Crisp White', hex: '#F5F5F5' },
      { name: 'Ice Blue', hex: '#CBD5E1' },
      { name: 'Obsidian', hex: '#111111' },
    ],
    fabric: '100% High-Density Egyptian Cotton Poplin.',
    description: 'Crisp, breathable poplin with a single chest pocket, mother-of-pearl buttons, and curved hem.',
    primaryImage: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=900&q=85',
    secondaryImage: 'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=900&q=85',
  },
];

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

// Site Settings (CMS)
app.get('/api/settings', (req, res) => {
  const db = readDB();
  res.json({ settings: { ...SEED_SETTINGS, ...(db.settings || {}) } });
});

function deleteLocalUpload(url) {
  try {
    const clean = String(url || '').trim();
    if (clean.startsWith('/uploads/')) {
      const filePath = path.join(UPLOADS_DIR, path.basename(clean));
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      return;
    }
    if (clean.startsWith('Assets/') || clean.startsWith('/Assets/')) {
      const assetsDir = path.join(__dirname, 'Assets');
      const filePath = path.join(assetsDir, path.basename(clean));
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }
  } catch {
    // Ignore locked/missing file errors
  }
}

app.put('/api/settings', (req, res) => {
  const updates = req.body || {};
  const db = readDB();
  const prevLogoUrl = String(db.settings?.logoUrl || '').trim();
  db.settings = { ...SEED_SETTINGS, ...(db.settings || {}), ...updates };
  writeDB(db);
  if (updates.logoUrl !== undefined && String(updates.logoUrl).trim() !== prevLogoUrl) {
    deleteLocalUpload(prevLogoUrl);
  }
  res.json({ ok: true, settings: db.settings });
});

// Image Upload (writes base64 dataUrl to /uploads)
app.post('/api/upload', (req, res) => {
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

app.get('/api/uploads', (req, res) => {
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

app.delete('/api/upload', (req, res) => {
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

app.post('/api/products', (req, res) => {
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

app.put('/api/products/:id', (req, res) => {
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

app.delete('/api/products/:id', (req, res) => {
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
app.get('/api/customers', (req, res) => {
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
app.get('/api/customers/export', (req, res) => {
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
app.get('/api/orders', (req, res) => {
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

app.patch('/api/orders/:orderId', (req, res) => {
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
