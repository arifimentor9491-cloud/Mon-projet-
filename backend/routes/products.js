const express = require('express');
const { db } = require('../db/database');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// GET /api/products
router.get('/', (req, res) => {
  const products = db.prepare(`
    SELECT p.*, c.name as category_name
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    WHERE p.active = 1
    ORDER BY c.name, p.name
  `).all();
  res.json(products);
});

// POST /api/products (admin only)
router.post('/', requireAdmin, (req, res) => {
  const { name, category_id, price, tva_rate, stock } = req.body;

  if (!name || price === undefined) {
    return res.status(400).json({ error: 'Champs obligatoires: name, price' });
  }

  const result = db.prepare(
    'INSERT INTO products (name, category_id, price, tva_rate, stock) VALUES (?, ?, ?, ?, ?)'
  ).run(name, category_id || null, price, tva_rate || 8.1, stock || 0);

  const product = db.prepare(`
    SELECT p.*, c.name as category_name
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    WHERE p.id = ?
  `).get(result.lastInsertRowid);

  res.status(201).json(product);
});

// PUT /api/products/:id (admin only)
router.put('/:id', requireAdmin, (req, res) => {
  const { id } = req.params;
  const { name, category_id, price, tva_rate, stock, active } = req.body;

  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ error: 'Produit non trouvé' });
  }

  db.prepare(`
    UPDATE products SET name = ?, category_id = ?, price = ?, tva_rate = ?, stock = ?, active = ?
    WHERE id = ?
  `).run(
    name || existing.name,
    category_id !== undefined ? category_id : existing.category_id,
    price !== undefined ? price : existing.price,
    tva_rate !== undefined ? tva_rate : existing.tva_rate,
    stock !== undefined ? stock : existing.stock,
    active !== undefined ? (active ? 1 : 0) : existing.active,
    id
  );

  const product = db.prepare(`
    SELECT p.*, c.name as category_name
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    WHERE p.id = ?
  `).get(id);

  res.json(product);
});

// DELETE /api/products/:id (admin only, soft delete)
router.delete('/:id', requireAdmin, (req, res) => {
  const { id } = req.params;

  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ error: 'Produit non trouvé' });
  }

  db.prepare('UPDATE products SET active = 0 WHERE id = ?').run(id);
  res.json({ message: 'Produit désactivé' });
});

module.exports = router;
