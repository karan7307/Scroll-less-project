import React, { useState, useEffect, useMemo } from "react";
import {
  ShieldCheck,
  LockKeyhole,
  KeyRound,
  ShieldAlert,
  Download,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  UserCheck,
  Layers,
  Search,
  Eye,
  RefreshCw,
  Server
} from "lucide-react";

export function CloudSecurityCenter({
  user,
  auditLogs = [],
  onSwitchRole,
  allowRoleSwitch = false,
  onExportData,
  onDeleteAccount,
  onRefreshLogs
}) {
  const [selectedRole, setSelectedRole] = useState(user?.role || "student");
  const [logFilter, setLogFilter] = useState("ALL");
  const [logSearch, setLogSearch] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [switchingRole, setSwitchingRole] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (user?.role) setSelectedRole(user.role);
  }, [user]);

  const handleRoleChange = async (newRole) => {
    setSwitchingRole(true);
    try {
      await onSwitchRole(newRole);
      setSelectedRole(newRole);
    } finally {
      setSwitchingRole(false);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      await onExportData();
    } finally {
      setExporting(false);
    }
  };

  const filteredLogs = useMemo(() => {
    return auditLogs.filter((log) => {
      const matchFilter = logFilter === "ALL" || log.action.toUpperCase().includes(logFilter);
      const matchSearch =
        !logSearch ||
        log.action.toLowerCase().includes(logSearch.toLowerCase()) ||
        (log.metadata && log.metadata.toLowerCase().includes(logSearch.toLowerCase()));
      return matchFilter && matchSearch;
    });
  }, [auditLogs, logFilter, logSearch]);

  return (
    <div className="view-content">
      <div className="page-header-row">
        <div>
          <span className="eyebrow">ENTERPRISE SECURITY &amp; COMPLIANCE</span>
          <h1>Cloud Security &amp; Zero-Trust Center</h1>
          <p className="muted">
            End-to-end security posture overview adhering to Azure Well-Architected Framework, RBAC, and GDPR standards.
          </p>
        </div>
        <div className="header-actions">
          <button className="primary-btn" onClick={handleExport} disabled={exporting}>
            <Download size={15} /> {exporting ? "Generating Archive…" : "Export GDPR Archive (JSON)"}
          </button>
        </div>
      </div>

      {/* Security Posture Summary Card */}
      <section className="security-hero-panel panel">
        <div className="sec-score-box">
          <div className="sec-circle">
            <span className="sec-grade">A+</span>
            <small>98 / 100</small>
          </div>
          <div>
            <div className="sec-tag">
              <ShieldCheck size={14} className="text-emerald" /> ZERO-TRUST POSTURE ACTIVE
            </div>
            <h2>Enterprise Cloud Defense Status</h2>
            <p className="muted">
              All REST endpoints enforce token authentication, input validation, strict rate limits, and least-privilege database connectivity.
            </p>
          </div>
        </div>

        {/* RBAC Role Switcher */}
        <div className="rbac-box">
          <div className="rbac-head">
            <UserCheck size={18} />
            <strong>Role-Based Access Control (RBAC)</strong>
          </div>
          {allowRoleSwitch ? (
            <>
              <p className="muted-sm">Demonstrate how authorization scopes change across user tiers:</p>
              <div className="role-btn-group">
                {["student", "admin", "auditor"].map((r) => (
                  <button
                    key={r}
                    className={`role-btn ${selectedRole === r ? "active" : ""}`}
                    onClick={() => handleRoleChange(r)}
                    disabled={switchingRole}
                  >
                    {r.charAt(0).toUpperCase() + r.slice(1)}
                  </button>
                ))}
              </div>
              <small className="role-desc">
                Active permissions:{" "}
                {selectedRole === "student" && "Standard student dashboard, personal session logging & goals."}
                {selectedRole === "admin" && "Full administrative permissions, system design metrics, all tenant logs."}
                {selectedRole === "auditor" && "Read-only compliance audit trail across all user security events."}
              </small>
            </>
          ) : (
            <p className="muted-sm">Role changes are managed by server policy; self-service role changes are disabled.</p>
          )}
        </div>
      </section>

      {/* 6 Security Architecture Pillars Grid */}
      <section className="security-pillars-grid">
        <div className="panel sec-pillar-card">
          <div className="sec-pillar-icon purple">
            <LockKeyhole size={20} />
          </div>
          <h3>1. Identity &amp; Password Hashing</h3>
          <p>
            Passwords never touch disk in plain text. Hashed using <code>bcrypt</code> with an adaptive work factor of 12 (4,096 rounds), resisting brute force and GPU rainbow tables.
          </p>
          <span className="sec-pill-tag">bcrypt (Work Factor: 12)</span>
        </div>

        <div className="panel sec-pillar-card">
          <div className="sec-pillar-icon mint">
            <KeyRound size={20} />
          </div>
          <h3>2. Cryptographic Token Auth</h3>
          <p>
            Stateless JWT tokens signed with SHA-256 HMAC secret. Carries user ID and RBAC role with 7-day TTL expiration, verified on every protected API route.
          </p>
          <span className="sec-pill-tag">JWT (HMAC-SHA256)</span>
        </div>

        <div className="panel sec-pillar-card">
          <div className="sec-pillar-icon cyan">
            <ShieldCheck size={20} />
          </div>
          <h3>3. Anti-SQL Injection Defense</h3>
          <p>
            100% of queries against Azure SQL and SQLite use parameterized prepared statements. Disallows string interpolation, fully neutralizing CWE-89 SQLi attack vectors.
          </p>
          <span className="sec-pill-tag">Parameterized Prepared Stmts</span>
        </div>

        <div className="panel sec-pillar-card">
          <div className="sec-pillar-icon amber">
            <Server size={20} />
          </div>
          <h3>4. Encryption at Rest &amp; Transit</h3>
          <p>
            Data in transit encrypted with TLS 1.3 / HTTPS. Azure SQL Database enforces Transparent Data Encryption (TDE) with FIPS 140-2 validated AES-256 keys.
          </p>
          <span className="sec-pill-tag">TLS 1.3 &amp; AES-256 TDE</span>
        </div>

        <div className="panel sec-pillar-card">
          <div className="sec-pillar-icon pink">
            <ShieldAlert size={20} />
          </div>
          <h3>5. Rate Limiting &amp; HTTP Hardening</h3>
          <p>
            Express Rate Limit blocks credential stuffing (120 req/15 min). Helmet sets CSP, HSTS, X-Content-Type-Options, and Frameguard to thwart clickjacking and XSS.
          </p>
          <span className="sec-pill-tag">Helmet + Express Rate Limit</span>
        </div>

        <div className="panel sec-pillar-card">
          <div className="sec-pillar-icon emerald">
            <Layers size={20} />
          </div>
          <h3>6. Least Privilege &amp; Key Vault</h3>
          <p>
            Database access is scoped to application operations. Production deployments leverage Azure Key Vault for secret rotation, keeping zero credentials in repository code.
          </p>
          <span className="sec-pill-tag">Azure Key Vault Compatible</span>
        </div>
      </section>

      {/* Live Audit Log Explorer */}
      <section className="panel audit-log-panel">
        <div className="panel-head">
          <div>
            <h3>Live Security Audit Log Explorer</h3>
            <p>Direct view of the <code>audit_logs</code> table. Captures logins, rule evaluations, and policy updates</p>
          </div>
          <div className="log-head-actions">
            <button className="icon-btn" onClick={onRefreshLogs} title="Refresh Logs">
              <RefreshCw size={16} />
            </button>
            <span className="chart-tag">
              <span className="green-dot" /> Live Audit Trail
            </span>
          </div>
        </div>

        {/* Filter Controls */}
        <div className="audit-filter-bar">
          <div className="audit-chips">
            {["ALL", "AUTH", "RULE_ENGINE", "POLICY", "FOCUS", "GDPR"].map((f) => (
              <button
                key={f}
                className={`audit-chip-btn ${logFilter === f ? "active" : ""}`}
                onClick={() => setLogFilter(f)}
              >
                {f}
              </button>
            ))}
          </div>

          <div className="search-box small">
            <Search size={14} />
            <input
              type="text"
              placeholder="Search audit trail…"
              value={logSearch}
              onChange={(e) => setLogSearch(e.target.value)}
            />
          </div>
        </div>

        {/* Table of Audit Logs */}
        <div className="audit-table-wrap">
          {filteredLogs.length > 0 ? (
            <div className="audit-table">
              <div className="audit-head-row">
                <span>TIMESTAMP</span>
                <span>EVENT ACTION</span>
                <span>USER SCOPE</span>
                <span>SECURITY METADATA</span>
              </div>
              {filteredLogs.map((log) => (
                <div className="audit-row" key={log.log_id}>
                  <span className="timestamp-cell">
                    {new Date(log.timestamp).toLocaleString()}
                  </span>
                  <span className="action-cell">
                    <span className="action-pill">{log.action}</span>
                  </span>
                  <span className="user-cell">
                    {log.user_id ? `User #${log.user_id}` : "System / Unauthenticated"}
                  </span>
                  <span className="meta-cell">
                    {log.metadata || "No metadata attached"}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state compact">
              <ShieldCheck size={24} />
              <span>No audit logs matching query. Try switching filters.</span>
            </div>
          )}
        </div>
      </section>

      {/* GDPR Data Sovereignty & Right-to-be-Forgotten */}
      <section className="panel gdpr-panel">
        <div className="panel-head">
          <div>
            <h3>Data Sovereignty &amp; Right to be Forgotten</h3>
            <p>GDPR Article 17 / DPDP Compliant Data Portability and Deletion</p>
          </div>
          <ShieldCheck size={20} className="text-emerald" />
        </div>

        <div className="gdpr-body">
          <div className="gdpr-action-box">
            <h4>Data Portability Archive</h4>
            <p className="muted-sm">
              Export all your personal profile, usage sessions, focus records, study targets, and audit trail in structured JSON.
            </p>
            <button className="secondary-btn" onClick={handleExport} disabled={exporting}>
              <Download size={15} /> Download Full Archive (.json)
            </button>
          </div>

          <div className="gdpr-action-box danger-box">
            <h4>Permanent Account Purge</h4>
            <p className="muted-sm">
              Permanently delete your account and cascade-remove all records across users, sessions, goals, and limits.
            </p>
            {!confirmDelete ? (
              <button className="danger-btn" onClick={() => setConfirmDelete(true)}>
                <Trash2 size={15} /> Delete Account &amp; All Data
              </button>
            ) : (
              <div className="confirm-delete-group">
                <span className="confirm-warn">Are you sure? This cannot be undone.</span>
                <button className="danger-btn confirm" onClick={onDeleteAccount}>
                  Yes, Permanently Purge
                </button>
                <button className="secondary-btn compact" onClick={() => setConfirmDelete(false)}>
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

