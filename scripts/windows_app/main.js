// TANTAWE desktop game shell: one window, the game's own files, no browser chrome.
const { app, BrowserWindow, Menu, shell, session } = require('electron')
const path = require('path')
const fs = require('fs')
const { fileURLToPath } = require('url')

const CFG = JSON.parse(fs.readFileSync(path.join(__dirname, 'config.json'), 'utf8'))
const GAME_DIR = path.join(__dirname, 'game')
const ENTRY = path.join(GAME_DIR, CFG.entry)
const SITE = 'https://tntawym226-cmyk.github.io/'
const TITLE = CFG.title

function isInsideGame(target) {
  const p = path.resolve(target)
  if (!p.startsWith(path.resolve(GAME_DIR) + path.sep)) return false
  try {
    return fs.statSync(p).isFile()
  } catch (e) {
    return false
  }
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 480,
    minHeight: 360,
    backgroundColor: '#08090A',
    title: TITLE,
    show: false,
    autoHideMenuBar: true,
    icon: path.join(__dirname, 'icon.png'),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: false,
    },
  })

  Menu.setApplicationMenu(null)
  win.once('ready-to-show', () => win.show())
  win.loadFile(ENTRY)

  // Links out of the game (site home, APK, desktop zip) belong in his browser,
  // never in a second window of the app.
  const openOutside = (url) => {
    if (url.startsWith('file:')) {
      const rel = path.relative(path.dirname(GAME_DIR), fileURLToPath(url)).split(path.sep).join('/')
      url = SITE + rel.replace(/^\/+/, '')
    }
    shell.openExternal(url)
  }
  win.webContents.setWindowOpenHandler(({ url }) => {
    openOutside(url)
    return { action: 'deny' }
  })
  win.webContents.on('will-navigate', (event, url) => {
    if (url.startsWith('file:') && isInsideGame(fileURLToPath(url))) return
    event.preventDefault()
    openOutside(url)
  })
}

app.whenReady().then(async () => {
  // The games register a service worker. Left behind, it intercepts the bundled
  // file:// page on the next launch and the load dies with ERR_FAILED, so clear
  // it every time: these apps read their own files and need no worker.
  try {
    await session.defaultSession.clearStorageData({
      storages: ['serviceworkers', 'cachestorage'],
    })
  } catch (err) {
    // nothing to clear on a first run
  }
  createWindow()
})
app.on('window-all-closed', () => app.quit())
