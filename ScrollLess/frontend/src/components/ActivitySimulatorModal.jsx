import React, { useState } from "react";
import { Zap, X, Clock, Monitor, CheckCircle2, AlertTriangle, ArrowRight } from "lucide-react";

export function ActivitySimulatorModal({ isOpen, onClose, onSimulate, apps = [] }) {
  if (!isOpen) return null;

  const defaultPresets = [
    { name: "YouTube", category: "Entertainment", defaultMins: 30, desc: "Triggers entertainment threshold" },
    { name: "Visual Studio Code", category: "Study", defaultMins: 45, desc: "Counts towards daily study goal" },
    { name: "Instagram", category: "Social", defaultMins: 20, desc: "Social distraction simulation" },
    { name: "Google Chrome", category: "Work", defaultMins: 30, desc: "Web research and reading" },
    { name: "Netflix", category: "Entertainment", defaultMins: 60, desc: "Binge-watching threshold alert" },
    { name: "Notion", category: "Study", defaultMins: 25, desc: "Note taking and study planning" }
  ];

  const [selectedApp, setSelectedApp] = useState(defaultPresets[0].name);
  const [selectedCategory, setSelectedCategory] = useState(defaultPresets[0].category);
  const [durationMins, setDurationMins] = useState(30);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);

  const handlePresetSelect = (preset) => {
    setSelectedApp(preset.name);
    setSelectedCategory(preset.category);
    setDurationMins(preset.defaultMins);
    setResult(null);
  };

  const handleSimulate = async () => {
    setBusy(true);
    setResult(null);
    try {
      const res = await onSimulate({
        app_name: selectedApp,
        category: selectedCategory,
        duration_minutes: durationMins
      });
      setResult(res);
    } catch (err) {
      setResult({ error: err.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="intervention-backdrop">
      <div className="simulator-card animate-pop">
        <div className="intervention-header">
          <div className="intervention-icon cyan">
            <Zap size={24} />
          </div>
          <div>
            <span className="badge-cyan">INTERACTIVE DEMO UTILITY</span>
            <h3>Desktop Activity Simulator</h3>
            <p className="muted-sm">Simulate active OS-level app usage to test the Rule Engine, Azure SQL queries, and alerts in real time.</p>
          </div>
          <button className="icon-btn close-btn" onClick={onClose} title="Close">
            <X size={18} />
          </button>
        </div>

        <div className="simulator-body">
          <div className="preset-grid">
            {defaultPresets.map((p) => (
              <button
                key={p.name}
                type="button"
                className={`preset-btn ${selectedApp === p.name ? "active" : ""}`}
                onClick={() => handlePresetSelect(p)}
              >
                <div className="preset-head">
                  <strong>{p.name}</strong>
                  <span className={`cat-pill cat-${p.category.toLowerCase()}`}>{p.category}</span>
                </div>
                <small>{p.desc}</small>
              </button>
            ))}
          </div>

          <div className="simulator-config-grid">
            <div className="form-group">
              <label>Application Name</label>
              <input
                type="text"
                value={selectedApp}
                onChange={(e) => setSelectedApp(e.target.value)}
                placeholder="e.g. YouTube, Spotify"
              />
            </div>

            <div className="form-group">
              <label>Category</label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
              >
                <option value="Study">Study (Counts to Goals)</option>
                <option value="Work">Work</option>
                <option value="Entertainment">Entertainment (Distraction)</option>
                <option value="Social">Social (Distraction)</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div className="form-group full-width">
              <label>Duration: {durationMins} minutes ({durationMins * 60} seconds)</label>
              <input
                type="range"
                min="5"
                max="120"
                step="5"
                value={durationMins}
                onChange={(e) => setDurationMins(Number(e.target.value))}
              />
              <div className="range-marks">
                <span>5m</span>
                <span>30m</span>
                <span>60m</span>
                <span>90m</span>
                <span>120m</span>
              </div>
            </div>
          </div>

          {result && (
            <div className={`sim-result ${result.exceeded ? "warning" : "success"}`}>
              {result.exceeded ? (
                <>
                  <AlertTriangle size={18} />
                  <div>
                    <strong>Procrastination Threshold Exceeded!</strong>
                    <p>Total today: {Math.round(result.today_seconds / 60)} min (Limit: {result.limit_minutes} min). Intervention notification generated.</p>
                  </div>
                </>
              ) : (
                <>
                  <CheckCircle2 size={18} />
                  <div>
                    <strong>Usage Session Recorded!</strong>
                    <p>Added {Math.round(result.added_seconds / 60)} min to {result.app}. Total today is {Math.round(result.today_seconds / 60)} min (under {result.limit_minutes} min limit).</p>
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        <div className="simulator-footer">
          <button className="secondary-btn" onClick={onClose}>
            Close
          </button>
          <button className="primary-btn" onClick={handleSimulate} disabled={busy}>
            {busy ? "Injecting Session…" : "Inject Usage Event"} <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}

