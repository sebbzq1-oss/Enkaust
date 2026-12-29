// Vlastní kurzor Enkaustu: ukazuje, kam aplikace míří a co mačká. Kurzorem uživatele nikdy nehýbe.
const { BrowserWindow, screen } = require('electron'); const path = require('node:path'), { spawn } = require('node:child_process'); const win = require('./win'); const spi = win.spi;
const ODDELENA = process.env.ENKAUST_TEST ? +(process.env.ENKAUST_ODDELENA || 0) : 0; // na oddělené zkušební ploše doručí Windows klik až po dvou vteřinách
class Kurzor {
  constructor({ log, cestaRuky, domov, vsakni, tuk, vzhled }) { this.tuk = tuk; this.vzhled = vzhled; this.log = log; this.cestaRuky = cestaRuky; this.domov = domov; this.vsakni = vsakni; this.i = 0; this.ceka = new Map(); this.videt = false; }
  // --- ruka: hledání a mačkání prvků přes usnadnění přístupu Windows ---
  posli(co, d = {}, limit = 4000) {
    if (!this.p || this.p.exitCode != null) {
      const p = this.p = spawn(this.cestaRuky, [], { windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'] }); win.sRodicem(p.pid); let b = Buffer.alloc(0); p.on('error', () => { }); p.stdin.on('error', () => { }); p.on('exit', () => { for (const f of this.ceka.values()) f({ chyba: 'ruka skončila' }); this.ceka.clear(); });
      p.stdout.on('data', x => { b = Buffer.concat([b, x]); let k; while ((k = b.indexOf(10)) >= 0) { let j; try { j = JSON.parse(b.subarray(0, k).toString('utf8')); } catch { } b = b.subarray(k + 1); if (j) { this.ceka.get(j.i)?.(j); this.ceka.delete(j.i); } } });
    }
    const i = ++this.i; return new Promise((ok, ne) => { const t = setTimeout(() => { this.ceka.delete(i); ne(new Error('okno neodpovídá')); if (co === 'seznam') { try { this.p.kill(); } catch { } } }, limit); this.ceka.set(i, j => { clearTimeout(t); 'chyba' in j ? ne(new Error(j.chyba || 'okno neodpovědělo')) : co === 'klik' && ODDELENA ? setTimeout(() => ok(j.v), ODDELENA) : ok(j.v); }); this.p.stdin.write(JSON.stringify({ i, co, ...d }) + '\n'); });
  }
  seznam(h, typy, limit, probud) { return this.posli('seznam', { h: Number(h), typy, ...(probud ? { probud: 1 } : {}) }, limit); }
  // --- kreslení ---
  async okno() {
    if (this.w && !this.w.isDestroyed()) return; const w = this.w = new BrowserWindow({ show: false, frame: false, transparent: true, resizable: false, movable: false, focusable: false, skipTaskbar: true, alwaysOnTop: true, hasShadow: false, fullscreenable: false, title: 'Enkaust kurzor', webPreferences: { preload: path.join(__dirname, 'preload.js'), backgroundThrottling: false, sandbox: true } });
    w.setIgnoreMouseEvents(true); w.setAlwaysOnTop(true, 'screen-saver', 1); await w.loadURL('enkaust://ui/kurzor.html');
  }
  ui(typ, d = {}) { if (this.w && !this.w.isDestroyed()) this.w.webContents.send('ui', { typ, ...d }); }
  dip(r) { const a = screen.screenToDipPoint({ x: Math.round(r.x), y: Math.round(r.y) }), b = screen.screenToDipPoint({ x: Math.round(r.x + r.w), y: Math.round(r.y + r.h) }); return { x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y }; }
  // r = obdélník prvku ve skutečných bodech obrazovky
  async jed(r, vedle) {
    const q = this.dip(r), c = vedle ? { x: q.x + q.w * .94, y: q.y + q.h * .92 } : { x: q.x + q.w * (q.w > 260 ? .22 : .5), y: q.y + q.h * .55 }, d = screen.getDisplayNearestPoint({ x: Math.round(c.x), y: Math.round(c.y) }), b = d.bounds;
    if (!this.videt || this.d?.id !== d.id) {
      await this.okno(); const byl = this.videt; if (byl) { this.ui('zmiz', { ms: 200 }); await spi(210); } this.d = d; this.w.setBounds({ x: b.x, y: b.y, width: b.width, height: b.height - 1 }); if (!this.w.isVisible()) this.w.showInactive(); this.w.setAlwaysOnTop(true, 'screen-saver', 1);
      const k = this.domov(); this.x = Math.max(20, Math.min(b.width - 20, k.x - b.x)); this.y = Math.max(12, Math.min(b.height - 20, k.y - b.y)); clearTimeout(this.t); this.videt = true; this.ui('vzhled', { N: this.vzhled() }); await spi(30); this.ui('start', { x: this.x, y: this.y, nechej: this.sZnackami && !byl }); this.vsakni(); await spi(130);
    }
    const x = c.x - b.x, y = c.y - b.y, ms = Math.round(Math.max(160, Math.min(340, 145 + Math.hypot(x - this.x, y - this.y) * .18))); this.ui('jed', { x, y, ms }); this.x = x; this.y = y; await spi(ms + 10);
  }
  // čísla u všeho, na co jde kliknout; prázdný seznam je schová
  async cisla(v, r) {
    if (!v.length) { this.ui('cisla', { v: [] }); this.sCisly = false; clearTimeout(this.t); this.t = setTimeout(() => this.schovat(), 400); return; }
    await this.okno(); const q = this.dip(r), d = screen.getDisplayNearestPoint({ x: Math.round(q.x + q.w / 2), y: Math.round(q.y + q.h / 2) }), b = d.bounds; this.sCisly = true; clearTimeout(this.t); if (this.videt) { this.videt = false; this.ui('zmiz', { ms: 120 }); await spi(140); } this.d = d;
    this.w.setBounds({ x: b.x, y: b.y, width: b.width, height: b.height - 1 }); if (!this.w.isVisible()) this.w.showInactive(); this.w.setAlwaysOnTop(true, 'screen-saver', 1); this.ui('vzhled', { N: this.vzhled() }); await spi(30);
    this.ui('cisla', { v: v.map((e, i) => { const z = this.dip(e); return { c: i + 1, x: z.x - b.x, y: z.y - b.y, w: z.w, h: z.h }; }), W: b.width, H: b.height });
  }
  // značky na obrazovce: zvýrazňovač, podtržení, šipka, kroužek. Zůstanou, dokud je někdo nesmaže, i když kurzor odejde.
  async znacky(v, { hned, pridej } = {}) {
    if (!v?.length) { if (!this.sZnackami) return; if (!pridej) { this.ui('znacky', { v: null, hned }); if (!hned) { this.sZnackami = false; clearTimeout(this.t); this.t = setTimeout(() => this.schovat(), 400); } } return; }
    const q = this.dip(v[0].r[0]), d = screen.getDisplayNearestPoint({ x: Math.round(q.x + q.w / 2), y: Math.round(q.y + q.h / 2) }), b = d.bounds; await this.okno(); clearTimeout(this.t); this.sZnackami = true;
    if (!this.videt || this.d?.id !== d.id || !this.w.isVisible()) { this.d = d; this.w.setBounds({ x: b.x, y: b.y, width: b.width, height: b.height - 1 }); if (!this.w.isVisible()) this.w.showInactive(); this.w.setAlwaysOnTop(true, 'screen-saver', 1); this.ui('vzhled', { N: this.vzhled() }); await spi(30); }
    this.ui('znacky', { hned, pridej, v: v.map(z => ({ ...z, r: z.r.map(r => { const c = this.dip(r); return { x: c.x - b.x, y: c.y - b.y, w: c.w, h: c.h }; }) })) });
  }
  schovat() { if (!this.videt && !this.sCisly && !this.sZnackami && this.w && !this.w.isDestroyed()) this.w.hide(); }
  async klik() { this.ui('klik'); this.tuk?.(); await spi(60); }
  // co bylo ukázané naposledy, na to se dá říct „klikni na to“
  ukazane() { return this.ukaz0 && Date.now() - this.ukaz0.kdy < 60000 ? this.ukaz0.r : null; }
  kruh(r) { this.ukaz0 = { r, kdy: Date.now() }; const q = this.dip(r); this.ui('kruh', { x: q.x - this.d.bounds.x, y: q.y - this.d.bounds.y, w: q.w, h: q.h }); }
  async zmiz(hned) {
    if (!this.videt) return; this.videt = false; if (!hned) await spi(160); const k = this.domov(), b = this.d.bounds, domu = k.videt && k.x >= b.x && k.x < b.x + b.width && k.y >= b.y && k.y < b.y + b.height, ms = domu ? 520 : 420; this.ui('zmiz', { domu, x: k.x - b.x, y: k.y - b.y, ms });
    if (domu) setTimeout(this.vsakni, ms - 60); clearTimeout(this.t); this.t = setTimeout(() => this.schovat(), ms + 120);
  }
  konec() { try { this.p?.kill(); } catch { } }
}
module.exports = { Kurzor };
