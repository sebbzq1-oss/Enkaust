// „To jsem nechtěl“: vrátí, co Enkaust naposledy udělal. Každá akce, která jde vrátit, si sem uloží, jak na to.
class Vraceni {
  constructor(log) { this.log = log; this.z = []; this.vraci = false; this.sk = 0; }
  // jedno přání může udělat víc věcí, vrátí se najednou
  novaPrace() { this.sk++; }
  pridej(co, fn) { if (this.vraci) return; this.z.push({ co, fn, sk: this.sk, kdy: Date.now() }); if (this.z.length > 40) this.z.shift(); }
  cerstve(ms) { const p = this.z.at(-1); return !!p && Date.now() - p.kdy < ms; }
  // vrátí větu pro člověka, nebo nic, když není co vracet
  async vrat(ms = 5 * 60e3) {
    if (!this.cerstve(ms)) return null; const sk = this.z.at(-1).sk, v = []; while (this.z.length && this.z.at(-1).sk === sk) v.push(this.z.pop()); this.vraci = true; let ok = 0; const co = [];
    try { for (const x of v) { try { const r = await x.fn(); if (r === false) continue; ok++; if (!co.includes(x.co)) co.push(x.co); } catch (e) { this.log('vrácení se nepovedlo', x.co, e.message); } } } finally { this.vraci = false; }
    this.log('vráceno', ok, 'z', v.length); if (!ok) return 'Tohle už vrátit nejde'; return (co.length === 1 ? co[0] : 'Vrátil jsem to zpátky') + (ok < v.length ? ', ale ne úplně všechno' : '');
  }
}
module.exports = { Vraceni };
