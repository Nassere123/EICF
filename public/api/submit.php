<?php
declare(strict_types=1);

/**
 * ONG EICF — Endpoint sécurisé de traitement des formulaires
 * Gère : contact / partenariat / information / candidature (avec CV),
 *        demandes documentaires (médiathèque) et inscriptions newsletter.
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
    echo json_encode(['ok' => false, 'error' => 'Méthode non autorisée.']);
    exit;
}

const RECIPIENT_EMAIL = 'ongeicf@gmail.com';
const FROM_EMAIL = 'no-reply@ongeicf.org';
const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 Mo

function respond(int $status, array $payload): void {
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function clean_line(?string $value, int $maxLen = 250): string {
    $v = trim((string)($value ?? ''));
    $v = preg_replace('/[\r\n]+/', ' ', $v) ?? '';
    return function_exists('mb_substr') ? mb_substr($v, 0, $maxLen, 'UTF-8') : substr($v, 0, $maxLen);
}

function clean_text(?string $value, int $maxLen = 5000): string {
    $v = trim((string)($value ?? ''));
    return function_exists('mb_substr') ? mb_substr($v, 0, $maxLen, 'UTF-8') : substr($v, 0, $maxLen);
}

function check_rate_limit(): void {
    $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
    $key = 'eicf_rl_' . hash('sha256', $ip);
    $file = rtrim(sys_get_temp_dir(), '/') . '/' . $key . '.json';
    $now = time();
    $window = 600; // 10 minutes
    $maxReq = 12;

    $hits = [];
    if (is_file($file)) {
        $raw = @file_get_contents($file);
        $decoded = is_string($raw) ? json_decode($raw, true) : null;
        if (is_array($decoded)) {
            $hits = array_values(array_filter($decoded, static fn($ts) => is_int($ts) && ($now - $ts) < $window));
        }
    }

    if (count($hits) >= $maxReq) {
        respond(429, ['ok' => false, 'error' => 'Trop de requêtes. Veuillez réessayer dans quelques minutes.']);
    }

    $hits[] = $now;
    @file_put_contents($file, json_encode($hits), LOCK_EX);
}

function log_submission(array $record): void {
    $homeLog = '/home/ongeicfo/eicf_submissions.jsonl';
    $target = is_writable(dirname($homeLog)) ? $homeLog : (rtrim(sys_get_temp_dir(), '/') . '/eicf_submissions.jsonl');
    $line = json_encode($record, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) . PHP_EOL;
    @file_put_contents($target, $line, FILE_APPEND | LOCK_EX);
    @chmod($target, 0600);

    // Enregistrement dans la base MySQL du back-office (best-effort : ne bloque jamais l'envoi email)
    try {
        require_once __DIR__ . '/db.php';
        $pdo = eicf_db();
        $actionType = (string)($record['action'] ?? 'contact');
        if ($actionType === 'contact' && !empty($record['tab']) && in_array($record['tab'], ['partenariat', 'information', 'candidature'], true)) {
            $actionType = (string)$record['tab'];
        }
        $meta = $record;
        unset($meta['action'], $meta['reference'], $meta['nom'], $meta['name'], $meta['email'], $meta['telephone'], $meta['organisation'], $meta['organization'], $meta['sujet'], $meta['message'], $meta['purpose'], $meta['attachmentName'], $meta['ip'], $meta['createdAt']);

        $stmt = $pdo->prepare('INSERT IGNORE INTO submissions (reference, action_type, status, nom, email, telephone, organisation, sujet, message, meta_json, attachment_name, ip_address) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
        $stmt->execute([
            (string)($record['reference'] ?? ''),
            $actionType,
            'nouveau',
            (string)($record['nom'] ?? $record['name'] ?? '') ?: null,
            (string)($record['email'] ?? ''),
            (string)($record['telephone'] ?? '') ?: null,
            (string)($record['organisation'] ?? $record['organization'] ?? '') ?: null,
            (string)($record['sujet'] ?? ($record['docTitle'] ?? '')) ?: null,
            (string)($record['message'] ?? $record['purpose'] ?? '') ?: null,
            json_encode($meta, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
            (string)($record['attachmentName'] ?? '') ?: null,
            (string)($record['ip'] ?? '') ?: null,
        ]);
    } catch (Throwable $e) {
        // Silencieux si MySQL non encore provisionné
    }
}

function send_eicf_mail(string $subject, string $bodyText, string $replyTo, ?array $attachment = null): bool {
    $encodedSubject = '=?UTF-8?B?' . base64_encode($subject) . '?=';
    $safeReplyTo = clean_line($replyTo, 180);

    $headers = [
        'MIME-Version: 1.0',
        'From: ONG EICF Site Web <' . FROM_EMAIL . '>',
        'Reply-To: ' . $safeReplyTo,
        'X-Mailer: ONG-EICF-Portal/1.0',
    ];

    if ($attachment === null) {
        $headers[] = 'Content-Type: text/plain; charset=UTF-8';
        $headers[] = 'Content-Transfer-Encoding: 8bit';
        return @mail(RECIPIENT_EMAIL, $encodedSubject, $bodyText, implode("\r\n", $headers));
    }

    $boundary = '==EICF_MIME_' . bin2hex(random_bytes(12));
    $headers[] = 'Content-Type: multipart/mixed; boundary="' . $boundary . '"';

    $mimeBody = "--{$boundary}\r\n";
    $mimeBody .= "Content-Type: text/plain; charset=UTF-8\r\n";
    $mimeBody .= "Content-Transfer-Encoding: 8bit\r\n\r\n";
    $mimeBody .= $bodyText . "\r\n\r\n";

    $fileContent = @file_get_contents($attachment['tmp_name']);
    if ($fileContent !== false) {
        $safeFilename = preg_replace('/[^a-zA-Z0-9._-]/', '_', $attachment['name']) ?: 'piece-jointe';
        $mimeBody .= "--{$boundary}\r\n";
        $mimeBody .= "Content-Type: application/octet-stream; name=\"{$safeFilename}\"\r\n";
        $mimeBody .= "Content-Transfer-Encoding: base64\r\n";
        $mimeBody .= "Content-Disposition: attachment; filename=\"{$safeFilename}\"\r\n\r\n";
        $mimeBody .= chunk_split(base64_encode($fileContent)) . "\r\n";
    }

    $mimeBody .= "--{$boundary}--\r\n";
    return @mail(RECIPIENT_EMAIL, $encodedSubject, $mimeBody, implode("\r\n", $headers));
}

check_rate_limit();

// Lecture JSON ou multipart/form-data
$contentType = $_SERVER['CONTENT_TYPE'] ?? '';
$data = [];
if (stripos($contentType, 'application/json') !== false) {
    $raw = file_get_contents('php://input');
    $parsed = is_string($raw) ? json_decode($raw, true) : null;
    if (is_array($parsed)) {
        $data = $parsed;
    }
} else {
    $data = $_POST;
}

// Anti-spam honeypot
$honeypot = clean_line((string)($data['honeypot'] ?? $data['_gotcha_trap'] ?? $data['_gotcha_nl'] ?? ''), 100);
if ($honeypot !== '') {
    respond(200, [
        'ok' => true,
        'reference' => 'REF-EICF-' . date('Y') . '-' . random_int(1000, 9999),
        'timestamp' => date('d/m/Y H:i'),
    ]);
}

$action = clean_line((string)($data['action'] ?? ''), 40);
$nowIso = date('c');
$nowFr = date('d/m/Y à H:i');
$year = date('Y');

if ($action === 'newsletter') {
    $email = clean_line((string)($data['email'] ?? ''), 180);
    $source = clean_line((string)($data['source'] ?? 'site'), 60);

    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        respond(400, ['ok' => false, 'error' => 'Veuillez saisir une adresse email valide.']);
    }

    $ref = 'NL-EICF-' . $year . '-' . random_int(1000, 9999);
    log_submission([
        'action' => 'newsletter',
        'reference' => $ref,
        'email' => $email,
        'source' => $source,
        'ip' => $_SERVER['REMOTE_ADDR'] ?? '',
        'createdAt' => $nowIso,
    ]);

    $body = "Nouvelle inscription au bulletin d'information ONG EICF\n"
        . "------------------------------------------------------\n"
        . "Référence : {$ref}\n"
        . "Email     : {$email}\n"
        . "Source    : {$source}\n"
        . "Date      : {$nowFr}\n";

    $mailSent = send_eicf_mail("[ONG EICF] Nouvelle inscription newsletter ({$ref})", $body, $email);
    respond(200, ['ok' => true, 'reference' => $ref, 'timestamp' => $nowFr, 'mailSent' => $mailSent]);
}

if ($action === 'document-request') {
    $name = clean_line((string)($data['name'] ?? ''), 140);
    $organization = clean_line((string)($data['organization'] ?? ''), 180);
    $email = clean_line((string)($data['email'] ?? ''), 180);
    $purpose = clean_text((string)($data['purpose'] ?? ''), 2000);
    $docCode = clean_line((string)($data['docCode'] ?? ''), 60);
    $docTitle = clean_line((string)($data['docTitle'] ?? ''), 250);

    if ($name === '' || $organization === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        respond(400, ['ok' => false, 'error' => 'Veuillez renseigner votre nom, votre organisation et un email valide.']);
    }

    $ref = 'DEM-DOC-' . $year . '-' . random_int(1000, 9999);
    log_submission([
        'action' => 'document-request',
        'reference' => $ref,
        'name' => $name,
        'organization' => $organization,
        'email' => $email,
        'docCode' => $docCode,
        'docTitle' => $docTitle,
        'purpose' => $purpose,
        'ip' => $_SERVER['REMOTE_ADDR'] ?? '',
        'createdAt' => $nowIso,
    ]);

    $body = "Nouvelle demande documentaire — Centre Documentaire ONG EICF\n"
        . "------------------------------------------------------------\n"
        . "Référence     : {$ref}\n"
        . "Document      : [{$docCode}] {$docTitle}\n"
        . "Demandeur     : {$name}\n"
        . "Organisation  : {$organization}\n"
        . "Email         : {$email}\n"
        . "Date          : {$nowFr}\n\n"
        . "Motif / Cadre de la demande :\n{$purpose}\n";

    $mailSent = send_eicf_mail("[ONG EICF] Demande documentaire {$docCode} ({$ref})", $body, $email);
    respond(200, ['ok' => true, 'reference' => $ref, 'timestamp' => $nowFr, 'mailSent' => $mailSent]);
}

if ($action === 'contact') {
    $tab = clean_line((string)($data['tab'] ?? 'contact'), 40);
    $nom = clean_line((string)($data['nom'] ?? ''), 140);
    $email = clean_line((string)($data['email'] ?? ''), 180);
    $telephone = clean_line((string)($data['telephone'] ?? ''), 60);
    $organisation = clean_line((string)($data['organisation'] ?? ''), 180);
    $typeOrg = clean_line((string)($data['typeOrg'] ?? ''), 140);
    $domaineCible = clean_line((string)($data['domaineCible'] ?? ''), 180);
    $sujet = clean_line((string)($data['sujet'] ?? ''), 200);
    $message = clean_text((string)($data['message'] ?? ''), 5000);

    if ($nom === '' || !filter_var($email, FILTER_VALIDATE_EMAIL) || $message === '') {
        respond(400, ['ok' => false, 'error' => 'Veuillez renseigner votre nom, un email valide et votre message.']);
    }

    $attachment = null;
    if (isset($_FILES['cv']) && is_array($_FILES['cv']) && ($_FILES['cv']['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_NO_FILE) {
        if ($_FILES['cv']['error'] !== UPLOAD_ERR_OK) {
            respond(400, ['ok' => false, 'error' => 'Erreur lors du transfert de la pièce jointe.']);
        }
        if ((int)$_FILES['cv']['size'] > MAX_FILE_BYTES) {
            respond(400, ['ok' => false, 'error' => 'Le fichier dépasse la taille maximale de 5 Mo.']);
        }
        $ext = strtolower(pathinfo((string)$_FILES['cv']['name'], PATHINFO_EXTENSION));
        if (!in_array($ext, ['pdf', 'doc', 'docx'], true)) {
            respond(400, ['ok' => false, 'error' => 'Format de fichier non autorisé (PDF, DOC, DOCX uniquement).']);
        }
        $attachment = [
            'tmp_name' => (string)$_FILES['cv']['tmp_name'],
            'name' => (string)$_FILES['cv']['name'],
        ];
    }

    $tabLabels = [
        'partenariat' => 'Demande de partenariat',
        'candidature' => 'Candidature / Bénévolat',
        'information' => 'Demande d’information',
        'contact' => 'Message général',
    ];
    $tabLabel = $tabLabels[$tab] ?? 'Message général';
    $ref = 'REF-EICF-' . $year . '-' . random_int(1000, 9999);

    log_submission([
        'action' => 'contact',
        'tab' => $tab,
        'reference' => $ref,
        'nom' => $nom,
        'email' => $email,
        'telephone' => $telephone,
        'organisation' => $organisation,
        'typeOrg' => $typeOrg,
        'domaineCible' => $domaineCible,
        'sujet' => $sujet,
        'message' => $message,
        'attachmentName' => $attachment['name'] ?? null,
        'ip' => $_SERVER['REMOTE_ADDR'] ?? '',
        'createdAt' => $nowIso,
    ]);

    $lines = [
        "Nouvelle soumission depuis ongeicf.org ({$tabLabel})",
        "------------------------------------------------------",
        "Référence     : {$ref}",
        "Catégorie     : {$tabLabel}",
        "Nom complet   : {$nom}",
        "Email         : {$email}",
    ];
    if ($telephone !== '') $lines[] = "Téléphone     : {$telephone}";
    if ($organisation !== '') $lines[] = "Organisation  : {$organisation}";
    if ($tab === 'partenariat' && $typeOrg !== '') $lines[] = "Type structure: {$typeOrg}";
    if (($tab === 'partenariat' || $tab === 'candidature') && $domaineCible !== '') {
        $lines[] = "Domaine       : {$domaineCible}";
    }
    if ($sujet !== '') $lines[] = "Objet         : {$sujet}";
    if ($attachment !== null) $lines[] = "Pièce jointe  : {$attachment['name']}";
    $lines[] = "Date          : {$nowFr}";
    $lines[] = "";
    $lines[] = "Message :";
    $lines[] = $message;

    $mailSent = send_eicf_mail("[ONG EICF] {$tabLabel} — {$nom} ({$ref})", implode("\n", $lines), $email, $attachment);
    respond(200, ['ok' => true, 'reference' => $ref, 'timestamp' => $nowFr, 'mailSent' => $mailSent]);
}

respond(400, ['ok' => false, 'error' => 'Type de requête non reconnu.']);
