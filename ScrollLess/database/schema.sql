-- ScrollLess Azure SQL Database schema
-- Run once in your ScrollLess database.

CREATE TABLE users (
  user_id INT IDENTITY(1,1) PRIMARY KEY,
  name NVARCHAR(120) NOT NULL,
  email NVARCHAR(254) NOT NULL UNIQUE,
  password_hash NVARCHAR(255) NOT NULL,
  role NVARCHAR(30) NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin', 'auditor')),
  created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);

CREATE TABLE applications (
  app_id INT IDENTITY(1,1) PRIMARY KEY,
  app_name NVARCHAR(120) NOT NULL UNIQUE,
  category NVARCHAR(40) NOT NULL DEFAULT 'Other'
);

CREATE TABLE usage_sessions (
  session_id BIGINT IDENTITY(1,1) PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  app_id INT NOT NULL REFERENCES applications(app_id),
  start_time DATETIME2 NOT NULL,
  end_time DATETIME2 NOT NULL,
  duration_seconds INT NOT NULL CHECK (duration_seconds > 0),
  created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);

CREATE TABLE usage_limits (
  limit_id INT IDENTITY(1,1) PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  app_id INT NOT NULL REFERENCES applications(app_id),
  limit_minutes INT NOT NULL CHECK (limit_minutes BETWEEN 1 AND 1440),
  updated_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
  CONSTRAINT UQ_usage_limits_user_app UNIQUE(user_id, app_id)
);

CREATE TABLE notifications (
  notification_id BIGINT IDENTITY(1,1) PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  type NVARCHAR(40) NOT NULL,
  message NVARCHAR(500) NOT NULL,
  created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
  action NVARCHAR(40) NULL
);

CREATE TABLE focus_sessions (
  focus_id INT IDENTITY(1,1) PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  start_time DATETIME2 NOT NULL,
  end_time DATETIME2 NULL,
  target_minutes INT NOT NULL CHECK (target_minutes BETWEEN 1 AND 180),
  status NVARCHAR(20) NOT NULL DEFAULT 'active'
    CHECK (status IN ('active','completed','cancelled'))
);

CREATE TABLE study_goals (
  goal_id INT IDENTITY(1,1) PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  goal_date DATE NOT NULL,
  target_minutes INT NOT NULL CHECK (target_minutes BETWEEN 1 AND 1440),
  completed_minutes INT NOT NULL DEFAULT 0 CHECK (completed_minutes >= 0),
  updated_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
  CONSTRAINT UQ_study_goals_user_date UNIQUE(user_id, goal_date)
);

CREATE TABLE audit_logs (
  log_id BIGINT IDENTITY(1,1) PRIMARY KEY,
  user_id INT NULL REFERENCES users(user_id) ON DELETE SET NULL,
  action NVARCHAR(120) NOT NULL,
  [timestamp] DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
  metadata NVARCHAR(MAX) NULL
);

-- Performance & DP-900 Indexes
CREATE INDEX IX_usage_user_start ON usage_sessions(user_id, start_time);
CREATE INDEX IX_usage_user_app_start ON usage_sessions(user_id, app_id, start_time);
CREATE INDEX IX_focus_user_start ON focus_sessions(user_id, start_time);
CREATE INDEX IX_notifications_user_created ON notifications(user_id, created_at DESC);
CREATE INDEX IX_goals_user_date ON study_goals(user_id, goal_date);
CREATE INDEX IX_audit_user_time ON audit_logs(user_id, [timestamp] DESC);
