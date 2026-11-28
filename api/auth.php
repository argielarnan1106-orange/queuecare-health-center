
<?php

require_once __DIR__ . '/_auth.php';

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {

    // GET: Check the currently logged-in user
    case 'GET':

        $user = current_user();

        if (!$user) {
            json_out([
                'logged_in' => false,
                'message' => 'No user is currently logged in'
            ]);
        }

        json_out([
            'logged_in' => true,
            'user' => $user
        ]);

        break;


    // POST: Login or logout
    case 'POST':

        $data = json_in();
        $action = $data['action'] ?? '';

        // LOGIN
        if ($action === 'login') {

            $username = trim($data['username'] ?? '');
            $password = $data['password'] ?? '';

            if ($username === '' || $password === '') {
                json_out([
                    'error' => 'Username and password are required'
                ], 422);
            }

            $stmt = db()->prepare(
                "SELECT id, full_name, username, password_hash,
                        role, is_active
                 FROM users
                 WHERE username = ?"
            );

            $stmt->execute([$username]);
            $user = $stmt->fetch();

            if (
                !$user ||
                !password_verify($password, $user['password_hash'])
            ) {
                json_out([
                    'error' => 'Invalid username or password'
                ], 401);
            }

            if ((int)$user['is_active'] !== 1) {
                json_out([
                    'error' => 'Your account is inactive'
                ], 403);
            }

            // Start session and create a new session ID
            if (session_status() === PHP_SESSION_NONE) {
                session_start();
            }

            session_regenerate_id(true);

            // Store safe user information in the session
            unset($user['password_hash']);
            unset($user['is_active']);

            $_SESSION['user'] = $user;

            json_out([
                'message' => 'Login successful',
                'user' => $user
            ], 200);
        }


        // LOGOUT
        if ($action === 'logout') {

            if (session_status() === PHP_SESSION_NONE) {
                session_start();
            }

            $_SESSION = [];

            if (ini_get('session.use_cookies')) {
                $params = session_get_cookie_params();

                setcookie(
                    session_name(),
                    '',
                    time() - 42000,
                    $params['path'],
                    $params['domain'],
                    $params['secure'],
                    $params['httponly']
                );
            }

            session_destroy();

            json_out([
                'message' => 'Logout successful'
            ]);
        }


        json_out([
            'error' => 'Invalid action. Use login or logout.'
        ], 422);

        break;


    default:

        header('Allow: GET, POST');

        json_out([
            'error' => 'Method not allowed'
        ], 405);
}
