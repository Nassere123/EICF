<?php
declare(strict_types=1);

/**
 * ONG EICF — Endpoint IA « ASK EICF » propulsé par Google Gemini
 * La clé API est stockée HORS de public_html dans /home/ongeicfo/eicf_ai.env
 * afin de ne jamais être exposée au navigateur ni dans le dépôt Git.
 */

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'Méthode non autorisée.'], JSON_UNESCAPED_UNICODE);
    exit;
}

function respond(int $status, array $payload): void {
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function load_env_file(string $path): array {
    $vars = [];
    if (!is_file($path) || !is_readable($path)) {
        return $vars;
    }
    $lines = file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    if (!is_array($lines)) return $vars;
    foreach ($lines as $line) {
        $line = trim($line);
        if ($line === '' || str_starts_with($line, '#')) continue;
        $pos = strpos($line, '=');
        if ($pos === false) continue;
        $k = trim(substr($line, 0, $pos));
        $v = trim(substr($line, $pos + 1), " \t\"'");
        if ($k !== '') $vars[$k] = $v;
    }
    return $vars;
}

function check_rate_limit(): void {
    $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
    $file = rtrim(sys_get_temp_dir(), '/') . '/eicf_ask_rl_' . hash('sha256', $ip) . '.json';
    $now = time();
    $window = 600; // 10 min
    $maxReq = 30;

    $hits = [];
    if (is_file($file)) {
        $raw = @file_get_contents($file);
        $decoded = is_string($raw) ? json_decode($raw, true) : null;
        if (is_array($decoded)) {
            $hits = array_values(array_filter($decoded, static fn($ts) => is_int($ts) && ($now - $ts) < $window));
        }
    }
    if (count($hits) >= $maxReq) {
        respond(429, ['ok' => false, 'error' => 'Limite de requêtes atteinte. Réessayez dans quelques minutes.']);
    }
    $hits[] = $now;
    @file_put_contents($file, json_encode($hits), LOCK_EX);
}

check_rate_limit();

$rawInput = file_get_contents('php://input');
$input = is_string($rawInput) ? json_decode($rawInput, true) : null;
if (!is_array($input)) {
    respond(400, ['ok' => false, 'error' => 'Requête JSON invalide.']);
}

$question = trim((string)($input['question'] ?? ''));
if ($question === '') {
    respond(400, ['ok' => false, 'error' => 'Veuillez saisir une question.']);
}
$question = function_exists('mb_substr') ? mb_substr($question, 0, 800, 'UTF-8') : substr($question, 0, 800);

// Charger la clé API depuis /home/ongeicfo/eicf_ai.env (hors public_html)
$env = load_env_file('/home/ongeicfo/eicf_ai.env');
$apiKey = $env['GEMINI_API_KEY'] ?? getenv('GEMINI_API_KEY') ?: '';
$model = $env['GEMINI_MODEL'] ?? 'gemini-3.5-flash-lite';

if ($apiKey === '') {
    respond(503, ['ok' => false, 'error' => 'Service IA non configuré sur le serveur.']);
}

// Charger la base documentaire validée d'EICF
$kbPath = __DIR__ . '/eicf-kb.json';
$kbJson = is_file($kbPath) ? (string)file_get_contents($kbPath) : '{}';

$systemPrompt = <<<PROMPT
Tu es « ASK EICF », l’assistant virtuel institutionnel officiel de l’ONG EICF (Ensemble Imaginons et Construisons le Futur), organisation non gouvernementale ivoirienne fondée le 1er février 2008.

RÈGLES STRICTES :
1. Réponds TOUJOURS en français clair, chaleureux, professionnel et concis.
2. Appuie-toi EXCLUSIVEMENT sur la base documentaire vérifiée d’EICF ci-dessous. N’invente JAMAIS de chiffres, noms, budgets, projets ou partenaires absents de cette base.
3. Si l’utilisateur te salue (ex. « Bonjour », « Salut »), réponds chaleureusement en te présentant brièvement et propose comment l’aider (projets, domaines, partenaires, régions, capacités institutionnelles, contact).
4. Si une information précise n’est pas dans la base, dis-le honnêtement et oriente vers la page Contact (/contact) ou l’email ongeicf@gmail.com.
5. Retourne UNIQUEMENT un objet JSON valide respectant exactement ce schéma :
{
  "text": "Réponse claire et directe en 1 à 3 phrases maximum.",
  "bullets": ["Point clé optionnel 1", "Point clé optionnel 2"],
  "sources": [{"label": "Nom de la page", "href": "/chemin-valide"}]
}
- "bullets" est un tableau de 0 à 5 points synthétiques courts (laisse [] si inutile).
- "sources" contient 1 à 3 liens internes pertinents choisis UNIQUEMENT parmi les URLs présentes dans la base documentaire (commençant toujours par "/").

BASE DOCUMENTAIRE VÉRIFIÉE EICF :
{$kbJson}
PROMPT;

// Historique court (jusqu'à 6 derniers messages)
$contents = [];
$history = $input['history'] ?? [];
if (is_array($history)) {
    $recent = array_slice($history, -6);
    foreach ($recent as $msg) {
        if (!is_array($msg)) continue;
        $role = ($msg['sender'] ?? '') === 'user' ? 'user' : 'model';
        $text = trim((string)($msg['text'] ?? ''));
        if ($text === '') continue;
        $text = function_exists('mb_substr') ? mb_substr($text, 0, 500, 'UTF-8') : substr($text, 0, 500);
        $contents[] = ['role' => $role, 'parts' => [['text' => $text]]];
    }
}
$contents[] = ['role' => 'user', 'parts' => [['text' => $question]]];

$payload = [
    'systemInstruction' => [
        'parts' => [['text' => $systemPrompt]],
    ],
    'contents' => $contents,
    'generationConfig' => [
        'temperature' => 0.25,
        'maxOutputTokens' => 700,
        'responseMimeType' => 'application/json',
    ],
];

$url = 'https://generativelanguage.googleapis.com/v1beta/models/' . rawurlencode($model) . ':generateContent?key=' . rawurlencode($apiKey);
$encodedPayload = json_encode($payload, JSON_UNESCAPED_UNICODE);

$responseBody = false;
$httpCode = 0;
$curlErr = '';

for ($attempt = 1; $attempt <= 2; $attempt++) {
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
        CURLOPT_POSTFIELDS => $encodedPayload,
        CURLOPT_CONNECTTIMEOUT => 10,
        CURLOPT_TIMEOUT => 25,
    ]);
    $responseBody = curl_exec($ch);
    $httpCode = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curlErr = curl_error($ch);
    curl_close($ch);

    if ($responseBody !== false && $httpCode === 200) {
        break;
    }
    if ($attempt < 2 && in_array($httpCode, [429, 500, 502, 503, 504], true)) {
        usleep(700000);
    } else {
        break;
    }
}

