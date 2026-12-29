// Samokontrola: při startu ověří, že žádná důležitá část nechybí. Co jde stáhnout po jednom souboru, samo doplní na pozadí.
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const velikost = f => { try { return fs.statSync(f).size; } catch { return -1; } };
async function otisk(f, vzor) { const git = vzor.startsWith('git:'), h = crypto.createHash(git ? 'sha1' : 'sha256'); if (git) h.update(`blob ${velikost(f)}\0`); for await (const b of fs.createReadStream(f, { highWaterMark: 1 << 20 })) h.update(b); return (git ? 'git:' : '') + h.digest('hex'); }
class Dily {
  // S je soupis dílů, data složka s díly, mozek složka s mozkem, jinde(kam) řekne, že díl leží přibalený u programu
  constructor(S, data, mozek, log, jinde = () => false) { Object.assign(this, { S, data, mozek, log, jinde }); this.stahuje = null; }
  get vyber() { try { return JSON.parse(fs.readFileSync(path.join(this.mozek, 'vyber.json'), 'utf8')); } catch { return null; } }
  // který model je nainstalovaný, se pozná podle velikosti souboru, takže nezáleží na jeho jménu
  oci() { const v = this.vyber; if (!v?.model) return null; const n = velikost(path.join(this.mozek, v.model)), m = Object.values(this.S.mozky).find(x => x.soubory[0].velikost === n); if (!m) return null; const jmena = [v.obraz, v.model.replace(/\.gguf$/, '-obraz.gguf'), path.basename(m.obraz.kam)].filter(Boolean), je = jmena.find(x => velikost(path.join(this.mozek, x)) === m.obraz.velikost); return { dil: m.obraz, je, kam: path.join(this.mozek, je || jmena.at(-1)), v }; }
  uloz(v) { const f = path.join(this.mozek, 'vyber.json'); fs.writeFileSync(f + '.cast', JSON.stringify(v)); fs.renameSync(f + '.cast', f); }
  zkontroluj() {
    const v = []; const o = this.oci(); if (o) { if (!o.je) v.push({ ...o.dil, cil: o.kam, co: 'čtení obrazovky', oci: true }); else if (o.v.obraz !== o.je) { this.uloz({ ...o.v, obraz: o.je }); this.log('čtení obrazovky bylo na disku, jen se nepoužívalo, zapnuto'); this.zmena = true; } }
    const n = this.vyber?.mensi, mn = n?.model && Object.values(this.S.mozky).find(x => x.jmeno === n.jmeno); if (mn) for (const [f, d, co] of [[n.model, mn.soubory[0], 'menší mozek'], [n.obraz, mn.obraz, 'čtení obrazovky']]) if (f && velikost(path.join(this.mozek, f)) !== d.velikost) v.push({ ...d, cil: path.join(this.mozek, f), co });
    for (const [co, d] of [...this.S.hlas.map(d => ['hlas', d]), ...this.S.poslech.cpu.filter(d => !d.zip).map(d => ['poslech', d])]) if (!this.jinde(d.kam, d.velikost) && velikost(path.join(this.data, d.kam)) !== d.velikost) v.push({ ...d, cil: path.join(this.data, d.kam), co }); return v;
  }
  // stažení navazuje tam, kde minule skončilo, a do programu se dostane jen soubor se správným otiskem
  async stahni(d, smi = () => true) {
    fs.mkdirSync(path.dirname(d.cil), { recursive: true }); const c = d.cil + '.cast'; for (let i = 0; i < 6; i++) {
      let ma = Math.max(0, velikost(c)); if (ma > d.velikost) { fs.rmSync(c); ma = 0; } if (ma < d.velikost) try { const r = await fetch(d.url, { headers: ma ? { range: `bytes=${ma}-` } : {}, signal: AbortSignal.timeout(3600e3) }); if (!r.ok) throw new Error('HTTP ' + r.status); const w = fs.createWriteStream(c, { flags: ma && r.status === 206 ? 'a' : 'w' }); try { for await (const b of r.body) { if (!smi()) throw new Error('PAUZA'); if (!w.write(b)) await new Promise(x => w.once('drain', x)); } } finally { await new Promise(x => w.end(x)); } } catch (e) { if (e.message === 'PAUZA') return false; this.log('stahování', d.co, e.message); await new Promise(r => setTimeout(r, 4000 * (i + 1))); continue; }
      if (velikost(c) !== d.velikost) continue; if (await otisk(c, d.otisk) !== d.otisk) { this.log('špatný otisk', d.co); fs.rmSync(c); continue; } fs.rmSync(d.cil, { force: true }); fs.renameSync(c, d.cil); return true;
    } return false;
  }
  doplnit(smi) { return this.stahuje ||= (async () => { let n = 0; for (const d of this.zkontroluj()) { this.log('chybí', d.co, Math.round(d.velikost / 1e6) + ' MB, stahuju'); if (await this.stahni(d, smi)) { n++; if (d.oci) { this.uloz({ ...this.vyber, obraz: path.basename(d.cil) }); this.zmena = true; } this.log('doplněno', d.co); } } return n; })().finally(() => { this.stahuje = null; }); }
}
module.exports = { Dily, otisk };
