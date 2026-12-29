// Vlastní hlas: malý model v počítači (Supertonic 3), nic se nikam neposílá. Běží v odděleném procesu, aby nebrzdil kapku.
const fs = require('fs'), path = require('path');
// Na grafice má hlavní část pevnou velikost vstupu. Plán výpočtu se tak složí jen jednou a krok trvá zlomek času.
const TX = 256, LA = 192;
const dopln = (d, radku, sirka, na) => { if (sirka === na) return d; const v = new Float32Array(radku * na); for (let r = 0; r < radku; r++) v.set(d.subarray(r * sirka, (r + 1) * sirka), r * na); return v; };
const orez = (d, radku, sirka, na) => { const v = new Float32Array(radku * na); for (let r = 0; r < radku; r++) v.set(d.subarray(r * sirka, r * sirka + na), r * na); return v; };
class Tts {
  constructor(slozka) { this.d = slozka; this.styly = {}; }
  async nacti(vlaken = 4, gpu = false) {
    const ort = this.ort = require('onnxruntime-node'), o = { intraOpNumThreads: vlaken, interOpNumThreads: 1, graphOptimizationLevel: 'all', logSeverityLevel: 3 }, G = { executionProviders: ['dml'], enableMemPattern: false, executionMode: 'sequential' }, m = (f, x = {}) => ort.InferenceSession.create(path.join(this.d, 'onnx', f + '.onnx'), { ...o, ...x });
    const c = JSON.parse(fs.readFileSync(path.join(this.d, 'onnx', 'tts.json'), 'utf8')); this.gpu = gpu; this.sr = c.ae.sample_rate; this.kus = c.ae.base_chunk_size * c.ttl.chunk_compress_factor; this.dim = c.ttl.latent_dim * c.ttl.chunk_compress_factor; this.idx = JSON.parse(fs.readFileSync(path.join(this.d, 'onnx', 'unicode_indexer.json'), 'utf8'));
    [this.dp, this.te, this.ve, this.vo] = await Promise.all([m('duration_predictor'), m('text_encoder'), m('vector_estimator', gpu ? { ...G, freeDimensionOverrides: { batch_size: 1, text_length: TX, latent_length: LA } } : {}), m('vocoder', gpu ? G : {})]); return this;
  }
  styl(j) { if (this.styly[j]) return this.styly[j]; const s = JSON.parse(fs.readFileSync(path.join(this.d, 'voice_styles', j + '.json'), 'utf8')), t = x => new this.ort.Tensor('float32', Float32Array.from(x.data.flat(Infinity)), x.dims); return this.styly[j] = { ttl: t(s.style_ttl), dp: t(s.style_dp) }; }
  // věta -> Float32Array (44,1 kHz)
  async rekni(text, hlas = 'F1', rychlost = 1.05, kroku = 8) {
    let sem = 20261225; const nah = () => { sem = (sem + 0x6D2B79F5) | 0; let t = Math.imul(sem ^ (sem >>> 15), 1 | sem); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; // stejný výchozí šum u každé věty drží stejnou barvu hlasu
    const T = this.ort.Tensor, F = (d, r) => new T('float32', d, r); let t = text.normalize('NFKD').replace(/\s+/g, ' ').trim(); if (!/[.!?;:,]$/.test(t)) t += '.'; t = `<cs>${t}</cs>`; const s = this.styl(hlas), ids = [...Array(t.length).keys()].map(i => this.idx[t.charCodeAt(i)]).map(x => BigInt(x >= 0 ? x : this.idx[32])), L = ids.length;
    const text_ids = new T('int64', BigInt64Array.from(ids), [1, L]), maska = new Float32Array(L).fill(1), text_mask = F(maska, [1, 1, L]);
    const delka = (await this.dp.run({ text_ids, style_dp: s.dp, text_mask })).duration.data[0] / rychlost, vz = Math.floor(delka * this.sr), n = Math.floor((vz + this.kus - 1) / this.kus);
    if (this.gpu && (L > TX || n > LA)) { const pul = text.length >> 1, i = [', ', ' '].map(z => text.lastIndexOf(z, pul + 20)).find(x => x > 15) ?? pul, a = await this.rekni(text.slice(0, i + 1), hlas, rychlost, kroku), b = await this.rekni(text.slice(i + 1), hlas, rychlost, kroku), v = new Float32Array(a.length + b.length); v.set(a); v.set(b, a.length); return v; }
    const emb = (await this.te.run({ text_ids, style_ttl: s.ttl, text_mask })).text_emb, X = this.gpu ? TX : L, N = this.gpu ? LA : n; let x = new Float32Array(this.dim * N); for (let r = 0; r < this.dim; r++) for (let i = 0; i < n; i++) x[r * N + i] = Math.sqrt(-2 * Math.log(Math.max(1e-10, nah()))) * Math.cos(2 * Math.PI * nah());
    const pevne = { text_emb: F(dopln(emb.data, emb.dims[1], L, X), [1, emb.dims[1], X]), style_ttl: s.ttl, text_mask: F(dopln(maska, 1, L, X), [1, 1, X]), latent_mask: F(dopln(new Float32Array(n).fill(1), 1, n, N), [1, 1, N]), total_step: F(Float32Array.of(kroku), [1]) };
    for (let k = 0; k < kroku; k++) x = (await this.ve.run({ ...pevne, noisy_latent: F(x, [1, this.dim, N]), current_step: F(Float32Array.of(k), [1]) })).denoised_latent.data;
    return Float32Array.from((await this.vo.run({ latent: F(N === n ? x : orez(x, this.dim, N, n), [1, this.dim, n]) })).wav_tts.data).subarray(0, vz);
  }
}
module.exports = { Tts };
