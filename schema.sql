-- Aditi Boutique Relational Database Schema (PostgreSQL / SQLite compatible)

CREATE TABLE IF NOT EXISTS products (
  id              VARCHAR(32) PRIMARY KEY,
  sku             VARCHAR(32) UNIQUE NOT NULL,
  title           VARCHAR(160) NOT NULL,
  category        VARCHAR(64) NOT NULL,
  gender          VARCHAR(16) NOT NULL,
  is_new          BOOLEAN NOT NULL DEFAULT FALSE,
  price_usd       NUMERIC(10, 2) NOT NULL,
  original_price_usd NUMERIC(10, 2),
  fabric          TEXT,
  description     TEXT,
  primary_image   TEXT NOT NULL,
  secondary_image TEXT NOT NULL,
  created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS product_variants (
  id              SERIAL PRIMARY KEY,
  product_id      VARCHAR(32) NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  size            VARCHAR(8) NOT NULL,
  color_name      VARCHAR(48) NOT NULL,
  color_hex       VARCHAR(16) NOT NULL,
  stock_qty       INTEGER NOT NULL DEFAULT 0,
  UNIQUE (product_id, size, color_name)
);

CREATE TABLE IF NOT EXISTS customers (
  id              SERIAL PRIMARY KEY,
  email           VARCHAR(255) UNIQUE NOT NULL,
  full_name       VARCHAR(120),
  created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_login_at   TIMESTAMP
);

CREATE TABLE IF NOT EXISTS orders (
  order_id        VARCHAR(32) PRIMARY KEY,
  customer_email  VARCHAR(255) REFERENCES customers(email) ON DELETE SET NULL,
  currency        VARCHAR(8) NOT NULL DEFAULT 'INR',
  subtotal_usd    NUMERIC(10, 2) NOT NULL,
  status          VARCHAR(32) NOT NULL DEFAULT 'Confirmed',
  created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS order_items (
  id              SERIAL PRIMARY KEY,
  order_id        VARCHAR(32) NOT NULL REFERENCES orders(order_id) ON DELETE CASCADE,
  product_id      VARCHAR(32) NOT NULL REFERENCES products(id),
  size            VARCHAR(8) NOT NULL,
  color_name      VARCHAR(48) NOT NULL,
  quantity        INTEGER NOT NULL CHECK (quantity > 0),
  unit_price_usd  NUMERIC(10, 2) NOT NULL
);

CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  email           VARCHAR(255) PRIMARY KEY,
  subscribed_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_products_gender ON products(gender);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at);
