<?php
/* GND Bali — penyimpan dan feeder gending yang di-share.
 *   POST share.php               badan JSON {title, laras, inst, bpm, notes}  → 201 {"id":"abcdefgh"}
 *   GET  share.php?id=abcdefgh   → 200 isi gending (JSON)
 * Galat: {"error":"..."} dengan kode HTTP yang sesuai.
 * Setiap share menjadi berkas baru data/<8 huruf kecil>.json; berkas yang ada tidak pernah ditimpa.
 * Butuh PHP 7.2+ dan folder data/ yang bisa ditulisi PHP.
 */
declare(strict_types=1);
ini_set('display_errors', '0');

const DATA_DIR  = __DIR__ . '/data';
const MAX_BYTES = 524288;      // ukuran badan permintaan
const MAX_NOTES = 10000;

function reply(int $code, array $body): void {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function intIn($v, int $min, int $max): bool {
    return is_int($v) && $v >= $min && $v <= $max;
}

// Susun ulang dari nol: hanya kolom yang dikenal dan bernilai sah yang ikut tersimpan.
function cleanDoc($in): ?array {
    if (!is_array($in)) return null;
    $title = $in['title'] ?? null;
    $notes = $in['notes'] ?? null;
    if (!is_string($title) || strlen($title) > 480 || preg_match('/[;\x00-\x1f]/', $title)) return null;
    if (!in_array($in['laras'] ?? null, ['Pelog', 'Slendro', 'Gambangan'], true)) return null;
    if (!in_array($in['inst'] ?? null, ['gangsa', 'jublag'], true)) return null;
    if (!intIn($in['bpm'] ?? null, 30, 120)) return null;
    if (!is_array($notes) || !$notes || count($notes) > MAX_NOTES) return null;
    $out = [];
    foreach ($notes as $x) {
        if (!is_array($x)
            || !in_array($x['n'] ?? null, ['a', 'i', 'u', 'e', 'o', 'w', 'y', 's'], true)
            || !intIn($x['o'] ?? null, 2, 4) || !intIn($x['d'] ?? null, 0, 7)
            || !intIn($x['g'] ?? null, 0, 4) || !intIn($x['m'] ?? null, 0, 7)
            || !intIn($x['r'] ?? null, 0, 3)) return null;
        $out[] = ['n' => $x['n'], 'o' => $x['o'], 'd' => $x['d'], 'g' => $x['g'], 'm' => $x['m'], 'r' => $x['r']];
    }
    return ['title' => $title, 'laras' => $in['laras'], 'inst' => $in['inst'], 'bpm' => $in['bpm'],
        'notes' => $out, 'created' => gmdate('c')];
}

function newId(): string {
    $id = '';
    for ($i = 0; $i < 8; $i++) $id .= chr(random_int(97, 122));
    return $id;
}

function load(): void {
    $id = $_GET['id'] ?? '';
    if (!is_string($id) || !preg_match('/\A[a-z]{8}\z/', $id)) reply(400, ['error' => 'Nama gending tidak valid.']);
    $file = DATA_DIR . "/$id.json";
    if (!is_file($file)) reply(404, ['error' => 'Gending tidak ditemukan.']);
    $doc = json_decode((string) file_get_contents($file), true);
    if (!is_array($doc)) reply(500, ['error' => 'Berkas gending di server rusak.']);
    reply(200, $doc);
}

function store(): void {
    // application/json membuat permintaan dari situs lain ditahan CORS
    if (stripos($_SERVER['CONTENT_TYPE'] ?? '', 'application/json') !== 0) reply(415, ['error' => 'Kiriman harus berupa JSON.']);
    $raw = (string) file_get_contents('php://input', false, null, 0, MAX_BYTES + 1);
    if (strlen($raw) > MAX_BYTES) reply(413, ['error' => 'Gending terlalu besar untuk di-share.']);
    $doc = cleanDoc(json_decode($raw, true));
    if ($doc === null) reply(422, ['error' => 'Isi gending tidak valid.']);

    if (!is_dir(DATA_DIR) && !@mkdir(DATA_DIR, 0755) && !is_dir(DATA_DIR)) reply(500, ['error' => 'Folder data tidak bisa dibuat di server.']);
    // .htaccess tersembunyi dan mudah tertinggal saat diunggah
    if (!is_file(DATA_DIR . '/.htaccess')) @file_put_contents(DATA_DIR . '/.htaccess', "Require all denied\n");
    if (!is_file(DATA_DIR . '/index.php')) @file_put_contents(DATA_DIR . '/index.php', "<?php http_response_code(404);\n");

    $json = json_encode($doc, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    for ($try = 0; $try < 20; $try++) {
        $id = newId();
        $file = DATA_DIR . "/$id.json";
        $h = @fopen($file, 'x');               // 'x' gagal bila nama sudah ada, jadi tidak mungkin menimpa
        if ($h === false) {
            if (file_exists($file)) continue;
            break;
        }
        $ok = fwrite($h, $json) === strlen($json);
        $ok = fclose($h) && $ok;
        if ($ok) reply(201, ['id' => $id]);
        @unlink($file);
        break;
    }
    reply(500, ['error' => 'Gending tidak dapat disimpan di server.']);
}

$method = $_SERVER['REQUEST_METHOD'] ?? '';
if ($method === 'GET') load();
if ($method === 'POST') store();
header('Allow: GET, POST');
reply(405, ['error' => 'Metode tidak didukung.']);
