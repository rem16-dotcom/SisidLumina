<?php
// Helper (not an endpoint). Login session + role checks.
// Every endpoint calls require_login() or require_role() FIRST.
require_once __DIR__ . '/db.php';

function start_session(): void {
    if (session_status() === PHP_SESSION_NONE) {
        session_set_cookie_params(['httponly' => true, 'samesite' => 'Lax']);
        session_start();
    }
}

// The role is read from the database on every request, never trusted from the browser.
function current_user(): ?array {
    start_session();
    if (empty($_SESSION['user_id'])) return null;
    $stmt = db()->prepare('SELECT id, name, email, role FROM users WHERE id = ?');
    $stmt->execute([$_SESSION['user_id']]);
    return $stmt->fetch() ?: null;
}

function require_login(): array {
    $user = current_user();
    if (!$user) json_out(['error' => 'Please log in'], 401);
    return $user;
}

function require_role(string ...$roles): array {
    $user = require_login();
    if (!in_array($user['role'], $roles, true)) json_out(['error' => 'Your role is not allowed to do this'], 403);
    return $user;
}

function diver_for_user(int $userId): ?array {
    $stmt = db()->prepare('SELECT * FROM divers WHERE user_id = ?');
    $stmt->execute([$userId]);
    return $stmt->fetch() ?: null;
}
