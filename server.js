const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const XLSX = require('xlsx');
const {
  isNeonConfigured,
  getDatabaseInfo,
  ensureSchema,
  pgGetSettings,
  pgSaveSettings,
  pgListAdmins,
  pgInsertAdmin,
  pgUpdateAdminPasswordByUsername,
  pgSetLegacyAdminHash,
  pgListProducts,
  pgGetProductById,
  pgInsertProduct,
  pgUpdateProduct,
  pgDeleteProduct,
  pgListCustomers,
  pgFindCustomerByEmail,
  pgInsertCustomer,
  pgTouchCustomerLogin,
  pgGetCart,
  pgSaveCart,
  pgListOrders,
  pgGetOrderById,
  pgCreateOrderWithStock,
  pgUpdateOrder,
  pgSubscribeNewsletter,
  pgNewsletterCount,
  pgSaveUpload,
  pgGetUpload,
  pgListUploads,
  pgDeleteUpload,
} = require('./lib/db');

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
  logoUrl: '/Assets/Brand Logo.png',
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
  builtinCategories: ['All', 'New Arrivals', 'Women', 'Men'],
  categories: [],
  categoryMenus: {},
  freeShippingThresholdUSD: 2500,
  shippingChargeINR: 149,
  gstPercent: 5,
  gstInclusive: true,
  codEnabled: true,
  upiId: '',
  upiMerchantName: 'Aditi Boutique',
  coupons: [],
  defaultCurrency: 'INR',
  adminWhatsApp: '',
  footerCopyright: '© 2026 Aditi Boutique. All rights reserved.',
  newsletterCopy: 'Subscribe for early access to limited-edition collections, festive launches, and private sales at Aditi Boutique.',
};

