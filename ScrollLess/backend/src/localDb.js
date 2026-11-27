import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_FILE = path.resolve(process.env.SQLITE_DB_PATH || path.join(__dirname, "..", "scrollless.db"));

let dbInstance = null;

export function getLocalDatabase() {
  if (dbInstance) return dbInstance;

  mkdirSync(path.dirname(DB_FILE), { recursive: true });
  dbInstance = new DatabaseSync(DB_FILE);

  // Initialize all relational tables according to Schema & DP-900 Relational Standards
  dbInstance.exec(`
    CREATE TABLE IF NOT EXISTS users (
      user_id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'student',
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS applications (
      app_id INTEGER PRIMARY KEY AUTOINCREMENT,
      app_name TEXT NOT NULL UNIQUE,
      category TEXT NOT NULL DEFAULT 'Other'
    );

    CREATE TABLE IF NOT EXISTS usage_sessions (
      session_id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(user_id),
      app_id INTEGER NOT NULL REFERENCES applications(app_id),
      start_time DATETIME NOT NULL,
      end_time DATETIME NOT NULL,
      duration_seconds INTEGER NOT NULL CHECK (duration_seconds > 0),
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS usage_limits (
      limit_id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(user_id),
      app_id INTEGER NOT NULL REFERENCES applications(app_id),
      limit_minutes INTEGER NOT NULL CHECK (limit_minutes BETWEEN 1 AND 1440),
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_id, app_id)
    );

    CREATE TABLE IF NOT EXISTS notifications (
      notification_id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(user_id),
      type TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      action TEXT NULL
    );

    CREATE TABLE IF NOT EXISTS focus_sessions (
      focus_id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(user_id),
      start_time DATETIME NOT NULL,
      end_time DATETIME NULL,
      target_minutes INTEGER NOT NULL CHECK (target_minutes BETWEEN 1 AND 180),
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','completed','cancelled'))
    );

    CREATE TABLE IF NOT EXISTS study_goals (
      goal_id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(user_id),
      goal_date TEXT NOT NULL,
      target_minutes INTEGER NOT NULL CHECK (target_minutes BETWEEN 1 AND 1440),
      completed_minutes INTEGER NOT NULL DEFAULT 0 CHECK (completed_minutes >= 0),
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_id, goal_date)
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      log_id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NULL REFERENCES users(user_id),
      action TEXT NOT NULL,
      timestamp DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      metadata TEXT NULL
    );

    CREATE INDEX IF NOT EXISTS IX_usage_user_start ON usage_sessions(user_id, start_time);
    CREATE INDEX IF NOT EXISTS IX_focus_user_start ON focus_sessions(user_id, start_time);
    CREATE INDEX IF NOT EXISTS IX_notifications_user_created ON notifications(user_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS IX_audit_user_time ON audit_logs(user_id, timestamp DESC);
  `);

  // Ensure role column exists if existing DB was created without it
  try {
    const cols = dbInstance.prepare("PRAGMA table_info(users)").all();
    if (!cols.some(c => c.name === "role")) {
      dbInstance.exec("ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'student';");
    }
  } catch (err) {
    console.warn("Role column check notice:", err.message);
  }

  // Seed default applications
  const defaultApps = [
    ["Visual Studio Code", "Study"],
    ["Google Chrome", "Work"],
    ["Microsoft Edge", "Work"],
    ["YouTube", "Entertainment"],
    ["Instagram", "Social"],
    ["WhatsApp", "Social"],
    ["Discord", "Social"],
    ["Spotify", "Entertainment"],
    ["Netflix", "Entertainment"],
    ["Notion", "Study"],
    ["ChatGPT / AI Assistant", "Study"],
    ["Terminal / PowerShell", "Study"],
    ["Figma", "Work"]
  ];

  for (const [name, cat] of defaultApps) {
    const existing = dbInstance.prepare("SELECT app_id FROM applications WHERE app_name = ?").get(name);
    if (!existing) {
      dbInstance.prepare("INSERT INTO applications(app_name, category) VALUES (?, ?)").run(name, cat);
    }
  }

  return dbInstance;
}

