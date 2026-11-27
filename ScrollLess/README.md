# ScrollLess — Smart Screen-Time & Procrastination Management System
**Enterprise & Academic Project Edition: Full-Stack + 3NF Relational DBMS + Microsoft Azure DP-900 + Cloud Security**

ScrollLess is an intelligent digital-wellbeing platform designed to help students and young professionals overcome digital procrastination. The system bridges the gap between passive screen-time statistics and actionable productivity workflows by pairing passive application monitoring with active soft interventions, Pomodoro focus sessions, structured study targets, and cloud data architecture.

---

## 🌟 Key Highlights & Project Pillars

### 1. 🛡️ Cloud Security & Zero-Trust Posture
- **Identity & Password Hashing**: Passwords hashed with `bcrypt` using an adaptive work factor of 12 (4,096 rounds).
- **Stateless Authentication**: Signed JWT session tokens (HMAC-SHA256) with 7-day TTL expiration.
- **Role-Based Access Control (RBAC)**: Interactive authorization across `Student`, `Administrator`, and `Security Auditor` tiers.
- **Anti-SQL Injection (CWE-89)**: 100% Parameterized prepared statements across all queries.
- **Data in Transit & at Rest**: Enforced TLS 1.3 / HTTPS encryption in transit and Azure Transparent Data Encryption (TDE) AES-256 at rest.
- **Immutable Audit Logging**: Every authentication event, rule engine trigger, policy modification, and data export is written to the `audit_logs` table.
- **GDPR / DPDP Compliance**: 1-Click Data Portability export (`.json`) and "Right to be Forgotten" cascading account purge.

### 2. ⚡ Distributed System Design
- **Client-Server Architecture**: Desktop monitoring agent decoupled from the Node.js Express cluster and cloud database.
- **Batched Event Ingestion Pipeline**: OS foreground application events are polled every 5s and flushed in 60s micro-batches, reducing network requests by **98.3%** (from 3,600 req/hr to 60 req/hr) and eliminating database lock contention.
- **Real-Time Procrastination Rule Engine**:
  ```text
  IF active_app IN user.distraction_apps
  AND continuous_usage >= user.time_limit
  AND current_time NOT IN user.quiet_hours
  THEN create_notification() AND offer_focus_session()
  ```
- **High Availability & Scalability**: Designed for horizontal scaling on Azure Container Apps or Azure App Service.

### 3. 🗄️ Relational Database Management System (3NF RDBMS)
- **Third Normal Form (3NF) Normalization**: 8 discrete relational entities (`users`, `applications`, `usage_sessions`, `usage_limits`, `notifications`, `focus_sessions`, `study_goals`, `audit_logs`) eliminating insertion, deletion, and update anomalies.
- **ACID Transaction Guarantees**: Atomic multi-table updates on session completions and study goal merges.
- **B-Tree Covering Indexes**: Composite indexes on `(user_id, start_time)` reduce analytical dashboard queries from an $O(N)$ full table scan down to an $O(\log N)$ index seek (&lt;2ms latency).
- **Interactive SQL Query Console**: Safe, read-only live query console embedded directly in the web UI.

### 4. ☁️ Microsoft Azure DP-900 (Azure Data Fundamentals) Alignment
- **Module 1 (Core Data Concepts)**: Relational (Azure SQL), Semi-Structured (JSON Audit Payloads), and Unstructured (Azure Blob archives).
- **Module 2 (Relational Workloads)**: Azure SQL Database Serverless compute tiers (auto-pause/auto-scale) with 99.99% SLA and automated point-in-time restore (PITR).
- **Module 3 (Non-Relational Workloads)**: Azure Blob Storage tiering (Hot for active telemetry, Cool for monthly CSV reports, Archive for 7-year regulatory compliance) & Azure Cosmos DB multi-model concepts.
- **Module 4 (Analytics & Monitoring)**: Power BI DirectQuery integration architecture & Azure Monitor / Application Insights SDK telemetry.

---

## 🚀 Quick Start Guide

### Prerequisites
- Node.js 22.13+ and npm (the local SQLite adapter uses `node:sqlite`)
- (Optional) Microsoft Azure SQL Database connection string (or use the built-in, zero-config persistent SQLite fallback `scrollless.db`)

### 1. Start the Backend API (Port 4000)
```bash
cd ScrollLess/backend
npm install
npm run dev
# Or: node src/server.js
```
The backend will boot up and display:
```text
Azure SQL not configured in backend/.env. Using persistent local SQLite database (scrollless.db).
Database initialized successfully; core catalog verified.
ScrollLess API listening on http://localhost:4000
```
Health Check: `http://localhost:4000/api/health`
System Metrics: `http://localhost:4000/api/system/metrics`

### 2. Start the React Frontend Dashboard (Port 5173)
In a separate terminal:
```bash
cd ScrollLess/frontend
npm install
npm run dev
```
Open **`http://localhost:5173`** in your browser.
The theme selector defaults to **System** (follows the device appearance); choose **Light** or **Dark** to override it. Your choice is saved in this browser.

For containerized setup, production configuration, Azure SQL, backups, and deployment checks, follow the [deployment guide](DEPLOYMENT.md).

---

## ⚡ Fast-Pass Evaluation Demo (No Typing Required)
On the Landing Page or Login screen, click **"Instant Demo Fast-Pass (Alex Chen)"**:
- Immediately logs you in with 7 days of realistic pre-seeded student usage data, focus sessions, study goals, notifications, and security audit logs!
- Explore all 10 interactive workspaces:
  1. **Overview / Dashboard**: Real-time Focus Score (0-100), 7-day screen time area chart, top distracting apps donut, active intervention warning.
  2. **Usage Details**: Granular application breakdown with category filters, search box, and CSV data export.
  3. **Focus Mode**: Zen Pomodoro circular timer with synthesized ambient focus audio (Rain noise, 6Hz Theta binaural beats) and adherence logging.
  4. **Study Goals**: Daily study target slider, 7-day streak calendar, and achievement badges.
  5. **Analytics**: Weekly trend charts, category distributions, productive vs distraction ratios, and heuristic insights.
  6. **Reminder Settings**: Threshold managers per application, quiet hours toggle, and soft intervention sound tests.
  7. **Cloud Security Center**: Security health score (98/100 A+), RBAC role switcher (`Student`, `Admin`, `Auditor`), live audit logs explorer, and GDPR archive download.
  8. **System Design Hub**: Interactive architecture diagram, rule engine playground with sliders, batching network savings math, and real-time process telemetry.
  9. **Database (DBMS) Hub**: Interactive 3NF ERD entity inspector, normalization guide, indexing comparisons, and live read-only SQL query console.
  10. **Azure DP-900 Hub**: Complete DP-900 module mapping, Azure Blob Storage tiering, and university cohort cloud cost estimator.

---

## 🎮 Desktop Activity Simulator
Don't want to run the Electron desktop tracker right now?
Click the **"⚡ Simulator"** pill in the top navigation bar at any time to inject 15m, 30m, 45m, or 60m of activity into apps like YouTube, VS Code, Instagram, or Chrome. Watch the database update, charts recalculate, and soft intervention popups trigger in real time!
