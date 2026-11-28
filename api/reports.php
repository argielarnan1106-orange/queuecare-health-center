
<?php

require_once __DIR__ . '/_auth.php';
require_once __DIR__ . '/_rules.php';

header('Content-Type: application/json; charset=utf-8');

// Only Front Desk Staff and Nurses can access reports
$user = require_role(['front_desk', 'nurse']);

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {

    // ==========================================
    // GET - View daily queue report
    // ==========================================
    case 'GET':

        $stmt = db()->prepare("
            SELECT
                COUNT(*) AS patients_served,

                ROUND(
                    AVG(
                        TIMESTAMPDIFF(
                            SECOND,
                            issued_at,
                            called_at
                        )
                    ) / 60,
                    2
                ) AS average_waiting_time_minutes

            FROM queue_numbers

            WHERE queue_date = CURDATE()
            AND status = 'done'
            AND called_at IS NOT NULL
        ");

        $stmt->execute();

        $report = $stmt->fetch();

        json_out([
            'report_date' => date('Y-m-d'),

            'patients_served' => (int)$report['patients_served'],

            'average_waiting_time_minutes' =>
                $report['average_waiting_time_minutes'] !== null
                    ? (float)$report['average_waiting_time_minutes']
                    : 0
        ]);

        break;


    // ==========================================
    // Unsupported method
    // ==========================================
    default:

        header('Allow: GET');

        json_out([
            'error' => 'Method not allowed'
        ], 405);
}