const ORDER_STATUSES = [
  'Pending Confirmation',
  'Confirmed',
  'Processing',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

const PAYMENT_STATUSES = [
  'Pending on Delivery',
  'Pending UPI Verification',
  'Paid',
  'Refunded',
];

const COURIER_PROVIDERS = [
  { name: 'Delhivery', slug: 'delhivery', buildUrl: (awb) => (awb ? `https://www.delhivery.com/track/package/${encodeURIComponent(awb)}` : 'https://www.delhivery.com/') },
  { name: 'Blue Dart', slug: 'bluedart', buildUrl: (awb) => (awb ? `https://www.bluedart.com/tracking?trackFor=0&trackNo=${encodeURIComponent(awb)}` : 'https://www.bluedart.com/') },
  { name: 'DTDC', slug: 'dtdc', buildUrl: (awb) => (awb ? `https://www.dtdc.com/tracking/shipment-tracking.html?ref_no=${encodeURIComponent(awb)}` : 'https://www.dtdc.com/') },
  { name: 'Shiprocket', slug: 'shiprocket', buildUrl: (awb) => (awb ? `https://www.shiprocket.co/tracking/${encodeURIComponent(awb)}` : 'https://www.shiprocket.in/shipment-tracking/') },
  { name: 'Ekart', slug: 'ekart', buildUrl: (awb) => (awb ? `https://ekartlogistics.com/shipmenttrack/${encodeURIComponent(awb)}` : 'https://www.ekartlogistics.com/') },
  { name: 'India Post', slug: 'india-post', buildUrl: () => 'https://www.indiapost.gov.in/' },
  { name: 'XpressBees', slug: 'xpressbees', buildUrl: () => 'https://www.xpressbees.com/shipment/tracking' },
  { name: 'Shadowfax', slug: 'shadowfax', buildUrl: () => 'https://tracker.shadowfax.in/' },
  { name: 'Ecom Express', slug: 'ecom-express', buildUrl: () => 'https://ecomexpress.in/tracking/' },
  { name: 'FedEx India', slug: 'fedex', buildUrl: (awb) => (awb ? `https://www.fedex.com/fedextrack/?trknbr=${encodeURIComponent(awb)}` : 'https://www.fedex.com/en-in/tracking.html') },
];

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_EXT = new Map([
  ['jpg', 'jpg'],
  ['jpeg', 'jpg'],
  ['png', 'png'],
  ['webp', 'webp'],
]);
const EXT_TO_MIME = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

function findCourierProvider(name) {
  const key = String(name || '').trim().toLowerCase();
  if (!key) return null;
  return (
    COURIER_PROVIDERS.find(
      (c) => c.name.toLowerCase() === key || c.slug === key || key.includes(c.slug) || key.includes(c.name.toLowerCase())
    ) || null
  );
}

function buildOfficialTrackingUrl(courierName, awb, customUrl = '') {
  const cleanCustom = String(customUrl || '').trim();
  if (/^https?:\/\//i.test(cleanCustom)) return cleanCustom;
  const provider = findCourierProvider(courierName);
  if (!provider) return '';
  return provider.buildUrl(String(awb || '').trim());
}

function getLiveTrackingProviders() {
  const active = [];
  if (String(process.env.DELHIVERY_API_TOKEN || '').trim()) active.push('Delhivery');
  if (
    String(process.env.SHIPROCKET_TOKEN || '').trim() ||
    (String(process.env.SHIPROCKET_EMAIL || '').trim() && String(process.env.SHIPROCKET_PASSWORD || '').trim())
  ) {
    active.push('Shiprocket');
  }
  if (String(process.env.AFTERSHIP_API_KEY || '').trim()) active.push('AfterShip');
  return active;
}

let cachedShiprocketToken = { token: '', exp: 0 };

async function resolveShiprocketToken() {
  const direct = String(process.env.SHIPROCKET_TOKEN || '').trim();
  if (direct) return direct;
  if (cachedShiprocketToken.token && Date.now() < cachedShiprocketToken.exp) {
    return cachedShiprocketToken.token;
  }
  const email = String(process.env.SHIPROCKET_EMAIL || '').trim();
  const password = String(process.env.SHIPROCKET_PASSWORD || '').trim();
  if (!email || !password) return '';
  const res = await fetch('https://apiv2.shiprocket.in/v1/external/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.token) throw new Error('Shiprocket authentication failed.');
  cachedShiprocketToken = { token: data.token, exp: Date.now() + 9 * 24 * 60 * 60 * 1000 };
  return data.token;
}

async function fetchLiveCourierTracking(courierName, awb) {
  const cleanAwb = String(awb || '').trim();
  if (!cleanAwb) {
    return { available: false, provider: null, message: 'Tracking number (AWB) has not been assigned yet.', events: [] };
  }
  const provider = findCourierProvider(courierName);
  const delhiveryToken = String(process.env.DELHIVERY_API_TOKEN || '').trim();
  const aftershipKey = String(process.env.AFTERSHIP_API_KEY || '').trim();
  const hasShiprocket =
    String(process.env.SHIPROCKET_TOKEN || '').trim() ||
    (String(process.env.SHIPROCKET_EMAIL || '').trim() && String(process.env.SHIPROCKET_PASSWORD || '').trim());

  try {
    if (provider?.slug === 'delhivery' && delhiveryToken) {
      const res = await fetch(
        `https://track.delhivery.com/api/v1/packages/json/?waybill=${encodeURIComponent(cleanAwb)}`,
        { headers: { Authorization: `Token ${delhiveryToken}`, Accept: 'application/json' } }
      );
      const data = await res.json().catch(() => ({}));
      const shipment = data?.ShipmentData?.[0]?.Shipment;
      if (!res.ok || !shipment) {
        return { available: false, provider: 'Delhivery', error: 'No shipment record returned by Delhivery API.', events: [] };
      }
      const events = (Array.isArray(shipment.Scans) ? shipment.Scans : []).map((s) => ({
        status: s?.ScanDetail?.Scan || s?.ScanDetail?.StatusType || 'Update',
        location: s?.ScanDetail?.ScannedLocation || '',
        timestamp: s?.ScanDetail?.ScanDateTime || '',
        instructions: s?.ScanDetail?.Instructions || '',
      }));
      return {
        available: true,
        provider: 'Delhivery',
        currentStatus: shipment?.Status?.Status || '',
        estimatedDelivery: shipment?.ExpectedDeliveryDate || null,
        events,
      };
    }

    if (provider?.slug === 'shiprocket' && hasShiprocket) {
      const token = await resolveShiprocketToken();
      const res = await fetch(
        `https://apiv2.shiprocket.in/v1/external/courier/track/awb/${encodeURIComponent(cleanAwb)}`,
        { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' } }
      );
      const data = await res.json().catch(() => ({}));
      const td = data?.tracking_data;
      if (!res.ok || !td) {
        return { available: false, provider: 'Shiprocket', error: 'No shipment record returned by Shiprocket API.', events: [] };
      }
      const events = (Array.isArray(td.shipment_track_activities) ? td.shipment_track_activities : []).map((a) => ({
        status: a?.activity || a?.status || 'Update',
        location: a?.location || '',
        timestamp: a?.date || '',
        instructions: '',
      }));
      return {
        available: true,
        provider: 'Shiprocket',
        currentStatus: td?.shipment_track?.[0]?.current_status || '',
        estimatedDelivery: td?.shipment_track?.[0]?.edd || null,
        trackUrl: td?.track_url || null,
        events,
      };
    }

    if (aftershipKey && provider?.slug) {
      const res = await fetch(
        `https://api.aftership.com/tracking/2024-04/trackings/${encodeURIComponent(provider.slug)}/${encodeURIComponent(cleanAwb)}`,
        { headers: { 'as-api-key': aftershipKey, Accept: 'application/json' } }
      );
      const data = await res.json().catch(() => ({}));
      const tracking = data?.data?.tracking;
      if (!res.ok || !tracking) {
        return { available: false, provider: 'AfterShip', error: 'No live tracking found in AfterShip for this AWB.', events: [] };
      }
      const events = (Array.isArray(tracking.checkpoints) ? tracking.checkpoints : [])
        .slice()
        .reverse()
        .map((cp) => ({
          status: cp?.message || cp?.tag || 'Update',
          location: [cp?.city, cp?.state, cp?.country_iso3].filter(Boolean).join(', '),
          timestamp: cp?.checkpoint_time || '',
          instructions: cp?.subtag_message || '',
        }));
      return {
        available: true,
        provider: 'AfterShip',
        currentStatus: tracking?.tag || '',
        estimatedDelivery: tracking?.expected_delivery || null,
        events,
      };
    }
  } catch (err) {
    return {
      available: false,
      provider: provider?.name || 'Courier API',
      error: err.message || 'Unable to reach live courier tracking API.',
      events: [],
    };
  }

  return {
    available: false,
    provider: null,
    message: 'Live courier scan API is not configured on this server. Click "Track Shipment" to view real-time scans on the official courier website.',
    events: [],
  };
}

function isCloudinaryConfigured() {
  const cloud = String(process.env.CLOUDINARY_CLOUD_NAME || '').trim();
  const preset = String(process.env.CLOUDINARY_UPLOAD_PRESET || '').trim();
  const apiKey = String(process.env.CLOUDINARY_API_KEY || '').trim();
  const apiSecret = String(process.env.CLOUDINARY_API_SECRET || '').trim();
  return Boolean(cloud && (preset || (apiKey && apiSecret)));
}

function getStorageInfo() {
  if (isCloudinaryConfigured()) {
    return { mode: 'cloudinary', persistent: true, label: 'Cloudinary Cloud Storage' };
  }
  if (isNeonConfigured()) {
    return { mode: 'neon-postgres', persistent: true, label: 'Neon PostgreSQL Storage' };
  }
  if (IS_VERCEL) {
    return {
      mode: 'local',
      persistent: false,
      label: 'Temporary Serverless Disk (/tmp) — connect DATABASE_URL or Cloudinary for permanent uploads',
    };
  }
  return { mode: 'local', persistent: true, label: 'Persistent Local Disk (/uploads)' };
}

function detectImageTypeFromBuffer(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (
    buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 &&
    buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a
  ) return 'png';
  if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return null;
}

function normalizeIndianPhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits;
}

function isValidIndianPhone(raw) {
  return /^[6-9]\d{9}$/.test(normalizeIndianPhone(raw));
}

function isValidPinCode(raw) {
  return /^[1-9]\d{5}$/.test(String(raw || '').trim());
}

function isValidUpiId(raw) {
  const val = String(raw || '').trim();
  return !val || /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z0-9.-]{2,64}$/.test(val);
}

function isValidImageUrl(url) {
  const clean = String(url || '').trim();
  if (!clean) return false;
  return (
    clean.startsWith('/uploads/') ||
    clean.startsWith('/Assets/') ||
    clean.startsWith('Assets/') ||
    /^https?:\/\//i.test(clean)
  );
}

function collectUsedUploadUrlsFromData(settings, products) {
  const used = new Set();
  const add = (u) => {
    const clean = String(u || '').trim();
    if (clean.startsWith('/uploads/')) used.add(clean);
  };
  add(settings?.logoUrl);
  add(settings?.heroImage);
  (Array.isArray(settings?.heroImages) ? settings.heroImages : []).forEach(add);
  (Array.isArray(products) ? products : []).forEach((p) => {
    add(p.primaryImage);
    add(p.secondaryImage);
    (Array.isArray(p.galleryImages) ? p.galleryImages : []).forEach(add);
    (Array.isArray(p.colors) ? p.colors : []).forEach((c) => {
      add(c?.image);
      add(c?.secondaryImage);
      (Array.isArray(c?.images) ? c.images : []).forEach(add);
    });
  });
  return used;
}

function sanitizeCoupons(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const out = [];
  for (const item of list) {
    const code = String(item?.code || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (code.length < 3 || code.length > 20 || seen.has(code)) continue;
    const type = item?.type === 'flat' ? 'flat' : 'percent';
    const rawVal = Number(item?.value || 0);
    if (!Number.isFinite(rawVal) || rawVal <= 0) continue;
    const value = type === 'percent' ? Math.min(90, rawVal) : Math.round(rawVal);
    const minOrder = Math.max(0, Math.round(Number(item?.minOrder || 0) || 0));
    seen.add(code);
    out.push({ code, type, value, minOrder, active: item?.active !== false });
  }
  return out;
}

function calculateTotalsFromSettings(settings, subtotal, couponCode) {
  const safeSubtotal = Math.max(0, Math.round(Number(subtotal || 0)));
  const freeThreshold = Math.max(0, Number(settings?.freeShippingThresholdUSD ?? 2500));
  const flatShipping = Math.max(0, Math.round(Number(settings?.shippingChargeINR ?? 149)));
  const gstPercent = Math.min(28, Math.max(0, Number(settings?.gstPercent ?? 5)));
  const gstInclusive = settings?.gstInclusive !== false;

  let appliedCoupon = null;
  let discountAmount = 0;
  let couponError = null;
  const cleanCode = String(couponCode || '').trim().toUpperCase();
  if (cleanCode) {
    const coupons = Array.isArray(settings?.coupons) ? settings.coupons : [];
    const found = coupons.find((c) => String(c.code || '').toUpperCase() === cleanCode && c.active !== false);
    if (!found) {
      couponError = 'Invalid or inactive discount code.';
    } else if (safeSubtotal < Number(found.minOrder || 0)) {
      couponError = `Minimum order of ₹${Number(found.minOrder).toLocaleString('en-IN')} required for ${found.code}.`;
    } else {
      appliedCoupon = found;
      discountAmount =
        found.type === 'flat'
          ? Math.min(safeSubtotal, Math.round(Number(found.value || 0)))
          : Math.min(safeSubtotal, Math.round((safeSubtotal * Number(found.value || 0)) / 100));
    }
  }

  const discountedSubtotal = Math.max(0, safeSubtotal - discountAmount);
  const shippingCharge = discountedSubtotal === 0 || discountedSubtotal >= freeThreshold ? 0 : flatShipping;
  const gstAmount =
    gstPercent <= 0
      ? 0
      : gstInclusive
        ? Math.round((discountedSubtotal * gstPercent) / (100 + gstPercent))
        : Math.round((discountedSubtotal * gstPercent) / 100);
  const total = gstInclusive
    ? discountedSubtotal + shippingCharge
    : discountedSubtotal + gstAmount + shippingCharge;

  return {
    subtotal: safeSubtotal,
    discountCode: appliedCoupon ? appliedCoupon.code : null,
    discountAmount,
    discountedSubtotal,
    shippingCharge,
    freeShippingThreshold: freeThreshold,
    gstPercent,
    gstInclusive,
    gstAmount,
    total,
    couponError,
  };
}

function sanitizeColors(rawColors) {
  if (!Array.isArray(rawColors)) return [];
  return rawColors
    .map((c) => {
      const name = String(c?.name || '').trim() || 'Default';
      const hex = /^#[0-9A-Fa-f]{6}$/.test(String(c?.hex || '').trim()) ? String(c.hex).trim() : '#111111';
      const imgs = (Array.isArray(c?.images) ? c.images : c?.image ? [c.image] : [])
        .map((u) => String(u || '').trim())
        .filter(isValidImageUrl)
        .slice(0, 4);
      return { name, hex, ...(imgs.length ? { image: imgs[0], images: imgs } : {}) };
    })
    .filter(Boolean);
}

function generateUniqueOrderId(orders) {
  const existing = new Set((Array.isArray(orders) ? orders : []).map((o) => o.orderId));
  for (let i = 0; i < 20; i += 1) {
    const candidate = `AB-${Math.floor(100000 + Math.random() * 900000)}`;
    if (!existing.has(candidate)) return candidate;
  }
  return `AB-${Date.now().toString().slice(-6)}`;
}

async function uploadToCloudinary(dataUrl, safeBase) {
  const cloud = String(process.env.CLOUDINARY_CLOUD_NAME || '').trim();
  const preset = String(process.env.CLOUDINARY_UPLOAD_PRESET || '').trim();
  const apiKey = String(process.env.CLOUDINARY_API_KEY || '').trim();
  const apiSecret = String(process.env.CLOUDINARY_API_SECRET || '').trim();
  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloud)}/image/upload`;
  const form = new FormData();
  form.append('file', dataUrl);
  form.append('folder', 'aditi-boutique');
  form.append('public_id', `${safeBase}-${Date.now()}`);

  if (apiKey && apiSecret) {
    const timestamp = Math.floor(Date.now() / 1000);
    const paramsToSign = `folder=aditi-boutique&public_id=${form.get('public_id')}&timestamp=${timestamp}`;
    const signature = crypto.createHash('sha1').update(`${paramsToSign}${apiSecret}`).digest('hex');
    form.append('api_key', apiKey);
    form.append('timestamp', String(timestamp));
    form.append('signature', signature);
  } else {
    form.append('upload_preset', preset);
  }

  const response = await fetch(endpoint, { method: 'POST', body: form });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || !payload.secure_url) {
    throw new Error(payload.error?.message || 'Cloudinary upload failed.');
  }
  return { url: payload.secure_url, publicId: payload.public_id };
}

// Local JSON fallback helpers (used only when DATABASE_URL is not set)
function ensureStorage() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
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
      carts: {},
      orders: [],
      newsletter: [],
      admins: [],
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2), 'utf8');
  }
}

function readDB() {
  ensureStorage();
  const data = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  if (!data.settings) data.settings = { ...SEED_SETTINGS };
  if (!Array.isArray(data.products)) data.products = [];
  if (!Array.isArray(data.customers)) data.customers = [];
  if (!Array.isArray(data.orders)) data.orders = [];
  if (!Array.isArray(data.newsletter)) data.newsletter = [];
  if (!Array.isArray(data.admins)) data.admins = [];
  if (!Array.isArray(data.cart)) data.cart = [];
  if (!data.carts || typeof data.carts !== 'object') {
    data.carts = data.cart.length ? { default: data.cart } : {};
  }
  return data;
}

function writeDB(data) {
  ensureStorage();
  const payload = JSON.stringify(data, null, 2);
  const tmpFile = `${DB_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmpFile, payload, 'utf8');
  try {
    fs.renameSync(tmpFile, DB_FILE);
  } catch {
    fs.writeFileSync(DB_FILE, payload, 'utf8');
    try { fs.unlinkSync(tmpFile); } catch {}
  }
}

function buildClientsWorkbookBuffer(customers) {
  const rows = (customers || []).map((c) => ({
    'Customer ID': c.customerId,
    'Full Name': c.fullName,
    Email: c.email,
    Phone: c.phone,
    'City / Address': c.address,
    'Created At': c.createdAt,
    'Last Login': c.lastLoginAt,
  }));
  const worksheet = XLSX.utils.json_to_sheet(rows);
  worksheet['!cols'] = [{ wch: 14 }, { wch: 22 }, { wch: 28 }, { wch: 18 }, { wch: 26 }, { wch: 24 }, { wch: 24 }];
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Clients');
  return XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
}

function syncClientsExcel(customers) {
  if (IS_VERCEL) return;
  try {
    ensureStorage();
    fs.writeFileSync(EXCEL_FILE, buildClientsWorkbookBuffer(customers));
  } catch {
    // Ignore filesystem errors on read-only environments
  }
}

function deleteLocalUpload(url) {
  try {
    const clean = String(url || '').trim();
    if (!clean.startsWith('/uploads/')) return false;
    const fileName = path.basename(clean);
    if (!fileName || fileName === '.' || fileName === '..') return false;
    const resolvedDir = path.resolve(UPLOADS_DIR);
    const filePath = path.resolve(UPLOADS_DIR, fileName);
    if (!filePath.startsWith(resolvedDir + path.sep)) return false;
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

async function deleteStoredUpload(url) {
  const clean = String(url || '').trim();
  if (!clean.startsWith('/uploads/')) return { skipped: true, deleted: null };
  const fileName = path.basename(clean);
  if (isNeonConfigured()) {
    const deleted = await pgDeleteUpload(fileName);
    deleteLocalUpload(clean);
    return { deleted: deleted ? fileName : null, missing: !deleted };
  }
  const deleted = deleteLocalUpload(clean);
  return { deleted: deleted ? fileName : null, missing: !deleted };
}

async function getSettingsUnified() {
  if (isNeonConfigured()) {
    const s = await pgGetSettings();
    return { ...SEED_SETTINGS, ...s };
  }
  const db = readDB();
  return { ...SEED_SETTINGS, ...(db.settings || {}) };
}

async function getAdminsUnified() {
  if (isNeonConfigured()) return pgListAdmins();
  const db = readDB();
  return Array.isArray(db.admins) ? db.admins : [];
}

async function getProductsUnified() {
  if (isNeonConfigured()) return pgListProducts();
  return readDB().products;
}

async function getOrdersUnified() {
  if (isNeonConfigured()) return pgListOrders();
  return readDB().orders;
}

async function getCustomersUnified() {
  if (isNeonConfigured()) return pgListCustomers();
  return readDB().customers;
}

async function getRegisteredPhonesForOrder(order) {
  const phones = new Set();
  const add = (val) => {
    const norm = normalizeIndianPhone(val);
    if (norm) phones.add(norm);
  };
  add(order?.customerPhone);
  add(order?.shippingAddress?.phone);
  if (order?.customerEmail) {
    const emailLower = String(order.customerEmail).trim().toLowerCase();
    const customer = isNeonConfigured()
      ? await pgFindCustomerByEmail(emailLower)
      : (readDB().customers || []).find((c) => String(c.email || '').trim().toLowerCase() === emailLower);
    if (customer) add(customer.phone);
  }
  return phones;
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

function resolveCartId(req) {
  const raw = String(req.headers['x-cart-id'] || req.query?.cartId || 'default')
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 64);
  return raw || 'default';
}

function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

const requireAdmin = asyncHandler(async (req, res, next) => {
  const session = verifyAdminToken(extractAdminToken(req));
  if (!session) {
    return res.status(401).json({ ok: false, error: 'Admin authentication required.' });
  }
  const admins = await getAdminsUnified();
  if (admins.length > 0 && !admins.some((a) => a.username === session.user)) {
    return res.status(401).json({
      ok: false,
      error: 'Default admin login has been replaced. Please sign in with your registered account.',
    });
  }
  req.adminUser = session.user;
  return next();
});

const DIST_DIR = path.join(__dirname, 'dist');
const DIST_INDEX = path.join(DIST_DIR, 'index.html');

app.use(express.json({ limit: '15mb' }));

// Never cache API responses (live Neon PostgreSQL data on every request)
app.use('/api', (req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  next();
});

if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
}
app.use('/Assets', express.static(path.join(__dirname, 'Assets')));
app.use('/uploads', express.static(UPLOADS_DIR));

// Fallback serving for images stored permanently in Neon PostgreSQL `uploads` table
app.get('/uploads/:filename', asyncHandler(async (req, res) => {
  const safeName = path.basename(String(req.params.filename || ''));
  if (!safeName || !isNeonConfigured()) {
    return res.status(404).end();
  }
  const record = await pgGetUpload(safeName);
  if (!record) {
    return res.status(404).end();
  }
  const buf = Buffer.from(record.data_base64, 'base64');
  res.setHeader('Content-Type', record.mime_type || 'image/jpeg');
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  return res.send(buf);
}));

// Admin CMS shortcut
app.get(['/admin', '/admin/*'], (req, res) => {
  if (fs.existsSync(DIST_INDEX)) return res.sendFile(DIST_INDEX);
  return res.sendFile(path.join(__dirname, 'admin.html'));
});

// Health check
app.get('/api/health', asyncHandler(async (req, res) => {
  let dbHealthy = true;
  let dbError = null;
  if (isNeonConfigured()) {
    try {
      await ensureSchema();
    } catch (err) {
      dbHealthy = false;
      dbError = err.message || 'Database connection error';
    }
  }
  res.status(dbHealthy ? 200 : 500).json({
    ok: dbHealthy,
    service: 'aditi-boutique-api',
    database: getDatabaseInfo(),
    storage: getStorageInfo(),
    liveTrackingProviders: getLiveTrackingProviders(),
    ...(dbError ? { error: dbError } : {}),
    timestamp: new Date().toISOString(),
  });
}));

// Admin Sales & Inventory Overview
app.get('/api/admin/stats', requireAdmin, asyncHandler(async (req, res) => {
  const [orders, products, customers, newsletterCount] = await Promise.all([
    getOrdersUnified(),
    getProductsUnified(),
    getCustomersUnified(),
    isNeonConfigured() ? pgNewsletterCount() : Promise.resolve((readDB().newsletter || []).length),
  ]);
  const activeOrders = orders.filter((o) => o.status !== 'Cancelled');
  const totalRevenue = activeOrders.reduce((sum, o) => sum + Number(o.total ?? o.subtotalUSD ?? 0), 0);
  res.json({
    ok: true,
    stats: {
      totalRevenue: Math.round(totalRevenue),
      totalOrders: orders.length,
      pendingOrders: orders.filter((o) => o.status === 'Pending Confirmation').length,
      deliveredOrders: orders.filter((o) => o.status === 'Delivered').length,
      cancelledOrders: orders.filter((o) => o.status === 'Cancelled').length,
      totalProducts: products.length,
      lowStockCount: products.filter((p) => Number(p.stock ?? 0) > 0 && Number(p.stock ?? 0) <= 5).length,
      outOfStockCount: products.filter((p) => Number(p.stock ?? 0) <= 0).length,
      totalCustomers: customers.length,
      newsletterCount,
      database: getDatabaseInfo(),
      storage: getStorageInfo(),
      liveTrackingProviders: getLiveTrackingProviders(),
    },
  });
}));

// Admin Auth
app.get('/api/admin/status', asyncHandler(async (req, res) => {
  const admins = await getAdminsUnified();
  res.json({ ok: true, hasRegisteredAdmin: admins.length > 0, database: getDatabaseInfo().mode });
}));

app.post('/api/admin/login', asyncHandler(async (req, res) => {
  const { username, password } = req.body || {};
  const inputUser = String(username || '').trim();
  const inputLower = inputUser.toLowerCase();
  const inputPass = String(password || '');
  const admins = await getAdminsUnified();

  if (admins.length > 0) {
    const matched = admins.find(
      (a) => a.username?.toLowerCase() === inputLower || a.email?.toLowerCase() === inputLower
    );
    if (!matched || !verifyPassword(inputPass, matched.passwordHash)) {
      return res.status(401).json({ ok: false, error: 'Invalid admin username or password.' });
    }
    return res.json({ ok: true, token: signAdminToken(matched.username), username: matched.username });
  }

  const settings = await getSettingsUnified();
  const customHash = settings?.adminPasswordHash;
  const userOk = inputUser === ADMIN_USER;
  const passOk = customHash ? verifyPassword(inputPass, customHash) : inputPass === DEFAULT_ADMIN_PASS;
  if (!userOk || !passOk) {
    return res.status(401).json({ ok: false, error: 'Invalid admin username or password.' });
  }
  return res.json({ ok: true, token: signAdminToken(ADMIN_USER), username: ADMIN_USER });
}));

app.post('/api/admin/register', asyncHandler(async (req, res) => {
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

  const admins = await getAdminsUnified();
  const exists = admins.some(
    (a) => a.username?.toLowerCase() === cleanUser.toLowerCase() || a.email?.toLowerCase() === cleanEmail
  );
  if (exists) {
    return res.status(409).json({ ok: false, error: 'Admin username or email already exists.' });
  }

  const newAdmin = {
    username: cleanUser,
    email: cleanEmail,
    passwordHash: hashPassword(cleanPass),
    createdAt: new Date().toISOString(),
  };

  if (isNeonConfigured()) {
    await pgInsertAdmin(newAdmin);
    await pgSetLegacyAdminHash(null);
  } else {
    const db = readDB();
    db.admins = Array.isArray(db.admins) ? db.admins : [];
    if (db.settings && 'adminPasswordHash' in db.settings) delete db.settings.adminPasswordHash;
    db.admins.push(newAdmin);
    writeDB(db);
  }

  res.status(201).json({ ok: true, token: signAdminToken(cleanUser), username: cleanUser, hasRegisteredAdmin: true });
}));

app.post('/api/admin/forgot-password', asyncHandler(async (req, res) => {
  const { usernameOrEmail, studioKey, newPassword } = req.body || {};
  const target = String(usernameOrEmail || '').trim().toLowerCase();
  const nextPass = String(newPassword || '');

  if (!target) return res.status(400).json({ ok: false, error: 'Enter your admin username or email.' });
  if (String(studioKey || '').trim() !== ADMIN_SETUP_KEY) {
    return res.status(403).json({ ok: false, error: 'Invalid Studio Setup Key.' });
  }
  if (nextPass.length < 6) {
    return res.status(400).json({ ok: false, error: 'New password must be at least 6 characters.' });
  }

  const admins = await getAdminsUnified();
  const matched = admins.find(
    (a) => a.username?.toLowerCase() === target || a.email?.toLowerCase() === target
  );

  if (matched) {
    const hash = hashPassword(nextPass);
    if (isNeonConfigured()) {
      await pgUpdateAdminPasswordByUsername(matched.username, hash);
    } else {
      const db = readDB();
      const idx = db.admins.findIndex((a) => a.username === matched.username);
      if (idx !== -1) db.admins[idx].passwordHash = hash;
      writeDB(db);
    }
    return res.json({ ok: true });
  }

  if (admins.length === 0 && target === ADMIN_USER.toLowerCase()) {
    const hash = hashPassword(nextPass);
    if (isNeonConfigured()) {
      await pgSetLegacyAdminHash(hash);
    } else {
      const db = readDB();
      db.settings = { ...SEED_SETTINGS, ...(db.settings || {}), adminPasswordHash: hash };
      writeDB(db);
    }
    return res.json({ ok: true });
  }

  return res.status(404).json({ ok: false, error: 'No admin account found for that username or email.' });
}));

app.get('/api/admin/verify', requireAdmin, (req, res) => {
  res.json({ ok: true, username: req.adminUser });
});

app.post('/api/admin/change-password', requireAdmin, asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (!newPassword || String(newPassword).length < 6) {
    return res.status(400).json({ ok: false, error: 'New password must be at least 6 characters.' });
  }
  const admins = await getAdminsUnified();
  const matched = admins.find((a) => a.username === req.adminUser);

  if (matched) {
    if (!verifyPassword(String(currentPassword || ''), matched.passwordHash)) {
      return res.status(401).json({ ok: false, error: 'Current password is incorrect.' });
    }
    const hash = hashPassword(String(newPassword));
    if (isNeonConfigured()) {
      await pgUpdateAdminPasswordByUsername(matched.username, hash);
    } else {
      const db = readDB();
      const idx = db.admins.findIndex((a) => a.username === req.adminUser);
      if (idx !== -1) db.admins[idx].passwordHash = hash;
      writeDB(db);
    }
    return res.json({ ok: true });
  }

  if (admins.length > 0) {
    return res.status(404).json({ ok: false, error: 'Admin account not found.' });
  }

  const settings = await getSettingsUnified();
  const customHash = settings?.adminPasswordHash;
  const currentOk = customHash
    ? verifyPassword(String(currentPassword || ''), customHash)
    : String(currentPassword || '') === DEFAULT_ADMIN_PASS;
  if (!currentOk) {
    return res.status(401).json({ ok: false, error: 'Current password is incorrect.' });
  }
  const hash = hashPassword(String(newPassword));
  if (isNeonConfigured()) {
    await pgSetLegacyAdminHash(hash);
  } else {
    const db = readDB();
    db.settings = { ...SEED_SETTINGS, ...(db.settings || {}), adminPasswordHash: hash };
    writeDB(db);
  }
  return res.json({ ok: true });
}));

