
-- ============================================
-- QueueCare: Health Center Patient Queue
-- Activity #3 - Database
-- Developer: Argiel Arnan
-- Section: BSIT-3D
-- ============================================

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS visits;
DROP TABLE IF EXISTS queue_numbers;
DROP TABLE IF EXISTS services;
DROP TABLE IF EXISTS users;

SET FOREIGN_KEY_CHECKS = 1;


-- ============================================
-- 1. USERS TABLE
-- Stores login accounts and assigned roles.
-- ============================================

CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(255) NULL,
    password_hash VARCHAR(255) NOT NULL,

    role ENUM(
        'patient',
        'front_desk',
        'nurse',
        'display'
    ) NOT NULL,

    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    UNIQUE KEY unique_user_email (email)

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;


-- ============================================
-- 2. SERVICES TABLE
-- Stores available health center services.
-- ============================================

CREATE TABLE services (
    id INT AUTO_INCREMENT PRIMARY KEY,
    service_name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,

    status ENUM(
        'active',
        'inactive'
    ) NOT NULL DEFAULT 'active',

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;


-- ============================================
-- 3. QUEUE NUMBERS TABLE
-- Stores patient queue tickets.
-- ============================================

CREATE TABLE queue_numbers (
    id INT AUTO_INCREMENT PRIMARY KEY,

    service_id INT NOT NULL,
    patient_id INT NOT NULL,
    patient_name VARCHAR(100) NOT NULL,
    assigned_nurse_id INT DEFAULT NULL,

    queue_number INT NOT NULL,
    queue_date DATE NOT NULL,

    status ENUM(
        'waiting',
        'called',
        'skipped',
        'done',
        'cancelled'
    ) NOT NULL DEFAULT 'waiting',

    issued_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    called_at DATETIME DEFAULT NULL,
    completed_at DATETIME DEFAULT NULL,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    UNIQUE KEY unique_service_queue (
        service_id,
        queue_date,
        queue_number
    ),

    FOREIGN KEY (service_id)
        REFERENCES services(id),

    FOREIGN KEY (patient_id)
        REFERENCES users(id),

    FOREIGN KEY (assigned_nurse_id)
        REFERENCES users(id),

    INDEX idx_queue_status (service_id, queue_date, status),
    INDEX idx_patient (patient_id),
    INDEX idx_nurse (assigned_nurse_id)

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;


-- ============================================
-- 4. VISITS TABLE
-- Stores patient visit records.
-- ============================================

CREATE TABLE visits (
    id INT AUTO_INCREMENT PRIMARY KEY,

    queue_number_id INT NOT NULL,
    nurse_id INT NOT NULL,

    visit_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME DEFAULT NULL,

    notes TEXT,

    status ENUM(
        'in_progress',
        'completed',
        'cancelled'
    ) NOT NULL DEFAULT 'in_progress',

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    -- One visit record per queue ticket.
    UNIQUE KEY unique_queue_visit (queue_number_id),

    FOREIGN KEY (queue_number_id)
        REFERENCES queue_numbers(id),

    FOREIGN KEY (nurse_id)
        REFERENCES users(id),

    INDEX idx_visit_date (visit_date),
    INDEX idx_visit_nurse (nurse_id)

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;


-- ============================================
-- SAMPLE DATA
-- ============================================


-- SAMPLE USERS
-- Demo password for all accounts: password

INSERT INTO users
    (id, full_name, username, email, password_hash, role)
VALUES
    (1, 'Maria Santos', 'frontdesk', 'frontdesk@queuecare.demo',
     '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'front_desk'),

    (2, 'Juan Dela Cruz', 'nurse1', 'nurse1@queuecare.demo',
     '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'nurse'),

    (3, 'Ana Reyes', 'nurse2', 'nurse2@queuecare.demo',
     '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'nurse'),

    (4, 'Pedro Garcia', 'patient1', 'patient1@queuecare.demo',
     '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'patient'),

    (5, 'Sofia Cruz', 'patient2', 'patient2@queuecare.demo',
     '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'patient'),

    (6, 'QueueCare Display', 'display', 'display@queuecare.demo',
     '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'display');


-- SAMPLE SERVICES

INSERT INTO services
    (id, service_name, description, status)
VALUES
    (1, 'Consultation',
     'General medical consultation for patients.',
     'active'),

    (2, 'Prenatal',
     'Maternal and prenatal healthcare services.',
     'active'),

    (3, 'Dental',
     'Dental checkups and oral healthcare services.',
     'active');


-- SAMPLE QUEUE NUMBERS
-- Includes different statuses for testing.

INSERT INTO queue_numbers
    (id, service_id, patient_id, patient_name,
     assigned_nurse_id, queue_number, queue_date,
     status, issued_at, called_at, completed_at)
VALUES

    -- Consultation
    (1, 1, 4, 'Pedro Garcia', 2, 1, CURDATE(),
     'done',
     TIMESTAMP(CURDATE(), '08:00:00'),
     TIMESTAMP(CURDATE(), '08:10:00'),
     TIMESTAMP(CURDATE(), '08:25:00')),

    (2, 1, 5, 'Sofia Cruz', 2, 2, CURDATE(),
     'called',
     TIMESTAMP(CURDATE(), '08:05:00'),
     TIMESTAMP(CURDATE(), '08:30:00'),
     NULL),

    (3, 1, 4, 'Pedro Garcia', NULL, 3, CURDATE(),
     'waiting',
     TIMESTAMP(CURDATE(), '08:15:00'),
     NULL,
     NULL),

    -- Prenatal
    (4, 2, 5, 'Sofia Cruz', 3, 1, CURDATE(),
     'done',
     TIMESTAMP(CURDATE(), '08:00:00'),
     TIMESTAMP(CURDATE(), '08:05:00'),
     TIMESTAMP(CURDATE(), '08:20:00')),

    (5, 2, 4, 'Pedro Garcia', NULL, 2, CURDATE(),
     'waiting',
     TIMESTAMP(CURDATE(), '08:20:00'),
     NULL,
     NULL),

    -- Dental
    (6, 3, 4, 'Pedro Garcia', NULL, 1, CURDATE(),
     'skipped',
     TIMESTAMP(CURDATE(), '08:10:00'),
     TIMESTAMP(CURDATE(), '08:20:00'),
     NULL),

    (7, 3, 5, 'Sofia Cruz', NULL, 2, CURDATE(),
     'waiting',
     TIMESTAMP(CURDATE(), '08:25:00'),
     NULL,
     NULL);


-- SAMPLE VISITS

INSERT INTO visits
    (id, queue_number_id, nurse_id,
     visit_date, start_time, end_time, notes, status)
VALUES

    (1, 1, 2,
     CURDATE(), '08:10:00', '08:25:00',
     'General consultation completed.',
     'completed'),

    (2, 4, 3,
     CURDATE(), '08:05:00', '08:20:00',
     'Prenatal consultation completed.',
     'completed'),

    (3, 2, 2,
     CURDATE(), '08:30:00', NULL,
     'Consultation currently in progress.',
     'in_progress');


-- ============================================
-- END OF QUEUECARE DATABASE
-- ============================================
