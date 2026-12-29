// Mluvení: hlas běží přímo v počítači v odděleném procesu. Když by nešel, kapka použije hlas Windows.
const { sRodicem } = require('./win'), { utilityProcess } = require('electron'), fs = require('node:fs'), path = require('node:path');
const HLASY = { F1: 'Žena 1', F2: 'Žena 2', F3: 'Žena 3', F4: 'Žena 4', F5: 'Žena 5', M1: 'Muž 1', M2: 'Muž 2', M3: 'Muž 3', M4: 'Muž 4', M5: 'Muž 5' };
class Hlas {
  constructor(slozka, log, na) { Object.assign(this, { slozka, log, na, ceka: null }); this.je = fs.existsSync(path.join(slozka, 'onnx', 'vocoder.onnx')); }
  priprav() {
    if (!this.je) return false; if (this.p) return true; const p = this.p = utilityProcess.fork(path.join(__dirname, 'hlas_proces.js'), [this.slozka], { serviceName: 'Enkaust hlas' }); p.on('spawn', () => sRodicem(p.pid));
    p.on('message', m => { if (m.log) this.log(m.log); if (m.id != null) { if (m.konec || m.nahradni) this.ceka = null; this.na({ id: m.id, veta: m.veta, pcm: m.pcm, sr: m.sr, pauza: m.pauza, konec: m.konec, nahradni: m.nahradni }); } });
    p.on('exit', c => { if (this.p !== p) return; this.p = null; this.log('hlas skončil', c); const id = this.ceka; this.ceka = null; if (id != null) this.na({ id, nahradni: true }); }); return true;
  }
  ctu(ix) { this.p?.postMessage({ ix }); }
  rekni(id, text, hlas, rychlost, casti) { if (!this.priprav()) return this.na({ id, nahradni: true }); this.ceka = id; this.p.postMessage({ id, text, hlas: HLASY[hlas] ? hlas : 'F1', rychlost, casti }); }
  mlc() { this.ceka = null; this.p?.postMessage({ stop: true }); }
  stop() { const p = this.p; this.p = null; this.ceka = null; try { p?.kill(); } catch { } }
}
module.exports = { Hlas, HLASY };
