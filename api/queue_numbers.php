
<?php

require_once __DIR__ . '/_auth.php';
require_once __DIR__ . '/_rules.php';

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {

    // =====================================
    // GET: VIEW QUEUE NUMBERS
    // =====================================
    case 'GET':

        $user = require_login();

        if ($user['role'] === 'patient') {

            // Patients can only see their own tickets.
            $stmt = db()->prepare(
                "SELECT q.*, s.service_name
                 FROM queue_numbers q
                 JOIN services s ON q.service_id = s.id
                 WHERE q.patient_id = ?
                 AND q.queue_date = CURDATE()
                 ORDER BY q.service_id, q.queue_number"
            );

            $stmt->execute([
                (int)$user['id']
            ]);

        } elseif ($user['role'] === 'nurse') {

            // Nurses can ONLY see tickets assigned to them.
            $stmt = db()->prepare(
                "SELECT q.*, s.service_name
                 FROM queue_numbers q
                 JOIN services s ON q.service_id = s.id
                 WHERE q.queue_date = CURDATE()
                 AND q.assigned_nurse_id = ?
                 ORDER BY q.service_id, q.queue_number"
            );

            $stmt->execute([
                (int)$user['id']
            ]);

        } elseif ($user['role'] === 'front_desk') {

            // Front desk can see all tickets for today.
            $stmt = db()->prepare(
                "SELECT q.*, s.service_name
                 FROM queue_numbers q
                 JOIN services s ON q.service_id = s.id
                 WHERE q.queue_date = CURDATE()
                 ORDER BY q.service_id, q.queue_number"
            );

            $stmt->execute();

        } elseif ($user['role'] === 'display') {

            // Display only shows public queue information.
            $stmt = db()->prepare(
                "SELECT q.id, q.service_id,
                        s.service_name,
                        q.queue_number,
                        q.status
                 FROM queue_numbers q
                 JOIN services s ON q.service_id = s.id
                 WHERE q.queue_date = CURDATE()
                 AND q.status IN ('waiting', 'called', 'skipped')
                 ORDER BY q.service_id, q.queue_number"
            );

            $stmt->execute();

        } else {

            json_out([
                'error' => 'Access denied'
            ], 403);

        }

        json_out([
            'queue_numbers' => $stmt->fetchAll()
        ]);

        break;


    // =====================================
    // POST: ISSUE A QUEUE NUMBER
    // =====================================
    case 'POST':

        // Patients and front desk can issue tickets.
        $user = require_role(['patient', 'front_desk']);

        $data = json_in();

        $service_id = (int)($data['service_id'] ?? 0);

        if ($service_id <= 0) {
            json_out([
                'error' => 'Valid service_id is required'
            ], 422);
        }

        // Patients can only issue tickets for themselves.
        if ($user['role'] === 'patient') {

            $patient_id = (int)$user['id'];

        } else {

            // Front desk must provide the patient ID.
            $patient_id = (int)($data['patient_id'] ?? 0);

            if ($patient_id <= 0) {
                json_out([
                    'error' => 'Valid patient_id is required'
                ], 422);
            }
        }

        // Validate service and patient.
        $service = require_active_service($service_id);
        $patient = require_patient_account($patient_id);

        $pdo = db();

        try {

            $pdo->beginTransaction();

            // Lock service to prevent duplicate queue numbers
            // when multiple tickets are issued simultaneously.
            $lock = $pdo->prepare(
                "SELECT id
                 FROM services
                 WHERE id = ?
                 FOR UPDATE"
            );

            $lock->execute([$service_id]);

            // Get the last queue number for this service today.
            $last = $pdo->prepare(
                "SELECT COALESCE(MAX(queue_number), 0)
                 FROM queue_numbers
                 WHERE service_id = ?
                 AND queue_date = CURDATE()"
            );

            $last->execute([$service_id]);

            $next_number = (int)$last->fetchColumn() + 1;

            // Insert the new queue ticket.
            // Front desk will assign a nurse separately.
            $insert = $pdo->prepare(
                "INSERT INTO queue_numbers
                    (
                        service_id,
                        patient_id,
                        patient_name,
                        queue_number,
                        queue_date,
                        status
                    )
                 VALUES (?, ?, ?, ?, CURDATE(), 'waiting')"
            );

            $insert->execute([
                $service_id,
                $patient_id,
                $patient['full_name'],
                $next_number
            ]);

            $queue_id = (int)$pdo->lastInsertId();

            $pdo->commit();

            json_out([
                'message' => 'Queue number issued successfully',
                'queue' => [
                    'id' => $queue_id,
                    'service_id' => $service_id,
                    'service_name' => $service['service_name'],
                    'patient_id' => $patient_id,
                    'patient_name' => $patient['full_name'],
                    'queue_number' => $next_number,
                    'assigned_nurse_id' => null,
                    'status' => 'waiting'
                ]
            ], 201);

        } catch (Throwable $e) {

            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }

            throw $e;
        }

        break;


    // =====================================
    // PUT: ASSIGN NURSE / UPDATE QUEUE
    // =====================================
    case 'PUT':

        $data = json_in();

        $queue_id = (int)($data['id'] ?? 0);
        $action = $data['action'] ?? '';

        if ($queue_id <= 0) {
            json_out([
                'error' => 'Valid queue ID is required'
            ], 422);
        }

        if (!in_array($action, ['assign', 'call', 'skip', 'cancel'], true)) {
            json_out([
                'error' => 'Action must be assign, call, skip, or cancel'
            ], 422);
        }

        // Check the user's role based on the requested action.
        if ($action === 'assign' || $action === 'cancel') {

            $user = require_role(['front_desk']);

        } else {

            $user = require_role(['nurse']);

        }

        // Find the queue ticket.
        $stmt = db()->prepare(
            "SELECT *
             FROM queue_numbers
             WHERE id = ?"
        );

        $stmt->execute([$queue_id]);

        $queue = $stmt->fetch();

        if (!$queue) {
            json_out([
                'error' => 'Queue ticket not found'
            ], 404);
        }


        // =====================================
        // ASSIGN: FRONT DESK ONLY
        // =====================================
        if ($action === 'assign') {

            $assigned_nurse_id = (int)($data['assigned_nurse_id'] ?? 0);

            if ($assigned_nurse_id <= 0) {
                json_out([
                    'error' => 'Valid assigned_nurse_id is required'
                ], 422);
            }

            // Only waiting tickets can be assigned or reassigned.
            require_queue_status($queue, ['waiting']);

            // Confirm that the selected account is an active nurse.
            $nurse_check = db()->prepare(
                "SELECT id, full_name
                 FROM users
                 WHERE id = ?
                 AND role = 'nurse'
                 AND is_active = 1"
            );

            $nurse_check->execute([$assigned_nurse_id]);

            $nurse = $nurse_check->fetch();

            if (!$nurse) {
                json_out([
                    'error' => 'Selected nurse does not exist or is inactive'
                ], 422);
            }

            // Assign the ticket to the selected nurse.
            $update = db()->prepare(
                "UPDATE queue_numbers
                 SET assigned_nurse_id = ?
                 WHERE id = ?
                 AND status = 'waiting'"
            );

            $update->execute([
                $assigned_nurse_id,
                $queue_id
            ]);

            if ($update->rowCount() === 0) {
                json_out([
                    'error' => 'Queue ticket could not be assigned'
                ], 409);
            }

            json_out([
                'message' => 'Nurse assigned successfully',
                'queue_id' => $queue_id,
                'assigned_nurse_id' => $assigned_nurse_id,
                'nurse_name' => $nurse['full_name'],
                'status' => 'waiting'
            ]);

        }


        // =====================================
        // CANCEL: FRONT DESK ONLY
        // =====================================
        elseif ($action === 'cancel') {

            require_queue_status($queue, ['waiting', 'skipped']);

            $update = db()->prepare(
                "UPDATE queue_numbers
                 SET status = 'cancelled'
                 WHERE id = ?"
            );

            $update->execute([$queue_id]);

            if ($update->rowCount() === 0) {
                json_out([
                    'error' => 'Queue ticket could not be cancelled'
                ], 409);
            }

            json_out([
                'message' => 'Queue ticket cancelled successfully',
                'queue_id' => $queue_id,
                'status' => 'cancelled'
            ]);

        }


        // =====================================
        // CALL: ASSIGNED NURSE ONLY
        // =====================================
        elseif ($action === 'call') {

            // A nurse cannot call another nurse's ticket
            // or an unassigned ticket.
            require_assigned_nurse($queue, $user);

            require_queue_status($queue, ['waiting', 'skipped']);

            $update = db()->prepare(
                "UPDATE queue_numbers
                 SET status = 'called',
                     called_at = NOW()
                 WHERE id = ?
                 AND assigned_nurse_id = ?
                 AND status IN ('waiting', 'skipped')"
            );

            $update->execute([
                $queue_id,
                (int)$user['id']
            ]);

        }


        // =====================================
        // SKIP: ASSIGNED NURSE ONLY
        // =====================================
        elseif ($action === 'skip') {

            require_assigned_nurse($queue, $user);

            require_queue_status($queue, ['called']);

            $update = db()->prepare(
                "UPDATE queue_numbers
                 SET status = 'skipped'
                 WHERE id = ?
                 AND assigned_nurse_id = ?
                 AND status = 'called'"
            );

            $update->execute([
                $queue_id,
                (int)$user['id']
            ]);

        }


        // Check whether the queue update succeeded.
        if ($update->rowCount() === 0) {
            json_out([
                'error' => 'Queue ticket could not be updated'
            ], 409);
        }

        json_out([
            'message' => 'Queue status updated successfully',
            'queue_id' => $queue_id,
            'action' => $action
        ]);

        break;


    // =====================================
    // UNSUPPORTED METHOD
    // =====================================
    default:

        header('Allow: GET, POST, PUT');

        json_out([
            'error' => 'Method not allowed'
        ], 405);

}
