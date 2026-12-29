// Úkoly: větší zadání, nad kterým je potřeba přemýšlet. Zeptá se na to, co chybí, projde weby a připraví plán s cenami.
// Sám nic neobjednává, neplatí ani neodesílá. Weby čte v okně bez přihlášení uživatele.
const { esc, webova, host, castka, KRUH, obal, soubor } = require('./vyzkum');
const pole = (v, n) => (Array.isArray(v) ? v : []).slice(0, n), s = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const verejna = u => { const x = webova(u); if (!x) return ''; const h = new URL(x).hostname; return /^(localhost|\[|127\.|10\.|0\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)|\.(local|lan|internal)$/.test(h) || !h.includes('.') ? '' : x; };
const json = r => { try { return JSON.parse(r.slice(r.indexOf('{'), r.lastIndexOf('}') + 1)); } catch { return null; } };
function procisti(j) {
  const rozpocet = pole(j.rozpocet, 14).map(x => ({ polozka: s(x.polozka, 120), cena: Math.max(0, Math.round(Number(String(x.cena ?? '').replace(/[^\d.]/g, '')) || 0)), pozn: s(x.pozn, 220), url: webova(x.url), jiste: x.jiste === true })).filter(x => x.polozka);
  return { nadpis: s(j.nadpis, 120) || 'Hotový úkol', souhrn: s(j.souhrn, 700), sekce: pole(j.sekce, 10).map(x => ({ nadpis: s(x.nadpis, 100), body: pole(x.body, 14).map(b => typeof b === 'object' && b ? { text: s(b.text, 500), url: webova(b.url) } : { text: s(b, 500), url: '' }).filter(b => b.text) })).filter(x => x.body.length), rozpocet, celkem: rozpocet.reduce((a, x) => a + x.cena, 0), predpoklady: pole(j.predpoklady, 8).map(x => s(x, 250)).filter(Boolean) };
}
function stranka(v, kdy) {
  const od = (u, t) => u ? ` <a href="${esc(u)}" rel="noreferrer noopener">${esc(t || host(u))}</a>` : '', nejiste = v.rozpocet.some(x => x.cena && !x.jiste);
  return obal(v.nadpis, `<h1>${esc(v.nadpis)}</h1><p class="uvod">${esc(v.souhrn)}</p>${v.rozpocet.length ? `<article class="prvni"><div class="hl"><h2>Kolik to bude stát</h2><p class="cena">${KRUH}<b>${nejiste ? 'asi ' : ''}${castka(v.celkem)}</b></p></div><table>${v.rozpocet.map(x => `<tr><td><b>${esc(x.polozka)}</b><br><span class="krit">${esc(x.pozn)}${od(x.url)}</span></td><td class="c">${x.cena ? castka(x.cena) : 'zdarma nebo nezjištěno'}<br><span class="${x.jiste ? 'krit' : 'neovereno'}">${x.jiste ? 'cena ze stránky' : 'odhad'}</span></td></tr>`).join('')}</table></article>` : ''}${v.sekce.map(x => `<article><h2>${esc(x.nadpis)}</h2><ol>${x.body.map(b => `<li>${esc(b.text)}${od(b.url)}</li>`).join('')}</ol></article>`).join('')}${v.predpoklady.length ? `<article><h2>S čím jsem počítal</h2><ol>${v.predpoklady.map(x => `<li>${esc(x)}</li>`).join('')}</ol></article>` : ''}<footer>Připraveno ${esc(kdy)}. Nic jsem neobjednal ani nezaplatil. Ceny a volná místa se mění, před koupí je zkontroluj.</footer>`);
}
class Ukol {
  // d: sezeni (rozhovor s Claude), zeptej(otázka), precti(adresy), hlas(text), log
  constructor(d) { Object.assign(this, { procisti, limit: 11 * 60e3, stranek: 4, maxOtazek: 5 }, d); this.weby = new Set(); this.rus = new AbortController(); }
  async rekni(t) { const r = await this.sezeni.rekni(t, this.rus.signal, (n, i) => { if (n === 'WebFetch' && i.url) { this.weby.add(host(i.url)); this.hlas('Čtu ' + host(i.url)); } else if (n === 'WebSearch') this.hlas('Hledám ' + s(i.query, 50)); }); return r; }
  async proved(zadani) {
    const t0 = Date.now(); let dal = zadani, otazek = 0, spatne = 0;
    for (let kolo = 0; kolo < 14; kolo++) {
      if (Date.now() - t0 > this.limit || kolo === 12) dal += '\nČas vypršel. Odpověz teď akcí hotovo s tím, co víš, a napiš, co se nepodařilo zjistit.';
      const j = json(await this.rekni(dal)); this.log('úkol, krok', kolo + 1, j?.akce || 'nečitelné');
      if (j?.akce === 'otazky' && otazek < this.maxOtazek) {
        const odp = []; for (const q of pole(j.otazky, Math.min(3, this.maxOtazek - otazek))) { const text = s(q?.text ?? q, 220); if (!text) continue; otazek++; const o = await this.zeptej({ text, moznosti: pole(q?.moznosti, 4).map(x => s(x, 40)).filter(Boolean) }); odp.push(`${text} ${o || '(neodpověděl, zvol rozumně sám a uveď to v předpokladech)'}`); }
        this.hlas('Díky, jdu na to'); dal = 'Odpovědi uživatele:\n' + odp.join('\n') + (otazek >= this.maxOtazek ? '\nUž se neptej.' : '');
      } else if (j?.akce === 'precti') {
        const a = pole(j.adresy, this.stranek).map(verejna).filter(Boolean); for (const u of a) this.weby.add(host(u)); if (a.length) this.hlas('Čtu ' + [...new Set(a.map(host))].slice(0, 2).join(' a ')); const v = a.length ? await this.precti(a) : [];
        dal = v.length ? v.map(x => `<stranka adresa="${x.url.replace(/"/g, '')}">\n${x.text || '(nenačetla se)'}\n</stranka>`).join('\n') : 'Žádná z adres nejde otevřít, zkus jiné.';
      } else if (j?.akce === 'hotovo') { const v = this.procisti(j); if (v) return v; if (++spatne > 1) throw new Error('PRAZDNE'); dal = 'V odpovědi chybí použitelné nabídky s adresou. Zkus to ještě jednou jinak.'; }
      else { if (++spatne > 2) throw new Error('NECITELNE'); dal = 'Odpověz jen jedním JSON objektem podle zadaných akcí.'; }
    } throw new Error('DLOUHE');
  }
  zavri() { this.rus.abort(); this.sezeni.zavri(); }
}
const uloz = (slozka, v) => soubor(slozka, v.nadpis, stranka(v, new Date().toLocaleString('cs-CZ', { dateStyle: 'long', timeStyle: 'short' })));
module.exports = { Ukol, uloz, procisti, stranka, verejna };
