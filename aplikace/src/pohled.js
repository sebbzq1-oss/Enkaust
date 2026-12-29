// Stálý pohled na obrazovku: od zapnutí programu pořád ví, co je v okně vpředu, i když je Kapka schovaná, a mozek to má přečtené dopředu.
// Všechno zůstává jen v paměti počítače, nikam se to neukládá ani neposílá. Když je Kapka schovaná, kouká šetrněji.
// Když pak člověk něco řekne, nemusí se nejdřív koukat ani číst, jen se rozhodne. Do hry přes celou obrazovku se nedívá.
class Pohled {
  constructor(d) { Object.assign(this, d); this.s = null; this.kdy = 0; }
  zapni() { if (!this.t) { this.t = setInterval(() => this.mrkni().catch(e => this.chyba(e)), 500); this.mrkni().catch(e => this.chyba(e)); } }
  vypni() { clearInterval(this.t); this.t = null; this.s = null; this.cte?.abort(); }
  chyba(e) { if (e.message !== this.posl) this.log('POHLED chyba', this.posl = e.message, process.env.ENKAUST_TEST ? e.stack.split('\n')[1] : ''); }
  zn(w) { return w ? w.h + '|' + w.titulek : ''; }
  // nové okno nebo stránka hned, jinak jednou za chvíli, kdyby se obsah posunul
  mrkni(hned) {
    if (this.bezi) return this.bezi; if (!this.smi()) return Promise.resolve(); const w = this.agent.okno(), zn = this.zn(w); if (!w) { this.s = null; return Promise.resolve(); } if (!hned && this.s && zn === this.znak && Date.now() - this.kdy < (this.venku() ? Math.max(2200, (this.trvalo || 0) * 8) : Math.max(6000, (this.trvalo || 0) * 25)) /* dlouhá stránka se čte déle, tak se čte méně často; jakmile někdo promluví, přečte se hned */) return Promise.resolve(); /* schovaná Kapka: při přepínání oken počká, až člověk někde zůstane */ if (!hned && !this.venku() && zn !== this.znak) { if (this.novy !== zn) { this.novy = zn; this.novyKdy = Date.now(); return Promise.resolve(); } if (Date.now() - this.novyKdy < 900) return Promise.resolve(); }
    return this.bezi = (async () => { const t0 = Date.now(), s = await this.agent.zaklad(), text = this.agent.zacatek(s), klid = text === this.text; this.trvalo = Date.now() - t0; if (process.env.ENKAUST_TEST) this.log('pohled', this.trvalo, 'ms', this.venku() ? '' : 'schovaný'); this.s = s; this.znak = this.zn(s.w); this.kdy = t0; this.text = text; if ((klid || hned) && (this.venku() || ((s.prvky || []).length > 5 && this.smiPredem()))) this.precti(); })().finally(() => { this.bezi = null; });
  }
  // mozek si obrazovku přečte předem; jakmile přijde skutečné přání, čtení mu ustoupí
  precti() {
    const m = this.mozek(); if (!this.text || this.text === this.precteno || !m?.precti || this.zaneprazdnen()) return; const text = this.text; this.cte?.abort(); const r = this.cte = new AbortController();
    m.precti(this.agent.pokyny, text, r.signal).then(ms => { if (ms != null) { this.precteno = text; this.log('obrazovku mám přečtenou předem', ms, 'ms, znaků', text.length); } }, () => { }).finally(() => { if (this.cte === r) this.cte = null; });
  }
  // jména z obrazovky pro přepis řeči: vlastní jména, výrobky, kanály, tlačítka
  jmena() {
    if (!this.s || Date.now() - this.kdy > 9000) return []; const v = [], byl = new Set(); const pridej = t => { t = String(t || '').replace(/\s+/g, ' ').trim(); for (const m of t.matchAll(/(?<![\p{L}\d])(?:\p{Lu}[\p{L}\d]+|\p{Ll}\p{Lu}\p{L}+)(?: (?:\p{Lu}[\p{L}\d]*|\d{1,4}|\p{Ll}\p{Lu}\p{L}+)){0,3}/gu)) { const x = m[0]; if (x.length < 4 || x.length > 34 || byl.has(x.toLowerCase())) continue; byl.add(x.toLowerCase()); v.push({ x, b: (/ /.test(x) ? 2 : 0) + (/\p{Ll}\p{Lu}|\d/u.test(x) ? 1 : 0) + (m.index > 0 ? 1 : 0) }); } };
    pridej((this.s.w?.titulek || '').replace(/ [-–—] (?:Google Chrome|Microsoft\W* Edge|Mozilla Firefox|Brave|Opera)$/, '')); for (const e of this.s.prvky) if (/^(?:Hyperlink|Button|TabItem|ListItem|DataItem)$/.test(e.t) && e.n.length < 120) pridej(e.n); return v.map((y, i) => ({ ...y, i })).sort((a, b) => b.b - a.b || a.i - b.i).slice(0, 14).map(y => y.x);
  }
  // čerstvý pohled pro práci; nic, když se mezitím okno změnilo
  async vezmi() { if (this.bezi) await this.bezi.catch(() => { }); const w = this.agent.okno(); if (!this.s || !w || this.zn(w) !== this.znak || Date.now() - this.kdy > (this.venku() ? 3000 : 1500)) { this.log('POHLED není čerstvý', this.s ? 'stáří ' + (Date.now() - this.kdy) : 'nic', !!this.t, this.smi()); return null; } return this.s; }
}
module.exports = { Pohled };
