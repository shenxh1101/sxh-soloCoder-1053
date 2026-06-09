import type { IpcMain, Dialog } from 'electron';
import type { SendRequestArgs, SendResponse } from '../shared/ipcTypes';
import { sendHttpRequest } from './request';
import type Store from 'electron-store';
import * as fs from 'fs/promises';

export function setupIpcHandlers(ipcMain: IpcMain, dialog: Dialog, store: Store) {
  ipcMain.handle('send-request', async (_, args: SendRequestArgs): Promise<SendResponse> => {
    return sendHttpRequest(args);
  });

  ipcMain.handle('read-file', async (_, path: string): Promise<string> => {
    return fs.readFile(path, 'utf-8');
  });

  ipcMain.handle('write-file', async (_, path: string, data: string): Promise<void> => {
    await fs.writeFile(path, data, 'utf-8');
  });

  ipcMain.handle('show-save-dialog', async (_, options: {
    title?: string;
    defaultPath?: string;
    filters?: Array<{ name: string; extensions: string[] }>;
  }): Promise<string | null> => {
    const result = await dialog.showSaveDialog({
      title: options.title,
      defaultPath: options.defaultPath,
      filters: options.filters,
    });
    return result.canceled ? null : result.filePath;
  });

  ipcMain.handle('show-open-dialog', async (_, options: {
    title?: string;
    filters?: Array<{ name: string; extensions: string[] }>;
    properties?: string[];
  }): Promise<string | null> => {
    const result = await dialog.showOpenDialog({
      title: options.title,
      filters: options.filters,
      properties: options.properties as any,
    });
    return result.canceled || result.filePaths.length === 0 ? null : result.filePaths[0];
  });

  ipcMain.handle('store-get', async (_, key: string) => {
    return store.get(key);
  });

  ipcMain.handle('store-set', async (_, key: string, value: unknown) => {
    store.set(key, value);
    return true;
  });

  ipcMain.handle('store-delete', async (_, key: string) => {
    store.delete(key);
    return true;
  });
}
