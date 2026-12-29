// Jak lidé doopravdy mluví: vata, zdvořilosti, opravy uprostřed věty a zaslechnuté nesmysly.
// Z „Tak jako otevři mi prosím tě Alzu, ne počkej, YouTube, jo“ zbude „Otevři mi YouTube“. Co se má napsat nebo poslat, se nikdy nemění.
const bez = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const velke = s => s ? s[0].toUpperCase() + s.slice(1) : s;
// infinitiv | minulý čas -> rozkaz
const TVARY = [['otevř[ií]t|otevírat|otevřela?', 'otevři'], ['zavř[ií]t|zavírat|zavřela?', 'zavři'], ['naj[ií]t|našla|našel', 'najdi'], ['vyhledat|vyhledala?', 'vyhledej'], ['spustit|spustila?', 'spusť'], ['pustit|pustila?', 'pusť'], ['přehrát|přehrála?', 'přehraj'], ['napsat|napsala?', 'napiš'], ['ukázat|ukázala?', 'ukaž'], ['přepnout|přepnula?', 'přepni'], ['zapnout|zapnula?', 'zapni'], ['vypnout|vypnula?', 'vypni'], ['kliknout|klikla?|kliknula?', 'klikni'], ['zesílit|zesílila?', 'zesil'], ['ztišit|ztišila?|zeslabit|zeslabila?', 'ztiš'], ['ztlumit|ztlumila?', 'ztlum'], ['přeložit|přeložila?', 'přelož'], ['uložit|uložila?', 'ulož'], ['smazat|smazala?', 'smaž'], ['poslat|poslala?', 'pošli'], ['odeslat|odeslala?', 'odešli'], ['přidat|přidala?', 'přidej'], ['stáhnout|stáhla?|stáhnula?', 'stáhni'], ['vytvořit|vytvořila?', 'vytvoř'], ['minimalizovat|minimalizovala?', 'minimalizuj'], ['maximalizovat|maximalizovala?', 'maximalizuj'], ['zvětšit|zvětšila?', 'zvětši'], ['zmenšit|zmenšila?', 'zmenši'], ['přečíst|přečetla?', 'přečti'], ['říct|říci|řekla?', 'řekni'], ['nastavit|nastavila?', 'nastav'], ['připomenout|připomněla?|připomenula?', 'připomeň'], ['naplánovat|naplánovala?', 'naplánuj'], ['porovnat|porovnala?', 'porovnej'], ['vybrat|vybrala?', 'vyber'], ['seřadit|seřadila?', 'seřaď'], ['zjistit|zjistila?', 'zjisti'], ['spočítat|spočítala?', 'spočítej'], ['nakreslit|nakreslila?', 'nakresli'], ['zkopírovat|zkopírovala?', 'zkopíruj'], ['vložit|vložila?', 'vlož'], ['přejmenovat|přejmenovala?', 'přejmenuj'], ['přesunout|přesunula?', 'přesuň'], ['sjet|sjela?', 'sjeď'], ['dát|dala?', 'dej'], ['udělat|udělala?', 'udělej'], ['shrnout|shrnula?', 'shrň'], ['vrátit|vrátila?', 'vrať'], ['zastavit|zastavila?', 'zastav'], ['objednat|objednala?', 'objednej'], ['vyplnit|vyplnila?', 'vyplň']].map(([v, r]) => [new RegExp(`^(?:${v})$`, 'i'), r]);
const rozkaz = w => { const x = TVARY.find(y => y[0].test(w)); return x ? x[1] : null; };
const VATA0 = /^(?:(?:tak(?:že|hle|že teda)?|no|jo|jasně|hele|hej|ehm+|e+h+m*|hm+|ee+|jako(?:by|že)?|prostě|teda|vlastně|víš co|poslouchej|ok|okej|dobře|dobrý|fajn|super|prosím(?: tě| vás)?|a teď|teď|a ještě|ještě|a potom|a pak|a)(?:\s*[,.]\s*|\s+))+/i;
const VATA1 = /(?:\s*,\s*(?:jo|jo\?|ok|okej|prosím(?: tě| vás)?|díky|děkuju|děkuji|dík|ano|že jo|že ano|hele)|\s+(?:prosím(?: tě| vás)?|díky|jo\?))+\s*([.!?]*)\s*$/i;
const DOSLOVA = /^(?:napis|napsat|pis|zapis|zapsat|diktuj|posli|odepis|odpovez|poznamenej|pripomen)/;
const ZDVOR = /^(?:(?:ne)?můžeš|můžete|mohl(?:a|o)? bys?|mohl(?:a)? byste|šlo by|bylo by možný|bylo by možné|chtěl(?:a)? bych|chtěl(?:a)? bych po tobě|potřeboval(?:a)? bych|potřebuju|potřebuji|chci|zkus|zkusil(?:a)? bys|dokážeš|umíš|byl(?:a)? bys tak hodn(?:ý|á) a)\s*,?\s*(?:abys(?:te)?\s+)?/i;
const POMOCNA = /^(?:mi|mně|si|tam|tady|to|ten|tu|ho|ji|je|prosím|prosím tě|teď|hned|nějak|taky|ještě|prosim)$/i;
// oprava uprostřed věty: „Alzu, ne počkej, YouTube“; samotné „ne na černou“ oprava není
const OPRAVA = /\s*,\s*(?:(?:ale |ty jo |počkej )?ne\s*,?\s*(?:počkej|vlastně|pardon|sorry|teda|spíš|radši|myslím|promiň)|ne\s*,|počkej\s*,?\s*(?:ne|vlastně|radši|spíš)?|teda(?: vlastně| radši| spíš)?|vlastně(?: ne| radši| spíš)?|pardon|sorry|promiň|totiž|(?:nebo )?(?:radši|spíš))\s*,?\s+(?=\S)/i;
const SLOVESO = /^(?:otev|zavř|najd|vyhled|spus|pus|přehr|napi|uka|přep|zapn|vypn|klik|zesil|ztiš|ztlum|přelo|ulo|sma|pošl|odešl|přid|stáh|vytvo|minim|maxim|zvět|zmen|přeč|řekn|nasta|připom|naplán|porov|vyber|seřa|zjis|spoč|nakre|zkop|vlož|přejm|přes|sjeď|dej|uděl|shrň|vra|zasta|objed|vypl|pok|jdi|běž|hled|kup|rezerv|přesk)/i;
const bezT = w => w.replace(/[.,!?]+$/, '');
function oprav(t) {
  for (let i = 0; i < 3; i++) {
    const m = OPRAVA.exec(t); if (!m || m.index < 3) return t; const a = t.slice(0, m.index).trim(), b = t.slice(m.index + m[0].length).trim(); if (b.replace(/[.!?]/g, '').length < 2) return a; const W = b.split(/\s+/);
    if (SLOVESO.test(W[0]) || rozkaz(W[0])) { // druhá půlka je celý nový pokyn; nahradí jen ten poslední
      const c = a.split(/\s+(?:a|pak|potom)\s+(?=\S)/i), posl = c.length > 1 && SLOVESO.test(c.at(-1)) ? a.slice(0, a.length - c.at(-1).length).replace(/\s+(?:a|pak|potom)\s*$/i, '') : ''; t = posl ? posl + ' a ' + b : velke(b); continue;
    }
    const A = a.split(/\s+/); let od = -1; for (let q = A.length - 1; q >= 0; q--) if (SLOVESO.test(A[q])) { od = q; break; } if (od < 0) return b;
    const pred = /^(?:v|ve|na|do|z|ze|k|ke|u|od|pro|s|se|za|po)$/i; if (pred.test(W[0])) { let p = -1; for (let q = A.length - 1; q > od; q--) if (bez(A[q])[0] === bez(W[0])[0] && pred.test(A[q])) { p = q; break; } if (p > 0) { t = [...A.slice(0, p), ...W].join(' '); continue; } }
    if (W.length === 1 && /[ýáéíou]$/i.test(bezT(W[0]))) { const kon = bezT(W[0]).slice(-1), ix = A.findIndex((x, i) => i > od && i < A.length - 1 && x.length > 3 && bezT(x).slice(-1) === kon && !POMOCNA.test(x)); if (ix > 0) { t = [...A.slice(0, ix), bezT(W[0]), ...A.slice(ix + 1)].join(' '); continue; } } // „černé boty, spíš modré“
    let q = od + 1; while (q < A.length - 1 && (POMOCNA.test(A[q]) || (pred.test(A[q]) && !pred.test(W[0])))) q++; t = [...A.slice(0, q), ...W].join(' ');
  }
  return t;
}
function mluva(puv) {
  let t = String(puv || '').replace(/\s+/g, ' ').trim(); if (!t) return t; const konec = (/[?!.]+$/.exec(t) || [''])[0];
  const v0 = t.replace(VATA0, ''); if (v0.replace(/[^\p{L}]/gu, '').length > 2 && (SLOVESO.test(v0) || rozkaz(v0.split(/[\s,]+/)[0]) || ZDVOR.test(v0) || VATA0.exec(t)?.[0].trim().split(/\s+/).length > 1)) t = v0;
  if (DOSLOVA.test(bez(t))) return velke(t); // text zprávy nebo poznámky zůstane slovo od slova
  { const x = t.replace(VATA1, '$1'); if (x.replace(/[^\p{L}]/gu, '').length > 2) t = x; }
  t = t.replace(/(^|[\s,])(?:ehm+|e+h+m+|hmm+|eee+|jakoby|prosím tě|prosím vás)(?=[\s,.!?]|$)\s*,?/gi, '$1').replace(/\s+,/g, ',').replace(/,\s*,/g, ',').replace(/,(?=\s*$)/, '').replace(/^[\s,]+/, '').replace(/\s+/g, ' ').trim();
  t = t.replace(/(^|\s)(\p{L}+),? \2(?=[\s,.!?]|$)/giu, (m, a, w) => SLOVESO.test(w) || /^(?:na|v|do|tam|ten|tu|to|a|mi|ty|si)$/i.test(w) ? a + w : m); // zakoktání
  t = t.replace(/^(\p{L}+),\s+(?=\p{L})/u, (m, w) => SLOVESO.test(w) && !/^(?:najdi|řekni|zjisti|ukaž)/i.test(w) ? w + ' ' : m); // „otevři, ehm, YouTube“
  t = oprav(t);
  const z = ZDVOR.exec(t); if (z) { const W = t.slice(z[0].length).split(/\s+/); let q = 0; while (q < W.length - 1 && q < 4 && POMOCNA.test(W[q].replace(/,$/, ''))) q++; const r = rozkaz((W[q] || '').replace(/[,.!?]+$/, '')); if (r) t = [velke(r), ...W.slice(0, q).filter(x => !/^prosím/i.test(x)), ...W.slice(q + 1)].join(' ').replace(/\?+$/, ''); }
  t = t.replace(/^((?:(?:mi|si|tam|tady|to|prosím|ještě|taky|teď)\s+){1,4})(\p{L}+)(?=\s)/iu, (m, a, w) => SLOVESO.test(w) ? velke(w.toLowerCase()) + (a.replace(/prosím|ještě|taky|teď/gi, '').trim() ? ' ' + a.replace(/prosím|ještě|taky|teď/gi, '').trim().toLowerCase() : '') : m).replace(/\s+/g, ' ');
  t = t.trim(); return t ? velke(t) : puv.trim() + (puv.endsWith(konec) ? '' : konec);
}
// Zaslechnutý nesmysl, který si přepis vymyslel z ticha, hudby nebo šumu. Takový text se ani neukáže, ani neprovede.
const VYMYSL = /^(?:(?:dekuj\w+|diky)(?: vam| ti)? za (?:pozornost|sledovani|zhlednuti|podporu|shlednuti).*|titulky.*|preklad a titulky.*|(?:nezapomente )?(?:odebir\w+|dejte odber).*|uvidime se (?:u|v) dalsi\w+.*|na(?:sh)?hledanou (?:u|v|pri) dalsi\w+.*|thank(?:s| you)(?: for watching| so much)?.*|please subscribe.*|subscribe.*|subtitles? by.*|amara\.org.*|www\..*|\W*|you|bye(?: bye)?|the end|music|hudba|potlesk|smich|applause|laughter)$/;
function nesmysl(t) {
  const s = String(t || '').trim(); if (!s) return true; if (/^[\[(*♪].*[\])*♪]$/.test(s)) return true; const n = bez(s).replace(/[.!?…]+$/, '').trim(); if (VYMYSL.test(n)) return true;
  const pis = s.match(/\p{L}/gu) || []; if (pis.length && pis.filter(c => /\p{Script=Latin}/u.test(c)).length < pis.length * .7) return true; // azbuka, čínština a podobně
  const W = n.split(/[^a-z0-9]+/).filter(Boolean); if (W.length >= 4 && new Set(W).size === 1) return true; // „a a a a“
  for (const d of [2, 3, 4, 5]) if (W.length >= d * 3) { let k = 1; for (let i = d; i + d <= W.length; i += d) k = W.slice(i, i + d).join() === W.slice(i - d, i).join() ? k + 1 : 1; if (k >= 3) return true; } // zacyklená věta
  return false;
}
// Hovor s někým jiným (kamarád ve hře, telefon, video). Jen jasné případy, zbytek posoudí mozek.
const HOVOR = /^(?:ty jo|ty vole|ha(?:ha)+|(?:za|pred|vedle|nad|pod) (?:tebou|nama|nim|mnou)|kde (?:jsi|jste|ses)|pojd(?:te)? (?:sem|ke mne|za mnou|na me)|bacha|pozor|mame to|(?:dobry|jo|ne|no|tak),? (?:mame to|dobry|jasny|jasne|tyjo|nevadi|kluci|kamo)|cau|cus|nazdar kluci|no jasne|no jo|aha|jo jo.*|ne ne.*)(?: |$)|(?:^| )(?:ti zavolam|jsem ti (?:rikal|rekl|psal)|rikal jsem ti|rekl mi ze|volal mi|kamo|vole|kluci|brácho|bracho|zabil me|dostal me|mam ho|je mrtvej|jsem mrtvej)(?: |$)/;
const hovor = t => HOVOR.test(bez(t).replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim());
module.exports = { mluva, nesmysl, hovor, rozkaz };
