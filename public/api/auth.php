<?php
declare(strict_types=1);

/**
 * ONG EICF — Authentification du Back-Office (/api/auth.php)
 * Actions :
 *   GET  ?action=me      -> état de session + jeton CSRF + booléen needsSetup (si 0 admin en base)
 *   POST {action:setup}  -> création du tout premier compte admin (uniquement si table admin_users vide)
 *   POST {action:login}  -> connexion (rate-limit anti-bruteforce, bcrypt password_verify)
 *   POST {action:logout} -> déconnexion propre
 */

require_once __DIR__ . '/db.php';

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

function auth_rate_limit(string $bucket, int $maxAttempts = 10, int $windowSec = 600): void {
    $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
    $file = rtrim(sys_get_temp_dir(), '/') . '/eicf_auth_' . $bucket . '_' . hash('sha256', $ip) . '.json';
    $now = time();
    $hits = [];
    if (is_file($file)) {
        $raw = @file_get_contents($file);
        $decoded = is_string($raw) ? json_decode($raw, true) : null;
        if (is_array($decoded)) {
            $hits = array_values(array_filter($decoded, static fn($ts) => is_int($ts) && ($now - $ts) < $windowSec));
        }
    }
    if (count($hits) >= $maxAttempts) {
        eicf_json(429, ['ok' => false, 'error' => 'Trop de tentatives. Patientez 10 minutes avant de réessayer.']);
    }
    $hits[] = $now;
    @file_put_contents($file, json_encode($hits), LOCK_EX);
}

try {
    $pdo = eicf_db();
} catch (Throwable $e) {
    eicf_json(503, ['ok' => false, 'error' => 'Base de données indisponible.', 'detail' => getenv('EICF_ENV') === 'local' ? $e->getMessage() : null]);
}

eicf_start_session();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $count = (int)$pdo->query('SELECT COUNT(*) FROM admin_users')->fetchColumn();
    $admin = $_SESSION['eicf_admin'] ?? null;
    $authenticated = is_array($admin) && !empty($admin['id']);

    eicf_json(200, [
        'ok' => true,
        'authenticated' => $authenticated,
        'needsSetup' => $count === 0,
        'csrfToken' => eicf_csrf_token(),
        'user' => $authenticated ? [
            'id' => (int)$admin['id'],
            'email' => (string)$admin['email'],
            'name' => (string)$admin['name'],
            'role' => (string)$admin['role'],
        ] : null,
    ]);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    eicf_json(405, ['ok' => false, 'error' => 'Méthode non autorisée.']);
}

$raw = file_get_contents('php://input');
$input = is_string($raw) ? json_decode($raw, true) : null;
if (!is_array($input)) {
    $input = $_POST;
}

$action = trim((string)($input['action'] ?? ''));

// 1. Création initiale du premier compte administrateur (uniquement si 0 compte existant)
if ($action === 'setup') {
    auth_rate_limit('setup', 5, 600);
    $count = (int)$pdo->query('SELECT COUNT(*) FROM admin_users')->fetchColumn();
    if ($count > 0) {
        eicf_json(403, ['ok' => false, 'error' => 'Un compte administrateur existe déjà.']);
    }

    $email = strtolower(trim((string)($input['email'] ?? '')));
    $name = trim((string)($input['name'] ?? 'Administrateur EICF'));
    $password = (string)($input['password'] ?? '');

    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        eicf_json(400, ['ok' => false, 'error' => 'Adresse email invalide.']);
    }
    if (strlen($password) < 8) {
        eicf_json(400, ['ok' => false, 'error' => 'Le mot de passe doit contenir au moins 8 caractères.']);
    }

    $hash = password_hash($password, PASSWORD_BCRYPT, ['cost' => 12]);
    $stmt = $pdo->prepare('INSERT INTO admin_users (email, name, role, password_hash) VALUES (?, ?, ?, ?)');
    $stmt->execute([$email, mb_substr($name, 0, 120, 'UTF-8'), 'admin', $hash]);
    $userId = (int)$pdo->lastInsertId();

    session_regenerate_id(true);
    $_SESSION['eicf_admin'] = [
        'id' => $userId,
        'email' => $email,
        'name' => $name,
        'role' => 'admin',
    ];

    eicf_json(201, [
        'ok' => true,
        'user' => $_SESSION['eicf_admin'],
        'csrfToken' => eicf_csrf_token(),
    ]);
}

// 2. Connexion
if ($action === 'login') {
    auth_rate_limit('login', 10, 600);

    $email = strtolower(trim((string)($input['email'] ?? '')));
    $password = (string)($input['password'] ?? '');

    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || $password === '') {
        eicf_json(400, ['ok' => false, 'error' => 'Email et mot de passe requis.']);
    }

    $stmt = $pdo->prepare('SELECT id, email, name, role, password_hash, is_active FROM admin_users WHERE email = ? LIMIT 1');
    $stmt->execute([$email]);
    $user = $stmt->fetch();

    if (!$user || !(int)$user['is_active'] || !password_verify($password, (string)$user['password_hash'])) {
        eicf_json(401, ['ok' => false, 'error' => 'Identifiants invalides.']);
    }

    $pdo->prepare('UPDATE admin_users SET last_login_at = NOW() WHERE id = ?')->execute([(int)$user['id']]);

    session_regenerate_id(true);
    $_SESSION['eicf_admin'] = [
        'id' => (int)$user['id'],
        'email' => (string)$user['email'],
        'name' => (string)$user['name'],
        'role' => (string)$user['role'],
    ];

    eicf_json(200, [
        'ok' => true,
        'user' => $_SESSION['eicf_admin'],
        'csrfToken' => eicf_csrf_token(),
    ]);
}

// 3. Déconnexion
if ($action === 'logout') {
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $params = session_get_cookie_params();
        setcookie(session_name(), '', time() - 42000, $params['path'], $params['domain'], (bool)$params['secure'], (bool)$params['httponly']);
    }
    session_destroy();
    eicf_json(200, ['ok' => true]);
}

eicf_json(400, ['ok' => false, 'error' => 'Action non reconnue.']);