// Site Settings (CMS)
app.get('/api/settings', asyncHandler(async (req, res) => {
  const settings = await getSettingsUnified();
  res.json({ settings: sanitizeSettings(settings) });
}));

app.put('/api/settings', requireAdmin, asyncHandler(async (req, res) => {
  const raw = req.body || {};
  const updates = {};
  [
    'brandName', 'logoUrl', 'heroEyebrow', 'heroHeadline', 'heroSubcopy', 'heroCtaText',
    'heroImage', 'adminWhatsApp', 'newsletterCopy', 'footerCopyright', 'upiMerchantName',
    'saleBadgeText', 'saleBadgeColor', 'promoBannerText',
  ].forEach((f) => {
    if (raw[f] !== undefined) updates[f] = String(raw[f] ?? '').trim();
  });
  if (raw.heroImages !== undefined) {
    updates.heroImages = Array.isArray(raw.heroImages)
      ? raw.heroImages.map((u) => String(u || '').trim()).filter(isValidImageUrl)
      : [];
  }
  if (raw.heroSwipeMs !== undefined) {
    updates.heroSwipeMs = Math.max(500, Math.round(Number(raw.heroSwipeMs) || 5000));
  }
  if (raw.builtinCategories !== undefined && Array.isArray(raw.builtinCategories)) {
    updates.builtinCategories = raw.builtinCategories.map((c) => String(c || '').trim()).filter(Boolean);
  }
  if (raw.categories !== undefined && Array.isArray(raw.categories)) {
    updates.categories = raw.categories.map((c) => String(c || '').trim()).filter(Boolean);
  }
  if (raw.categoryMenus !== undefined && raw.categoryMenus && typeof raw.categoryMenus === 'object') {
    updates.categoryMenus = raw.categoryMenus;
  }
  if (raw.freeShippingThresholdUSD !== undefined) {
    const val = Number(raw.freeShippingThresholdUSD);
    if (!Number.isFinite(val) || val < 0) return res.status(400).json({ ok: false, error: 'Free shipping threshold must be 0 or more.' });
    updates.freeShippingThresholdUSD = Math.round(val);
  }
  if (raw.shippingChargeINR !== undefined) {
    const val = Number(raw.shippingChargeINR);
    if (!Number.isFinite(val) || val < 0) return res.status(400).json({ ok: false, error: 'Shipping charge must be 0 or more.' });
    updates.shippingChargeINR = Math.round(val);
  }
  if (raw.gstPercent !== undefined) {
    const val = Number(raw.gstPercent);
    if (!Number.isFinite(val) || val < 0 || val > 28) return res.status(400).json({ ok: false, error: 'GST percentage must be between 0 and 28.' });
    updates.gstPercent = Math.round(val * 100) / 100;
  }
  if (raw.gstInclusive !== undefined) updates.gstInclusive = Boolean(raw.gstInclusive);
  if (raw.codEnabled !== undefined) updates.codEnabled = Boolean(raw.codEnabled);
  if (raw.upiId !== undefined) {
    const upi = String(raw.upiId || '').trim();
    if (!isValidUpiId(upi)) return res.status(400).json({ ok: false, error: 'Invalid UPI ID format (example: aditiboutique@upi).' });
    updates.upiId = upi;
  }
  if (raw.coupons !== undefined) updates.coupons = sanitizeCoupons(raw.coupons);
  updates.defaultCurrency = 'INR';

  const current = await getSettingsUnified();
  const products = await getProductsUnified();
  const prevLogoUrl = String(current?.logoUrl || '').trim();
  const usedBefore = collectUsedUploadUrlsFromData(current, products);
  const merged = { ...current, ...updates };

  let saved;
  if (isNeonConfigured()) {
    saved = await pgSaveSettings(merged);
  } else {
    const db = readDB();
    db.settings = merged;
    writeDB(db);
    saved = merged;
  }

  if (
    updates.logoUrl !== undefined &&
    updates.logoUrl !== prevLogoUrl &&
    prevLogoUrl.startsWith('/uploads/') &&
    !collectUsedUploadUrlsFromData(saved, products).has(prevLogoUrl) &&
    usedBefore.has(prevLogoUrl)
  ) {
    await deleteStoredUpload(prevLogoUrl);
  }
  res.json({ ok: true, settings: sanitizeSettings(saved) });
}));

