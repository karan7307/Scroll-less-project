import React, { useEffect, useLayoutEffect, useState, useMemo, useCallback } from "react";
import {
  Activity,
  LayoutDashboard,
  Timer,
  Target,
  TrendingUp,
  Settings2,
  ShieldCheck,
  LogOut,
  Bell,
  Play,
  Zap,
  Sparkles,
  ChevronRight,
  UserCheck,
  Radio
} from "lucide-react";

import { LandingPage } from "./components/LandingPage.jsx";
import { ThemeSelector } from "./components/ThemeSelector.jsx";
import { Dashboard } from "./components/Dashboard.jsx";
import { UsageDetails } from "./components/UsageDetails.jsx";
import { FocusMode } from "./components/FocusMode.jsx";
import { StudyGoals } from "./components/StudyGoals.jsx";
import { AnalyticsView } from "./components/AnalyticsView.jsx";
import { ReminderSettings } from "./components/ReminderSettings.jsx";
import { CloudSecurityCenter } from "./components/CloudSecurityCenter.jsx";
import { SystemDesignHub } from "./components/SystemDesignHub.jsx";
import { DbmsHub } from "./components/DbmsHub.jsx";
import { Dp900Hub } from "./components/Dp900Hub.jsx";
import { InterventionModal } from "./components/InterventionModal.jsx";
import { ActivitySimulatorModal } from "./components/ActivitySimulatorModal.jsx";
import { playChime, playAlert } from "./sound.js";

const API = import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.DEV ? "http://localhost:4000/api" : "/api");
const DEMO_FEATURES_ENABLED = import.meta.env.VITE_ENABLE_DEMO_FEATURES === "true" ||
  (import.meta.env.DEV && import.meta.env.VITE_ENABLE_DEMO_FEATURES !== "false");
const THEME_STORAGE_KEY = "scrollless_theme";
const isThemePreference = (value) => ["system", "light", "dark"].includes(value);

