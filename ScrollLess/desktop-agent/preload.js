import { contextBridge, ipcRenderer } from "electron";
contextBridge.exposeInMainWorld("scrollless", {
  onStatus: (callback) => ipcRenderer.on("tracker-status", (_event, data) => callback(data))
});
