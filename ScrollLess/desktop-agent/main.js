import { app, BrowserWindow, Tray, Menu, Notification, nativeImage } from "electron";
import activeWin from "active-win";
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import fs from "node:fs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, ".env") });
let tray, windowRef, timer, lastApp = null, lastTick = Date.now(), batchSeconds = 0, startedAt = new Date(), lastReminderAt = 0;
const api = process.env.API_BASE_URL || "http://localhost:4000/api";
const interval = Math.max(2000, Number(process.env.POLL_INTERVAL_MS || 5000));
const ignored = new Set(["ScrollLess Tracker", "Electron", "Program Manager"]);

function createWindow() {
  windowRef = new BrowserWindow({ width: 420, height: 440, show: true, resizable: false, title: "ScrollLess Tracker", webPreferences: { contextIsolation: true, nodeIntegration: false, preload: path.join(__dirname, "preload.js") } });
  windowRef.loadFile(path.join(__dirname, "index.html"));
  windowRef.on("close", e => { if (!app.isQuitting) { e.preventDefault(); windowRef.hide(); } });
}
function showNotification(title, body) {
  if (Notification.isSupported()) new Notification({ title, body, silent: false }).show();
}
function trayMenu() {
  return Menu.buildFromTemplate([
    { label: "Open ScrollLess Tracker", click: () => windowRef?.show() },
    { label: "Pause tracking", type: "checkbox", checked: false, click: item => { if (item.checked) clearInterval(timer); else startTracking(); } },
    { type: "separator" },
    { label: "Quit", click: () => { app.isQuitting = true; app.quit(); } }
  ]);
}
async function sendUsage(name, seconds, start) {
  const token = process.env.SCROLLLESS_TOKEN;
  if (!token || token.includes("paste-your")) return;
  try {
    const response = await fetch(`${api}/usage/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ app_name: name.slice(0,120), category: categorize(name), duration_seconds: Math.max(1, Math.min(3600, Math.round(seconds))), started_at: start.toISOString() })
    });
    const data = await response.json();
    if (response.ok && data.exceeded && Date.now() - lastReminderAt > 5 * 60 * 1000) {
      lastReminderAt = Date.now();
      showNotification("ScrollLess gentle reminder", data.message || `You've spent a while in ${name}. Want to start a focus session?`);
    } else if (!response.ok) console.warn("Usage event rejected:", data.error);
  } catch (e) { console.warn("Could not send usage event:", e.message); }
}
function categorize(name) {
  const n = name.toLowerCase();
  if (/youtube|netflix|spotify|vlc|steam|game/.test(n)) return "Entertainment";
  if (/instagram|whatsapp|discord|telegram|messenger|slack/.test(n)) return "Social";
  if (/code|visual studio|pycharm|word|excel|powerpoint|terminal|notepad|intellij/.test(n)) return "Study";
  if (/chrome|edge|firefox|safari/.test(n)) return "Work";
  return "Other";
}
async function tick() {
  const now = Date.now();
  const elapsed = Math.max(0, Math.min(30, (now - lastTick) / 1000));
  lastTick = now;
  try {
    const win = await activeWin();
    const name = win?.owner?.name?.trim();
    if (!name || ignored.has(name) || name === "ScrollLess Tracker") return;
    if (lastApp && lastApp.name === name) {
      batchSeconds += elapsed;
    } else {
      if (lastApp && batchSeconds >= 1) await sendUsage(lastApp.name, batchSeconds, startedAt);
      lastApp = { name };
      startedAt = new Date(now - elapsed * 1000);
      batchSeconds = elapsed;
    }
    if (windowRef && !windowRef.isDestroyed()) windowRef.webContents.send("tracker-status", { appName: name, trackedSeconds: Math.floor(batchSeconds), tracking: true });
    if (batchSeconds >= 60) {
      await sendUsage(lastApp.name, batchSeconds, startedAt);
      startedAt = new Date();
      batchSeconds = 0;
    }
  } catch (e) {
    console.warn("Active window detection unavailable:", e.message);
    if (windowRef && !windowRef.isDestroyed()) windowRef.webContents.send("tracker-status", { appName: "Permission / platform unavailable", trackedSeconds: 0, tracking: false });
  }
}
function startTracking() {
  clearInterval(timer);
  lastTick = Date.now();
  timer = setInterval(tick, interval);
  tick();
}
app.whenReady().then(() => {
  createWindow();
  tray = new Tray(nativeImage.createEmpty());
  tray.setToolTip("ScrollLess — screen-time tracker");
  tray.setContextMenu(trayMenu());
  startTracking();
  app.on("activate", () => windowRef?.show());
});
app.on("before-quit", async () => {
  app.isQuitting = true;
  clearInterval(timer);
  if (lastApp && batchSeconds >= 1) await sendUsage(lastApp.name, batchSeconds, startedAt);
});
app.on("window-all-closed", e => { /* Keep background tray agent alive until Quit. */ });
