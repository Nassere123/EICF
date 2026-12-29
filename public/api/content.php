<?php
declare(strict_types=1);

/**
 * ONG EICF — API publique en lecture seule (/api/content.php)
 * Sert les actualités, projets, documents PDF et réglages événementiels publiés
 * dans le back-office MySQL afin de les fusionner en temps réel avec le front.
 */

require_once __DIR__ . '/db.php';

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: public, max-age=30, must-revalidate');

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'Méthode non autorisée.'], JSON_UNESCAPED_UNICODE);
    exit;
}

try {
    $pdo = eicf_db();

    $articles = $pdo->query('SELECT id, slug, title, category, published_date AS date, location, image, excerpt, content, project_slug AS project FROM articles WHERE is_published = 1 ORDER BY published_date DESC, id DESC')->fetchAll();

    $projects = $pdo->query('SELECT id, slug, name, full_name AS fullName, status, domain_slug AS domain, zone, periode, budget, beneficiaires, beneficiaires_label AS beneficiairesLabel, summary, resultats_json, partners_json, besoin_financement AS besoinFinancement, image FROM projects WHERE is_published = 1 ORDER BY id DESC')->fetchAll();
    foreach ($projects as &$p) {
        $p['beneficiaires'] = (int)$p['beneficiaires'];
        $p['resultats'] = is_string($p['resultats_json']) ? (json_decode($p['resultats_json'], true) ?: []) : [];
        $p['partners'] = is_string($p['partners_json']) ? (json_decode($p['partners_json'], true) ?: []) : [];
        unset($p['resultats_json'], $p['partners_json']);
    }

    $documents = $pdo->query('SELECT id, code, slug, title, type, category, confidentiality, year, size_label AS size, pages_label AS pages, summary, file_url AS fileUrl, project_slug AS project FROM documents WHERE is_published = 1 ORDER BY year DESC, id DESC')->fetchAll();
    foreach ($documents as &$d) {
        $d['year'] = (int)$d['year'];
    }

    $testimonials = [];
    try {
        $tRows = $pdo->query('SELECT id, slug, name, role, locality, domain, year_label AS year, project_slug AS project, image, quote, story, impact_indicator, impact_before, impact_after, consent_protected FROM testimonials WHERE is_published = 1 ORDER BY id DESC')->fetchAll();
        foreach ($tRows as $t) {
            $testimonials[] = [
                'id' => (int)$t['id'],
                'slug' => $t['slug'],
                'name' => $t['name'],
                'role' => $t['role'],
                'locality' => $t['locality'],
                'domain' => $t['domain'],
                'year' => $t['year'],
                'project' => $t['project'] ?: '',
                'image' => $t['image'] ?: '/images/communaute-groupe-notables.jpg',
                'quote' => $t['quote'],
                'story' => $t['story'],
                'beforeAfterImpact' => [
                    'indicator' => $t['impact_indicator'] ?: 'Impact communautaire constaté',
                    'before' => $t['impact_before'] ?: 'Situation avant intervention',
                    'after' => $t['impact_after'] ?: 'Amélioration durable constatée',
                ],
                'consentProtected' => (bool)$t['consent_protected'],
            ];
        }
    } catch (Throwable $e) {
        // Table non encore créée
    }

    $partners = [];
    try {
        $pRows = $pdo->query('SELECT id, slug, name, level, logo, text_label AS text, url, show_on_home, sort_order FROM partners WHERE is_published = 1 ORDER BY level ASC, sort_order ASC, id DESC')->fetchAll();
        foreach ($pRows as $p) {
            $partners[] = [
                'id' => (int)$p['id'],
                'slug' => $p['slug'],
                'name' => $p['name'],
                'level' => (int)$p['level'],
                'logo' => $p['logo'] ?: null,
                'text' => $p['text'] ?: null,
                'url' => $p['url'] ?: null,
                'showOnHome' => (bool)$p['show_on_home'],
                'sortOrder' => (int)$p['sort_order'],
            ];
        }
    } catch (Throwable $e) {
        // Table non encore créée
    }

    $settingsRows = $pdo->query('SELECT setting_key, setting_value FROM site_settings')->fetchAll();
    $settings = [];
    foreach ($settingsRows as $row) {
        $settings[$row['setting_key']] = json_decode((string)$row['setting_value'], true);
    }

    echo json_encode([
        'ok' => true,
        'articles' => $articles,
        'projects' => $projects,
        'documents' => $documents,
        'testimonials' => $testimonials,
        'partners' => $partners,
        'settings' => $settings,
    ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
} catch (Throwable $e) {
    // Graceful degradation : si la DB n'est pas configurée, le front garde ses données statiques
    echo json_encode([
        'ok' => false,
        'articles' => [],
        'projects' => [],
        'documents' => [],
        'testimonials' => [],
        'partners' => [],
        'settings' => [],
    ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
}
