import React, { useState, useMemo } from "react";
import { Activity, Search, Filter, Zap, Download, Clock, ShieldAlert } from "lucide-react";

const COLORS = ["#8b7cff", "#36d6b5", "#ffb86b", "#ff719a", "#60a5fa", "#a3e635"];

const fmtTime = (seconds) => {
  const n = Math.max(0, Number(seconds || 0));
  const h = Math.floor(n / 3600);
  const m = Math.floor((n % 3600) / 60);
  if (h === 0) return `${m}m`;
  return `${h}h ${m}m`;
};

export function UsageDetails({ today, limits, onOpenSimulator }) {
  const [filterCategory, setFilterCategory] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");

  const limitMap = useMemo(() => new Map(limits.map((l) => [l.app_id, l.limit_minutes])), [limits]);

  const filteredApps = useMemo(() => {
    return today.apps.filter((a) => {
      const matchCat = filterCategory === "All" || a.category === filterCategory;
      const matchSearch = a.app_name.toLowerCase().includes(searchTerm.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [today.apps, filterCategory, searchTerm]);

  const exportCSV = () => {
    const headers = ["Application Name,Category,Seconds Used,Minutes Used,Configured Limit (Min),Status\n"];
    const rows = today.apps.map((a) => {
      const limit = limitMap.get(a.app_id) || 60;
      const mins = Math.round(Number(a.seconds) / 60);
      const status = mins >= limit ? "Exceeded" : "Normal";
      return `"${a.app_name}","${a.category}",${a.seconds},${mins},${limit},${status}\n`;
    });
    const blob = new Blob([...headers, ...rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `scrollless-usage-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const categories = ["All", "Study", "Work", "Entertainment", "Social", "Other"];

  return (
    <div className="view-content">
      <div className="page-header-row">
        <div>
          <span className="eyebrow">APPLICATION TELEMETRY</span>
          <h1>Usage Details &amp; Analysis</h1>
          <p className="muted">
            Granular breakdown of foreground application sessions tracked today and compared against configured thresholds.
          </p>
        </div>
        <div className="header-actions">
          <button className="secondary-btn" onClick={exportCSV}>
            <Download size={15} /> Export CSV
          </button>
          <button className="primary-btn" onClick={onOpenSimulator}>
            <Zap size={15} /> Add Simulated Session
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="panel filter-bar-panel">
        <div className="category-filter-row">
          {categories.map((c) => (
            <button
              key={c}
              className={`cat-tab-btn ${filterCategory === c ? "active" : ""}`}
              onClick={() => setFilterCategory(c)}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="search-box">
          <Search size={16} />
          <input
            type="text"
            placeholder="Search applications…"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Usage Table */}
      <div className="panel table-panel">
        <div className="panel-head">
          <div>
            <h3>Today's Monitored Applications</h3>
            <p>Showing {filteredApps.length} of {today.apps.length} applications logged</p>
          </div>
          <span className="chart-tag">Total Screen Time: {fmtTime(today.total_seconds)}</span>
        </div>

        {filteredApps.length > 0 ? (
          <div className="usage-table-modern">
            <div className="table-head-modern">
              <span>APPLICATION</span>
              <span>CATEGORY</span>
              <span>DURATION</span>
              <span>THRESHOLD STATUS</span>
              <span>DAILY SHARE</span>
            </div>

            {filteredApps.map((a, i) => {
              const mins = Math.round(Number(a.seconds) / 60);
              const limit = limitMap.get(a.app_id) || 60;
              const isExceeded = mins >= limit;
              const sharePct = today.total_seconds ? Math.round((Number(a.seconds) / today.total_seconds) * 100) : 0;

              return (
                <div className="table-row-modern" key={a.app_id}>
                  <div className="app-cell">
                    <span className="app-color-dot" style={{ background: COLORS[i % COLORS.length] }} />
                    <strong>{a.app_name}</strong>
                  </div>

                  <div>
                    <span className={`cat-chip cat-${a.category.toLowerCase()}`}>{a.category}</span>
                  </div>

                  <div className="duration-cell">
                    <Clock size={14} className="muted-icon" />
                    <span>{fmtTime(a.seconds)}</span>
                    <small>({mins} min)</small>
                  </div>

                  <div>
                    {isExceeded ? (
                      <span className="badge-warning">
                        <ShieldAlert size={12} /> Limit Exceeded ({mins}/{limit}m)
                      </span>
                    ) : (
                      <span className="badge-normal">
                        Within Limit ({mins}/{limit}m)
                      </span>
                    )}
                  </div>

                  <div className="share-cell">
                    <div className="mini-progress-bar">
                      <span
                        style={{
                          width: `${sharePct}%`,
                          background: isExceeded ? "#ff719a" : COLORS[i % COLORS.length]
                        }}
                      />
                    </div>
                    <span>{sharePct}%</span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="empty-state">
            <Activity size={32} />
            <b>No Applications Match Your Filter</b>
            <span>Try searching another app name or reset category filters.</span>
          </div>
        )}
      </div>
    </div>
  );
}

