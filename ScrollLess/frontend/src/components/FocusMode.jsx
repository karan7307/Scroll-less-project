import React, { useState, useEffect } from "react";
import {
  Play,
  Square,
  Sparkles,
  ShieldCheck,
  Volume2,
  VolumeX,
  Radio,
  Coffee,
  CheckCircle2,
  Award
} from "lucide-react";
import { startAmbientSound, stopAmbientSound, playChime } from "../sound.js";

export function FocusMode({ focus, remaining, focusMins, setFocusMins, onStartFocus, onEndFocus }) {
  const [ambientType, setAmbientType] = useState("none");
  const [isPlayingAmbient, setIsPlayingAmbient] = useState(false);
  const [completedSessionsCount, setCompletedSessionsCount] = useState(3);

  // Manage ambient sound state
  const handleToggleAmbient = (type) => {
    if (ambientType === type && isPlayingAmbient) {
      stopAmbientSound();
      setIsPlayingAmbient(false);
      setAmbientType("none");
    } else {
      startAmbientSound(type);
      setIsPlayingAmbient(true);
      setAmbientType(type);
    }
  };

  useEffect(() => {
    return () => {
      stopAmbientSound();
    };
  }, []);

  const totalSeconds = (focus?.target_minutes || focusMins) * 60;
  const progressPct = totalSeconds > 0 ? Math.max(0, Math.min(100, ((totalSeconds - remaining) / totalSeconds) * 100)) : 0;

  const mins = String(Math.floor(remaining / 60)).padStart(2, "0");
  const secs = String(remaining % 60).padStart(2, "0");

  const radius = 95;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progressPct / 100) * circumference;

  return (
    <div className="view-content">
      <div className="page-header-row">
        <div>
          <span className="eyebrow">DISTRACTION-FREE WORKSPACE</span>
          <h1>Intentional Focus Mode</h1>
          <p className="muted">
            Silence notifications, dedicate undivided attention to one task, and record completed study sessions.
          </p>
        </div>

        {/* Ambient Sound Controller */}
        <div className="ambient-sound-bar">
          <span className="ambient-label">
            <Radio size={14} className={isPlayingAmbient ? "text-cyan pulse" : ""} /> Ambient Focus Audio:
          </span>
          <button
            className={`ambient-chip ${ambientType === "rain" ? "active" : ""}`}
            onClick={() => handleToggleAmbient("rain")}
          >
            🌧️ Rain Noise
          </button>
          <button
            className={`ambient-chip ${ambientType === "binaural" ? "active" : ""}`}
            onClick={() => handleToggleAmbient("binaural")}
          >
            🧠 6Hz Theta Waves
          </button>
          {isPlayingAmbient && (
            <button className="icon-btn stop-sound-btn" onClick={() => handleToggleAmbient("none")} title="Stop Audio">
              <VolumeX size={16} />
            </button>
          )}
        </div>
      </div>

      <div className="focus-layout-modern">
        {/* Main Countdown Orb */}
        <div className="panel focus-main-card">
          <div className="focus-timer-svg-wrap">
            <svg className="timer-svg" width="240" height="240">
              <circle
                className="timer-track"
                cx="120"
                cy="120"
                r={radius}
                strokeWidth="10"
              />
              <circle
                className="timer-progress"
                cx="120"
                cy="120"
                r={radius}
                strokeWidth="10"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                transform="rotate(-90 120 120)"
              />
            </svg>

            <div className="timer-text-overlay">
              <span className="timer-digits">{mins}:{secs}</span>
              <small className="timer-status">
                {focus ? "SPRINT IN PROGRESS" : "READY TO BEGIN"}
              </small>
            </div>
          </div>

          <div className="focus-prompt">
            <h2>{focus ? "Stay Immersed in the Flow" : "Prepare for Deep Work"}</h2>
            <p className="muted">
              {focus
                ? "Every uninterrupted minute reinforces neural pathways for long-term mastery."
                : "Select your target sprint duration, close distracting tabs, and begin."}
            </p>
          </div>

          {!focus ? (
            <div className="focus-setup-wrap">
              <div className="duration-picker-modern">
                {[15, 25, 45, 60].map((m) => (
                  <button
                    key={m}
                    className={`dur-btn ${focusMins === m ? "selected" : ""}`}
                    onClick={() => setFocusMins(m)}
                  >
                    <span className="dur-num">{m}</span>
                    <small>minutes</small>
                  </button>
                ))}
              </div>

              <button className="primary-btn pulse-glow btn-large" onClick={onStartFocus}>
                <Play size={18} fill="currentColor" /> Begin Focus Sprint
              </button>
            </div>
          ) : (
            <div className="focus-active-controls">
              <button className="danger-btn" onClick={onEndFocus}>
                <Square size={16} fill="currentColor" /> End &amp; Save Session
              </button>
            </div>
          )}
        </div>

        {/* Right: Insights & Focus Techniques */}
        <div className="focus-sidebar-column">
          <div className="panel focus-tips-card">
            <div className="card-badge">
              <Sparkles size={14} /> COGNITIVE SCIENCE TECHNIQUES
            </div>
            <h3>Maximizing Sprint Adherence</h3>

            <div className="technique-item">
              <span className="tech-number">1</span>
              <div>
                <strong>Single-Task Rule</strong>
                <p>Pick exactly one output-oriented goal before starting the clock.</p>
              </div>
            </div>

            <div className="technique-item">
              <span className="tech-number">2</span>
              <div>
                <strong>Physical Separation</strong>
                <p>Place smartphone face down outside of your peripheral vision.</p>
              </div>
            </div>

            <div className="technique-item">
              <span className="tech-number">3</span>
              <div>
                <strong>Active Recovery</strong>
                <p>When the sprint bell rings, take a 5-minute break away from any display.</p>
              </div>
            </div>
          </div>

          <div className="panel streak-reward-card">
            <div className="reward-icon">
              <Award size={24} />
            </div>
            <div>
              <strong>Study Sprints Today</strong>
              <p>Completed focus sessions are automatically recorded into <code>focus_sessions</code> and sync with your daily study goals.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

