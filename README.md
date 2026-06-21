# 📞 Centre d'Appels Pro — Gestion & Calcul Salarial des Télévendeurs

**Centre d'Appels Pro** est une application de gestion d'un centre d'appels permettant de calculer automatiquement le salaire de chaque télévendeur (commissions, primes, super primes) selon ses ventes du jour.

L'application fonctionne en **mode autonome** (JavaScript pur + `localStorage`, aucune installation requise) et propose aussi un **backend optionnel** (PHP + MySQL) pour une vraie persistance des données.

---

## 🚀 Fonctionnalités

- **Authentification** Admin / Vendeur
- **Tableau de bord Admin** : vue d'ensemble de tous les vendeurs du jour
- **Gestion des vendeurs** : ajout, modification, suppression (CRUD)
- **Suivi des ventes** : ajout/suppression des ventes du jour, alertes en temps réel
- **Calcul automatique du salaire** selon les règles métier
- **Historique** des salaires sur plusieurs jours
- **Interface responsive** (mobile, tablette, desktop)

---

## 🧮 Règles métier (calcul du salaire)

| Règle | Formule |
|-------|---------|
| Commission par vente | `montant × (commissionPct / 100)` arrondi à 0.01€ |
| Prime fixe | Accordée **SI** `nb_ventes ≥ 3`, sinon perdue |
| Super Prime | Si `nb_ventes > 5` → `((nb_ventes - 5) × prix_moyen) / 10` |
| Salaire final | `commissions + prime_fixe + super_prime` (arrondi à 2 décimales) |

> ⚠️ Les arrondis sont faits avec `Math.round((x + EPSILON) * 100) / 100` pour éviter les erreurs de virgule flottante.

---

## 🗂️ Structure du projet

```
telemarketer-sales-commission-system/
├── assets/
│   ├── css/
│   │   └── styles.css       → Styles personnalisés (thème sombre, animations)
│   └── js/                  → Librairies front-end additionnelles (si besoin)
├── scripts/
│   └── app.js                → Logique applicative complète (auth, CRUD, calculs, rendu)
├── backend/
│   ├── api.php                → API REST en PHP (PDO + sessions) — mode production
│   └── database.sql           → Script SQL de création de la base + données de démo
├── index.html                 → Page principale (structure HTML de l'application)
└── README.md                  → Ce fichier
```

---

## 💻 Installation et lancement

### Option 1 — Mode démo immédiat (recommandé)

Aucune installation requise :

1. Téléchargez ou clonez le dépôt :
   ```bash
   git clone https://github.com/<votre-utilisateur>/telemarketer-sales-commission-system.git
   cd telemarketer-sales-commission-system
   ```
2. Ouvrez simplement `index.html` dans votre navigateur (double-clic, ou clic droit → **Open with Live Server** dans VS Code).

Les données sont sauvegardées automatiquement en **localStorage**.

### Option 2 — Mode production (PHP + MySQL)

1. Importez `backend/database.sql` dans phpMyAdmin ou via la ligne de commande :
   ```bash
   mysql -u root -p < backend/database.sql
   ```
2. Placez le dossier du projet dans votre serveur web (`htdocs`/`www`).
3. Configurez les identifiants MySQL dans `backend/api.php` (variables `$DB_HOST`, `$DB_NAME`, `$DB_USER`, `$DB_PASS`).
4. Adaptez les appels de données dans `scripts/app.js` pour utiliser `fetch()` vers `backend/api.php` au lieu du `localStorage`, si vous souhaitez la persistance réelle.

---

## 🔐 Comptes de démo

| Email | Rôle | Fixe/jour | Commission |
|-------|------|-----------|------------|
| `admin@centre.com` | Admin | — | — |
| `paul@centre.com` | Vendeur | 25 € | 10% |
| `sophie@centre.com` | Vendeur | 30 € | 12% |
| `julien@centre.com` | Vendeur | 20 € | 8% |

**Mot de passe pour tous : `1234`**

---

## 📊 Exemple de calcul

**Sophie fait 6 ventes aujourd'hui** pour un total de 375,50 € :
- Prix moyen : `375.50 / 6 = 62.58 €`
- Commissions (12%) : `62.58 × 12% × 6 = 45.06 €`
- Prime fixe (≥ 3 ventes) : `+30.00 €`
- Super Prime (> 5 ventes) : `((6-5) × 62.58) / 10 = 6.26 €`
- **Salaire total : `45.06 + 30.00 + 6.26 = 81.32 €`** ✅

---

## 🛠️ Technologies

- **Frontend** : HTML5 + JavaScript pur (vanilla) + Tailwind CSS (CDN) + Font Awesome
- **Backend (optionnel)** : PHP 7.4+ avec PDO (MySQL/MariaDB)
- **Base de données (optionnelle)** : MySQL — relations `users` ↔ `ventes`

---

**Projet de gestion d'un centre d'appels — calcul automatique des salaires des télévendeurs.**
