// Záložky prohlížeče: pamatuje si, které otevřel Enkaust, a umí je zavřít. Záložky uživatele bez dotazu hromadně nezavírá.
const { skore } = require('./apky'); const { bez } = require('./prikazy');
const cisty = n => String(n || '').replace(/^\(\d+\+?\) /, '').replace(/ [–-] (?:využití paměti|využitá paměť|paměť|memory usage|přehráv|audio|ztlumen|neaktivní|inactive|součást skupiny|část skupiny|part of|připnut|pinned).*$/i, '').trim();
const domena = u => { try { return new URL(/^[a-z]+:/i.test(u) ? u : 'https://' + u).hostname.split('.').slice(-2).join('.'); } catch { return ''; } };
class Zalozky {
  constructor(d) { Object.assign(this, d); this.moje = new Map(); }
  async seznam() { const v = []; for (const w of this.okna()) { const s = await this.kurzor.posli('karty', { h: Number(w.h) }, 2500).catch(() => []); for (const e of s) v.push({ ...e, h: w.h, n: cisty(e.n) }); } return v; }
  // provede otevření a na pozadí zjistí, která záložka tím vznikla
  async pri(url, f) {
    // na seznam záložek se čeká jen chvilku, otevření stránky je důležitější
    const sn = this.seznam().catch(() => []); await Promise.race([sn, this.spi(260)]); const v = await f(), d = domena(url); if (!d) return v; const pred = new Map((await sn).map(x => [x.r, x.n])); if (pred.size) this.cerstva = { pred, kdy: Date.now() };
    (async () => { const t0 = Date.now(); let r = null, od = 0; while (Date.now() - t0 < 12000 && !(od && Date.now() - od > 4000)) { await this.spi(Date.now() - t0 < 3000 ? 150 : 500); const s = await this.seznam();
      if (!r) for (const x of s) if (x.sel && (!pred.has(x.r) || /^(nová karta|new tab)$/i.test(pred.get(x.r))) && !this.moje.has(x.r) && domena(await this.adresa(x.h)) === d) { r = x.r; od = Date.now(); break; }
      const x = r && s.find(y => y.r === r); if (x) this.moje.set(r, x.n); else if (r) { this.moje.delete(r); return; } } if (r) this.log('záložka zapamatovaná:', domena(url)); })().catch(() => { }); return v;
  }
  jeMoje(x) { return this.moje.has(x.r) || !!(this.cerstva && Date.now() - this.cerstva.kdy < 15000 && !this.cerstva.pred.has(x.r)); } // i ta, která se teprve načítá
  prevzit(x) { this.moje.set(x.r, x.n); setTimeout(() => this.obnov(x.h), 1800); }
  // Enkaust sám v záložce přešel jinam, takže je pořád jeho
  async obnov(h) { for (const x of await this.seznam().catch(() => [])) if (x.h === h && x.sel && this.moje.has(x.r)) this.moje.set(x.r, x.n); }
  async vlastni() { const s = await this.seznam(), m = s.filter(x => this.moje.has(x.r)); return { zavrit: m.filter(x => this.moje.get(x.r) === x.n), zmenene: m.filter(x => this.moje.get(x.r) !== x.n) }; }
  // nejdřív web toho jména, až potom stránky, které to slovo mají jen v názvu („Jak na Instagram - YouTube“ není Instagram)
  async najdi(co) {
    const s = await this.seznam(), c = bez(co).trim(), casti = x => bez(x.n).split(/ [-–—|:•·] |: /).map(q => q.trim());
    for (const f of [x => casti(x).includes(c), x => casti(x).some(q => q.startsWith(c + ' ') || q.startsWith(c + '.')), x => bez(x.n).includes(c), x => skore(co, x.n) >= 85 || casti(x).some(q => skore(co, q) >= 88)]) { const v = s.filter(f); if (v.length) return v; } return [];
  }
  // zavírá křížkem; schovaný křížek se ukáže až po přepnutí na záložku
  async zavri(co, k) {
    let n = 0; const puvodni = new Map((await this.seznam()).filter(x => x.sel).map(x => [x.h, x.r]));
    for (const z of co) {
      this.hlidej(k); const hled = async () => (await this.seznam()).find(x => x.r === z.r && x.h === z.h); let x = await hled(); if (!x) continue;
      if (!x.zavrit) { await this.tise(() => this.kurzor.posli('klik', { id: x.id })); await this.spi(200); x = await hled(); if (!x?.zavrit) continue; }
      if (this.vidim() && co.length <= 6 && x.zw > 0 && x.zx > -20000) { await this.kurzor.jed({ x: x.zx, y: x.zy, w: x.zw, h: x.zh }); this.hlidej(k); await this.kurzor.klik(); }
      await this.tise(() => this.kurzor.posli('klik', { id: x.zavrit })); for (let i = 0; i < 12; i++) { await this.spi(100); if (!await hled()) { n++; this.moje.delete(z.r); break; } }
    }
    for (const x of await this.seznam()) if (puvodni.get(x.h) === x.r && !x.sel) await this.tise(() => this.kurzor.posli('klik', { id: x.id })); return n;
  }
}
const kolik = n => n === 1 ? '1 záložku' : n < 5 ? `${n} záložky` : `${n} záložek`;
module.exports = { Zalozky, kolik };
