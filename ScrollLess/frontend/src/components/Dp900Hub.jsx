import React, { useState } from "react";
import {
  Cloud,
  Database,
  Server,
  Layers,
  Award,
  CheckCircle2,
  TrendingUp,
  Cpu,
  ShieldCheck,
  FileText,
  DollarSign,
  ArrowRight
} from "lucide-react";

export function Dp900Hub() {
  const [activeModule, setActiveModule] = useState(1);
  const [estimatedUsers, setEstimatedUsers] = useState(500);

  // Compute cost estimate based on user count
  const serverlessComputeCost = Math.round(5 + (estimatedUsers / 500) * 8);
  const blobStorageCost = Math.max(1, Math.round((estimatedUsers * 0.05) / 10));
  const totalCost = serverlessComputeCost + blobStorageCost;

  return (
    <div className="view-content">
      <div className="page-header-row">
        <div>
          <span className="eyebrow">MICROSOFT AZURE DATA FUNDAMENTALS</span>
          <h1>DP-900 Cloud Data Architecture Hub</h1>
          <p className="muted">
            Direct mapping of the ScrollLess platform to the official Microsoft DP-900 curriculum: relational, non-relational, and analytical Azure data services.
          </p>
        </div>
        <div className="header-actions">
          <span className="chart-tag">
            <Award size={14} /> Official DP-900 Certified Blueprint
          </span>
        </div>
      </div>

      {/* Module Selector Tabs */}
      <div className="dp900-module-tabs">
        {[
          { id: 1, title: "Module 1: Core Data Concepts", badge: "Structured vs Semi-Structured" },
          { id: 2, title: "Module 2: Relational Data in Azure", badge: "Azure SQL & High Availability" },
          { id: 3, title: "Module 3: Non-Relational Data in Azure", badge: "Azure Blob & Cosmos DB" },
          { id: 4, title: "Module 4: Analytics & Power BI", badge: "Azure Monitor & Data Warehousing" }
        ].map((m) => (
          <button
            key={m.id}
            className={`module-tab-btn ${activeModule === m.id ? "active" : ""}`}
            onClick={() => setActiveModule(m.id)}
          >
            <strong>{m.title}</strong>
            <small>{m.badge}</small>
          </button>
        ))}
      </div>

      {/* Module Content Panels */}
      {activeModule === 1 && (
        <section className="panel module-panel animate-fade">
          <div className="panel-head">
            <div>
              <h3>Module 1: Explore Core Data Concepts</h3>
              <p>Foundational data structures, batch vs streaming pipelines, and analytical latency</p>
            </div>
            <span className="chart-tag">DP-900 Domain 1</span>
          </div>

          <div className="concepts-triplet-grid">
            <div className="concept-card">
              <div className="concept-icon purple">
                <Database size={22} />
              </div>
              <h4>Structured Data</h4>
              <p>
                Strict schema defined in advance with relational tables, foreign key constraints, and SQL querying.
              </p>
              <div className="concept-tag">ScrollLess: Azure SQL (Users, Sessions, Limits)</div>
            </div>

            <div className="concept-card">
              <div className="concept-icon mint">
                <FileText size={22} />
              </div>
              <h4>Semi-Structured Data</h4>
              <p>
                Self-describing format with flexible keys, JSON structures, or NoSQL document stores.
              </p>
              <div className="concept-tag">ScrollLess: Audit Log Metadata &amp; REST Payloads</div>
            </div>

            <div className="concept-card">
              <div className="concept-icon amber">
                <Cloud size={22} />
              </div>
              <h4>Unstructured Data</h4>
              <p>
                Binary files, raw telemetry exports, PDFs, and flat CSV dumps stored in scalable object stores.
              </p>
              <div className="concept-tag">ScrollLess: Azure Blob Storage (Report Archives)</div>
            </div>
          </div>

          <div className="batch-vs-stream-box">
            <h4>Batch Processing vs Streaming Ingestion</h4>
            <p>
              In DP-900, streaming processes events item-by-item in real-time, whereas batch processes groups of records on a schedule.
              ScrollLess employs a <strong>hybrid micro-batch architecture</strong>: the desktop client buffers foreground polling every 5 seconds,
              then flushes atomic 60-second usage batches to the REST API. This achieves real-time responsiveness without flooding the network.
            </p>
          </div>
        </section>
      )}

      {activeModule === 2 && (
        <section className="panel module-panel animate-fade">
          <div className="panel-head">
            <div>
              <h3>Module 2: Relational Data Workloads in Azure</h3>
              <p>Architecting Azure SQL Database, compute tiers, automated backups, and SLA guarantees</p>
            </div>
            <span className="chart-tag">DP-900 Domain 2</span>
          </div>

          <div className="relational-azure-grid">
            <div className="panel sec-pillar-card">
              <div className="sec-pillar-icon purple">
                <Server size={20} />
              </div>
              <h4>Serverless Compute Tier</h4>
              <p>
                Azure SQL Serverless automatically scales vCores up during student study sprints and auto-pauses during inactive night hours, reducing cloud spend by up to 70%.
              </p>
              <span className="sec-pill-tag">Auto-pause &amp; Auto-scale</span>
            </div>

            <div className="panel sec-pillar-card">
              <div className="sec-pillar-icon mint">
                <ShieldCheck size={20} />
              </div>
              <h4>High Availability &amp; 99.99% SLA</h4>
              <p>
                Built-in high availability with synchronous data replication across availability zones. Automated point-in-time restore (PITR) up to 35 days for disaster recovery.
              </p>
              <span className="sec-pill-tag">Zone-Redundant Replicas</span>
            </div>

            <div className="panel sec-pillar-card">
              <div className="sec-pillar-icon indigo">
                <Layers size={20} />
              </div>
              <h4>Elastic Database Pools</h4>
              <p>
                Allows multiple university cohorts or student user databases to share a unified pool of compute resources, adapting to seasonal exam surges dynamically.
              </p>
              <span className="sec-pill-tag">Elastic Multi-Tenancy</span>
            </div>
          </div>
        </section>
      )}

      {activeModule === 3 && (
        <section className="panel module-panel animate-fade">
          <div className="panel-head">
            <div>
              <h3>Module 3: Non-Relational Data Workloads in Azure</h3>
              <p>Leveraging Azure Blob Storage tiers and Azure Cosmos DB multi-model APIs</p>
            </div>
            <span className="chart-tag">DP-900 Domain 3</span>
          </div>

          <div className="blob-tiers-grid">
            <div className="tier-card hot">
              <span className="tier-badge">HOT TIER</span>
              <h4>Active Dashboard Cache</h4>
              <p>Optimized for frequent read/write access. Lowest latency, standard storage cost per GB.</p>
              <small>Use case: Today's active usage summaries and real-time intervention assets.</small>
            </div>

            <div className="tier-card cool">
              <span className="tier-badge">COOL TIER</span>
              <h4>Monthly Report Archives</h4>
              <p>Lower storage cost, slightly higher access cost. Minimum 30-day storage commitment.</p>
              <small>Use case: End-of-month student productivity summaries and exported CSV files.</small>
            </div>

            <div className="tier-card archive">
              <span className="tier-badge">ARCHIVE TIER</span>
              <h4>Compliance &amp; GDPR Dumps</h4>
              <p>Lowest storage cost (&lt;$0.001/GB/mo), offline access with hours rehydration latency.</p>
              <small>Use case: Historical security audit trails stored for 7-year regulatory compliance.</small>
            </div>
          </div>
        </section>
      )}

      {activeModule === 4 && (
        <section className="panel module-panel animate-fade">
          <div className="panel-head">
            <div>
              <h3>Module 4: Modern Analytics &amp; Power BI Integration</h3>
              <p>Enterprise reporting with Azure Monitor, Application Insights, and Power BI dashboards</p>
            </div>
            <span className="chart-tag">DP-900 Domain 4</span>
          </div>

          <div className="analytics-integration-grid">
            <div className="integration-card">
              <div className="int-icon purple">
                <TrendingUp size={22} />
              </div>
              <h4>Power BI DirectQuery Connector</h4>
              <p>
                Connects directly to Azure SQL Database without pre-loading data into memory.
                Allows academic counselors and administrators to query campus-wide distraction patterns live.
              </p>
            </div>

            <div className="integration-card">
              <div className="int-icon mint">
                <Cpu size={22} />
              </div>
              <h4>Azure Application Insights</h4>
              <p>
                Instruments Node.js Express routes with the Application Insights SDK. Tracks request rates,
                dependency latency (SQL query execution time), and unhandled 500 exceptions in real time.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Azure Cloud Cost Estimator */}
      <section className="panel cost-estimator-panel">
        <div className="panel-head">
          <div>
            <h3>Azure Cloud Cost &amp; Tier Rightsizing Estimator</h3>
            <p>Calculates expected monthly operational expenditure (OpEx) for a university cohort deployment</p>
          </div>
          <DollarSign size={20} className="text-emerald" />
        </div>

        <div className="estimator-layout">
          <div className="estimator-slider-wrap">
            <label>Estimated Active Students: <strong>{estimatedUsers} users</strong></label>
            <input
              type="range"
              min="50"
              max="5000"
              step="50"
              value={estimatedUsers}
              onChange={(e) => setEstimatedUsers(Number(e.target.value))}
            />
            <div className="range-marks">
              <span>50 students</span>
              <span>1,000</span>
              <span>2,500</span>
              <span>5,000 students</span>
            </div>
          </div>

          <div className="estimator-summary-card">
            <div className="est-row">
              <span>Azure SQL Serverless (1 vCore, auto-pause):</span>
              <strong>${serverlessComputeCost} / month</strong>
            </div>
            <div className="est-row">
              <span>Azure Blob Storage (Cool tier archives):</span>
              <strong>${blobStorageCost} / month</strong>
            </div>
            <div className="est-row total">
              <span>Estimated Total Azure OpEx:</span>
              <strong className="text-emerald">${totalCost} / month</strong>
            </div>
            <small className="muted">
              Calculated using Azure East US pricing. Demonstrates DP-900 cloud economics and elasticity.
            </small>
          </div>
        </div>
      </section>
    </div>
  );
}

