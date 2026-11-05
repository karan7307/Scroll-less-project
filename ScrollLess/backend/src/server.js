import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { getPool, sql } from "./db.js";
import { requireAuth } from "./middleware.js";

const app = express();
app.use(helmet());
app.use(cors({ origin: (process.env.CORS_ORIGIN || "http://localhost:5173").split(",").map(x => x.trim()) }));
app.use(express.json({ limit: "100kb" }));
app.use("/api/auth", rateLimit({ windowMs: 15 * 60 * 1000, limit: 60 }));
app.use("/api", (req, res, next) => {
  if (req.path === "/health" || req.path.startsWith("/auth/")) return next();
  return requireAuth(req, res, next);
});

const asyncRoute = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const validEmail = email => typeof email === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
const tokenFor = user => jwt.sign({ userId: user.user_id, email: user.email }, process.env.JWT_SECRET, { expiresIn: "7d" });

async function seedApps(pool) {
  const apps = [
    ["Google Chrome","Work"],["Microsoft Edge","Work"],["Visual Studio Code","Study"],
    ["YouTube","Entertainment"],["Instagram","Social"],["WhatsApp","Social"],
    ["Discord","Social"],["Spotify","Entertainment"],["Netflix","Entertainment"]
  ];
  for (const [name, category] of apps) {
    await pool.request().input("name", sql.NVarChar(120), name).input("category", sql.NVarChar(40), category)
      .query(`IF NOT EXISTS (SELECT 1 FROM applications WHERE app_name=@name)
              INSERT INTO applications(app_name, category) VALUES(@name,@category);`);
  }
}
async function init() {
  try { const pool = await getPool(); await seedApps(pool); console.log("Azure SQL connected; common apps checked."); }
  catch (e) { console.error("Startup database check failed:", e.message); }
}
init();

app.get("/api/health", (req, res) => res.json({ status: "ok", service: "ScrollLess API" }));

app.post("/api/auth/register", asyncRoute(async (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name?.trim() || !validEmail(email) || typeof password !== "string" || password.length < 8) {
    return res.status(400).json({ error: "Enter a name, valid email, and password of at least 8 characters." });
  }
  const pool = await getPool();
  const existing = await pool.request().input("email", sql.NVarChar(254), email.toLowerCase()).query("SELECT user_id FROM users WHERE email=@email");
  if (existing.recordset.length) return res.status(409).json({ error: "An account with this email already exists." });
  const hash = await bcrypt.hash(password, 12);
  const result = await pool.request()
    .input("name", sql.NVarChar(120), name.trim())
    .input("email", sql.NVarChar(254), email.toLowerCase())
    .input("hash", sql.NVarChar(255), hash)
    .query("INSERT INTO users(name,email,password_hash) OUTPUT INSERTED.user_id,INSERTED.name,INSERTED.email VALUES(@name,@email,@hash)");
  const user = result.recordset[0];
  res.status(201).json({ token: tokenFor(user), user: { id: user.user_id, name: user.name, email: user.email } });
}));

app.post("/api/auth/login", asyncRoute(async (req, res) => {
  const { email, password } = req.body || {};
  if (!validEmail(email) || typeof password !== "string") return res.status(400).json({ error: "Enter a valid email and password." });
  const pool = await getPool();
  const result = await pool.request().input("email", sql.NVarChar(254), email.toLowerCase())
    .query("SELECT user_id,name,email,password_hash FROM users WHERE email=@email");
  const user = result.recordset[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash))) return res.status(401).json({ error: "Email or password is incorrect." });
  res.json({ token: tokenFor(user), user: { id: user.user_id, name: user.name, email: user.email } });
}));

app.get("/api/apps", asyncRoute(async (req, res) => {
  const pool = await getPool();
  const result = await pool.request().query("SELECT app_id,app_name,category FROM applications ORDER BY app_name");
  res.json(result.recordset);
}));

app.get("/api/limits", asyncRoute(async (req, res) => {
  const pool = await getPool();
  const result = await pool.request().input("uid", sql.Int, req.user.userId).query(`
    SELECT a.app_id,a.app_name,a.category,COALESCE(l.limit_minutes,60) AS limit_minutes
    FROM applications a LEFT JOIN usage_limits l ON l.app_id=a.app_id AND l.user_id=@uid
    ORDER BY a.app_name`);
  res.json(result.recordset);
}));

