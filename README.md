# SalonCaisse - Caisse enregistreuse pour salon de coiffure

Application PWA de gestion de caisse enregistreuse pour salons de coiffure, conforme aux normes suisses.

## Fonctionnalites

- **Caisse (POS)** - Interface tactile pour enregistrer les ventes
- **Gestion des ventes** - Historique avec filtres par date
- **Produits et services** - Catalogue complet avec TVA suisse
- **Multi-utilisateurs** - Roles admin et collaborateur
- **PWA** - Installable sur iPhone, Android, et desktop
- **Mode hors-ligne** - Fonctionne sans connexion internet
- **Normes suisses** - TVA 8.1%, monnaie CHF, TWINT

## Installation

```bash
# Backend
cd backend
npm install
npm run seed   # Donnees de demo

# Frontend
cd ../frontend
npm install
```

## Demarrage (developpement)

```bash
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend
cd frontend
npm run dev
```

Ouvrir http://localhost:5173

## Demarrage (production)

```bash
cd frontend && npm run build
cd ../backend && npm start
```

Ouvrir http://localhost:3001

## Comptes de demo

| Role | Identifiant | Mot de passe |
|------|------------|-------------|
| Admin | `admin` | `admin123` |
| Collaborateur | `marie` | `marie123` |

## Installer sur telephone (PWA)

1. Ouvrir l'application dans le navigateur
2. **iPhone** : Safari > Partager > Sur l'ecran d'accueil
3. **Android** : Chrome > Menu > Installer l'application

## Stack technique

- Frontend : React 18 + Vite + Tailwind CSS
- Backend : Node.js + Express + SQLite
- Auth : JWT
- PWA : Service Worker + Web App Manifest
