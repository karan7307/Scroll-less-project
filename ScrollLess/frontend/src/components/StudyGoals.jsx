import React, { useState } from "react";
import { Target, Award, CheckCircle2, Flame, Clock, BookOpen, Sparkles } from "lucide-react";

export function StudyGoals({ goal, onSaveGoal }) {
  const [customInput, setCustomInput] = useState(goal.target_minutes || 120);
  const [busy, setBusy] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const targetMins = Number(goal.target_minutes || 120);
  const completedMins = Number(goal.completed_minutes || 0);
  const goalPct = Math.min(100, Math.round((completedMins / Math.max(1, targetMins)) * 100));

  const handleSave = async (mins) => {
    setBusy(true);
    setSaveSuccess(false);
    try {
      await onSaveGoal(mins);
      setCustomInput(mins);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } finally {
      setBusy(false);
    }
  };

  // Mock 7-day streak data for visualization
  const streakDays = [
    { day: "Mon", completed: true, mins: 120 },
    { day: "Tue", completed: true, mins: 140 },
    { day: "Wed", completed: true, mins: 110 },
    { day: "Thu", completed: true, mins: 130 },
    { day: "Fri", completed: true, mins: 125 },
    { day: "Sat", completed: true, mins: 160 },
    { day: "Today", completed: goalPct >= 100, mins: completedMins }
  ];

  return (
    <div className="view-content">
      <div className="page-header-row">
        <div>
          <span className="eyebrow">INTENTIONAL TARGET TRACKING</span>
          <h1>Daily Study Goals &amp; Streaks</h1>
          <p className="muted">
            Configure realistic daily milestones. Progress is continuously calculated from focus sessions and productive applications.
          </p>
        </div>
      </div>

      <div className="goals-grid-modern">
        {/* Main Target Setting Panel */}
        <div className="panel goal-config-panel">
          <div className="goal-icon-wrapper">
            <Target size={28} />
          </div>
          <h2>Configure Daily Study Target</h2>
          <p className="muted">Select a preset or enter a custom target. Changes update the <code>study_goals</code> table via atomic SQL MERGE.</p>

          <div className="preset-hours-row">
            {[60, 120, 180, 240].map((m) => (
              <button
                key={m}
                className={`hour-preset-btn ${targetMins === m ? "active" : ""}`}
                onClick={() => handleSave(m)}
                disabled={busy}
              >
                <strong>{m / 60} {m < 120 ? "Hour" : "Hours"}</strong>
                <small>{m} minutes</small>
              </button>
            ))}
          </div>

          <div className="custom-input-card">
            <label>Or custom duration (minutes/day):</label>
            <div className="inline-input-group">
              <input
                type="number"
                min="10"
                max="1440"
                value={customInput}
                onChange={(e) => setCustomInput(Number(e.target.value))}
              />
              <button
                className="primary-btn"
                onClick={() => handleSave(customInput)}
                disabled={busy}
              >
                {busy ? "Saving…" : "Update Target"}
              </button>
            </div>
            {saveSuccess && (
              <div className="success-note">
                <CheckCircle2 size={14} /> Goal updated in database!
              </div>
            )}
          </div>

          {/* Large Progress Bar */}
          <div className="today-progress-section">
            <div className="progress-labels">
              <span>Today's Progress: <strong>{completedMins} min</strong></span>
              <span>Target: <strong>{targetMins} min</strong> ({goalPct}%)</span>
            </div>
            <div className="progress-bar-large">
              <span style={{ width: `${goalPct}%` }} />
            </div>
            <div className="progress-subnote">
              {goalPct >= 100
                ? "🏆 Daily goal achieved! Focus mode sessions have logged full adherence."
                : `${Math.max(0, targetMins - completedMins)} minutes remaining to hit today's target.`}
            </div>
          </div>
        </div>

        {/* 7-Day Streak & Achievements */}
        <div className="goals-side-column">
          <div className="panel streak-panel">
            <div className="panel-head">
              <div>
                <h3>7-Day Study Streak</h3>
                <p>Consistent daily habits build mastery</p>
              </div>
              <div className="streak-badge-flame">
                <Flame size={18} />
                <span>6 Day Streak!</span>
              </div>
            </div>

            <div className="streak-week-row">
              {streakDays.map((d, i) => (
                <div className={`streak-day-box ${d.completed ? "done" : "pending"}`} key={i}>
                  <span className="s-day">{d.day}</span>
                  <div className="s-icon">
                    {d.completed ? <CheckCircle2 size={18} /> : <Clock size={16} />}
                  </div>
                  <span className="s-mins">{d.mins}m</span>
                </div>
              ))}
            </div>
          </div>

          <div className="panel achievements-panel">
            <div className="card-badge">
              <Award size={14} /> MILESTONES &amp; BADGES
            </div>
            <h3>Productivity Honors</h3>

            <div className="badge-item earned">
              <div className="badge-icon gold">
                <Award size={20} />
              </div>
              <div>
                <strong>Deep Work Vanguard</strong>
                <p>Completed 5+ focus sessions in a single week.</p>
              </div>
            </div>

            <div className="badge-item earned">
              <div className="badge-icon silver">
                <Sparkles size={20} />
              </div>
              <div>
                <strong>Procrastination Slayer</strong>
                <p>Exited distraction app within 60s of soft reminder.</p>
              </div>
            </div>

            <div className="badge-item">
              <div className="badge-icon bronze">
                <Target size={20} />
              </div>
              <div>
                <strong>Consistency Titan</strong>
                <p>Reach a 14-day study goal streak (6/14 completed).</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