app.put("/api/limits/:appId", asyncRoute(async (req, res) => {
  const appId = Number(req.params.appId), limit = Number(req.body?.limit_minutes);
  if (!Number.isInteger(appId) || !Number.isInteger(limit) || limit < 1 || limit > 1440) return res.status(400).json({ error: "App ID and limit (1–1440 minutes) are required." });
  const pool = await getPool();
  await pool.request().input("uid", sql.Int, req.user.userId).input("appId", sql.Int, appId).input("limit", sql.Int, limit).query(`
    MERGE usage_limits AS target USING (SELECT @uid AS user_id,@appId AS app_id) AS src
    ON target.user_id=src.user_id AND target.app_id=src.app_id
    WHEN MATCHED THEN UPDATE SET limit_minutes=@limit,updated_at=SYSUTCDATETIME()
    WHEN NOT MATCHED THEN INSERT(user_id,app_id,limit_minutes) VALUES(@uid,@appId,@limit);`);
  res.json({ app_id: appId, limit_minutes: limit });
}));

app.post("/api/usage/events", asyncRoute(async (req, res) => {
  const { app_name, category = "Other", duration_seconds, started_at } = req.body || {};
  const duration = Number(duration_seconds);
  if (typeof app_name !== "string" || !app_name.trim() || !Number.isFinite(duration) || duration <= 0 || duration > 3600) {
    return res.status(400).json({ error: "Provide app_name and duration_seconds between 1 and 3600." });
  }
  const pool = await getPool();
  const appResult = await pool.request().input("name", sql.NVarChar(120), app_name.trim().slice(0,120))
    .input("category", sql.NVarChar(40), String(category).slice(0,40))
    .query(`IF NOT EXISTS(SELECT 1 FROM applications WHERE app_name=@name)
              INSERT INTO applications(app_name,category) VALUES(@name,@category);
            SELECT app_id,app_name,category FROM applications WHERE app_name=@name;`);
  const application = appResult.recordset[0];
  const start = started_at && !Number.isNaN(Date.parse(started_at)) ? new Date(started_at) : new Date(Date.now() - duration * 1000);
  const end = new Date(start.getTime() + duration * 1000);
  await pool.request().input("uid", sql.Int, req.user.userId).input("appId", sql.Int, application.app_id)
    .input("start", sql.DateTime2, start).input("end", sql.DateTime2, end).input("duration", sql.Int, Math.round(duration))
    .query(`INSERT INTO usage_sessions(user_id,app_id,start_time,end_time,duration_seconds)
            VALUES(@uid,@appId,@start,@end,@duration)`);
  const limitResult = await pool.request().input("uid", sql.Int, req.user.userId).input("appId", sql.Int, application.app_id)
    .query("SELECT limit_minutes FROM usage_limits WHERE user_id=@uid AND app_id=@appId");
  const limitMinutes = limitResult.recordset[0]?.limit_minutes ?? 60;
  const todayResult = await pool.request().input("uid", sql.Int, req.user.userId).input("appId", sql.Int, application.app_id)
    .query(`SELECT COALESCE(SUM(duration_seconds),0) AS seconds FROM usage_sessions
            WHERE user_id=@uid AND app_id=@appId AND start_time >= CONVERT(date,GETDATE())`);
  const todaySeconds = todayResult.recordset[0].seconds;
  const exceeded = todaySeconds >= limitMinutes * 60;
  if (exceeded) {
    await pool.request().input("uid", sql.Int, req.user.userId).input("type", sql.NVarChar(40), "time_limit")
      .input("message", sql.NVarChar(500), `You have spent ${Math.round(todaySeconds/60)} minutes in ${application.app_name}. Consider starting a focus session.`)
      .query("INSERT INTO notifications(user_id,type,message) VALUES(@uid,@type,@message)");
  }
  res.status(201).json({ recorded: true, app: application.app_name, today_seconds: todaySeconds, limit_minutes: limitMinutes, exceeded });
}));

app.get("/api/usage/today", asyncRoute(async (req, res) => {
  const pool = await getPool();
  const result = await pool.request().input("uid", sql.Int, req.user.userId).query(`
    SELECT a.app_id,a.app_name,a.category,SUM(u.duration_seconds) AS seconds
    FROM usage_sessions u JOIN applications a ON a.app_id=u.app_id
    WHERE u.user_id=@uid AND u.start_time >= CONVERT(date,GETDATE())
    GROUP BY a.app_id,a.app_name,a.category ORDER BY seconds DESC`);
  const total = result.recordset.reduce((n, x) => n + Number(x.seconds), 0);
  res.json({ total_seconds: total, apps: result.recordset });
}));

