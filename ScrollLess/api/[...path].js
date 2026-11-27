import { app, initialize } from "../backend/src/server.js";

export default async function handler(req, res) {
  try {
    await initialize();
    return app(req, res);
  } catch (error) {
    console.error("Vercel API initialization failed:", error);
    return res.status(503).json({ error: "API is unavailable. Check the deployment database configuration." });
  }
}
