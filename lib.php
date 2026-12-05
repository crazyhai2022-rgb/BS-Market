<?php
// Shared helpers for contact.php and order.php
const OWNER_EMAIL = 'support@bsmarket.shop';
header('Content-Type: application/json; charset=utf-8');

function done(bool $ok, string $error = '', int $code = 200): void {
    http_response_code($code);
    echo json_encode($ok ? ['ok' => true] : ['ok' => false, 'error' => $error]);
    exit;
}
if ($_SERVER['REQUEST_METHOD'] !== 'POST') done(false, 'method', 405);
if (!empty($_POST['website'])) done(true); // honeypot: silently drop bots

function field(string $key, string $pattern, bool $multiline = false): string {
    $v = isset($_POST[$key]) && is_string($_POST[$key]) ? trim($_POST[$key]) : '';
    if (!$multiline) $v = preg_replace('/[\r\n\t]+/', ' ', $v);
    if (!preg_match($pattern, $v)) done(false, "invalid $key", 422);
    return $v;
}
function person(): array {
    $email = field('email', '/^[^\s@]{1,64}@[^\s@]{1,100}$/');
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) done(false, 'invalid email', 422);
    return [field('name', '/^.{2,200}$/u'), $email, field('phone', '/^[6-9]\d{9}$/')];
}
function save(string $file, array $row, string $subject): void {
    // Stored one level above the web root so visitors cannot download it.
    $dir = dirname(__DIR__) . '/bsmarket-data';
    if (!is_dir($dir)) @mkdir($dir, 0700, true);
    $saved = false;
    if ($f = @fopen("$dir/$file", 'a')) {
        // Prefix formula characters so the CSV is safe to open in a spreadsheet.
        $safe = array_map(fn($v) => preg_match('/^[=+\-@]/', $v) ? "'$v" : $v, $row);
        $saved = fputcsv($f, array_merge([date('c')], $safe), ',', '"', '') !== false;
        fclose($f);
    }
    $body = implode("\n", array_map(fn($k, $v) => "$k: $v", array_keys($row), $row));
    $mailed = @mail(OWNER_EMAIL, $subject, $body, "From: BS Market <" . OWNER_EMAIL . ">\r\nContent-Type: text/plain; charset=utf-8");
    if (!$saved && !$mailed) done(false, 'could not store', 500);
}
