// Ovládání okna, které má uživatel právě otevřené: „klikni na nastavení a tam na vzhled“, „zapni tady tmavý režim“.
// Co jde poznat podle názvu, udělá program hned. Teprve když název nesedí, vybere další krok mozek ze seznamu prvků.
const TYPY = ['Button', 'Hyperlink', 'TabItem', 'MenuItem', 'CheckBox', 'RadioButton', 'ListItem', 'ComboBox', 'SplitButton', 'Edit', 'TreeItem'];
const CESKY = { Button: 'tlačítko', Hyperlink: 'odkaz', TabItem: 'záložka', MenuItem: 'nabídka', CheckBox: 'přepínač', RadioButton: 'volba', ListItem: 'položka', ComboBox: 'výběr', SplitButton: 'tlačítko', Edit: 'pole', TreeItem: 'položka' };
// totéž pod jiným jménem nebo v anglickém programu
const JINAK = [[/^nastaven/, /^(?:settings?|options|preferences|moznosti|predvolby|nastaveni.*)$/], [/^(?:vzhled|motiv)/, /^(?:appearance|theme|themes|motiv\w*|vzhled.*|personalization)$/], [/^jazyk/, /^(?:language|languages|jazyk.*)$/], [/^soukrom/, /^(?:privacy.*|soukromi.*|ochrana soukromi.*)$/], [/^(?:hled|vyhled)/, /^(?:search|hledat|vyhledat|vyhledavani)$/], [/^prihla/, /^(?:sign in|log ?in|prihlasit.*)$/], [/^(?:ucet|profil)/, /^(?:account.*|profile.*|muj ucet|ucet.*|profil.*)$/], [/^stahn/, /^(?:download.*|stahnout.*)$/], [/^(?:tmav\w+)/, /^(?:dark.*|tmav\w+.*)$/], [/^(?:svetl\w+ (?:rezim|motiv|vzhled))/, /^(?:light.*|svetl\w+.*)$/], [/^zavri/, /^(?:close|zavrit)$/], [/^(?:dalsi|pokrac)/, /^(?:next|continue|dalsi|pokracovat)$/], [/^zpet/, /^(?:back|zpet)$/], [/^uloz/, /^(?:save.*|ulozit.*)$/], [/^napoved|^pomoc/, /^(?:help|napoveda|pomoc)$/], [/^(?:menu|nabidk|tri tecky)/, /^(?:menu|more|vice|dalsi moznosti|hlavni nabidka|main menu|vice moznosti|google apps)$/], [/^obrazky/, /^(?:images|obrazky|vyhledavejte obrazky|search for images)$/], [/^zvuk/, /^(?:sound|audio|zvuk.*)$/], [/^oznamen|^upozorn/, /^(?:notifications?|oznameni.*|upozorneni.*)$/]];
// kde takové věci v programech bývají: nejdřív příbuzná položka, pak nastavení, pak nabídka
const RODIC = [[/tmav|svetl|motiv|vzhled|pism|barv/, /^(?:vzhled|zobrazeni|motiv|appearance|display|theme|personalizace|prizpusob\w*)$/], [/hesl|soukrom|cookie|zabezpec|sledov/, /^(?:soukromi|zabezpeceni|privacy|security|ochrana soukromi)/], [/oznam|upozorn/, /^(?:oznameni|upozorneni|notifications?)$/], [/jazyk|cestin|anglictin|nemcin/, /^(?:jazyk\w*|languages?|obecne|general)$/]];
const OTEVIRACE = [/^(?:nastaveni|settings|predvolby|moznosti|preferences|options)$/, /^(?:menu|more|more options|vice|vice moznosti|dalsi moznosti|hlavni nabidka|main menu|nabidka|hamburger menu)$/, /^(?:muj ucet|ucet|profil|account|profile)$/];
const V_NASTAVENI = /rezim|motiv|jazyk|cestin|anglictin|oznam|upozorn|pism|hesl|soukrom|zvuk|napoved|pomoc|nastav|vzhled|verz|aktualiz|zkratk|cookie/, O_PROHLIZECI = /prohlizec|chrome|zalozk|kart[aeuy]|adres|rozsiren|stazen|histori|oken|okno/;
class Ovladani {
  constructor(d) { Object.assign(this, d); }
  okno() { const w0 = this.win.aktivni(), w = this.cil?.(w0) || w0; /* stejné okno jako agent */ if (w && !w.plocha && !w.nase) return w; return this.nahradni() || null; }
  body(co, n) { const { bez, skore } = this, a = bez(co).replace(/[^a-z0-9 ]/g, ' ').trim(), b = bez(n).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(), j = JINAK.find(x => x[0].test(a)); return Math.max(skore(co, n), a === b ? 101 : 0, j && j[1].test(b) ? 99 - Math.min(9, b.length / 8) : 0); }
  // všechno klikací, co je teď vidět, i v rozbalených nabídkách
  async prvky(w, cela) {
    const h = Number(w.h), web = /^(?:chrome|msedge|brave|opera|vivaldi)$/i.test(w.exe); if (cela && web) { const s = await this.kurzor.posli('seznam', { h, typy: TYPY, web: 1, probud: 1, stav: 1 }, 6000).catch(() => []); return s.filter(e => e.n && e.n.trim()).map(e => ({ ...e, dal: 1 })); }
    const nab = await this.kurzor.posli('nabidky', { h }, 1200).catch(() => []), [s, ...m] = await Promise.all([this.kurzor.seznam(h, TYPY, 4000, web).catch(() => []), ...nab.map(x => this.kurzor.seznam(x, TYPY, 1500).catch(() => []))]); return [...m.flat().map(e => ({ ...e, okenko: 1 })), ...s].filter(e => e.n && e.n.trim() && e.n.length < 160);
  }
  klic(e) { return e.t + '|' + e.n; }
  vyber(co, s, pred) { return s.map(e => ({ e, s: this.body(co, e.n) })).filter(x => x.s >= 66).map(x => ({ ...x, s: x.s + (x.e.okenko ? 8 : 0) + (pred && !pred.has(this.klic(x.e)) ? 6 : 0) })).sort((a, b) => b.s - a.s || a.e.n.length - b.e.n.length || a.e.y - b.e.y)[0]?.e; }
  // počká, až se po kliknutí něco objeví; další krok se může přeskočit, když už je vidět rovnou cíl
  async najdi(kr, pred, ms, k) {
    const t0 = Date.now(); for (let kolo = 0; ; kolo++) { this.hlidej(k); const w = this.okno(); if (!w) return null; const s = await this.prvky(w); let e = this.vyber(kr[0], s, pred); if (e) return { e, i: 0, s }; if (kr[1] && pred && Date.now() - t0 >= Math.min(ms, 700) && (e = this.vyber(kr[1], s, pred))) return { e, i: 1, s };
      const nic = /^(?:chrome|msedge|brave)$/i.test(w.exe) && !s.some(x => x.t === 'Hyperlink' || !x.c); if (Date.now() - t0 > (nic ? Math.max(ms, 5000) : ms)) { const c = await this.prvky(w, true); e = this.vyber(kr[0], c); return e ? { e: await this.ukaz(e), i: 0 } : null; } await this.spi(110); }
  }
  // prvek dole na stránce nejdřív přiroluje do obrazovky
  async ukaz(e) { if (!e.dal) return e; await this.kurzor.posli('posun', { id: e.id }).catch(() => { }); await this.spi(260); const r = await this.kurzor.posli('kde', { id: e.id }).catch(() => null); return r && r.w > 0 ? { ...e, ...r } : e; }
  async zmena(pred, ms, k) { const t0 = Date.now(); while (Date.now() - t0 < ms) { this.hlidej(k); const w = this.okno(), s = w ? await this.prvky(w) : []; if (s.length && s.some(e => !pred.has(this.klic(e)))) return; await this.spi(100); } }
  async klik(e, k) { const jm = e.n.trim().slice(0, 50), v = await this.stiskni(e, k); this.hlidej(k); return v === jm || /^Klikám/.test(v || '') ? { ok: true, jm } : { ok: false, v }; }
  // cíl je vidět rovnou, není nad čím přemýšlet
  async hned(co, k) {
    co = this.bez(co).replace(/^(?:prosim )?(?:zapni|zapnout|vypni|vypnout|prepni|prepnout|otevri|otevrit|klikni na|kliknout na|ukaz|zobraz|zobrazit|vyber|vybrat)(?: mi)? /, '').replace(/^(?:tady|tu|ted|tam) /, ''); const w = this.okno(); if (!w || co.length < 4) return null;
    const e = (await this.prvky(w)).map(e => ({ e, s: this.body(co, e.n) })).filter(x => x.s >= 88).sort((x, y) => y.s - x.s)[0]?.e; if (!e) return null; const r = await this.klik(e, k); return r.ok ? r.jm : r.v;
  }
  // věc není vidět, ale nejspíš je schovaná v nastavení nebo v nabídce: projde je program sám, bez mozku
  async prohledej(co, k, hot) {
    const n = this.bez(co); if (!V_NASTAVENI.test(n)) return null; const byl = new Set(), rod = RODIC.find(x => x[0].test(n))?.[1]; for (let i = 0; i < 5; i++) {
      const w = this.okno(); if (!w) return null; const s = await this.stranka(w, n), kam = [rod, ...OTEVIRACE].filter(Boolean).map(re => s.find(e => !byl.has(this.klic(e)) && re.test(this.bez(e.n).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim()))).find(Boolean); if (!kam) return null;
      byl.add(this.klic(kam)); const pred = new Set(s.map(e => this.klic(e))), r = await this.klik(await this.ukaz(kam), k); if (!r.ok) return r.v; hot.push(r.jm); await this.zmena(pred, 700, k); let v = await this.hned(co, k); if (!v) { await this.spi(260); v = await this.hned(co, k); } this.log('prohledávám:', r.jm, '→', v || 'ještě ne'); if (v) return v;
    } return null;
  }
  // jen ovládání stránky, bez tlačítek samotného prohlížeče
  async stranka(w, n) { const web = /^(?:chrome|msedge|brave|opera|vivaldi)$/i.test(w.exe) && !O_PROHLIZECI.test(n), s = web ? await this.prvky(w, true) : []; return s.length ? s : this.prvky(w); }
  async vypln(a, k) {
    const w = this.okno(); if (!w) return null; const co = this.bez(a.pole).replace(/^(?:pole|kolonky|policka|okenka|ramecku) /, ''), kmen = t => this.bez(t).split(/[^a-z0-9]+/).filter(x => x.length > 2).map(x => x.slice(0, Math.max(3, x.length - 2))), K = kmen(co), e = (await this.prvky(w)).filter(e => (e.t === 'Edit' || e.t === 'ComboBox') && e.c !== 'OmniboxViewViews').map(e => { const n = kmen(e.n); return { e, s: Math.max(this.skore(co, e.n), K.length && K.every(x => n.some(y => y.startsWith(x) || x.startsWith(y))) ? 90 : 0) }; }).filter(x => x.s >= 66).sort((x, y) => y.s - x.s)[0]?.e;
    if (!e) return null; if (e.heslo) return 'Heslo prosím vyplň sám'; await this.kurzor.jed(e); this.hlidej(k); await this.kurzor.klik(); await this.kurzor.posli('napis', { id: e.id, text: a.text }); return 'Vyplněno: ' + a.text;
  }
  async proved(a, k, signal) {
    const hot = [], kr = [...(a.kroky || [])]; let pred = null, posledni = null, t0 = Date.now(); const stav = async () => { const w = this.okno(); return new Set((w ? await this.prvky(w) : []).map(e => this.klic(e))); };
    // nabídka zůstala otevřená z minula: první krok by ji jen zavřel
    if (kr.length > 1) { const w = this.okno(), s = w ? await this.prvky(w) : []; for (let i = kr.length - 1; i > 0; i--) if (s.some(e => this.bez(e.n).trim() === this.bez(kr[i]).trim())) { hot.push(...kr.splice(0, i)); break; } }
    while (kr.length) {
      let n = await this.najdi(kr, pred, hot.length ? 1500 : 0, k); if (!n && posledni) { const w = this.okno(), z = w && (await this.prvky(w)).filter(e => this.klic(e) === this.klic(posledni)); if (z?.length === 1) { await this.klik(z[0], k); n = await this.najdi(kr, pred, 1500, k); } posledni = null; } if (!n) { if (a.otevri && !hot.length) { a = { ...a, otevri: false }; await this.otevri(kr[0]); hot.push(kr.shift()); await this.spi(900); pred = null; continue; } break; }
      pred = n.s ? new Set(n.s.map(e => this.klic(e))) : await stav(); const r = await this.klik(n.e, k); if (!r.ok) return r.v; hot.push(r.jm); posledni = n.e; kr.splice(0, n.i + 1); this.log('krok na obrazovce:', r.jm, Date.now() - t0, 'ms');
    }
    if (!a.kroky) { const v = await this.hned(a.co, k) || await this.prohledej(a.co, k, hot); if (v) return /^(?:Opravdu|Tady)/.test(v) ? v : 'Hotovo, ' + v; }
    if (!kr.length && a.kroky) return hot.length > 1 ? 'Hotovo, ' + hot.at(-1) : hot[0]; const mozek = this.mozek(); 
    // řekl přesné jméno a to tu není: mozek smí najít totéž pod jiným názvem, ale nebloudí po stránce
    if (a.rychle) return null;
    const doslova = !!a.kroky, neni = async () => { const w = this.okno(), s = w ? await this.prvky(w) : [], n = [...new Set(s.filter(e => hot.length && pred && !pred.has(this.klic(e)) && !/^(?:zavrit|close|preskocit)/.test(this.bez(e.n))).map(e => e.n.trim()))].filter(x => x.length < 45).slice(0, 5); return `„${kr[0]}“ tu nevidím${n.length ? `. Je tu: ${n.join(', ')}` : ''}`; };
    if (!mozek?.cesta || !mozek.krok) return neni(); const f = s => this.premyslej(doslova ? `kliknout na prvek, který znamená totéž co „${kr[0]}“, jen se jinak jmenuje. Když tu takový není, odpověz nejde` : hot.length ? `${kr.join(', potom ')} (celé přání: ${a.co})` : a.co, hot, k, s, doslova ? (hot.length ? 2 : 1) : this.mozek().mistni ? 4 : 7, doslova ? neni : null, doslova && hot.length ? pred : null); return signal ? f(signal) : this.ai(f, 'Rozhlížím se po obrazovce');
  }
  async premyslej(cil, hot, k, signal, kol, neni, znam) {
    const prihlas = /prihlas|registr|sign|log ?in|ucet/.test(this.bez(cil));
    let cela = false, naposled = null; const vyrad = new Set(); for (let i = 0; i < kol; i++) {
      this.hlidej(k); if (signal?.aborted) throw new Error('ZRUSENO'); const w = this.okno(); if (!w) return 'Žádné okno není otevřené'; const byl = new Set(), vse = znam ? await this.prvky(w) : await this.stranka(w, this.bez(cil)); let s = vse.filter(e => { const x = this.klic(e); if (byl.has(x) || vyrad.has(x) || znam?.has(x) || e.c === 'OmniboxViewViews' || e.heslo || (!prihlas && /^(?:prihlasit|registrovat|sign in|sign up|log in|vytvorit ucet)/.test(this.bez(e.n)))) return false; byl.add(x); return true; });
      if (neni && !s.length) return neni(); const max = mozekMax(this.mozek()); if (s.length > max) { const slova = this.bez(cil).split(/\W+/).filter(x => x.length > 3).map(x => x.slice(0, 5)), b = e => slova.filter(x => this.bez(e.n).includes(x)).length * 4 + (e.okenko ? 6 : 0) + (/nastav|setting|menu|vice|more|moznost|option|profil|ucet|account/.test(this.bez(e.n)) ? 3 : 0) + (e.t === 'Hyperlink' ? 0 : 1); const top = new Set([...s].sort((x, y) => b(y) - b(x)).slice(0, max)); s = s.filter(e => top.has(e)); }
      const j = await this.mozek().krok(`Přání: ${cil}\nOkno: ${String(w.titulek || '').slice(0, 90)} (${w.exe})\n${hot.length ? 'Už proběhlo: ' + hot.join(', ') + '\n' : ''}Prvky:\n${s.map((e, x) => `[${x + 1}] ${CESKY[e.t] || 'prvek'} ${e.n.replace(/\s+/g, ' ').trim().slice(0, 70)}`).join('\n')}`, signal); this.log('další krok:', JSON.stringify(j)); this.hlidej(k);
      const e = s[(j?.id || 0) - 1]; if (j?.akce === 'hotovo') return hot.length ? 'Hotovo, ' + hot.at(-1) : 'To už je nastavené'; if (!e || !['klik', 'napis'].includes(j.akce)) { if (!cela && !neni && /^(?:chrome|msedge|brave)$/i.test(w.exe)) { cela = true; continue; } return neni ? neni() : hot.length ? `Došel jsem k „${hot.at(-1)}“, dál to tu nevidím` : 'Nic takového tu nevidím'; }
      if (j.akce === 'napis') { if (e.heslo) return 'Heslo prosím vyplň sám'; await this.kurzor.jed(await this.ukaz(e)); await this.kurzor.posli('napis', { id: e.id, text: String(j.text || '').slice(0, 400) }); hot.push('vyplněno ' + e.n.trim().slice(0, 40)); if (j.splni) return 'Vyplněno'; continue; }
      if (naposled === this.klic(e)) { vyrad.add(naposled); continue; } naposled = this.klic(e); // totéž podruhé by jen zavřelo, co se právě otevřelo
      const pred = new Set(vse.map(e => this.klic(e))), r = await this.klik(await this.ukaz(e), k); if (!r.ok) return r.v; hot.push(r.jm); if (j.splni || (neni && !znam)) return 'Hotovo, ' + r.jm; await this.zmena(pred, 1500, k); cela = false;
    } return neni ? neni() : `Došel jsem k „${hot.at(-1)}“`;
  }
}
const mozekMax = m => m?.mistni ? (m.slaby ? 45 : 130) : 220;
module.exports = { Ovladani, TYPY, CESKY };
