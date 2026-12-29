// Přeslechnuté sloveso na začátku a jméno programu nebo webu. Jen pro hlas; psaný text se nikdy nemění.
// Opravuje se pouze tam, kde jméno být má („otevři …“, „najdi na …“), a jen když je kandidát jediný a zní skoro stejně.
const { bez } = require('./prikazy');
const JMENA = ['Google', 'YouTube', 'Gmail', 'Seznam', 'Facebook', 'Messenger', 'Instagram', 'WhatsApp', 'TikTok', 'LinkedIn', 'Netflix', 'ChatGPT', 'GitHub', 'Alza', 'Alzu', 'Alze', 'Bazoš', 'Bazoši', 'Heureka', 'Heureku', 'Heurece', 'Datart', 'Datartu', 'Allegro', 'Allegru', 'Zboží.cz', 'Smarty', 'Notino', 'Notinu', 'ČSFD', 'iDNES', 'Booking', 'Bookingu', 'Mapy.cz', 'Discord', 'Steam', 'Spotify', 'Excel', 'Word', 'Outlook', 'PowerPoint', 'Chrome', 'Firefox', 'Teams', 'Skype', 'Telegram', 'Wikipedie', 'Wikipedii', 'Kalkulačku', 'Malování', 'Netflixu', 'Amazon', 'Amazonu', 'Aukro', 'Aukru', 'Sauto', 'Sreality', 'Canva', 'Canvu', 'Photoshop', 'Zoom', 'Reddit', 'Twitch', 'Pinterest'];
const SLOVESA = ['otevři', 'zavři', 'spusť', 'zapni', 'vypni', 'najdi', 'vyhledej', 'hledej', 'přepni', 'klikni', 'napiš', 'zesil', 'ztlum', 'přehraj', 'minimalizuj', 'maximalizuj', 'připomeň', 'nastav', 'zkopíruj', 'přelož', 'přečti', 'porovnej', 'naplánuj', 'přejmenuj', 'stáhni', 'označ', 'odešli', 'zvětši', 'zmenši', 'zapiš', 'přidej', 'smaž', 'ulož', 'vlož', 'ukaž', 'posuň', 'vyber', 'vyplň', 'zastav', 'zruš', 'oprav', 'pusť', 'dej', 'vrať', 'přesuň', 'přeskoč', 'zaškrtni', 'odškrtni', 'přihlas', 'odhlas', 'obnov', 'seřaď', 'zobraz', 'odpověz', 'pošli', 'vytvoř', 'zopakuj', 'pokračuj', 'shrň', 'zamkni', 'otoč', 'přibliž', 'oddal', 'sjeď', 'vysyp'];
// skutečná slova, která jménům jen zní podobně
const NECH = new Set('stream strom world mapu mapy seznamy sesit soubor okno odkaz zalozku slozku stranku obrazek video hudbu dalsi prvni posledni nove novy nova vsechno tohle tento tuhle okna dvere postu mail maily e-mail kalendar nastaveni dokument tabulku poznamky poznamku fotky plochu team tym zbozi web weby smart datum data slovo exil bazen bazar vyper uper uvar zavar podej prodej vyrid prectu zavez vybal'.split(' '));
const zvuk = w => bez(w).replace(/[^a-z0-9]/g, '').replace(/ph/g, 'f').replace(/ck/g, 'k').replace(/oo|ou/g, 'u').replace(/ee|ea/g, 'i').replace(/th/g, 't').replace(/sh/g, 's').replace(/w/g, 'v').replace(/y/g, 'i').replace(/x/g, 'ks').replace(/q/g, 'k').replace(/d/g, 't').replace(/g/g, 'k').replace(/b/g, 'p').replace(/z/g, 's').replace(/(.)\1+/g, '$1');
function vzd(a, b) { let p = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; } return p[b.length]; }
const holy = w => bez(w).replace(/[^a-z0-9]/g, '');
// jediné nejbližší jméno; dvě stejně daleká různá jména = radši nic
function jmeno(kus, dalsi) {
  const h = holy(kus), z = zvuk(kus); if (h.length < 4 || NECH.has(h)) return null; const V = [...new Set([...JMENA, ...dalsi])]; { const p = V.find(v => holy(v) === h); if (p) return / /.test(kus.trim()) && !/ /.test(p) ? p : null; } if (V.some(v => holy(v).startsWith(h) || h.startsWith(holy(v)) && holy(v).length > 4)) return null;
  const S = V.map(v => { const hv = holy(v); if (hv.length < 4) return null; const d = vzd(z, zvuk(v)), r = vzd(h, hv); return { v, d, r, ok: d <= (hv.length >= 7 ? 2 : 1) && r <= (hv.length >= 7 ? 3 : 2) && !(hv.length < 6 && d + r > 2) }; }).filter(x => x?.ok).sort((a, b) => a.d + a.r - b.d - b.r); if (!S.length) return null;
  const kor = v => zvuk(v).slice(0, 4); return S.some(x => x.d + x.r === S[0].d + S[0].r && kor(x.v) !== kor(S[0].v)) ? null : S[0].v;
}
function sloveso(w) {
  const h = holy(w); if (h === 'pusk') return 'pusť'; if (h.length < 5 || NECH.has(h) || SLOVESA.some(s => holy(s) === h)) return null;
  const S = SLOVESA.filter(s => { const v = holy(s); if (v.length < 5 || vzd(h, v) !== 1) return false; // jiný tvar téhož slovesa (zapne, otevřít, spustí) není přeslech
    const k = v.replace(/[ei]$/, ''); return !(h.startsWith(k) && /^(?:e|i|u|t|it|l|la|lo|li|me|te|is)$/.test(h.slice(k.length))) && !(h === v + 'a' && !/^(?:zesil|ztlum)$/.test(v)); });
  return S.length === 1 ? S[0] : null;
}
function preslechy(t, { jmena = [], videt = [] } = {}) {
  if (!t || /\?\s*$/.test(t)) return t; const vid = new Set(videt.flatMap(x => String(x).split(/\s+/)).map(holy)); let o = t;
  // časté přeslechy prvního slova: „smáš to“, „klikný na“, „klik jí na“
  o = o.replace(/^(\s*)sm(?:áš|aš|áž|as)(?=\s+(?:to|tu|ten|ty|ho|ji|tohle|tuhle|tenhle|text|všechno|poslední)(?:[\s,.!]|$))/iu, (c, a) => a + (/^\s*S/.test(c) ? 'Smaž' : 'smaž')).replace(/^(\s*)(?:klik(?:ný|ny|ní|nij|á)|klik (?:jí|ji|jen|mi))(?=\s+(?:na|vlevo|vpravo|dole|nahoře|tam|sem)(?:[\s,.!]|$))/iu, (c, a) => a + (/^\s*K/.test(c) ? 'Klikni' : 'klikni')).replace(/(^|\s)ne ?j(?:\s+)?(lev|vět|men|lep|draž|rychl|nov|bliž)/giu, (c, a, b) => /\s/.test(c.slice(a.length)) ? a + 'nej' + b : c);
  const m = /^(\s*)([\p{L}]+)(?=[\s,])/u.exec(o); if (m) { const s = sloveso(m[2]); if (s && !vid.has(holy(m[2]))) o = m[1] + (/^\p{Lu}/u.test(m[2]) ? s[0].toUpperCase() + s.slice(1) : s) + o.slice(m[0].length); }
  // „otevři X“, „přepni na X“, „najdi na X …“
  return o.replace(/(^|[\s,])((?:otevři|otevřít|spusť|spustit|zapni|(?:najdi|vyhledej|hledej|pusť|podívej se|koukni)(?: mi)? na|přepni na|pusť|přepni|zavři(?: záložku| okno)?) )((?:[\p{L}\d.]+)(?: [\p{L}\d.]+){0,2})/giu, (cele, pred, sl, zb) => {
    const W = zb.split(' '); if ([...JMENA, ...jmena].some(v => holy(v) === holy(W[0]))) return cele; const jen = / na $/i.test(sl) && !/^přepni/i.test(sl); for (let n = Math.min(3, W.length); n > 0; n--) { const S = W.slice(0, n), kus = S.join(' ').replace(/\.$/, ''); if (S.slice(1).some(x => /^(?:a|na|do|v|ve|u)$/i.test(x)) || S.some(x => vid.has(holy(x)) && holy(x).length > 3)) continue; if (n > 1 && jen && S.slice(1).some(x => holy(x).length > 3)) continue;
      const j = jmeno(kus, jmena); if (j) return pred + sl + [j, ...W.slice(n)].join(' ') + (/\.$/.test(S.at(-1)) && n === W.length ? '.' : ''); } return cele; });
}
module.exports = { preslechy };
