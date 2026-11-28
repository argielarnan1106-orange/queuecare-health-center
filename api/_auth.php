
<?php

require_once __DIR__ . '/_db.php';

// Get the currently logged-in user
function current_user(): ?array {
    if (session_status() === PHP_SESSION_NONE) {
        session_start();
    }

    return $_SESSION['user'] ?? null;
}

// Require the user to be logged in
function require_login(): array {
    $user = current_user();

    if (!$user) {
        json_out(['error' => 'Login required'], 401);
    }

    return $user;
}

// Require a specific role
function require_role(array $allowed_roles): array {
    $user = require_login();

    if (!in_array($user['role'], $allowed_roles, true)) {
        json_out(['error' => 'Access denied'], 403);
    }

    return $user;
}
