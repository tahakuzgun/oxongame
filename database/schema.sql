CREATE DATABASE IF NOT EXISTS oxongames
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE oxongames;

CREATE TABLE IF NOT EXISTS profiles (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(191) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  display_name VARCHAR(120) NOT NULL,
  role ENUM('admin', 'yagiz', 'observer', 'developer', 'game_designer', 'artist') NOT NULL DEFAULT 'observer',
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_profiles_role (role),
  INDEX idx_profiles_active (active)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS games (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(160) NOT NULL,
  status ENUM('Killed', 'Developing', 'Phase 1', 'Phase 2', 'Phase 3', 'Phase 4') NOT NULL DEFAULT 'Developing',
  description TEXT NULL,
  created_by INT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_games_created_by FOREIGN KEY (created_by) REFERENCES profiles(id) ON DELETE SET NULL,
  INDEX idx_games_status (status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS marketing_metrics (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  game_id INT UNSIGNED NOT NULL UNIQUE,
  cpi DECIMAL(10, 2) NULL,
  firebase_d1 DECIMAL(6, 2) NULL,
  firebase_d7 DECIMAL(6, 2) NULL,
  firebase_d30 DECIMAL(6, 2) NULL,
  ganalytics_d1 DECIMAL(6, 2) NULL,
  ganalytics_d7 DECIMAL(6, 2) NULL,
  ganalytics_d30 DECIMAL(6, 2) NULL,
  firebase_playtime DECIMAL(10, 2) NULL,
  ganalytics_playtime DECIMAL(10, 2) NULL,
  ltv DECIMAL(10, 2) NULL,
  updated_by INT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_metrics_game FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE,
  CONSTRAINT fk_metrics_updated_by FOREIGN KEY (updated_by) REFERENCES profiles(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS tasks (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  game_id INT UNSIGNED NOT NULL,
  assigned_profile_id INT UNSIGNED NULL,
  assigned_role ENUM('admin', 'yagiz', 'observer', 'developer', 'game_designer', 'artist') NOT NULL,
  title VARCHAR(180) NOT NULL,
  description TEXT NULL,
  estimated_duration VARCHAR(80) NULL,
  deadline DATE NULL,
  status ENUM('To Do', 'Doing', 'Done', 'Approved', 'Blocked', 'Cancelled') NOT NULL DEFAULT 'To Do',
  blocked_reason TEXT NULL,
  created_by INT UNSIGNED NULL,
  approved_by INT UNSIGNED NULL,
  completed_at DATETIME NULL,
  approved_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_tasks_game FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE,
  CONSTRAINT fk_tasks_assignee FOREIGN KEY (assigned_profile_id) REFERENCES profiles(id) ON DELETE SET NULL,
  CONSTRAINT fk_tasks_created_by FOREIGN KEY (created_by) REFERENCES profiles(id) ON DELETE SET NULL,
  CONSTRAINT fk_tasks_approved_by FOREIGN KEY (approved_by) REFERENCES profiles(id) ON DELETE SET NULL,
  INDEX idx_tasks_status (status),
  INDEX idx_tasks_deadline (deadline),
  INDEX idx_tasks_game_status (game_id, status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS task_events (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  task_id INT UNSIGNED NOT NULL,
  actor_profile_id INT UNSIGNED NULL,
  from_status ENUM('To Do', 'Doing', 'Done', 'Approved', 'Blocked', 'Cancelled') NULL,
  to_status ENUM('To Do', 'Doing', 'Done', 'Approved', 'Blocked', 'Cancelled') NULL,
  from_deadline DATE NULL,
  to_deadline DATE NULL,
  note TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_events_task FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE,
  CONSTRAINT fk_events_actor FOREIGN KEY (actor_profile_id) REFERENCES profiles(id) ON DELETE SET NULL,
  INDEX idx_events_task (task_id),
  INDEX idx_events_created_at (created_at)
) ENGINE=InnoDB;