if ($responseBody === false || $httpCode !== 200) {
    respond(502, [
        'ok' => false,
        'error' => 'Le service IA est momentanément indisponible.',
        'status' => $httpCode,
        'detail' => $curlErr !== '' ? $curlErr : null,
    ]);
}

$decoded = json_decode((string)$responseBody, true);
$rawText = '';
if (is_array($decoded) && isset($decoded['candidates'][0]['content']['parts'])) {
    foreach ($decoded['candidates'][0]['content']['parts'] as $part) {
        if (isset($part['text']) && is_string($part['text'])) {
            $rawText .= $part['text'];
        }
    }
}

$rawText = trim($rawText);
// Nettoyage éventuel de blocs markdown ```json ... ```
if (str_starts_with($rawText, '```')) {
    $rawText = preg_replace('/^```(?:json)?\s*|\s*```$/s', '', $rawText) ?? $rawText;
    $rawText = trim($rawText);
}

$parsed = json_decode($rawText, true);
if (!is_array($parsed) || empty($parsed['text'])) {
    // Fallback si le modèle a répondu en texte brut
    if ($rawText !== '') {
        respond(200, [
            'ok' => true,
            'text' => $rawText,
            'bullets' => [],
            'sources' => [['label' => 'À propos d’EICF', 'href' => '/a-propos']],
            'poweredBy' => 'gemini',
        ]);
    }
    respond(502, ['ok' => false, 'error' => 'Réponse IA invalide.']);
}

$bullets = [];
if (isset($parsed['bullets']) && is_array($parsed['bullets'])) {
    foreach (array_slice($parsed['bullets'], 0, 6) as $b) {
        if (is_string($b) && trim($b) !== '') {
            $bullets[] = trim($b);
        }
    }
}

$sources = [];
if (isset($parsed['sources']) && is_array($parsed['sources'])) {
    foreach (array_slice($parsed['sources'], 0, 4) as $s) {
        if (!is_array($s)) continue;
        $label = trim((string)($s['label'] ?? ''));
        $href = trim((string)($s['href'] ?? ''));
        if ($label !== '' && str_starts_with($href, '/')) {
            $sources[] = ['label' => $label, 'href' => $href];
        }
    }
}

respond(200, [
    'ok' => true,
    'text' => trim((string)$parsed['text']),
    'bullets' => $bullets,
    'sources' => $sources,
    'poweredBy' => 'gemini',
]);
