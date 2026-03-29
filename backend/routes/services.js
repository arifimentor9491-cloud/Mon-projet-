const express = require('express');
const { db } = require('../db/database');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// GET /api/services
router.get('/', (req, res) => {
  const services = db.prepare(`
    SELECT s.*, c.name as category_name
    FROM services s
    LEFT JOIN categories c ON s.category_id = c.id
    WHERE s.active = 1
    ORDER BY c.name, s.name
  `).all();
  res.json(services);
});

// POST /api/services (admin only)
router.post('/', requireAdmin, (req, res) => {
  const { name, category_id, price, tva_rate, duration_min } = req.body;

  if (!name || price === undefined) {
    return res.status(400).json({ error: 'Champs obligatoires: name, price' });
  }

  const result = db.prepare(
    'INSERT INTO services (name, category_id, price, tva_rate, duration_min) VALUES (?, ?, ?, ?, ?)'
  ).run(name, category_id || null, price, tva_rate || 8.1, duration_min || null);

  const service = db.prepare(`
    SELECT s.*, c.name as category_name
    FROM services s
    LEFT JOIN categories c ON s.category_id = c.id
    WHERE s.id = ?
  `).get(result.lastInsertRowid);

  res.status(201).json(service);
});

// PUT /api/services/:id (admin only)
router.put('/:id', requireAdmin, (req, res) => {
  const { id } = req.params;
  const { name, category_id, price, tva_rate, duration_min, active } = req.body;

  const existing = db.prepare('SELECT * FROM services WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ error: 'Service non trouvé' });
  }

  db.prepare(`
    UPDATE services SET name = ?, category_id = ?, price = ?, tva_rate = ?, duration_min = ?, active = ?
    WHERE id = ?
  `).run(
    name || existing.name,
    category_id !== undefined ? category_id : existing.category_id,
    price !== undefined ? price : existing.price,
    tva_rate !== undefined ? tva_rate : existing.tva_rate,
    duration_min !== undefined ? duration_min : existing.duration_min,
    active !== undefined ? (active ? 1 : 0) : existing.active,
    id
  );

  const service = db.prepare(`
    SELECT s.*, c.name as category_name
    FROM services s
    LEFT JOIN categories c ON s.category_id = c.id
    WHERE s.id = ?
  `).get(id);

  res.json(service);
});

// DELETE /api/services/:id (admin only, soft delete)
router.delete('/:id', requireAdmin, (req, res) => {
  const { id } = req.params;

  const existing = db.prepare('SELECT * FROM services WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ error: 'Service non trouvé' });
  }

  db.prepare('UPDATE services SET active = 0 WHERE id = ?').run(id);
  res.json({ message: 'Service désactivé' });
});

module.exports = router;
