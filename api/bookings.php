<?php
// /api/bookings.php
//   GET [?id=] [?q=&status=&trip_id=&page=&per_page=]  staff -> all bookings, diver -> only their own
//   POST {trip_id}            -> diver only. The diver is taken from the login, never from the request.
//   PUT  ?id= {status}        -> diver: cancel their own only. staff: confirmed or cancelled.
//   DELETE ?id=               -> staff only
require_once __DIR__ . '/_auth.php';
require_once __DIR__ . '/_rules.php';
require_once __DIR__ . '/_paging.php';

const BOOKING_COLS = 'b.id, b.diver_id, b.trip_id, b.status, b.created_at, d.full_name AS diver_name, t.site, t.trip_date';
const BOOKING_FROM = 'bookings b JOIN divers d ON d.id = b.diver_id JOIN dive_trips t ON t.id = b.trip_id';

function find_booking(int $id): ?array {
    $stmt = db()->prepare('SELECT b.*, d.user_id FROM bookings b JOIN divers d ON d.id = b.diver_id WHERE b.id = ?');
    $stmt->execute([$id]);
    return $stmt->fetch() ?: null;
}

// Locks the trip row so two people cannot take the last seat at the same moment.
function lock_trip(int $tripId): ?array {
    $stmt = db()->prepare('SELECT * FROM dive_trips WHERE id = ? FOR UPDATE');
    $stmt->execute([$tripId]);
    return $stmt->fetch() ?: null;
}

$method = $_SERVER['REQUEST_METHOD'];
$id = isset($_GET['id']) ? (int)$_GET['id'] : null;

switch ($method) {
    case 'GET':
        $user = require_login();
        if ($id) {
            $b = find_booking($id);
            if (!$b) json_out(['error' => 'Booking not found'], 404);
            if ($user['role'] === 'diver' && (int)$b['user_id'] !== (int)$user['id']) {
                json_out(['error' => 'You can only see your own bookings'], 403);
            }
            $stmt = db()->prepare('SELECT ' . BOOKING_COLS . ' FROM ' . BOOKING_FROM . ' WHERE b.id = ?');
            $stmt->execute([$id]);
            json_out($stmt->fetch());
        }
        $where = []; $params = [];
        if ($user['role'] === 'diver') { $where[] = 'd.user_id = ?'; $params[] = $user['id']; }
        if ($s = enum_param('status', ['confirmed', 'cancelled'])) { $where[] = 'b.status = ?'; $params[] = $s; }
        if (!empty($_GET['trip_id'])) { $where[] = 'b.trip_id = ?'; $params[] = (int)$_GET['trip_id']; }
        $q = trim((string)($_GET['q'] ?? ''));
        if ($q !== '') { $where[] = '(d.full_name LIKE ? OR t.site LIKE ?)'; $params[] = "%$q%"; $params[] = "%$q%"; }
        json_out(fetch_page(BOOKING_COLS, BOOKING_FROM, where_sql($where), $params, 'b.id DESC'));

    case 'POST':
        $user = require_role('diver');
        $diver = diver_for_user((int)$user['id']);
        if (!$diver) json_out(['error' => 'No diver record for this account'], 403);
        $tripId = (int)(json_in()['trip_id'] ?? 0);
        if ($tripId <= 0) json_out(['error' => 'trip_id is required'], 422);

        $pdo = db();
        $pdo->beginTransaction();
        $trip = lock_trip($tripId);
        if (!$trip) { $pdo->rollBack(); json_out(['error' => 'Trip not found'], 404); }
        $violation = booking_rule_violation($diver, $trip);
        if ($violation) { $pdo->rollBack(); reject_booking($violation); }
        $stmt = $pdo->prepare("INSERT INTO bookings (diver_id, trip_id, status) VALUES (?, ?, 'confirmed')");
        $stmt->execute([$diver['id'], $tripId]);
        $newId = (int)$pdo->lastInsertId();
        $pdo->commit();
        json_out(['id' => $newId, 'status' => 'confirmed'], 201);

    case 'PUT':
        $user = require_login();
        if (!$id) json_out(['error' => 'Missing id'], 400);
        $b = find_booking($id);
        if (!$b) json_out(['error' => 'Booking not found'], 404);
        if ($user['role'] === 'diver' && (int)$b['user_id'] !== (int)$user['id']) {
            json_out(['error' => 'You can only change your own bookings'], 403);
        }
        $status = (string)(json_in()['status'] ?? '');
        if (!in_array($status, ['confirmed', 'cancelled'], true)) json_out(['error' => 'status must be confirmed or cancelled'], 422);
        if ($user['role'] === 'diver' && $status !== 'cancelled') {
            json_out(['error' => 'Divers can only cancel their booking'], 403);
        }

        $pdo = db();
        $pdo->beginTransaction();
        if ($status === 'confirmed' && $b['status'] !== 'confirmed') {
            // Re-confirming a cancelled booking must pass the same rules again.
            $trip = lock_trip((int)$b['trip_id']);
            $stmt = $pdo->prepare('SELECT * FROM divers WHERE id = ?');
            $stmt->execute([$b['diver_id']]);
            $violation = booking_rule_violation($stmt->fetch(), $trip, $id);
            if ($violation) { $pdo->rollBack(); reject_booking($violation); }
        }
        $pdo->prepare('UPDATE bookings SET status = ? WHERE id = ?')->execute([$status, $id]);
        $pdo->commit();
        json_out(['ok' => true, 'status' => $status]);

    case 'DELETE':
        require_role('staff');
        if (!$id) json_out(['error' => 'Missing id'], 400);
        $stmt = db()->prepare('DELETE FROM bookings WHERE id = ?');
        $stmt->execute([$id]);
        if ($stmt->rowCount() === 0) json_out(['error' => 'Booking not found'], 404);
        json_out(['ok' => true]);

    default:
        json_out(['error' => 'Method not allowed'], 405);
}
