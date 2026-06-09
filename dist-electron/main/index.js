import { net, app, BrowserWindow, dialog, ipcMain } from "electron";
import { fileURLToPath } from "node:url";
import path from "node:path";
import * as fs from "fs/promises";
import Store from "electron-store";
async function sendHttpRequest(args) {
  const { method, url, headers, body, timeout = 3e4 } = args;
  return new Promise((resolve) => {
    const startTime = Date.now();
    let responseData = "";
    const responseHeaders = {};
    try {
      const request = net.request({
        method,
        url,
        headers
      });
      request.setTimeout(timeout);
      request.on("response", (response) => {
        Object.keys(response.headers).forEach((key) => {
          const value = response.headers[key];
          if (value !== void 0) {
            responseHeaders[key] = Array.isArray(value) ? value.join(", ") : value;
          }
        });
        response.on("data", (chunk) => {
          responseData += chunk.toString("utf-8");
        });
        response.on("end", () => {
          const endTime = Date.now();
          resolve({
            success: true,
            status: response.statusCode || 0,
            statusText: response.statusMessage || "",
            headers: responseHeaders,
            body: responseData,
            size: Buffer.byteLength(responseData, "utf-8"),
            time: endTime - startTime,
            error: void 0
          });
        });
      });
      request.on("error", (error) => {
        resolve({
          success: false,
          status: 0,
          statusText: "Error",
          headers: {},
          body: "",
          size: 0,
          time: Date.now() - startTime,
          error: error.message || "Request failed"
        });
      });
      request.on("timeout", () => {
        request.abort();
        resolve({
          success: false,
          status: 0,
          statusText: "Timeout",
          headers: {},
          body: "",
          size: 0,
          time: Date.now() - startTime,
          error: "Request timeout"
        });
      });
      if (body && method !== "GET" && method !== "HEAD") {
        request.write(body);
      }
      request.end();
    } catch (error) {
      resolve({
        success: false,
        status: 0,
        statusText: "Error",
        headers: {},
        body: "",
        size: 0,
        time: Date.now() - startTime,
        error: (error == null ? void 0 : error.message) || "Unknown error"
      });
    }
  });
}
function setupIpcHandlers(ipcMain2, dialog2, store2) {
  ipcMain2.handle("send-request", async (_, args) => {
    return sendHttpRequest(args);
  });
  ipcMain2.handle("read-file", async (_, path2) => {
    return fs.readFile(path2, "utf-8");
  });
  ipcMain2.handle("write-file", async (_, path2, data) => {
    await fs.writeFile(path2, data, "utf-8");
  });
  ipcMain2.handle("show-save-dialog", async (_, options) => {
    const result = await dialog2.showSaveDialog({
      title: options.title,
      defaultPath: options.defaultPath,
      filters: options.filters
    });
    return result.canceled ? null : result.filePath;
  });
  ipcMain2.handle("show-open-dialog", async (_, options) => {
    const result = await dialog2.showOpenDialog({
      title: options.title,
      filters: options.filters,
      properties: options.properties
    });
    return result.canceled || result.filePaths.length === 0 ? null : result.filePaths[0];
  });
  ipcMain2.handle("store-get", async (_, key) => {
    return store2.get(key);
  });
  ipcMain2.handle("store-set", async (_, key, value) => {
    store2.set(key, value);
    return true;
  });
  ipcMain2.handle("store-delete", async (_, key) => {
    store2.delete(key);
    return true;
  });
}
const __dirname$1 = path.dirname(fileURLToPath(import.meta.url));
process.env.APP_ROOT = path.join(__dirname$1, "../..");
const VITE_DEV_SERVER_URL = process.env.VITE_DEV_SERVER_URL;
const MAIN_DIST = path.join(process.env.APP_ROOT, "dist-electron");
const RENDERER_DIST = path.join(process.env.APP_ROOT, "dist");
process.env.VITE_PUBLIC = VITE_DEV_SERVER_URL ? path.join(process.env.APP_ROOT, "public") : RENDERER_DIST;
const store = new Store({
  name: "apidebug-data",
  cwd: app.getPath("userData"),
  defaults: {
    collections: [],
    environments: [],
    activeEnvironmentId: null,
    history: []
  }
});
let win;
function createWindow() {
  win = new BrowserWindow({
    icon: path.join(process.env.VITE_PUBLIC, "favicon.svg"),
    width: 1400,
    height: 900,
    minWidth: 1280,
    minHeight: 720,
    frame: true,
    backgroundColor: "#0f1419",
    webPreferences: {
      preload: path.join(__dirname$1, "preload.js"),
      nodeIntegration: false,
      contextIsolation: true,
      webSecurity: false,
      sandbox: false
    }
  });
  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL);
    win.webContents.openDevTools({ mode: "detach" });
  } else {
    win.loadFile(path.join(RENDERER_DIST, "index.html"));
  }
  win.on("closed", () => {
    win = null;
  });
}
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
app.whenReady().then(() => {
  setupIpcHandlers(ipcMain, dialog, store);
  createWindow();
});
export {
  MAIN_DIST,
  RENDERER_DIST,
  VITE_DEV_SERVER_URL,
  store
};
//# sourceMappingURL=index.js.map
