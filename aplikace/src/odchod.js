// Co smí mozek poslat ven: adresy, které sám otevírá, a dotazy do vyhledávače. Podvržený text by přes ně mohl vynést cizí tajemství.
const { bez } = require('./jasne-slova'); const cti = t => { try { return decodeURIComponent(String(t).replace(/\+/g, ' ')); } catch { return String(t); } };
const ZNAME = /(?:^|\.)(?:google\.(?:com|cz)|youtube\.com|youtu\.be|seznam\.cz|mapy\.(?:cz|com)|wikipedia\.org|facebook\.com|messenger\.com|instagram\.com|whatsapp\.com|microsoft\.com|office\.com|live\.com|outlook\.com|bing\.com|duckduckgo\.com|gmail\.com|netflix\.com|spotify\.com|github\.com|amazon\.(?:com|de)|alza\.cz|heureka\.cz|csfd\.cz|idnes\.cz|novinky\.cz|ct24\.cz|ceskatelevize\.cz|chmi\.cz|idos\.cz|claude\.ai|chatgpt\.com|x\.com|reddit\.com|tiktok\.com|linkedin\.com|booking\.com|roblox\.com|steampowered\.com)$/;
// i na známém webu může mít cizí člověk svůj formulář, který data sebere
const SBERNA = /^(?:docs|sites|script|forms)\.google\.|^forms\.|\/(?:forms?|webhooks?|formresponse|issues\/new|exec)\b/;
const slova = t => bez(cti(t)).split(/[^a-z0-9]+/).filter(Boolean);
// Je v textu něco jako heslo, číslo karty, účet nebo e-mail, co uživatel sám neřekl?
function tajne(text, prani) {
  const t = cti(text), n = bez(t), p = bez(prani || ''), cis = p.replace(/[^0-9]/g, ''), nove = c => !cis.includes(c.replace(/[^0-9]/g, ''));
  if ((n.match(/[a-z0-9._%+-]+@[a-z0-9-]+\.[a-z0-9.-]+/g) || []).some(m => !p.includes(m))) return true;
  if ((n.match(/\b[a-z]{2}\d{2}(?: ?[a-z0-9]{4}){3,7}/g) || []).some(nove) || (n.match(/\d(?:[ \/-]?\d){8,}/g) || []).some(c => !/^\d{1,2}[. ]/.test(c) && nove(c))) return true;
  if ((n.match(/[a-z0-9_-]{14,}/g) || []).some(x => /\d/.test(x) && /[a-z]/.test(x) && !/^(?:[a-z]+-|\d{1,4}-)*[a-z]*\d{0,4}$/.test(x) && !p.includes(x))) return true;
  return /\b(?:hesl\w*|password|passwd|pin\w{0,3}|cvv|cvc|token|secret|api.?key|kod\w{0,2}|rodn\w+ cisl\w+)\b/.test(n.replace(/[_-]/g, ' ')) && (n.match(/[a-z]*\d[a-z0-9]{2,}/g) || []).some(x => !p.includes(x) && !/^(?:19|20)\d\d$/.test(x));
}
// Smí mozek tuhle věc otevřít sám? Prázdno = ano, jinak otázka pro uživatele
function otazkaAdresy(co, prani) {
  const c = String(co || '').trim(), jeWeb = /^[a-z][a-z0-9+.-]*:/i.test(c) || /^[\w@-]+(?:\.[\w@-]+)+(?:[/?#:]\S*)?$/.test(c), zkr = c.length > 130 ? c.slice(0, 128) + '…' : c;
  if (!jeWeb) return tajne(c, prani) ? `Mám hledat „${zkr}“? Vypadá to jako osobní údaj.` : '';
  let u; try { u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(c) ? c : 'https://' + c); } catch { return `Mám otevřít „${zkr}“?`; }
  if (!/^https?:$/.test(u.protocol) || u.username || u.password) return `Mám otevřít „${zkr}“?`; const h = u.hostname.replace(/^www\./, ''), zbytek = u.pathname + u.search + u.hash;
  const P = slova(prani), rekl = bez(prani || '').includes(h) || h.split('.').slice(-2, -1).some(x => slova(x).some(y => y.length > 2 && P.some(z => z === y || y.length > 3 && z.length > 3 && z.slice(0, Math.max(4, Math.min(y.length, z.length) - 2)) === y.slice(0, Math.max(4, Math.min(y.length, z.length) - 2)))));
  if (!ZNAME.test(h) && !rekl) return `Mám otevřít cizí adresu „${zkr}“?`; if (SBERNA.test(h + u.pathname.toLowerCase()) && u.search.length > 1) return `Mám otevřít „${zkr}“? Odešlou se tím data.`;
  return tajne(h.split('.').slice(0, -2).join(' ') + ' ' + zbytek, prani) ? `Mám otevřít „${zkr}“? Vypadá to, že je v adrese osobní údaj.` : '';
}
// Text, který napsal mozek a má odejít z počítače: věty s tajným údajem, který uživatel sám neřekl, se vynechají. I holé číslo, když v původní zprávě stálo u hesla nebo kódu.
function bezTajneho(text, prani, puvodni = '') {
  const p = bez(prani || ''), znaky = t => bez(t).match(/[a-z]*\d[a-z0-9]{2,}/g) || [], T = new Set(String(puvodni).split('\n').filter(r => tajne(r, prani)).flatMap(znaky).filter(x => !p.includes(x) && !/^(?:19|20)\d\d$/.test(x))); let vynechano = 0;
  const v = String(text || '').split(/((?<=[.!?…])[ \t]+(?=\S)|\n+)/), o = []; for (let i = 0; i < v.length; i += 2) { if (v[i] && (tajne(v[i], prani) || znaky(v[i]).some(x => T.has(x)))) { vynechano++; continue; } o.push(v[i], v[i + 1] || ''); }
  return vynechano ? { text: o.join('').trim(), vynechano } : { text: String(text || ''), vynechano };
}
module.exports = { tajne, otazkaAdresy, bezTajneho };
