// Průzkumník: projde celou stránku i podstránky, odklízí okénka v cestě a najde, co uživatel nemůže najít.
const { bez } = require('./prikazy'); const { skore } = require('./apky');
const cisty = s => bez(s).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
// pořadí je důležité: nejdřív odmítnout, potom jen nezbytné, souhlas až když jiná možnost není
const COOKIE = [/^(odmitnout|odmitam|zamitnout|nesouhlasim|reject|decline|deny|refuse)\b.{0,26}$|^(odmitnout|zamitnout) (vse|vsechny)/, /^(pouze|jen|povolit jen|povolit pouze|prijmout jen|prijmout pouze|only|use|accept only|allow only)\b.{0,14}(nezbytn|nutn|zakladni|technick|necessary|essential|required)|^pokracovat bez (souhlasu|prijeti)|^continue without/, /^(prijmout|prijimam|souhlasim|povolit|rozumim|v poradku|accept|allow|agree|got it|i agree|ok)\b.{0,22}$/];
const ZAVRIT = /^(zavrit|close|x|ne dekuji|ne diky|ted ne|mozna pozdeji|pozdeji|preskocit|no thanks|not now|maybe later|skip|dismiss|zavrit (okno|dialog|reklamu|upozorneni|nabidku)|close (dialog|popup|modal|ad))$/;
const JE_COOKIE = /cookie|souhlas se zpracovanim|soubory cookies|consent|nez budete pokracovat|before you continue|ochran\w+ (osobnich udaju|soukromi)|nase partnery/;
const SMLOUVA = /obchodni\w* podmin|smluvni|vseobecn\w+ podmin|terms (of service|and conditions|of use)|licencni|18 let|vek|plateb|predplat|objednav|age/;
const ROBOT = /nejsem robot|not a robot|captcha|overte ze jste clovek|verify you are human/;
const TYPY = ['Button', 'Hyperlink', 'Text', 'Edit', 'TabItem', 'MenuItem', 'ComboBox', 'SplitButton', 'Document', 'Window', 'Group', 'Pane'], KLIK = new Set(['Button', 'Hyperlink', 'TabItem', 'MenuItem', 'SplitButton']);
class Pruzkum {
  constructor(d) { Object.assign(this, d); }
  async stranka(h) { if (h.pozadi) return h.prvky(); const s = await this.kurzor.posli('seznam', { h: Number(h), typy: TYPY, web: 1, probud: 1 }, 9000); return s.filter(e => e.n && e.n.trim()); }
  // odklidí cookies lištu nebo vyskakovací okno; vrací 'nic', 'odklizeno', 'smlouva' nebo 'robot'
  prekazka(s) {
    const t = s.map(e => ({ e, c: cisty(e.n) })), tl = t.filter(x => KLIK.has(x.e.t) && x.c.length < 60 && x.e.w > 0); const ci = t.findIndex(x => JE_COOKIE.test(x.c) && (x.c.length > 24 || !KLIK.has(x.e.t)));
    if (ci >= 0) for (const re of COOKIE) { const b = tl.filter(x => re.test(x.c) && Math.abs(t.indexOf(x) - ci) < 90).sort((a, b) => Math.abs(t.indexOf(a) - ci) - Math.abs(t.indexOf(b) - ci))[0]; if (b) { const okoli = t.slice(Math.max(0, t.indexOf(b) - 6), t.indexOf(b) + 3).map(x => x.c).join(' '); if (re === COOKIE[2] && SMLOUVA.test(okoli) && !/cookie/.test(okoli)) return { typ: 'smlouva', e: b.e }; return { typ: 'okenko', e: b.e, cookie: true }; } }
    const dlg = s.find(e => e.dialog); if (dlg) { const v = t.filter(x => x.e.x >= dlg.x - 2 && x.e.y >= dlg.y - 2 && x.e.x + x.e.w <= dlg.x + dlg.w + 2 && x.e.y + x.e.h <= dlg.y + dlg.h + 2 && x.e !== dlg), txt = v.map(x => x.c).join(' '); if (SMLOUVA.test(txt)) return { typ: 'smlouva', e: dlg }; const z = v.find(x => KLIK.has(x.e.t) && ZAVRIT.test(x.c)); if (z) return { typ: 'okenko', e: z.e }; }
    return t.some(x => ROBOT.test(x.c)) ? { typ: 'robot' } : null;
  }
  async odklid(h, k, kolik = 2) {
    if (!h.pozadi) this.h = h;
    let s = await this.stranka(h), v = 'nic'; for (let q = 0; q < 14 && s.length < 3 && (h.pozadi || !this.jeSchovane(h)); q++) { await this.spi(250); s = await this.stranka(h); } this.log('stránka: prvků', s.length, 'dialog', s.filter(e => e.dialog).map(e => e.t + ' ' + e.n.slice(0, 30) + ' ' + [e.x, e.y, e.w, e.h].map(Math.round)).join('; ') || 'ne'); for (let i = 0; i < kolik; i++) { const p = this.prekazka(s); if (!p) return { s, v }; if (p.typ !== 'okenko') return { s, v: p.typ, e: p.e }; if (!h.pozadi && this.jeSchovane(h)) return { s: [], v: 'nic' }; this.log('okénko v cestě:', p.e.n.slice(0, 40)); await this.klikni(p.e, k); v = 'odklizeno'; const tyz = p.e.t + p.e.n; for (const t0 = Date.now(); ;) { await this.spi(450); s = await this.stranka(h); const d = this.prekazka(s); if (!d || !d.e || d.e.t + d.e.n !== tyz || Date.now() - t0 > 2600) break; } } return { s, v };
  }
  // po otevření webu chvíli hlídá, jestli nevyskočí okénko
  async hlidej(h, k, ms = 4500) { const t = Date.now(); while (Date.now() - t < ms) { await this.spi(700); try { this.hlidejKrok(k); const r = await this.odklid(h, k, 1); if (r.v === 'odklizeno') return true; } catch { return false; } } return false; }
  async klikni(e, k) { this.hlidejKrok(k); if (e.p) return e.p.klik(e); if (this.vidim()) { await this.kurzor.posli('posun', { id: e.id }).catch(() => { }); await this.spi(90); const r = await this.kurzor.posli('kde', { id: e.id }); if (r.w > 0 && r.h > 0 && r.x > -20000) { await this.kurzor.jed(r); this.hlidejKrok(k); await this.kurzor.klik(); } } return this.tise(async () => this.h && this.jeSchovane(this.h) ? 'schovane' : this.kurzor.posli('klik', { id: e.id })); }
  popis(s, cil) {
    const videl = new Set(), slova = cisty(cil).split(' ').filter(w => w.length > 2).map(w => w.slice(0, Math.max(3, w.length - 2))), r = []; let delka = 0;
    const v = s.filter(e => !['Document', 'Window', 'Group', 'Pane'].includes(e.t)).map((e, i) => { const n = e.n.replace(/\s+/g, ' ').trim(), c = cisty(n), kl = KLIK.has(e.t) || e.t === 'Edit' || e.t === 'ComboBox'; return { e, i, n, kl, v: (slova.some(w => c.includes(w)) ? 0 : 2) + (kl ? 0 : 1) }; }).filter(x => { const q = (x.kl ? 'k' : 't') + x.n; if (videl.has(q) || x.n.length < 2) return false; videl.add(q); return true; });
    const vyber = [...v].sort((a, b) => a.v - b.v || a.i - b.i).filter(x => (delka += Math.min(x.n.length, 180) + 14) < 15000).sort((a, b) => a.i - b.i); const NAZ = { Hyperlink: 'odkaz', Button: 'tlačítko', Edit: 'pole', TabItem: 'záložka', MenuItem: 'nabídka', ComboBox: 'výběr', SplitButton: 'tlačítko', Text: 'text' };
    for (const x of vyber) r.push(`${x.e.id} ${NAZ[x.e.t] || 'text'}: ${x.n.slice(0, 180)}`); return r.join('\n');
  }
  async ukaz(e, k) { this.nalez = e; if (e.p || (this.h && this.jeSchovane(this.h))) return false; await this.kurzor.posli('posun', { id: e.id }).catch(() => { }); await this.spi(320); this.hlidejKrok(k); const r = await this.kurzor.posli('kde', { id: e.id }); if (r.w > 0 && r.h > 0 && r.x > -20000) { await this.kurzor.jed(r, true); this.kurzor.kruh(r); return true; } return false; }
  // hlavní smyčka: podívat se, rozhodnout, kliknout, podívat se znovu
  // Dokud je prohlížeč vidět, pracuje v něm. Když ho uživatel minimalizuje nebo zakryje, naváže ve skrytém okně a výsledek mu do prohlížeče připraví.
  async najdi(h, cil, k, signal, odkud) {
    this.nalez = null; this.h = h; const poz = this.pozadi(); try { if (odkud) await poz.otevri(odkud); const r = await this.hledej(odkud ? poz : h, poz, cil, k, signal), url = poz.adresa(); if (r.nasel && url) { const n = this.nalez; await this.priprav(h, url); r.text += r.text.length < 200 ? ' Stránku máš připravenou v prohlížeči.' : ''; if (n) this.pockej(h, n.n, k); } else if (r.nasel && this.nalez && this.jeSchovane(h)) this.pockej(h, this.nalez.n, k); return r; } finally { poz.zavri(); }
  }
  // jakmile uživatel prohlížeč otevře, zakroužkuje mu nález
  async pockej(h, text, k) { const t0 = Date.now(); while (Date.now() - t0 < 180000) { await this.spi(400); try { this.hlidejKrok(k); } catch { return; } if (!this.jeSchovane(h)) break; } if (this.jeSchovane(h)) return; try { for (let i = 0; i < 12; i++) { await this.spi(400); const s = await this.stranka(h), t = text.replace(/\s+/g, ' ').trim().slice(0, 60), e = s.find(x => !x.dialog && x.t !== 'Document' && x.n.replace(/\s+/g, ' ').includes(t)); if (e && await this.ukaz(e, k)) { await this.spi(5200); this.hlidejKrok(k); return this.kurzor.zmiz(); } } } catch { } }
  async hledej(h, poz, cil, k, signal) {
    const prosel = [], t0 = Date.now(); let prvni = true, byly = new Set();
    for (let i = 0; i < 9 && Date.now() - t0 < 75000; i++) {
      this.hlidejKrok(k); const doPozadi = async () => { const a = String(await this.adresa(h) || ''), u = /^[a-z]+:/i.test(a) ? a : a ? 'https://' + a : ''; if (!/^https?:/.test(u)) return false; this.log('prohlížeč není vidět, pokračuji na pozadí'); await poz.otevri(u).catch(e => { if (/^https:/.test(a) || !/ERR_(SSL|CONNECTION|CERT)/.test(e.message)) throw e; return poz.otevri(u.replace(/^https:/, 'http:')); }); h = poz; prvni = false; return true; };
      if (!h.pozadi && this.jeSchovane(h) && !await doPozadi()) return { text: 'Prohlížeč je minimalizovaný a tuhle stránku na pozadí nepřečtu. Otevři ho prosím' };
      let { s, v } = await this.odklid(h, k); for (let q = 0; q < (h.pozadi ? 8 : 3) && s.length < 4 && (h.pozadi || !this.jeSchovane(h)); q++) { await this.spi(350); ({ s, v } = await this.odklid(h, k)); }
      if (!h.pozadi && s.length < 4 && await doPozadi()) ({ s, v } = await this.odklid(h, k));
      if (v === 'robot') return { text: 'Stránka chce ověřit, že jsi člověk. Klikni na to prosím ty a řekni mi to znovu.' }; if (v === 'smlouva') return { text: 'Stránka chce souhlas s podmínkami. To za tebe nepotvrdím, podívej se na to prosím sám.' };
      if (!s.length) return { text: 'Stránka se nenačetla nebo je prázdná, zkus to prosím znovu' };
      const presne = s.filter(e => e.t !== 'Edit' && !['Document', 'Window', 'Group', 'Pane'].includes(e.t) && e.n.length < 90).map(e => ({ e, q: skore(cil, e.n) })).filter(x => x.q >= 95).sort((a, b) => b.q - a.q)[0]; if (presne && presne.e.t === 'Text') { await this.ukaz(presne.e, k); return { nasel: true, text: 'Tady: ' + presne.e.n.trim().slice(0, 80) }; }
      const adr = await this.adresa(h); this.rekni(i ? `Hledám dál, stránka ${i + 1}` : 'Hledám na stránce'); const j = await this.mozek.pruzkum(cil, adr, this.popis(s, cil), prosel, signal); this.hlidejKrok(k); this.log('průzkum', i + 1, j?.akce, 'prvků', s.length); if (!j) return { text: 'Tohle se mi nepodařilo přečíst' }; const e = s.find(x => x.id === j.id);
      if (j.akce === 'nasel') { const ok = e && await this.ukaz(e, k); return { nasel: true, text: String(j.text || (e ? 'Tady: ' + e.n.trim().slice(0, 80) : 'Našel jsem to')), ukazal: ok }; } if (j.akce === 'konec') return { text: String(j.text || `„${cil}“ tu nejde najít`) };
      // minimalizoval ho, zatímco jsme přemýšleli: do prohlížeče už nesaháme a pokračujeme na pozadí
      if (e && !e.p && this.jeSchovane(h) && (j.akce === 'klik' || j.akce === 'hledat')) { const od = j.akce === 'klik' && e.t === 'Hyperlink' ? String(await this.kurzor.posli('hodnota', { id: e.id }).catch(() => '') || '') : ''; if (!await doPozadi()) return { text: 'Prohlížeč je minimalizovaný a tuhle stránku na pozadí nepřečtu. Otevři ho prosím' }; if (/^https?:/.test(od) && !this.VAZNE.test(bez(e.n)) && !/\.(exe|msi|zip|dmg|bat|scr)([?#]|$)/i.test(od)) { byly.add(adr + e.n); prosel.push(`${adr}: kliknuto na ${e.n.trim().slice(0, 60)}`); await poz.otevri(od); } continue; }
      if (!e || this.VAZNE.test(bez(e.n)) || byly.has(adr + e.n)) { prosel.push(`${e ? e.n.slice(0, 60) : 'neplatné číslo'}: tudy to nejde, zkus něco jiného`); continue; } byly.add(adr + e.n);
      if (j.akce === 'hledat' && e.t === 'Edit' && !e.heslo) { const text = String(j.text || cil).replace(/[\r\n]/g, ' ').slice(0, 60); prosel.push(`hledání na webu: ${text}`); if (e.p) await e.p.hledat(e, text); else if (this.jeSchovane(h)) { byly.delete(adr + e.n); prosel.pop(); continue; } else { if (this.vidim()) { await this.ukazPole(e, k); } await this.tise(async () => { await this.kurzor.posli('fokus', { id: e.id }); await this.kurzor.posli('napis', { id: e.id, text }); await this.spi(60); this.enter(h); await this.spi(40); }); } }
      else { prosel.push(`${adr}: kliknuto na ${e.n.trim().slice(0, 60)}`); const odkaz = e.t === 'Hyperlink' && !e.p ? String(await this.kurzor.posli('hodnota', { id: e.id }).catch(() => '') || '') : ''; if (/\.(exe|msi|zip|dmg|bat|scr)([?#]|$)/i.test(odkaz)) continue;
        // původní stránka uživatele zůstane, jak je; první krok jde do nové karty
        if (prvni && /^https?:/.test(odkaz) && odkaz.split('#')[0] !== adr.split('#')[0]) { if (this.vidim()) { await this.ukazPole(e, k); } await this.novaKarta(odkaz, h); prvni = false; } else if (await this.klikni(e, k) === 'schovane') { prosel.pop(); byly.delete(adr + e.n); continue; } }
      const kdy = Date.now(), pred = adr; while (Date.now() - kdy < 3500) { await this.spi(220); this.hlidejKrok(k); if (await this.adresa(h) !== pred) break; if (Date.now() - kdy > 1300 && e.t !== 'Hyperlink' && j.akce !== 'hledat') break; } await this.spi(420);
    }
    return { text: `Prošel jsem ${prosel.length} míst a „${cil}“ jsem nenašel` };
  }
  async ukazPole(e, k) { await this.kurzor.posli('posun', { id: e.id }).catch(() => { }); await this.spi(90); const r = await this.kurzor.posli('kde', { id: e.id }); if (r.w > 0 && r.x > -20000) { await this.kurzor.jed(r); this.hlidejKrok(k); await this.kurzor.klik(); } }
}
module.exports = { Pruzkum };
