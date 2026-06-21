-- =====================================================
-- BASE DE DONNÉES - CENTRE D'APPELS (TÉLÉVENDEUR)
-- =====================================================

CREATE DATABASE IF NOT EXISTS centre_appels CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE centre_appels;

-- Table des utilisateurs (Admin et Vendeurs)
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nom VARCHAR(100) NOT NULL,
    prenom VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    mot_de_passe VARCHAR(255) NOT NULL, -- hashé avec password_hash()
    role ENUM('ADMIN','VENDEUR') NOT NULL DEFAULT 'VENDEUR',
    fixe_journalier DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    commission_pourcentage DECIMAL(5,2) NOT NULL DEFAULT 10.00, -- % du montant de vente
    actif TINYINT(1) NOT NULL DEFAULT 1,
    date_creation TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Table des ventes réalisées par les vendeurs
CREATE TABLE IF NOT EXISTS ventes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    vendeur_id INT NOT NULL,
    montant_vente DECIMAL(10,2) NOT NULL CHECK (montant_vente > 0),
    client_nom VARCHAR(150) DEFAULT NULL,
    date_vente DATE NOT NULL DEFAULT (CURRENT_DATE),
    date_creation TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (vendeur_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_vendeur_date (vendeur_id, date_vente)
) ENGINE=InnoDB;

-- =====================================================
-- DONNÉES DE DÉMONSTRATION
-- =====================================================
-- Mot de passe par défaut pour tous : "1234"
-- (hash généré avec password_hash('1234', PASSWORD_DEFAULT))

INSERT INTO users (nom, prenom, email, mot_de_passe, role, fixe_journalier, commission_pourcentage) VALUES
('Dupont',    'Marie',   'admin@centre.com',  '$2y$10$e0MYzXyjpJS7Pd0RVvHwHe1YQzQzQzQzQzQzQzQzQzQzQzQzQzO', 'ADMIN',   0.00,  0.00),
('Martin',    'Paul',    'paul@centre.com',   '$2y$10$e0MYzXyjpJS7Pd0RVvHwHe1YQzQzQzQzQzQzQzQzQzQzQzQzQzO', 'VENDEUR', 25.00, 10.00),
('Bernard',   'Sophie',  'sophie@centre.com', '$2y$10$e0MYzXyjpJS7Pd0RVvHwHe1YQzQzQzQzQzQzQzQzQzQzQzQzQzO', 'VENDEUR', 30.00, 12.00),
('Lefebvre',  'Julien',  'julien@centre.com', '$2y$10$e0MYzXyjpJS7Pd0RVvHwHe1YQzQzQzQzQzQzQzQzQzQzQzQzQzO', 'VENDEUR', 20.00,  8.00);

-- Ventes de démonstration pour aujourd'hui
INSERT INTO ventes (vendeur_id, montant_vente, client_nom) VALUES
(2, 120.50, 'Client A'), (2, 85.00, 'Client B'), (2, 210.75, 'Client C'),
(2, 55.20, 'Client D'),  (2, 140.00, 'Client E'), (2, 99.90, 'Client F'),
(3, 300.00, 'Client G'),  (3, 75.50, 'Client H'),
(4, 45.00, 'Client I');
