const express = require('express');
const { db, round2, calculateTva } = require('../db/database');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// GET /api/sales/stats/summary (admin only) - must be before /:id
router.get('/stats/summary', requireAdmin, (req, res) => {
  const today = db.prepare(`
    SELECT COALESCE(SUM(total_ttc), 0) as total,
           COUNT(*) as count
    FROM sales
    WHERE date(created_at) = date('now')
  `).get();

  const week = db.prepare(`
    SELECT COALESCE(SUM(total_ttc), 0) as total,
           COUNT(*) as count
    FROM sales
    WHERE created_at >= date('now', 'weekday 1', '-7 days')
  `).get();

  const month = db.prepare(`
    SELECT COALESCE(SUM(total_ttc), 0) as total,
           COUNT(*) as count
    FROM sales
    WHERE strftime('%Y-%m', created_at) = strftime('%Y-%m', 'now')
  `).get();

  res.json({
    today: { total: round2(today.total), count: today.count },
    week: { total: round2(week.total), count: week.count },
    month: { total: round2(month.total), count: month.count }
  });
});

// GET /api/sales
router.get('/', (req, res) => {
  const { date_from, date_to } = req.query;
  let query = `
    SELECT s.*, u.full_name as user_name
    FROM sales s
    JOIN users u ON s.user_id = u.id
  `;
  const conditions = [];
  const params = [];

  // Non-admin users only see their own sales
  if (req.user.role !== 'admin') {
    conditions.push('s.user_id = ?');
    params.push(req.user.id);
  }

  if (date_from) {
    conditions.push('date(s.created_at) >= date(?)');
    params.push(date_from);
  }

  if (date_to) {
    conditions.push('date(s.created_at) <= date(?)');
    params.push(date_to);
  }

  if (conditions.length > 0) {
    query += ' WHERE ' + conditions.join(' AND ');
  }

  query += ' ORDER BY s.created_at DESC';

  const sales = db.prepare(query).all(...params);
  res.json(sales);
});

// POST /api/sales
router.post('/', (req, res) => {
  const { client_name, payment_method, items } = req.body;

  if (!payment_method || !items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Champs obligatoires: payment_method, items (tableau non vide)' });
  }

  if (!['especes', 'carte', 'twint'].includes(payment_method)) {
    return res.status(400).json({ error: 'Méthode de paiement invalide: especes, carte ou twint' });
  }

  const createSale = db.transaction(() => {
    let saleTotalHt = 0;
    let saleTotalTva = 0;
    let saleTotalTtc = 0;

    // Insert sale placeholder
    const saleResult = db.prepare(
      'INSERT INTO sales (user_id, client_name, total_ht, total_tva, total_ttc, payment_method) VALUES (?, ?, 0, 0, 0, ?)'
    ).run(req.user.id, client_name || null, payment_method);

    const saleId = saleResult.lastInsertRowid;

    for (const item of items) {
      const { item_type, item_id, quantity } = item;
      const qty = quantity || 1;

      if (!item_type || !item_id) {
        throw new Error('Chaque item doit avoir item_type et item_id');
      }

      let itemData;
      if (item_type === 'service') {
        itemData = db.prepare('SELECT * FROM services WHERE id = ? AND active = 1').get(item_id);
        if (!itemData) throw new Error(`Service ID ${item_id} non trouvé`);
      } else if (item_type === 'produit') {
        itemData = db.prepare('SELECT * FROM products WHERE id = ? AND active = 1').get(item_id);
        if (!itemData) throw new Error(`Produit ID ${item_id} non trouvé`);
        if (itemData.stock < qty) {
          throw new Error(`Stock insuffisant pour ${itemData.name} (disponible: ${itemData.stock})`);
        }
        // Decrease stock
        db.prepare('UPDATE products SET stock = stock - ? WHERE id = ?').run(qty, item_id);
      } else {
        throw new Error('item_type doit être "service" ou "produit"');
      }

      const lineTtc = round2(itemData.price * qty);
      const { totalHt, totalTva, totalTtc } = calculateTva(lineTtc, itemData.tva_rate);

      db.prepare(`
        INSERT INTO sale_items (sale_id, item_type, item_id, item_name, quantity, unit_price, tva_rate, total_ht, total_tva, total_ttc)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(saleId, item_type, item_id, itemData.name, qty, itemData.price, itemData.tva_rate, totalHt, totalTva, totalTtc);

      saleTotalHt += totalHt;
      saleTotalTva += totalTva;
      saleTotalTtc += totalTtc;
    }

    // Update sale totals
    saleTotalHt = round2(saleTotalHt);
    saleTotalTva = round2(saleTotalTva);
    saleTotalTtc = round2(saleTotalTtc);

    db.prepare(
      'UPDATE sales SET total_ht = ?, total_tva = ?, total_ttc = ? WHERE id = ?'
    ).run(saleTotalHt, saleTotalTva, saleTotalTtc, saleId);

    return saleId;
  });

  try {
    const saleId = createSale();
    const sale = db.prepare(`
      SELECT s.*, u.full_name as user_name
      FROM sales s
      JOIN users u ON s.user_id = u.id
      WHERE s.id = ?
    `).get(saleId);
    const saleItems = db.prepare('SELECT * FROM sale_items WHERE sale_id = ?').all(saleId);

    res.status(201).json({ ...sale, items: saleItems });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// GET /api/sales/:id
router.get('/:id', (req, res) => {
  const { id } = req.params;

  let sale;
  if (req.user.role === 'admin') {
    sale = db.prepare(`
      SELECT s.*, u.full_name as user_name
      FROM sales s
      JOIN users u ON s.user_id = u.id
      WHERE s.id = ?
    `).get(id);
  } else {
    sale = db.prepare(`
      SELECT s.*, u.full_name as user_name
      FROM sales s
      JOIN users u ON s.user_id = u.id
      WHERE s.id = ? AND s.user_id = ?
    `).get(id, req.user.id);
  }

  if (!sale) {
    return res.status(404).json({ error: 'Vente non trouvée' });
  }

  const items = db.prepare('SELECT * FROM sale_items WHERE sale_id = ?').all(id);
  res.json({ ...sale, items });
});

module.exports = router;
