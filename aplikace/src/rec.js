// Přepis řeči přímo v počítači (whisper.cpp). Zvuk se nikam neposílá.
const { spawn, execFile } = require('node:child_process'); const fs = require('node:fs'), path = require('node:path'), net = require('node:net');
const { JMENO, OSLOVENI } = require('./znacka'), { nesmysl } = require('./mluva');
// ukázka, podle které přepis pozná české rozkazy a jména obchodů (změřeno v testy/rec/mereni.mjs)
const SLOVA = `${OSLOVENI}, otevři Alzu a najdi iPhone. Zavři záložku Instagram. Pusť Spotify, YouTube. Otevři Heureku, Datart, Bazoš, Allegro, Zboží.cz, Smarty, Notino, ČSFD, iDNES, Seznam, Booking, Gmail, Mapy.cz, Facebook, Messenger, WhatsApp, Discord, Steam, Excel, Word, Chrome. Najdi Karla Gotta.`;
// z ticha si přepis někdy vymyslí kus téhle ukázky; skutečný příkaz z ní je krátký a je slyšet
const zUkazky = (v, f, ukazka = SLOVA) => { const t = v.replace(/[.,]$/, ''); if (t.length < 15 || !ukazka.includes(t)) return false; let s = 0; for (const x of f) s += x * x; return (t.match(/,/g) || []).length > 2 || Math.sqrt(s / f.length) < .004; };
// věta navíc, kterou si přepis v hluku opsal z ukázky („Otevři Heureku.“), nebo tatáž věta pořád dokola
const holy = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(), vetyZ = t => t.split(/(?<=[.!?])\s+/).filter(x => holy(x)), UK = new Set(holy(SLOVA).split(' '));
const podezrele = t => { const V = vetyZ(t).map(holy); if (V.length > 1 && new Set(V.map(v => v.replace(/ /g, ''))).size < V.length) return true; return V.length > 1 && (new Set(V).size < V.length || V.some(v => v.split(' ').every(w => UK.has(w)))); };
const podobne = (a, b) => { const g = s => { const x = s.replace(/ /g, ''), r = []; for (let i = 0; i < x.length - 1; i++) r.push(x.slice(i, i + 2)); return r; }, A = g(holy(a)), B = new Set(g(holy(b))); return A.length ? A.filter(x => B.has(x)).length / A.length : 0; };
function jenSlysene(t, druhy) { const V = vetyZ(t), D = vetyZ(druhy), bylo = new Set(), o = V.filter(v => { const h = holy(v).replace(/ /g, ''); if (bylo.has(h)) return false; bylo.add(h); return D.some(d => podobne(v, d) >= .6); }); return o.length ? o.join(' ') : V.length && new Set(V.map(holy)).size === 1 ? V[0] : t; }
class Rec {
  constructor(koren, log, pidSoubor) { this.koren = koren; this.log = log; this.pidSoubor = pidSoubor; this.stav = 'vypnuto'; this.gpu = null; }
  async start() {
    if (process.env.ENKAUST_TEST === '1' && process.env.ENKAUST_BEZPOSLECHU) { this.stav = 'bezi'; return; } // zkoušky psaním poslech nepotřebují
    if (this.stav === 'bezi') return; if (this.start_) return this.start_; if (this.stav === 'chyba' && Date.now() - this.chybaKdy < 4000) throw new Error('Přepis řeči neběží');
    this.start_ = (async () => {
      this.stav = 'startuje'; await this.uklidStare();
      const maNv = this.gpu !== false && fs.existsSync(path.join(process.env.SystemRoot, 'System32', 'nvcuda.dll')) && fs.existsSync(path.join(this.koren, 'gpu', 'Release', 'whisper-server.exe')) && fs.existsSync(path.join(this.koren, 'modely', 'ggml-large-v3-turbo-q5_0.bin'));
      for (const g of maNv ? [true, false] : [false]) { try { await this.spust(g); this.gpu = g; this.stav = 'bezi'; this.log('přepis běží', g ? 'na grafice' : 'na procesoru'); return; } catch (e) { this.log('přepis se nespustil', g, e.message); this.zabij(); } }
      this.stav = 'chyba'; this.chybaKdy = Date.now(); throw new Error('Přepis řeči se nepodařilo spustit');
    })().finally(() => { this.start_ = null; });
    return this.start_;
  }
  uklidStare() { if (this.uklizeno) return Promise.resolve(); this.uklizeno = true; return new Promise(r => { let pid; try { pid = +fs.readFileSync(this.pidSoubor, 'utf8'); } catch { return r(); } execFile('tasklist', ['/fi', `PID eq ${pid}`, '/fo', 'csv', '/nh'], { windowsHide: true }, (e, o) => { if (o && o.includes('whisper-server')) try { process.kill(pid); } catch { } r(); }); }); }
  async spust(gpu) {
    const port = await new Promise((r, x) => { const s = net.createServer(); s.on('error', x); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
    const dir = path.join(this.koren, gpu ? 'gpu' : 'cpu', 'Release'), model = path.join(this.koren, 'modely', gpu ? 'ggml-large-v3-turbo-q5_0.bin' : 'ggml-small-q5_1.bin');
    const p = spawn(path.join(dir, 'whisper-server.exe'), ['-m', model, '-l', 'cs', '--host', '127.0.0.1', '--port', String(port), '--request-path', this.cesta = '/' + require('node:crypto').randomBytes(24).toString('hex') /* poslech klíč neumí, místo něj má tajnou adresu, při každém spuštění jinou */, '-t', String(Math.min(8, require('node:os').cpus().length)), ...(gpu ? ['-fa', '-bs', '5'] : [])], { cwd: dir, windowsHide: true, stdio: 'ignore' }); require('./win').sRodicem(p.pid);
    this.gpuBezi = gpu; this.p = p; this.port = port; let konec = false; p.on('error', () => { konec = true; }); p.on('exit', () => { konec = true; if (this.p === p && this.stav === 'bezi') { this.stav = 'vypnuto'; this.log('přepis spadl'); const t = Date.now(); this.pady = (this.pady || []).filter(x => t - x < 60000); if (this.pady.push(t) <= 3) this.start().then(() => this.log('přepis znovu běží'), () => { }); } });
    if (p.pid) fs.writeFileSync(this.pidSoubor, String(p.pid));
    const t0 = Date.now();
    for (; ;) { if (konec) throw new Error('proces skončil'); if (Date.now() - t0 > 30000) throw new Error('timeout'); try { await fetch(`http://127.0.0.1:${port}/`, { signal: AbortSignal.timeout(800) }); break; } catch { await new Promise(r => setTimeout(r, 80)); } }
    await this.dotaz(new Float32Array(16000), 180000); // zahřátí, na nové kartě poprvé trvá déle
  }
  wav(f) { const b = Buffer.alloc(44 + f.length * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + f.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(16000, 24); b.writeUInt32LE(32000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(f.length * 2, 40); for (let i = 0; i < f.length; i++) b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(f[i] * 32767))), 44 + i * 2); return b; }
  async dotaz(f, limit = 30000, cast = false, holy_ = false) {
    // jména, která jsou právě na obrazovce, přepis pozná líp („David Luu“, „Kosmicky oranžová“)
    const jm = !cast && this.p && this.gpuBezi ? (this.slova?.() || []).filter(x => !SLOVA.includes(x)).slice(0, 14) : [], ukazka = jm.length ? `${jm.join(', ')}. ${SLOVA}` : SLOVA; const d = new FormData(); d.append('file', new Blob([this.wav(f)]), 'a.wav'); d.append('response_format', cast ? 'json' : 'verbose_json'); d.append('temperature', '0'); if (cast) d.append('temperature_inc', '0'); else if (!holy_) d.append('prompt', ukazka);
    const r = await fetch(`http://127.0.0.1:${this.port}${this.cesta}/inference`, { method: 'POST', body: d, signal: AbortSignal.timeout(limit) }); const j = await r.json(); if (j.error) throw new Error(j.error); let v = (j.text || '').replace(/\s+/g, ' ').trim(); if (holy_) return v;
    if (!cast && podezrele(v)) { const v2 = await this.dotaz(f, 8000, false, true).catch(() => ''); if (v2) { const o = jenSlysene(v, v2); if (o !== v) { this.log('věta navíc v přepisu, poslechnuto znovu', JSON.stringify(v.slice(0, 120)), '→', JSON.stringify(o.slice(0, 80))); v = o; } } } if (nesmysl(v) || zUkazky(v, f, ukazka)) { if (!cast && v) this.log('přepis byl nesmysl, zahazuju', JSON.stringify(v.slice(0, 80))); return ''; }
    if (!cast) { // jak moc si je přepis jistý; vymyšlená věta z šumu má jistotu nízkou
      const S = (j.segments || []).filter(x => typeof x.avg_logprob === 'number'), n = S.reduce((a, x) => a + Math.max(1, x.tokens?.length || 1), 0), jist = S.length ? S.reduce((a, x) => a + x.avg_logprob * Math.max(1, x.tokens?.length || 1), 0) / n : null, ticho = S.length ? Math.max(...S.map(x => x.no_speech_prob ?? 0)) : null; this.posledni = { text: v, jist, ticho, kdy: Date.now() };
      if (jist != null) { this.log('jistota přepisu', jist.toFixed(2), 'ticho', (ticho ?? 0).toFixed(2)); if (jist < -1.3 || (ticho > .6 && jist < -.8)) { this.log('přepis si není jistý, zahazuju'); return ''; } } }
    return v;
  }
  async prepis(f, cast) {
    if (this.stav !== 'bezi') { if (cast) return ''; await this.start(); }
    if (f.length < 17600) { const g = new Float32Array(17600); g.set(f); f = g; } // krátká slova potřebují doplnit tichem
    return this.dotaz(f, 30000, cast);
  }
  zabij() { const p = this.p; this.p = null; if (p && p.exitCode == null) try { p.kill(); } catch { } }
  stop() { this.stav = 'vypnuto'; this.zabij(); }
}
module.exports = { Rec, podezrele, jenSlysene };
