<?php
// /api/divers.php
//   GET [?id=] [?q=&verification_status=&certification_level=&page=&per_page=]
//        staff -> all divers, diver -> only their own record
//   POST {full_name, email, password, certification_level, verification_status} -> staff only
//   PUT  ?id= {full_name, certification_level, verification_status}              -> staff only
//   DELETE ?id=                                                                   -> staff only
// Divers cannot edit their own record, so nobody can verify themselves.
require_once __DIR__ . '/_auth.php';
require_once __DIR__ . '/_rules.php';
require_once __DIR__ . '/_paging.php';

const VERIFICATION = ['pending', 'verified', 'rejected'];
const DIVER_COLS = 'd.id, d.user_id, d.full_name, u.email, d.certification_level, d.verification_status';
const DIVER_FROM = 'divers d JOIN users u ON u.id = d.user_id';

function find_diver(int $id): ?array {
    $stmt = db()->prepare('SELECT ' . DIVER_COLS . ' FROM ' . DIVER_FROM . ' WHERE d.id = ?');
    $stmt->execute([$id]);
    return $stmt->fetch() ?: null;
}

$method = $_SERVER['REQUEST_METHOD'];
$id = isset($_GET['id']) ? (int)$_GET['id'] : null;

switch ($method) {
    case 'GET':
        $user = require_login();
        if ($id) {
            $diver = find_diver($id);
            if (!$diver) json_out(['error' => 'Diver not found'], 404);
            if ($user['role'] === 'diver' && (int)$diver['user_id'] !== (int)$user['id']) {
                json_out(['error' => 'You can only see your own record'], 403);
            }
            json_out($diver);
        }
        $where = []; $params = [];
        if ($user['role'] === 'diver') { $where[] = 'd.user_id = ?'; $params[] = $user['id']; }
        $q = trim((string)($_GET['q'] ?? ''));
        if ($q !== '') { $where[] = '(d.full_name LIKE ? OR u.email LIKE ?)'; $params[] = "%$q%"; $params[] = "%$q%"; }
        if ($v = enum_param('verification_status', VERIFICATION)) { $where[] = 'd.verification_status = ?'; $params[] = $v; }
        if ($l = enum_param('certification_level', LEVELS)) { $where[] = 'd.certification_level = ?'; $params[] = $l; }
        json_out(fetch_page(DIVER_COLS, DIVER_FROM, where_sql($where), $params, 'd.id'));

    case 'POST':
        require_role('staff');
        $in = json_in();
        $name  = trim((string)($in['full_name'] ?? ''));
        $email = strtolower(trim((string)($in['email'] ?? '')));
        $pass  = (string)($in['password'] ?? '');
        $level = (string)($in['certification_level'] ?? 'open_water');
        $ver   = (string)($in['verification_status'] ?? 'pending');

        $errors = [];
        if ($name === '' || mb_strlen($name) > 100) $errors[] = 'full_name is required (max 100 characters)';
        if (!filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($email) > 150) $errors[] = 'a valid email is required';
        if (strlen($pass) < 8) $errors[] = 'password must be at least 8 characters';
        if (!in_array($level, LEVELS, true)) $errors[] = 'certification_level must be open_water, advanced or rescue';
        if (!in_array($ver, VERIFICATION, true)) $errors[] = 'verification_status must be pending, verified or rejected';
        if ($errors) json_out(['error' => implode('; ', $errors)], 422);

        $dup = db()->prepare('SELECT id FROM users WHERE email = ?');
        $dup->execute([$email]);
        if ($dup->fetch()) json_out(['error' => 'That email is already used', 'rule' => 'duplicate_email'], 409);

        $pdo = db();
        $pdo->beginTransaction();
        $stmt = $pdo->prepare("INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'diver')");
        $stmt->execute([$name, $email, password_hash($pass, PASSWORD_DEFAULT)]);
        $userId = (int)$pdo->lastInsertId();
        $stmt = $pdo->prepare('INSERT INTO divers (user_id, full_name, certification_level, verification_status) VALUES (?, ?, ?, ?)');
        $stmt->execute([$userId, $name, $level, $ver]);
        $diverId = (int)$pdo->lastInsertId();
        $pdo->commit();
        json_out(['id' => $diverId, 'user_id' => $userId], 201);

    case 'PUT':
        require_role('staff');
        if (!$id) json_out(['error' => 'Missing id'], 400);
        $diver = find_diver($id);
        if (!$diver) json_out(['error' => 'Diver not found'], 404);
        $in = json_in();
        $name  = trim((string)($in['full_name'] ?? $diver['full_name']));
        $level = (string)($in['certification_level'] ?? $diver['certification_level']);
        $ver   = (string)($in['verification_status'] ?? $diver['verification_status']);

        $errors = [];
        if ($name === '' || mb_strlen($name) > 100) $errors[] = 'full_name is required (max 100 characters)';
        if (!in_array($level, LEVELS, true)) $errors[] = 'certification_level must be open_water, advanced or rescue';
        if (!in_array($ver, VERIFICATION, true)) $errors[] = 'verification_status must be pending, verified or rejected';
        if ($errors) json_out(['error' => implode('; ', $errors)], 422);

        $pdo = db();
        $pdo->beginTransaction();
        $pdo->prepare('UPDATE divers SET full_name = ?, certification_level = ?, verification_status = ? WHERE id = ?')
            ->execute([$name, $level, $ver, $id]);
        $pdo->prepare('UPDATE users SET name = ? WHERE id = ?')->execute([$name, $diver['user_id']]);
        $pdo->commit();
        json_out(['ok' => true]);

    case 'DELETE':
        require_role('staff');
        if (!$id) json_out(['error' => 'Missing id'], 400);
        $diver = find_diver($id);
        if (!$diver) json_out(['error' => 'Diver not found'], 404);
        // Deleting the user also deletes the diver row and their bookings (foreign key cascade).
        db()->prepare('DELETE FROM users WHERE id = ?')->execute([$diver['user_id']]);
        json_out(['ok' => true]);

    default:
        json_out(['error' => 'Method not allowed'], 405);
}
