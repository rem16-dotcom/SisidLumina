<?php
// Helper (not an endpoint). The key feature: a booking is refused when the diver is not verified,
// the certification level is too low, the boat is full, the trip is closed, or it is a duplicate.
require_once __DIR__ . '/db.php';

const LEVELS = ['open_water', 'advanced', 'rescue'];
const LEVEL_RANK = ['open_water' => 1, 'advanced' => 2, 'rescue' => 3];

// Only CONFIRMED bookings use a seat. Cancelled ones do not.
function seats_taken(int $tripId, ?int $excludeBookingId = null): int {
    $sql = "SELECT COUNT(*) FROM bookings WHERE trip_id = ? AND status = 'confirmed'";
    $params = [$tripId];
    if ($excludeBookingId !== null) { $sql .= ' AND id <> ?'; $params[] = $excludeBookingId; }
    $stmt = db()->prepare($sql);
    $stmt->execute($params);
    return (int)$stmt->fetchColumn();
}

// Returns null when the booking is allowed, or [rule_name, message] when it must be refused.
function booking_rule_violation(array $diver, array $trip, ?int $excludeBookingId = null): ?array {
    if ($trip['status'] !== 'open') {
        return ['trip_closed', 'This trip is not open for booking'];
    }
    if ($diver['verification_status'] !== 'verified') {
        return ['not_verified', 'Your certification is not verified yet'];
    }
    if (LEVEL_RANK[$diver['certification_level']] < LEVEL_RANK[$trip['required_level']]) {
        return ['level_too_low', 'Your certification level is below the level this trip requires'];
    }

    $sql = "SELECT COUNT(*) FROM bookings WHERE diver_id = ? AND trip_id = ? AND status = 'confirmed'";
    $params = [$diver['id'], $trip['id']];
    if ($excludeBookingId !== null) { $sql .= ' AND id <> ?'; $params[] = $excludeBookingId; }
    $stmt = db()->prepare($sql);
    $stmt->execute($params);
    if ((int)$stmt->fetchColumn() > 0) {
        return ['already_booked', 'You already have a confirmed booking on this trip'];
    }

    if (seats_taken((int)$trip['id'], $excludeBookingId) >= (int)$trip['boat_capacity']) {
        return ['boat_full', 'The boat is full'];
    }
    return null;
}

function reject_booking(array $violation): void {
    json_out(['error' => $violation[1], 'rule' => $violation[0]], 409);
}
