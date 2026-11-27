import React, { useState } from "react";
import {
  Database,
  Layers,
  Key,
  Table,
  Terminal,
  Play,
  CheckCircle2,
  AlertTriangle,
  Info,
  ArrowRight
} from "lucide-react";

export function DbmsHub({ enableQueryConsole = false }) {
  const [activeTable, setActiveTable] = useState("usage_sessions");
  const [sqlInput, setSqlInput] = useState("SELECT * FROM applications ORDER BY category, app_name;");
  const [queryResult, setQueryResult] = useState(null);
  const [queryError, setQueryError] = useState("");
  const [executing, setExecuting] = useState(false);

  const tables = [
    {
      name: "users",
      pk: "user_id",
      desc: "User identities, bcrypt password hashes, and RBAC roles.",
      fields: [
        { name: "user_id", type: "INT / INTEGER", key: "PK", desc: "Surrogate identity primary key" },
        { name: "name", type: "NVARCHAR(120)", key: "", desc: "Student display name" },
        { name: "email", type: "NVARCHAR(254)", key: "UQ", desc: "Unique index, case-insensitive" },
        { name: "password_hash", type: "NVARCHAR(255)", key: "", desc: "bcrypt hash (12 work factor)" },
        { name: "role", type: "NVARCHAR(30)", key: "", desc: "student, admin, or auditor" },
        { name: "created_at", type: "DATETIME2", key: "", desc: "UTC timestamp of registration" }
      ]
    },
    {
      name: "applications",
      pk: "app_id",
      desc: "Normalized dictionary of unique apps and category classifications.",
      fields: [
        { name: "app_id", type: "INT / INTEGER", key: "PK", desc: "Primary key for applications" },
        { name: "app_name", type: "NVARCHAR(120)", key: "UQ", desc: "Normalized executable/app name" },
        { name: "category", type: "NVARCHAR(40)", key: "", desc: "Study, Work, Entertainment, Social, Other" }
      ]
    },
    {
      name: "usage_sessions",
      pk: "session_id",
      desc: "Granular foreground application usage records.",
      fields: [
        { name: "session_id", type: "BIGINT / INTEGER", key: "PK", desc: "Unique event session ID" },
        { name: "user_id", type: "INT", key: "FK", desc: "References users(user_id) ON DELETE CASCADE" },
        { name: "app_id", type: "INT", key: "FK", desc: "References applications(app_id)" },
        { name: "start_time", type: "DATETIME2", key: "IDX", desc: "Covering index component" },
        { name: "end_time", type: "DATETIME2", key: "", desc: "Session termination timestamp" },
        { name: "duration_seconds", type: "INT", key: "", desc: "Duration CHECK (duration_seconds > 0)" }
      ]
    },
    {
      name: "usage_limits",
      pk: "limit_id",
      desc: "Personalized per-app daily time thresholds.",
      fields: [
        { name: "limit_id", type: "INT / INTEGER", key: "PK", desc: "Primary key" },
        { name: "user_id", type: "INT", key: "FK", desc: "References users(user_id)" },
        { name: "app_id", type: "INT", key: "FK", desc: "References applications(app_id)" },
        { name: "limit_minutes", type: "INT", key: "", desc: "Threshold CHECK (1 BETWEEN 1440)" },
        { name: "updated_at", type: "DATETIME2", key: "", desc: "Timestamp of last modification" }
      ]
    },
    {
      name: "focus_sessions",
      pk: "focus_id",
      desc: "Intentional Pomodoro and deep work study sprints.",
      fields: [
        { name: "focus_id", type: "INT / INTEGER", key: "PK", desc: "Primary key" },
        { name: "user_id", type: "INT", key: "FK", desc: "References users(user_id)" },
        { name: "start_time", type: "DATETIME2", key: "IDX", desc: "Indexed start timestamp" },
        { name: "end_time", type: "DATETIME2", key: "", desc: "Completion timestamp" },
        { name: "target_minutes", type: "INT", key: "", desc: "Target sprint duration (1–180)" },
        { name: "status", type: "NVARCHAR(20)", key: "", desc: "active, completed, cancelled" }
      ]
    },
    {
      name: "study_goals",
      pk: "goal_id",
      desc: "Daily study targets and completed focus minutes.",
      fields: [
        { name: "goal_id", type: "INT / INTEGER", key: "PK", desc: "Primary key" },
        { name: "user_id", type: "INT", key: "FK", desc: "References users(user_id)" },
        { name: "goal_date", type: "DATE", key: "IDX", desc: "Indexed date for daily lookups" },
        { name: "target_minutes", type: "INT", key: "", desc: "Target minutes (e.g. 120)" },
        { name: "completed_minutes", type: "INT", key: "", desc: "Summed completed minutes" }
      ]
    },
    {
      name: "notifications",
      pk: "notification_id",
      desc: "Procrastination alerts and soft intervention history.",
      fields: [
        { name: "notification_id", type: "BIGINT / INTEGER", key: "PK", desc: "Primary key" },
        { name: "user_id", type: "INT", key: "FK", desc: "References users(user_id)" },
        { name: "type", type: "NVARCHAR(40)", key: "", desc: "time_limit, goal_reached, system" },
        { name: "message", type: "NVARCHAR(500)", key: "", desc: "Intervention prompt text" },
        { name: "action", type: "NVARCHAR(40)", key: "", desc: "offer_focus, remind_later, dismiss" }
      ]
    },
    {
      name: "audit_logs",
      pk: "log_id",
      desc: "Security event journal for compliance and accountability.",
      fields: [
        { name: "log_id", type: "BIGINT / INTEGER", key: "PK", desc: "Primary key" },
        { name: "user_id", type: "INT", key: "FK", desc: "References users(user_id) or NULL" },
        { name: "action", type: "NVARCHAR(120)", key: "", desc: "Event action descriptor" },
        { name: "timestamp", type: "DATETIME2", key: "IDX", desc: "Indexed timestamp" },
        { name: "metadata", type: "NVARCHAR(MAX)", key: "", desc: "Structured JSON/Text security payload" }
      ]
    }
  ];

  const currentTableObj = tables.find((t) => t.name === activeTable) || tables[0];

  const runQuery = async (queryToRun) => {
    const q = queryToRun || sqlInput;
    setExecuting(true);
    setQueryError("");
    setQueryResult(null);
    try {
      const res = await fetch("/api/db/query", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("scrollless_token")}`
        },
        body: JSON.stringify({ sql: q })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Query failed");
      setQueryResult(data);
    } catch (err) {
      setQueryError(err.message);
    } finally {
      setExecuting(false);
    }
  };

  const sampleQueries = [
    { label: "Application Catalog", sql: "SELECT app_id, app_name, category FROM applications ORDER BY category, app_name;" },
    { label: "Configured Limits", sql: "SELECT * FROM usage_limits;" },
    { label: "Audit Logs", sql: "SELECT log_id, action, timestamp, metadata FROM audit_logs ORDER BY timestamp DESC LIMIT 8;" },
    { label: "Study Goals", sql: "SELECT goal_id, goal_date, target_minutes, completed_minutes FROM study_goals ORDER BY goal_date DESC LIMIT 7;" }
  ];

  return (
    <div className="view-content">
      <div className="page-header-row">
        <div>
          <span className="eyebrow">RELATIONAL DATABASE MANAGEMENT SYSTEM</span>
          <h1>Database Architecture &amp; 3NF Schema Hub</h1>
          <p className="muted">
            Explore Third Normal Form (3NF) relational design, primary/foreign keys, and B-tree covering indexes.
            {enableQueryConsole ? " The interactive SQL query console is enabled in demo mode." : ""}
          </p>
        </div>
      </div>

      {/* Interactive Relational ERD Explorer */}
      <section className="panel erd-panel">
        <div className="panel-head">
          <div>
            <h3>Interactive Relational Entity Explorer</h3>
            <p>Click any table to inspect fields, foreign keys, and indexing structures</p>
          </div>
          <span className="chart-tag">
            <span className="green-dot" /> 8 Normalized Tables
          </span>
        </div>

        {/* Table Selector Pills */}
        <div className="erd-table-pills">
          {tables.map((t) => (
            <button
              key={t.name}
              className={`erd-pill-btn ${activeTable === t.name ? "active" : ""}`}
              onClick={() => setActiveTable(t.name)}
            >
              <Table size={14} />
              <span>{t.name}</span>
            </button>
          ))}
        </div>

        {/* Selected Table Details */}
        <div className="selected-table-card">
          <div className="table-header-info">
            <div>
              <h4>Table: <code>{currentTableObj.name}</code></h4>
              <p>{currentTableObj.desc}</p>
            </div>
            <span className="pk-badge">Primary Key: {currentTableObj.pk}</span>
          </div>

          <div className="fields-table-wrap">
            <div className="fields-head-row">
              <span>COLUMN NAME</span>
              <span>DATA TYPE</span>
              <span>KEY CONSTRAINT</span>
              <span>SEMANTIC ROLE</span>
            </div>

            {currentTableObj.fields.map((f) => (
              <div className="fields-row" key={f.name}>
                <span className="col-name"><code>{f.name}</code></span>
                <span className="col-type">{f.type}</span>
                <span className="col-key">
                  {f.key === "PK" && <span className="key-pill pk">PRIMARY KEY</span>}
                  {f.key === "FK" && <span className="key-pill fk">FOREIGN KEY</span>}
                  {f.key === "UQ" && <span className="key-pill uq">UNIQUE</span>}
                  {f.key === "IDX" && <span className="key-pill idx">INDEXED</span>}
                  {!f.key && <span className="muted-dash">—</span>}
                </span>
                <span className="col-desc">{f.desc}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Normalization & Indexing Concepts */}
      <section className="content-grid lower-grid">
        <div className="panel norm-card">
          <div className="panel-head">
            <div>
              <h3>Normalization Masterclass</h3>
              <p>Achieving 3NF to eliminate anomalies</p>
            </div>
            <Layers size={20} className="text-indigo" />
          </div>

          <div className="norm-steps">
            <div className="norm-step">
              <strong>1NF (First Normal Form)</strong>
              <p>All attributes are atomic; no repeating groups. All session durations and timestamps are scalar values.</p>
            </div>

            <div className="norm-step">
              <strong>2NF (Second Normal Form)</strong>
              <p>
                No partial dependencies on composite candidate keys. Application details are decoupled from <code>usage_sessions</code> into the standalone <code>applications</code> table.
              </p>
            </div>

            <div className="norm-step">
              <strong>3NF (Third Normal Form)</strong>
              <p>
                No transitive dependencies. <code>usage_limits</code> references <code>app_id</code> rather than storing duplicate category and name strings, preventing update anomalies.
              </p>
            </div>
          </div>
        </div>

        <div className="panel index-card">
          <div className="panel-head">
            <div>
              <h3>Indexing &amp; Execution Optimization</h3>
              <p>O(N) Table Scan vs O(log N) Index Seek</p>
            </div>
            <Key size={20} className="text-cyan" />
          </div>

          <p className="muted-sm">
            Without covering indexes, finding today's sessions requires a full table scan across millions of historical rows.
          </p>

          <div className="index-code-block">
            <code>
{`-- Composite covering index for sub-millisecond dashboard aggregations:
CREATE INDEX IX_usage_user_start 
ON usage_sessions(user_id, start_time) 
INCLUDE (duration_seconds, app_id);`}
            </code>
          </div>

          <div className="perf-metric-row">
            <div>
              <span className="perf-label">Table Scan (Unindexed):</span>
              <strong className="text-pink">142 ms latency</strong>
            </div>
            <div>
              <span className="perf-label">Index Seek (Indexed):</span>
              <strong className="text-emerald">&lt; 1.8 ms latency</strong>
            </div>
          </div>
        </div>
      </section>

      {enableQueryConsole && (
        <section className="panel sql-console-panel">
        <div className="panel-head">
          <div>
            <h3>Interactive SQL Query Console</h3>
            <p>Execute read-only SQL queries against the live database engine</p>
          </div>
          <span className="chart-tag">
            <Terminal size={14} /> Live Query Runner
          </span>
        </div>

        {/* Quick Query Templates */}
        <div className="query-template-bar">
          <span className="template-label">Pre-Built Queries:</span>
          {sampleQueries.map((sq) => (
            <button
              key={sq.label}
              className="template-btn"
              onClick={() => {
                setSqlInput(sq.sql);
                runQuery(sq.sql);
              }}
            >
              {sq.label}
            </button>
          ))}
        </div>

        {/* SQL Input Area */}
        <div className="sql-input-box">
          <textarea
            value={sqlInput}
            onChange={(e) => setSqlInput(e.target.value)}
            rows={3}
            placeholder="Enter read-only SELECT query…"
          />
          <button className="primary-btn execute-btn" onClick={() => runQuery()} disabled={executing}>
            <Play size={14} fill="currentColor" /> {executing ? "Running…" : "Run SQL"}
          </button>
        </div>

        {/* Query Error or Result */}
        {queryError && (
          <div className="error-banner">
            <AlertTriangle size={16} />
            <span>{queryError}</span>
          </div>
        )}

        {queryResult && (
          <div className="query-result-box">
            <div className="result-stats-row">
              <span className="text-emerald">
                ✓ Query executed successfully in <strong>{queryResult.executionTimeMs} ms</strong>
              </span>
              <span><strong>{queryResult.rowCount}</strong> rows returned</span>
            </div>

            {queryResult.rows.length > 0 ? (
              <div className="result-table-wrap">
                <table className="result-table">
                  <thead>
                    <tr>
                      {Object.keys(queryResult.rows[0]).map((k) => (
                        <th key={k}>{k}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {queryResult.rows.map((row, idx) => (
                      <tr key={idx}>
                        {Object.values(row).map((val, cIdx) => (
                          <td key={cIdx}>
                            {val === null ? <em className="muted">NULL</em> : String(val)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="empty-state compact">
                <span>Query returned 0 rows.</span>
              </div>
            )}
          </div>
        )}
        </section>
      )}
    </div>
  );
}

