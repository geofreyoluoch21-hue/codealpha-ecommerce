-- =====================================================
-- CodeAlpha Internship, Task 1: E-commerce Store
-- File:   database/seed.sql
-- Author: YourboyGeoff
--
-- Sample categories and products (with their pictures).
-- Safe to run more than once: it skips rows that already exist.
-- The picture files live in public/images/products/ (see README).
-- =====================================================

INSERT INTO categories (name, description) VALUES
  ('Electronics',    'Gadgets, audio and accessories'),
  ('Clothing',       'Everyday wear and footwear'),
  ('Books',          'Books and stationery'),
  ('Home & Kitchen', 'Useful items for your home')
ON CONFLICT (name) DO NOTHING;

INSERT INTO products (category_id, name, description, price, stock_quantity, image_url)
SELECT c.id, v.name, v.description, v.price, v.stock, v.image_url
FROM (VALUES
  ('Electronics', 'Wireless Bluetooth Headphones', 'Over-ear headphones with noise isolation and up to 30 hours of battery life.', 8500.00, 25, '/images/products/wireless-bluetooth-headphones.svg'),
  ('Electronics', 'Fast Charger 20W', 'Compact USB-C wall charger for phones and tablets.', 1800.00, 60, '/images/products/fast-charger-20w.svg'),
  ('Electronics', 'Portable Power Bank 10000mAh', 'Slim power bank with two USB ports and a battery indicator.', 3200.00, 40, '/images/products/portable-power-bank.svg'),
  ('Clothing', 'Classic Cotton T-Shirt', 'Soft 100 percent cotton crew neck t-shirt for everyday wear.', 1200.00, 100, '/images/products/classic-cotton-t-shirt.svg'),
  ('Clothing', 'Slim Fit Denim Jeans', 'Stretch denim jeans with a modern slim fit.', 3500.00, 45, '/images/products/slim-fit-denim-jeans.svg'),
  ('Clothing', 'Lightweight Running Shoes', 'Breathable running shoes with a cushioned sole.', 6800.00, 30, '/images/products/lightweight-running-shoes.svg'),
  ('Books', 'Web Development Starter Guide', 'A beginner friendly introduction to HTML, CSS and JavaScript.', 2400.00, 20, '/images/products/web-development-starter-guide.svg'),
  ('Books', 'Personal Finance Basics', 'Simple guidance on budgeting, saving and investing.', 1800.00, 35, '/images/products/personal-finance-basics.svg'),
  ('Books', 'A5 Notebook Set (3 Pack)', 'Three ruled A5 notebooks with durable covers.', 900.00, 80, '/images/products/a5-notebook-set.svg'),
  ('Home & Kitchen', 'Stainless Steel Water Bottle', 'Insulated bottle that keeps drinks cold for 24 hours.', 1500.00, 70, '/images/products/stainless-steel-water-bottle.svg'),
  ('Home & Kitchen', 'Non-Stick Frying Pan 28cm', 'Durable non-stick pan suitable for all cooktops.', 2900.00, 22, '/images/products/non-stick-frying-pan.svg'),
  ('Home & Kitchen', 'Ceramic Coffee Mug Set (4 Pack)', 'Four glazed ceramic mugs, dishwasher safe.', 1600.00, 0, '/images/products/ceramic-coffee-mug-set.svg')
) AS v(category, name, description, price, stock, image_url)
JOIN categories c ON c.name = v.category
WHERE NOT EXISTS (SELECT 1 FROM products p WHERE p.name = v.name);
