const { app, BrowserWindow, ipcMain, screen } = require("electron");
const { autoUpdater } = require("electron-updater");
const path = require("path");

let mainWin = null;
let avatarWin = null;

function createMainWindow() {
  mainWin = new BrowserWindow({
    width: 1120,
    height: 760,
    frame: false,
    transparent: true,
    backgroundColor: "#00000000",
    hasShadow: false,
    resizable: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWin.loadFile("rias_ai7.html");

  mainWin.on("closed", () => {
    mainWin = null;
    if (avatarWin && !avatarWin.isDestroyed()) avatarWin.close();
  });
}

function createAvatarWindow(avatarSrc) {
  if (avatarWin && !avatarWin.isDestroyed()) {
    avatarWin.show();
    return;
  }

  const { width, height } = screen.getPrimaryDisplay().workAreaSize;
  avatarWin = new BrowserWindow({
    width: 128,
    height: 128,
    x: Math.max(0, width - 150),
    y: Math.max(0, height - 150),
    frame: false,
    transparent: true,
    backgroundColor: "#00000000",
    hasShadow: false,
    resizable: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  const safeSrc = JSON.stringify(avatarSrc || "");
  const avatarHtml = `<!DOCTYPE html>
  <html>
  <head>
    <meta charset="UTF-8" />
    <style>
      html, body {
        margin: 0;
        padding: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0) !important;
        overflow: hidden;
        display: flex;
        align-items: center;
        justify-content: center;
        user-select: none;
      }
      .ring {
        width: 84px;
        height: 84px;
        border-radius: 50%;
        padding: 3px;
        background: linear-gradient(135deg, #e11d48, #c026d3, #7c3aed);
        cursor: grab;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .ring:active { cursor: grabbing; }
      .inner {
        width: 100%;
        height: 100%;
        border-radius: 50%;
        overflow: hidden;
        background: #2e1065;
        display: flex;
        align-items: center;
        justify-content: center;
        color: #fff;
        font-family: sans-serif;
        font-weight: 700;
        font-size: 13px;
      }
      .inner img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        pointer-events: none;
      }
    </style>
  </head>
  <body>
    <div class="ring" id="avatarBtn" title="Перетягни або клікни, щоб відкрити Ріас">
      <div class="inner" id="innerBox">Ріас ✨</div>
    </div>
    <script>
      const src = ${safeSrc};
      const innerBox = document.getElementById("innerBox");
      if (src) {
        const img = document.createElement("img");
        img.src = src;
        img.alt = "Ріас";
        innerBox.innerHTML = "";
        innerBox.appendChild(img);
      }

      const btn = document.getElementById("avatarBtn");
      let dragging = false, moved = false, startX = 0, startY = 0;

      btn.addEventListener("mousedown", (e) => {
        if (e.button !== 0) return;
        dragging = true;
        moved = false;
        startX = e.screenX;
        startY = e.screenY;
      });

      window.addEventListener("mousemove", (e) => {
        if (!dragging) return;
        const dx = e.screenX - startX;
        const dy = e.screenY - startY;
        if (Math.abs(dx) > 2 || Math.abs(dy) > 2) moved = true;
        startX = e.screenX;
        startY = e.screenY;
        if (window.electronAPI) window.electronAPI.moveAvatar(dx, dy);
      });

      window.addEventListener("mouseup", () => {
        if (!dragging) return;
        dragging = false;
        if (!moved && window.electronAPI) {
          window.electronAPI.restoreFromAvatar();
        }
      });
    </script>
  </body>
  </html>`;

  avatarWin.loadURL("data:text/html;charset=utf-8," + encodeURIComponent(avatarHtml));
}

ipcMain.on("minimize-to-avatar", (_event, avatarSrc) => {
  if (mainWin && !mainWin.isDestroyed()) mainWin.hide();
  createAvatarWindow(avatarSrc);
});

ipcMain.on("restore-from-avatar", () => {
  if (avatarWin && !avatarWin.isDestroyed()) {
    avatarWin.close();
    avatarWin = null;
  }
  if (mainWin && !mainWin.isDestroyed()) {
    mainWin.show();
    mainWin.focus();
  }
});

ipcMain.on("move-avatar", (_event, { dx, dy }) => {
  if (!avatarWin || avatarWin.isDestroyed()) return;
  const [x, y] = avatarWin.getPosition();
  avatarWin.setPosition(Math.round(x + dx), Math.round(y + dy));
});

ipcMain.on("minimize-window", () => {
  if (mainWin && !mainWin.isDestroyed()) mainWin.minimize();
});

ipcMain.on("toggle-maximize", () => {
  if (!mainWin || mainWin.isDestroyed()) return;
  if (mainWin.isMaximized()) mainWin.unmaximize();
  else mainWin.maximize();
});

ipcMain.on("toggle-always-on-top", (_event, shouldPin) => {
  if (mainWin && !mainWin.isDestroyed()) {
    mainWin.setAlwaysOnTop(Boolean(shouldPin), "floating");
  }
});

ipcMain.on("resize-by", (_event, { dx, dy }) => {
  if (!mainWin || mainWin.isDestroyed() || mainWin.isMaximized()) return;
  const [w, h] = mainWin.getSize();
  const newW = Math.max(640, Math.round(w + dx));
  const newH = Math.max(480, Math.round(h + dy));
  mainWin.setSize(newW, newH);
});

ipcMain.on("close-app", () => {
  if (avatarWin && !avatarWin.isDestroyed()) avatarWin.close();
  if (mainWin && !mainWin.isDestroyed()) mainWin.close();
  app.quit();
});

app.whenReady().then(() => {
  createMainWindow();
  if (app.isPackaged) {
    autoUpdater.checkForUpdatesAndNotify();
  }
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});