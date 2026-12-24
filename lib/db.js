const { neon } = require('@neondatabase/serverless');

let cachedSql = null;
let cachedUrl = '';
let schemaPromise = null;

function isNeonConfigured() {
  return Boolean(String(process.env.DATABASE_URL || '').trim());
}

function getSql() {
  const url = String(process.env.DATABASE_URL || '').trim();
  if (!url) {
    throw new Error('DATABASE_URL environment variable is not configured.');
  }
  if (!cachedSql || cachedUrl !== url) {
    cachedSql = neon(url);
    cachedUrl = url;
    schemaPromise = null;
  }
  return cachedSql;
}

function getDatabaseInfo() {
  if (isNeonConfigured()) {
    return {
      mode: 'neon-postgres',
      persistent: true,
      label: 'Neon PostgreSQL',
    };
  }
  if (process.env.VERCEL) {
    return {
      mode: 'local-json',
      persistent: false,
      label: 'Temporary Serverless Disk — set DATABASE_URL to connect Neon PostgreSQL',
    };
  }
  return {
    mode: 'local-json',
    persistent: true,
    label: 'Local JSON Database (data/database.json)',
  };
}

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS site_settings (
    id TEXT PRIMARY KEY DEFAULT 'default',
    brand_name TEXT NOT NULL DEFAULT 'Aditi Boutique',
    logo_url TEXT NOT NULL DEFAULT '/Assets/Brand Logo.png',
    hero_eyebrow TEXT NOT NULL DEFAULT 'Autumn / Winter 2026',
    hero_headline TEXT NOT NULL DEFAULT 'Architectural Form, Quietly Tailored.',
    hero_subcopy TEXT NOT NULL DEFAULT 'Precision-cut outerwear and fine-gauge knitwear crafted from natural fibers.',
    hero_cta_text TEXT NOT NULL DEFAULT 'Shop Collection',
    hero_image TEXT NOT NULL DEFAULT '',
    hero_images JSONB NOT NULL DEFAULT '[]'::jsonb,
    hero_swipe_ms INTEGER NOT NULL DEFAULT 5000,
    builtin_categories JSONB NOT NULL DEFAULT '["All","New Arrivals","Women","Men"]'::jsonb,
    categories JSONB NOT NULL DEFAULT '[]'::jsonb,
    category_menus JSONB NOT NULL DEFAULT '{}'::jsonb,
    free_shipping_threshold_usd NUMERIC(12,2) NOT NULL DEFAULT 2500,
    shipping_charge_inr NUMERIC(12,2) NOT NULL DEFAULT 149,
    gst_percent NUMERIC(5,2) NOT NULL DEFAULT 5,
    gst_inclusive BOOLEAN NOT NULL DEFAULT TRUE,
    cod_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    upi_id TEXT NOT NULL DEFAULT '',
    upi_merchant_name TEXT NOT NULL DEFAULT 'Aditi Boutique',
    coupons JSONB NOT NULL DEFAULT '[]'::jsonb,
    default_currency TEXT NOT NULL DEFAULT 'INR',
    admin_whatsapp TEXT NOT NULL DEFAULT '',
    footer_copyright TEXT NOT NULL DEFAULT '© 2026 Aditi Boutique. All rights reserved.',
    newsletter_copy TEXT NOT NULL DEFAULT 'Subscribe for early access to limited-edition collections, festive launches, and private sales at Aditi Boutique.',
    sale_badge_text TEXT,
    sale_badge_color TEXT,
    promo_banner_text TEXT,
    admin_password_hash TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY,
    sku TEXT NOT NULL DEFAULT '',
    title TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'Collections',
    sub_category TEXT NOT NULL DEFAULT '',
    gender TEXT NOT NULL DEFAULT 'Women',
    is_new BOOLEAN NOT NULL DEFAULT FALSE,
    price NUMERIC(12,2) NOT NULL CHECK (price > 0),
    original_price NUMERIC(12,2),
    sale_label TEXT,
    sale_color TEXT NOT NULL DEFAULT '#DC2626',
    stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
    sizes JSONB NOT NULL DEFAULT '["S","M","L"]'::jsonb,
    colors JSONB NOT NULL DEFAULT '[]'::jsonb,
    fabric TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    primary_image TEXT NOT NULL,
    secondary_image TEXT NOT NULL DEFAULT '',
    gallery_images JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS idx_products_category_gender ON products (category, gender)`,
  `CREATE INDEX IF NOT EXISTS idx_products_created_at ON products (created_at DESC)`,
  `CREATE TABLE IF NOT EXISTS admins (
    id BIGSERIAL PRIMARY KEY,
    username TEXT NOT NULL UNIQUE,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS customers (
    customer_id TEXT PRIMARY KEY,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    phone TEXT NOT NULL,
    address TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_login_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS carts (
    cart_id TEXT PRIMARY KEY,
    items JSONB NOT NULL DEFAULT '[]'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS orders (
    order_id TEXT PRIMARY KEY,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    tracking_updated_at TIMESTAMPTZ,
    confirmed_at TIMESTAMPTZ,
    processing_at TIMESTAMPTZ,
    shipped_at TIMESTAMPTZ,
    out_for_delivery_at TIMESTAMPTZ,
    delivered_at TIMESTAMPTZ,
    customer_email TEXT,
    customer_phone TEXT,
    customer_name TEXT,
    shipping_address JSONB,
    currency TEXT NOT NULL DEFAULT 'INR',
    subtotal NUMERIC(12,2) NOT NULL DEFAULT 0,
    discount_code TEXT,
    discount_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
    shipping_charge NUMERIC(12,2) NOT NULL DEFAULT 0,
    gst_percent NUMERIC(5,2) NOT NULL DEFAULT 0,
    gst_inclusive BOOLEAN NOT NULL DEFAULT TRUE,
    gst_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
    total NUMERIC(12,2) NOT NULL DEFAULT 0,
    subtotal_usd NUMERIC(12,2) NOT NULL DEFAULT 0,
    payment_method TEXT NOT NULL DEFAULT 'COD',
    payment_status TEXT NOT NULL DEFAULT 'Pending on Delivery',
    upi_reference TEXT,
    status TEXT NOT NULL DEFAULT 'Pending Confirmation',
    status_history JSONB NOT NULL DEFAULT '[]'::jsonb,
    courier_name TEXT,
    tracking_number TEXT,
    tracking_url TEXT,
    official_tracking_url TEXT,
    items JSONB NOT NULL DEFAULT '[]'::jsonb
  )`,
  `CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders (created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_orders_customer_email ON orders (customer_email)`,
  `CREATE TABLE IF NOT EXISTS newsletter (
    email TEXT PRIMARY KEY,
    subscribed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS uploads (
    filename TEXT PRIMARY KEY,
    mime_type TEXT NOT NULL,
    size_bytes INTEGER NOT NULL,
    data_base64 TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `INSERT INTO site_settings (id) VALUES ('default') ON CONFLICT (id) DO NOTHING`,
];

async function ensureSchema() {
  if (!isNeonConfigured()) return;
  if (!schemaPromise) {
    schemaPromise = (async () => {
      const sql = getSql();
      for (const stmt of SCHEMA_STATEMENTS) {
        await sql.query(stmt);
      }
    })().catch((err) => {
      schemaPromise = null;
      throw err;
    });
  }
  return schemaPromise;
}

function toIso(val) {
  if (!val) return null;
  if (val instanceof Date) return val.toISOString();
  return String(val);
}

function mapSettingsRow(row) {
  if (!row) return {};
  return {
    brandName: row.brand_name ?? 'Aditi Boutique',
    logoUrl: row.logo_url ?? '/Assets/Brand Logo.png',
    heroEyebrow: row.hero_eyebrow ?? '',
    heroHeadline: row.hero_headline ?? '',
    heroSubcopy: row.hero_subcopy ?? '',
    heroCtaText: row.hero_cta_text ?? '',
    heroImage: row.hero_image ?? '',
    heroImages: Array.isArray(row.hero_images) ? row.hero_images : [],
    heroSwipeMs: Number(row.hero_swipe_ms ?? 5000),
    builtinCategories: Array.isArray(row.builtin_categories)
      ? row.builtin_categories
      : ['All', 'New Arrivals', 'Women', 'Men'],
    categories: Array.isArray(row.categories) ? row.categories : [],
    categoryMenus: row.category_menus && typeof row.category_menus === 'object' ? row.category_menus : {},
    freeShippingThresholdUSD: Number(row.free_shipping_threshold_usd ?? 2500),
    shippingChargeINR: Number(row.shipping_charge_inr ?? 149),
    gstPercent: Number(row.gst_percent ?? 5),
    gstInclusive: row.gst_inclusive !== false,
    codEnabled: row.cod_enabled !== false,
    upiId: row.upi_id ?? '',
    upiMerchantName: row.upi_merchant_name ?? 'Aditi Boutique',
    coupons: Array.isArray(row.coupons) ? row.coupons : [],
    defaultCurrency: row.default_currency ?? 'INR',
    adminWhatsApp: row.admin_whatsapp ?? '',
    footerCopyright: row.footer_copyright ?? '',
    newsletterCopy: row.newsletter_copy ?? '',
    saleBadgeText: row.sale_badge_text ?? null,
    saleBadgeColor: row.sale_badge_color ?? null,
    promoBannerText: row.promo_banner_text ?? null,
    ...(row.admin_password_hash ? { adminPasswordHash: row.admin_password_hash } : {}),
  };
}

function mapProductRow(row) {
  return {
    id: row.id,
    sku: row.sku || '',
    title: row.title,
    category: row.category || 'Collections',
    subCategory: row.sub_category || '',
    gender: row.gender || 'Women',
    isNew: Boolean(row.is_new),
    price: Number(row.price),
    originalPrice: row.original_price !== null && row.original_price !== undefined ? Number(row.original_price) : null,
    saleLabel: row.sale_label ?? null,
    saleColor: row.sale_color || '#DC2626',
    stock: Number(row.stock ?? 0),
    sizes: Array.isArray(row.sizes) ? row.sizes : [],
    colors: Array.isArray(row.colors) ? row.colors : [],
    fabric: row.fabric || '',
    description: row.description || '',
    primaryImage: row.primary_image || '',
    secondaryImage: row.secondary_image || row.primary_image || '',
    galleryImages: Array.isArray(row.gallery_images) ? row.gallery_images : [],
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  };
}

function mapAdminRow(row) {
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    passwordHash: row.password_hash,
    createdAt: toIso(row.created_at),
  };
}

function mapCustomerRow(row) {
  return {
    customerId: row.customer_id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    address: row.address,
    passwordHash: row.password_hash,
    createdAt: toIso(row.created_at),
    lastLoginAt: toIso(row.last_login_at),
  };
}

function mapOrderRow(row) {
  return {
    orderId: row.order_id,
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
    trackingUpdatedAt: toIso(row.tracking_updated_at),
    confirmedAt: toIso(row.confirmed_at),
    processingAt: toIso(row.processing_at),
    shippedAt: toIso(row.shipped_at),
    outForDeliveryAt: toIso(row.out_for_delivery_at),
    deliveredAt: toIso(row.delivered_at),
    customerEmail: row.customer_email || null,
    customerPhone: row.customer_phone || null,
    customerName: row.customer_name || null,
    shippingAddress: row.shipping_address || null,
    currency: row.currency || 'INR',
    subtotal: Number(row.subtotal ?? 0),
    discountCode: row.discount_code || null,
    discountAmount: Number(row.discount_amount ?? 0),
    shippingCharge: Number(row.shipping_charge ?? 0),
    gstPercent: Number(row.gst_percent ?? 0),
    gstInclusive: row.gst_inclusive !== false,
    gstAmount: Number(row.gst_amount ?? 0),
    total: Number(row.total ?? 0),
    subtotalUSD: Number(row.subtotal_usd ?? row.total ?? 0),
    paymentMethod: row.payment_method || 'COD',
    paymentStatus: row.payment_status || 'Pending on Delivery',
    upiReference: row.upi_reference || null,
    status: row.status || 'Pending Confirmation',
    statusHistory: Array.isArray(row.status_history) ? row.status_history : [],
    courierName: row.courier_name || null,
    trackingNumber: row.tracking_number || null,
    trackingUrl: row.tracking_url || null,
    officialTrackingUrl: row.official_tracking_url || null,
    items: Array.isArray(row.items) ? row.items : [],
  };
}

async function pgGetSettings() {
  await ensureSchema();
  const sql = getSql();
  const rows = await sql.query(`SELECT * FROM site_settings WHERE id = 'default' LIMIT 1`);
  return mapSettingsRow(rows[0]);
}

async function pgSaveSettings(s) {
  await ensureSchema();
  const sql = getSql();
  const rows = await sql.query(
    `INSERT INTO site_settings (
      id, brand_name, logo_url, hero_eyebrow, hero_headline, hero_subcopy, hero_cta_text,
      hero_image, hero_images, hero_swipe_ms, builtin_categories, categories, category_menus,
      free_shipping_threshold_usd, shipping_charge_inr, gst_percent, gst_inclusive,
      cod_enabled, upi_id, upi_merchant_name, coupons, default_currency, admin_whatsapp,
      footer_copyright, newsletter_copy, sale_badge_text, sale_badge_color, promo_banner_text,
      admin_password_hash, updated_at
    ) VALUES (
      'default', $1, $2, $3, $4, $5, $6,
      $7, $8::jsonb, $9, $10::jsonb, $11::jsonb, $12::jsonb,
      $13, $14, $15, $16,
      $17, $18, $19, $20::jsonb, $21, $22,
      $23, $24, $25, $26, $27,
      $28, NOW()
    )
    ON CONFLICT (id) DO UPDATE SET
      brand_name = EXCLUDED.brand_name,
      logo_url = EXCLUDED.logo_url,
      hero_eyebrow = EXCLUDED.hero_eyebrow,
      hero_headline = EXCLUDED.hero_headline,
      hero_subcopy = EXCLUDED.hero_subcopy,
      hero_cta_text = EXCLUDED.hero_cta_text,
      hero_image = EXCLUDED.hero_image,
      hero_images = EXCLUDED.hero_images,
      hero_swipe_ms = EXCLUDED.hero_swipe_ms,
      builtin_categories = EXCLUDED.builtin_categories,
      categories = EXCLUDED.categories,
      category_menus = EXCLUDED.category_menus,
      free_shipping_threshold_usd = EXCLUDED.free_shipping_threshold_usd,
      shipping_charge_inr = EXCLUDED.shipping_charge_inr,
      gst_percent = EXCLUDED.gst_percent,
      gst_inclusive = EXCLUDED.gst_inclusive,
      cod_enabled = EXCLUDED.cod_enabled,
      upi_id = EXCLUDED.upi_id,
      upi_merchant_name = EXCLUDED.upi_merchant_name,
      coupons = EXCLUDED.coupons,
      default_currency = EXCLUDED.default_currency,
      admin_whatsapp = EXCLUDED.admin_whatsapp,
      footer_copyright = EXCLUDED.footer_copyright,
      newsletter_copy = EXCLUDED.newsletter_copy,
      sale_badge_text = EXCLUDED.sale_badge_text,
      sale_badge_color = EXCLUDED.sale_badge_color,
      promo_banner_text = EXCLUDED.promo_banner_text,
      admin_password_hash = EXCLUDED.admin_password_hash,
      updated_at = NOW()
    RETURNING *`,
    [
      s.brandName ?? 'Aditi Boutique',
      s.logoUrl ?? '/Assets/Brand Logo.png',
      s.heroEyebrow ?? '',
      s.heroHeadline ?? '',
      s.heroSubcopy ?? '',
      s.heroCtaText ?? '',
      s.heroImage ?? '',
      JSON.stringify(Array.isArray(s.heroImages) ? s.heroImages : []),
      Math.max(500, Math.round(Number(s.heroSwipeMs ?? 5000))),
      JSON.stringify(Array.isArray(s.builtinCategories) ? s.builtinCategories : ['All', 'New Arrivals', 'Women', 'Men']),
      JSON.stringify(Array.isArray(s.categories) ? s.categories : []),
      JSON.stringify(s.categoryMenus && typeof s.categoryMenus === 'object' ? s.categoryMenus : {}),
      Number(s.freeShippingThresholdUSD ?? 2500),
      Number(s.shippingChargeINR ?? 149),
      Number(s.gstPercent ?? 5),
      s.gstInclusive !== false,
      s.codEnabled !== false,
      s.upiId ?? '',
      s.upiMerchantName ?? 'Aditi Boutique',
      JSON.stringify(Array.isArray(s.coupons) ? s.coupons : []),
      'INR',
      s.adminWhatsApp ?? '',
      s.footerCopyright ?? '',
      s.newsletterCopy ?? '',
      s.saleBadgeText ?? null,
      s.saleBadgeColor ?? null,
      s.promoBannerText ?? null,
      s.adminPasswordHash ?? null,
    ]
  );
  return mapSettingsRow(rows[0]);
}

async function pgListAdmins() {
  await ensureSchema();
  const sql = getSql();
  const rows = await sql.query(`SELECT * FROM admins ORDER BY created_at ASC`);
  return rows.map(mapAdminRow);
}

async function pgInsertAdmin({ username, email, passwordHash, createdAt }) {
  await ensureSchema();
  const sql = getSql();
  const rows = await sql.query(
    `INSERT INTO admins (username, email, password_hash, created_at)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [username, email, passwordHash, createdAt || new Date().toISOString()]
  );
  return mapAdminRow(rows[0]);
}

async function pgUpdateAdminPasswordByUsername(username, passwordHash) {
  await ensureSchema();
  const sql = getSql();
  await sql.query(`UPDATE admins SET password_hash = $2 WHERE username = $1`, [username, passwordHash]);
}

async function pgSetLegacyAdminHash(hash) {
  await ensureSchema();
  const sql = getSql();
  await sql.query(
    `UPDATE site_settings SET admin_password_hash = $1, updated_at = NOW() WHERE id = 'default'`,
    [hash]
  );
}

async function pgListProducts() {
  await ensureSchema();
  const sql = getSql();
  const rows = await sql.query(`SELECT * FROM products ORDER BY created_at DESC`);
  return rows.map(mapProductRow);
}

async function pgGetProductById(id) {
  await ensureSchema();
  const sql = getSql();
  const rows = await sql.query(`SELECT * FROM products WHERE id = $1 LIMIT 1`, [id]);
  return rows[0] ? mapProductRow(rows[0]) : null;
}

async function pgInsertProduct(p) {
  await ensureSchema();
  const sql = getSql();
  const rows = await sql.query(
    `INSERT INTO products (
      id, sku, title, category, sub_category, gender, is_new, price, original_price,
      sale_label, sale_color, stock, sizes, colors, fabric, description,
      primary_image, secondary_image, gallery_images, created_at, updated_at
    ) VALUES (
      $1, $2, $3, $4, $5, $6, $7, $8, $9,
      $10, $11, $12, $13::jsonb, $14::jsonb, $15, $16,
      $17, $18, $19::jsonb, $20, $21
    ) RETURNING *`,
    [
      p.id,
      p.sku || '',
      p.title,
      p.category || 'Collections',
      p.subCategory || '',
      p.gender || 'Women',
      Boolean(p.isNew),
      Number(p.price),
      p.originalPrice ?? null,
      p.saleLabel ?? null,
      p.saleColor || '#DC2626',
      Math.floor(Number(p.stock ?? 0)),
      JSON.stringify(Array.isArray(p.sizes) ? p.sizes : []),
      JSON.stringify(Array.isArray(p.colors) ? p.colors : []),
      p.fabric || '',
      p.description || '',
      p.primaryImage,
      p.secondaryImage || p.primaryImage,
      JSON.stringify(Array.isArray(p.galleryImages) ? p.galleryImages : []),
      p.createdAt || new Date().toISOString(),
      p.updatedAt || new Date().toISOString(),
    ]
  );
  return mapProductRow(rows[0]);
}

async function pgUpdateProduct(p) {
  await ensureSchema();
  const sql = getSql();
  const rows = await sql.query(
    `UPDATE products SET
      sku = $2,
      title = $3,
      category = $4,
      sub_category = $5,
      gender = $6,
      is_new = $7,
      price = $8,
      original_price = $9,
      sale_label = $10,
      sale_color = $11,
      stock = $12,
      sizes = $13::jsonb,
      colors = $14::jsonb,
      fabric = $15,
      description = $16,
      primary_image = $17,
      secondary_image = $18,
      gallery_images = $19::jsonb,
      updated_at = $20
    WHERE id = $1
    RETURNING *`,
    [
      p.id,
      p.sku || '',
      p.title,
      p.category || 'Collections',
      p.subCategory || '',
      p.gender || 'Women',
      Boolean(p.isNew),
      Number(p.price),
      p.originalPrice ?? null,
      p.saleLabel ?? null,
      p.saleColor || '#DC2626',
      Math.floor(Number(p.stock ?? 0)),
      JSON.stringify(Array.isArray(p.sizes) ? p.sizes : []),
      JSON.stringify(Array.isArray(p.colors) ? p.colors : []),
      p.fabric || '',
      p.description || '',
      p.primaryImage,
      p.secondaryImage || p.primaryImage,
      JSON.stringify(Array.isArray(p.galleryImages) ? p.galleryImages : []),
      p.updatedAt || new Date().toISOString(),
    ]
  );
  return rows[0] ? mapProductRow(rows[0]) : null;
}

async function pgDeleteProduct(id) {
  await ensureSchema();
  const sql = getSql();
  const rows = await sql.query(`DELETE FROM products WHERE id = $1 RETURNING *`, [id]);
  return rows[0] ? mapProductRow(rows[0]) : null;
}

async function pgListCustomers() {
  await ensureSchema();
  const sql = getSql();
  const rows = await sql.query(`SELECT * FROM customers ORDER BY created_at DESC`);
  return rows.map(mapCustomerRow);
}

async function pgFindCustomerByEmail(email) {
  await ensureSchema();
  const sql = getSql();
  const rows = await sql.query(`SELECT * FROM customers WHERE email = $1 LIMIT 1`, [email]);
  return rows[0] ? mapCustomerRow(rows[0]) : null;
}

async function pgInsertCustomer(c) {
  await ensureSchema();
  const sql = getSql();
  const rows = await sql.query(
    `INSERT INTO customers (customer_id, full_name, email, phone, address, password_hash, created_at, last_login_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING *`,
    [c.customerId, c.fullName, c.email, c.phone, c.address, c.passwordHash, c.createdAt, c.lastLoginAt]
  );
  return mapCustomerRow(rows[0]);
}

async function pgTouchCustomerLogin(email, lastLoginAt) {
  await ensureSchema();
  const sql = getSql();
  const rows = await sql.query(
    `UPDATE customers SET last_login_at = $2 WHERE email = $1 RETURNING *`,
    [email, lastLoginAt]
  );
  return rows[0] ? mapCustomerRow(rows[0]) : null;
}

async function pgGetCart(cartId) {
  await ensureSchema();
  const sql = getSql();
  const rows = await sql.query(`SELECT items FROM carts WHERE cart_id = $1 LIMIT 1`, [cartId]);
  return Array.isArray(rows[0]?.items) ? rows[0].items : [];
}

async function pgSaveCart(cartId, items) {
  await ensureSchema();
  const sql = getSql();
  await sql.query(
    `INSERT INTO carts (cart_id, items, updated_at)
     VALUES ($1, $2::jsonb, NOW())
     ON CONFLICT (cart_id) DO UPDATE SET items = EXCLUDED.items, updated_at = NOW()`,
    [cartId, JSON.stringify(items)]
  );
  return items;
}

async function pgListOrders() {
  await ensureSchema();
  const sql = getSql();
  const rows = await sql.query(`SELECT * FROM orders ORDER BY created_at ASC`);
  return rows.map(mapOrderRow);
}

async function pgGetOrderById(orderId) {
  await ensureSchema();
  const sql = getSql();
  const rows = await sql.query(`SELECT * FROM orders WHERE UPPER(order_id) = UPPER($1) LIMIT 1`, [orderId]);
  return rows[0] ? mapOrderRow(rows[0]) : null;
}

async function pgCreateOrderWithStock(order, qtyByProductEntries, cartId) {
  await ensureSchema();
  const sql = getSql();
  const queries = [];
  for (const [productId, orderedQty] of qtyByProductEntries) {
    queries.push(
      sql.query(
        `UPDATE products SET stock = stock - $2, updated_at = NOW()
         WHERE id = $1 AND stock >= $2
         RETURNING id`,
        [productId, orderedQty]
      )
    );
  }
  const results = await sql.transaction(queries);
  for (let i = 0; i < qtyByProductEntries.length; i += 1) {
    if (!results[i] || results[i].length === 0) {
      // Roll back previous deductions cleanly
      const rollback = [];
      for (let j = 0; j < i; j += 1) {
        const [pid, qty] = qtyByProductEntries[j];
        rollback.push(sql.query(`UPDATE products SET stock = stock + $2 WHERE id = $1`, [pid, qty]));
      }
      if (rollback.length) await sql.transaction(rollback);
      const err = new Error('Insufficient stock for one or more items.');
      err.status = 409;
      throw err;
    }
  }
  const inserted = await sql.query(
    `INSERT INTO orders (
      order_id, created_at, updated_at, tracking_updated_at, confirmed_at, processing_at,
      shipped_at, out_for_delivery_at, delivered_at, customer_email, customer_phone,
      customer_name, shipping_address, currency, subtotal, discount_code, discount_amount,
      shipping_charge, gst_percent, gst_inclusive, gst_amount, total, subtotal_usd,
      payment_method, payment_status, upi_reference, status, status_history,
      courier_name, tracking_number, tracking_url, official_tracking_url, items
    ) VALUES (
      $1, $2, $3, $4, $5, $6,
      $7, $8, $9, $10, $11,
      $12, $13::jsonb, $14, $15, $16, $17,
      $18, $19, $20, $21, $22, $23,
      $24, $25, $26, $27, $28::jsonb,
      $29, $30, $31, $32, $33::jsonb
    ) RETURNING *`,
    [
      order.orderId,
      order.createdAt,
      order.updatedAt || order.createdAt,
      order.trackingUpdatedAt || order.createdAt,
      order.confirmedAt || null,
      order.processingAt || null,
      order.shippedAt || null,
      order.outForDeliveryAt || null,
      order.deliveredAt || null,
      order.customerEmail || null,
      order.customerPhone || null,
      order.customerName || null,
      order.shippingAddress ? JSON.stringify(order.shippingAddress) : null,
      order.currency || 'INR',
      Number(order.subtotal ?? 0),
      order.discountCode || null,
      Number(order.discountAmount ?? 0),
      Number(order.shippingCharge ?? 0),
      Number(order.gstPercent ?? 0),
      order.gstInclusive !== false,
      Number(order.gstAmount ?? 0),
      Number(order.total ?? 0),
      Number(order.subtotalUSD ?? order.total ?? 0),
      order.paymentMethod || 'COD',
      order.paymentStatus || 'Pending on Delivery',
      order.upiReference || null,
      order.status || 'Pending Confirmation',
      JSON.stringify(Array.isArray(order.statusHistory) ? order.statusHistory : []),
      order.courierName || null,
      order.trackingNumber || null,
      order.trackingUrl || null,
      order.officialTrackingUrl || null,
      JSON.stringify(Array.isArray(order.items) ? order.items : []),
    ]
  );
  if (cartId) {
    await pgSaveCart(cartId, []);
  }
  return mapOrderRow(inserted[0]);
}

async function pgUpdateOrder(order, stockAdjustments = []) {
  await ensureSchema();
  const sql = getSql();
  if (stockAdjustments.length > 0) {
    const queries = stockAdjustments.map(({ productId, delta }) =>
      sql.query(
        delta < 0
          ? `UPDATE products SET stock = stock + $2, updated_at = NOW() WHERE id = $1 AND stock >= $3 RETURNING id`
          : `UPDATE products SET stock = stock + $2, updated_at = NOW() WHERE id = $1 RETURNING id`,
        delta < 0 ? [productId, delta, Math.abs(delta)] : [productId, delta]
      )
    );
    await sql.transaction(queries);
  }
  const rows = await sql.query(
    `UPDATE orders SET
      updated_at = $2,
      tracking_updated_at = $3,
      confirmed_at = $4,
      processing_at = $5,
      shipped_at = $6,
      out_for_delivery_at = $7,
      delivered_at = $8,
      payment_status = $9,
      status = $10,
      status_history = $11::jsonb,
      courier_name = $12,
      tracking_number = $13,
      tracking_url = $14,
      official_tracking_url = $15
    WHERE order_id = $1
    RETURNING *`,
    [
      order.orderId,
      order.updatedAt || new Date().toISOString(),
      order.trackingUpdatedAt || order.updatedAt || new Date().toISOString(),
      order.confirmedAt || null,
      order.processingAt || null,
      order.shippedAt || null,
      order.outForDeliveryAt || null,
      order.deliveredAt || null,
      order.paymentStatus || 'Pending on Delivery',
      order.status,
      JSON.stringify(Array.isArray(order.statusHistory) ? order.statusHistory : []),
      order.courierName || null,
      order.trackingNumber || null,
      order.trackingUrl || null,
      order.officialTrackingUrl || null,
    ]
  );
  return rows[0] ? mapOrderRow(rows[0]) : null;
}

async function pgSubscribeNewsletter(email) {
  await ensureSchema();
  const sql = getSql();
  await sql.query(
    `INSERT INTO newsletter (email, subscribed_at) VALUES ($1, NOW()) ON CONFLICT (email) DO NOTHING`,
    [email]
  );
}

async function pgNewsletterCount() {
  await ensureSchema();
  const sql = getSql();
  const rows = await sql.query(`SELECT COUNT(*)::int AS count FROM newsletter`);
  return Number(rows[0]?.count ?? 0);
}

async function pgSaveUpload({ filename, mimeType, sizeBytes, base64 }) {
  await ensureSchema();
  const sql = getSql();
  await sql.query(
    `INSERT INTO uploads (filename, mime_type, size_bytes, data_base64, created_at)
     VALUES ($1, $2, $3, $4, NOW())
     ON CONFLICT (filename) DO UPDATE SET
       mime_type = EXCLUDED.mime_type,
       size_bytes = EXCLUDED.size_bytes,
       data_base64 = EXCLUDED.data_base64`,
    [filename, mimeType, sizeBytes, base64]
  );
}

async function pgGetUpload(filename) {
  await ensureSchema();
  const sql = getSql();
  const rows = await sql.query(
    `SELECT filename, mime_type, size_bytes, data_base64, created_at FROM uploads WHERE filename = $1 LIMIT 1`,
    [filename]
  );
  return rows[0] || null;
}

async function pgListUploads() {
  await ensureSchema();
  const sql = getSql();
  const rows = await sql.query(
    `SELECT filename, mime_type, size_bytes, created_at FROM uploads ORDER BY created_at DESC`
  );
  return rows.map((r) => ({
    filename: r.filename,
    url: `/uploads/${r.filename}`,
    mimeType: r.mime_type,
    sizeKB: Math.max(1, Math.round(Number(r.size_bytes || 0) / 1024)),
    uploadedAt: toIso(r.created_at),
  }));
}

async function pgDeleteUpload(filename) {
  await ensureSchema();
  const sql = getSql();
  const rows = await sql.query(`DELETE FROM uploads WHERE filename = $1 RETURNING filename`, [filename]);
  return Boolean(rows[0]);
}

module.exports = {
  isNeonConfigured,
  getSql,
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
};