app.post("/api/focus/start", asyncRoute(async (req, res) => {
  const minutes = Number(req.body?.duration_minutes ?? 25);
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 180) return res.status(400).json({ error: "Focus duration must be 1–180 minutes." });
  const pool = await getPool();
  const result = await pool.request().input("uid", sql.Int, req.user.userId).input("minutes", sql.Int, minutes)
    .query("INSERT INTO focus_sessions(user_id,start_time,target_minutes,status) OUTPUT INSERTED.focus_id,INSERTED.start_time,INSERTED.target_minutes VALUES(@uid,SYSUTCDATETIME(),@minutes,'active')");
  res.status(201).json(result.recordset[0]);
}));

app.post("/api/focus/end", asyncRoute(async (req, res) => {
  const focusId = Number(req.body?.focus_id);
  if (!Number.isInteger(focusId)) return res.status(400).json({ error: "focus_id is required." });
  const pool = await getPool();
  const result = await pool.request().input("uid", sql.Int, req.user.userId).input("id", sql.Int, focusId)
    .query(`UPDATE focus_sessions SET end_time=SYSUTCDATETIME(),status='completed'
            OUTPUT INSERTED.focus_id,INSERTED.start_time,INSERTED.end_time,INSERTED.target_minutes
            WHERE focus_id=@id AND user_id=@uid AND status='active'`);
  if (!result.recordset.length) return res.status(404).json({ error: "Active focus session not found." });
  res.json(result.recordset[0]);
}));

app.get("/api/goals", asyncRoute(async (req, res) => {
  const pool = await getPool();
  const result = await pool.request().input("uid", sql.Int, req.user.userId).query(`
    SELECT TOP 1 goal_id,target_minutes,completed_minutes,goal_date
    FROM study_goals WHERE user_id=@uid AND goal_date=CONVERT(date,GETDATE())`);
  res.json(result.recordset[0] || { target_minutes: 120, completed_minutes: 0, goal_date: new Date().toISOString().slice(0,10) });
}));

app.put("/api/goals/today", asyncRoute(async (req, res) => {
  const target = Number(req.body?.target_minutes);
  if (!Number.isInteger(target) || target < 1 || target > 1440) return res.status(400).json({ error: "target_minutes must be 1–1440." });
  const pool = await getPool();
  const result = await pool.request().input("uid", sql.Int, req.user.userId).input("target", sql.Int, target).query(`
    MERGE study_goals AS t USING (SELECT @uid AS user_id,CONVERT(date,GETDATE()) AS goal_date) AS s
    ON t.user_id=s.user_id AND t.goal_date=s.goal_date
    WHEN MATCHED THEN UPDATE SET target_minutes=@target,updated_at=SYSUTCDATETIME()
    WHEN NOT MATCHED THEN INSERT(user_id,goal_date,target_minutes,completed_minutes) VALUES(@uid,s.goal_date,@target,0)
    OUTPUT INSERTED.goal_id,INSERTED.target_minutes,INSERTED.completed_minutes,INSERTED.goal_date;`);
  res.json(result.recordset[0]);
}));

app.get("/api/analytics/weekly", asyncRoute(async (req, res) => {
  const pool = await getPool();
  const result = await pool.request().input("uid", sql.Int, req.user.userId).query(`
    SELECT CONVERT(varchar(10),CAST(start_time AS date),23) AS day,
           SUM(duration_seconds) AS usage_seconds
    FROM usage_sessions WHERE user_id=@uid AND start_time >= DATEADD(day,-6,CONVERT(date,GETDATE()))
    GROUP BY CAST(start_time AS date) ORDER BY CAST(start_time AS date)`);
  const focus = await pool.request().input("uid", sql.Int, req.user.userId).query(`
    SELECT COALESCE(SUM(DATEDIFF(second,start_time,COALESCE(end_time,SYSUTCDATETIME()))),0) AS focus_seconds
    FROM focus_sessions WHERE user_id=@uid AND start_time >= DATEADD(day,-6,CONVERT(date,GETDATE()))`);
  res.json({ days: result.recordset, focus_seconds: focus.recordset[0].focus_seconds });
}));

app.get("/api/notifications", asyncRoute(async (req, res) => {
  const pool = await getPool();
  const result = await pool.request().input("uid", sql.Int, req.user.userId).query(`
    SELECT TOP 20 notification_id,type,message,created_at,action
    FROM notifications WHERE user_id=@uid ORDER BY created_at DESC`);
  res.json(result.recordset);
}));

app.use((err, req, res, next) => {
  console.error(err);
  const message = process.env.NODE_ENV === "production" ? "Internal server error." : err.message;
  res.status(500).json({ error: message });
});

const port = Number(process.env.PORT || 4000);
app.listen(port, () => console.log(`ScrollLess API listening on http://localhost:${port}`));
