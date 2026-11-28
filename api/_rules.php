
<?php

require_once __DIR__ . '/_db.php';

// Check whether a service exists and is active.
function require_active_service(int $service_id): array {
    $stmt = db()->prepare(
        "SELECT * FROM services WHERE id = ?"
    );
    $stmt->execute([$service_id]);

    $service = $stmt->fetch();

    if (!$service) {
        json_out(['error' => 'Service not found'], 404);
    }

    if ($service['status'] !== 'active') {
        json_out(['error' => 'This service is currently inactive'], 409);
    }

    return $service;
}

// Check whether the selected account is an active patient.
function require_patient_account(int $patient_id): array {
    $stmt = db()->prepare(
        "SELECT id, full_name, role, is_active
         FROM users
         WHERE id = ?"
    );
    $stmt->execute([$patient_id]);

    $patient = $stmt->fetch();

    if (!$patient || $patient['role'] !== 'patient') {
        json_out(['error' => 'Patient account not found'], 404);
    }

    if ((int)$patient['is_active'] !== 1) {
        json_out(['error' => 'Patient account is inactive'], 403);
    }

    return $patient;
}

// Patients can only access their own queue records.
function require_patient_owner(array $queue, array $user): void {
    if (
        $user['role'] === 'patient' &&
        (int)$queue['patient_id'] !== (int)$user['id']
    ) {
        json_out(['error' => 'You can only access your own queue records'], 403);
    }
}

// Nurses can only manage queue tickets assigned to them.
function require_assigned_nurse(array $queue, array $user): void {
    if (
        $user['role'] === 'nurse' &&
        (int)$queue['assigned_nurse_id'] !== (int)$user['id']
    ) {
        json_out(['error' => 'This patient is not assigned to you'], 403);
    }
}

// Check whether a queue ticket has an allowed status.
function require_queue_status(
    array $queue,
    array $allowed_statuses
): void {
    if (!in_array($queue['status'], $allowed_statuses, true)) {
        json_out([
            'error' => 'Invalid queue status for this operation',
            'current_status' => $queue['status']
        ], 409);
    }
}
