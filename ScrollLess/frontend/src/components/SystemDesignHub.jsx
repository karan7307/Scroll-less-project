import React, { useState, useEffect } from "react";
import {
  Server,
  Cpu,
  Layers,
  ArrowRight,
  ShieldCheck,
  Zap,
  Activity,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Sliders,
  Database,
  Cloud
} from "lucide-react";

export function SystemDesignHub() {
  const [metrics, setMetrics] = useState(null);
  const [loadingMetrics, setLoadingMetrics] = useState(false);

  // Rule Engine Playground State
  const [testApp, setTestApp] = useState("YouTube");
  const [usageMins, setUsageMins] = useState(62);
  const [limitMins, setLimitMins] = useState(45);
  const [isQuietHours, setIsQuietHours] = useState(false);

  const distractionApps = ["YouTube", "Instagram", "Netflix", "Discord", "Spotify"];
  const isDistraction = distractionApps.includes(testApp);
  const thresholdExceeded = usageMins >= limitMins;
  const isTriggered = isDistraction && thresholdExceeded && !isQuietHours;

  const fetchMetrics = async () => {
    setLoadingMetrics(true);
    try {
      const res = await fetch("/api/system/metrics");
      if (res.ok) {
        const data = await res.json();
        setMetrics(data);
      }
    } catch (err) {
      console.warn("Could not fetch metrics:", err);
    } finally {
      setLoadingMetrics(false);
    }
  };

  useEffect(() => {
    fetchMetrics();
    const id = setInterval(fetchMetrics, 15000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="view-content">
      <div className="page-header-row">
        <div>
          <span className="eyebrow">DISTRIBUTED SYSTEMS ARCHITECTURE</span>
          <h1>System Design &amp; Engineering Blueprint</h1>
          <p className="muted">
            Technical specification of ScrollLess: client-server communication, batched ingestion pipeline, and real-time rule engine.
          </p>
        </div>
        <div className="header-actions">
          <button className="secondary-btn" onClick={fetchMetrics} disabled={loadingMetrics}>
            <RefreshCw size={14} className={loadingMetrics ? "spin" : ""} /> Refresh Telemetry
          </button>
        </div>
      </div>

      {/* Interactive Architecture Flowchart */}
      <section className="panel arch-panel">
        <div className="panel-head">
          <div>
            <h3>End-to-End System Architecture</h3>
            <p>Data flow from client-side OS telemetry to cloud storage and real-time intervention</p>
          </div>
          <span className="chart-tag">
            <span className="green-dot" /> Client-Server Topology
          </span>
        </div>

        <div className="arch-diagram-flow">
          {/* Node 1: Desktop Agent */}
          <div className="arch-node">
            <div className="node-icon purple">
              <Cpu size={22} />
            </div>
            <strong>Desktop Agent</strong>
            <small>Electron + active-win</small>
            <p>Polls active OS window every 5s; batches usage into 60s windows.</p>
          </div>

          <div className="arch-arrow">
            <span>HTTPS / REST</span>
            <ArrowRight size={18} />
          </div>

          {/* Node 2: API Gateway & Rule Engine */}
          <div className="arch-node">
            <div className="node-icon mint">
              <Server size={22} />
            </div>
            <strong>Node.js Express API</strong>
            <small>Auth + Rule Engine</small>
            <p>Evaluates thresholds, checks quiet hours, issues JWTs, logs audits.</p>
          </div>

          <div className="arch-arrow">
            <span>SQL / TDS</span>
            <ArrowRight size={18} />
          </div>

          {/* Node 3: Primary Relational Store */}
          <div className="arch-node">
            <div className="node-icon indigo">
              <Database size={22} />
            </div>
            <strong>Azure SQL Database</strong>
            <small>3NF Relational Store</small>
            <p>Stores users, sessions, limits, and goals with covering indexes.</p>
          </div>

          <div className="arch-arrow">
            <span>Async Events</span>
            <ArrowRight size={18} />
          </div>

          {/* Node 4: Cloud Telemetry & Storage */}
          <div className="arch-node">
            <div className="node-icon amber">
              <Cloud size={22} />
            </div>
            <strong>Azure Monitor &amp; Blobs</strong>
            <small>App Insights + Blob Store</small>
            <p>Stores cold report exports and captures real-time API latency.</p>
          </div>
        </div>
      </section>

      {/* Rule Engine Interactive Playground */}
      <section className="panel rule-engine-panel">
        <div className="panel-head">
          <div>
            <h3>Procrastination Rule Engine Playground</h3>
            <p>Test the real-time boolean intervention evaluation logic directly in the browser</p>
          </div>
          <span className="chart-tag">
            <Sliders size={14} /> Interactive Simulation
          </span>
        </div>

        <div className="rule-engine-layout">
          {/* Controls Column */}
          <div className="rule-controls">
            <div className="form-group">
              <label>Foreground Active Application</label>
              <select value={testApp} onChange={(e) => setTestApp(e.target.value)}>
                <option value="YouTube">YouTube (Distraction / Entertainment)</option>
                <option value="Instagram">Instagram (Distraction / Social)</option>
                <option value="Netflix">Netflix (Distraction / Entertainment)</option>
                <option value="Visual Studio Code">Visual Studio Code (Study / Productive)</option>
                <option value="Google Chrome">Google Chrome (Work / Research)</option>
              </select>
            </div>

            <div className="form-group">
              <label>Current Continuous Usage: {usageMins} min</label>
              <input
                type="range"
                min="5"
                max="120"
                step="5"
                value={usageMins}
                onChange={(e) => setUsageMins(Number(e.target.value))}
              />
            </div>

            <div className="form-group">
              <label>Configured User Limit: {limitMins} min</label>
              <input
                type="range"
                min="5"
                max="120"
                step="5"
                value={limitMins}
                onChange={(e) => setLimitMins(Number(e.target.value))}
              />
            </div>

            <div className="form-group-checkbox">
              <label className="switch">
                <input
                  type="checkbox"
                  checked={isQuietHours}
                  onChange={(e) => setIsQuietHours(e.target.checked)}
                />
                <span className="slider round" />
              </label>
              <span>Current Time Is In Quiet Hours ({isQuietHours ? "True" : "False"})</span>
            </div>
          </div>

          {/* Logic Evaluation Column */}
          <div className="rule-eval-box">
            <div className="code-block-header">
              <span>INTERVENTION EVALUATION TRACE</span>
            </div>
            <pre className="rule-code">
{`IF active_app (${testApp}) IN user.distraction_apps  -> [${isDistraction ? "TRUE ✓" : "FALSE ✗"}]
AND continuous_usage (${usageMins}m) >= user.time_limit (${limitMins}m) -> [${thresholdExceeded ? "TRUE ✓" : "FALSE ✗"}]
AND current_time NOT IN user.quiet_hours         -> [${!isQuietHours ? "TRUE ✓" : "FALSE ✗"}]
-----------------------------------------------------------
RESULT: ${isTriggered ? ">>> TRIGGER SOFT INTERVENTION POPUP & NOTIFICATION <<<" : ">>> NO ACTION (ALLOW USAGE) <<<"}`}
            </pre>

            <div className={`eval-status-banner ${isTriggered ? "alert" : "pass"}`}>
              {isTriggered ? (
                <>
                  <AlertTriangle size={20} />
                  <div>
                    <strong>Intervention Triggered!</strong>
                    <p>Modal launched: “You have been on {testApp} for {usageMins}m. Ready for a 25-minute focus session?”</p>
                  </div>
                </>
              ) : (
                <>
                  <CheckCircle2 size={20} />
                  <div>
                    <strong>Normal Execution</strong>
                    <p>
                      {!isDistraction
                        ? "App is categorized as productive (Study/Work). No intervention needed."
                        : !thresholdExceeded
                        ? "Usage duration is within configured daily limits."
                        : "Quiet hours are active; notifications are suppressed."}
                    </p>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Batched Ingestion vs Streaming & Live Telemetry */}
      <section className="content-grid lower-grid">
        {/* Batched Ingestion Math */}
        <div className="panel batch-panel">
          <div className="panel-head">
            <div>
              <h3>Batched Ingestion Optimization</h3>
              <p>Why ScrollLess batches event payloads every 60 seconds</p>
            </div>
            <Zap size={20} className="text-cyan" />
          </div>

          <div className="batch-comparison-table">
            <div className="batch-row header">
              <span>METRIC</span>
              <span>RAW STREAMING (1s)</span>
              <span>BATCHED (60s)</span>
            </div>
            <div className="batch-row">
              <span>Requests per Hour</span>
              <span className="text-pink">3,600 req/hr</span>
              <span className="text-emerald">60 req/hr (98.3% less)</span>
            </div>
            <div className="batch-row">
              <span>Network Overhead</span>
              <span className="text-pink">~3.2 MB / hour</span>
              <span className="text-emerald">~54 KB / hour</span>
            </div>
            <div className="batch-row">
              <span>Database Locks</span>
              <span className="text-pink">Continuous contention</span>
              <span className="text-emerald">Atomic bulk inserts</span>
            </div>
          </div>
        </div>

        {/* Live System Telemetry */}
        <div className="panel metrics-panel">
          <div className="panel-head">
            <div>
              <h3>Real-Time API &amp; Host Telemetry</h3>
              <p>Node.js process memory &amp; active database status</p>
            </div>
            <Activity size={20} className="text-emerald" />
          </div>

          {metrics ? (
            <div className="metrics-list-modern">
              <div className="metric-item">
                <span>Database Engine</span>
                <strong>{metrics.database?.type || "Azure SQL / SQLite"}</strong>
              </div>
              <div className="metric-item">
                <span>Encryption at Rest</span>
                <strong className="text-emerald">{metrics.database?.encryption_at_rest}</strong>
              </div>
              <div className="metric-item">
                <span>Heap Memory Used</span>
                <strong>{metrics.process_memory?.heap_used_mb} MB / {metrics.process_memory?.heap_total_mb} MB</strong>
              </div>
              <div className="metric-item">
                <span>Process Uptime</span>
                <strong>{Math.floor(metrics.uptime_seconds / 60)} min ({metrics.uptime_seconds}s)</strong>
              </div>
              <div className="metric-item">
                <span>Authentication Guard</span>
                <strong className="text-cyan">{metrics.cloud_security?.auth_mechanism}</strong>
              </div>
            </div>
          ) : (
            <div className="empty-state compact">
              <Activity size={20} />
              <span>Fetching live system metrics from /api/system/metrics…</span>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

