<?php
// /api/login.php
//   POST   {email, password} -> log in
//   GET                      -> who am I? (401 if not logged in)
//   DELETE                   -> log out
require_once __DIR__ . '/_auth.php';

switch ($_SERVER['REQUEST_METHOD']) {
    case 'POST':
        $in = json_in();
        $email = strtolower(trim((string)($in['email'] ?? '')));
        $password = (string)($in['password'] ?? '');

        $stmt = db()->prepare('SELECT id, name, email, role, password_hash FROM users WHERE email = ?');
        $stmt->execute([$email]);
        $user = $stmt->fetch();

        if (!$user || !password_verify($password, $user['password_hash'])) {
            json_out(['error' => 'Wrong email or password'], 401);   // same message for both cases
        }
        start_session();
        session_regenerate_id(true);
        $_SESSION['user_id'] = (int)$user['id'];
        unset($user['password_hash']);
        json_out($user);

    case 'GET':
        json_out(require_login());

    case 'DELETE':
        start_session();
        $_SESSION = [];
        session_destroy();
        json_out(['ok' => true]);

    default:
        json_out(['error' => 'Method not allowed'], 405);
}
