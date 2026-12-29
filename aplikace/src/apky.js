// Seznam nainstalovaných programů a hledání podle toho, jak je člověk řekne (skloňování, překlepy).
const { execFile } = require('node:child_process'); const { bez } = require('./prikazy');
const JINAK = { 'pruzkumnik': 'explorer.exe', 'poznamkovy blok': 'notepad.exe', 'notepad': 'notepad.exe', 'spravce uloh': 'taskmgr.exe', 'ovladaci panely': 'control.exe', 'prikazovy radek': 'cmd.exe', 'chrome': '~google chrome', 'chrom': '~google chrome', 'krom': '~google chrome', 'prohlizec': '@prohlizec', 'internet': '@prohlizec', 'edge': '~microsoft edge', 'tymy': '~microsoft teams', 'teams': '~microsoft teams', 'exel': '~excel', 'ekcel': '~excel', 'vord': '~word', 'fotky': '~fotografie', 'terminal': '~terminal', 'hodiny': '~hodiny', 'obs': '~obs studio', 'roblox studio': '~roblox studio' };
const SPATNE = /odinstal|uninstall|readme|release notes|faq|help|manual|dokumentace|website|sdk\)|setup/i;
const kmen = s => bez(s).replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean).map(w => w.length > 4 ? w.replace(/(ovi|ove|em|ou|um|[aeiouy])$/, '') : w).join(' ');
function vzd(a, b) { const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 0; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; }
function skore(dotaz, jmeno) {
  const a = kmen(dotaz), b = kmen(jmeno); if (!a || !b) return 0; if (a === b) return 100;
  const wa = a.split(' '), wb = b.split(' ');
  if (wa.every(x => wb.includes(x))) return 90 - (wb.length - wa.length) * 3; if (b.startsWith(a) && a.length > 2) return 78 - (b.length - a.length) * .3;
  if (wa.every(x => wb.some(y => y.startsWith(x) && x.length > 2))) return 72 - wb.length;
  const s = a.replace(/ /g, ''), r = b.replace(/ /g, ''); if (s === r) return 95; const p = 1 - vzd(s, r) / Math.max(s.length, r.length); return p > .74 && s.length > 3 ? p * 80 : 0;
}
class Apky {
  constructor() { this.seznam = []; }
  nacti() { return this.cte ||= new Promise(r => execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', '[Console]::OutputEncoding=[Text.Encoding]::UTF8; Get-StartApps | ConvertTo-Json -Compress'], { windowsHide: true, maxBuffer: 5e6 }, (e, o) => { try { this.seznam = [].concat(JSON.parse(o)).filter(x => !SPATNE.test(x.Name)).map(x => ({ jmeno: x.Name, id: x.AppID })); } catch { } this.kdy = Date.now(); r(this.seznam.length); })).finally(() => { this.cte = null; }); }
  // hned po startu seznam ještě není celý a nově nainstalovaný program v něm chybí, proto se před „není tu“ načte znovu
  async jiste(co) { const x = this.najdi(co); if (x || Date.now() - (this.kdy || 0) < 60000) return x; await this.nacti(); return this.najdi(co); }
  najdi(co) {
    const n = bez(co).trim(); let cil = JINAK[n] || JINAK[Object.keys(JINAK).find(k => kmen(k) === kmen(n))];
    if (cil && cil[0] === '@') return { jmeno: 'Prohlížeč', web: 'https://www.google.com' }; if (cil && cil[0] !== '~') return { jmeno: co, exe: cil };
    const d = cil ? cil.slice(1) : co; const v = this.seznam.map(a => ({ a, s: skore(d, a.jmeno) })).filter(x => x.s >= 58).sort((x, y) => y.s - x.s || x.a.jmeno.length - y.a.jmeno.length)[0]; return v ? { ...v.a, skore: v.s } : null;
  }
}
module.exports = { Apky, skore };
