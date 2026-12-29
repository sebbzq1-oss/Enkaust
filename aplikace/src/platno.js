// Převede kresbu na obrázek ve skrytém okně.
const { BrowserWindow, nativeImage } = require('electron');
async function obrazek(svg, sirka = 1400) {
  const w = new BrowserWindow({ show: false, width: 200, height: 100, webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false } });
  try { await w.loadURL('about:blank'); const d = await w.webContents.executeJavaScript(`new Promise((ok, ne) => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = ${sirka}; c.height = Math.round(${sirka} * i.height / i.width); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(i, 0, 0, c.width, c.height); ok(c.toDataURL('image/png')); }; i.onerror = () => ne(new Error('kresba')); i.src = ${JSON.stringify('data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64'))}; })`); return nativeImage.createFromDataURL(d); } finally { w.destroy(); }
}
module.exports = { obrazek };
