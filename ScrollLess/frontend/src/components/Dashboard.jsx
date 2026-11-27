import React, { useMemo } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell
} from "recharts";
import {
  Clock3,
  Focus,
  Target,
  Gauge,
  Play,
  Sparkles,
  BookOpen,
  Activity,
  AlertTriangle,
  Zap,
  ArrowRight,
  TrendingUp,
  ShieldCheck
} from "lucide-react";

const COLORS = ["#8b7cff", "#36d6b5", "#ffb86b", "#ff719a", "#60a5fa", "#a3e635"];

const fmtTime = (seconds) => {
  const n = Math.max(0, Number(seconds || 0));
  const h = Math.floor(n / 3600);
  const m = Math.floor((n % 3600) / 60);
  if (h === 0) return `${m}m`;
  return `${h}h ${m}m`;
};

const fmtMins = (seconds) => `${Math.round(Number(seconds || 0) / 60)} min`;

export function Dashboard({
  user,
  today,
  weekly,
  goal,
  limits,
  focus,
  onStartFocus,
  onNavigate,
  onOpenSimulator
}) {
  const totalMins = Math.round(Number(today.total_seconds || 0) / 60);
  const goalTarget = Number(goal.target_minutes || 120);
  const goalCompleted = Number(goal.completed_minutes || 0);
  const goalPct = Math.min(100, Math.round((goalCompleted / Math.max(1, goalTarget)) * 100));

  // Compute Focus Score (0 - 100)
  const focusScore = useMemo(() => {
    let score = 50;
    // Add points for study goal progress (up to 30 pts)
    score += Math.min(30, Math.round((goalCompleted / Math.max(1, goalTarget)) * 30));
    // Add points for focus sessions this week (up to 20 pts)
    const focusMinsWeek = Math.round(Number(weekly.focus_seconds || 0) / 60);
    score += Math.min(20, Math.round(focusMinsWeek / 10));
    // Deduct points for excessive entertainment/social
    const distractionSeconds = today.apps
      .filter((a) => a.category === "Entertainment" || a.category === "Social")
      .reduce((s, a) => s + Number(a.seconds), 0);
    const distractionMins = Math.round(distractionSeconds / 60);
    if (distractionMins > 90) score -= 20;
    else if (distractionMins > 45) score -= 10;
    return Math.max(10, Math.min(100, score));
  }, [goalCompleted, goalTarget, weekly.focus_seconds, today.apps]);

  // Donut chart data
  const pieData = useMemo(
    () =>
      today.apps
        .map((a) => ({ name: a.app_name, value: Number(a.seconds), category: a.category }))
        .filter((a) => a.value > 0),
    [today]
  );

  // 7-day trend data
  const chartData = useMemo(() => {
    const map = new Map(
      weekly.days.map((d) => [
        d.day,
        {
          day: new Date(d.day + "T12:00:00").toLocaleDateString("en-US", { weekday: "short" }),
          minutes: Math.round(Number(d.usage_seconds) / 60)
        }
      ])
    );
    const arr = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      arr.push(map.get(key) || {
        day: d.toLocaleDateString("en-US", { weekday: "short" }),
        minutes: 0
      });
    }
    return arr;
  }, [weekly]);

  // Check if any app has exceeded its limit today
  const limitMap = useMemo(() => new Map(limits.map((l) => [l.app_id, l.limit_minutes])), [limits]);
  const activeExceededApp = useMemo(() => {
    for (const app of today.apps) {
      const lim = limitMap.get(app.app_id) || 60;
      if (Math.round(Number(app.seconds) / 60) >= lim) {
        return { ...app, limit_minutes: lim };
      }
    }
    return null;
  }, [today.apps, limitMap]);

  return (
    <div className="dashboard-content">
      {/* Welcome Banner */}
      <section className="welcome-banner">
        <div className="welcome-text">
          <div className="eyebrow">DAILY PRODUCTIVITY CHECK-IN</div>
          <h1>
            Welcome back, {user?.name?.split(" ")[0] || "Scholar"} <span className="wave">✦</span>
          </h1>
          <p className="muted">
            Your real-time screen-time telemetry is running. Small intentional sprints build sustainable focus.
          </p>
        </div>

        <div className="welcome-actions">
          <button className="secondary-btn" onClick={onOpenSimulator}>
            <Zap size={16} /> Activity Simulator
          </button>
          <button className="primary-btn" onClick={() => onNavigate("Focus Mode")}>
            <Play size={16} fill="currentColor" /> {focus ? "View Active Focus Sprint" : "Start Focus Session"}
          </button>
        </div>
      </section>

      {/* Procrastination Alert Warning Banner if Exceeded */}
      {activeExceededApp && (
        <section className="active-intervention-banner">
          <div className="alert-content">
            <div className="alert-icon-box">
              <AlertTriangle size={20} />
            </div>
            <div>
              <strong>Procrastination Threshold Triggered</strong>
              <p>
                You have spent <b>{Math.round(activeExceededApp.seconds / 60)} min</b> on{" "}
                <b>{activeExceededApp.app_name}</b> today (Limit: {activeExceededApp.limit_minutes} min).
                Rule Engine recommends initiating a focus sprint.
              </p>
            </div>
          </div>
          <button className="primary-btn compact" onClick={() => onNavigate("Focus Mode")}>
            Start Focus Sprint 🚀
          </button>
        </section>
      )}

      {/* 4 Stat KPI Cards */}
      <section className="stat-grid">
        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-icon purple">
              <Clock3 size={19} />
            </div>
            <span className="stat-chip">Today</span>
          </div>
          <span className="stat-label">Total Screen Time</span>
          <strong>{fmtTime(today.total_seconds)}</strong>
          <small>{totalMins} minutes across {today.apps.length} applications</small>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-icon mint">
              <Focus size={19} />
            </div>
            <span className="stat-chip">7-Day</span>
          </div>
          <span className="stat-label">Focus Sessions Time</span>
          <strong>{fmtTime(weekly.focus_seconds)}</strong>
          <small>Intentional Pomodoro &amp; deep work sprints</small>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-icon orange">
              <Target size={19} />
            </div>
            <span className="stat-chip">{goalPct}% Complete</span>
          </div>
          <span className="stat-label">Today's Study Goal</span>
          <strong>{goalCompleted} / {goalTarget} <span className="unit">min</span></strong>
          <small>{Math.max(0, goalTarget - goalCompleted)} min remaining to hit target</small>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-icon pink">
              <Gauge size={19} />
            </div>
            <span className={`stat-chip ${focusScore >= 70 ? "badge-success" : "badge-warning"}`}>
              {focusScore >= 70 ? "In Flow" : "Procrastination Risk"}
            </span>
          </div>
          <span className="stat-label">Daily Focus Score</span>
          <strong>{focusScore} <span className="unit">/ 100</span></strong>
          <small>Algorithmic ratio of study vs distraction</small>
        </div>
      </section>

      {/* Charts Grid */}
      <section className="content-grid">
        {/* Left: 7-Day Area Chart */}
        <div className="panel chart-panel">
          <div className="panel-head">
            <div>
              <h3>7-Day Screen Time Telemetry</h3>
              <p>Aggregated minutes per day from tracked sessions</p>
            </div>
            <span className="chart-tag">
              <span className="green-dot" /> Azure SQL Indexed
            </span>
          </div>

          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="usageFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#8b7cff" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#8b7cff" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 5" vertical={false} stroke="#202b42" />
                <XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fill: "#8f9bb2", fontSize: 12 }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fill: "#8f9bb2", fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    background: "#11192b",
                    border: "1px solid #29344d",
                    borderRadius: 10,
                    color: "#fff"
                  }}
                  formatter={(val) => [`${val} minutes`, "Screen Time"]}
                />
                <Area
                  type="monotone"
                  dataKey="minutes"
                  stroke="#9a8cff"
                  strokeWidth={2.5}
                  fill="url(#usageFill)"
                  activeDot={{ r: 6, fill: "#b5aaff" }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="chart-footer">
            <span><i className="legend-dot" /> Daily Screen Usage</span>
            <span className="muted">Batched every 60s to reduce DB lock contention</span>
          </div>
        </div>

        {/* Right: Where Time Goes (Donut Chart) */}
        <div className="panel apps-panel">
          <div className="panel-head">
            <div>
              <h3>Where Time Goes</h3>
              <p>Today's top applications by duration</p>
            </div>
            <button className="text-btn" onClick={() => onNavigate("Usage Details")}>
              View Details ↗
            </button>
          </div>

          {pieData.length > 0 ? (
            <>
              <div className="donut-wrap">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData.slice(0, 5)}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={65}
                      outerRadius={92}
                      paddingAngle={4}
                      stroke="none"
                    >
                      {pieData.slice(0, 5).map((d, i) => (
                        <Cell key={d.name} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v) => [fmtMins(v), "Duration"]} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="donut-center">
                  <b>{fmtTime(today.total_seconds)}</b>
                  <span>Total Today</span>
                </div>
              </div>

              <div className="legend-list">
                {pieData.slice(0, 4).map((a, i) => (
                  <div key={a.name}>
                    <span>
                      <i style={{ background: COLORS[i % COLORS.length] }} />
                      {a.name}
                      <span className={`cat-chip cat-${a.category.toLowerCase()}`}>{a.category}</span>
                    </span>
                    <b>{fmtMins(a.value)}</b>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="empty-state">
              <Activity size={28} />
              <b>No App Usage Logged Today</b>
              <span>Run the desktop tracking agent or use the Activity Simulator to inject sessions.</span>
              <button className="primary-btn compact" onClick={onOpenSimulator}>
                Launch Simulator
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Lower Row: Goal & Procrastination Interruption Prompt */}
      <section className="content-grid lower-grid">
        <div className="panel goal-card">
          <div className="panel-head">
            <div>
              <h3>Daily Study Target</h3>
              <p>Keep a promise to your future self</p>
            </div>
            <BookOpen size={20} className="subtle-icon" />
          </div>

          <div className="goal-big">
            <b>{goalCompleted} <small>min</small></b>
            <span>of {goalTarget} min target</span>
          </div>

          <div className="progress">
            <span style={{ width: `${goalPct}%` }} />
          </div>

          <div className="goal-bottom">
            <span>
              {goalPct >= 100
                ? "🎉 Target completed! Outstanding dedication."
                : `${Math.max(0, goalTarget - goalCompleted)} minutes remaining`}
            </span>
            <button className="text-btn" onClick={() => onNavigate("Study Goals")}>
              Adjust Goal ↗
            </button>
          </div>
        </div>

        <div className="panel reminder-panel">
          <div className="reminder-icon">
            <Sparkles size={22} />
          </div>
          <div>
            <h3>Interrupt Procrastination with a Sprint</h3>
            <p>
              When social media or video streaming steals your momentum, initiate a 25-minute Pomodoro focus block
              with ambient noise to reset your attention.
            </p>
            <div className="action-buttons-row">
              <button className="primary-btn compact" onClick={() => onNavigate("Focus Mode")}>
                <Play size={14} fill="currentColor" /> Start 25-Min Sprint
              </button>
              <button className="secondary-btn compact" onClick={onOpenSimulator}>
                <Zap size={14} /> Test Smart Rule Engine
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

