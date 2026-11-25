<?php
// Helper (not an endpoint). Pagination + filter helpers for list endpoints.
// $select / $from / $orderBy are written by me in the endpoint files, never from the user.
// User input only ever goes through ? placeholders.
require_once __DIR__ . '/db.php';

function where_sql(array $conditions): string {
    return $conditions ? 'WHERE ' . implode(' AND ', $conditions) : '';
}

// Reads ?name=value and returns it only if it is one of the allowed values. Otherwise 422.
function enum_param(string $name, array $allowed): ?string {
    if (!isset($_GET[$name]) || $_GET[$name] === '') return null;
    if (!in_array($_GET[$name], $allowed, true)) json_out(['error' => "Invalid $name"], 422);
    return $_GET[$name];
}

// ?page=1&per_page=20 (default 20, max 100)
function fetch_page(string $select, string $from, string $where, array $params, string $orderBy): array {
    $page    = max(1, (int)($_GET['page'] ?? 1));
    $perPage = min(100, max(1, (int)($_GET['per_page'] ?? 20)));
    $offset  = ($page - 1) * $perPage;

    $count = db()->prepare("SELECT COUNT(*) FROM $from $where");
    $count->execute($params);
    $total = (int)$count->fetchColumn();

    $stmt = db()->prepare("SELECT $select FROM $from $where ORDER BY $orderBy LIMIT ? OFFSET ?");
    $i = 1;
    foreach ($params as $p) $stmt->bindValue($i++, $p);
    $stmt->bindValue($i++, $perPage, PDO::PARAM_INT);   // LIMIT/OFFSET must be bound as integers
    $stmt->bindValue($i, $offset, PDO::PARAM_INT);
    $stmt->execute();

    return [
        'data' => $stmt->fetchAll(),
        'page' => $page,
        'per_page' => $perPage,
        'total' => $total,
        'total_pages' => max(1, (int)ceil($total / $perPage)),
    ];
}
