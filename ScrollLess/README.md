# ScrollLess
Smart Screen-Time & Procrastination Management System

A student-project MVP based on `ScrollLess.docx`:
- React dashboard
- Node.js + Express REST API
- Microsoft Azure SQL Database (`mssql`)
- Electron desktop monitoring agent (active-window/app usage, where supported)
- Focus sessions, study goals, app limits, reminders, weekly analytics
- Security basics: password hashing, JWT, parameterized SQL, environment variables

## Important implementation boundaries
1. **Desktop tracking is platform-dependent.** The agent uses the `active-win` package to detect the foreground app. Its OS permissions and support depend on the host OS and package version. Test locally before relying on it.
2. The MVP tracks application names/window titles and durations, not keystrokes, screenshots, or page contents. Window titles can contain personal information; review the privacy notice and use consentfully.
3. Smart reminders are generated when the agent submits a usage event and the configured app limit is exceeded. Notifications depend on desktop OS permissions.
4. Azure deployment is not performed automatically. You must create/configure Azure resources and supply secrets in `.env`.
5. The project does not include Microsoft Entra ID, Power BI, AI insights, cross-device sync, or production-grade account recovery. JWT email/password authentication is implemented for the MVP.
6. Password reset, email verification, billing, admin console, and legal/privacy review are not included.

## Requirements
- Node.js 20+ and npm
- Microsoft Azure SQL Database, or a compatible SQL Server for local development
- Desktop OS supported by `active-win` and Electron (test on your system)
- Git (optional)

## Folder structure
```text
ScrollLess/
  backend/       Express REST API + Azure SQL access
  frontend/      React + Vite dashboard
  desktop-agent/ Electron app that reports active app usage
  database/      Azure SQL schema
  .env.example
```

## 1. Configure Azure SQL
1. Create an Azure SQL logical server and database in the Azure Portal.
2. In the SQL server networking settings, allow your current public IP for development. Avoid opening access to all networks.
3. Run `database/schema.sql` in the database query editor or SQL Server Management Studio.
4. Copy `.env.example` to `backend/.env` and set `DB_SERVER`, `DB_DATABASE`, `DB_USER`, `DB_PASSWORD`. Use the full server hostname, e.g. `your-server.database.windows.net`.
5. For production, prefer managed identity / Microsoft Entra authentication and Azure Key Vault; this MVP uses SQL credentials for straightforward student setup.

## 2. Start the backend
```bash
cd backend
npm install
cp .env.example .env
# Edit .env with Azure SQL details and a long random JWT_SECRET
npm run dev
```
API health check: `http://localhost:4000/api/health`

## 3. Start the React frontend
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```
Open the Vite URL shown in the terminal (usually `http://localhost:5173`).
The frontend uses `VITE_API_BASE_URL=http://localhost:4000/api`.

## 4. Start the desktop tracking agent
In a separate terminal:
```bash
cd desktop-agent
npm install
# Create .env from .env.example and set API_BASE_URL
npm start
```
Sign in to the web dashboard first, then copy the JWT token from the browser's local storage key `scrollless_token` into `desktop-agent/.env` as `SCROLLLESS_TOKEN`. This is a development convenience only; a production app should implement secure OAuth/token handoff instead. Restart the agent after changing `.env`.

The agent polls the foreground app every 5 seconds and batches elapsed time into API events. It avoids sending every polling sample. Review the OS permission prompts and privacy implications before enabling tracking.

## 5. Main API routes
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/usage/today`
- `POST /api/usage/events`
- `GET /api/limits`
- `PUT /api/limits/:appId`
- `POST /api/focus/start`
- `POST /api/focus/end`
- `GET /api/analytics/weekly`
- `GET /api/goals`
- `PUT /api/goals/today`
- `GET /api/apps`

All user-specific routes require `Authorization: Bearer <JWT>`.

## Development notes
- Seed known applications by opening the dashboard or calling `GET /api/apps`; the API seeds common apps on startup.
- Usage totals are derived from recorded sessions. A newly detected app is added to the applications table.
- Configure allowed CORS origins in `backend/.env` before deployment.
- This is an educational MVP, not a security-audited production service. Do not commit `.env` files or real credentials.
