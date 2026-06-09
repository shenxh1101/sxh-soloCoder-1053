import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  sendRequest: (args: unknown) => ipcRenderer.invoke('send-request', args),
  readFile: (path: string) => ipcRenderer.invoke('read-file', path),
  writeFile: (path: string, data: string) => ipcRenderer.invoke('write-file', path, data),
  showSaveDialog: (options: unknown) => ipcRenderer.invoke('show-save-dialog', options),
  showOpenDialog: (options: unknown) => ipcRenderer.invoke('show-open-dialog', options),
  storeGet: (key: string) => ipcRenderer.invoke('store-get', key),
  storeSet: (key: string, value: unknown) => ipcRenderer.invoke('store-set', key, value),
  storeDelete: (key: string) => ipcRenderer.invoke('store-delete', key),
});
