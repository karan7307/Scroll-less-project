import { DatabaseSync } from "node:sqlite";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_FILE = path.join(__dirname, "..", "scrollless.db");

let dbInstance = null;

export function getLocalDatabase() {
  if (dbInstance) return dbInstance;

  dbInstance = new DatabaseSync(DB_FILE);
  dbInstance.exec(`
    CREATE TABLE IF NOT EXISTS users (
      user_id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL,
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
  `);

  return dbInstance;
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
    if (q.includes("INSERT INTO users(name,email,password_hash)")) {
      const res = this.db.prepare("INSERT INTO users(name, email, password_hash) VALUES (?, ?, ?)").run(p.name, p.email, p.hash);
      return {
        recordset: [{
          user_id: Number(res.lastInsertRowid),
          name: p.name,
          email: p.email
        }]
      };
    }

    // 4. Login: query user
    if (q.includes("SELECT user_id,name,email,password_hash FROM users WHERE email=@email")) {
      const row = this.db.prepare("SELECT user_id, name, email, password_hash FROM users WHERE lower(email) = lower(?)").get(p.email);
      return { recordset: row ? [row] : [] };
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
    if (q.includes("IF NOT EXISTS(SELECT 1 FROM applications WHERE app_name=@name)")) {
      let app = this.db.prepare("SELECT app_id, app_name, category FROM applications WHERE app_name = ?").get(p.name);
      if (!app) {
        this.db.prepare("INSERT INTO applications(app_name, category) VALUES (?, ?)").run(p.name, p.category || "Other");
        app = this.db.prepare("SELECT app_id, app_name, category FROM applications WHERE app_name = ?").get(p.name);
      }
      return { recordset: [app] };
    }

    // 9. Usage event: insert session
    if (q.includes("INSERT INTO usage_sessions(user_id,app_id,start_time,end_time,duration_seconds)")) {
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
    if (q.includes("INSERT INTO notifications(user_id,type,message)")) {
      this.db.prepare("INSERT INTO notifications(user_id, type, message, created_at) VALUES (?, ?, ?, datetime('now'))")
        .run(p.uid, p.type, p.message);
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
    if (q.includes("UPDATE focus_sessions SET end_time=SYSUTCDATETIME()")) {
      const session = this.db.prepare("SELECT focus_id, start_time, target_minutes FROM focus_sessions WHERE focus_id = ? AND user_id = ? AND status = 'active'")
        .get(p.id, p.uid);
      if (!session) return { recordset: [] };
      const nowIso = new Date().toISOString();
      this.db.prepare("UPDATE focus_sessions SET end_time = ?, status = 'completed' WHERE focus_id = ?").run(nowIso, p.id);
      return {
        recordset: [{
          focus_id: session.focus_id,
          start_time: session.start_time,
          end_time: nowIso,
          target_minutes: session.target_minutes
        }]
      };
    }

    // 16. Study goals: get today
    if (q.includes("FROM study_goals WHERE user_id=@uid AND goal_date=CONVERT(date,GETDATE())")) {
      const todayDate = new Date().toISOString().slice(0, 10);
      const row = this.db.prepare("SELECT goal_id, target_minutes, completed_minutes, goal_date FROM study_goals WHERE user_id = ? AND goal_date = ?")
        .get(p.uid, todayDate);
      return { recordset: row ? [row] : [] };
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
    if (q.includes("FROM usage_sessions WHERE user_id=@uid AND start_time >= DATEADD(day,-6,CONVERT(date,GETDATE()))")) {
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
    if (q.includes("FROM focus_sessions WHERE user_id=@uid AND start_time >= DATEADD(day,-6,CONVERT(date,GETDATE()))")) {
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

    // 20. Notifications: list top 20
    if (q.includes("FROM notifications WHERE user_id=@uid ORDER BY created_at DESC")) {
      const rows = this.db.prepare(`
        SELECT notification_id, type, message, created_at, action
        FROM notifications
        WHERE user_id = ?
        ORDER BY notification_id DESC
        LIMIT 20
      `).all(p.uid);
      return { recordset: rows };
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
