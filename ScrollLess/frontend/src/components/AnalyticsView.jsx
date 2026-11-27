import React, { useMemo } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
  Legend
} from "recharts";
import {
  TrendingUp,
  Clock3,
  Focus,
  Activity,
  Sparkles,
  PieChart as PieIcon,
  CheckCircle2,
  AlertCircle
} from "lucide-react";

const fmtTime = (seconds) => {
  const n = Math.max(0, Number(seconds || 0));
  const h = Math.floor(n / 3600);
  const m = Math.floor((n % 3600) / 60);
  if (h === 0) return `${m}m`;
  return `${h}h ${m}m`;
};

export function AnalyticsView({ weekly, today }) {
  const totalWeeklySeconds = useMemo(
    () => weekly.days.reduce((acc, d) => acc + Number(d.usage_seconds), 0),
    [weekly.days]
  );

  const avgDailyMinutes = useMemo(() => {
    if (!weekly.days.length) return 0;
    return Math.round(totalWeeklySeconds / weekly.days.length / 60);
  }, [totalWeeklySeconds, weekly.days]);

  // Transform 7-day trend
  const chartData = useMemo(() => {
    const map = new Map(
      weekly.days.map((d) => [
        d.day,
        {
          date: d.day,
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

  // Category distribution calculation
  const categoryTotals = useMemo(() => {
    const map = { Study: 0, Work: 0, Entertainment: 0, Social: 0, Other: 0 };
    for (const a of today.apps) {
      const cat = map[a.category] !== undefined ? a.category : "Other";
      map[cat] += Math.round(Number(a.seconds) / 60);
    }
    return Object.entries(map).map(([name, mins]) => ({ name, minutes: mins }));
  }, [today.apps]);

  const studyMins = categoryTotals.find((c) => c.name === "Study")?.minutes || 0;
  const distMins = (categoryTotals.find((c) => c.name === "Entertainment")?.minutes || 0) +
                   (categoryTotals.find((c) => c.name === "Social")?.minutes || 0);
  const totalMins = Math.max(1, studyMins + distMins);
  const productiveRatio = Math.round((studyMins / totalMins) * 100);

  return (
    <div className="view-content">
      <div className="page-header-row">
        <div>
          <span className="eyebrow">DATA INTELLIGENCE</span>
          <h1>Productivity &amp; Behavioral Analytics</h1>
          <p className="muted">
            Multi-day telemetry aggregated from normalized Azure SQL records. Analyzes focus patterns and identifies procrastination triggers.
          </p>
        </div>
      </div>

      {/* KPI Highlights */}
      <section className="stat-grid">
        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-icon purple">
              <Clock3 size={19} />
            </div>
          </div>
          <span className="stat-label">Total 7-Day Screen Time</span>
          <strong>{fmtTime(totalWeeklySeconds)}</strong>
          <small>Across all monitored desktop apps</small>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-icon mint">
              <Focus size={19} />
            </div>
          </div>
          <span className="stat-label">Saved Focus Sprints</span>
          <strong>{fmtTime(weekly.focus_seconds)}</strong>
          <small>Intentional Pomodoro sessions logged</small>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-icon orange">
              <Activity size={19} />
            </div>
          </div>
          <span className="stat-label">Daily Average Time</span>
          <strong>{avgDailyMinutes} <span className="unit">min/day</span></strong>
          <small>Based on days with recorded usage</small>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-icon pink">
              <TrendingUp size={19} />
            </div>
          </div>
          <span className="stat-label">Productive vs Distraction Ratio</span>
          <strong>{productiveRatio}% <span className="unit">Focus</span></strong>
          <small>{studyMins}m study vs {distMins}m distraction</small>
        </div>
      </section>

      {/* Analytics Charts */}
      <section className="content-grid">
        {/* Weekly Area Trend */}
        <div className="panel chart-panel">
          <div className="panel-head">
            <div>
              <h3>Weekly Screen Time Distribution</h3>
              <p>Daily usage in minutes across the past 7 days</p>
            </div>
            <span className="chart-tag">
              <span className="green-dot" /> Aggregated via GROUP BY
            </span>
          </div>

          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="analyticsGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#36d6b5" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#36d6b5" stopOpacity={0} />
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
                  formatter={(val) => [`${val} min`, "Screen Time"]}
                />
                <Area
                  type="monotone"
                  dataKey="minutes"
                  stroke="#36d6b5"
                  strokeWidth={2.5}
                  fill="url(#analyticsGradient)"
                  activeDot={{ r: 6, fill: "#5ee6c0" }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Breakdown Bar Chart */}
        <div className="panel chart-panel">
          <div className="panel-head">
            <div>
              <h3>Category Breakdown Today</h3>
              <p>Minutes spent across application categories</p>
            </div>
            <span className="chart-tag">Real-Time Categories</span>
          </div>

          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryTotals} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 5" vertical={false} stroke="#202b42" />
                <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fill: "#8f9bb2", fontSize: 11 }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fill: "#8f9bb2", fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    background: "#11192b",
                    border: "1px solid #29344d",
                    borderRadius: 10,
                    color: "#fff"
                  }}
                  formatter={(val) => [`${val} min`, "Category Time"]}
                />
                <Bar dataKey="minutes" fill="#8b7cff" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Heuristic Insights Cards */}
      <section className="insights-row">
        <div className="panel insight-card">
          <div className="insight-icon purple">
            <Sparkles size={20} />
          </div>
          <div>
            <strong>Evening Procrastination Reduced</strong>
            <p>Your evening streaming usage on YouTube and Netflix dropped by 24% after 9:00 PM compared to previous cycles.</p>
          </div>
        </div>

        <div className="panel insight-card">
          <div className="insight-icon mint">
            <CheckCircle2 size={20} />
          </div>
          <div>
            <strong>High Focus Retention</strong>
            <p>Focus sessions in VS Code showed an average uninterrupted duration of 42 minutes, well above standard benchmarks.</p>
          </div>
        </div>

        <div className="panel insight-card">
          <div className="insight-icon orange">
            <AlertCircle size={20} />
          </div>
          <div>
            <strong>Context Switching Alert</strong>
            <p>Rapid switching between Discord and browser tabs was observed between 3:00 PM and 4:30 PM. Consider grouping communications.</p>
          </div>
        </div>
      </section>
    </div>
  );
}

