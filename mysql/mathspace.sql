-- Import in the NEW dedicated MathSpace database using phpMyAdmin.
-- No data is deleted; rerunning is safe on the same schema.
CREATE TABLE IF NOT EXISTS ms_mutex (
 id INT PRIMARY KEY
) ENGINE=InnoDB;
INSERT IGNORE INTO ms_mutex(id) VALUES (1);
CREATE TABLE IF NOT EXISTS ms_groups (
 id CHAR(36) PRIMARY KEY,
 kind ENUM('pupp','vbe11','vbe12') NOT NULL,
 first_date DATE NOT NULL, last_date DATE NOT NULL,
 starts TIME NOT NULL, ends TIME NOT NULL,
 price INT NOT NULL DEFAULT 14,
 open TINYINT(1) NOT NULL DEFAULT 1,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CHECK (last_date >= first_date AND DATEDIFF(last_date,first_date)<=366),
 CHECK (ends > starts), CHECK (price BETWEEN 1 AND 200)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS ms_registrations (
 id CHAR(36) PRIMARY KEY, group_id CHAR(36) NOT NULL,
 student VARCHAR(100) NOT NULL, email VARCHAR(254) NOT NULL, phone VARCHAR(40) NOT NULL DEFAULT '',
 guardian TINYINT(1) NOT NULL, price INT NOT NULL,
 state ENUM('pending','confirmed','waiting','cancelled') NOT NULL,
 notice_version VARCHAR(30) NOT NULL DEFAULT 'v1',
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY (group_id) REFERENCES ms_groups(id),
 INDEX(group_id,state), INDEX(group_id,email,created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS ms_admin_sessions (
 token_hash CHAR(64) PRIMARY KEY, expires_at DATETIME NOT NULL
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS ms_login_rate (
 id INT PRIMARY KEY, attempts INT NOT NULL, window_start DATETIME NOT NULL
) ENGINE=InnoDB;
INSERT IGNORE INTO ms_login_rate VALUES(1,0,UTC_TIMESTAMP());
