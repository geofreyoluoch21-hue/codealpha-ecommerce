-- =====================================================
-- CodeAlpha E-commerce Store: Database Schema
-- Run this ONCE on an empty database.
-- =====================================================

-- Allowed values for user roles and order statuses.
-- Using ENUM types means the database rejects invalid values.
CREATE TYPE user_role AS ENUM ('customer', 'admin');
CREATE TYPE order_status AS ENUM (
  'pending', 'processing', 'shipped', 'delivered', 'cancelled'
);

-- -----------------------------------------------------
-- USERS
-- password_hash stores the bcrypt hash, never the real password.
-- -----------------------------------------------------
CREATE TABLE users (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  full_name     VARCHAR(100) NOT NULL,
  email         VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role          user_role    NOT NULL DEFAULT 'customer',
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------
-- CATEGORIES
-- -----------------------------------------------------
CREATE TABLE categories (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name        VARCHAR(100) NOT NULL UNIQUE,
  description TEXT
);

-- -----------------------------------------------------
-- PRODUCTS
-- If a category is deleted, its products stay (category_id becomes NULL).
-- is_active lets an admin hide a product without deleting it,
-- which keeps old orders intact.
-- -----------------------------------------------------
CREATE TABLE products (
  id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  category_id    BIGINT REFERENCES categories(id) ON DELETE SET NULL,
  name           VARCHAR(200)  NOT NULL,
  description    TEXT,
  price          NUMERIC(10,2) NOT NULL CHECK (price >= 0),
  stock_quantity INTEGER       NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
  image_url      TEXT,
  is_active      BOOLEAN       NOT NULL DEFAULT TRUE,
  created_at     TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------
-- CART ITEMS
-- UNIQUE (user_id, product_id): one row per product per user.
-- Adding the same product again increases the quantity instead.
-- -----------------------------------------------------
CREATE TABLE cart_items (
  id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id    BIGINT  NOT NULL REFERENCES users(id)    ON DELETE CASCADE,
  product_id BIGINT  NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  quantity   INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  UNIQUE (user_id, product_id)
);

-- -----------------------------------------------------
-- ORDERS
-- Shipping details are stored on the order itself, so they
-- stay correct even if the user changes their profile later.
-- -----------------------------------------------------
CREATE TABLE orders (
  id               BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id          BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  status           order_status  NOT NULL DEFAULT 'pending',
  total_amount     NUMERIC(10,2) NOT NULL CHECK (total_amount >= 0),
  shipping_name    VARCHAR(100)  NOT NULL,
  shipping_phone   VARCHAR(30)   NOT NULL,
  shipping_address TEXT          NOT NULL,
  shipping_city    VARCHAR(100)  NOT NULL,
  created_at       TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------
-- ORDER ITEMS
-- unit_price and product_name are copied at purchase time.
-- -----------------------------------------------------
CREATE TABLE order_items (
  id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_id     BIGINT NOT NULL REFERENCES orders(id)   ON DELETE CASCADE,
  product_id   BIGINT NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  product_name VARCHAR(200)  NOT NULL,
  unit_price   NUMERIC(10,2) NOT NULL CHECK (unit_price >= 0),
  quantity     INTEGER       NOT NULL CHECK (quantity > 0)
);

-- -----------------------------------------------------
-- INDEXES: make common searches faster
-- -----------------------------------------------------
CREATE INDEX idx_products_category ON products(category_id);
CREATE INDEX idx_products_name     ON products(name);
CREATE INDEX idx_orders_user       ON orders(user_id);
CREATE INDEX idx_order_items_order ON order_items(order_id);

-- -----------------------------------------------------
-- SECURITY: Supabase exposes tables through its own public API
-- by default. Our app only talks to the database through our
-- Express server, so we turn on Row Level Security with no
-- policies. This blocks that public route and keeps the data
-- reachable only through our backend.
-- -----------------------------------------------------
ALTER TABLE users       ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories  ENABLE ROW LEVEL SECURITY;
ALTER TABLE products    ENABLE ROW LEVEL SECURITY;
ALTER TABLE cart_items  ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders      ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;