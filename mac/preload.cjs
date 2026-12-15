/* eslint-disable @typescript-eslint/no-require-imports */
const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("vibeMac", {
  load: () => ipcRenderer.invoke("vf:load"),
  store: (value) => ipcRenderer.invoke("vf:store", value),
  onCommand(handler) {
    const send = (_event, name) => handler(name);
    ipcRenderer.on("vf:command", send);
    return () => ipcRenderer.removeListener("vf:command", send);
  },
});
