const express = require('express');
const bcrypt = require('bcryptjs');
const { db } = require('../db/database');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// All routes require authentication + admin
router.use(authenticate, requireAdmin);

// GET /api/users
router.get('/', (req, res) => {
  const users = db.prepare(
    'SELECT id, username, full_name, role, active, created_at FROM users ORDER BY created_at DESC'
  ).all();
  res.json(users);
});

// POST /api/users
router.post('/', (req, res) => {
  const { username, password, full_name, role } = req.body;

  if (!username || !password || !full_name) {
    return res.status(400).json({ error: 'Champs obligatoires: username, password, full_name' });
  }

  const validRole = role === 'admin' || role === 'collaborateur' ? role : 'collaborateur';
  const password_hash = bcrypt.hashSync(password, 10);

  try {
    const result = db.prepare(
      'INSERT INTO users (username, password_hash, full_name, role) VALUES (?, ?, ?, ?)'
    ).run(username, password_hash, full_name, validRole);

    const user = db.prepare(
      'SELECT id, username, full_name, role, active, created_at FROM users WHERE id = ?'
    ).get(result.lastInsertRowid);

    res.status(201).json(user);
  } catch (err) {
    if (err.message.includes('UNIQUE constraint')) {
      return res.status(409).json({ error: 'Ce nom d\'utilisateur existe déjà' });
    }
    throw err;
  }
});

// PUT /api/users/:id
router.put('/:id', (req, res) => {
  const { id } = req.params;
  const { username, password, full_name, role, active } = req.body;

  const existing = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ error: 'Utilisateur non trouvé' });
  }

  const updates = {
    username: username || existing.username,
    full_name: full_name || existing.full_name,
    role: (role === 'admin' || role === 'collaborateur') ? role : existing.role,
    active: active !== undefined ? (active ? 1 : 0) : existing.active
  };

  if (password) {
    updates.password_hash = bcrypt.hashSync(password, 10);
  } else {
    updates.password_hash = existing.password_hash;
  }

  try {
    db.prepare(
      'UPDATE users SET username = ?, password_hash = ?, full_name = ?, role = ?, active = ? WHERE id = ?'
    ).run(updates.username, updates.password_hash, updates.full_name, updates.role, updates.active, id);

    const user = db.prepare(
      'SELECT id, username, full_name, role, active, created_at FROM users WHERE id = ?'
    ).get(id);

    res.json(user);
  } catch (err) {
    if (err.message.includes('UNIQUE constraint')) {
      return res.status(409).json({ error: 'Ce nom d\'utilisateur existe déjà' });
    }
    throw err;
  }
});

// DELETE /api/users/:id (soft delete)
router.delete('/:id', (req, res) => {
  const { id } = req.params;

  const existing = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ error: 'Utilisateur non trouvé' });
  }

  db.prepare('UPDATE users SET active = 0 WHERE id = ?').run(id);
  res.json({ message: 'Utilisateur désactivé' });
});

module.exports = router;
