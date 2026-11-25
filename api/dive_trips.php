<?php
// /api/dive_trips.php
//   GET [?id=] [?q=&status=&required_level=&page=&per_page=]  -> any logged-in user
//   POST {site, depth_m, boat_capacity, required_level, trip_date, status}  -> staff only
//   PUT  ?id= {same fields}  -> staff only
//   DELETE ?id=              -> staff only
require_once __DIR__ . '/_auth.php';
require_once __DIR__ . '/_rules.php';
require_once __DIR__ . '/_paging.php';

const TRIP_STATUSES = ['open', 'cancelled', 'completed'];
const TRIP_COLS = "t.id, t.site, t.depth_m, t.boat_capacity, t.required_level, t.trip_date, t.status,
    (SELECT COUNT(*) FROM bookings b WHERE b.trip_id = t.id AND b.status = 'confirmed') AS seats_taken";

function add_seats_left(array $trip): array {
    $trip['depth_m'] = (int)$trip['depth_m'];
    $trip['boat_capacity'] = (int)$trip['boat_capacity'];
    $trip['seats_taken'] = (int)$trip['seats_taken'];
    $trip['seats_left'] = max(0, $trip['boat_capacity'] - $trip['seats_taken']);
    return $trip;
}

function trip_input(array $in): array {
    $site   = trim((string)($in['site'] ?? ''));
    $depth  = filter_var($in['depth_m'] ?? null, FILTER_VALIDATE_INT);
    $cap    = filter_var($in['boat_capacity'] ?? null, FILTER_VALIDATE_INT);
    $level  = (string)($in['required_level'] ?? 'open_water');
    $date   = (string)($in['trip_date'] ?? '');
    $status = (string)($in['status'] ?? 'open');

    $errors = [];
    if ($site === '' || mb_strlen($site) > 120) $errors[] = 'site is required (max 120 characters)';
    if ($depth === false || $depth < 1 || $depth > 100) $errors[] = 'depth_m must be a whole number from 1 to 100';
    if ($cap === false || $cap < 1 || $cap > 100) $errors[] = 'boat_capacity must be a whole number from 1 to 100';
    if (!in_array($level, LEVELS, true)) $errors[] = 'required_level must be open_water, advanced or rescue';
    $d = DateTime::createFromFormat('Y-m-d', $date);
    if (!$d || $d->format('Y-m-d') !== $date) $errors[] = 'trip_date must look like 2026-12-20';
    if (!in_array($status, TRIP_STATUSES, true)) $errors[] = 'status must be open, cancelled or completed';
    if ($errors) json_out(['error' => implode('; ', $errors)], 422);

    return [$site, $depth, $cap, $level, $date, $status];
}

$method = $_SERVER['REQUEST_METHOD'];
$id = isset($_GET['id']) ? (int)$_GET['id'] : null;

switch ($method) {
    case 'GET':
        require_login();
        if ($id) {
            $stmt = db()->prepare('SELECT ' . TRIP_COLS . ' FROM dive_trips t WHERE t.id = ?');
            $stmt->execute([$id]);
            $trip = $stmt->fetch();
            if (!$trip) json_out(['error' => 'Trip not found'], 404);
            json_out(add_seats_left($trip));
        }
        $where = []; $params = [];
        $q = trim((string)($_GET['q'] ?? ''));
        if ($q !== '') { $where[] = 't.site LIKE ?'; $params[] = "%$q%"; }
        if ($s = enum_param('status', TRIP_STATUSES)) { $where[] = 't.status = ?'; $params[] = $s; }
        if ($l = enum_param('required_level', LEVELS)) { $where[] = 't.required_level = ?'; $params[] = $l; }
        $result = fetch_page(TRIP_COLS, 'dive_trips t', where_sql($where), $params, 't.trip_date, t.id');
        $result['data'] = array_map('add_seats_left', $result['data']);
        json_out($result);

    case 'POST':
        require_role('staff');
        [$site, $depth, $cap, $level, $date, $status] = trip_input(json_in());
        $stmt = db()->prepare('INSERT INTO dive_trips (site, depth_m, boat_capacity, required_level, trip_date, status) VALUES (?, ?, ?, ?, ?, ?)');
        $stmt->execute([$site, $depth, $cap, $level, $date, $status]);
        json_out(['id' => (int)db()->lastInsertId()], 201);

    case 'PUT':
        require_role('staff');
        if (!$id) json_out(['error' => 'Missing id'], 400);
        [$site, $depth, $cap, $level, $date, $status] = trip_input(json_in());
        $exists = db()->prepare('SELECT id FROM dive_trips WHERE id = ?');
        $exists->execute([$id]);
        if (!$exists->fetch()) json_out(['error' => 'Trip not found'], 404);
        // Rule: capacity cannot be lowered below the seats already confirmed.
        if ($cap < seats_taken($id)) {
            json_out(['error' => 'boat_capacity is lower than the confirmed bookings', 'rule' => 'capacity_below_bookings'], 409);
        }
        $stmt = db()->prepare('UPDATE dive_trips SET site = ?, depth_m = ?, boat_capacity = ?, required_level = ?, trip_date = ?, status = ? WHERE id = ?');
        $stmt->execute([$site, $depth, $cap, $level, $date, $status, $id]);
        json_out(['ok' => true]);

    case 'DELETE':
        require_role('staff');
        if (!$id) json_out(['error' => 'Missing id'], 400);
        $stmt = db()->prepare('DELETE FROM dive_trips WHERE id = ?');
        $stmt->execute([$id]);
        if ($stmt->rowCount() === 0) json_out(['error' => 'Trip not found'], 404);
        json_out(['ok' => true]);

    default:
        json_out(['error' => 'Method not allowed'], 405);
}
