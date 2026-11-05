import React, { useState } from "react";
import {
  Bell,
  Clock,
  Volume2,
  Trash2,
  CheckCircle2,
  ShieldAlert,
  Sparkles,
  Zap
} from "lucide-react";
import { playAlert } from "../sound.js";

const COLORS = ["#8b7cff", "#36d6b5", "#ffb86b", "#ff719a", "#60a5fa", "#a3e635"];

export function ReminderSettings({
  limits,
  notices,
  onSaveLimit,
  onClearNotifications,
  onTriggerTestAlert
}) {
  const [quietHours, setQuietHours] = useState(true);
  const [quietStart, setQuietStart] = useState("22:00");
  const [quietEnd, setQuietEnd] = useState("07:00");
  const [alertStyle, setAlertStyle] = useState("soft_popup");
  const [savedAppId, setSavedAppId] = useState(null);

  const handleSave = async (appId) => {
    const input = document.getElementById(`limit-input-${appId}`);
    if (!input) return;
    const val = Number(input.value);
    await onSaveLimit(appId, val);
    setSavedAppId(appId);
    setTimeout(() => setSavedAppId(null), 2500);
  };

  const handleTestChime = () => {
    playAlert();
    onTriggerTestAlert();
  };

  return (
    <div className="view-content">
      <div className="page-header-row">
        <div>
          <span className="eyebrow">SMART PROCRASTINATION RULES</span>
          <h1>Reminder &amp; Threshold Settings</h1>
          <p className="muted">
            Configure application limits, quiet hours, and soft intervention preferences to gently nudge you back on track.
          </p>
        </div>
        <div className="header-actions">
          <button className="primary-btn compact" onClick={handleTestChime}>
            <Bell size={15} /> Test Soft Intervention
          </button>
        </div>
      </div>

      <div className="settings-grid-modern">
        {/* Left Column: Limits Table */}
        <div className="panel table-panel">
          <div className="panel-head">
            <div>
              <h3>Application Daily Thresholds</h3>
              <p>When active usage crosses this threshold, a soft intervention is created</p>
            </div>
            <Bell size={20} className="subtle-icon" />
          </div>

          <div className="limits-list-modern">
            {limits.map((a, i) => (
              <div className="limit-row-modern" key={a.app_id}>
                <div
                  className="app-avatar-box"
                  style={{
                    color: COLORS[i % COLORS.length],
                    background: `${COLORS[i % COLORS.length]}18`
                  }}
                >
                  {a.app_name.slice(0, 1)}
                </div>

                <div className="limit-app-meta">
                  <strong>{a.app_name}</strong>
                  <span className={`cat-chip cat-${a.category.toLowerCase()}`}>{a.category}</span>
                </div>

                <div className="limit-input-wrap">
                  <input
                    type="number"
                    min="5"
                    max="1440"
                    defaultValue={a.limit_minutes}
                    id={`limit-input-${a.app_id}`}
                  />
                  <span>min/day</span>
                </div>

                <button
                  className="secondary-btn compact"
                  onClick={() => handleSave(a.app_id)}
                >
                  {savedAppId === a.app_id ? "Saved ✓" : "Update"}
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Quiet Hours & Notification History */}
        <div className="settings-side-column">
          {/* Quiet Hours Card */}
          <div className="panel quiet-hours-panel">
            <div className="panel-head">
              <div>
                <h3>Quiet Hours Policy</h3>
                <p>Prevent audible chimes during designated resting or sleep windows</p>
              </div>
              <Clock size={19} className="subtle-icon" />
            </div>

            <div className="toggle-row">
              <label className="switch">
                <input
                  type="checkbox"
                  checked={quietHours}
                  onChange={(e) => setQuietHours(e.target.checked)}
                />
                <span className="slider round" />
              </label>
              <strong>Enable Quiet Hours ({quietStart} – {quietEnd})</strong>
            </div>

            {quietHours && (
              <div className="quiet-time-picker">
                <div>
                  <label>Quiet From</label>
                  <input
                    type="time"
                    value={quietStart}
                    onChange={(e) => setQuietStart(e.target.value)}
                  />
                </div>
                <div>
                  <label>Quiet Until</label>
                  <input
                    type="time"
                    value={quietEnd}
                    onChange={(e) => setQuietEnd(e.target.value)}
                  />
                </div>
              </div>
            )}
            <small className="muted-block">
              Rule Engine evaluates: <code>AND current_time NOT IN user.quiet_hours</code> before prompting interventions.
            </small>
          </div>

          {/* Recent Reminders List */}
          <div className="panel notices-panel-modern">
            <div className="panel-head">
              <div>
                <h3>Recent Notifications ({notices.length})</h3>
                <p>Intervention log from the <code>notifications</code> table</p>
              </div>
              {notices.length > 0 && (
                <button className="text-btn danger-text" onClick={onClearNotifications}>
                  <Trash2 size={14} /> Clear All
                </button>
              )}
            </div>

            <div className="notices-list">
              {notices.length > 0 ? (
                notices.map((n) => (
                  <div className="notice-item-modern" key={n.notification_id}>
                    <div className="notice-icon">
                      <Bell size={15} />
                    </div>
                    <div className="notice-body">
                      <p>{n.message}</p>
                      <small>{new Date(n.created_at).toLocaleString()}</small>
                    </div>
                  </div>
                ))
              ) : (
                <div className="empty-state compact">
                  <Bell size={22} />
                  <span>No notifications recorded yet. Crossing an app limit generates an alert.</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

