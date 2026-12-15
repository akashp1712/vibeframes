/* eslint-disable @typescript-eslint/no-require-imports */
const {
  app,
  autoUpdater,
  BrowserWindow,
  dialog,
  ipcMain,
  Menu,
  safeStorage,
  session,
  shell,
  utilityProcess,
} = require("electron");
const { join } = require("node:path");
const { existsSync, mkdtempSync, rmSync } = require("node:fs");
const { randomBytes } = require("node:crypto");
const { tmpdir } = require("node:os");
const { vault } = require("./vault.cjs");
const smoke = app.commandLine.hasSwitch("vf-smoke");
if (smoke) app.setPath("userData", mkdtempSync(join(tmpdir(), "vf-mac-")));
const home = app.getPath("userData");
const token = randomBytes(32).toString("hex");
const runtime = app.isPackaged
  ? join(process.resourcesPath, "studio")
  : join(__dirname, "../.next/mac-runtime");
let child,
  win,
  origin,
  quitting = false;
const updateEnabled =
  app.isPackaged && !smoke && existsSync(join(process.resourcesPath, "release-updates"));
const allowed = (url) => {
  try {
    return new URL(url).origin === origin;
  } catch {
    return false;
  }
};
const isStudio = (url) => allowed(url) && /^\/studio\/[a-z0-9]{6,32}$/.test(new URL(url).pathname);
function fail(error) {
  if (quitting) return;
  console.error(error);
  if (!smoke) dialog.showErrorBox("VibeFrames could not open", error.message);
  app.exit(1);
}
function external(url) {
  if (/^https:\/\/(github\.com|mastra\.ai|www\.remotion\.dev|remotion\.dev)\//.test(url))
    void shell.openExternal(url);
}
function launchWindow() {
  if (win && !win.isDestroyed()) {
    win.show();
    win.focus();
    return;
  }
  win = new BrowserWindow({
    width: 1440,
    height: 930,
    minWidth: 900,
    minHeight: 630,
    show: false,
    backgroundColor: "#f4f4f1",
    title: "VibeFrames",
    webPreferences: {
      preload: join(__dirname, "preload.cjs"),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: true,
      devTools: !app.isPackaged,
    },
  });
  win.webContents.setWindowOpenHandler(({ url }) => {
    external(url);
    return { action: "deny" };
  });
  win.webContents.on("will-navigate", (event, url) => {
    if (!allowed(url)) {
      event.preventDefault();
      external(url);
    }
  });
  win.webContents.on("will-redirect", (event, url) => {
    if (!allowed(url)) event.preventDefault();
  });
  win.webContents.on("will-attach-webview", (e) => e.preventDefault());
  win.webContents.on("will-prevent-unload", (event) => {
    const choice = dialog.showMessageBoxSync(win, {
      type: "warning",
      message: "This project has unsaved changes.",
      buttons: ["Keep editing", "Leave without saving"],
      defaultId: 0,
      cancelId: 0,
    });
    if (choice === 1) event.preventDefault();
    else quitting = false;
  });
  win.on("closed", () => {
    win = null;
  });
  win.once("ready-to-show", () => {
    if (!smoke) win?.show();
  });
  win
    .loadURL(origin + "/studio")
    .then(async () => {
      if (!smoke) return;
      const ok = await win.webContents.executeJavaScript(
        "!!window.vibeMac && !window.require && !!document.querySelector('.desk')",
      );
      if (!ok) throw Error("Studio did not load in its isolated window.");
      await require("./smoke.cjs").check(Number(new URL(origin).port), token);
      console.log("Packaged window and rendering verified.");
      app.exit(0);
    })
    .catch(fail);
}
function menus() {
  const cmd = (label, accelerator, name) => ({
    label,
    accelerator,
    click: () => {
      if (!win) return launchWindow();
      if (isStudio(win.webContents.getURL())) win.webContents.send("vf:command", name);
      else void win.loadURL(origin + "/studio");
    },
  });
  Menu.setApplicationMenu(
    Menu.buildFromTemplate([
      {
        label: "VibeFrames",
        submenu: [
          { role: "about" },
          cmd("Model Settings…", "Cmd+,", "models"),
          ...(updateEnabled
            ? [{ label: "Check for Updates…", click: () => autoUpdater.checkForUpdates() }]
            : []),
          { type: "separator" },
          { role: "hide" },
          { role: "hideOthers" },
          { role: "unhide" },
          { type: "separator" },
          { role: "quit" },
        ],
      },
      {
        label: "File",
        submenu: [
          cmd("New Film", "Cmd+N", "new"),
          cmd("Open Recent Films…", "Cmd+O", "projects"),
          cmd("Save Project", "Cmd+S", "save"),
          cmd("Render for Review", "Cmd+Enter", "render"),
          { type: "separator" },
          { label: "Show Projects in Finder", click: () => shell.openPath(join(home, "Projects")) },
          { role: "close" },
        ],
      },
      { role: "editMenu" },
      {
        label: "Studio",
        submenu: [
          cmd("Director", "Cmd+1", "Director"),
          cmd("Brief", "Cmd+2", "Brief"),
          cmd("Brand", "Cmd+3", "Brand"),
          { type: "separator" },
          { role: "togglefullscreen" },
        ],
      },
      { role: "windowMenu" },
      {
        role: "help",
        submenu: [
          cmd("Shortcuts", "Cmd+/", "help"),
          {
            label: "VibeFrames on GitHub",
            click: () => external("https://github.com/akashp1712/vibeframes"),
          },
        ],
      },
    ]),
  );
}
async function start() {
  const secret = vault(home, safeStorage);
  const trusted = (e) =>
    win &&
    e.sender === win.webContents &&
    e.senderFrame === win.webContents.mainFrame &&
    isStudio(e.senderFrame.url);
  ipcMain.handle("vf:load", (e) => {
    if (!trusted(e)) throw Error("Unknown window");
    return secret.load();
  });
  ipcMain.handle("vf:store", (e, value) => {
    if (!trusted(e)) throw Error("Unknown window");
    secret.store(value);
  });
  const ses = session.defaultSession;
  ses.setPermissionCheckHandler(() => false);
  ses.setPermissionRequestHandler((_wc, _permission, cb) => cb(false));
  ses.webRequest.onBeforeSendHeaders((details, done) => {
    const headers = details.requestHeaders;
    if (allowed(details.url) && details.webContentsId === win?.webContents.id)
      headers["x-vf-window"] = token;
    done({ requestHeaders: headers });
  });
  ses.on("will-download", (_e, item) => {
    item.setSaveDialogOptions({
      title: "Save from VibeFrames",
      defaultPath: join(app.getPath("downloads"), item.getFilename()),
    });
  });
  child = utilityProcess.fork(join(__dirname, "runtime.cjs"), [], {
    cwd: runtime,
    serviceName: "VibeFrames Studio",
  });
  child.once("exit", () => {
    if (!quitting)
      fail(Error("The Studio service stopped. Check that another app is not using port 3198."));
  });
  child.once("message", ({ port }) => {
    origin = "http://127.0.0.1:" + port;
    menus();
    launchWindow();
  });
  child.postMessage({ token, port: smoke ? 0 : 3198, home });
  if (updateEnabled) {
    autoUpdater.on("error", (error) => console.error("Update unavailable", error.message));
    autoUpdater.on("update-downloaded", async () => {
      const { response } = await dialog.showMessageBox({
        message: "A VibeFrames update is ready.",
        buttons: ["Restart and install", "Later"],
        cancelId: 1,
      });
      if (response === 0) autoUpdater.quitAndInstall();
    });
    autoUpdater.setFeedURL({
      url:
        "https://update.electronjs.org/akashp1712/vibeframes/darwin-" +
        process.arch +
        "/" +
        app.getVersion(),
    });
    autoUpdater.checkForUpdates();
  }
}
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on("second-instance", () => {
    if (origin) launchWindow();
  });
  app.on("activate", () => {
    if (origin) launchWindow();
  });
  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
  });
  app.on("will-quit", () => {
    quitting = true;
    child?.kill();
  });
  app.on("quit", () => {
    quitting = true;
    child?.kill();
    if (smoke) rmSync(home, { recursive: true, force: true });
  });
  app.whenReady().then(start).catch(fail);
}
