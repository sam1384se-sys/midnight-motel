'use strict';
/* Midnight Motel for Windows: one full-screen window around the game page. No network use of its own, no access to the computer's files. The microphone is opened only when the player switches voice chat on. */
const { app, BrowserWindow, session, shell } = require('electron'), path = require('path');
app.commandLine.appendSwitch('force_high_performance_gpu');           /* laptops: use the strong graphics chip */
for (const k of ['disable-component-update', 'disable-background-networking', 'disable-domain-reliability', 'no-pings']) app.commandLine.appendSwitch(k);   /* the shell itself never calls anyone */
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.setPath('userData', path.join(app.getPath('appData'), 'Midnight Motel'));   /* saves live here and survive updates */
if (!app.requestSingleInstanceLock()) app.quit();
else {
  let w = null;
  /* a way out of full screen for people who do not know Alt+F4 */
  const EXIT = `(() => { const add = () => { const m = document.querySelector('#title .menu'); if (!m || m.querySelector('.quit')) return; const b = document.createElement('button'); b.className = 'quit'; b.textContent = document.documentElement.lang === 'fa' ? 'خروج از بازی' : 'Quit game'; b.onclick = e => { e.stopPropagation(); window.close(); }; m.append(b); }; new MutationObserver(add).observe(document.getElementById('title'), { childList: true, subtree: true }); add(); })()`;
  const open = () => {
    w = new BrowserWindow({ width: 1280, height: 720, minWidth: 800, minHeight: 450, fullscreen: !process.argv.includes('--window'), backgroundColor: '#05070c', autoHideMenuBar: true, show: false, title: 'Midnight Motel', icon: path.join(__dirname, 'icon.ico'), webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: false, spellcheck: false } });
    w.removeMenu();
    w.once('ready-to-show', () => w.show());
    w.webContents.on('dom-ready', () => w.webContents.executeJavaScript(EXIT).catch(() => { }));
    w.webContents.on('before-input-event', (e, k) => { if (k.type !== 'keyDown') return; if (k.key === 'F11' || k.key === 'Enter' && k.alt) { w.setFullScreen(!w.isFullScreen()); e.preventDefault(); } });
    w.webContents.setWindowOpenHandler(({ url }) => { if (url === 'https://www.instagram.com/saman_designer_/') shell.openExternal(url); return { action: 'deny' }; });   /* the one link in the game opens in the normal browser */
    w.webContents.on('will-navigate', (e, u) => { if (u.split('#')[0] !== w.webContents.getURL().split('#')[0]) e.preventDefault(); });
    w.webContents.on('render-process-gone', (e, d) => { if (d.reason !== 'clean-exit') w.reload(); });
    w.on('closed', () => { w = null; });
    w.loadFile(path.join(__dirname, 'index.html'));
  };
  app.on('second-instance', () => { if (w) { if (w.isMinimized()) w.restore(); w.focus(); } });
  app.whenReady().then(() => {
    session.defaultSession.setPermissionRequestHandler((c, p, ok, d) => ok(p === 'media' ? !!d && Array.isArray(d.mediaTypes) && d.mediaTypes.length === 1 && d.mediaTypes[0] === 'audio' : ['pointerLock', 'fullscreen', 'clipboard-sanitized-write', 'keyboardLock'].includes(p)));
    session.defaultSession.setSpellCheckerEnabled(false);
    open();
  });
  app.on('window-all-closed', () => app.quit());
}