export function seedDemoData(db, demoUserId) {
  const now = new Date();
  
  // Seed usage limits for demo user
  const appRows = db.prepare("SELECT app_id, app_name FROM applications").all();
  const appMap = new Map(appRows.map(a => [a.app_name, a.app_id]));

  const defaultLimits = [
    ["YouTube", 45],
    ["Instagram", 30],
    ["Netflix", 60],
    ["Discord", 30],
    ["Spotify", 90]
  ];

  for (const [name, limit] of defaultLimits) {
    const appId = appMap.get(name);
    if (appId) {
      db.prepare(`
        INSERT INTO usage_limits(user_id, app_id, limit_minutes, updated_at)
        VALUES (?, ?, ?, datetime('now'))
        ON CONFLICT(user_id, app_id) DO UPDATE SET limit_minutes = excluded.limit_minutes
      `).run(demoUserId, appId, limit);
    }
  }

  // Check if user already has usage sessions
  const sessionCount = db.prepare("SELECT COUNT(*) as count FROM usage_sessions WHERE user_id = ?").get(demoUserId).count;
  if (sessionCount < 10) {
    // Seed 7 days of realistic usage data
    const dayTemplates = [
      // Day 0 (today)
      [
        { app: "Visual Studio Code", duration: 115 * 60, offsetHours: 8 },
        { app: "Google Chrome", duration: 50 * 60, offsetHours: 6 },
        { app: "YouTube", duration: 62 * 60, offsetHours: 4 }, // Exceeds 45m limit!
        { app: "Notion", duration: 40 * 60, offsetHours: 3 },
        { app: "Discord", duration: 25 * 60, offsetHours: 1 }
      ],
      // Day 1 (yesterday)
      [
        { app: "Visual Studio Code", duration: 150 * 60, offsetHours: 32 },
        { app: "Google Chrome", duration: 65 * 60, offsetHours: 30 },
        { app: "YouTube", duration: 40 * 60, offsetHours: 28 },
        { app: "Spotify", duration: 45 * 60, offsetHours: 26 },
        { app: "ChatGPT / AI Assistant", duration: 35 * 60, offsetHours: 24 }
      ],
      // Day 2
      [
        { app: "Visual Studio Code", duration: 95 * 60, offsetHours: 56 },
        { app: "YouTube", duration: 80 * 60, offsetHours: 54 },
        { app: "Instagram", duration: 35 * 60, offsetHours: 52 },
        { app: "Notion", duration: 45 * 60, offsetHours: 50 }
      ],
      // Day 3
      [
        { app: "Visual Studio Code", duration: 180 * 60, offsetHours: 80 },
        { app: "Google Chrome", duration: 75 * 60, offsetHours: 78 },
        { app: "Terminal / PowerShell", duration: 45 * 60, offsetHours: 76 },
        { app: "Discord", duration: 20 * 60, offsetHours: 74 }
      ],
      // Day 4
      [
        { app: "Visual Studio Code", duration: 120 * 60, offsetHours: 104 },
        { app: "Netflix", duration: 90 * 60, offsetHours: 102 },
        { app: "YouTube", duration: 35 * 60, offsetHours: 100 },
        { app: "Figma", duration: 50 * 60, offsetHours: 98 }
      ],
      // Day 5
      [
        { app: "Visual Studio Code", duration: 165 * 60, offsetHours: 128 },
        { app: "Google Chrome", duration: 55 * 60, offsetHours: 126 },
        { app: "Spotify", duration: 60 * 60, offsetHours: 124 },
        { app: "ChatGPT / AI Assistant", duration: 30 * 60, offsetHours: 122 }
      ],
      // Day 6
      [
        { app: "Visual Studio Code", duration: 135 * 60, offsetHours: 152 },
        { app: "YouTube", duration: 65 * 60, offsetHours: 150 },
        { app: "Instagram", duration: 40 * 60, offsetHours: 148 },
        { app: "WhatsApp", duration: 25 * 60, offsetHours: 146 }
      ]
    ];

    for (const day of dayTemplates) {
      for (const item of day) {
        const appId = appMap.get(item.app) || 1;
        const start = new Date(now.getTime() - item.offsetHours * 3600 * 1000);
        const end = new Date(start.getTime() + item.duration * 1000);
        db.prepare(`
          INSERT INTO usage_sessions(user_id, app_id, start_time, end_time, duration_seconds)
          VALUES (?, ?, ?, ?, ?)
        `).run(demoUserId, appId, start.toISOString(), end.toISOString(), item.duration);
      }
    }

    // Seed Focus Sessions
    const focusSamples = [
      { target: 25, duration: 25, offsetH: 5, status: "completed" },
      { target: 50, duration: 48, offsetH: 27, status: "completed" },
      { target: 45, duration: 45, offsetH: 52, status: "completed" },
      { target: 25, duration: 25, offsetH: 76, status: "completed" },
      { target: 30, duration: 30, offsetH: 125, status: "completed" }
    ];

    for (const fs of focusSamples) {
      const start = new Date(now.getTime() - fs.offsetH * 3600 * 1000);
      const end = new Date(start.getTime() + fs.duration * 60 * 1000);
      db.prepare(`
        INSERT INTO focus_sessions(user_id, start_time, end_time, target_minutes, status)
        VALUES (?, ?, ?, ?, ?)
      `).run(demoUserId, start.toISOString(), end.toISOString(), fs.target, fs.status);
    }

    // Seed Study Goals
    for (let i = 0; i < 7; i++) {
      const d = new Date(now.getTime() - i * 24 * 3600 * 1000);
      const dateStr = d.toISOString().slice(0, 10);
      const completed = i === 0 ? 95 : 120 + Math.floor(Math.sin(i) * 30);
      db.prepare(`
        INSERT INTO study_goals(user_id, goal_date, target_minutes, completed_minutes)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(user_id, goal_date) DO UPDATE SET target_minutes = excluded.target_minutes, completed_minutes = excluded.completed_minutes
      `).run(demoUserId, dateStr, 120, completed);
    }

    // Seed Notifications
    const twoHoursAgo = new Date(now.getTime() - 2 * 3600 * 1000).toISOString();
    const oneDayAgo = new Date(now.getTime() - 24 * 3600 * 1000).toISOString();
    db.prepare(`
      INSERT INTO notifications(user_id, type, message, created_at, action)
      VALUES (?, ?, ?, ?, 'offer_focus')
    `).run(demoUserId, "time_limit", "You have spent 62 minutes on YouTube (limit is 45 min). Ready for a 25-minute focus session?", twoHoursAgo);

    db.prepare(`
      INSERT INTO notifications(user_id, type, message, created_at, action)
      VALUES (?, ?, ?, ?, 'goal_reached')
    `).run(demoUserId, "goal_reached", "Congratulations! You completed your daily study target of 120 minutes.", oneDayAgo);

    // Seed Security Audit Logs
    const auditEvents = [
      { action: "AUTH_LOGIN_SUCCESS", meta: "Demo student session established via Web Portal (TLS 1.3)", offsetH: 2 },
      { action: "RULE_ENGINE_EVALUATION", meta: "Procrastination trigger: YouTube exceeded 45m limit; soft intervention generated", offsetH: 2 },
      { action: "FOCUS_SESSION_STARTED", meta: "Focus session started: 25 minutes target duration", offsetH: 5 },
      { action: "FOCUS_SESSION_COMPLETED", meta: "Focus session completed successfully (100% adherence)", offsetH: 4.5 },
      { action: "POLICY_LIMIT_MODIFIED", meta: "Updated daily limit for Instagram to 30 minutes", offsetH: 24 },
      { action: "STUDY_GOAL_UPDATED", meta: "Study goal target set to 120 minutes/day", offsetH: 48 },
      { action: "CLOUD_SECURITY_CHECK", meta: "Zero-Trust posture verified: TLS active, JWT validated, Least Privilege DB active", offsetH: 72 }
    ];

    for (const ae of auditEvents) {
      const ts = new Date(now.getTime() - ae.offsetH * 3600 * 1000).toISOString();
      db.prepare(`
        INSERT INTO audit_logs(user_id, action, timestamp, metadata)
        VALUES (?, ?, ?, ?)
      `).run(demoUserId, ae.action, ts, ae.meta);
    }
  }
}

