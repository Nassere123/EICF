<?php
declare(strict_types=1);

/**
 * ONG EICF — API d'administration sécurisée (/api/admin.php)
 * Toutes les routes requièrent une session admin valide (eicf_require_admin)
 * et toutes les mutations (POST) vérifient le jeton CSRF (eicf_verify_csrf).
 */

require_once __DIR__ . '/db.php';

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$admin = eicf_require_admin();

try {
    $pdo = eicf_db();
} catch (Throwable $e) {
    eicf_json(503, ['ok' => false, 'error' => 'Base de données indisponible.']);
}

function slugify(string $text): string {
    $t = trim($text);
    if (function_exists('iconv')) {
        $converted = @iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $t);
        if (is_string($converted)) {
            $t = $converted;
        }
    }
    $t = strtolower($t);
    $t = preg_replace('/[^a-z0-9]+/', '-', $t) ?? '';
    $t = trim($t, '-');
    return $t !== '' ? substr($t, 0, 140) : ('item-' . bin2hex(random_bytes(4)));
}

function str_cut(?string $val, int $max): string {
    $v = trim((string)($val ?? ''));
    return function_exists('mb_substr') ? mb_substr($v, 0, $max, 'UTF-8') : substr($v, 0, $max);
}

function ensure_upload_dir(): string {
    $dir = dirname(__DIR__) . '/uploads';
    if (!is_dir($dir)) {
        @mkdir($dir, 0755, true);
    }
    $hta = $dir . '/.htaccess';
    if (!is_file($hta)) {
        @file_put_contents(
            $hta,
            "Options -Indexes\n<FilesMatch \"\\.(php|phtml|php5|phar|cgi|pl|sh)$\">\n  Require all denied\n</FilesMatch>\n"
        );
    }
    return $dir;
}