// Coupon validation
app.post('/api/coupons/validate', asyncHandler(async (req, res) => {
  const { code, subtotal } = req.body || {};
  const settings = await getSettingsUnified();
  const result = calculateTotalsFromSettings(settings, subtotal, code);
  if (result.couponError) return res.status(400).json({ ok: false, error: result.couponError });
  if (!result.discountCode) return res.status(400).json({ ok: false, error: 'Please enter a coupon code.' });
  const appliedCouponMeta = (Array.isArray(settings?.coupons) ? settings.coupons : []).find(
    (c) => String(c.code || '').toUpperCase() === result.discountCode && c.active !== false
  );
  res.json({ ok: true, ...result, coupon: appliedCouponMeta || null });
}));

// Image Upload (Cloudinary > Neon PostgreSQL `uploads` table > local disk `/uploads`)
app.post('/api/upload', requireAdmin, asyncHandler(async (req, res) => {
  const { filename, dataUrl } = req.body || {};
  if (!dataUrl || typeof dataUrl !== 'string') {
    return res.status(400).json({ ok: false, error: 'No image data received.' });
  }
  const match = dataUrl.match(/^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/i);
  if (!match) {
    return res.status(400).json({ ok: false, error: 'Only JPG, JPEG, PNG, and WebP images are supported.' });
  }
  const claimedExt = ALLOWED_IMAGE_EXT.get(match[1].toLowerCase());
  const buf = Buffer.from(match[2], 'base64');
  if (!buf.length || buf.length > MAX_UPLOAD_BYTES) {
    return res.status(400).json({ ok: false, error: 'Image size must be between 1 byte and 5 MB.' });
  }
  const detectedExt = detectImageTypeFromBuffer(buf);
  if (!detectedExt || !claimedExt) {
    return res.status(400).json({ ok: false, error: 'Invalid or corrupted image file. Please upload a valid JPG, PNG, or WebP photo.' });
  }
  const safeBase = String(filename || 'image').replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 40) || 'image';

  if (isCloudinaryConfigured()) {
    const uploaded = await uploadToCloudinary(dataUrl, safeBase);
    return res.json({ ok: true, url: uploaded.url, publicId: uploaded.publicId, storage: 'cloudinary', persistent: true });
  }

  const outName = `${safeBase}-${Date.now()}-${crypto.randomBytes(2).toString('hex')}.${detectedExt}`;
  if (isNeonConfigured()) {
    await pgSaveUpload({
      filename: outName,
      mimeType: EXT_TO_MIME[detectedExt] || 'image/jpeg',
      sizeBytes: buf.length,
      base64: match[2],
    });
    return res.json({ ok: true, url: `/uploads/${outName}`, storage: 'neon-postgres', persistent: true });
  }

  ensureStorage();
  fs.writeFileSync(path.join(UPLOADS_DIR, outName), buf);
  return res.json({ ok: true, url: `/uploads/${outName}`, storage: 'local', persistent: !IS_VERCEL });
}));

