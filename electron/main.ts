import {
  app,
  BrowserWindow,
  dialog,
  globalShortcut,
  ipcMain,
  Menu,
  nativeImage,
  Notification,
  Tray,
} from 'electron';
import fs from 'fs';
import path from 'path';

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let isQuitting = false;

function resolveAssetPath(filename: string): string {
  const candidates = [
    path.join(__dirname, '..', 'assets', filename),
    path.join(process.resourcesPath || '', 'assets', filename),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return candidates[0];
}

function showAndFocusWindow(): void {
  if (!mainWindow) return;
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
}

function toggleWindowVisibility(): void {
  if (!mainWindow) return;
  if (mainWindow.isVisible() && mainWindow.isFocused()) {
    mainWindow.hide();
  } else {
    showAndFocusWindow();
  }
}

function sendQuickAction(action: 'quick-water' | 'focus-weight' | 'open-history'): void {
  if (!mainWindow) return;
  if (action !== 'quick-water') {
    showAndFocusWindow();
  }
  mainWindow.webContents.send('fast:quick-action', action);
}

function createTray(): void {
  const trayIconPath = resolveAssetPath('tray-icon.png');
  const fallbackPath = resolveAssetPath('icon.png');
  const iconFile = fs.existsSync(trayIconPath) ? trayIconPath : fallbackPath;
  const img = fs.existsSync(iconFile)
    ? nativeImage.createFromPath(iconFile)
    : nativeImage.createEmpty();

  tray = new Tray(img);
  tray.setToolTip('FAST — Intermittent Fasting Tracker');

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Show / Hide FAST',
      click: () => toggleWindowVisibility(),
    },
    { type: 'separator' },
    {
      label: 'Quick log water (+250 ml)',
      click: () => sendQuickAction('quick-water'),
    },
    {
      label: 'Log weight',
      click: () => sendQuickAction('focus-weight'),
    },
    {
      label: 'View history',
      click: () => sendQuickAction('open-history'),
    },
    { type: 'separator' },
    {
      label: 'Quit FAST',
      click: () => {
        isQuitting = true;
        app.quit();
      },
    },
  ]);

  tray.setContextMenu(contextMenu);
  tray.on('click', () => toggleWindowVisibility());
}

function registerShortcuts(): void {
  try {
    globalShortcut.register('Alt+Shift+F', () => toggleWindowVisibility());
    globalShortcut.register('CommandOrControl+Shift+W', () => sendQuickAction('quick-water'));
    globalShortcut.register('CommandOrControl+Shift+E', () => sendQuickAction('focus-weight'));
  } catch {
    // Ignore shortcut registration failures if already bound by another app
  }
}

function createWindow(): void {
  const iconPath = resolveAssetPath('icon.png');

  mainWindow = new BrowserWindow({
    width: 1100,
    height: 820,
    useContentSize: true,
    minWidth: 580,
    minHeight: 720,
    title: 'FAST',
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    backgroundColor: '#f4f5f8',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  Menu.setApplicationMenu(null);

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  const devUrl =
    process.env.VITE_DEV_SERVER_URL ||
    (process.env.NODE_ENV === 'development' ? 'http://localhost:5173' : '');

  if (devUrl) {
    mainWindow.loadURL(devUrl);
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  // Minimize to tray on close unless quitting explicitly
  mainWindow.on('close', (event) => {
    if (!isQuitting && tray) {
      event.preventDefault();
      mainWindow?.hide();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.setAppUserModelId('com.vojislav77.fast');

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    showAndFocusWindow();
  });

  app.whenReady().then(() => {
    createWindow();
    createTray();
    registerShortcuts();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
      } else {
        showAndFocusWindow();
      }
    });
  });
}

app.on('before-quit', () => {
  isQuitting = true;
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

ipcMain.handle('notify:show', (_event, title: string, body: string) => {
  if (Notification.isSupported()) {
    const icon = resolveAssetPath('icon.png');
    new Notification({
      title,
      body,
      icon: fs.existsSync(icon) ? icon : undefined,
    }).show();
    return true;
  }
  return false;
});

ipcMain.handle('export:csv', async (_event, csvContent: string, defaultName: string) => {
  if (!mainWindow) return { saved: false };
  const result = await dialog.showSaveDialog(mainWindow, {
    title: 'Export Fasting History',
    defaultPath: defaultName,
    filters: [{ name: 'CSV Files', extensions: ['csv'] }],
  });
  if (result.canceled || !result.filePath) {
    return { saved: false };
  }
  fs.writeFileSync(result.filePath, csvContent, 'utf-8');
  return { saved: true, filePath: result.filePath };
});

ipcMain.handle('window:setThemeBackground', (_event, theme: 'light' | 'dark') => {
  if (!mainWindow) return;
  mainWindow.setBackgroundColor(theme === 'dark' ? '#181b22' : '#f4f5f8');
});
