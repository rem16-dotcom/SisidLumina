<?php
// /api/stats.php
//   GET -> the numbers for the dashboard cards and charts.
//   Staff get numbers about the whole dive center, divers get numbers about themselves.
require_once __DIR__ . '/_auth.php';
require_once __DIR__ . '/_rules.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') json_out(['error' => 'Method not allowed'], 405);
$user = require_login();

function rows(string $sql, array $params = []): array {
    $stmt = db()->prepare($sql);
    $stmt->execute($params);
    return $stmt->fetchAll();
}
function one(string $sql, array $params = []): int {
    $stmt = db()->prepare($sql);
    $stmt->execute($params);
    return (int)$stmt->fetchColumn();
}
function nice(string $value): string { return str_replace('_', ' ', $value); }

// Seats on every OPEN trip (only confirmed bookings use a seat)
$trips = rows("SELECT t.id, t.site, t.trip_date, t.boat_capacity,
        (SELECT COUNT(*) FROM bookings b WHERE b.trip_id = t.id AND b.status = 'confirmed') AS taken
    FROM dive_trips t WHERE t.status = 'open' ORDER BY t.trip_date, t.id");

$capacity = 0; $taken = 0; $chart = [];
foreach ($trips as $i => $t) {
    $cap = (int)$t['boat_capacity'];
    $tk  = (int)$t['taken'];
    $capacity += $cap;
    $taken += $tk;
    if ($i < 8) {   // the chart shows the next 8 open trips
        $chart[] = ['site' => $t['site'], 'date' => $t['trip_date'], 'taken' => $tk, 'left' => max(0, $cap - $tk), 'capacity' => $cap];
    }
}
$seatsLeft  = max(0, $capacity - $taken);
$openTrips  = count($trips);
$totalTrips = one('SELECT COUNT(*) FROM dive_trips');

if ($user['role'] === 'staff') {
    $divers    = one('SELECT COUNT(*) FROM divers');
    $pending   = one("SELECT COUNT(*) FROM divers WHERE verification_status = 'pending'");
    $confirmed = one("SELECT COUNT(*) FROM bookings WHERE status = 'confirmed'");
    $cancelled = one("SELECT COUNT(*) FROM bookings WHERE status = 'cancelled'");

    $segments = [];
    foreach (rows('SELECT certification_level, COUNT(*) AS n FROM divers GROUP BY certification_level ORDER BY MIN(id)') as $r) {
        $segments[] = ['label' => nice($r['certification_level']), 'value' => (int)$r['n']];
    }

    json_out([
        'role' => 'staff',
        'cards' => [
            ['key' => 'open_trips', 'label' => 'Open trips', 'value' => $openTrips, 'sub' => "of $totalTrips trips"],
            ['key' => 'divers', 'label' => 'Registered divers', 'value' => $divers, 'sub' => "$pending waiting for verification"],
            ['key' => 'bookings', 'label' => 'Confirmed bookings', 'value' => $confirmed, 'sub' => "$cancelled cancelled"],
            ['key' => 'seats', 'label' => 'Seats left', 'value' => $seatsLeft, 'sub' => "$taken / $capacity seats taken"],
        ],
        'seats' => ['taken' => $taken, 'capacity' => $capacity, 'trips' => $chart],
        'donut' => ['title' => 'Divers by level', 'total_label' => 'Divers', 'segments' => $segments],
    ]);
}

// Diver: only their own numbers
$diver = diver_for_user((int)$user['id']);
$mine = ['confirmed' => 0, 'cancelled' => 0];
if ($diver) {
    foreach (rows('SELECT status, COUNT(*) AS n FROM bookings WHERE diver_id = ? GROUP BY status', [$diver['id']]) as $r) {
        $mine[$r['status']] = (int)$r['n'];
    }
}
json_out([
    'role' => 'diver',
    'cards' => [
        ['key' => 'open_trips', 'label' => 'Open trips', 'value' => $openTrips, 'sub' => "of $totalTrips trips"],
        ['key' => 'my_bookings', 'label' => 'My bookings', 'value' => $mine['confirmed'], 'sub' => $mine['cancelled'] . ' cancelled'],
        ['key' => 'seats', 'label' => 'Seats left', 'value' => $seatsLeft, 'sub' => "$taken / $capacity seats taken"],
        ['key' => 'status', 'label' => 'My verification', 'value' => $diver ? ucfirst($diver['verification_status']) : 'None',
            'sub' => $diver ? nice($diver['certification_level']) . ' certification' : ''],
    ],
    'seats' => ['taken' => $taken, 'capacity' => $capacity, 'trips' => $chart],
    'donut' => ['title' => 'My bookings', 'total_label' => 'Bookings', 'segments' => [
        ['label' => 'confirmed', 'value' => $mine['confirmed']],
        ['label' => 'cancelled', 'value' => $mine['cancelled']],
    ]],
]);