app.get('/api/uploads', requireAdmin, asyncHandler(async (req, res) => {
  const [settings, products] = await Promise.all([getSettingsUnified(), getProductsUnified()]);
  const used = collectUsedUploadUrlsFromData(settings, products);

  if (isNeonConfigured()) {
    const rows = await pgListUploads();
    return res.json({
      uploads: rows.map((f) => ({ ...f, inUse: used.has(f.url) })),
      storage: getStorageInfo(),
    });
  }

  ensureStorage();
  const files = fs
    .readdirSync(UPLOADS_DIR)
    .filter((f) => /\.(jpg|jpeg|png|webp)$/i.test(f))
    .map((f) => {
      const stat = fs.statSync(path.join(UPLOADS_DIR, f));
      const url = `/uploads/${f}`;
      return {
        filename: f,
        url,
        inUse: used.has(url),
        sizeKB: Math.max(1, Math.round(stat.size / 1024)),
        uploadedAt: stat.mtime.toISOString(),
      };
    })
    .sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
  res.json({ uploads: files, storage: getStorageInfo() });
}));

app.delete('/api/upload', requireAdmin, asyncHandler(async (req, res) => {
  const result = await deleteStoredUpload(req.body?.url);
  res.json({ ok: true, ...result });
}));

// Products CRUD
app.get('/api/products', asyncHandler(async (req, res) => {
  let list = await getProductsUnified();
  const { category, gender, search } = req.query || {};
  if (gender && ['Women', 'Men'].includes(String(gender))) {
    list = list.filter((p) => p.gender === String(gender));
  }
  if (category && !['All', 'Collections'].includes(String(category))) {
    const cat = String(category);
    list = cat === 'New Arrivals' ? list.filter((p) => Boolean(p.isNew)) : list.filter((p) => p.category === cat);
  }
  if (search) {
    const q = String(search).trim().toLowerCase();
    list = list.filter(
      (p) =>
        String(p.title || '').toLowerCase().includes(q) ||
        String(p.category || '').toLowerCase().includes(q) ||
        String(p.subCategory || '').toLowerCase().includes(q) ||
        String(p.sku || '').toLowerCase().includes(q)
    );
  }
  res.json({ products: list });
}));

app.post('/api/products', requireAdmin, asyncHandler(async (req, res) => {
  const body = req.body || {};
  const title = String(body.title || '').trim();
  const price = Number(body.price);
  if (!title) return res.status(400).json({ ok: false, error: 'Product title is required.' });
  if (!Number.isFinite(price) || price <= 0) return res.status(400).json({ ok: false, error: 'Product price must be greater than 0.' });
  const stock = body.stock === undefined || body.stock === '' ? 0 : Math.floor(Number(body.stock));
  if (!Number.isFinite(stock) || stock < 0) return res.status(400).json({ ok: false, error: 'Stock quantity cannot be negative.' });

  const colors = sanitizeColors(body.colors);
  const firstColorImg = colors.find((c) => c.image)?.image || '';
  const primaryImage = isValidImageUrl(body.primaryImage) ? String(body.primaryImage).trim() : firstColorImg;
  if (!primaryImage) return res.status(400).json({ ok: false, error: 'Please upload at least one valid product photo.' });
  const secondColorImg = colors.find((c) => Array.isArray(c.images) && c.images[1])?.images[1] || primaryImage;
  const secondaryImage = isValidImageUrl(body.secondaryImage) ? String(body.secondaryImage).trim() : secondColorImg;
  const originalPriceRaw =
    body.originalPrice === null || body.originalPrice === '' || body.originalPrice === undefined ? null : Number(body.originalPrice);
  const originalPrice =
    originalPriceRaw !== null && Number.isFinite(originalPriceRaw) && originalPriceRaw > price ? Math.round(originalPriceRaw) : null;
  const galleryImages = Array.isArray(body.galleryImages)
    ? body.galleryImages.map((u) => String(u || '').trim()).filter(isValidImageUrl)
    : [];

  const now = new Date().toISOString();
  const product = {
    id: `ab-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`,
    sku: String(body.sku || '').trim() || `AB-${Math.floor(1000 + Math.random() * 9000)}`,
    title,
    category: String(body.category || 'Collections').trim() || 'Collections',
    subCategory: String(body.subCategory || '').trim(),
    gender: body.gender === 'Men' ? 'Men' : 'Women',
    isNew: Boolean(body.isNew),
    price: Math.round(price),
    originalPrice,
    saleLabel: body.saleLabel ? String(body.saleLabel).trim() : null,
    saleColor: /^#[0-9A-Fa-f]{6}$/.test(String(body.saleColor || '')) ? String(body.saleColor) : '#DC2626',
    stock,
    sizes: Array.isArray(body.sizes) && body.sizes.length ? body.sizes.map((s) => String(s).trim()).filter(Boolean) : ['S', 'M', 'L'],
    colors: colors.length ? colors : [{ name: 'Obsidian', hex: '#111111', image: primaryImage, images: [primaryImage] }],
    fabric: String(body.fabric || '').trim(),
    description: String(body.description || '').trim(),
    primaryImage,
    secondaryImage,
    galleryImages,
    createdAt: now,
    updatedAt: now,
  };

  if (isNeonConfigured()) {
    const inserted = await pgInsertProduct(product);
    return res.status(201).json({ ok: true, product: inserted });
  }
  const db = readDB();
  db.products.unshift(product);
  writeDB(db);
  res.status(201).json({ ok: true, product });
}));

