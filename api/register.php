<?php
// /api/register.php
//   POST {full_name, email, password, certification_level}
//        -> creates a DIVER account and logs the person in.
// The role is always 'diver' and the verification is always 'pending', whatever the request says.
// Only staff can verify a certification (divers.php), so nobody can register as staff or as verified.
require_once __DIR__ . '/_auth.php';
require_once __DIR__ . '/_rules.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') json_out(['error' => 'Method not allowed'], 405);

$in    = json_in();
$name  = trim((string)($in['full_name'] ?? ''));
$email = strtolower(trim((string)($in['email'] ?? '')));
$pass  = (string)($in['password'] ?? '');
$level = (string)($in['certification_level'] ?? 'open_water');

$errors = [];
if ($name === '' || mb_strlen($name) > 100) $errors[] = 'full_name is required (max 100 characters)';
if (!filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($email) > 150) $errors[] = 'a valid email is required';
if (strlen($pass) < 8 || strlen($pass) > 72) $errors[] = 'password must be 8 to 72 characters';
if (!in_array($level, LEVELS, true)) $errors[] = 'certification_level must be open_water, advanced or rescue';
if ($errors) json_out(['error' => implode('; ', $errors)], 422);

$dup = db()->prepare('SELECT id FROM users WHERE email = ?');
$dup->execute([$email]);
if ($dup->fetch()) json_out(['error' => 'That email is already registered', 'rule' => 'duplicate_email'], 409);

$pdo = db();
try {
    $pdo->beginTransaction();
    $stmt = $pdo->prepare("INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'diver')");
    $stmt->execute([$name, $email, password_hash($pass, PASSWORD_DEFAULT)]);
    $userId = (int)$pdo->lastInsertId();
    $stmt = $pdo->prepare("INSERT INTO divers (user_id, full_name, certification_level, verification_status) VALUES (?, ?, ?, 'pending')");
    $stmt->execute([$userId, $name, $level]);
    $pdo->commit();
} catch (PDOException $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    if ((int)($e->errorInfo[1] ?? 0) === 1062) {   // two people registered the same email at the same moment
        json_out(['error' => 'That email is already registered', 'rule' => 'duplicate_email'], 409);
    }
    throw $e;
}

start_session();
session_regenerate_id(true);
$_SESSION['user_id'] = $userId;
json_out(['id' => $userId, 'name' => $name, 'email' => $email, 'role' => 'diver'], 201);
