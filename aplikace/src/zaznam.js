// Co smí na disk do záznamu osobní verze. Hesla, kódy, čísla karet a účtů, rodná čísla a e-maily se nezapíšou vůbec; zůstane jen čas a druh řádku.
const hole = t => [...String(t)].map(z => { const n = z.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); return n.length === z.length ? n : z; }).join('').toLowerCase();
const TAJNE = /\bhesl(?:o|a|em|u|e|ech|um|y)?\b|\bpassw(?:or)?d\b|\bpin(?:u|em|kod\w*)?\b|\bcv[vc]2?\b|\btokenu?\b|\bsecret\b|\bapi.?key\b|\brodn\w+ cisl\w+|\b(?:pristupov|overovac|bezpecnostn|potvrzovac|prihlasovac|aktivacn|sms)\w* (?:kod|udaj)\w*|\bkod\w* (?:je|z (?:sms|mobilu|telefonu|banky))\b/;
const CISLO = /\b[a-z]{2}\d{2}(?: ?[a-z0-9]{4}){3,7}\b|\d(?:[ \u00a0/-]?\d){8,}/gi, MAIL = /[\w.%+-]+@[\w-]+(?:\.[\w-]+)+/g;
// a = části řádku tak, jak je program zapisuje; první bývá druh („slyším:“)
function doZaznamu(a) { const r = a.map(String), n = hole(r.join(' ')); if (TAJNE.test(n)) { const p = r.length > 1 && !TAJNE.test(hole(r[0])) ? r[0].slice(0, 40) + ' ' : ''; return p + '(vynecháno, je v tom heslo nebo jiný tajný údaj)'; } return r.join(' ').replace(MAIL, '(e-mail)').replace(CISLO, '(číslo)'); }
// je v textu něco, co se na disk ukládat nemá?
const jeTajny = t => { const s = String(t); return TAJNE.test(hole(s)) || s.search(CISLO) >= 0; };
module.exports = { doZaznamu, jeTajny };
