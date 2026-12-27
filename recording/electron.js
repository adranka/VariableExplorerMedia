const { app, BrowserWindow, session } = require('electron');
const path = require('path');
app.whenReady().then(() => {
  session.defaultSession.on('will-download', (e, item) => item.setSavePath(path.join(process.env.DLDIR, item.getFilename())));
  const w = new BrowserWindow({ width: 1440, height: 810, useContentSize: true, frame: false, webPreferences: { backgroundThrottling: false } });
  w.loadURL('about:blank');
});
