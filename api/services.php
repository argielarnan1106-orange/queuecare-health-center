
<?php

require_once __DIR__ . '/_auth.php';
require_once __DIR__ . '/_rules.php';

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {

    // GET: View services
    case 'GET':

        $user = require_login();

        if ($user['role'] === 'front_desk' || $user['role'] === 'nurse') {
            $stmt = db()->query(
                "SELECT * FROM services ORDER BY id ASC"
            );
        } else {
            // Patients and display accounts see active services only.
            $stmt = db()->query(
                "SELECT * FROM services
                 WHERE status = 'active'
                 ORDER BY id ASC"
            );
        }

        json_out([
            'services' => $stmt->fetchAll()
        ]);

        break;


    // POST: Add a service
    case 'POST':

        $user = require_role(['front_desk']);

        $data = json_in();

        $name = trim($data['service_name'] ?? '');
        $description = trim($data['description'] ?? '');

        if ($name === '') {
            json_out([
                'error' => 'Service name is required'
            ], 422);
        }

        try {
            $stmt = db()->prepare(
                "INSERT INTO services
                    (service_name, description)
                 VALUES (?, ?)"
            );

            $stmt->execute([
                $name,
                $description !== '' ? $description : null
            ]);

            json_out([
                'message' => 'Service created successfully',
                'id' => (int)db()->lastInsertId()
            ], 201);

        } catch (PDOException $e) {
            if ($e->getCode() === '23000') {
                json_out([
                    'error' => 'This service name already exists'
                ], 409);
            }

            throw $e;
        }

        break;


    // PUT: Update a service
    case 'PUT':

        $user = require_role(['front_desk']);

        $data = json_in();

        $id = (int)($data['id'] ?? 0);
        $name = trim($data['service_name'] ?? '');
        $description = trim($data['description'] ?? '');
        $status = $data['status'] ?? '';

        if ($id <= 0 || $name === '') {
            json_out([
                'error' => 'Valid ID and service name are required'
            ], 422);
        }

        if (!in_array($status, ['active', 'inactive'], true)) {
            json_out([
                'error' => 'Status must be active or inactive'
            ], 422);
        }

        $stmt = db()->prepare(
            "UPDATE services
             SET service_name = ?,
                 description = ?,
                 status = ?
             WHERE id = ?"
        );

        try {
            $stmt->execute([
                $name,
                $description !== '' ? $description : null,
                $status,
                $id
            ]);

        } catch (PDOException $e) {
            if ($e->getCode() === '23000') {
                json_out([
                    'error' => 'This service name already exists'
                ], 409);
            }

            throw $e;
        }

        if ($stmt->rowCount() === 0) {
            $check = db()->prepare(
                "SELECT id FROM services WHERE id = ?"
            );
            $check->execute([$id]);

            if (!$check->fetch()) {
                json_out([
                    'error' => 'Service not found'
                ], 404);
            }
        }

        json_out([
            'message' => 'Service updated successfully'
        ]);

        break;


    default:

        header('Allow: GET, POST, PUT');

        json_out([
            'error' => 'Method not allowed'
        ], 405);
}
