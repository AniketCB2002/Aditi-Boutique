-- Aditi Boutique — Neon PostgreSQL Schema
-- Run this SQL once in your Neon SQL Editor (tables are also auto-created on first API call).

CREATE TABLE IF NOT EXISTS site_settings (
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
);

CREATE TABLE IF NOT EXISTS products (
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
);

CREATE INDEX IF NOT EXISTS idx_products_category_gender ON products (category, gender);
CREATE INDEX IF NOT EXISTS idx_products_created_at ON products (created_at DESC);

CREATE TABLE IF NOT EXISTS admins (
  id BIGSERIAL PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS customers (
  customer_id TEXT PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT NOT NULL,
  address TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_login_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS carts (
  cart_id TEXT PRIMARY KEY,
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS orders (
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
);

CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_customer_email ON orders (customer_email);

CREATE TABLE IF NOT EXISTS newsletter (
  email TEXT PRIMARY KEY,
  subscribed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS uploads (
  filename TEXT PRIMARY KEY,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  data_base64 TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Seed default site settings row if missing (does not overwrite existing settings)
INSERT INTO site_settings (id) VALUES ('default') ON CONFLICT (id) DO NOTHING;