// ======================= GET =======================
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $resource = trim((string)($_GET['resource'] ?? 'dashboard'));

    if ($resource === 'dashboard') {
        $stats = [
            'submissionsNew' => (int)$pdo->query("SELECT COUNT(*) FROM submissions WHERE status = 'nouveau'")->fetchColumn(),
            'submissionsTotal' => (int)$pdo->query('SELECT COUNT(*) FROM submissions')->fetchColumn(),
            'newsletterCount' => (int)$pdo->query("SELECT COUNT(*) FROM submissions WHERE action_type = 'newsletter'")->fetchColumn(),
            'articlesTotal' => (int)$pdo->query('SELECT COUNT(*) FROM articles')->fetchColumn(),
            'projectsTotal' => (int)$pdo->query('SELECT COUNT(*) FROM projects')->fetchColumn(),
            'documentsTotal' => (int)$pdo->query('SELECT COUNT(*) FROM documents')->fetchColumn(),
            'testimonialsTotal' => (int)$pdo->query('SELECT COUNT(*) FROM testimonials')->fetchColumn(),
            'partnersTotal' => (int)$pdo->query('SELECT COUNT(*) FROM partners')->fetchColumn(),
        ];
        $recent = $pdo->query('SELECT id, reference, action_type, status, nom, email, organisation, sujet, created_at FROM submissions ORDER BY created_at DESC LIMIT 8')->fetchAll();
        eicf_json(200, ['ok' => true, 'stats' => $stats, 'recentSubmissions' => $recent, 'admin' => $admin]);
    }

    if ($resource === 'submissions') {
        $where = [];
        $params = [];
        $type = trim((string)($_GET['type'] ?? ''));
        $status = trim((string)($_GET['status'] ?? ''));
        if ($type !== '' && $type !== 'all') {
            $where[] = 'action_type = ?';
            $params[] = $type;
        }
        if ($status !== '' && $status !== 'all') {
            $where[] = 'status = ?';
            $params[] = $status;
        }
        $sql = 'SELECT * FROM submissions' . ($where ? ' WHERE ' . implode(' AND ', $where) : '') . ' ORDER BY created_at DESC LIMIT 500';
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $rows = $stmt->fetchAll();

        if (($_GET['export'] ?? '') === 'csv') {
            header('Content-Type: text/csv; charset=utf-8');
            header('Content-Disposition: attachment; filename="eicf-demandes-' . date('Y-m-d') . '.csv"');
            header('Cache-Control: no-store');
            echo "\xEF\xBB\xBF";
            $out = fopen('php://output', 'w');
            fputcsv($out, ['Référence', 'Type', 'Statut', 'Nom', 'Email', 'Téléphone', 'Organisation', 'Objet', 'Message', 'Pièce jointe', 'Notes admin', 'Date'], ';');
            foreach ($rows as $r) {
                fputcsv($out, [
                    $r['reference'],
                    $r['action_type'],
                    $r['status'],
                    $r['nom'],
                    $r['email'],
                    $r['telephone'],
                    $r['organisation'],
                    $r['sujet'],
                    $r['message'],
                    $r['attachment_name'],
                    $r['notes_admin'],
                    $r['created_at'],
                ], ';');
            }
            fclose($out);
            exit;
        }

        foreach ($rows as &$r) {
            if (is_string($r['meta_json'])) {
                $r['meta'] = json_decode($r['meta_json'], true);
            }
        }
        eicf_json(200, ['ok' => true, 'items' => $rows]);
    }

    if ($resource === 'articles') {
        $rows = $pdo->query('SELECT * FROM articles ORDER BY published_date DESC, id DESC')->fetchAll();
        eicf_json(200, ['ok' => true, 'items' => $rows]);
    }

    if ($resource === 'projects') {
        $rows = $pdo->query('SELECT * FROM projects ORDER BY id DESC')->fetchAll();
        foreach ($rows as &$r) {
            $r['resultats'] = is_string($r['resultats_json']) ? (json_decode($r['resultats_json'], true) ?: []) : [];
            $r['partners'] = is_string($r['partners_json']) ? (json_decode($r['partners_json'], true) ?: []) : [];
        }
        eicf_json(200, ['ok' => true, 'items' => $rows]);
    }

    if ($resource === 'documents') {
        $rows = $pdo->query('SELECT * FROM documents ORDER BY year DESC, id DESC')->fetchAll();
        eicf_json(200, ['ok' => true, 'items' => $rows]);
    }

    if ($resource === 'testimonials') {
        $rows = $pdo->query('SELECT * FROM testimonials ORDER BY id DESC')->fetchAll();
        eicf_json(200, ['ok' => true, 'items' => $rows]);
    }

    if ($resource === 'partners') {
        $rows = $pdo->query('SELECT * FROM partners ORDER BY level ASC, sort_order ASC, id DESC')->fetchAll();
        eicf_json(200, ['ok' => true, 'items' => $rows]);
    }

    if ($resource === 'settings') {
        $rows = $pdo->query('SELECT setting_key, setting_value, updated_at FROM site_settings')->fetchAll();
        $map = [];
        foreach ($rows as $row) {
            $map[$row['setting_key']] = json_decode((string)$row['setting_value'], true);
        }
        eicf_json(200, ['ok' => true, 'settings' => $map]);
    }

    eicf_json(400, ['ok' => false, 'error' => 'Ressource inconnue.']);
}

// ======================= POST (mutations) =======================
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    eicf_json(405, ['ok' => false, 'error' => 'Méthode non autorisée.']);
}

eicf_verify_csrf();

