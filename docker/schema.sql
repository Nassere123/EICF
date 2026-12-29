-- ONG EICF — Schéma MySQL 8 du Back-Office (V1)
-- Compatible Docker local (MySQL 8) & TPEcloud cPanel (MySQL / MariaDB)

SET NAMES utf8mb4;
SET time_zone = '+00:00';

-- 1. Comptes administrateurs
CREATE TABLE IF NOT EXISTS admin_users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(190) NOT NULL UNIQUE,
  name VARCHAR(140) NOT NULL,
  role ENUM('admin', 'editeur') NOT NULL DEFAULT 'admin',
  password_hash VARCHAR(255) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  last_login_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Actualités & Événements
CREATE TABLE IF NOT EXISTS articles (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(190) NOT NULL UNIQUE,
  title VARCHAR(255) NOT NULL,
  category VARCHAR(100) NOT NULL DEFAULT 'Actualités EICF',
  published_date DATE NOT NULL,
  location VARCHAR(160) NULL,
  image VARCHAR(500) NULL,
  excerpt TEXT NOT NULL,
  content LONGTEXT NOT NULL,
  project_slug VARCHAR(140) NULL,
  is_published TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_articles_published_date (is_published, published_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Projets (en cours / achevés / en conception)
CREATE TABLE IF NOT EXISTS projects (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(190) NOT NULL UNIQUE,
  name VARCHAR(160) NOT NULL,
  full_name VARCHAR(255) NOT NULL,
  status ENUM('en-cours', 'acheve', 'conception') NOT NULL DEFAULT 'en-cours',
  domain_slug VARCHAR(160) NOT NULL DEFAULT 'developpement-social-communautaire',
  zone VARCHAR(220) NOT NULL,
  periode VARCHAR(100) NULL,
  budget VARCHAR(120) NULL,
  beneficiaires INT UNSIGNED NOT NULL DEFAULT 0,
  beneficiaires_label VARCHAR(160) NOT NULL DEFAULT 'bénéficiaires directs',
  summary TEXT NOT NULL,
  resultats_json JSON NULL,
  partners_json JSON NULL,
  besoin_financement VARCHAR(160) NULL,
  image VARCHAR(500) NULL,
  is_published TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_projects_status (is_published, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Médiathèque & Centre Documentaire (vrais PDF)
CREATE TABLE IF NOT EXISTS documents (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(80) NOT NULL UNIQUE,
  slug VARCHAR(190) NOT NULL UNIQUE,
  title VARCHAR(255) NOT NULL,
  type VARCHAR(120) NOT NULL DEFAULT 'Rapports annuels',
  category VARCHAR(80) NOT NULL DEFAULT 'rapports',
  confidentiality ENUM('public', 'sur-demande') NOT NULL DEFAULT 'public',
  year SMALLINT UNSIGNED NOT NULL DEFAULT 2026,
  size_label VARCHAR(60) NULL,
  pages_label VARCHAR(60) NULL,
  summary TEXT NOT NULL,
  file_url VARCHAR(500) NULL,
  project_slug VARCHAR(140) NULL,
  is_published TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_docs_cat (is_published, category, confidentiality)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Boîte de réception des formulaires (Contact, Partenariats, Candidatures, Documents, Newsletters)
CREATE TABLE IF NOT EXISTS submissions (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  reference VARCHAR(60) NOT NULL UNIQUE,
  action_type ENUM('contact', 'partenariat', 'information', 'candidature', 'document-request', 'newsletter') NOT NULL,
  status ENUM('nouveau', 'en_cours', 'traite', 'archive') NOT NULL DEFAULT 'nouveau',
  nom VARCHAR(160) NULL,
  email VARCHAR(190) NOT NULL,
  telephone VARCHAR(60) NULL,
  organisation VARCHAR(200) NULL,
  sujet VARCHAR(255) NULL,
  message TEXT NULL,
  meta_json JSON NULL,
  attachment_name VARCHAR(255) NULL,
  notes_admin TEXT NULL,
  ip_address VARCHAR(64) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_submissions_filter (action_type, status, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Paramètres dynamiques du site (dont la carte événementielle Meilleurs Vœux)
CREATE TABLE IF NOT EXISTS site_settings (
  setting_key VARCHAR(100) PRIMARY KEY,
  setting_value JSON NOT NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Témoignages bénéficiaires & récits de terrain (avec impact Avant / Après & PSEA)
CREATE TABLE IF NOT EXISTS testimonials (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(190) NOT NULL UNIQUE,
  name VARCHAR(160) NOT NULL,
  role VARCHAR(220) NOT NULL,
  locality VARCHAR(200) NOT NULL,
  domain VARCHAR(160) NOT NULL,
  year_label VARCHAR(40) NOT NULL DEFAULT '2026',
  project_slug VARCHAR(140) NULL,
  image VARCHAR(500) NULL,
  quote TEXT NOT NULL,
  story TEXT NOT NULL,
  impact_indicator VARCHAR(220) NULL,
  impact_before VARCHAR(220) NULL,
  impact_after VARCHAR(220) NULL,
  consent_protected TINYINT(1) NOT NULL DEFAULT 0,
  is_published TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_testimonials_pub (is_published, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Partenaires (Niveaux 1, 2, 3 + affichage bandeau accueil)
CREATE TABLE IF NOT EXISTS partners (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(190) NOT NULL UNIQUE,
  name VARCHAR(200) NOT NULL,
  level TINYINT UNSIGNED NOT NULL DEFAULT 1,
  logo VARCHAR(500) NULL,
  text_label VARCHAR(200) NULL,
  url VARCHAR(500) NULL,
  show_on_home TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 10,
  is_published TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_partners_level (is_published, level, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Réglage initial de la carte événementielle Meilleurs Vœux 2027
INSERT IGNORE INTO site_settings (setting_key, setting_value) VALUES (
  'event_greeting',
  JSON_OBJECT(
    'enabled', true,
    'title', 'Meilleurs Vœux 2027 — ONG EICF',
    'imageUrl', '/images/voeux-2027.jpg',
    'durationMs', 5500,
    'confetti', true,
    'expiresAt', '2027-02-01'
  )
);
