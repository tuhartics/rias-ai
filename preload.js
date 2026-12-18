const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("electronAPI", {
  minimizeToAvatar: (avatarSrc) => ipcRenderer.send("minimize-to-avatar", avatarSrc),
  restoreFromAvatar: () => ipcRenderer.send("restore-from-avatar"),
  minimizeWindow: () => ipcRenderer.send("minimize-window"),
  toggleMaximize: () => ipcRenderer.send("toggle-maximize"),
  closeApp: () => ipcRenderer.send("close-app"),
  moveAvatar: (dx, dy) => ipcRenderer.send("move-avatar", { dx, dy }),
  resizeBy: (dx, dy) => ipcRenderer.send("resize-by", { dx, dy }),
  toggleAlwaysOnTop: (pinned) => ipcRenderer.send("toggle-always-on-top", pinned)

});