// Upload sécurisé multipart/form-data (images & PDF)
$contentType = $_SERVER['CONTENT_TYPE'] ?? '';
if (stripos($contentType, 'multipart/form-data') !== false && (($_POST['resource'] ?? '') === 'upload')) {
    if (!isset($_FILES['file']) || !is_array($_FILES['file']) || ($_FILES['file']['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
        eicf_json(400, ['ok' => false, 'error' => 'Aucun fichier valide reçu.']);
    }

    $kind = trim((string)($_POST['kind'] ?? 'image')); // image | pdf
    $file = $_FILES['file'];
    $maxSize = $kind === 'pdf' ? 15 * 1024 * 1024 : 5 * 1024 * 1024;
    if ((int)$file['size'] > $maxSize) {
        eicf_json(400, ['ok' => false, 'error' => $kind === 'pdf' ? 'Le PDF dépasse 15 Mo.' : 'L’image dépasse 5 Mo.']);
    }

    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mime = (string)$finfo->file((string)$file['tmp_name']);

    $allowedMap = $kind === 'pdf'
        ? ['application/pdf' => 'pdf']
        : [
            'image/jpeg' => 'jpg',
            'image/png' => 'png',
            'image/webp' => 'webp',
        ];

    if (!isset($allowedMap[$mime])) {
        eicf_json(400, ['ok' => false, 'error' => 'Type de fichier non autorisé (' . $mime . ').']);
    }

    $ext = $allowedMap[$mime];
    $baseName = slugify(pathinfo((string)$file['name'], PATHINFO_FILENAME));
    $filename = date('Ym') . '-' . substr($baseName, 0, 48) . '-' . bin2hex(random_bytes(4)) . '.' . $ext;
    $uploadDir = ensure_upload_dir();
    $dest = $uploadDir . '/' . $filename;

    if (!move_uploaded_file((string)$file['tmp_name'], $dest)) {
        eicf_json(500, ['ok' => false, 'error' => 'Impossible d’enregistrer le fichier sur le serveur.']);
    }
    @chmod($dest, 0644);

    $sizeBytes = (int)$file['size'];
    $sizeLabel = $sizeBytes >= 1024 * 1024
        ? str_replace('.', ',', number_format($sizeBytes / (1024 * 1024), 1)) . ' Mo'
        : max(1, (int)round($sizeBytes / 1024)) . ' Ko';

    eicf_json(201, [
        'ok' => true,
        'url' => '/uploads/' . $filename,
        'filename' => $filename,
        'sizeLabel' => ($kind === 'pdf' ? 'PDF · ' : '') . $sizeLabel,
    ]);
}

$raw = file_get_contents('php://input');
$input = is_string($raw) ? json_decode($raw, true) : null;
if (!is_array($input)) {
    eicf_json(400, ['ok' => false, 'error' => 'Corps JSON invalide.']);
}

$resource = trim((string)($input['resource'] ?? ''));
$action = trim((string)($input['action'] ?? 'save'));

try {
// --- 1. SUBMISSIONS ---
if ($resource === 'submissions') {
    $id = (int)($input['id'] ?? 0);
    if ($id <= 0) {
        eicf_json(400, ['ok' => false, 'error' => 'ID invalide.']);
    }
    if ($action === 'delete') {
        $pdo->prepare('DELETE FROM submissions WHERE id = ?')->execute([$id]);
        eicf_json(200, ['ok' => true]);
    }
    $status = trim((string)($input['status'] ?? 'nouveau'));
    if (!in_array($status, ['nouveau', 'en_cours', 'traite', 'archive'], true)) {
        eicf_json(400, ['ok' => false, 'error' => 'Statut invalide.']);
    }
    $notes = str_cut($input['notes_admin'] ?? '', 4000);
    $pdo->prepare('UPDATE submissions SET status = ?, notes_admin = ? WHERE id = ?')->execute([$status, $notes, $id]);
    eicf_json(200, ['ok' => true]);
}

// --- 2. ARTICLES ---
if ($resource === 'articles') {
    $id = (int)($input['id'] ?? 0);
    if ($action === 'delete') {
        if ($id <= 0) eicf_json(400, ['ok' => false, 'error' => 'ID invalide.']);
        $pdo->prepare('DELETE FROM articles WHERE id = ?')->execute([$id]);
        eicf_json(200, ['ok' => true]);
    }

    $title = str_cut($input['title'] ?? '', 250);
    $excerpt = str_cut($input['excerpt'] ?? '', 1200);
    $content = str_cut($input['content'] ?? '', 40000);
    $category = str_cut($input['category'] ?? 'Actualités EICF', 100);
    $date = trim((string)($input['published_date'] ?? date('Y-m-d')));
    $location = str_cut($input['location'] ?? '', 160);
    $image = str_cut($input['image'] ?? '/images/assemblee-villageoise.jpg', 500);
    $projectSlug = str_cut($input['project_slug'] ?? '', 140);
    $isPublished = !empty($input['is_published']) ? 1 : 0;
    $slug = slugify((string)($input['slug'] ?? '') !== '' ? (string)$input['slug'] : $title);

    if ($title === '' || $excerpt === '') {
        eicf_json(400, ['ok' => false, 'error' => 'Le titre et le résumé sont obligatoires.']);
    }
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
        $date = date('Y-m-d');
    }

    if ($id > 0) {
        $stmt = $pdo->prepare('UPDATE articles SET slug=?, title=?, category=?, published_date=?, location=?, image=?, excerpt=?, content=?, project_slug=?, is_published=? WHERE id=?');
        $stmt->execute([$slug, $title, $category, $date, $location ?: null, $image ?: null, $excerpt, $content ?: $excerpt, $projectSlug ?: null, $isPublished, $id]);
        eicf_json(200, ['ok' => true, 'id' => $id, 'slug' => $slug]);
    }

    // Garantir unicité du slug
    $check = $pdo->prepare('SELECT id FROM articles WHERE slug = ?');
    $check->execute([$slug]);
    if ($check->fetch()) {
        $slug .= '-' . substr(bin2hex(random_bytes(2)), 0, 4);
    }

    $stmt = $pdo->prepare('INSERT INTO articles (slug, title, category, published_date, location, image, excerpt, content, project_slug, is_published) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
    $stmt->execute([$slug, $title, $category, $date, $location ?: null, $image ?: null, $excerpt, $content ?: $excerpt, $projectSlug ?: null, $isPublished]);
    eicf_json(201, ['ok' => true, 'id' => (int)$pdo->lastInsertId(), 'slug' => $slug]);
}

// --- 3. PROJECTS ---
if ($resource === 'projects') {
    $id = (int)($input['id'] ?? 0);
    if ($action === 'delete') {
        if ($id <= 0) eicf_json(400, ['ok' => false, 'error' => 'ID invalide.']);
        $pdo->prepare('DELETE FROM projects WHERE id = ?')->execute([$id]);
        eicf_json(200, ['ok' => true]);
    }

    $name = str_cut($input['name'] ?? '', 160);
    $fullName = str_cut($input['full_name'] ?? $name, 250);
    $status = trim((string)($input['status'] ?? 'en-cours'));
    if (!in_array($status, ['en-cours', 'acheve', 'conception'], true)) {
        $status = 'en-cours';
    }
    $domainSlug = str_cut($input['domain_slug'] ?? 'developpement-social-communautaire', 160);
    $zone = str_cut($input['zone'] ?? '', 220);
    $periode = str_cut($input['periode'] ?? '', 100);
    $budget = str_cut($input['budget'] ?? '', 120);
    $beneficiaires = max(0, (int)($input['beneficiaires'] ?? 0));
    $benefLabel = str_cut($input['beneficiaires_label'] ?? 'bénéficiaires directs', 160);
    $summary = str_cut($input['summary'] ?? '', 3000);
    $besoinFin = str_cut($input['besoin_financement'] ?? '', 160);
    $image = str_cut($input['image'] ?? '/images/hero.jpg', 500);
    $isPublished = !empty($input['is_published']) ? 1 : 0;
    $slug = slugify((string)($input['slug'] ?? '') !== '' ? (string)$input['slug'] : $name);

    $resultats = is_array($input['resultats'] ?? null)
        ? array_values(array_filter(array_map(static fn($x) => str_cut((string)$x, 300), $input['resultats'])))
        : [];
    $partners = is_array($input['partners'] ?? null)
        ? array_values(array_filter(array_map(static fn($x) => str_cut((string)$x, 80), $input['partners'])))
        : [];

    if ($name === '' || $zone === '' || $summary === '') {
        eicf_json(400, ['ok' => false, 'error' => 'Nom, zone d’intervention et résumé sont obligatoires.']);
    }

    $resJson = json_encode($resultats, JSON_UNESCAPED_UNICODE);
    $partJson = json_encode($partners, JSON_UNESCAPED_UNICODE);

    if ($id > 0) {
        $stmt = $pdo->prepare('UPDATE projects SET slug=?, name=?, full_name=?, status=?, domain_slug=?, zone=?, periode=?, budget=?, beneficiaires=?, beneficiaires_label=?, summary=?, resultats_json=?, partners_json=?, besoin_financement=?, image=?, is_published=? WHERE id=?');
        $stmt->execute([$slug, $name, $fullName, $status, $domainSlug, $zone, $periode ?: null, $budget ?: null, $beneficiaires, $benefLabel, $summary, $resJson, $partJson, $besoinFin ?: null, $image ?: null, $isPublished, $id]);
        eicf_json(200, ['ok' => true, 'id' => $id, 'slug' => $slug]);
    }

    $check = $pdo->prepare('SELECT id FROM projects WHERE slug = ?');
    $check->execute([$slug]);
    if ($check->fetch()) {
        $slug .= '-' . substr(bin2hex(random_bytes(2)), 0, 4);
    }

    $stmt = $pdo->prepare('INSERT INTO projects (slug, name, full_name, status, domain_slug, zone, periode, budget, beneficiaires, beneficiaires_label, summary, resultats_json, partners_json, besoin_financement, image, is_published) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
    $stmt->execute([$slug, $name, $fullName, $status, $domainSlug, $zone, $periode ?: null, $budget ?: null, $beneficiaires, $benefLabel, $summary, $resJson, $partJson, $besoinFin ?: null, $image ?: null, $isPublished]);
    eicf_json(201, ['ok' => true, 'id' => (int)$pdo->lastInsertId(), 'slug' => $slug]);
}

// --- 4. DOCUMENTS ---
if ($resource === 'documents') {
    $id = (int)($input['id'] ?? 0);
    if ($action === 'delete') {
        if ($id <= 0) eicf_json(400, ['ok' => false, 'error' => 'ID invalide.']);
        $pdo->prepare('DELETE FROM documents WHERE id = ?')->execute([$id]);
        eicf_json(200, ['ok' => true]);
    }

    $title = str_cut($input['title'] ?? '', 250);
    $code = strtoupper(str_cut($input['code'] ?? ('EICF-DOC-' . date('Y') . '-' . random_int(10, 99)), 80));
    $type = str_cut($input['type'] ?? 'Rapports annuels', 120);
    $category = str_cut($input['category'] ?? 'rapports', 80);
    $conf = trim((string)($input['confidentiality'] ?? 'public'));
    if (!in_array($conf, ['public', 'sur-demande'], true)) {
        $conf = 'public';
    }
    $year = max(2008, min(2100, (int)($input['year'] ?? date('Y'))));
    $sizeLabel = str_cut($input['size_label'] ?? 'PDF', 60);
    $pagesLabel = str_cut($input['pages_label'] ?? '', 60);
    $summary = str_cut($input['summary'] ?? '', 2000);
    $fileUrl = str_cut($input['file_url'] ?? '', 500);
    $projectSlug = str_cut($input['project_slug'] ?? '', 140);
    $isPublished = !empty($input['is_published']) ? 1 : 0;
    $slug = slugify((string)($input['slug'] ?? '') !== '' ? (string)$input['slug'] : $title);

    if ($title === '' || $summary === '') {
        eicf_json(400, ['ok' => false, 'error' => 'Le titre et le résumé du document sont obligatoires.']);
    }

    if ($id > 0) {
        $stmt = $pdo->prepare('UPDATE documents SET code=?, slug=?, title=?, type=?, category=?, confidentiality=?, year=?, size_label=?, pages_label=?, summary=?, file_url=?, project_slug=?, is_published=? WHERE id=?');
        $stmt->execute([$code, $slug, $title, $type, $category, $conf, $year, $sizeLabel ?: null, $pagesLabel ?: null, $summary, $fileUrl ?: null, $projectSlug ?: null, $isPublished, $id]);
        eicf_json(200, ['ok' => true, 'id' => $id, 'slug' => $slug]);
    }

    $check = $pdo->prepare('SELECT id FROM documents WHERE slug = ? OR code = ?');
    $check->execute([$slug, $code]);
    if ($check->fetch()) {
        $suffix = substr(bin2hex(random_bytes(2)), 0, 4);
        $slug .= '-' . $suffix;
        $code .= '-' . strtoupper($suffix);
    }

    $stmt = $pdo->prepare('INSERT INTO documents (code, slug, title, type, category, confidentiality, year, size_label, pages_label, summary, file_url, project_slug, is_published) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
    $stmt->execute([$code, $slug, $title, $type, $category, $conf, $year, $sizeLabel ?: null, $pagesLabel ?: null, $summary, $fileUrl ?: null, $projectSlug ?: null, $isPublished]);
    eicf_json(201, ['ok' => true, 'id' => (int)$pdo->lastInsertId(), 'slug' => $slug, 'code' => $code]);
}

// --- 5. TESTIMONIALS ---
if ($resource === 'testimonials') {
    $id = (int)($input['id'] ?? 0);
    if ($action === 'delete') {
        if ($id <= 0) eicf_json(400, ['ok' => false, 'error' => 'ID invalide.']);
        $pdo->prepare('DELETE FROM testimonials WHERE id = ?')->execute([$id]);
        eicf_json(200, ['ok' => true]);
    }

    $name = str_cut($input['name'] ?? '', 155);
    $role = str_cut($input['role'] ?? '', 215);
    $locality = str_cut($input['locality'] ?? '', 195);
    $domain = str_cut($input['domain'] ?? 'Développement Communautaire', 155);
    $yearLabel = str_cut($input['year_label'] ?? date('Y'), 40);
    $projectSlug = str_cut($input['project_slug'] ?? '', 140);
    $image = str_cut($input['image'] ?? '/images/communaute-groupe-notables.jpg', 500);
    $quote = str_cut($input['quote'] ?? '', 1500);
    $story = str_cut($input['story'] ?? '', 8000);
    $indicator = str_cut($input['impact_indicator'] ?? '', 215);
    $before = str_cut($input['impact_before'] ?? '', 215);
    $after = str_cut($input['impact_after'] ?? '', 215);
    $consentProtected = !empty($input['consent_protected']) ? 1 : 0;
    $isPublished = !empty($input['is_published']) ? 1 : 0;
    $slug = slugify((string)($input['slug'] ?? '') !== '' ? (string)$input['slug'] : ($name . '-' . $domain));

    if ($name === '' || $role === '' || $locality === '' || $quote === '' || $story === '') {
        eicf_json(400, ['ok' => false, 'error' => 'Nom, rôle, localité, citation et récit sont obligatoires.']);
    }

    if ($id > 0) {
        $stmt = $pdo->prepare('UPDATE testimonials SET slug=?, name=?, role=?, locality=?, domain=?, year_label=?, project_slug=?, image=?, quote=?, story=?, impact_indicator=?, impact_before=?, impact_after=?, consent_protected=?, is_published=? WHERE id=?');
        $stmt->execute([$slug, $name, $role, $locality, $domain, $yearLabel, $projectSlug ?: null, $image ?: null, $quote, $story, $indicator ?: null, $before ?: null, $after ?: null, $consentProtected, $isPublished, $id]);
        eicf_json(200, ['ok' => true, 'id' => $id, 'slug' => $slug]);
    }

    $check = $pdo->prepare('SELECT id FROM testimonials WHERE slug = ?');
    $check->execute([$slug]);
    if ($check->fetch()) {
        $slug .= '-' . substr(bin2hex(random_bytes(2)), 0, 4);
    }

    $stmt = $pdo->prepare('INSERT INTO testimonials (slug, name, role, locality, domain, year_label, project_slug, image, quote, story, impact_indicator, impact_before, impact_after, consent_protected, is_published) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
    $stmt->execute([$slug, $name, $role, $locality, $domain, $yearLabel, $projectSlug ?: null, $image ?: null, $quote, $story, $indicator ?: null, $before ?: null, $after ?: null, $consentProtected, $isPublished]);
    eicf_json(201, ['ok' => true, 'id' => (int)$pdo->lastInsertId(), 'slug' => $slug]);
}

// --- 6. PARTNERS ---
if ($resource === 'partners') {
    $id = (int)($input['id'] ?? 0);
    if ($action === 'delete') {
        if ($id <= 0) eicf_json(400, ['ok' => false, 'error' => 'ID invalide.']);
        $pdo->prepare('DELETE FROM partners WHERE id = ?')->execute([$id]);
        eicf_json(200, ['ok' => true]);
    }

    $name = str_cut($input['name'] ?? '', 195);
    $level = (int)($input['level'] ?? 1);
    if (!in_array($level, [1, 2, 3], true)) {
        $level = 1;
    }
    $logo = str_cut($input['logo'] ?? '', 500);
    $textLabel = str_cut($input['text_label'] ?? '', 195);
    $url = trim((string)($input['url'] ?? ''));
    if ($url !== '' && !preg_match('#^https?://#i', $url)) {
        eicf_json(400, ['ok' => false, 'error' => 'L’URL du partenaire doit commencer par https:// ou http://']);
    }
    $url = str_cut($url, 500);
    $showOnHome = !empty($input['show_on_home']) ? 1 : 0;
    $sortOrder = (int)($input['sort_order'] ?? 10);
    $isPublished = !empty($input['is_published']) ? 1 : 0;
    $slug = slugify((string)($input['slug'] ?? '') !== '' ? (string)$input['slug'] : $name);

    if ($name === '') {
        eicf_json(400, ['ok' => false, 'error' => 'Le nom du partenaire est obligatoire.']);
    }

    if ($id > 0) {
        $stmt = $pdo->prepare('UPDATE partners SET slug=?, name=?, level=?, logo=?, text_label=?, url=?, show_on_home=?, sort_order=?, is_published=? WHERE id=?');
        $stmt->execute([$slug, $name, $level, $logo ?: null, $textLabel ?: null, $url ?: null, $showOnHome, $sortOrder, $isPublished, $id]);
        eicf_json(200, ['ok' => true, 'id' => $id, 'slug' => $slug]);
    }

    $check = $pdo->prepare('SELECT id FROM partners WHERE slug = ?');
    $check->execute([$slug]);
    if ($check->fetch()) {
        $slug .= '-' . substr(bin2hex(random_bytes(2)), 0, 4);
    }

    $stmt = $pdo->prepare('INSERT INTO partners (slug, name, level, logo, text_label, url, show_on_home, sort_order, is_published) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
    $stmt->execute([$slug, $name, $level, $logo ?: null, $textLabel ?: null, $url ?: null, $showOnHome, $sortOrder, $isPublished]);
    eicf_json(201, ['ok' => true, 'id' => (int)$pdo->lastInsertId(), 'slug' => $slug]);
}

// --- 7. SITE SETTINGS (ex. carte événementielle Meilleurs Vœux) ---
if ($resource === 'settings') {
    $key = trim((string)($input['key'] ?? ''));
    $value = $input['value'] ?? null;
    if (!in_array($key, ['event_greeting', 'site_contact'], true) || !is_array($value)) {
        eicf_json(400, ['ok' => false, 'error' => 'Paramètre invalide.']);
    }

    $encoded = json_encode($value, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    $stmt = $pdo->prepare('INSERT INTO site_settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)');
    $stmt->execute([$key, $encoded]);
    eicf_json(200, ['ok' => true, 'key' => $key, 'value' => $value]);
}

eicf_json(400, ['ok' => false, 'error' => 'Action ou ressource non supportée.']);
} catch (PDOException $e) {
    if (($e->errorInfo[1] ?? null) === 1062) {
        eicf_json(409, ['ok' => false, 'error' => 'Un élément avec ce slug ou ce code existe déjà.']);
    }
    eicf_json(500, ['ok' => false, 'error' => 'Erreur lors de l’enregistrement en base de données.']);
}
