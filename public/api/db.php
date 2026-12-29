<?php
declare(strict_types=1);

/**
 * ONG EICF — Connexion PDO MySQL partagée (Docker local & TPEcloud cPanel)
 * - En production TPEcloud : lit /home/ongeicfo/eicf_db.env (hors public_html)
 * - En local Docker        : lit les variables d'environnement EICF_DB_*
 */

function eicf_load_env_file(string $path): array {
    $vars = [];
    if (!is_file($path) || !is_readable($path)) {
        return $vars;
    }
    $lines = file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    if (!is_array($lines)) {
        return $vars;
    }
    foreach ($lines as $line) {
        $line = trim($line);
        if ($line === '' || str_starts_with($line, '#')) {
            continue;
        }
        $pos = strpos($line, '=');
        if ($pos === false) {
            continue;
        }
        $k = trim(substr($line, 0, $pos));
        $v = trim(substr($line, $pos + 1), " \t\"'");
        if ($k !== '') {
            $vars[$k] = $v;
        }
    }
    return $vars;
}

function eicf_db_config(): array {
    $fileEnv = eicf_load_env_file('/home/ongeicfo/eicf_db.env');

    $get = static function (string $key, string $default = '') use ($fileEnv): string {
        if (isset($fileEnv[$key]) && $fileEnv[$key] !== '') {
            return $fileEnv[$key];
        }
        $envVal = getenv($key);
        if ($envVal !== false && $envVal !== '') {
            return $envVal;
        }
        return $default;
    };

    return [
        'host' => $get('EICF_DB_HOST', 'localhost'),
        'port' => $get('EICF_DB_PORT', '3306'),
        'name' => $get('EICF_DB_NAME', ''),
        'user' => $get('EICF_DB_USER', ''),
        'pass' => $get('EICF_DB_PASS', ''),
    ];
}

function eicf_db(): PDO {
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $cfg = eicf_db_config();
    if ($cfg['name'] === '' || $cfg['user'] === '') {
        throw new RuntimeException('Configuration base de données manquante.');
    }

    $dsn = sprintf(
        'mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4',
        $cfg['host'],
        $cfg['port'],
        $cfg['name']
    );

    $pdo = new PDO($dsn, $cfg['user'], $cfg['pass'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);

    return $pdo;
}

function eicf_json(int $status, array $payload): void {
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function eicf_start_session(): void {
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }
    $isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https')
        || ((int)($_SERVER['SERVER_PORT'] ?? 80) === 443);

    session_name('EICF_ADMIN_SID');
    session_set_cookie_params([
        'lifetime' => 60 * 60 * 8, // 8 heures
        'path' => '/',
        'httponly' => true,
        'secure' => $isHttps,
        'samesite' => 'Lax',
    ]);
    session_start();
}

function eicf_csrf_token(): string {
    eicf_start_session();
    if (empty($_SESSION['csrf_token']) || !is_string($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf_token'];
}

function eicf_require_admin(): array {
    eicf_start_session();
    $admin = $_SESSION['eicf_admin'] ?? null;
    if (!is_array($admin) || empty($admin['id'])) {
        eicf_json(401, ['ok' => false, 'error' => 'Authentification requise.']);
    }
    return $admin;
}

function eicf_verify_csrf(): void {
    eicf_start_session();
    $expected = $_SESSION['csrf_token'] ?? '';
    $provided = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? ($_POST['csrf_token'] ?? '');
    if (!is_string($expected) || $expected === '' || !is_string($provided) || !hash_equals($expected, $provided)) {
        eicf_json(403, ['ok' => false, 'error' => 'Jeton de sécurité CSRF invalide. Rechargez la page.']);
    }
}
