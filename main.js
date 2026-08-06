const { app, BrowserWindow, ipcMain, clipboard, Tray, Menu, nativeImage, screen } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow = null;
let tray = null;
let lastClipboardText = '';
let clipboardCheckInterval = null;

// File path for persistence
const getStoragePath = () => path.join(app.getPath('userData'), 'pixel_paws_save.json');

function createWindow() {
  const primaryDisplay = screen.getPrimaryDisplay();
  const { width, height } = primaryDisplay.workAreaSize;

  const iconPath = path.join(__dirname, 'src', 'assets', 'icon.png');
  const appIcon = fs.existsSync(iconPath) ? nativeImage.createFromPath(iconPath) : null;

  mainWindow = new BrowserWindow({
    width: width,
    height: height,
    x: 0,
    y: 0,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    hasShadow: false,
    resizable: false,
    movable: false,
    fullscreenable: false,
    skipTaskbar: false,
    icon: appIcon,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false
    }
  });

  // On macOS, set floating window level above normal windows
  if (process.platform === 'darwin') {
    mainWindow.setAlwaysOnTop(true, 'floating', 1);
    mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  } else {
    mainWindow.setAlwaysOnTop(true, 'screen-saver');
  }

  // Initial mouse events setup
  mainWindow.setIgnoreMouseEvents(true, { forward: true });

  mainWindow.loadFile(path.join(__dirname, 'src', 'index.html'));

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function sendTrayAction(action, payload = null) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('tray-action', action, payload);
  }
}

function createTray() {
  try {
    const iconPath = path.join(__dirname, 'src', 'assets', 'tray-icon.png');
    let trayImage;

    if (fs.existsSync(iconPath)) {
      trayImage = nativeImage.createFromPath(iconPath);
      if (process.platform === 'darwin') {
        trayImage = trayImage.resize({ width: 18, height: 18 });
        trayImage.setTemplateImage(true); // Ensures high-visibility white/dark adaptation on macOS
      }
    } else {
      trayImage = nativeImage.createEmpty();
    }

    tray = new Tray(trayImage);
    tray.setToolTip('PixelPaws Desktop Dog Companion');

    const contextMenu = Menu.buildFromTemplate([
      { label: '🐶 PixelPaws Arcade', enabled: false },
      { type: 'separator' },
      {
        label: '🦴 Feed Bone Treat',
        click: () => sendTrayAction('feed')
      },
      {
        label: '🚨 Toggle Laser Pointer',
        click: () => sendTrayAction('toggle-laser')
      },
      {
        label: '🎮 Launch Minigames',
        click: () => sendTrayAction('open-modal', 'modalMinigames')
      },
      {
        label: '🎨 Change Dog Breed',
        submenu: [
          { label: '🐶 Cyber Pup', click: () => sendTrayAction('set-skin', 'dog') },
          { label: '🐕 Golden Retriever', click: () => sendTrayAction('set-skin', 'retriever') },
          { label: '🦊 Shiba Inu', click: () => sendTrayAction('set-skin', 'shiba') },
          { label: '🐺 Siberian Husky', click: () => sendTrayAction('set-skin', 'husky') }
        ]
      },
      {
        label: '👁️ Toggle HUD Dock',
        click: () => sendTrayAction('toggle-dock')
      },
      {
        label: '🏆 Badges & Achievements',
        click: () => sendTrayAction('open-modal', 'modalAchievements')
      },
      {
        label: '📊 High Scores',
        click: () => sendTrayAction('open-modal', 'modalScores')
      },
      { type: 'separator' },
      {
        label: '🎯 Reset Pup Position',
        click: () => sendTrayAction('reset-position')
      },
      {
        label: '🔊 Toggle Mute Sound',
        click: () => sendTrayAction('toggle-sound')
      },
      { type: 'separator' },
      {
        label: '❌ Quit PixelPaws',
        click: () => app.quit()
      }
    ]);

    tray.setContextMenu(contextMenu);

    tray.on('click', () => {
      if (mainWindow) {
        mainWindow.focus();
      }
    });

  } catch (err) {
    console.error('Error initializing Tray icon:', err);
  }
}

// Setup IPC Handlers
ipcMain.on('set-ignore-mouse-events', (event, ignore, options) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  if (win) {
    win.setIgnoreMouseEvents(ignore, options || { forward: true });
  }
});

ipcMain.handle('load-game-data', async () => {
  try {
    const filePath = getStoragePath();
    if (fs.existsSync(filePath)) {
      const data = fs.readFileSync(filePath, 'utf8');
      return JSON.parse(data);
    }
  } catch (err) {
    console.error('Error loading game data:', err);
  }
  return null;
});

ipcMain.handle('save-game-data', async (event, data) => {
  try {
    const filePath = getStoragePath();
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
    return { success: true };
  } catch (err) {
    console.error('Error saving game data:', err);
    return { success: false, error: err.message };
  }
});

// Clipboard monitoring
function startClipboardMonitor() {
  lastClipboardText = clipboard.readText();
  clipboardCheckInterval = setInterval(() => {
    if (!mainWindow) return;
    try {
      const currentText = clipboard.readText();
      if (currentText && currentText !== lastClipboardText && currentText.trim().length > 0) {
        lastClipboardText = currentText;
        mainWindow.webContents.send('clipboard-changed', {
          text: currentText.substring(0, 40),
          length: currentText.length
        });
      }
    } catch (e) {
      // Ignore clipboard read errors
    }
  }, 1200);
}

app.whenReady().then(() => {
  createWindow();
  createTray();
  startClipboardMonitor();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (clipboardCheckInterval) clearInterval(clipboardCheckInterval);
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