class LocalRequest {
  constructor(db) {
    this.db = db;
    this.params = {};
  }

  input(name, typeOrValue, maybeValue) {
    const val = maybeValue !== undefined ? maybeValue : typeOrValue;
    this.params[name] = val;
    return this;
  }

  async query(queryString) {
    const p = this.params;
    const q = queryString.trim();

    // 1. Seed applications
    if (q.includes("IF NOT EXISTS (SELECT 1 FROM applications WHERE app_name=@name)")) {
      const existing = this.db.prepare("SELECT app_id FROM applications WHERE app_name = ?").get(p.name);
      if (!existing) {
        this.db.prepare("INSERT INTO applications(app_name, category) VALUES (?, ?)").run(p.name, p.category || "Other");
      }
      return { recordset: [] };
    }

    // 2. Register: check existing email
    if (q.includes("SELECT user_id FROM users WHERE email=@email")) {
      const row = this.db.prepare("SELECT user_id FROM users WHERE lower(email) = lower(?)").get(p.email);
      return { recordset: row ? [row] : [] };
    }

    // 3. Register: insert user
    if (q.includes("INSERT INTO users(name,email,password_hash") || q.includes("INSERT INTO users(name, email, password_hash")) {
      const role = p.role || "student";
      const res = this.db.prepare("INSERT INTO users(name, email, password_hash, role) VALUES (?, ?, ?, ?)").run(p.name, p.email, p.hash, role);
      return {
        recordset: [{
          user_id: Number(res.lastInsertRowid),
          name: p.name,
          email: p.email,
          role: role
        }]
      };
    }

    // 4. Login: query user
    if (q.includes("SELECT user_id,name,email,password_hash") || q.includes("SELECT user_id, name, email, password_hash")) {
      const row = this.db.prepare("SELECT user_id, name, email, password_hash, COALESCE(role, 'student') as role, created_at FROM users WHERE lower(email) = lower(?)").get(p.email);
      return { recordset: row ? [row] : [] };
    }

    // Get current user profile by uid
    if (q.includes("FROM users WHERE user_id=@uid")) {
      const row = this.db.prepare("SELECT user_id, name, email, COALESCE(role, 'student') as role, created_at FROM users WHERE user_id = ?").get(p.uid);
      return { recordset: row ? [row] : [] };
    }

    // Update user role
    if (q.includes("UPDATE users SET role=@role WHERE user_id=@uid")) {
      this.db.prepare("UPDATE users SET role = ? WHERE user_id = ?").run(p.role, p.uid);
      return { recordset: [] };
    }

    // Delete user account & cascade
    if (q.includes("DELETE FROM users WHERE user_id=@uid")) {
      this.db.prepare("DELETE FROM notifications WHERE user_id = ?").run(p.uid);
      this.db.prepare("DELETE FROM focus_sessions WHERE user_id = ?").run(p.uid);
      this.db.prepare("DELETE FROM study_goals WHERE user_id = ?").run(p.uid);
      this.db.prepare("DELETE FROM usage_limits WHERE user_id = ?").run(p.uid);
      this.db.prepare("DELETE FROM usage_sessions WHERE user_id = ?").run(p.uid);
      this.db.prepare("DELETE FROM audit_logs WHERE user_id = ?").run(p.uid);
      this.db.prepare("DELETE FROM users WHERE user_id = ?").run(p.uid);
      return { recordset: [] };
    }

    // 5. List applications
    if (q.includes("FROM applications ORDER BY app_name") && !q.includes("usage_limits")) {
      const rows = this.db.prepare("SELECT app_id, app_name, category FROM applications ORDER BY app_name").all();
      return { recordset: rows };
    }

    // 6. Get usage limits
    if (q.includes("FROM applications a LEFT JOIN usage_limits l ON l.app_id=a.app_id AND l.user_id=@uid")) {
      const rows = this.db.prepare(`
        SELECT a.app_id, a.app_name, a.category, COALESCE(l.limit_minutes, 60) AS limit_minutes
        FROM applications a
        LEFT JOIN usage_limits l ON l.app_id = a.app_id AND l.user_id = ?
        ORDER BY a.app_name
      `).all(p.uid);
      return { recordset: rows };
    }

    // 7. Update usage limit (MERGE)
    if (q.includes("MERGE usage_limits AS target")) {
      this.db.prepare(`
        INSERT INTO usage_limits(user_id, app_id, limit_minutes, updated_at)
        VALUES (?, ?, ?, datetime('now'))
        ON CONFLICT(user_id, app_id) DO UPDATE SET limit_minutes = excluded.limit_minutes, updated_at = datetime('now')
      `).run(p.uid, p.appId, p.limit);
      return { recordset: [] };
    }

    // 8. Usage event: ensure application exists & return it
    if (q.includes("IF NOT EXISTS(SELECT 1 FROM applications WHERE app_name=@name)") || q.includes("IF NOT EXISTS (SELECT 1 FROM applications WHERE app_name=@name)")) {
      let app = this.db.prepare("SELECT app_id, app_name, category FROM applications WHERE app_name = ?").get(p.name);
      if (!app) {
        this.db.prepare("INSERT INTO applications(app_name, category) VALUES (?, ?)").run(p.name, p.category || "Other");
        app = this.db.prepare("SELECT app_id, app_name, category FROM applications WHERE app_name = ?").get(p.name);
      }
      return { recordset: [app] };
    }

    // 9. Usage event: insert session
    if (q.includes("INSERT INTO usage_sessions(user_id,app_id,start_time,end_time,duration_seconds)") || q.includes("INSERT INTO usage_sessions(user_id, app_id, start_time, end_time, duration_seconds)")) {
      const startIso = p.start instanceof Date ? p.start.toISOString() : String(p.start);
      const endIso = p.end instanceof Date ? p.end.toISOString() : String(p.end);
      this.db.prepare(`
        INSERT INTO usage_sessions(user_id, app_id, start_time, end_time, duration_seconds)
        VALUES (?, ?, ?, ?, ?)
      `).run(p.uid, p.appId, startIso, endIso, p.duration);
      return { recordset: [] };
    }

    // 10. Usage event: get single app limit
    if (q.includes("SELECT limit_minutes FROM usage_limits WHERE user_id=@uid AND app_id=@appId")) {
      const row = this.db.prepare("SELECT limit_minutes FROM usage_limits WHERE user_id = ? AND app_id = ?").get(p.uid, p.appId);
      return { recordset: row ? [row] : [] };
    }

    // 11. Usage event: get today's seconds for app
    if (q.includes("SELECT COALESCE(SUM(duration_seconds),0) AS seconds FROM usage_sessions") && q.includes("app_id=@appId")) {
      const todayDate = new Date().toISOString().slice(0, 10);
      const row = this.db.prepare(`
        SELECT COALESCE(SUM(duration_seconds), 0) AS seconds
        FROM usage_sessions
        WHERE user_id = ? AND app_id = ? AND substr(start_time, 1, 10) = ?
      `).get(p.uid, p.appId, todayDate);
      return { recordset: [row || { seconds: 0 }] };
    }

    // 12. Notification: insert
    if (q.includes("INSERT INTO notifications(user_id,type,message)") || q.includes("INSERT INTO notifications(user_id, type, message)")) {
      const action = p.action || null;
      this.db.prepare("INSERT INTO notifications(user_id, type, message, action, created_at) VALUES (?, ?, ?, ?, datetime('now'))")
        .run(p.uid, p.type, p.message, action);
      return { recordset: [] };
    }

    // 13. Usage today: all apps
    if (q.includes("FROM usage_sessions u JOIN applications a ON a.app_id=u.app_id") && q.includes("GROUP BY a.app_id,a.app_name,a.category")) {
      const todayDate = new Date().toISOString().slice(0, 10);
      const rows = this.db.prepare(`
        SELECT a.app_id, a.app_name, a.category, SUM(u.duration_seconds) AS seconds
        FROM usage_sessions u
        JOIN applications a ON a.app_id = u.app_id
        WHERE u.user_id = ? AND substr(u.start_time, 1, 10) = ?
        GROUP BY a.app_id, a.app_name, a.category
        ORDER BY seconds DESC
      `).all(p.uid, todayDate);
      return { recordset: rows };
    }

    // 14. Focus: start
    if (q.includes("INSERT INTO focus_sessions(user_id,start_time,target_minutes,status)")) {
      const nowIso = new Date().toISOString();
      const res = this.db.prepare("INSERT INTO focus_sessions(user_id, start_time, target_minutes, status) VALUES (?, ?, ?, 'active')")
        .run(p.uid, nowIso, p.minutes);
      return {
        recordset: [{
          focus_id: Number(res.lastInsertRowid),
          start_time: nowIso,
          target_minutes: p.minutes
        }]
      };
    }

    // 15. Focus: end
    if (q.includes("UPDATE focus_sessions SET end_time=SYSUTCDATETIME()") || q.includes("UPDATE focus_sessions SET end_time")) {
      const session = this.db.prepare("SELECT focus_id, start_time, target_minutes FROM focus_sessions WHERE focus_id = ? AND user_id = ? AND status = 'active'")
        .get(p.id, p.uid);
      if (!session) return { recordset: [] };
      const nowIso = new Date().toISOString();
      this.db.prepare("UPDATE focus_sessions SET end_time = ?, status = 'completed' WHERE focus_id = ?").run(nowIso, p.id);
      
      // Also update today's study goal completed minutes!
      const st = new Date(session.start_time).getTime();
      const et = new Date(nowIso).getTime();
      const completedMins = Math.max(1, Math.round((et - st) / 60000));
      const todayDate = new Date().toISOString().slice(0, 10);
      
      this.db.prepare(`
        INSERT INTO study_goals(user_id, goal_date, target_minutes, completed_minutes, updated_at)
        VALUES (?, ?, 120, ?, datetime('now'))
        ON CONFLICT(user_id, goal_date) DO UPDATE SET completed_minutes = completed_minutes + excluded.completed_minutes, updated_at = datetime('now')
      `).run(p.uid, todayDate, completedMins);

      return {
        recordset: [{
          focus_id: session.focus_id,
          start_time: session.start_time,
          end_time: nowIso,
          target_minutes: session.target_minutes,
          completed_minutes: completedMins
        }]
      };
    }

    // 16. Study goals: get today
    if (q.includes("FROM study_goals WHERE user_id=@uid AND goal_date=CONVERT(date,GETDATE())") || q.includes("FROM study_goals WHERE user_id=@uid")) {
      const todayDate = new Date().toISOString().slice(0, 10);
      let row = this.db.prepare("SELECT goal_id, target_minutes, completed_minutes, goal_date FROM study_goals WHERE user_id = ? AND goal_date = ?")
        .get(p.uid, todayDate);
      if (!row) {
        row = { goal_id: 0, target_minutes: 120, completed_minutes: 0, goal_date: todayDate };
      }
      return { recordset: [row] };
    }

    // 17. Study goals: update today (MERGE)
    if (q.includes("MERGE study_goals AS t")) {
      const todayDate = new Date().toISOString().slice(0, 10);
      this.db.prepare(`
        INSERT INTO study_goals(user_id, goal_date, target_minutes, completed_minutes, updated_at)
        VALUES (?, ?, ?, 0, datetime('now'))
        ON CONFLICT(user_id, goal_date) DO UPDATE SET target_minutes = excluded.target_minutes, updated_at = datetime('now')
      `).run(p.uid, todayDate, p.target);
      const row = this.db.prepare("SELECT goal_id, target_minutes, completed_minutes, goal_date FROM study_goals WHERE user_id = ? AND goal_date = ?")
        .get(p.uid, todayDate);
      return { recordset: [row] };
    }

    // 18. Analytics: weekly usage days
    if (q.includes("FROM usage_sessions WHERE user_id=@uid AND start_time >= DATEADD(day,-6,CONVERT(date,GETDATE()))") || q.includes("FROM usage_sessions WHERE user_id=@uid")) {
      const sixDaysAgo = new Date(Date.now() - 6 * 24 * 3600 * 1000).toISOString().slice(0, 10);
      const rows = this.db.prepare(`
        SELECT substr(start_time, 1, 10) AS day, SUM(duration_seconds) AS usage_seconds
        FROM usage_sessions
        WHERE user_id = ? AND substr(start_time, 1, 10) >= ?
        GROUP BY substr(start_time, 1, 10)
        ORDER BY substr(start_time, 1, 10)
      `).all(p.uid, sixDaysAgo);
      return { recordset: rows };
    }

    // 19. Analytics: weekly focus seconds
    if (q.includes("FROM focus_sessions WHERE user_id=@uid AND start_time >= DATEADD(day,-6,CONVERT(date,GETDATE()))") || q.includes("FROM focus_sessions WHERE user_id=@uid")) {
      const sixDaysAgo = new Date(Date.now() - 6 * 24 * 3600 * 1000).toISOString().slice(0, 10);
      const sessions = this.db.prepare(`
        SELECT start_time, end_time FROM focus_sessions
        WHERE user_id = ? AND substr(start_time, 1, 10) >= ?
      `).all(p.uid, sixDaysAgo);
      let totalFocusSeconds = 0;
      for (const s of sessions) {
        const st = new Date(s.start_time).getTime();
        const et = s.end_time ? new Date(s.end_time).getTime() : Date.now();
        totalFocusSeconds += Math.max(0, Math.round((et - st) / 1000));
      }
      return { recordset: [{ focus_seconds: totalFocusSeconds }] };
    }

    // 20. Notifications: list
    if (q.includes("FROM notifications WHERE user_id=@uid ORDER BY created_at DESC") || q.includes("FROM notifications WHERE user_id=@uid")) {
      const rows = this.db.prepare(`
        SELECT notification_id, type, message, created_at, action
        FROM notifications
        WHERE user_id = ?
        ORDER BY notification_id DESC
        LIMIT 30
      `).all(p.uid);
      return { recordset: rows };
    }

    // Clear notifications
    if (q.includes("DELETE FROM notifications WHERE user_id=@uid")) {
      this.db.prepare("DELETE FROM notifications WHERE user_id = ?").run(p.uid);
      return { recordset: [] };
    }

    // 21. Audit logs: list
    if (q.includes("FROM audit_logs WHERE user_id=@uid") || q.includes("FROM audit_logs")) {
      let rows;
      if (p.uid) {
        rows = this.db.prepare(`
          SELECT log_id, user_id, action, timestamp, metadata
          FROM audit_logs
          WHERE user_id = ? OR user_id IS NULL
          ORDER BY log_id DESC
          LIMIT 50
        `).all(p.uid);
      } else {
        rows = this.db.prepare(`
          SELECT log_id, user_id, action, timestamp, metadata
          FROM audit_logs
          ORDER BY log_id DESC
          LIMIT 50
        `).all();
      }
      return { recordset: rows };
    }

    // 22. Audit logs: insert
    if (q.includes("INSERT INTO audit_logs(user_id,action,metadata)") || q.includes("INSERT INTO audit_logs(user_id, action, metadata)")) {
      const uid = p.uid || null;
      const ts = new Date().toISOString();
      this.db.prepare("INSERT INTO audit_logs(user_id, action, timestamp, metadata) VALUES (?, ?, ?, ?)")
        .run(uid, p.action, ts, p.meta || p.metadata || null);
      return { recordset: [] };
    }

    // 23. Safe arbitrary SELECT for the interactive DBMS query console
    if (q.toUpperCase().startsWith("SELECT") && !q.toUpperCase().includes("DROP") && !q.toUpperCase().includes("DELETE")) {
      try {
        const stmt = this.db.prepare(q);
        const rows = stmt.all();
        return { recordset: rows };
      } catch (err) {
        console.warn("Arbitrary query execution error:", err.message);
        throw err;
      }
    }

    console.warn("Unmatched SQLite fallback query:", q);
    return { recordset: [] };
  }
}

export class LocalPool {
  constructor() {
    this.db = getLocalDatabase();
  }

  request() {
    return new LocalRequest(this.db);
  }
}

let localPoolInstance = null;
export function getLocalPool() {
  if (!localPoolInstance) {
    localPoolInstance = new LocalPool();
  }
  return localPoolInstance;
}
