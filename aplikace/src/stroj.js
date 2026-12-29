// Spouští jazykový model přímo v počítači (llama.cpp). Vybere silnější grafiku, a když nestačí nebo běží hra, použije procesor.
const { spawn, execFile } = require('node:child_process'); const fs = require('node:fs'), path = require('node:path'), net = require('node:net'), os = require('node:os');
const SLABA = /radeon\(tm\) graphics|radeon graphics|\b(?:uhd|iris|hd) graphics|intel\(r\) graphics|vega \d+ graphics|llvmpipe|microsoft basic|\d{3}m\b/i;
const spust = (e, a, ms) => new Promise(r => execFile(e, a, { windowsHide: true, timeout: ms, cwd: path.dirname(e) }, (x, o, s) => r(String(o) + String(s))));
class Stroj {
  // slozka: llama\llama-server.exe, vyber.json {model, obraz, kde}
  constructor(slozka, log, hra) { this.slozka = slozka; this.log = log; this.hra = hra || (() => false); this.stav = 'vypnuto'; this.rezerva = 2200; this.pomalu = 0; this.pid = path.join(os.tmpdir(), 'enkaust-mozek-' + require('node:crypto').createHash('md5').update(path.resolve(slozka || '').toLowerCase()).digest('hex').slice(0, 8) + '.pid'); }
  get vyber() { try { const v = JSON.parse(fs.readFileSync(path.join(this.slozka, 'vyber.json'), 'utf8')); return v.model && fs.existsSync(path.join(this.slozka, v.model)) && fs.existsSync(this.exe) ? v : null; } catch { return null; } }
  get exe() { return path.join(this.slozka, 'llama', 'llama-server.exe'); }
  // nejsilnější samostatná grafika, na kterou se model vejde; malá grafika v procesoru by ho jen zdržovala
  async grafika(potreba) { const vypis = this.karty || await spust(this.exe, ['--list-devices'], 15000), v = [...vypis.matchAll(/^\s*(Vulkan\d+|CUDA\d+):\s*(.+?)\s*\((\d+) MiB, (\d+) MiB free\)/gm)].map(m => ({ id: m[1], jmeno: m[2], mb: +m[3], volno: +m[4] })).filter(x => !SLABA.test(x.jmeno)).sort((a, b) => b.mb - a.mb); const g = v.find(x => x.mb >= potreba + 900) || null; if (!g) return null; this.karty = vypis; /* karta se za běhu nemění, volné místo se počítá níž */
    // co drží ostatní programy (hra, Blender, prohlížeč), se od volného místa musí odečíst; výpis výš je nevidí
    const uplynulo = Date.now() - (this.zabito || 0); if (uplynulo < 900) await new Promise(r => setTimeout(r, 900 - uplynulo)); const drzi = require('./win').grafikaObsazeno(), vidi = g.volno; if (drzi) g.volno = Math.max(0, g.mb - drzi - 250); g.skryto = vidi - g.volno; return g; }
  // co se spustilo během hry na procesoru, se po hře přesune na grafiku
  start() { if (this.stav === 'bezi' && this.kvuliHre && !this.hra()) { this.log('po hře zpátky na grafiku'); this.stop(); } if (this.stav === 'bezi') return Promise.resolve(); return this.slib ||= this.pust().finally(() => { this.slib = null; }); }
  async pust() {
    const v0 = this.vyber; if (!v0) throw new Error('NENI'); this.stav = 'startuje'; await this.uklid(); const v = await this.vejde(v0), m = path.join(this.slozka, v.model), mb = fs.statSync(m).size / 1048576, hraje = this.hra(), g = v.kde === 'cpu' || hraje ? null : await this.grafika(mb); this.kvuliHre = v.kde !== 'cpu' && hraje;
    for (const kde of g ? [g, null] : [null]) { try { await this.proces(m, v, kde); this.kde = kde ? 'gpu' : 'cpu'; this.jmeno = kde?.jmeno || 'procesor'; this.stav = 'bezi'; this.modelTed = v.model; this.log('mozek běží:', path.basename(m), 'na', this.jmeno); return; } catch (e) { this.log('mozek se nespustil', kde?.jmeno || 'procesor', e.message); this.zabij(); } } this.stav = 'vypnuto'; throw new Error('MOZEK');
  }
  // velký model jen tehdy, když vedle otevřených programů zbude dost místa; přecpaná paměť zpomalí celý počítač i odpovědi
  async vejde(v) {
    const n = v.mensi; if (!this.vykonny?.() && !this.chceVelky && n?.model && fs.existsSync(path.join(this.slozka, n.model)) && (!v.obraz || n.obraz && fs.existsSync(path.join(this.slozka, n.obraz)))) return { ...v, ...n }; /* běžný chod: menší mozek zvládl všech 76 zkušebních úkolů a bere polovinu paměti */ if (!n?.model || !fs.existsSync(path.join(this.slozka, n.model)) || (v.obraz && !(n.obraz && fs.existsSync(path.join(this.slozka, n.obraz))))) return v; /* menší mozek bez očí by neviděl na obrazovku */ const mb = x => { try { return fs.statSync(path.join(this.slozka, x)).size / 1048576; } catch { return 0; } }, chce = mb(v.model) + mb(v.obraz || ''), pamet = require('./win').pametVolna(), g = v.kde === 'cpu' ? null : await this.grafika(mb(v.model));
    const maly = this.hra() || pamet < chce + 8500 || (g && g.volno < chce + 2600); this.log(`volná paměť ${pamet} MB, na grafice ${g?.volno ?? 0} MB, beru ${maly ? 'menší' : 'větší'} mozek`); return maly ? { ...v, ...n } : v;
  }
  // na psaní dokumentů si krátce vezme větší mozek; když se nevejde nebo běží hra, zůstane u menšího
  async velky(signal) {
    const v = this.vyber; if (!v?.mensi?.model || this.vykonny?.() || this.hra() || this.modelTed === v.model) return false;
    this.chceVelky = true; try { if (this.slib) await this.slib.catch(() => { }); if (this.modelTed !== v.model) { this.stop(); await this.start(); } } finally { this.chceVelky = false; } if (signal?.aborted) throw new Error('ZRUSENO'); return this.modelTed === v.model;
  }
  uklid() { if (this.uklizeno) return Promise.resolve(); this.uklizeno = true; /* zbytek po pádu hledá jen jednou po startu */ return new Promise(r => { let p; try { p = +fs.readFileSync(this.pid, 'utf8'); } catch { return r(); } execFile('tasklist', ['/fi', `PID eq ${p}`, '/fo', 'csv', '/nh'], { windowsHide: true }, (e, o) => { if (o && o.includes('llama-server')) try { process.kill(p); } catch { } r(); }); }); }
  async proces(m, v, g) {
    const port = await new Promise((r, x) => { const s = net.createServer(); s.on('error', x); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); }), jader = Math.max(2, Math.min(8, Math.floor(os.cpus().length / 2))), obr = v.obraz && fs.existsSync(path.join(this.slozka, v.obraz)) ? ['--mmproj', path.join(this.slozka, v.obraz)] : [];
    const p = spawn(this.exe, ['-m', m, '--host', '127.0.0.1', '--port', String(port), '-c', g ? '12288' : '8192', '-np', '1', '--jinja', '--reasoning-budget', '0', '--cache-ram', g ? '300' : '500', '-cms', '64', ...obr, '--poll', '0', ...(g ? ['--device', g.id, '-lm', 'none', /* bez toho leží celý model ještě jednou v obyčejné paměti */ ...(g.volno > (fs.statSync(m).size + (obr[1] ? fs.statSync(obr[1]).size : 0)) / 1048576 + 1500 + this.rezerva ? ['-ngl', '99', '-fit', 'off'] : ['-ngl', 'auto', '--fit-target', String(Math.max(this.rezerva, (g.skryto || 0) + 1200 + this.rezerva - 2200))]), '-fa', 'on'] : ['--device', 'none', '-t', String(jader)])], { cwd: path.dirname(this.exe), windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'], env: { ...process.env, GGML_VK_DISABLE_HOST_VISIBLE_VIDMEM: '1', /* mozek odpoví jen tomuhle programu: klíč je při každém spuštění nový a cizí stránky ani programy ho neznají */ LLAMA_API_KEY: this.klic = require('node:crypto').randomBytes(32).toString('hex'), LLAMA_ARG_CORS_ORIGINS: 'localhost', LLAMA_ARG_ENDPOINT_SLOTS: '0', LLAMA_ARG_UI: '0', LLAMA_ARG_WEBUI: '0' } }); require('./win').sRodicem(p.pid); // bez toho Windows odsune většinu modelu z grafiky do obyčejné paměti a je desetkrát pomalejší
    this.p = p; this.port = port; let konec = false, konecny = ''; p.stderr.on('data', x => { konecny = (konecny + x).slice(-1500); }); p.on('error', () => { konec = true; }); p.on('exit', (kod, sig) => { konec = true; if (this.p === p) { this.p = null; if (this.stav === 'bezi') { this.stav = 'vypnuto'; this.log('mozek se zastavil', kod, sig, konecny.replace(/\s+/g, ' ').slice(-600)); } } }); if (p.pid) { fs.writeFileSync(this.pid, String(p.pid)); if (!g) try { os.setPriority(p.pid, 10); } catch { } }
    for (const t0 = Date.now(); ;) { if (konec) throw new Error('proces skončil'); if (Date.now() - t0 > 90000) throw new Error('timeout'); try { if ((await fetch(`http://127.0.0.1:${port}/health`, { signal: AbortSignal.timeout(800) })).ok) break; } catch { } await new Promise(r => setTimeout(r, 40)); }
  }
  async rekni({ system, obsah, schema, max = 500, limit = 90000, signal, predem }) {
    if (!predem) { this.predehrev?.abort(); this.pracuje = (this.pracuje || 0) + 1; try { return await this.rekni_({ system, obsah, schema, max, limit, signal }); } finally { this.pracuje--; this.kdyPrace = Date.now(); } } return this.rekni_({ system, obsah, schema, max, limit, signal });
  }
  async rekni_({ system, obsah, schema, max, limit, signal }) {
    await this.start(); this.kdy = Date.now(); const s = AbortSignal.any([AbortSignal.timeout(limit), ...(signal ? [signal] : [])]); let j;
    try { j = await (await fetch(`http://127.0.0.1:${this.port}/v1/chat/completions`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + this.klic }, signal: s, body: JSON.stringify({ messages: [{ role: 'system', content: system }, { role: 'user', content: obsah }], temperature: 0, max_tokens: max, cache_prompt: true, chat_template_kwargs: { enable_thinking: false }, ...(schema ? { response_format: { type: 'json_schema', json_schema: { name: 'odpoved', schema } } } : {}) }) })).json(); } catch (e) { if (signal?.aborted) throw new Error('ZRUSENO'); throw new Error(e.name === 'TimeoutError' ? 'TIMEOUT' : 'MOZEK'); }
    if (!j.choices) throw new Error('MOZEK ' + JSON.stringify(j.error || j).slice(0, 200)); const t = j.timings || {}; if (t.prompt_n > 250) this.cteni = t.prompt_per_second; this.hlidej(t); this.log('mozek', Math.round((t.prompt_ms || 0) + (t.predicted_ms || 0)), 'ms, čtení', t.prompt_n, 'psaní', t.predicted_n, Math.round(t.predicted_per_second || 0) + '/s'); return (j.choices[0].message.content || '').replace(/<think>[\s\S]*?<\/think>/g, '').trim();
  }
  // grafiku sdílíme s ostatními programy; když se zaplní, model se zpomalí i desetkrát. Pozná se to na rychlosti psaní a pomůže nechat na grafice víc místa
  hlidej(t) {
    if (this.kde !== 'gpu' || !(t.predicted_n > 19)) return; const v = t.predicted_per_second; this.nejvic = Math.max(this.nejvic || 0, v); if (v > Math.max(16, this.nejvic * .4)) { this.pomalu = 0; return; } if (++this.pomalu < 2 || this.rezerva > 6000) return;
    this.pomalu = 0; this.rezerva += 1600; this.log(`mozek zpomalil na ${Math.round(v)} slov/s, nechám na grafice víc místa (${this.rezerva} MB)`);
    if (v < 6) return this.stop(); // skoro stojí, čekat nemá cenu
    // restart uprostřed úkolu trvá déle než samo zpomalení, proto až ve chvíli klidu
    clearTimeout(this.odklad); const zkus = () => { if (this.stav !== 'bezi') return; if (this.pracuje || Date.now() - (this.kdyPrace || 0) < 5000) { this.odklad = setTimeout(zkus, 1500); this.odklad.unref?.(); return; } this.log('mozek se v klidu znovu spouští'); this.stop(); this.start().catch(() => { }); }; this.odklad = setTimeout(zkus, 3000); this.odklad.unref?.();
  }
  zabij() { const p = this.p; this.p = null; if (p && p.exitCode == null) { this.zabito = Date.now(); try { p.kill(); } catch { } } }
  stop() { this.stav = 'vypnuto'; this.zabij(); }
}
module.exports = { Stroj, SLABA };