app.put('/api/products/:id', requireAdmin, asyncHandler(async (req, res) => {
  const existing = isNeonConfigured()
    ? await pgGetProductById(req.params.id)
    : readDB().products.find((p) => p.id === req.params.id);
  if (!existing) return res.status(404).json({ ok: false, error: 'Product not found.' });

  const updates = req.body || {};
  const nextTitle = updates.title !== undefined ? String(updates.title).trim() : existing.title;
  if (!nextTitle) return res.status(400).json({ ok: false, error: 'Product title cannot be empty.' });
  const nextPrice = updates.price !== undefined ? Number(updates.price) : Number(existing.price);
  if (!Number.isFinite(nextPrice) || nextPrice <= 0) return res.status(400).json({ ok: false, error: 'Product price must be greater than 0.' });
  const nextStock = updates.stock !== undefined ? Math.floor(Number(updates.stock)) : Math.floor(Number(existing.stock ?? 0));
  if (!Number.isFinite(nextStock) || nextStock < 0) return res.status(400).json({ ok: false, error: 'Stock quantity cannot be negative.' });

  const nextColors = updates.colors !== undefined ? sanitizeColors(updates.colors) : existing.colors || [];
  const firstColorImg = nextColors.find((c) => c.image)?.image || existing.primaryImage;
  const nextPrimary = updates.primaryImage !== undefined ? (isValidImageUrl(updates.primaryImage) ? String(updates.primaryImage).trim() : firstColorImg) : existing.primaryImage;
  if (!nextPrimary) return res.status(400).json({ ok: false, error: 'Product must have at least one valid photo.' });
  const secondColorImg = nextColors.find((c) => Array.isArray(c.images) && c.images[1])?.images[1] || nextPrimary;
  const nextSecondary = updates.secondaryImage !== undefined ? (isValidImageUrl(updates.secondaryImage) ? String(updates.secondaryImage).trim() : secondColorImg) : existing.secondaryImage || nextPrimary;
  const rawOriginal = updates.originalPrice === undefined ? existing.originalPrice : updates.originalPrice;
  const nextOriginal =
    rawOriginal === null || rawOriginal === '' ? null : Number.isFinite(Number(rawOriginal)) && Number(rawOriginal) > nextPrice ? Math.round(Number(rawOriginal)) : null;

  const updated = {
    ...existing,
    id: existing.id,
    title: nextTitle,
    sku: updates.sku !== undefined ? String(updates.sku || '').trim() || existing.sku : existing.sku,
    category: updates.category !== undefined ? String(updates.category || 'Collections').trim() : existing.category,
    subCategory: updates.subCategory !== undefined ? String(updates.subCategory || '').trim() : existing.subCategory || '',
    gender: updates.gender !== undefined ? (updates.gender === 'Men' ? 'Men' : 'Women') : existing.gender,
    isNew: updates.isNew !== undefined ? Boolean(updates.isNew) : Boolean(existing.isNew),
    price: Math.round(nextPrice),
    originalPrice: nextOriginal,
    saleLabel: updates.saleLabel !== undefined ? (updates.saleLabel ? String(updates.saleLabel).trim() : null) : existing.saleLabel || null,
    saleColor: updates.saleColor !== undefined ? (/^#[0-9A-Fa-f]{6}$/.test(String(updates.saleColor || '')) ? String(updates.saleColor) : '#DC2626') : existing.saleColor || '#DC2626',
    stock: nextStock,
    sizes: updates.sizes !== undefined && Array.isArray(updates.sizes) && updates.sizes.length ? updates.sizes.map((s) => String(s).trim()).filter(Boolean) : existing.sizes,
    colors: nextColors.length ? nextColors : existing.colors,
    fabric: updates.fabric !== undefined ? String(updates.fabric || '').trim() : existing.fabric || '',
    description: updates.description !== undefined ? String(updates.description || '').trim() : existing.description || '',
    primaryImage: nextPrimary,
    secondaryImage: nextSecondary,
    galleryImages: updates.galleryImages !== undefined && Array.isArray(updates.galleryImages) ? updates.galleryImages.map((u) => String(u || '').trim()).filter(isValidImageUrl) : existing.galleryImages || [],
    updatedAt: new Date().toISOString(),
  };

  if (isNeonConfigured()) {
    const saved = await pgUpdateProduct(updated);
    return res.json({ ok: true, product: saved });
  }
  const db = readDB();
  const idx = db.products.findIndex((p) => p.id === req.params.id);
  db.products[idx] = updated;
  writeDB(db);
  res.json({ ok: true, product: updated });
}));

app.delete('/api/products/:id', requireAdmin, asyncHandler(async (req, res) => {
  let target;
  if (isNeonConfigured()) {
    target = await pgDeleteProduct(req.params.id);
  } else {
    const db = readDB();
    target = db.products.find((p) => p.id === req.params.id);
    if (target) {
      db.products = db.products.filter((p) => p.id !== req.params.id);
      writeDB(db);
    }
  }
  if (!target) return res.status(404).json({ ok: false, error: 'Product not found.' });

  const [settings, remainingProducts] = await Promise.all([getSettingsUnified(), getProductsUnified()]);
  const stillUsed = collectUsedUploadUrlsFromData(settings, remainingProducts);
  const removedUrls = new Set([
    target.primaryImage,
    target.secondaryImage,
    ...(Array.isArray(target.galleryImages) ? target.galleryImages : []),
  ]);
  (Array.isArray(target.colors) ? target.colors : []).forEach((c) => {
    if (c?.image) removedUrls.add(c.image);
    (Array.isArray(c?.images) ? c.images : []).forEach((u) => removedUrls.add(u));
  });
  for (const u of removedUrls) {
    if (typeof u === 'string' && u.startsWith('/uploads/') && !stillUsed.has(u)) {
      await deleteStoredUpload(u);
    }
  }
  res.json({ ok: true });
}));

// Customers
app.get('/api/customers', requireAdmin, asyncHandler(async (req, res) => {
  const customers = await getCustomersUnified();
  res.json({ customers: customers.map(sanitizeCustomer) });
}));

app.post('/api/customers/register', asyncHandler(async (req, res) => {
  const { fullName, email, phone, address, password } = req.body || {};
  if (!fullName || !email || !phone || !address || !password) {
    return res.status(400).json({ ok: false, error: 'All fields are required.' });
  }
  const normalizedPhone = normalizeIndianPhone(phone);
  if (!isValidIndianPhone(normalizedPhone)) {
    return res.status(400).json({ ok: false, error: 'Please enter a valid 10-digit Indian mobile number.' });
  }
  if (String(password).length < 6) {
    return res.status(400).json({ ok: false, error: 'Password must be at least 6 characters.' });
  }
  const normalizedEmail = String(email).trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return res.status(400).json({ ok: false, error: 'Please enter a valid email address.' });
  }

  const existing = isNeonConfigured()
    ? await pgFindCustomerByEmail(normalizedEmail)
    : readDB().customers.find((c) => c.email === normalizedEmail);
  if (existing) {
    return res.status(409).json({ ok: false, error: 'An account with this email already exists. Please sign in.' });
  }

  const now = new Date().toISOString();
  const newCustomer = {
    customerId: `CL-${Math.floor(10000 + Math.random() * 90000)}`,
    fullName: String(fullName).trim(),
    email: normalizedEmail,
    phone: `+91 ${normalizedPhone}`,
    address: String(address).trim(),
    passwordHash: hashPassword(String(password)),
    createdAt: now,
    lastLoginAt: now,
  };

  if (isNeonConfigured()) {
    const saved = await pgInsertCustomer(newCustomer);
    return res.status(201).json({ ok: true, customer: sanitizeCustomer(saved) });
  }
  const db = readDB();
  db.customers.push(newCustomer);
  writeDB(db);
  syncClientsExcel(db.customers);
  res.status(201).json({ ok: true, customer: sanitizeCustomer(newCustomer) });
}));

app.post('/api/customers/login', asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const existing = isNeonConfigured()
    ? await pgFindCustomerByEmail(normalizedEmail)
    : readDB().customers.find((c) => c.email === normalizedEmail);
  if (!existing) {
    return res.status(404).json({ ok: false, error: 'No account found for this email. Please create an account.' });
  }
  if (!verifyPassword(String(password || ''), existing.passwordHash)) {
    return res.status(401).json({ ok: false, error: 'Incorrect password. Please try again.' });
  }

  const now = new Date().toISOString();
  if (isNeonConfigured()) {
    const updated = await pgTouchCustomerLogin(normalizedEmail, now);
    return res.json({ ok: true, customer: sanitizeCustomer(updated || existing) });
  }
  const db = readDB();
  const found = db.customers.find((c) => c.email === normalizedEmail);
  if (found) found.lastLoginAt = now;
  writeDB(db);
  syncClientsExcel(db.customers);
  res.json({ ok: true, customer: sanitizeCustomer(found || existing) });
}));

