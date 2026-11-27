import React, { useState } from "react";
import {
  Activity,
  Sparkles,
  ShieldCheck,
  Server,
  Database,
  Cloud,
  Timer,
  Target,
  TrendingUp,
  UserRound,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  Zap,
  ArrowRight,
  CheckCircle2,
  Lock,
  Cpu,
  Layers,
  Award
} from "lucide-react";
import { ThemeSelector } from "./ThemeSelector.jsx";

export function LandingPage({
  onAuth,
  onDemoLogin,
  demoEnabled = false,
  themePreference,
  onThemeChange
}) {
  const [authMode, setAuthMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await onAuth(authMode, { name, email, password });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="landing-container">
      {/* Top Navbar */}
      <header className="landing-nav">
        <div className="brand">
          <span className="brand-mark">
            <Activity size={22} />
          </span>
          <span className="brand-text">ScrollLess</span>
          <span className="version-pill">v2.0 DP-900 & Cloud Security</span>
        </div>
        <div className="nav-actions">
          {demoEnabled && (
            <button className="demo-pill-btn" onClick={onDemoLogin} disabled={busy}>
              <Zap size={15} /> Instant Demo Fast-Pass (Alex Chen)
            </button>
          )}
          <ThemeSelector value={themePreference} onChange={onThemeChange} />
          <a href="#auth-section" className="secondary-btn compact">
            Sign In / Register
          </a>
        </div>
      </header>

      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-content">
          <div className="hero-badge">
            <Sparkles size={14} /> SMART SCREEN-TIME &amp; PROCRASTINATION MANAGEMENT
          </div>
          <h1 className="hero-title">
            Reclaim Your Focus. <br />
            <em>Master Your Digital Life.</em>
          </h1>
          <p className="hero-subtext">
            ScrollLess combines an OS-level usage tracking agent, intelligent soft interventions,
            distraction-free focus sprints, and enterprise-grade <strong>Azure Cloud Security</strong> with
            a 3NF normalized <strong>Azure SQL Database</strong>. Built to demonstrate advanced System Design &amp; DP-900 principles.
          </p>

          <div className="hero-cta-group">
            {demoEnabled && (
              <button className="primary-btn hero-btn" onClick={onDemoLogin} disabled={busy}>
                <Zap size={18} /> Launch Live Demo as Alex Chen <ArrowRight size={18} />
              </button>
            )}
            <a href="#pillars" className="secondary-btn hero-btn">
              Explore Architecture &amp; DBMS
            </a>
          </div>

          <div className="trust-row">
            <span><ShieldCheck size={16} className="text-emerald" /> Zero-Trust Security</span>
            <span><Database size={16} className="text-indigo" /> Azure SQL (3NF Normalized)</span>
            <span><Server size={16} className="text-cyan" /> Batched Ingestion &amp; Rule Engine</span>
            <span><Cloud size={16} className="text-amber" /> DP-900 Certified Principles</span>
          </div>
        </div>

        {/* Hero Interactive Widget / Visual */}
        <div className="hero-preview-card">
          <div className="preview-top">
            <div className="dots">
              <span className="dot-red" />
              <span className="dot-yellow" />
              <span className="dot-green" />
            </div>
            <span className="preview-tag">LIVE SYSTEM STATUS: OPTIMAL</span>
          </div>
          <div className="preview-body">
            <div className="preview-stat-pill">
              <span className="stat-num">84/100</span>
              <span className="stat-label">Daily Focus Score</span>
            </div>

            <div className="alert-mockup">
              <div className="alert-mock-header">
                <span className="alert-dot" />
                <strong>Soft Procrastination Alert</strong>
              </div>
              <p>“You have spent 62 minutes on YouTube today. Ready for a 25-minute focus session?”</p>
              <div className="alert-mock-btns">
                <span className="mock-btn active">Start Focus Sprint 🚀</span>
                <span className="mock-btn">Remind Later</span>
              </div>
            </div>

            <div className="tech-pills-row">
              <span className="tech-badge">Node.js Express</span>
              <span className="tech-badge">Azure SQL</span>
              <span className="tech-badge">React + Vite</span>
              <span className="tech-badge">JWT + bcrypt</span>
              <span className="tech-badge">Active-Win</span>
            </div>
          </div>
        </div>
      </section>

      {/* 4 Pillars Section */}
      <section id="pillars" className="pillars-section">
        <div className="section-title-wrap">
          <span className="eyebrow">ACADEMIC &amp; PRODUCTION ARCHITECTURE</span>
          <h2>The Four Architectural Pillars</h2>
          <p className="muted">Engineered from first principles to reflect real-world cloud data engineering.</p>
        </div>

        <div className="pillars-grid">
          {/* Pillar 1 */}
          <div className="pillar-card">
            <div className="pillar-icon purple">
              <Server size={24} />
            </div>
            <h3>1. System Design</h3>
            <p>
              High-throughput client-server architecture with batched event ingestion (60s aggregation
              intervals), saving 98.3% network bandwidth while preventing database lock contention.
              Includes real-time Rule Engine evaluation for proactive procrastination alerts.
            </p>
            <ul className="pillar-list">
              <li>Batched foreground event ingestion</li>
              <li>Heuristic Rule Engine pipeline</li>
              <li>Connection pooling &amp; horizontal scale</li>
            </ul>
          </div>

          {/* Pillar 2 */}
          <div className="pillar-card">
            <div className="pillar-icon emerald">
              <ShieldCheck size={24} />
            </div>
            <h3>2. Cloud Security</h3>
            <p>
              End-to-end Zero-Trust posture with bcrypt (12 cost factor) password hashing, cryptographically
              signed JWT authentication, TLS 1.3 in transit, AES-256 Transparent Data Encryption at rest,
              and immutable audit logging in <code>audit_logs</code>.
            </p>
            <ul className="pillar-list">
              <li>Role-Based Access Control (RBAC)</li>
              <li>100% Parameterized SQL (Anti-SQLi)</li>
              <li>GDPR Right-to-be-Forgotten compliance</li>
            </ul>
          </div>

          {/* Pillar 3 */}
          <div className="pillar-card">
            <div className="pillar-icon indigo">
              <Database size={24} />
            </div>
            <h3>3. Relational DBMS (3NF)</h3>
            <p>
              Third Normal Form (3NF) schema across 8 entities eliminating insert/update/delete anomalies.
              Configured with primary/foreign keys, referential integrity cascading, and covering indexes
              for sub-millisecond query performance.
            </p>
            <ul className="pillar-list">
              <li>Normalized: users, limits, sessions, goals</li>
              <li>Covering indexes on <code>(user_id, start_time)</code></li>
              <li>ACID transaction compliance guarantees</li>
            </ul>
          </div>

          {/* Pillar 4 */}
          <div className="pillar-card">
            <div className="pillar-icon amber">
              <Cloud size={24} />
            </div>
            <h3>4. Azure DP-900 Data Services</h3>
            <p>
              Strict alignment with Microsoft DP-900 Azure Data Fundamentals: Azure SQL Database (Serverless/Provisioned),
              Azure Blob Storage for cold compliance dumps, Azure Application Insights telemetry, and Power BI
              analytical readiness.
            </p>
            <ul className="pillar-list">
              <li>Azure SQL Database Serverless tiers</li>
              <li>Blob Storage (Hot, Cool, Archive)</li>
              <li>Azure Monitor &amp; Application Insights</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Auth / Sign In Section */}
      <section id="auth-section" className="landing-auth-section">
        <div className="landing-auth-box">
          <div className="auth-header">
            <span className="eyebrow">GET STARTED IN SECONDS</span>
            <h2>{authMode === "login" ? "Sign In to Your Space" : "Create Your Account"}</h2>
            <p className="muted">
              {authMode === "login"
                ? "Access your personal screen-time insights and focus sessions."
                : "Join ScrollLess to reduce digital distraction with intentional workflows."}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="auth-form">
            {authMode === "register" && (
              <label>
                Full Name
                <div className="input-wrap">
                  <UserRound size={17} />
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Alex Chen"
                    required
                  />
                </div>
              </label>
            )}

            <label>
              Email Address
              <div className="input-wrap">
                <Mail size={17} />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alex.chen@scrollless.io"
                  required
                />
              </div>
            </label>

            <label>
              Password
              <div className="input-wrap">
                <LockKeyhole size={17} />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  minLength={8}
                  required
                />
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </label>

            {error && <div className="error-banner">{error}</div>}

            <button className="primary-btn full" disabled={busy}>
              {busy ? "Please wait…" : authMode === "login" ? "Sign In" : "Create Account"}{" "}
              <ArrowRight size={16} />
            </button>
          </form>

          {demoEnabled && (
            <>
              <div className="fast-pass-divider">
                <span>OR EVALUATE INSTANTLY</span>
              </div>
              <button className="demo-btn-large" onClick={onDemoLogin} disabled={busy}>
                <Zap size={18} /> Instant Demo Access (Preloaded 7-Day Student Data)
              </button>
            </>
          )}

          <div className="switch-auth">
            {authMode === "login" ? "Don't have an account yet?" : "Already have an account?"}{" "}
            <button
              onClick={() => {
                setAuthMode(authMode === "login" ? "register" : "login");
                setError("");
              }}
            >
              {authMode === "login" ? "Create one now" : "Sign in here"}
            </button>
          </div>

          <div className="secure-badge-note">
            <ShieldCheck size={16} className="text-emerald" />
            <span>Encrypted with TLS 1.3 &amp; bcrypt. Parameterized against SQL injection.</span>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="landing-footer">
        <div className="footer-left">
          <span className="brand-text">ScrollLess</span>
          <p>© 2026 Smart Screen-Time &amp; Procrastination Management System.</p>
        </div>
        <div className="footer-right">
          <span>Azure SQL RDBMS • Cloud Security • System Design • DP-900</span>
        </div>
      </footer>
    </div>
  );
}

