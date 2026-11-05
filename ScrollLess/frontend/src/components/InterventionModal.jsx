import React from "react";
import { AlertTriangle, Clock, Play, X, ShieldAlert, Sparkles } from "lucide-react";

export function InterventionModal({ intervention, onStartFocus, onRemindLater, onDismiss }) {
  if (!intervention) return null;

  return (
    <div className="intervention-backdrop">
      <div className="intervention-card animate-pop">
        <div className="intervention-header">
          <div className="intervention-icon">
            <Sparkles size={24} />
          </div>
          <div>
            <span className="badge-warning">SMART PROCRASTINATION INTERVENTION</span>
            <h3>Time Limit Reached</h3>
          </div>
          <button className="icon-btn close-btn" onClick={onDismiss} title="Dismiss">
            <X size={18} />
          </button>
        </div>

        <div className="intervention-body">
          <p className="intervention-message">
            {intervention.message || `You've spent significant time in ${intervention.app || "this application"}. How about interrupting procrastination with a focused sprint?`}
          </p>
          <div className="rule-badge">
            <ShieldAlert size={14} />
            <span>Rule Engine: <code>IF continuous_usage &gt;= limit THEN prompt_focus()</code></span>
          </div>
        </div>

        <div className="intervention-actions">
          <button className="primary-btn pulse" onClick={onStartFocus}>
            <Play size={16} fill="currentColor" /> Start 25-Min Focus Session
          </button>
          <button className="secondary-btn" onClick={onRemindLater}>
            <Clock size={16} /> Remind Me in 15 Min
          </button>
          <button className="text-btn dismiss-text" onClick={onDismiss}>
            Dismiss for now
          </button>
        </div>
      </div>
    </div>
  );
}