app.get(['/api/customers/export', '/api/customers/export.xlsx'], requireAdmin, asyncHandler(async (req, res) => {
  const customers = await getCustomersUnified();
  const buf = buildClientsWorkbookBuffer(customers);
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename="Aditi_Boutique_Clients.xlsx"');
  return res.send(buf);
}));

// Cart
app.get('/api/cart', asyncHandler(async (req, res) => {
  const cartId = resolveCartId(req);
  if (isNeonConfigured()) {
    const items = await pgGetCart(cartId);
    return res.json({ cart: items });
  }
  const db = readDB();
  res.json({ cart: Array.isArray(db.carts?.[cartId]) ? db.carts[cartId] : [] });
}));

app.put('/api/cart', asyncHandler(async (req, res) => {
  const { cart } = req.body || {};
  if (!Array.isArray(cart)) return res.status(400).json({ ok: false, error: 'Invalid cart payload.' });
  const cartId = resolveCartId(req);
  const clean = cart.slice(0, 50).map((item) => ({
    key: String(item.key || ''),
    productId: String(item.productId || ''),
    size: String(item.size || 'M'),
    color: String(item.color || 'Default'),
    qty: Math.max(1, Math.min(20, Math.floor(Number(item.qty) || 1))),
  }));
  if (isNeonConfigured()) {
    await pgSaveCart(cartId, clean);
    return res.json({ ok: true, cart: clean });
  }
  const db = readDB();
  db.carts = db.carts && typeof db.carts === 'object' ? db.carts : {};
  db.carts[cartId] = clean;
  writeDB(db);
  res.json({ ok: true, cart: clean });
}));

// Orders
app.get('/api/orders', requireAdmin, asyncHandler(async (req, res) => {
  const rawOrders = await getOrdersUnified();
  const orders = rawOrders.map((o) => ({
    ...o,
    officialTrackingUrl: buildOfficialTrackingUrl(o.courierName, o.trackingNumber, o.trackingUrl),
  }));
  res.json({ orders, liveTrackingProviders: getLiveTrackingProviders() });
}));

app.get('/api/orders/track', asyncHandler(async (req, res) => {
  const cleanOrderId = String(req.query?.orderId || '').trim().toUpperCase();
  const cleanPhone = normalizeIndianPhone(req.query?.phone || '');
  if (!cleanOrderId) return res.status(400).json({ ok: false, error: 'Please enter your Order ID (e.g. AB-762450).' });
  if (!isValidIndianPhone(cleanPhone)) {
    return res.status(400).json({ ok: false, error: 'Please enter your valid 10-digit registered mobile number.' });
  }

  const order = isNeonConfigured()
    ? await pgGetOrderById(cleanOrderId)
    : (readDB().orders || []).find((o) => String(o.orderId || '').trim().toUpperCase() === cleanOrderId);
  if (!order) {
    return res.status(404).json({ ok: false, error: 'No order found matching that Order ID and registered phone number.' });
  }
  const phones = await getRegisteredPhonesForOrder(order);
  if (!phones.has(cleanPhone)) {
    return res.status(404).json({ ok: false, error: 'No order found matching that Order ID and registered phone number.' });
  }

  const officialTrackingUrl = buildOfficialTrackingUrl(order.courierName, order.trackingNumber, order.trackingUrl);
  const liveTracking =
    order.trackingNumber && req.query?.live !== '0'
      ? await fetchLiveCourierTracking(order.courierName, order.trackingNumber)
      : {
          available: false,
          provider: null,
          message: order.trackingNumber ? 'Live courier scan lookup skipped.' : 'Courier and AWB tracking number have not been assigned yet.',
          events: [],
        };

  return res.json({
    ok: true,
    order: {
      orderId: order.orderId,
      createdAt: order.createdAt,
      updatedAt: order.trackingUpdatedAt || order.updatedAt || order.createdAt,
      trackingUpdatedAt: order.trackingUpdatedAt || order.updatedAt || order.createdAt,
      confirmedAt: order.confirmedAt || null,
      processingAt: order.processingAt || null,
      shippedAt: order.shippedAt || null,
      outForDeliveryAt: order.outForDeliveryAt || null,
      deliveredAt: order.deliveredAt || null,
      status: order.status,
      statusHistory: order.statusHistory || [{ status: order.status, at: order.createdAt }],
      paymentMethod: order.paymentMethod || 'COD',
      paymentStatus: order.paymentStatus || 'Pending on Delivery',
      courierName: order.courierName || null,
      trackingNumber: order.trackingNumber || null,
      trackingUrl: order.trackingUrl || null,
      officialTrackingUrl: liveTracking?.trackUrl || officialTrackingUrl || null,
      shippingAddress: order.shippingAddress || null,
      city: order.shippingAddress?.city || null,
      state: order.shippingAddress?.state || null,
      pinCode: order.shippingAddress?.pinCode || null,
      currency: order.currency || 'INR',
      subtotal: Number(order.subtotal ?? order.subtotalUSD ?? 0),
      discountCode: order.discountCode || null,
      discountAmount: Number(order.discountAmount || 0),
      shippingCharge: Number(order.shippingCharge || 0),
      gstPercent: Number(order.gstPercent || 0),
      gstInclusive: order.gstInclusive !== false,
      gstAmount: Number(order.gstAmount || 0),
      total: Number(order.total ?? order.subtotalUSD ?? 0),
      subtotalUSD: Number(order.total ?? order.subtotalUSD ?? 0),
      items: (order.items || []).map((i) => ({
        title: i.title,
        size: i.size,
        color: i.color,
        qty: i.qty,
        unitPriceUSD: i.unitPriceUSD ?? i.unitPrice ?? 0,
      })),
    },
    liveTracking,
  });
}));

app.get('/api/orders/:orderId', asyncHandler(async (req, res) => {
  const order = isNeonConfigured()
    ? await pgGetOrderById(req.params.orderId)
    : readDB().orders.find((o) => String(o.orderId || '').toUpperCase() === String(req.params.orderId || '').trim().toUpperCase());
  if (!order) return res.status(404).json({ ok: false, error: 'Order not found.' });

  const officialTrackingUrl = buildOfficialTrackingUrl(order.courierName, order.trackingNumber, order.trackingUrl);
  const adminSession = verifyAdminToken(extractAdminToken(req));
  const queryEmail = String(req.query?.email || '').trim().toLowerCase();
  const queryPhone = normalizeIndianPhone(req.query?.phone || '');
  const phones = isValidIndianPhone(queryPhone) ? await getRegisteredPhonesForOrder(order) : new Set();
  const ownerMatch =
    (Boolean(queryEmail) && String(order.customerEmail || '').trim().toLowerCase() === queryEmail) ||
    (isValidIndianPhone(queryPhone) && phones.has(queryPhone));
  if (adminSession || ownerMatch) {
    return res.json({ ok: true, order: { ...order, officialTrackingUrl } });
  }
  return res.status(401).json({
    ok: false,
    error: 'Please verify your Order ID and registered mobile number on the Track My Order page.',
  });
}));

