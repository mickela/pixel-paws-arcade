const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  setIgnoreMouseEvents: (ignore, options) => {
    ipcRenderer.send('set-ignore-mouse-events', ignore, options);
  },
  loadGameData: () => ipcRenderer.invoke('load-game-data'),
  saveGameData: (data) => ipcRenderer.invoke('save-game-data', data),
  onClipboardChanged: (callback) => {
    const subscription = (event, data) => callback(data);
    ipcRenderer.on('clipboard-changed', subscription);
    return () => ipcRenderer.removeListener('clipboard-changed', subscription);
  },
  onTrayAction: (callback) => {
    const subscription = (event, action, payload) => callback(action, payload);
    ipcRenderer.on('tray-action', subscription);
    return () => ipcRenderer.removeListener('tray-action', subscription);
  }
});
