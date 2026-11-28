
<?php
require_once __DIR__ . '/_auth.php';
require_once __DIR__ . '/_rules.php';

header('Content-Type: application/json; charset=utf-8');

$method = $_SERVER['REQUEST_METHOD'];
$user = require_login();

switch ($method) {

    // ==========================================
    // GET - View visits
    // ==========================================
    case 'GET':

        if ($user['role'] === 'display') {
            json_out(['error' => 'Access denied'], 403);
        }

        $sql = "
            SELECT
                v.id,
                v.queue_number_id,
                v.nurse_id,
                v.visit_date,
                v.start_time,
                v.end_time,
                v.notes,
                v.status,
                q.queue_number,
                q.patient_id,
                q.patient_name,
                s.service_name,
                n.full_name AS nurse_name
            FROM visits v
            INNER JOIN queue_numbers q
                ON v.queue_number_id = q.id
            INNER JOIN services s
                ON q.service_id = s.id
            INNER JOIN users n
                ON v.nurse_id = n.id
        ";

        if ($user['role'] === 'patient') {
            $sql .= " WHERE q.patient_id = ?";
            $stmt = db()->prepare($sql);
            $stmt->execute([$user['id']]);

        } elseif ($user['role'] === 'nurse') {
            $sql .= " WHERE v.nurse_id = ?";
            $stmt = db()->prepare($sql);
            $stmt->execute([$user['id']]);

        } elseif ($user['role'] === 'front_desk') {
            $stmt = db()->query($sql);

        } else {
            json_out(['error' => 'Access denied'], 403);
        }

        json_out([
            'visits' => $stmt->fetchAll()
        ]);
        break;


    // ==========================================
    // POST - Start a patient visit
    // ==========================================
    case 'POST':

        $user = require_role(['nurse']);
        $data = json_in();

        $queue_id = (int)($data['queue_number_id'] ?? 0);
        $notes = trim($data['notes'] ?? '');

        if ($queue_id <= 0) {
            json_out(['error' => 'Valid queue_number_id is required'], 422);
        }

        $pdo = db();

        try {
            $pdo->beginTransaction();

            $stmt = $pdo->prepare("
                SELECT *
                FROM queue_numbers
                WHERE id = ?
                FOR UPDATE
            ");
            $stmt->execute([$queue_id]);
            $queue = $stmt->fetch();

            if (!$queue) {
                $pdo->rollBack();
                json_out(['error' => 'Queue record not found'], 404);
            }

            require_assigned_nurse($queue, $user);

            if ((int)$queue['assigned_nurse_id'] !== (int)$user['id']) {
                $pdo->rollBack();
                json_out(['error' => 'This patient is not assigned to you'], 403);
            }

            if ($queue['status'] !== 'called') {
                $pdo->rollBack();
                json_out([
                    'error' => 'Only called patients can start a visit',
                    'current_status' => $queue['status']
                ], 409);
            }

            $check = $pdo->prepare("
                SELECT id FROM visits
                WHERE queue_number_id = ?
            ");
            $check->execute([$queue_id]);

            if ($check->fetch()) {
                $pdo->rollBack();
                json_out(['error' => 'A visit record already exists for this queue'], 409);
            }

            $stmt = $pdo->prepare("
                INSERT INTO visits
                    (queue_number_id, nurse_id, visit_date, start_time, notes, status)
                VALUES
                    (?, ?, CURDATE(), CURTIME(), ?, 'in_progress')
            ");

            $stmt->execute([
                $queue_id,
                $user['id'],
                $notes
            ]);

            $visit_id = (int)$pdo->lastInsertId();

            $pdo->commit();

            json_out([
                'message' => 'Patient visit started successfully',
                'visit_id' => $visit_id,
                'queue_number_id' => $queue_id,
                'status' => 'in_progress'
            ], 201);

        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }

        break;



    // ==========================================
    // PUT - Complete or cancel a visit
    // ==========================================
    case 'PUT':

        $user = require_role(['nurse']);
        $data = json_in();

        $id = (int)($data['id'] ?? 0);
        $action = $data['action'] ?? '';

        if ($id <= 0) {
            json_out(['error' => 'Valid visit id is required'], 422);
        }

        if (!in_array($action, ['complete', 'cancel'], true)) {
            json_out(['error' => 'Action must be complete or cancel'], 422);
        }

        $pdo = db();

        try {
            $pdo->beginTransaction();

            // Find the visit and its associated queue ticket
            $stmt = $pdo->prepare("
                SELECT v.*, q.id AS queue_id
                FROM visits v
                INNER JOIN queue_numbers q
                    ON v.queue_number_id = q.id
                WHERE v.id = ?
                FOR UPDATE
            ");
            $stmt->execute([$id]);
            $visit = $stmt->fetch();

            if (!$visit) {
                $pdo->rollBack();
                json_out(['error' => 'Visit not found'], 404);
            }

            // Verify that this visit belongs to the logged-in nurse
            if ((int)$visit['nurse_id'] !== (int)$user['id']) {
                $pdo->rollBack();
                json_out([
                    'error' => 'You can only manage your own assigned visits'
                ], 403);
            }

            // Only ongoing visits can be updated
            if ($visit['status'] !== 'in_progress') {
                $pdo->rollBack();
                json_out([
                    'error' => 'Only ongoing visits can be updated',
                    'current_status' => $visit['status']
                ], 409);
            }

            // Lock and validate the associated queue ticket
            $stmt = $pdo->prepare("
                SELECT id, status
                FROM queue_numbers
                WHERE id = ?
                FOR UPDATE
            ");
            $stmt->execute([$visit['queue_id']]);
            $queue = $stmt->fetch();

            if (!$queue) {
                $pdo->rollBack();
                json_out(['error' => 'Queue ticket not found'], 404);
            }

            if ($queue['status'] !== 'called') {
                $pdo->rollBack();
                json_out([
                    'error' => 'Queue ticket must have called status',
                    'current_status' => $queue['status']
                ], 409);
            }

            if ($action === 'complete') {

                $stmt = $pdo->prepare("
                    UPDATE visits
                    SET status = 'completed',
                        end_time = CURTIME()
                    WHERE id = ?
                ");
                $stmt->execute([$id]);

                $stmt = $pdo->prepare("
                    UPDATE queue_numbers
                    SET status = 'done',
                        completed_at = NOW()
                    WHERE id = ?
                ");
                $stmt->execute([$visit['queue_id']]);

                $message = 'Patient visit completed successfully';

            } else {

                $stmt = $pdo->prepare("
                    UPDATE visits
                    SET status = 'cancelled',
                        end_time = CURTIME()
                    WHERE id = ?
                ");
                $stmt->execute([$id]);

                $stmt = $pdo->prepare("
                    UPDATE queue_numbers
                    SET status = 'cancelled'
                    WHERE id = ?
                ");
                $stmt->execute([$visit['queue_id']]);

                $message = 'Patient visit cancelled successfully';
            }

            $pdo->commit();

            json_out([
                'message' => $message,
                'visit_id' => $id,
                'status' => $action === 'complete' ? 'completed' : 'cancelled'
            ]);

        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }

        break;



    // ==========================================
    // Unsupported method
    // ==========================================
    default:
        json_out(['error' => 'Method not allowed'], 405);
}
