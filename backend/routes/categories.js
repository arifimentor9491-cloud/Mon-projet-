const express = require('express');
const { db } = require('../db/database');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// GET /api/categories
router.get('/', (req, res) => {
  const categories = db.prepare('SELECT * FROM categories ORDER BY type, name').all();
  res.json(categories);
});

// POST /api/categories (admin only)
router.post('/', requireAdmin, (req, res) => {
  const { name, type } = req.body;

  if (!name || !type) {
    return res.status(400).json({ error: 'Champs obligatoires: name, type' });
  }

  if (type !== 'service' && type !== 'produit') {
    return res.status(400).json({ error: 'Type doit être "service" ou "produit"' });
  }

  const result = db.prepare('INSERT INTO categories (name, type) VALUES (?, ?)').run(name, type);
  const category = db.prepare('SELECT * FROM categories WHERE id = ?').get(result.lastInsertRowid);

  res.status(201).json(category);
});

module.exports = router;
