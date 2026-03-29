require('dotenv').config();

// Generate JWT_SECRET if not set (production safety)
if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = require('crypto').randomBytes(32).toString('hex');
  console.log('JWT_SECRET auto-generated (set JWT_SECRET env var in production)');
}

const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const authRoutes = require('./routes/auth');
const usersRoutes = require('./routes/users');
const productsRoutes = require('./routes/products');
const servicesRoutes = require('./routes/services');
const categoriesRoutes = require('./routes/categories');
const salesRoutes = require('./routes/sales');

const app = express();
const PORT = process.env.PORT || 3001;

// Auto-seed on first run if database has no users
try {
  const db = require('./db/database');
  const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get();
  if (userCount.count === 0) {
    console.log('Base de donnees vide, initialisation des donnees...');
    require('child_process').execSync('node seed.js', { cwd: __dirname, stdio: 'inherit' });
  }
} catch (e) {
  console.log('Auto-seed skipped:', e.message);
}

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/products', productsRoutes);
app.use('/api/services', servicesRoutes);
app.use('/api/categories', categoriesRoutes);
app.use('/api/sales', salesRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', currency: 'CHF', vat_standard: 8.1, vat_reduced: 2.6 });
});

// Serve frontend in production
const frontendDist = path.join(__dirname, '..', 'frontend', 'dist');
app.use(express.static(frontendDist));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) return next();
  res.sendFile(path.join(frontendDist, 'index.html'));
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Erreur serveur:', err.stack);
  res.status(500).json({ error: 'Erreur interne du serveur' });
});

app.listen(PORT, () => {
  console.log(`Serveur démarré sur le port ${PORT}`);
  console.log(`API disponible sur http://localhost:${PORT}/api`);
});

module.exports = app;
