import { contextBridge, ipcRenderer } from 'electron';

type QuickAction = 'quick-water' | 'focus-weight' | 'open-history';

contextBridge.exposeInMainWorld('fastApi', {
  isElectron: true,
  showNotification: (title: string, body: string) =>
    ipcRenderer.invoke('notify:show', title, body) as Promise<boolean>,
  exportCsv: (csvContent: string, defaultName: string) =>
    ipcRenderer.invoke('export:csv', csvContent, defaultName) as Promise<{
      saved: boolean;
      filePath?: string;
    }>,
  setThemeBackground: (theme: 'light' | 'dark') =>
    ipcRenderer.invoke('window:setThemeBackground', theme) as Promise<void>,
  onQuickAction: (callback: (action: QuickAction) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, action: QuickAction) => {
      callback(action);
    };
    ipcRenderer.on('fast:quick-action', listener);
    return () => {
      ipcRenderer.removeListener('fast:quick-action', listener);
    };
  },
});
