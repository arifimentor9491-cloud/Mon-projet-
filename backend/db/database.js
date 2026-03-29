const path = require('path');
const Database = require('better-sqlite3');

const dbPath = path.join(__dirname, 'salon.db');
const db = new Database(dbPath);

// Enable WAL mode for better performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    full_name TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('admin', 'collaborateur')) DEFAULT 'collaborateur',
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('service', 'produit'))
  );

  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category_id INTEGER,
    price REAL NOT NULL,
    tva_rate REAL NOT NULL DEFAULT 8.1,
    stock INTEGER NOT NULL DEFAULT 0,
    active INTEGER NOT NULL DEFAULT 1,
    FOREIGN KEY (category_id) REFERENCES categories(id)
  );

  CREATE TABLE IF NOT EXISTS services (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category_id INTEGER,
    price REAL NOT NULL,
    tva_rate REAL NOT NULL DEFAULT 8.1,
    duration_min INTEGER,
    active INTEGER NOT NULL DEFAULT 1,
    FOREIGN KEY (category_id) REFERENCES categories(id)
  );

  CREATE TABLE IF NOT EXISTS sales (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    client_name TEXT,
    total_ht REAL NOT NULL DEFAULT 0,
    total_tva REAL NOT NULL DEFAULT 0,
    total_ttc REAL NOT NULL DEFAULT 0,
    payment_method TEXT NOT NULL CHECK(payment_method IN ('especes', 'carte', 'twint')),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS sale_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sale_id INTEGER NOT NULL,
    item_type TEXT NOT NULL CHECK(item_type IN ('service', 'produit')),
    item_id INTEGER NOT NULL,
    item_name TEXT NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 1,
    unit_price REAL NOT NULL,
    tva_rate REAL NOT NULL,
    total_ht REAL NOT NULL,
    total_tva REAL NOT NULL,
    total_ttc REAL NOT NULL,
    FOREIGN KEY (sale_id) REFERENCES sales(id)
  );
`);

// Helper: round to 2 decimal places (Swiss rounding)
function round2(value) {
  return Math.round(value * 100) / 100;
}

// Calculate TVA from TTC price (Swiss prices are TTC)
function calculateTva(priceTtc, tvaRate) {
  const totalTtc = round2(priceTtc);
  const totalHt = round2(totalTtc / (1 + tvaRate / 100));
  const totalTvaAmount = round2(totalTtc - totalHt);
  return { totalHt, totalTva: totalTvaAmount, totalTtc };
}

module.exports = { db, round2, calculateTva };
