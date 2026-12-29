'use strict';
// Vlastní seznamy: nákup, úkoly a jakýkoliv další. „přidej mléko a chleba na nákup“, „co mám koupit“, „vyškrtni mléko“, „pošli mi nákup do mobilu“
const { bez } = require('./jasne-slova'), { stejne } = require('./text');
const U = '(?:(?:prosim|prosim te|hele|enkauste|enkaust|a|tak|jo|jeste|taky|muzes|mohl bys)(?: mi)? )*', R = s => new RegExp(`^${U}(?:${s})$`), MI = '(?: (?:mi|si|me|tam|jeste|taky|prosim|teda))*';
const NAKUP = '(?:(?:nakupni\\w*|nakupovaci\\w*) (?:seznam\\w*|listek|listku|listecek)|nakup\\w*|seznam\\w* (?:na |k )?nakup\\w*)', UKOLY = '(?:(?:seznam\\w* )?ukol\\w*|todo(?: list\\w*)?|to do(?: list\\w*)?|seznam\\w* (?:prace|veci k udelani))', KAM = `(?:na|do|k|ke|v|ve|z|ze)(?: (?:muj|mem|meho|ten|tom|toho|mych|moje))?`;
const JMENO = n => new RegExp(`^${UKOLY}$`).test(n) ? 'úkoly' : 'nákup';
// „mléko, chleba a deset rohlíků“ → tři položky; „sýr s pepřem a bylinkami“ zůstane jednou jen u úkolů
function polozky(t, ukol) { return t.replace(/^(?:to(?:hle)?|že|ať|abych|taky|ještě)\s+/i, '').split(ukol ? /\s*[;\n]\s*/ : /\s*[,;\n]\s*(?:a\s+)?|\s+(?:a|a taky|a ještě|plus|i)\s+/i).map(x => x.trim().replace(/[.!?]+$/, '')).filter(x => x && !/^(?:prosím|taky|ještě|atd)$/i.test(x)).slice(0, 40); }
function poznej(veta) {
  const t = veta.trim().replace(/[.!?…]+$/, '').replace(/ +/g, ' '), n = bez(t); if (n.length !== t.length) return null; const cast = (m, i) => { const s = m[i], k = n.indexOf(s, m.index); return t.slice(k, k + s.length).trim(); }; let m;
  const SEZ = `(${NAKUP}|${UKOLY}|(?:muj |ten )?seznam\\w*(?: [a-z]{3,20})?)`;
  const jm = s => { s = s.replace(/^(?:muj|ten) /, ''); if (new RegExp(`^${NAKUP}$`).test(s) || /^seznam\w*$/.test(s)) return s.startsWith('seznam') && !/nakup/.test(s) ? '' : 'nákup'; if (new RegExp(`^${UKOLY}$`).test(s)) return 'úkoly'; return s.replace(/^seznam\w* /, ''); };
  const jmeno = (m, i) => { const j = jm(m[i]); return !j || /^(?:nákup|úkoly)$/.test(j) ? j : cast(m, i).split(' ').at(-1).toLowerCase(); }; // vlastní jméno seznamu i s háčky
  // přidat
  if (m = R(`(?:pridej|pripis|dopis|dej|napis|zapis|hod|sup|doplnit|dopln|poznamenej)${MI} (.+?) ${KAM} ${SEZ}`).exec(n)) if (!/^(?:to|tohle|ho|ji|je|kurzor|okno|text)$/.test(m[1])) return { typ: 'seznam', co: 'pridej', kam: jmeno(m, 2), text: cast(m, 1) };
  if (m = R(`(?:pridej|pripis|dopis|dej|napis|zapis|hod|dopln)${MI} ${KAM} (?:${SEZ} ?[,:]|(${NAKUP}|${UKOLY}|seznam\\w*)) ?(.+)`).exec(n)) return { typ: 'seznam', co: 'pridej', kam: jmeno(m, m[1] ? 1 : 2), text: cast(m, 3) };
  if (m = R(`(?:pridej|zapis|vytvor|novy)${MI} (?:novy )?ukol[ ,:]+(.+)`).exec(n)) if (!/^\S+ (?:\S+ )?(?:tam|sem|tady|tu)\b/.test(n)) return { typ: 'seznam', co: 'pridej', kam: 'úkoly', text: cast(m, 1) };
  if (m = R(`(?:musim|mam|potrebuju|potrebujeme|musime|je potreba) (?:jeste |taky |dneska |zitra )*(?:koupit|nakoupit|dokoupit) (.+)`).exec(n)) if (!/^(?:novy|nejak|na|v|kde|si|jestli|nebo)\b/.test(m[1]) && !/\b(?:notebook|telefon|auto|mobil|pocitac|monitor|televiz|letenk|listek|vstupenk)/.test(m[1])) return { typ: 'seznam', co: 'pridej', kam: 'nákup', text: cast(m, 1) };
  if (m = R(`(?:udelej|vytvor|zaloz|sepis|zacni|napis|priprav)${MI} (?:novy )?(${NAKUP}|${UKOLY}|seznam (?!hoste|slov|stranek)[a-z]{3,20})(?:[ ,:]+(.+))?`).exec(n)) if (!/^nakup\w*$/.test(m[1]) || m[2]) return { typ: 'seznam', co: m[2] ? 'pridej' : 'novy', kam: jmeno(m, 1) || 'nákup', text: m[2] ? cast(m, 2) : '' };
  // ukázat
  if (R(`(?:co|kolik veci)${MI} (?:mam|mame|je|musim|musime|potrebuju)(?: (?:jeste|dneska|vsechno|vse))* (?:na|v|koupit|nakoupit)(?: (?:mem|tom))? ?${SEZ}?`).test(n) && /koupit|nakup|seznam|ukol/.test(n)) return { typ: 'seznam', co: 'ukaz', kam: /ukol/.test(n) ? 'úkoly' : ((x => x ? jmeno(x, 0) : '')(/(?:nakupn\w* )?seznam\w*(?: [a-z]{3,20})?$|nakup\w*$/.exec(n))) || (/koupit/.test(n) ? 'nákup' : '') };
  if (m = R(`(?:ukaz|precti|otevri|rekni|vypis|zobraz)${MI} (?:co je na )?${SEZ}`).exec(n)) return { typ: 'seznam', co: 'ukaz', kam: jmeno(m, 1) }; if (R('(?:co|jake|jaky|ktere)(?: (?:mam|me|mi|jeste|dneska|dnes|cekaji|zbyvaji|za|mam za|zbyva))* (?:ukoly|udelat za ukoly|za ukoly)').test(n)) return { typ: 'seznam', co: 'ukaz', kam: 'úkoly' };
  // do mobilu
  if (m = R(`(?:posli|hod|dej|presun|ukaz|chci)${MI} ${SEZ} (?:do|na|v)${MI} (?:mobil\\w*|telefon\\w*)`).exec(n)) return { typ: 'seznam', co: 'mobil', kam: jmeno(m, 1) };
  // vyškrtnout
  if (m = R(`(?:vyskrtni|odskrtni|skrtni|smaz|odeber|odstran|vymaz)${MI} (.+?) (?:z|ze|na|v)(?: (?:meho|toho|tom|mem))? ${SEZ}`).exec(n)) return { typ: 'seznam', co: /^(?:vsechno|vse|vsecko)$/.test(m[1]) ? 'smaz' : 'pryc', kam: jmeno(m, 2), text: cast(m, 1) };
  if (m = R(`(?:vyskrtni|odskrtni)${MI} (.+)`).exec(n)) return { typ: 'seznam', co: 'pryc', kam: '', text: cast(m, 1) }; if (m = R(`(?:splnil\\w*|splneny?|hotovy?) (?:jsem )?ukol[ ,:]+(.+)`).exec(n)) return { typ: 'seznam', co: 'pryc', kam: 'úkoly', text: cast(m, 1) };
  if (!/^(?:.* )?zrus(?: ten| muj)? ukol$/.test(n)) if (m = R(`(?:smaz|zrus|vymaz|vyprazdni|vycisti|zahod)${MI} (?:cely |celej )?${SEZ}`).exec(n)) return { typ: 'seznam', co: 'smaz', kam: jmeno(m, 1) }; if (R('(?:uz )?(?:mam |mame )?(?:vsechno )?(?:nakoupeno|nakoupeny|koupeno)').test(n)) return { typ: 'seznam', co: 'smaz', kam: 'nákup' };
  return null;
}
function tovarna(d) {
  const { fs, path } = d, F = () => path.join(d.slozka(), 'seznamy.json'); let posledni = 'nákup';
  const cti = () => { try { const v = JSON.parse(fs.readFileSync(F(), 'utf8')); return v && typeof v === 'object' ? v : {}; } catch { return {}; } }, uloz = v => { fs.mkdirSync(d.slozka(), { recursive: true }); fs.writeFileSync(F() + '.nove', JSON.stringify(v, null, 1)); fs.renameSync(F() + '.nove', F()); };
  const najdi = (V, kam) => { const k = bez(kam); return Object.keys(V).find(x => bez(x) === k) || Object.keys(V).find(x => stejne(bez(x), k)) || kam; }, shoda = (a, b) => { const A = bez(a).split(/[^a-z0-9]+/).filter(Boolean), B = bez(b).split(/[^a-z0-9]+/).filter(Boolean); return A.length > 0 && A.every(x => B.some(y => x === y || stejne(x, y))); }, pocet = n => n === 1 ? '1 položka' : n < 5 ? n + ' položky' : n + ' položek', Jm = s => s === 'nákup' ? 'Nákup' : s === 'úkoly' ? 'Úkoly' : s[0].toUpperCase() + s.slice(1);
  const AKCE = { seznam: async a => {
    const V = cti(); if (!a.kam && a.co !== 'pryc') a = { ...a, kam: posledni }; const k = a.kam ? najdi(V, a.kam) : '', pred = JSON.stringify(V), zpet = t => d.vraceni.pridej(t, () => uloz(JSON.parse(pred)));
    if (a.co === 'novy') { posledni = k; if (V[k]?.length) return { dlouhe: `${Jm(k)} už máš, ${pocet(V[k].length)}:\n${V[k].map(x => '• ' + x).join('\n')}` }; V[k] = []; uloz(V); return `Seznam ${k} je připravený. Řekni třeba: přidej na ${k} ${k === 'nákup' ? 'mléko a chleba' : 'první věc'}`; }
    if (a.co === 'pridej' && a.kam === 'úkoly') { const j = await d.doOkna?.(a); if (j) return j; } /* má otevřený svůj úkolník, tak to patří tam */
    if (a.co === 'pridej') { const P = polozky(a.text, k === 'úkoly'), S = V[k] || (V[k] = []), nove = P.filter(p => !S.some(s => bez(s) === bez(p))); if (!P.length) return 'Co mám přidat?'; if (!nove.length) return `To už na seznamu ${k} je`; S.push(...nove.map(x => k === 'úkoly' ? x[0].toUpperCase() + x.slice(1) : x)); uloz(V); posledni = k; zpet('Je to zase pryč ze seznamu'); return `${Jm(k)}: přidáno ${nove.join(', ')}${S.length > nove.length ? `, celkem ${pocet(S.length)}` : ''}`; }
    if (a.co === 'pryc') { const P = polozky(a.text, k === 'úkoly'), kde = k ? [k] : [posledni, ...Object.keys(V).filter(x => x !== posledni)], pryc = []; for (const p of P) for (const q of kde) { const i = (V[q] || []).findIndex(s => shoda(p, s)); if (i >= 0) { pryc.push(V[q].splice(i, 1)[0]); posledni = q; break; } } if (!pryc.length && !a.kam) { const j = await d.jinak?.(a); if (j) return j; } if (!pryc.length) return `„${a.text}“ na seznamu není`; uloz(V); zpet('Vráceno na seznam'); const z = V[posledni].length; return `Škrtám ${pryc.join(', ')}${z ? `, ${z > 1 && z < 5 ? 'zbývají' : 'zbývá'} ${pocet(z)}` : ', máš hotovo'}`; }
    const S = V[k] || []; if (a.co === 'smaz') { if (!S.length) return `${Jm(k)} je prázdný`.replace('Úkoly je prázdný', 'Žádné úkoly nemáš'); delete V[k]; uloz(V); zpet('Seznam je zpátky'); return `Seznam ${k} je smazaný, bylo na něm ${pocet(S.length)}. Zpátky ho vrátí „vrať to“`; }
    if (!S.length) { const jine = Object.keys(V).filter(x => V[x].length); return k === 'úkoly' ? 'Žádné úkoly nemáš' : `Na seznamu ${k} nic není${jine.length ? `, máš ale ${jine.join(', ')}` : ''}`; } posledni = k;
    if (a.co === 'mobil') return d.qrKod(`${Jm(k)}\n${S.map(x => '- ' + x).join('\n')}`, `seznam ${k}`);
    return S.length < 4 ? `${Jm(k)}: ${S.join(', ')}` : { dlouhe: `${Jm(k)}, ${pocet(S.length)}:\n${S.map(x => '• ' + x).join('\n')}` };
  } };
  return { AKCE };
}
module.exports = { poznej, tovarna, polozky };
