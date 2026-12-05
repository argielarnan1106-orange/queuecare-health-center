
<?php

require_once __DIR__ . '/_auth.php';

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {

    // ==========================================
    // GET: VIEW ALL REGISTERED USERS
    // ==========================================
    case 'GET':

        require_role(['front_desk']);

        $stmt = db()->prepare(
            "SELECT id, full_name, username, email, role, is_active
             FROM users
             ORDER BY role ASC, full_name ASC"
        );

        $stmt->execute();

        $users = $stmt->fetchAll(PDO::FETCH_ASSOC);

        // Keep active patients for Queue Management
        $patients = array_values(array_filter(
            $users,
            fn($user) =>
                $user['role'] === 'patient' &&
                (int) $user['is_active'] === 1
        ));

        // Keep active nurses for nurse assignment
        $nurses = array_values(array_filter(
            $users,
            fn($user) =>
                $user['role'] === 'nurse' &&
                (int) $user['is_active'] === 1
        ));

        json_out([
            'users' => $users,
            'patients' => $patients,
            'nurses' => $nurses
        ]);

        break;


    // ==========================================
    // POST: CREATE A NEW USER ACCOUNT
    // ==========================================
    case 'POST':

        require_role(['front_desk']);

        $data = json_in();

        $full_name = trim($data['full_name'] ?? '');
        $username = trim($data['username'] ?? '');
        $email = strtolower(trim($data['email'] ?? ''));
        $password = $data['password'] ?? '';
        $role = $data['role'] ?? 'patient';

        $allowed_roles = [
            'patient',
            'nurse',
            'front_desk'
        ];

        // Validate required fields
        if (
            $full_name === '' ||
            $username === '' ||
            $email === '' ||
            $password === ''
        ) {
            json_out([
                'error' => 'Full name, username, email, and password are required'
            ], 422);
        }

        // Validate email
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            json_out([
                'error' => 'Please enter a valid email address'
            ], 422);
        }

        // Validate password length
        if (strlen($password) < 8) {
            json_out([
                'error' => 'Password must be at least 8 characters'
            ], 422);
        }

        // Validate account role
        if (!in_array($role, $allowed_roles, true)) {
            json_out([
                'error' => 'Invalid account role'
            ], 422);
        }

        // Check duplicate username or email
        $stmt = db()->prepare(
            "SELECT id
             FROM users
             WHERE username = ? OR email = ?"
        );

        $stmt->execute([
            $username,
            $email
        ]);

        if ($stmt->fetch()) {
            json_out([
                'error' => 'Username or email already exists'
            ], 409);
        }

        // Securely hash password
        $password_hash = password_hash(
            $password,
            PASSWORD_DEFAULT
        );

        try {

            $stmt = db()->prepare(
                "INSERT INTO users
                    (full_name, username, email, password_hash, role)
                 VALUES (?, ?, ?, ?, ?)"
            );

            $stmt->execute([
                $full_name,
                $username,
                $email,
                $password_hash,
                $role
            ]);

            json_out([
                'message' => 'Account created successfully',
                'user_id' => (int) db()->lastInsertId(),
                'full_name' => $full_name,
                'username' => $username,
                'email' => $email,
                'role' => $role
            ], 201);

        } catch (PDOException $e) {

            if ($e->getCode() === '23000') {
                json_out([
                    'error' => 'Username or email already exists'
                ], 409);
            }

            throw $e;
        }

        break;


    // ==========================================
    // OTHER METHODS: NOT ALLOWED
    // ==========================================
    default:

        header('Allow: GET, POST');

        json_out([
            'error' => 'Method not allowed'
        ], 405);
}