app.post('/api/orders', asyncHandler(async (req, res) => {
  const {
    items, customerEmail, customerPhone, customerName,
    shippingAddress, paymentMethod, upiReference, couponCode,
  } = req.body || {};
  if (!customerEmail) {
    return res.status(401).json({ ok: false, error: 'Please sign in or create an account before placing an order.' });
  }
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ ok: false, error: 'Order must contain at least one item.' });
  }

  const [settings, allProducts, existingOrders] = await Promise.all([
    getSettingsUnified(),
    getProductsUnified(),
    getOrdersUnified(),
  ]);

  const method = String(paymentMethod || 'COD').toUpperCase();
  if (method === 'COD' && settings.codEnabled === false) {
    return res.status(400).json({ ok: false, error: 'Cash on Delivery is currently disabled.' });
  }
  if (method === 'UPI' && !String(settings.upiId || '').trim()) {
    return res.status(400).json({ ok: false, error: 'UPI payments are not configured by the store yet.' });
  }
  if (!['COD', 'UPI'].includes(method)) {
    return res.status(400).json({ ok: false, error: 'Unsupported payment method.' });
  }

  const addr = shippingAddress || {};
  const shipName = String(addr.fullName || customerName || '').trim();
  const shipPhone = normalizeIndianPhone(String(addr.phone || customerPhone || '').trim());
  const shipLine = String(addr.addressLine || '').trim();
  const shipCity = String(addr.city || '').trim();
  const shipState = String(addr.state || '').trim();
  const shipPin = String(addr.pinCode || '').trim();

  if (shippingAddress) {
    if (!shipName) return res.status(400).json({ ok: false, error: 'Recipient full name is required.' });
    if (!isValidIndianPhone(shipPhone)) return res.status(400).json({ ok: false, error: 'Enter a valid 10-digit Indian mobile number.' });
    if (!shipLine || shipLine.length < 5) return res.status(400).json({ ok: false, error: 'Please enter a complete shipping street address.' });
    if (!shipCity || !shipState) return res.status(400).json({ ok: false, error: 'City and State are required.' });
    if (!isValidPinCode(shipPin)) return res.status(400).json({ ok: false, error: 'Enter a valid 6-digit Indian PIN code.' });
  }

  const qtyByProduct = new Map();
  const verifiedItems = [];
  let computedSubtotal = 0;

  for (const rawItem of items) {
    const prod = allProducts.find((p) => p.id === rawItem.productId);
    if (!prod) return res.status(404).json({ ok: false, error: `Product no longer available: ${rawItem.title || rawItem.productId}` });
    const qty = Math.floor(Number(rawItem.qty || 0));
    if (!Number.isFinite(qty) || qty <= 0 || qty > 20) return res.status(400).json({ ok: false, error: `Invalid quantity for ${prod.title}.` });
    const nextTotalQty = (qtyByProduct.get(prod.id) || 0) + qty;
    const availableStock = Math.floor(Number(prod.stock ?? 0));
    if (availableStock < nextTotalQty) {
      return res.status(409).json({
        ok: false,
        error: availableStock <= 0 ? `${prod.title} is currently out of stock.` : `Only ${availableStock} unit(s) of ${prod.title} left in stock.`,
      });
    }
    qtyByProduct.set(prod.id, nextTotalQty);
    const unitPrice = Math.round(Number(prod.price || 0));
    computedSubtotal += unitPrice * qty;
    verifiedItems.push({
      productId: prod.id,
      sku: prod.sku || '',
      title: prod.title,
      size: String(rawItem.size || 'M'),
      color: String(rawItem.color || prod.colors?.[0]?.name || 'Default'),
      qty,
      unitPriceUSD: unitPrice,
      unitPrice,
    });
  }

  const totals = calculateTotalsFromSettings(settings, computedSubtotal, couponCode);
  if (couponCode && totals.couponError) return res.status(400).json({ ok: false, error: totals.couponError });

  const now = new Date().toISOString();
  const order = {
    orderId: generateUniqueOrderId(existingOrders),
    createdAt: now,
    updatedAt: now,
    trackingUpdatedAt: now,
    customerEmail: String(customerEmail).trim().toLowerCase(),
    customerPhone: isValidIndianPhone(shipPhone) ? `+91 ${shipPhone}` : customerPhone || null,
    customerName: shipName || customerName || null,
    shippingAddress: shippingAddress
      ? { fullName: shipName, phone: `+91 ${shipPhone}`, addressLine: shipLine, city: shipCity, state: shipState, pinCode: shipPin }
      : null,
    currency: 'INR',
    subtotal: totals.subtotal,
    discountCode: totals.discountCode,
    discountAmount: totals.discountAmount,
    shippingCharge: totals.shippingCharge,
    gstPercent: totals.gstPercent,
    gstInclusive: totals.gstInclusive,
    gstAmount: totals.gstAmount,
    total: totals.total,
    subtotalUSD: totals.total,
    paymentMethod: method,
    paymentStatus: method === 'UPI' ? 'Pending UPI Verification' : 'Pending on Delivery',
    upiReference: method === 'UPI' ? String(upiReference || '').trim().slice(0, 64) || null : null,
    status: 'Pending Confirmation',
    statusHistory: [{ status: 'Pending Confirmation', at: now }],
    courierName: null,
    trackingNumber: null,
    trackingUrl: null,
    officialTrackingUrl: null,
    items: verifiedItems,
  };

  const cartId = resolveCartId(req);
  if (isNeonConfigured()) {
    const saved = await pgCreateOrderWithStock(order, Array.from(qtyByProduct.entries()), cartId);
    return res.status(201).json({ ok: true, order: saved });
  }

  const db = readDB();
  for (const [productId, orderedQty] of qtyByProduct.entries()) {
    const prod = db.products.find((p) => p.id === productId);
    if (prod) prod.stock = Math.max(0, Math.floor(Number(prod.stock ?? 0)) - orderedQty);
  }
  db.orders.push(order);
  if (db.carts && db.carts[cartId]) db.carts[cartId] = [];
  db.cart = [];
  writeDB(db);
  res.status(201).json({ ok: true, order });
}));

app.patch('/api/orders/:orderId', requireAdmin, asyncHandler(async (req, res) => {
  const { status, paymentStatus, courierName, trackingNumber, trackingUrl } = req.body || {};
  const order = isNeonConfigured()
    ? await pgGetOrderById(req.params.orderId)
    : readDB().orders.find((o) => o.orderId === req.params.orderId);
  if (!order) return res.status(404).json({ ok: false, error: 'Order not found.' });

  const now = new Date().toISOString();
  let trackingChanged = false;
  const stockAdjustments = [];

  if (status !== undefined) {
    if (!ORDER_STATUSES.includes(status)) return res.status(400).json({ ok: false, error: 'Invalid order status.' });
    const prevStatus = order.status;
    if (prevStatus !== 'Cancelled' && status === 'Cancelled') {
      (order.items || []).forEach((item) => {
        if (item.productId) stockAdjustments.push({ productId: item.productId, delta: Math.floor(Number(item.qty || 0)) });
      });
    } else if (prevStatus === 'Cancelled' && status !== 'Cancelled') {
      const allProducts = await getProductsUnified();
      for (const item of order.items || []) {
        const prod = allProducts.find((p) => p.id === item.productId);
        if (prod && Math.floor(Number(prod.stock ?? 0)) < Math.floor(Number(item.qty || 0))) {
          return res.status(409).json({ ok: false, error: `Insufficient stock to reactivate ${prod.title}.` });
        }
        if (item.productId) stockAdjustments.push({ productId: item.productId, delta: -Math.floor(Number(item.qty || 0)) });
      }
    }
    order.status = status;
    order.statusHistory = Array.isArray(order.statusHistory) ? order.statusHistory : [{ status: prevStatus, at: order.createdAt }];
    if (order.statusHistory[order.statusHistory.length - 1]?.status !== status) {
      order.statusHistory.push({ status, at: now });
      trackingChanged = true;
    }
    if (status === 'Confirmed' && !order.confirmedAt) order.confirmedAt = now;
    if ((status === 'Processing' || status === 'Packed') && !order.processingAt) order.processingAt = now;
    if (status === 'Shipped' && !order.shippedAt) order.shippedAt = now;
    if (status === 'Out for Delivery' && !order.outForDeliveryAt) order.outForDeliveryAt = now;
    if (status === 'Delivered' && !order.deliveredAt) order.deliveredAt = now;
  }

  if (paymentStatus !== undefined) {
    if (!PAYMENT_STATUSES.includes(paymentStatus)) return res.status(400).json({ ok: false, error: 'Invalid payment status.' });
    order.paymentStatus = paymentStatus;
  }
  if (courierName !== undefined) {
    order.courierName = String(courierName || '').trim() || null;
    trackingChanged = true;
  }
  if (trackingNumber !== undefined) {
    order.trackingNumber = String(trackingNumber || '').trim() || null;
    trackingChanged = true;
  }
  if (trackingUrl !== undefined) {
    const cleanUrl = String(trackingUrl || '').trim();
    if (cleanUrl && !/^https?:\/\//i.test(cleanUrl)) {
      return res.status(400).json({ ok: false, error: 'Tracking URL must start with https:// or http://.' });
    }
    order.trackingUrl = cleanUrl || null;
    trackingChanged = true;
  }
  order.officialTrackingUrl = buildOfficialTrackingUrl(order.courierName, order.trackingNumber, order.trackingUrl) || null;
  if (trackingChanged) order.trackingUpdatedAt = now;
  order.updatedAt = now;

  if (isNeonConfigured()) {
    const saved = await pgUpdateOrder(order, stockAdjustments);
    return res.json({ ok: true, order: saved });
  }
  const db = readDB();
  stockAdjustments.forEach(({ productId, delta }) => {
    const prod = db.products.find((p) => p.id === productId);
    if (prod) prod.stock = Math.max(0, Math.floor(Number(prod.stock ?? 0)) + delta);
  });
  const idx = db.orders.findIndex((o) => o.orderId === order.orderId);
  db.orders[idx] = order;
  writeDB(db);
  res.json({ ok: true, order });
}));

// Newsletter
app.post('/api/newsletter', asyncHandler(async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!email || !email.includes('@')) return res.status(400).json({ ok: false, error: 'Please enter a valid email address.' });
  if (isNeonConfigured()) {
    await pgSubscribeNewsletter(email);
    return res.json({ ok: true, email });
  }
  const db = readDB();
  if (!db.newsletter.some((n) => n.email === email)) {
    db.newsletter.push({ email, subscribedAt: new Date().toISOString() });
    writeDB(db);
  }
  res.json({ ok: true, email });
}));

// Error handler for API routes
app.use('/api', (err, req, res, _next) => {
  console.error('API Error:', err?.message || err);
  res.status(err?.status || 500).json({ ok: false, error: err?.message || 'Internal server error.' });
});

// SPA fallback for React routes
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/')) return next();
  if (fs.existsSync(DIST_INDEX)) return res.sendFile(DIST_INDEX);
  return res.sendFile(path.join(__dirname, 'index.html'));
});

if (require.main === module) {
  app.listen(PORT, () => {
    if (!isNeonConfigured()) ensureStorage();
    if (!fs.existsSync(DIST_INDEX)) {
      try {
        console.log('dist/index.html missing — building React bundle...');
        require('child_process').execSync('npm run build', { stdio: 'inherit' });
      } catch (err) {
        console.error('Auto-build failed:', err.message);
      }
    }
    console.log(`Aditi Boutique backend running at http://localhost:${PORT} (${getDatabaseInfo().label})`);
  });
}

module.exports = app;
