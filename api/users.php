
<?php

require_once __DIR__ . '/_auth.php';

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {

    // POST: REGISTER A NEW PATIENT
    case 'POST':

        // Only Front Desk Staff can register patients
        $user = require_role(['front_desk']);

        $data = json_in();

        $full_name = trim($data['full_name'] ?? '');
        $username = trim($data['username'] ?? '');
        $password = $data['password'] ?? '';

        // Validate required fields
        if (
            $full_name === '' ||
            $username === '' ||
            $password === ''
        ) {
            json_out([
                'error' => 'Full name, username, and password are required'
            ], 422);
        }

        // Validate password length
        if (strlen($password) < 8) {
            json_out([
                'error' => 'Password must be at least 8 characters'
            ], 422);
        }

        // Check if username already exists
        $stmt = db()->prepare(
            "SELECT id FROM users WHERE username = ?"
        );

        $stmt->execute([$username]);

        if ($stmt->fetch()) {
            json_out([
                'error' => 'Username already exists'
            ], 409);
        }

        // Hash the password
        $password_hash = password_hash(
            $password,
            PASSWORD_DEFAULT
        );

        // Register patient account
        try {

            $stmt = db()->prepare(
                "INSERT INTO users
                    (full_name, username, password_hash, role)
                 VALUES (?, ?, ?, 'patient')"
            );

            $stmt->execute([
                $full_name,
                $username,
                $password_hash
            ]);

            json_out([
                'message' => 'Patient registered successfully',
                'user_id' => (int) db()->lastInsertId(),
                'full_name' => $full_name,
                'username' => $username,
                'role' => 'patient'
            ], 201);

        } catch (PDOException $e) {

            if ($e->getCode() === '23000') {
                json_out([
                    'error' => 'Username already exists'
                ], 409);
            }

            throw $e;
        }

        break;

    default:

        header('Allow: POST');

        json_out([
            'error' => 'Method not allowed'
        ], 405);
}