async function apiRequest(path, options = {}) {
  const token = localStorage.getItem("scrollless_token");
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };

  const res = await fetch(`${API}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || "Request failed");
  }
  return data;
}

export default function App() {
  const [user, setUser] = useState(null);
  const [page, setPage] = useState("Overview");
  const [viewLanding, setViewLanding] = useState(false);
  const [themePreference, setThemePreference] = useState(() => {
    const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
    return isThemePreference(savedTheme) ? savedTheme : "system";
  });
  const [systemTheme, setSystemTheme] = useState(() =>
    window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
  );
  const activeTheme = themePreference === "system" ? systemTheme : themePreference;

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const updateSystemTheme = (event) => setSystemTheme(event.matches ? "dark" : "light");
    mediaQuery.addEventListener("change", updateSystemTheme);
    return () => mediaQuery.removeEventListener("change", updateSystemTheme);
  }, []);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = activeTheme;
    document.documentElement.style.colorScheme = activeTheme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute(
      "content",
      activeTheme === "dark" ? "#070a12" : "#f5f7fb"
    );
    localStorage.setItem(THEME_STORAGE_KEY, themePreference);
  }, [activeTheme, themePreference]);

  // Core Data States
  const [today, setToday] = useState({ apps: [], total_seconds: 0 });
  const [limits, setLimits] = useState([]);
  const [weekly, setWeekly] = useState({ days: [], focus_seconds: 0 });
  const [goal, setGoal] = useState({ target_minutes: 120, completed_minutes: 0, goal_date: "" });
  const [notices, setNotices] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [errorBanner, setErrorBanner] = useState("");

  // Focus Timer States
  const [focus, setFocus] = useState(null);
  const [focusMins, setFocusMins] = useState(25);
  const [remaining, setRemaining] = useState(25 * 60);

  // Modals
  const [activeIntervention, setActiveIntervention] = useState(null);
  const [simulatorOpen, setSimulatorOpen] = useState(false);

  // Restore authenticated session
  useEffect(() => {
    const token = localStorage.getItem("scrollless_token");
    if (!token) return;

    // Load profile
    apiRequest("/auth/me")
      .then((data) => {
        setUser(data);
      })
      .catch(() => {
        // Fallback: decode JWT payload
        try {
          const payload = JSON.parse(atob(token.split(".")[1]));
          setUser({
            id: payload.userId,
            name: payload.name || payload.email?.split("@")[0] || "Scholar",
            email: payload.email,
            role: payload.role || "student"
          });
        } catch {
          localStorage.removeItem("scrollless_token");
        }
      });
  }, []);

  // Load all user data
  const loadData = useCallback(async () => {
    try {
      const [t, l, w, g, n, a] = await Promise.all([
        apiRequest("/usage/today"),
        apiRequest("/limits"),
        apiRequest("/analytics/weekly"),
        apiRequest("/goals"),
        apiRequest("/notifications"),
        apiRequest("/audit-logs").catch(() => [])
      ]);

      setToday(t);
      setLimits(l);
      setWeekly(w);
      setGoal(g);
      setNotices(n);
      setAuditLogs(a);
      setErrorBanner("");
    } catch (err) {
      console.warn("Failed loading telemetry:", err);
      setErrorBanner(err.message);
    }
  }, []);

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user, loadData]);

  // Focus timer countdown effect
  useEffect(() => {
    if (!focus) return;
    const intervalId = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(intervalId);
          playChime();
          // Complete focus session
          if (focus?.focus_id) {
            apiRequest("/focus/end", {
              method: "POST",
              body: JSON.stringify({ focus_id: focus.focus_id })
            }).then(() => loadData());
          }
          setFocus(null);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(intervalId);
  }, [focus, loadData]);

  // Authentication Handlers
  const handleAuth = async (mode, credentials) => {
    const data = await apiRequest(`/auth/${mode}`, {
      method: "POST",
      body: JSON.stringify(credentials)
    });
    localStorage.setItem("scrollless_token", data.token);
    setUser(data.user);
    setViewLanding(false);
    loadData();
  };

  const handleDemoLogin = async () => {
    try {
      const data = await apiRequest("/auth/demo", { method: "POST" });
      localStorage.setItem("scrollless_token", data.token);
      setUser(data.user);
      setViewLanding(false);
      loadData();
    } catch (err) {
      setErrorBanner("Demo login failed: " + err.message);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("scrollless_token");
    setUser(null);
    setToday({ apps: [], total_seconds: 0 });
    setLimits([]);
    setWeekly({ days: [], focus_seconds: 0 });
    setFocus(null);
    setPage("Overview");
  };

  // RBAC Role Switcher
  const handleSwitchRole = async (newRole) => {
    const res = await apiRequest("/auth/role", {
      method: "PUT",
      body: JSON.stringify({ role: newRole })
    });
    if (res.token) {
      localStorage.setItem("scrollless_token", res.token);
    }
    setUser((prev) => ({ ...prev, role: newRole }));
    loadData();
  };

  // Focus Session Controls
  const handleStartFocus = async (minsOverride) => {
    const duration = minsOverride || focusMins;
    try {
      const data = await apiRequest("/focus/start", {
        method: "POST",
        body: JSON.stringify({ duration_minutes: duration })
      });
      setFocus(data);
      setRemaining(duration * 60);
      setPage("Focus Mode");
      setActiveIntervention(null);
    } catch (err) {
      setErrorBanner(err.message);
    }
  };

  const handleEndFocus = async () => {
    try {
      if (focus?.focus_id) {
        await apiRequest("/focus/end", {
          method: "POST",
          body: JSON.stringify({ focus_id: focus.focus_id })
        });
      }
      playChime();
      setFocus(null);
      loadData();
    } catch (err) {
      setErrorBanner(err.message);
    }
  };

  // Limits & Goals Handlers
  const handleSaveLimit = async (appId, limitMinutes) => {
    await apiRequest(`/limits/${appId}`, {
      method: "PUT",
      body: JSON.stringify({ limit_minutes: limitMinutes })
    });
    await loadData();
  };

  const handleSaveGoal = async (targetMinutes) => {
    const res = await apiRequest("/goals/today", {
      method: "PUT",
      body: JSON.stringify({ target_minutes: targetMinutes })
    });
    setGoal(res);
  };

  const handleClearNotifications = async () => {
    await apiRequest("/notifications", { method: "DELETE" });
    setNotices([]);
  };

  // Simulator Handler
  const handleSimulateActivity = async (payload) => {
    const res = await apiRequest("/usage/simulate", {
      method: "POST",
      body: JSON.stringify(payload)
    });

    await loadData();

    if (res.exceeded && res.intervention) {
      playAlert();
      setActiveIntervention(res.intervention);
    }
    return res;
  };

  // GDPR Data Export (JSON Download)
  const handleExportData = async () => {
    const data = await apiRequest("/export/data");
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `scrollless-gdpr-archive-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  // GDPR Account Deletion
  const handleDeleteAccount = async () => {
    await apiRequest("/user/account", { method: "DELETE" });
    handleLogout();
  };

  // Test Smart Alert Trigger
  const handleTriggerTestAlert = () => {
    setActiveIntervention({
      app: "YouTube",
      message: "You have spent 65 minutes on YouTube today (Limit: 45m). Ready for a 25-minute focus session?"
    });
  };

  // Navigation Items
  const navigationItems = [
    { name: "Overview", icon: LayoutDashboard, category: "WORKSPACE" },
    { name: "Usage Details", icon: Activity, category: "WORKSPACE" },
    { name: "Focus Mode", icon: Timer, category: "WORKSPACE", hasActive: Boolean(focus) },
    { name: "Study Goals", icon: Target, category: "WORKSPACE" },
    { name: "Analytics", icon: TrendingUp, category: "WORKSPACE" },
    { name: "Reminder Settings", icon: Settings2, category: "WORKSPACE" }
  ];

  // If not logged in or landing mode requested, show LandingPage
  if (!user || viewLanding) {
    return (
      <LandingPage
        onAuth={handleAuth}
        onDemoLogin={handleDemoLogin}
        demoEnabled={DEMO_FEATURES_ENABLED}
        themePreference={themePreference}
        onThemeChange={setThemePreference}
      />
    );
  }

  return (
    <div className="app-shell">
      {/* Sidebar Navigation */}
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">
            <Activity size={20} />
          </span>
          <div className="brand-title-wrap">
            <span className="brand-name">ScrollLess</span>
            <small className="brand-subtitle">v2.0 Enterprise Cloud</small>
          </div>
        </div>

        {/* User Role Badge */}
        <div className="user-role-strip">
          <span className="role-tag-pill">
            <UserCheck size={12} /> Role: {user.role?.toUpperCase() || "STUDENT"}
          </span>
        </div>

        <nav className="side-nav">
          <div className="nav-group-label">WORKSPACE</div>
          {navigationItems
            .filter((n) => n.category === "WORKSPACE")
            .map(({ name, icon: Icon, hasActive }) => (
              <button
                key={name}
                className={`nav-item ${page === name ? "active" : ""}`}
                onClick={() => setPage(name)}
              >
                <Icon size={17} />
                <span>{name}</span>
                {hasActive && <i className="live-pulse-dot" />}
              </button>
            ))}

        </nav>

        {/* Sidebar Bottom Cards */}
        <div className="sidebar-bottom">
          <div className="side-sim-card">
            <div className="sim-card-header">
              <Zap size={15} className="text-cyan" />
              <strong>Quick Simulator</strong>
            </div>
            <p>Inject real-time sessions to test triggers &amp; Azure SQL.</p>
            <button className="primary-btn compact full-width" onClick={() => setSimulatorOpen(true)}>
              Launch Simulator
            </button>
          </div>

          <div className="user-profile-card">
            <div className="avatar-circle">
              {(user.name || "U").slice(0, 1).toUpperCase()}
            </div>
            <div className="user-text-meta">
              <strong>{user.name || "Scholar"}</strong>
              <small>{user.email}</small>
            </div>
            <button className="icon-btn" title="Sign out" onClick={handleLogout}>
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Workspace Area */}
      <main className="main-viewport">
        {/* Top Navbar */}
        <header className="topbar-modern">
          <div className="breadcrumbs">
            <span className="crumb-root">ScrollLess /</span>
            <strong className="crumb-active">{page}</strong>
          </div>

          <div className="topbar-actions">
            <button
              className="action-pill-btn"
              onClick={() => setSimulatorOpen(true)}
              title="Open Desktop Simulator"
            >
              <Zap size={14} className="text-cyan" /> Simulator
            </button>

            <ThemeSelector value={themePreference} onChange={setThemePreference} />

            <span className="system-status-indicator">
              <span className="green-dot" /> Azure SQL &amp; Security Active
            </span>

            <button
              className="notif-bell-btn"
              onClick={() => setPage("Reminder Settings")}
              title="Notifications"
            >
              <Bell size={17} />
              {notices.length > 0 && <span className="notif-badge-dot" />}
            </button>

            <button
              className="landing-toggle-btn"
              onClick={() => setViewLanding(true)}
              title="View Public Showcase"
            >
              Public Landing ↗
            </button>

            <div className="avatar-small">
              {(user.name || "U").slice(0, 1).toUpperCase()}
            </div>
          </div>
        </header>

        {/* Error Notification Bar */}
        {errorBanner && (
          <div className="error-banner">
            <span>{errorBanner}</span>
            <button onClick={() => setErrorBanner("")}>×</button>
          </div>
        )}

        {/* View Routing */}
        {page === "Overview" && (
          <Dashboard
            user={user}
            today={today}
            weekly={weekly}
            goal={goal}
            limits={limits}
            focus={focus}
            onStartFocus={() => handleStartFocus(25)}
            onNavigate={setPage}
            onOpenSimulator={() => setSimulatorOpen(true)}
          />
        )}

        {page === "Usage Details" && (
          <UsageDetails
            today={today}
            limits={limits}
            onOpenSimulator={() => setSimulatorOpen(true)}
          />
        )}

        {page === "Focus Mode" && (
          <FocusMode
            focus={focus}
            remaining={remaining}
            focusMins={focusMins}
            setFocusMins={setFocusMins}
            onStartFocus={() => handleStartFocus()}
            onEndFocus={handleEndFocus}
          />
        )}

        {page === "Study Goals" && (
          <StudyGoals
            goal={goal}
            onSaveGoal={handleSaveGoal}
          />
        )}

        {page === "Analytics" && (
          <AnalyticsView
            weekly={weekly}
            today={today}
          />
        )}

        {page === "Reminder Settings" && (
          <ReminderSettings
            limits={limits}
            notices={notices}
            onSaveLimit={handleSaveLimit}
            onClearNotifications={handleClearNotifications}
            onTriggerTestAlert={handleTriggerTestAlert}
          />
        )}

        {page === "Cloud Security" && (
          <CloudSecurityCenter
            user={user}
            auditLogs={auditLogs}
            onSwitchRole={handleSwitchRole}
            allowRoleSwitch={DEMO_FEATURES_ENABLED}
            onExportData={handleExportData}
            onDeleteAccount={handleDeleteAccount}
            onRefreshLogs={loadData}
          />
        )}

        {page === "System Design" && (
          <SystemDesignHub />
        )}

        {page === "Database (DBMS)" && (
          <DbmsHub enableQueryConsole={DEMO_FEATURES_ENABLED} />
        )}

        {page === "Azure DP-900" && (
          <Dp900Hub />
        )}

        {/* Footer */}
        <footer className="app-footer">
          <span>© 2026 ScrollLess Smart Screen-Time System</span>
          <span className="footer-spec">
            <ShieldCheck size={14} className="text-emerald" /> Cloud Security • 3NF RDBMS • Azure DP-900 Architecture
          </span>
          <button className="refresh-link" onClick={loadData}>
            Sync Database ↻
          </button>
        </footer>
      </main>

      {/* Procrastination Soft Intervention Modal */}
      <InterventionModal
        intervention={activeIntervention}
        onStartFocus={() => handleStartFocus(25)}
        onRemindLater={() => setActiveIntervention(null)}
        onDismiss={() => setActiveIntervention(null)}
      />

      {/* Interactive Activity Simulator Modal */}
      <ActivitySimulatorModal
        isOpen={simulatorOpen}
        onClose={() => setSimulatorOpen(false)}
        onSimulate={handleSimulateActivity}
        apps={today.apps}
      />
    </div>
  );
}
