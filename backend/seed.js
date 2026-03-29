require('dotenv').config();

const bcrypt = require('bcryptjs');
const { db } = require('./db/database');

console.log('Initialisation des données de démonstration...');

// Clear existing data
db.exec(`
  DELETE FROM sale_items;
  DELETE FROM sales;
  DELETE FROM products;
  DELETE FROM services;
  DELETE FROM categories;
  DELETE FROM users;
`);

// --- Users ---
const adminHash = bcrypt.hashSync('admin123', 10);
const marieHash = bcrypt.hashSync('marie123', 10);

db.prepare('INSERT INTO users (username, password_hash, full_name, role) VALUES (?, ?, ?, ?)').run(
  'admin', adminHash, 'Administrateur', 'admin'
);
db.prepare('INSERT INTO users (username, password_hash, full_name, role) VALUES (?, ?, ?, ?)').run(
  'marie', marieHash, 'Marie Dupont', 'collaborateur'
);
console.log('Utilisateurs créés: admin, marie');

// --- Categories ---
const insertCat = db.prepare('INSERT INTO categories (name, type) VALUES (?, ?)');

const catCoupe = insertCat.run('Coupe', 'service').lastInsertRowid;
const catColoration = insertCat.run('Coloration', 'service').lastInsertRowid;
const catSoin = insertCat.run('Soin', 'service').lastInsertRowid;
const catProduits = insertCat.run('Produits capillaires', 'produit').lastInsertRowid;
const catAccessoires = insertCat.run('Accessoires', 'produit').lastInsertRowid;
console.log('Catégories créées: Coupe, Coloration, Soin, Produits capillaires, Accessoires');

// --- Services (prices in CHF, Swiss TVA 8.1%) ---
const insertService = db.prepare(
  'INSERT INTO services (name, category_id, price, tva_rate, duration_min) VALUES (?, ?, ?, ?, ?)'
);

insertService.run('Coupe homme', catCoupe, 35.00, 8.1, 30);
insertService.run('Coupe femme', catCoupe, 55.00, 8.1, 45);
insertService.run('Coloration', catColoration, 80.00, 8.1, 60);
insertService.run('Mèches', catColoration, 120.00, 8.1, 90);
insertService.run('Brushing', catCoupe, 40.00, 8.1, 30);
insertService.run('Soin profond', catSoin, 45.00, 8.1, 45);
console.log('Services créés: 6 prestations');

// --- Products (prices in CHF, Swiss TVA 8.1%) ---
const insertProduct = db.prepare(
  'INSERT INTO products (name, category_id, price, tva_rate, stock) VALUES (?, ?, ?, ?, ?)'
);

insertProduct.run('Shampoing pro', catProduits, 22.00, 8.1, 50);
insertProduct.run('Après-shampoing', catProduits, 18.00, 8.1, 40);
insertProduct.run('Huile capillaire', catProduits, 28.00, 8.1, 30);
insertProduct.run('Laque', catProduits, 15.00, 8.1, 25);
console.log('Produits créés: 4 articles');

console.log('\nDonnées de démonstration initialisées avec succès!');
console.log('Connexion admin: admin / admin123');
console.log('Connexion collaborateur: marie / marie123');
