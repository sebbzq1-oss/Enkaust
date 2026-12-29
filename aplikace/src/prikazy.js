// Rozbor českých příkazů bez AI. Čistá funkce: text -> seznam akcí. Nic nespouští.
const { slovesa, jmeno } = require('./oprav'); const { VARIANTY } = require('./znacka');

// odstraní háčky a čárky, ale zachová délku, takže pozice sedí na původní text
const jasne = require('./jasne');
const navic = require('./navic'), udaje = require('./udaje'), schopnosti = require('./schopnosti'), drobnosti = require('./drobnosti'), pruvodce = require('./pruvodce'), pomocnik = require('./pomocnik'), nej = require('./nej'), prohlizec = require('./prohlizec'), pocitac = require('./pocitac'), dokumenty = require('./dokumenty'), navazani = require('./navazani'), soubory = require('./soubory'), bezne = require('./bezne'), stranka = require('./stranka'), rychlovky = require('./rychlovky'), mysi = require('./mysi'), slozene = require('./slozene'), azpak = require('./azpak'), video = require('./video'), seznamy = require('./seznamy'), prezentace = require('./prezentace'), nahravka = require('./nahravka'), kontakt = require('./kontakt');
const bez = s => [...s].map(z => { const n = z.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); return n.length === z.length ? n : z; }).join('').toLowerCase();

const JEDN = { nula: 0, jeden: 1, jedna: 1, jedno: 1, jednu: 1, jedne: 1, dva: 2, dve: 2, dvou: 2, tri: 3, tri_: 3, ctyri: 4, ctyr: 4, pet: 5, peti: 5, sest: 6, sesti: 6, sedm: 7, sedmi: 7, osm: 8, osmi: 8, devet: 9, deviti: 9, deset: 10, deseti: 10, jedenact: 11, dvanact: 12, trinact: 13, ctrnact: 14, patnact: 15, patnacti: 15, sestnact: 16, sedmnact: 17, osmnact: 18, devatenact: 19, dvacet: 20, dvaceti: 20, tricet: 30, triceti: 30, ctyricet: 40, ctyriceti: 40, padesat: 50, padesati: 50, sedesat: 60, sedmdesat: 70, osmdesat: 80, devadesat: 90, sto: 100, dveste: 200, trista: 300, ctyrista: 400 };
function cislo(t) {
  if (t == null) return null;
  const s = bez(String(t)).trim().replace(/(\d)[\s\u00a0](?=\d{3}\b)/g, '$1').replace(',', '.');
  if (/^-?\d+(\.\d+)?$/.test(s)) return parseFloat(s);
  if (/^(pul|pulku)$/.test(s)) return .5;
  if (/^(ctvrt)$/.test(s)) return .25;
  let n = 0, naslo = false, posl = 0, celkem = 0;
  for (let w of s.split(/[\s-]+/)) {
    const ob = /^(jedn|dv|tri|ctyri|pet|sest|sedm|osm|devet)a(dvacet|tricet|ctyricet|padesat|sedesat|sedmdesat|osmdesat|devadesat)i?$/.exec(w); if (ob) { posl = { jedn: 1, dv: 2 }[ob[1]] || JEDN[ob[1]]; posl += JEDN[ob[2]]; n += posl; naslo = true; continue; } // pětadvacet
    if (!(w in JEDN) && /(?:nact|cet|desat)i$/.test(w)) w = w.slice(0, -1); if (w === 'trech') w = 'tri'; if (w === 'ctyrech') w = 'ctyri';
    if (w in JEDN) { posl = JEDN[w]; n += posl; naslo = true; } else if (/^\d+$/.test(w)) { posl = +w; n += posl; naslo = true; } else if (/^(?:set|sta|ste|stech)$/.test(w)) { n += posl ? posl * 99 : 100; posl = 0; naslo = true; } else if (/^tisic(?:e|i|u)?$/.test(w)) { celkem += (n || 1) * 1000; n = 0; posl = 0; naslo = true; } else if (/^milion(?:y|u)?$/.test(w)) { celkem += (n || 1) * 1e6; n = 0; posl = 0; naslo = true; } else if (w !== 'a') return null;
  }
  return naslo ? celkem + n : null;
}
const CS = '(?:\\d+(?:[.,]\\d+)?|(?:[a-z]+(?:[ -](?:jedna|jeden|dva|dve|tri|ctyri|pet|sest|sedm|osm|devet))?))';

const WEBY = {
  google: ['https://www.google.com', 'google|gugl|googl|gugla'], youtube: ['https://www.youtube.com', 'you ?tube|youtub|jutub|jutube|jutjub|y-?u-?tube|y-?outube|jutjuб'],
  gmail: ['https://mail.google.com', 'gmail|dzimejl|g mail|gmejl|mejly|maily|emaily|e-maily|postu|email|e-mail|mail'],
  kalendar: ['https://calendar.google.com', 'kalendar(?:e|i)?|google kalendar'], disk: ['https://drive.google.com', 'google (?:disk|drive)'],
  mapy: ['https://mapy.com', 'mapy|mapu|mapy cz|mapy com'], gmapy: ['https://maps.google.com', 'google mapy|google maps'],
  seznam: ['https://www.seznam.cz', 'seznam|seznam cz'], facebook: ['https://www.facebook.com', 'facebook|fejsbuk|fb|fejs'],
  instagram: ['https://www.instagram.com', 'instagram|insta|ig|instac'], tiktok: ['https://www.tiktok.com', 'tik ?tok'], x: ['https://x.com', 'twitter|tvitr'],
  linkedin: ['https://www.linkedin.com', 'linked ?in'], netflix: ['https://www.netflix.com', 'netflix'], chatgpt: ['https://chatgpt.com', 'chat ?gpt|cet dzi pi ti'],
  claude: ['https://claude.ai', 'claude ai|claude na webu'], github: ['https://github.com', 'git ?hub'], alza: ['https://www.alza.cz', 'alza|alzu|alzy'],
  bazos: ['https://www.bazos.cz', 'bazos|bazose'], wikipedie: ['https://cs.wikipedia.org', 'wikipedi[ie]|wikipedia'], idos: ['https://idos.cz', 'idos|jizdni rady?'],
  prekladac: ['https://translate.google.com', 'preklada[cc]|google preklada[cc]'], whatsapp: ['https://web.whatsapp.com', 'whats ?app web'], messenger: ['https://www.messenger.com', 'messenger|mesindzr'],
  booking: ['https://admin.booking.com', 'booking|bukink'], canva: ['https://www.canva.com', 'canva|canvu'], ares: ['https://ares.gov.cz', 'ares'], justice: ['https://or.justice.cz', 'obchodni rejstrik'],
  datovka: ['https://www.mojedatovaschranka.cz', 'datovk[ua]|datovou schranku|datova schranka'], figma: ['https://www.figma.com', 'figma|figmu']
};
const SLOZKY = { downloads: '(?:slozku )?stazene(?: soubory)?|stahovani|downloads', documents: '(?:slozku )?dokumenty|moje dokumenty', desktop: 'slozku plocha|soubory na plose', pictures: 'obrazky|fotky|slozku obrazky', videos: 'slozku videa', music: 'slozku hudba', home: 'pruzkumnik(?:a)?|soubory|tento pocitac', trash: 'kos' };
const NASTAV = { 'ms-settings:': 'nastaveni(?: windows| pocitace| systemu)?', 'ms-settings:network-wifi': 'nastaveni (?:wi-?fi|site)|wi-?fi', 'ms-settings:bluetooth': '(?:nastaveni )?bluetooth(?:u)?|blutut|blutuf', 'ms-settings:display': 'nastaveni (?:displeje|obrazovky|monitoru)', 'ms-settings:sound': 'nastaveni zvuku', 'ms-settings:printers': '(?:nastaveni )?tiskaren|tiskarny', 'ms-settings:windowsupdate': 'aktualizace(?: windows)?', 'ms-settings:appsfeatures': 'nainstalovane (?:aplikace|programy)' };
const NOVE = [['(?:prazdny |google )?dokument', 'https://docs.new'], ['tabulk[ua]', 'https://sheets.new'], ['prezentac[ie]', 'https://slides.new'], ['(?:udalost|schuzk[ua])(?: v kalendari| do kalendare)?', 'https://cal.new'], ['formular', 'https://forms.new'], ['(?:e-?mail|mail|zprav[ua] v gmailu)', 'https://mail.google.com/mail/?view=cm&fs=1']];

const KLAVESY = [
  ['^(?:zkopiruj|zkopirovat|kopiruj|skopiruj)(?: to| tohle| oznacen\\w*(?: text)?)?$', 'ctrl+c', 'Zkopírováno'], ['^(?:vloz|vlozit|vlep)(?: to| schranku| text| ze schranky)?$', 'ctrl+v', 'Vloženo'],
  ['^(?:vyjmi|vystrihni)(?: to)?$', 'ctrl+x', 'Vyjmuto'], ['^(?:oznac|vyber) (?:vse|vsechno|vsechen text)$', 'ctrl+a', 'Vše označeno'],
  ['^(?:zpet|vrat to(?: zpatky| zpet)?|vratit(?: zpet)?|krok zpet|undo)$', 'ctrl+z', 'Vráceno'], ['^(?:znovu|zopakuj krok|krok vpred)$', 'ctrl+y', 'Znovu'],
  ['^(?:uloz|ulozit)(?: to| soubor| dokument)?$', 'ctrl+s', 'Ukládám'], ['^(?:vytiskni|tiskni|vytisknout)(?: to| stranku| dokument)?$', 'ctrl+p', 'Otevírám tisk'],
  ['^(?:otevri |nova |novou |udelej )*(?:nova |novou )?(?:zalozk[ua]|kart[ua]|panel)$', 'ctrl+t', 'Nová záložka'], ['^zavri (?:tuhle |tu |tuto |aktualni )?(?:zalozku|kartu|panel)$', 'ctrl+w', 'Záložka zavřená'],
  ['^(?:obnov|vrat) (?:zavrenou |posledni )?(?:zalozku|kartu)$', 'ctrl+shift+t', 'Záložka je zpátky'], ['^dalsi (?:zalozka|karta|zalozku|kartu)$', 'ctrl+tab', 'Další záložka'], ['^predchozi (?:zalozka|karta|zalozku|kartu)$', 'ctrl+shift+tab', 'Předchozí záložka'],
  ['^(?:obnov|aktualizuj|nacti znovu)(?: stranku| to)?$', 'f5', 'Obnovuji'], ['^(?:cela obrazovka|na celou obrazovku|fullscreen)$', 'f11', 'Celá obrazovka'],
  ['^(?:enter|potvrd|zmackni enter|novy radek|dalsi radek)$', 'enter', 'Enter'], ['^(?:escape|zmackni escape|zavri nabidku)$', 'esc', 'Escape'], ['^(?:smaz|vymaz)(?: to| tohle| oznacen\\w*(?: text)?)$', 'delete', 'Smazáno, vrátíš to slovem „zpět“'],
  ['^(?:sjed|scrolluj|posun|roluj|jed)?(?: to| se| strank[uy])* ?(?:dolu|niz)$', 'pagedown', 'Dolů'], ['^(?:sjed|vyjed|scrolluj|posun|roluj|jed)?(?: to| se| strank[uy])* ?(?:nahoru|vys)$', 'pageup', 'Nahoru'],
  ['^(?:uplne|na) (?:zacatek|nahoru)(?: stranky)?$', 'ctrl+home', 'Na začátku'], ['^(?:uplne|na) (?:konec|dolu)(?: stranky)?$', 'ctrl+end', 'Na konci'],
  ['^(?:predchozi stranka|o stranku zpet|(?:jdi|bez|vrat se|prejdi) (?:o stranku )?(?:zpet|zpatky))$', 'alt+left', 'O stránku zpět'], ['^(?:priblizit|zvetsi(?: to| stranku| text)?|priblizeni)$', 'ctrl+plus', 'Přiblíženo'], ['^(?:oddalit|zmensi(?: to| stranku| text))$', 'ctrl+minus', 'Oddáleno'],
  ['^(?:historie schranky|ukaz schranku|otevri schranku)$', 'win+v', 'Historie schránky'], ['^(?:emoji|smajlik\\w*|otevri emoji)$', 'win+.', 'Emoji']
];

const SLOVESA = 'klikn|zmackn|stiskn|otevr|spust|zapn|pust|najd|vyhled|hled|vygoogl|napis|zavr|minimaliz|maximaliz|zesil|ztis|ztlum|pripomen|nastav|zapis|poznamenej|udelej|vyfot|ukaz|prepn|zkopir|vloz|oznac|uloz|prehraj|preloz|oprav|shrn|zamkn|dej |zakrouzk|sjed|popojed|scroll';
const OVLADACE = '(?:prosim(?: te| vas)?|hele|tak|hej|ahoj|ok|okej|no|jo|a|ted|jeste|rychle|muzes(?: mi)?|mohl bys(?: mi)?|chci(?: abys)?|chtel bych|potrebuju|potrebuji|zkus(?: mi)?|abys)';
const E = (typ, x = {}) => ({ typ, ...x });

function ocisti(text) {
  let t = text.replace(/\s+/g, ' ').trim().replace(/^[\s"„“‚'.,…-]+/, '');
  for (let i = 0; i < 6; i++) {
    const n = bez(t); const m = n.match(new RegExp(`^(?:${VARIANTY}|${OVLADACE})(?=[\\s,.!?]|$)[\\s,.!?]*`));
    if (!m || m[0].length >= n.length) break; t = t.slice(m[0].length);
  }
  return t.replace(/[\s.,!?;…"“”]+$/, m => /["“”]/.test(m) && /[„"]/.test(t.slice(0, -m.length)) ? m.replace(/[.\s]+$/, '') : '').replace(/,?\s+(?:prosím(?: tě| vás)?|díky|dík)$/i, '');
}
const jenOsloveni = text => new RegExp(`^(?:(?:hej|ahoj|ok|hele)[\\s,]+)*${VARIANTY}[\\s.,!?]*$`).test(bez(text.trim()));

// weby, které mají vlastní vyhledávání: [jak to lidé řeknou, web, adresa hledání, jméno]
const HLEDANI = [
  ['you ?tube|youtub\\w*|jutub\\w*|y-?u-?tube|y-?outube', 'youtube.com', 'https://www.youtube.com/results?search_query=', 'YouTube'], ['google map\\w*', 'maps.google.com', 'https://www.google.com/maps/search/', 'Mapy'], ['wikipedi\\w*|wiki', 'wikipedia.org', 'https://cs.wikipedia.org/w/index.php?search=', 'Wikipedie'],
  ['alz[aueyo]u?|alza ?(?:\\.|tecka )?cz', 'alza.cz', 'https://www.alza.cz/search.htm?exps=', 'Alza'], ['heurek\\w*|heurec\\w*', 'heureka.cz', 'https://www.heureka.cz/?h%5Bfraze%5D=', 'Heureka'], ['zbozi ?(?:\\.|tecka )?cz', 'zbozi.cz', 'https://www.zbozi.cz/hledej/?q=', 'Zboží.cz'],
  ['datart\\w*', 'datart.cz', 'https://www.datart.cz/vyhledavani?q=', 'Datart'], ['smarty|smart ?cz', 'smarty.cz', 'https://www.smarty.cz/Vyhledavani?query=', 'Smarty'], ['al+egr\\w*', 'allegro.cz', 'https://allegro.cz/vyhledavani?string=', 'Allegro'], ['bazos\\w*', 'bazos.cz', 'https://www.bazos.cz/search.php?hledat=', 'Bazoš'],
  ['ali ?expres\\w*', 'aliexpress.com', 'https://www.aliexpress.com/wholesale?SearchText=', 'AliExpress'], ['e-?bay\\w*|ibej\\w*', 'ebay.com', 'https://www.ebay.com/sch/i.html?_nkw=', 'eBay'], ['csfd\\w*|ceskoslovensk\\w+ filmov\\w+ databaz\\w*', 'csfd.cz', 'https://www.csfd.cz/hledat/?q=', 'ČSFD'],
  ['seznam\\w*', 'seznam.cz', 'https://search.seznam.cz/?q=', 'Seznam'], ['google|gugl\\w*|googl\\w*', 'google.com', 'https://www.google.com/search?q=', 'Google'], ['git ?hub\\w*', 'github.com', 'https://github.com/search?q=', 'GitHub'], ['gmail\\w*|e?-?mail\\w*|post[uey]', 'mail.google.com', 'https://mail.google.com/mail/u/0/#search/', 'Gmail']
];
const OBCHODY = [['Alza', ['alza', 'alzu', 'alze', 'alzy']], ['Heureka', ['heureka', 'heureku', 'heurece']], ['Datart', ['datart', 'datartu']], ['Allegro', ['allegro', 'allegru']], ['Bazoš', ['bazos', 'bazosi']], ['AliExpress', ['aliexpress', 'aliexpressu']], ['Smarty', ['smarty']], ['YouTube', ['youtube', 'youtubu']], ['Seznam', ['seznam', 'seznamu']], ['Wikipedie', ['wikipedie', 'wikipedii']], ['Google', ['google', 'googlu']], ['Zboží.cz', ['zbozi cz']]];
// „vyhledej kanál David Luu“: slovo kanál se nehledá, jen říká, co chce vidět
const hledejWeb = (w, co) => { const m = w[3] === 'YouTube' && /^(kan[áa]l\w*|vide[aoí]\w*|videjk\w+)(?: od| s)? (?=\S)/i.exec(co); if (m) co = co.slice(m[0].length); return E('web', { url: w[2] + encodeURIComponent(co) + (m && /^kan/i.test(m[1]) ? '&sp=EgIQAg%253D%253D' : ''), popis: `${w[3]}: ${co}` }); };
// web otevřený v prohlížeči -> jeho vlastní vyhledávání, nebo null
const hledaniNa = (adresa, co) => { let h = ''; try { const u = new URL(/^[a-z]+:/i.test(adresa) ? adresa : 'https://' + adresa); h = u.hostname.replace(/^www\./, ''); if (/google\./.test(h) && u.pathname.startsWith('/maps')) h = 'maps.google.com'; } catch { return null; } const w = HLEDANI.find(x => h === x[1]) || HLEDANI.find(x => h.endsWith('.' + x[1]) && x[1] !== 'google.com'); return w ? hledejWeb(w, co) : null; };
// „otevři Alzu a tam najdi iPhone 16“ je jeden úkol: hledat iPhone na Alze
const NA_WEBU = /^(?:prosim(?: te)? )?(?:muzes )?(?:mi )?(?:otevri|otevrit|spust|zapni|jdi|bez|prejdi|najed|zajdi|podivej se|mrkni)(?: mi)?(?: (?:na|do|web|stranku|stranky|obchod|eshop))* (.{2,40}?)(?:,? (?:a potom|a pak|potom|pak|a)|,) (?:(?:tam|na ni|na nem|v nem|v ni|mi) )*(?:najdi|najit|najde|vyhledej|vyhledat|hledej|zkus najit|pust|prehraj)(?: (?:tam|mi|si|na ni|na nem))* (.+)$/;
function naWebu(t) {
  const m = bez(t).match(NA_WEBU); if (!m) return null; const kde = m[1].trim(), co = t.slice(t.length - m[2].length).replace(/[.!?]+$/, '').replace(/^(?:něco od|(?:písničk\S+|song|skladbu|hudbu)(?: od)?)(?: skupiny)? /i, '').trim(), w = HLEDANI.find(x => plny(x[0]).test(kde)) || HLEDANI.find(x => x[3] === jmeno(kde, OBCHODY)); if (!co) return null;
  if (w) return hledejWeb(w, co); const dom = kde.replace(/ tecka /g, '.').replace(/ (cz|com|sk|eu)$/, '.$1').replace(/\s/g, ''), url = najdiWeb(kde) || (/^[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(dom) ? 'https://' + dom : null); return url ? E('prozkoumej', { url, co }) : null;
}
// „klikni na nastavení a tam na vzhled“, „v nastavení otevři soukromí“: víc kroků v okně, které je otevřené
const DALE = /(?:,\s*|\s+)(?:a potom|a pak|a nasledne|potom|pak|a)\s+(?:(?:tam|v tom|v tech|v nem|v ni|uvnitr|hned) )*(?:(?:klikni|kliknout|tukni|vyber|zvol|otevri|rozklikni|zmackni|dej|najdi|zapni|vypni|jdi|bez)(?: mi| si)? )?(?:tam )?(?:(?:na|do|ten|tu|to|tlacitko|odkaz|polozku|moznost|zalozku|kategorii|sekci|nabidku) )*/g;
function kroky(t) {
  const n = bez(t).replace(/[.!?]+$/, ''); t = t.slice(0, n.length); let m = /^(?:prosim(?: te)? )?(klikni|kliknout|tukni|rozklikni|zmackni|stiskni|vyber|zvol|otevri|jdi|bez|prejdi|dej)(?: mi)?(?: (?:tady|tu))?(?: (?:na|do|v|ve))?(?: (?:tlacitko|odkaz|ikonu|zalozku|polozku|nabidku|moznost|menu))? /.exec(n);
  const v = /^(?:tady )?(?:v|ve) (nastaveni\w*|menu|nabidce|moznostech|profilu|uctu)(?: mi)?,? (?:(?:klikni|otevri|vyber|zvol|zapni|vypni|najdi|jdi|dej|rozklikni)(?: mi)?(?: (?:na|do|polozku|zalozku|moznost))* )(.+)$/.exec(n); if (v) return { kroky: [t.slice(n.indexOf(v[1]), n.indexOf(v[1]) + v[1].length).replace(/^nabídce$/i, 'nabídka').replace(/^možnostech$/i, 'možnosti'), t.slice(n.length - v[2].length)] };
  if (!m || /^(?:enter|escape|mezernik|ctrl|alt|shift|tabulator|delete|backspace)\b/.test(n.slice(m[0].length))) return null; const zac = m[0].length, c = []; let od = zac, x; DALE.lastIndex = zac; while ((x = DALE.exec(n))) { c.push(t.slice(od, x.index)); od = DALE.lastIndex; } c.push(t.slice(od)); const k = c.map(y => y.trim()).filter(Boolean), klik = /^(?:klikni|kliknout|tukni|rozklikni|zmackni|stiskni|vyber|zvol)$/.test(m[1]);
  if (k.length < 2) return klik && /^(?:vyber|zvol)$/.test(m[1]) && k[0].split(' ').length < 6 && !/\b(?:nej\w+|darek|mi|do \d+)\b/.test(bez(k[0])) ? { kroky: k } : null; if (k.some(y => y.split(/\s+/).length > 7) || k.slice(1).some(y => new RegExp('^(?:' + SLOVESA + ')').test(bez(y) + ' '))) return null;
  if (klik) return { kroky: k }; return /(?:^|\s)(?:a|pak|potom|,) ?(?:potom |pak )?(?:tam|v tom|v nem|v ni)\s/.test(n) && !/\b(?:najdi|vyhledej|pust|prehraj|napis)\b/.test(n) && !/^(?:dej)$/.test(m[1]) ? { kroky: k, otevri: true } : null;
}
// „… a řekni mi ji“: chce odpověď, ne otevřenou stránku
const RIKEJ = /(?:,? ?(?:a|potom|pak))+ (?:rekni|povez|precti|oznam)(?: mi)?(?: (?:ji|ho|to|je|cenu|vysledek|odpoved|co najdes|co zjistis))?(?: nahlas)?$/, REKNI = /^(?:prosim(?: te)? )?(?:rekni|povez)(?: mi)?(?: prosim)?,? (?=(?:kdo|kdy|kde|kolik|jak|jaky|jaka|jake|co|proc|ktery|ktera|cenu|cena|pocasi|kurz|vysku|delku|vzdalenost|oteviraci)\b)/;
const chceSlyset = t => { const n = bez(t).replace(/[.!?]+$/, ''); return RIKEJ.test(n) || /^(?:prosim(?: te)? )?(?:rekni|povez)(?: mi)?\b/.test(n) || /\bnahlas\b/.test(n) && !/hlasitost|vic nahlas/.test(n); };
const CENA = /^(?:(?:najdi|zjisti|podivej se na|vyhledej|hledej|jaka je|jaka je ted|kolik je)(?: mi)? )?(?:aktualni |nejnizsi |nejlepsi |soucasn\w+ )?cen[ua](?: za| na| pro)? (.+)$|^kolik (?:ted |dneska |dnes )?(?:stoji|vyjde|dam za)(?: ted| dneska)? (.+)$/;
function rozdel(t) {
  const n = bez(t);
  // volný text se nedělí, jinak by se rozpadla poznámka nebo diktovaná věta
  const volny = /^(napis|pis |zapis|poznamen|pripomen|prelo|vysvetl|pridej|kdyz reknu|uloz rutinu|udelej rutinu|vytvor rutinu)/.test(n);
  const casti = []; let od = 0;
  const re = volny ? /(?:,\s*|\s+)(?:a potom|a pak|a nasledne)\s+/g : /(?:,\s*|\s+)(?:a potom|a pak|a nasledne|potom|pak|a)\s+/g; let m;
  while ((m = re.exec(n))) { if (new RegExp('^(?:mi |se |tam |tam mi |' + '' + ')?(?:' + SLOVESA + ')').test(n.slice(re.lastIndex))) { casti.push(t.slice(od, m.index)); od = re.lastIndex; } }
  casti.push(t.slice(od)); return casti.map(s => s.trim()).filter(Boolean);
}

const JEDNOTKY = [[/^(?:s|sek|vterin|sekund)/, 1], [/^min/, 60], [/^hod/, 3600]];
function doba(n) { // „10 minut“, „půl hodiny“, „hodinu a půl“, „minutu“
  let m;
  if ((m = n.match(/^(?:hodinu a pul|puldruhe hodiny)/))) return [5400, m[0].length];
  if ((m = n.match(/^(pul|ctvrt|tri ctvrte) (?:hodin\w*|hodky)/))) return [m[1] === 'pul' ? 1800 : m[1] === 'ctvrt' ? 900 : 2700, m[0].length];
  if ((m = n.match(/^(?:pul) (?:minuty)/))) return [30, m[0].length];
  if ((m = n.match(/^(hodin(?:u|ku)|minut(?:u|ku)|vterinu|sekundu)\b/))) return [/^h/.test(m[1]) ? 3600 : /^m/.test(m[1]) ? 60 : 1, m[0].length];
  if ((m = n.match(/^(\d+(?:[.,]\d+)?|[a-z]+(?: (?:jedna|dva|dve|tri|ctyri|pet|sest|sedm|osm|devet))?) ?(sek\w*|vterin\w*|s\b|min\w*|hod\w*)/))) {
    const c = cislo(m[1]); if (c == null) return null; let s = c * JEDNOTKY.find(j => j[0].test(m[2]))[1], d = m[0].length;
    const z = n.slice(d).match(/^ a (\S+) (min\w*|sek\w*|vterin\w*)/); if (z && cislo(z[1]) != null) { s += cislo(z[1]) * JEDNOTKY.find(j => j[0].test(z[2]))[1]; d += z[0].length; }
    return [s, d];
  }
  return null;
}

function pocitej(n) {
  let s = n.replace(/(\d)[ \u00a0](?=\d{3}(?!\d))/g, '$1').replace(/(\d),(\d)/g, '$1.$2').replace(/\b(korun\w*|kc|eur\w*)\b/g, '').replace(/[?=]/g, '').trim();
  const c = x => cislo(x.trim());
  let m;
  if ((m = s.match(/^(.+?) ?(?:%|procent\w*) (?:z|ze|s) (.+)$/)) && c(m[1]) != null && c(m[2]) != null) return c(m[1]) / 100 * c(m[2]);
  if ((m = s.match(/^(.+?) (?:s|vcetne|plus) (?:dph|d p h|danpovych)(?: (\d+))?/)) && c(m[1]) != null) return c(m[1]) * (1 + (m[2] ? +m[2] : 21) / 100);
  if ((m = s.match(/^(.+?) bez (?:dph|d p h)(?: (\d+))?/)) && c(m[1]) != null) return c(m[1]) / (1 + (m[2] ? +m[2] : 21) / 100);
  s = s.replace(/\bkrat\b|×|\bx\b/g, '*').replace(/\b(deleno|lomeno|delene)\b|÷|:/g, '/').replace(/\bplus\b/g, '+').replace(/\bminus\b/g, '-').replace(/\bna druhou\b/g, '^2');
  const tok = s.split(/([*/+^()-])/).map(x => x.trim()).filter(Boolean).map(x => /^[*/+^()-]$/.test(x) ? x : c(x));
  if (tok.length < 3 || tok.some(x => x == null)) return null;
  let i = 0;
  const cin = () => { let v = mocn(); while (tok[i] === '*' || tok[i] === '/') { const o = tok[i++], b = mocn(); v = o === '*' ? v * b : v / b; } return v; };
  const mocn = () => { let v = zak(); if (tok[i] === '^') { i++; v = Math.pow(v, zak()); } return v; };
  const zak = () => { if (tok[i] === '-') { i++; return -zak(); } if (tok[i] === '(') { i++; const v = sou(); i++; return v; } return typeof tok[i] === 'number' ? tok[i++] : NaN; };
  const sou = () => { let v = cin(); while (tok[i] === '+' || tok[i] === '-') { const o = tok[i++], b = cin(); v = o === '+' ? v + b : v - b; } return v; };
  const v = sou(); return i === tok.length && isFinite(v) ? v : null;
}

const plny = v => new RegExp(`^(?:${v})$`);
// weby, které přepis zkomolil: „Allva“ je Alza, „Sezna“ je Seznam
const JMENA_WEBU = [['alza', ['alza', 'alzu']], ['seznam', ['seznam']], ['youtube', ['youtube']], ['facebook', ['facebook', 'fejsbuk']], ['instagram', ['instagram']], ['bazos', ['bazos']], ['wikipedie', ['wikipedie', 'wikipedii']], ['netflix', ['netflix']], ['booking', ['booking']], ['messenger', ['messenger']], ['whatsapp', ['whatsapp']], ['gmail', ['gmail']], ['mapy', ['mapy cz', 'mapycz']], ['chatgpt', ['chatgpt']], ['linkedin', ['linkedin']], ['tiktok', ['tiktok']], ['github', ['github']], ['prekladac', ['prekladac']]], DALSI = { Heureka: 'https://www.heureka.cz', Datart: 'https://www.datart.cz', Allegro: 'https://allegro.cz', Smarty: 'https://www.smarty.cz', AliExpress: 'https://www.aliexpress.com' };
function podobnyWeb(n) { const k = jmeno(n, JMENA_WEBU); if (k) return { url: WEBY[k][0], jmeno: k === 'youtube' ? 'YouTube' : k[0].toUpperCase() + k.slice(1) }; const o = jmeno(n, OBCHODY.filter(x => DALSI[x[0]])); return o ? { url: DALSI[o], jmeno: o } : null; }
function najdiWeb(n) { for (const k in WEBY) if (plny(WEBY[k][1]).test(n)) return WEBY[k][0]; return null; }

const ANO = /^(?:ano|jo|joo|jasne|jiste|potvrzuji|potvrzuju|souhlasim|udelej to|urcite|samozrejme|ok|okej|muzes)(?:[ ,]+(?:ano|jo|jasne|jiste|prosim|potvrzuji|potvrzuju|souhlasim|udelej to|zavri (?:to|ho|ji|je)|klidne|urcite|dekuju|diky|chci|muzes|to))*$/;
// která okna: „levé okno“, „to druhé okno Chromu“, „všechna okna“
const KDE_OKNO = [['leve', /^lev/], ['prave', /^prav/], ['horni', /^hor/], ['dolni', /^(?:dol|spod)/], ['druhe', /^(?:druh|vedlejsi|jin)/], ['prvni', /^prvni/], ['vse', /^(?:vsechn|vsecka|obe)/]], KTERE = '(lev\\w+|prav\\w+|horni|dolni|spodni|druh\\w+|vedlejsi|prvni|vsechna|vsechny|vsecka|obe)', OKNEM = { zavri: 'zavri', zavrit: 'zavri', ukonci: 'zavri', minimalizuj: 'min', schovej: 'min', maximalizuj: 'max', zvetsi: 'max', prepni: 'dopredu', ukaz: 'dopredu' };
// ukazovací slova: „otevři ho“, „zavři to levé“, „otevři ten druhý tam dole“
const TEN = '(?:ho|ji|to|je|ten|tu|ta|tamten|tamto|tamtu)', TAMHLE = '(?: (?:tam|tady|dole|nahore|vlevo|vpravo|uprostred|na (?:te |tehle )?strance|na obrazovce|na alze|prosim|hned|jeste))*', PORADI = [[/^prvni/, 0], [/^druh/, 1], [/^treti/, 2], [/^ctvrt/, 3], [/^pat/, 4], [/^posledni/, -1]];
const KRESLI = /^(?:prosim(?: te)? )?(?:(?:otevri|spust|zapni)(?: mi)? (?:malovani|paint|kresleni),? ?(?:a |potom |pak |tam |v nem |do nej |mi )*)?(?:(?:zkus|muzes|chci|chtel bych)(?: mi)? )?(?:tam )?(?:(?:namaluj|nakresli|nacrtni|vymaluj|nakreslit|namalovat|nacrtnout|kresli|maluj)(?: mi| tam| sem| si| v malovani)*|(?:udelej|vytvor|priprav|udelat)(?: mi| tam)*(?= (?:\w+ )?(?:nacrt\w*|nakres\w*|skic\w*|pudorys\w*|kresb\w*|obrazek|obrazku))) (.+)$/;
// Kde to chce mít. Lidé říkají „okno“ i záložce, proto „v dalším okně“ znamená novou záložku v tom samém prohlížeči.
// Úplně nové okno vznikne, jen když řekne „samostatné okno“ nebo „nový Chrome“.
const M_OKNO = '(?:okn[eoau]|okenk\\w+|zaloz\\w+|kart[eua]|karty|panel\\w*|tab\\w?|chrom\\w*|prohlizec\\w*|edge)', M_JINE = '(?:(?:uplne |zase |jeste )?(?:nov[eyo]\\w*|novou|dals[ii]\\w*|jin[eyo]\\w*|jinou|druh[eyo]\\w*|druhou|vedlejsi\\w*|samostatn\\w+|vlastni\\w*|extra|zvlastni\\w*) )+', M_TADY = '(?:(?:tom|tomhle|tomto|tomhletom|tomtez|stejnem|samem|otevrenem|aktualnim|te|teto|tehle|tyhle|stejne|same|otevrene|aktualni|uz|jiz|mym|moje|mem) )+';
const V_TOMHLE = `(?:v|ve|do) (?:${M_TADY})?(?:chrom\\w*|prohlizec\\w*|edge)`, SLOVESO = /^(?:mi |si |tam )*(?:otevri|otevrit|spust|pust|najdi|najit|vyhledej|vyhledat|hledej|ukaz|klikni|jdi|bez|nacti|zapni|prejdi|prehraj|najed|zajdi)(?= |$)/;
const druhMista = (jine, co) => /samostatn|vlastni|zvlastni/.test(jine) || /^(?:chrom|prohl|edge)/.test(co) ? 'okno' : 'zalozka';
function misto(t) {
  t = t.replace(/[?.!]+$/, ''); const n = bez(t); let m;
  // „v tomhle Chromu otevři další okno a tam otevři YouTube“
  if ((m = new RegExp(`^(?:${V_TOMHLE},? )?(?:otevri|otevrit|udelej|vytvor|pridej|dej|zapni|spust)(?: mi| tam| si| tady| jeste| v tom| ${V_TOMHLE})* (?:(?:jedno|jednu|jeden) )?(${M_JINE})(${M_OKNO})(?: ${V_TOMHLE})?(?:(?:,? (?:a potom|a pak|potom|pak|a)|,)(?: (?:tam|v nem|v ni|na nem|na ni|do nej|do ni|v tom|rovnou|hned|mi))* (.+)| (?:s|se|na) (.+))?$`).exec(n))) {
    const zb = m[3] || m[4], kam = druhMista(m[1], m[2]); if (!zb) return { nove: kam }; let z = t.slice(n.length - zb.length); if (m[4] && /em$/.test(zb)) { const o = /[^aeiouy]lem$|bem$/.test(zb) ? 1 : 2; if (najdiWeb(zb.slice(0, -o))) z = z.slice(0, -o); } /* s YouTubem, s Gmailem */ return { t: SLOVESO.test(zb) ? z : 'Otevři ' + z, kam };
  }
  // „otevři v dalším okně YouTube a…“, „… v nové záložce“, „otevři v tom okně Alzu“
  for (const [vz, zde] of [[M_JINE, 0], [M_TADY, 1]]) if ((m = new RegExp(`(?:^|[ ,]+)(?:a )?(?:v|ve|do|na|vedle v) (${vz})(${M_OKNO})(?=[ ,]|$),? ?`).exec(n))) { const pred = t.slice(0, m.index), po = t.slice(m.index + m[0].length), z = (pred + (pred && po ? ' ' : '') + po).trim(); if (SLOVESO.test(bez(z)) && z.split(/\s+/).length > 1) return { t: z, kam: zde ? 'zde' : druhMista(m[1], m[2]) }; }
  if ((m = new RegExp(`^${V_TOMHLE},? (?=\\S)`).exec(n))) { const z = t.slice(m[0].length); if (SLOVESO.test(bez(z)) && z.split(/\s+/).length > 1) return { t: z, kam: 'zde' }; }
  return null;
}
function veta(t, n) {
  let m; const konec = x => t.slice(t.length - x.length).trim();
  if ((m = KRESLI.exec(n))) return E('kresli', { co: konec(m[1]) });
  if ((m = new RegExp(`^(zavri|zavrit|ukonci|minimalizuj|schovej|maximalizuj|zvetsi|prepni|ukaz)(?: mi| na)*(?: (?:to|ty|ten))? ${KTERE}(?: (?:okno|okna|okne))?(?: (?:od |v |ve |s )?(.+))?$`).exec(n)) || (m = new RegExp(`^(?:to |ten |ty )?${KTERE}(?: (?:okno|okna))?(?: (.+?))? (?:zavri|zavrit)$`).exec(n))) {
    const obr = !OKNEM[m[1]], kde = KDE_OKNO.find(x => x[1].test(obr ? m[1] : m[2]))[0], co = (obr ? m[2] : m[3]) || '', ok = /okn/.test(n) || !co || /^(?:chrom|edge|prohlizec|pruzkumnik|poznamkov|word|excel)/.test(co);
    if (/zalozk|kart[uy]|panel/.test(n) && /^(?:leve|prave|prvni|druhe)$/.test(kde) && !/^\w/.test(co.replace(/^(?:zalozk\w*|kart\w*|panel\w*)/, ''))) return E('oknoVyber', { akce: obr ? 'zavri' : OKNEM[m[1]], kde, co: '', zal: 1 });
    if (ok && !/zalozk|kart[uy]|panel/.test(n)) return E('oknoVyber', { akce: obr ? 'zavri' : OKNEM[m[1]], kde, co: /^(?:okn\w*|to|tam|tady|dole|nahore)$/.test(co) ? '' : co && konec(co).length === co.length ? n.endsWith(co) ? konec(co) : co : co });
  }
  if ((m = /^(?:otevri|spust|zapni)(?: mi)? (dve|dva|tri|ctyri|2|3|4) (?:nova |nove |ruzna )?okna (?:s |od |v |ve )?(.+)$/.exec(n)) || (m = /^(?:otevri|spust|zapni)(?: mi)? (.+?),? (?:a )?(?:v nem |v tom |tam |hned |rovnou |mi )*(dve|dva|tri|ctyri|2|3|4) (?:okna|zalozky|karty)$/.exec(n))) { const c = /^(?:dv[ea]|tri|ctyri|\d)$/, i = c.test(m[1]) ? 1 : 2, j = 3 - i; return E('oknaNova', { ...(i === 2 && /(?:v nem|v tom|tam) (?:hned |rovnou |mi )*(?:dv|tri|ctyri|\d)/.test(n) ? { vJednom: 1 } : {}), pocet: { dve: 2, dva: 2, tri: 3, ctyri: 4 }[m[i]] || +m[i], co: j === 2 ? konec(m[2]) : t.slice(n.indexOf(m[1]), n.indexOf(m[1]) + m[1].length) }); }
  if (/^(?:zavri|zavrit|vypni|ukonci)(?: (?:ho|ji|je|ten program|tu aplikaci|tu appku|tu stranku))(?: (?:prosim|zase|zpatky|uz|hned|teda|tam|tady))*$/.test(n)) return E('zavriPosledni');
  if ((m = new RegExp(`^(?:otevri|otevrit|rozklikni|klikni na|zobraz|ukaz)(?: mi)? ${TEN}${TAMHLE}$`).exec(n)) && !/^(?:zobraz|ukaz)(?: mi)? to$/.test(n)) return E('otevriNalez', { co: '' });
  if ((m = new RegExp(`^(?:otevri|otevrit|rozklikni|klikni na|vyber|zobraz|pust|prehraj|spust)(?: mi)?(?: tam| tady)?(?: ${TEN})? (prvni|druh\\w+|treti|ctvrt\\w+|pat[yaeou]\\w*|posledni)(?: (?:vysledek|odkaz|produkt|polozku|nabidku|zbozi|v poradi|video|videjko|clanek|pisnicku|z nich))?${TAMHLE}$`).exec(n))) return E('otevriNalez', { co: '', poradi: PORADI.find(x => x[0].test(m[1]))[1] });
  { const m9 = /^(otevri|spust|zapni)(?: mi)? (?:ten|tu|to) (.+)$/.exec(n); if (m9 && najdiWeb(m9[2]) && m9[2].split(' ').length < 4) return jeden(t.replace(/\s(?:ten|tu|to)\s/i, ' '), []); }
  if ((m = /^(?:otevri|rozklikni|zobraz)(?: mi)? (?:ten|tu|tamten|tamtu) (.+?)(?: (?:tam|tady|dole|nahore|na strance|prosim))*$/.exec(n)) && !/^(?:web|stranku|stranky|program|aplikaci|appku|soubor|slozku|dokument|mail|e-?mail|hru|poznamky|projekt)\b/.test(m[1])) return E('otevriNalez', { co: t.slice(n.indexOf(m[1], 6), n.indexOf(m[1], 6) + m[1].length), jinak: 1 });
  // pošta: přečíst, odpovědět, napsat
  const MAIL = '(?:ten |tenhle |tento |tom |tomhle |tomto |posledni |otevreny )?(?:mail\\w*|e-?mail\\w*|zprav[aeuy]|dopis\\w*)';
  if (new RegExp(`^(?:precti|cti|shrn|vysvetli|rekni)(?: mi)?(?: nahlas)?,? (?:co (?:je|pise|stoji|chce|chteji)(?: \\w+)?(?: \\w+)? (?:v|ve) )?${MAIL}(?: nahlas)?$|^(?:co|na co) (?:po mne |se me |se |mi |ode me |to |je |psal\\w* |pise |chce |chteji |pta |ptaji )+.*(?:v|ve|z|na) ${MAIL}$|^(?:co|na co) (?:po mne|se me|ode me|mi) (?:v tom |tam |tady )?(?:chce|chteji|pta|ptaji|pise|pisou)(?: .*)?$`).test(n)) return E('mail', { ukol: 'cti' });
  if ((m = new RegExp(`^(?:odpovez|odepis|napis odpoved|napsat odpoved|vymysli odpoved|pomoz mi odpovedet)(?: mi| mu| ji| jim)*(?: na)? ${MAIL}(?:[ ,:]+(.+))?$`).exec(n)) || (m = /^(?:odpovez|odepis)(?: mu| ji| jim)(?:[ ,:]+(.+))?$/.exec(n))) return E('mail', { ukol: 'odpoved', jak: m[1] ? konec(m[1]) : '' });
  if ((m = /^(?:napis|posli|sepis|poslat|napsat|vytvor)(?: mi| prosim)* (?:novy )?(?:e-?mail|mail|e-?mailovou zpravu)(?: |, )(.+)$/.exec(n))) return E('mail', { ukol: 'novy', jak: konec(m[1]) });
  return null;
}
const PREPINACE = [['ms-settings:network-wifi', 'wi-?fi(?:nu|ny)?'], ['ms-settings:bluetooth', 'bluetooth|blutut|blutuf'], ['ms-settings:nightlight', 'nocni (?:rezim|osvetleni|svetlo)|filtr modreho svetla'], ['ms-settings:network-airplanemode', '(?:rezim|mod) (?:letadlo|letadla|v letadle)|letov\\w+ rezim'], ['ms-settings:colors', '(?:tmav\\w+|svetl\\w+) (?:rezim|motiv|vzhled)(?: (?:ve |v )?windows)?'], ['ms-settings:batterysaver', '(?:sporic|setric) (?:baterie|energie)|uspor\\w+ rezim'], ['ms-settings:quiethours', 'nerusit|rezim nerusit|soustredeni'], ['ms-settings:network-mobilehotspot', '(?:mobilni )?hotspot']];
// „otevři YouTube, Gmail a kalendář“: víc věcí najednou, každá zvlášť
function vyctem(t) {
  const m = /^\s*(?:prosím\s+)?(otevři|otevřít|spusť|zapni|pusť)(?:\s+mi)?\s+(.+?)[.!?\s]*$/i.exec(t); if (!m) return null; const casti = m[2].split(/\s*,\s*(?:a\s+)?|\s+a\s+/).map(x => x.trim()).filter(Boolean); if (casti.length < 2 || casti.length > 6) return null;
  const zna = c => { const n = bez(c); return n.split(' ').length < 4 && (!!najdiWeb(n) || /^(?:word|excel|powerpoint|outlook|kalkulack\w*|poznamkov\w* blok|malovani|spotify|steam|discord|chrome?|edge|firefox|pruzkumnik|kalendar|teams|zoom|whatsapp|nastaveni|fotky|hodiny|mapy|photoshop|figma|notion|obs|vlc|telegram|slack|messenger|gmail|e-?mail)$/.test(n)); };
  return casti.every(zna) ? casti : null;
}
function jeden(t, rutiny) {
  t = ocisti(t); let n = bez(t), m;
  { const m0 = n.match(/^(?:tam (?:mi )?(?:najdi|vyhledej|hledej)|(?:najdi|vyhledej|hledej)(?: mi)? tam)(?: mi)? /); if (m0 && t.length > m0[0].length) return E('hledejTam', { co: t.slice(m0[0].length).trim() }); if (/^tam (?!a nazpet|a zpatky)/.test(n)) return jeden(t.slice(4), rutiny); }
  const zbytek = (re) => { const r = n.match(re); return r ? { m: r, text: t.slice(r[0].length).trim() } : null; };
  let z;
  if (!n) return E('nic');
  for (const r of rutiny || []) if (bez(r.nazev) === n || n === 'spust rutinu ' + bez(r.nazev) || n === 'rutina ' + bez(r.nazev)) return E('rutina', { nazev: r.nazev });

  // ovládání asistenta
  if (/^(schovej se|schovat|zmiz|jdi pryc|muzes jit|nashledanou|na shledanou|dobrou noc|dobrou|zatim ahoj|to je vse|to je vsechno|konec|zavri se|vypni se)$/.test(n)) return E('schovej');
  if (/^(neposlouchej|prestan poslouchat|ztlum se|ztlum mikrofon|vypni mikrofon|nevnimej|ted neposlouchej|mikrofon vypnout)$/.test(n)) return E('ztlum');
  if (/^(?:(?:tak|hele|ahoj) )?(?:co je (?:u tebe )?(?:noveho|novy)(?: (?:u tebe|v programu|v aplikaci|v enkaustu|v teto verzi|v nove verzi))?|co mas noveho|co (?:umis|zvladnes) noveho|co ses (?:nove )?naucil|co se (?:u tebe )?zmenilo(?: v programu)?|co je noveho v enkaustu|jakou mas verzi|jaka jsi verze)$/.test(n)) return { typ: 'novinky', ptal: /^(?:(?:tak|hele|ahoj) )?co je noveho$/.test(n) ? 1 : 0 };
  if (/^(co (?:vsechno )?umis|co (?:vsechno )?dokazes|napoveda|pomoc|jake umis prikazy|ukaz prikazy|co (?:vsechno )?(?:ti |tady |tu |s tim |s tim tady )?(?:muzu|mohu|jde|se da) (?:rict|rikat|udelat|delat)|co (?:s tim )?(?:tu |tady |ted )?(?:umis|dokazes|zvladnes)(?: (?:tady|tu|s tim|s textem|s timhle|delat|udelat|noveho))*|co (?:noveho|jeste|dalsiho|vsechno) (?:umis|dokazes)|co je (?:noveho v enkaustu|v enkaustu noveho)|(?:porad|rekni)(?: mi)? co (?:mam |muzu |mam ti )?(?:zkusit|rict|umis)|jak (?:ti mam|te mam|se) (?:rikat prikazy|ovlada\w*|pouziva\w*))$/.test(n)) return E('napoveda');
  if (/^(?:precti|cti|prectes)(?: mi)?(?: nahlas)? (?:to|tohle|ten text|ten clanek|ten mail|ten e-?mail|oznacen\w*(?: text)?)(?: nahlas)?$/.test(n)) return E('precti');
  if (/^(?:zopakuj|rekni|opakuj)(?: mi)? to(?: (?:jeste jednou|znovu|nahlas))?$|^(?:co jsi rikal|jeste jednou)$/.test(n)) return E('zopakuj');
  if (/^(tvoje nastaveni|nastaveni asistenta|otevri (?:tvoje|svoje) nastaveni|nastaveni kapky)$/.test(n)) return E('nastaveni');
  if (/^(?:(?:ne,? )?(?:to|tohle) jsem (?:ale )?nechtela?|(?:to byl |to bylo )?omyl(?:em)?(?: jsem .*)?|vrat,? ?(?:to|vse|vsechno)?,? ?(?:co (?:jsi|si|ses) (?:ted |prave |naposledy? )?udelal|jak to bylo(?: predtim)?|do puvodniho stavu)|zrus (?:to ?,? ?)?co jsi (?:ted |prave )?udelal)$/.test(n)) return E('vratit');
  if (/^(?:ukaz|zobraz|dej|napis)(?: mi)?(?: tam| tu| tady)? (?:cisla|cisilka|cislicka)(?: tlacitek| u tlacitek| na (?:tlacitka|obrazovku))?$|^ocisluj(?: mi)?(?: to| tlacitka| obrazovku| stranku| (?:vsechny |ty |ta )?(?:odkazy|vysledky|tlacitka|prvky))?$/.test(n)) return E('cisla', { zap: true }); if (/^(?:schovej|zrus|zavri|skryj|dej pryc)(?: ta)? (?:cisla|cisilka)$/.test(n)) return E('cisla', { zap: false });
  if (/^(stop|prestan|dost|staci|uz dost|zastav(?: to)?|nech toho|zrus to|pockej|pockej chvili|moment|nic|zapomen na to|to nic|nevadi)$/.test(n)) return E('zrus');
  if (/^(?:(?:muzes|zacni|budes|at|abys|chci at)(?: zase)? )*(?:mluv\w*(?: (?:na me|se mnou|nahlas|hlasem|zase|na mne|mi do sluchatek|do sluchatek))*|(?:odpovid\w+|cti|rikej|rikat)(?: mi)?(?: (?:to|odpovedi|vsechno))*(?: (?:nahlas|hlasem|do sluchatek))|(?:na me|se mnou|nahlas) mluv\w*)$/.test(n)) return E('hlas', { zap: true });
  if (/^(?:mlc|(?:uz |radsi )?nemluv(?: na me| nahlas| uz)*|bud (?:zticha|ticho|potichu)|prestan (?:na me |nahlas )?(?:mluvit|na me mluvit)|(?:odpovidej|pis)(?: mi)?(?: jen(?:om)?)? (?:potichu|textem|bez hlasu|pisemne)|vypni (?:hlas|mluveni))$/.test(n)) return E('hlas', { zap: false });
  if (/^(diktat|diktuj|diktovani|zapni diktovani|zacni diktovani|budu diktovat|rezim diktovani|spust diktovani|pis co (?:rikam|reknu)|pis za mnou)$/.test(n)) return E('diktat', { zap: true });
  if (ANO.test(n)) return E('ano');
  if (/^(?:ne(?: ne)*|nechci|radsi ne|v zadnem pripade|ne dekuju|ne diky|nedelej to|nech to(?: byt)?)$/.test(n)) return E('ne');
  { const v = veta(t, n); if (v) return v; }

  // rutiny: „když řeknu ráno, otevři gmail a otevři kalendář“
  if ((m = n.match(/^(?:kdyz reknu|(?:uloz|vytvor|udelej)(?: si)? rutinu) ["„]?(.+?)["“”]?\s*(?:,|:| tak | udelej )\s*/))) {
    const od = n.indexOf(m[1], 4), nazev = t.slice(od, od + m[1].length).replace(/["„“”]/g, '').trim(), prikaz = t.slice(m[0].length).replace(/^tak /i, '').trim();
    if (nazev && prikaz) return E('ulozRutinu', { nazev, prikaz });
  }
  if ((z = zbytek(/^(?:smaz|zapomen|zrus) rutinu /))) return E('smazRutinu', { nazev: z.text });

  // připomínky a minutky
  if (/^(zrus|vypni|smaz) (?:vsechny )?(?:minutk\w+|casovac\w*|pripomin\w+|budik\w*)$/.test(n)) return E('zrusMinutky');
  if ((z = zbytek(/^(?:pripomen(?:out)?|upozorni|rekni)(?: mi| me)?[ ,]+/)) || (z = zbytek(/^(?:nastav|zapni|spust|dej)(?: mi)? (?:minutku|casovac|stopky|budik|odpocet|pripominku)[ ,]*/)) || (z = zbytek(/^(?:minutka|casovac|budik)[ ,]*/))) {
    const r = bez(z.text); let mm;
    const uklidCo = s => s.replace(/^[\s,]*(?:že mám|ze mam|že|ze|ať|at|abych|na to,?|na)?[\s,]+/i, '').replace(/^[,\s]+|[,.\s]+$/g, '');
    if ((mm = r.match(/(?:^|\s)(?:za|na) /)) || /^\d/.test(r)) {
      const od = mm ? mm.index + mm[0].length : 0, d = doba(r.slice(od));
      if (d) { const pred = mm ? z.text.slice(0, mm.index) : '', po = z.text.slice(od + d[1]); return E('minutka', { sekund: d[0], text: uklidCo(' ' + (po.trim() || pred)) }); }
    }
    if ((mm = r.match(/(?:^|\s)(?:v|ve|na) (\d{1,2})(?:[:.](\d{2})| hodin\w*)?(?=\s|$|,)/))) {
      const h = +mm[1], mi = +(mm[2] || 0); if (h < 24 && mi < 60) return E('budik', { h, m: mi, zitra: /zitra/.test(r), text: uklidCo(' ' + (z.text.slice(mm.index + mm[0].length).trim() || z.text.slice(0, mm.index)).replace(/z[ií]tra/i, '')) });
    }
    if (/^pripomen/.test(n)) return E('poznamka', { text: z.text.replace(/^že /i, '') });
  }

  // poznámky
  if (/^(?:otevri|ukaz|precti|zobraz)(?: mi)?(?: moje)? (?:poznamky|seznam ukolu|ukoly)$/.test(n)) return E('poznamky');
  if (/^(?:smaz|zrus) posledni poznamku$/.test(n)) return E('smazPoznamku');
  if ((z = zbytek(/^(?:zapis|poznamenej|zaznamenej|uloz|udelej|pridej|nova|vytvor)(?: si| mi)? (?:poznamk[ua]|do poznamek|ukol|na seznam|do seznamu)[ ,:]*(?:ze )?/)) || (z = zbytek(/^(?:poznamka|poznamenej si|zapis si)[ ,:]+(?:ze )?/))) if (z.text) return E('poznamka', { text: z.text });

  // práce s označeným textem nebo tím, co je na obrazovce (AI)
  const TOHLE = '(?:to|tohle|toto|ten text|(?:ten |tenhle )?(?:oznaceny )?(?:text|mail|e-?mail|odstavec|clanek)|oznacen\\w*(?: text)?|co mam oznacen\\w*)';
  if ((m = n.match(new RegExp(`^(?:oprav|zkontroluj)(?: mi)? (?:${TOHLE}|chyby|pravopis|gramatiku)(?: .*)?$`)))) return E('uprav', { ukol: 'Oprav pravopis, čárky a překlepy. Styl a význam nech.' + (n.length > 24 ? ' Doslovné zadání: ' + t : '') });
  if ((m = n.match(new RegExp(`^preloz(?: mi)?(?: ${TOHLE})?(?: do ([a-z]+))?$`)))) return E('uprav', { ukol: `Přelož text do jazyka: ${m[1] ? t.slice(-m[1].length) : 'češtiny (pokud už je česky, do angličtiny)'}.` });
  if (new RegExp(`^(?:prepis|zkrat|prodluz|uprav|vylepsi|preformuluj|zformaluj)(?: mi)? ${TOHLE}(?: .*)?$`).test(n)) return E('uprav', { ukol: t });
  if (new RegExp(`^(?:shrn|vysvetli|co znamena|strucne shrn)(?: mi)? (?:${TOHLE}|tuhle stranku|co ctu)(?: .*)?$`).test(n)) return E('rozeber', { ukol: t });
  if (/^(?:odpovez|napis odpoved|vymysli odpoved)(?: mi)?(?: na)?(?: (?:to|tohle|ten mail|ten e-?mail|tu zpravu|tuhle zpravu|oznacen\w*))?(?:[ ,].*)?$/.test(n)) return E('uprav', { ukol: 'Napiš odpověď na tento text. Zadání: ' + t, odpoved: true });
  if (/(?:na|z) (?:me |moji |moje |mem )?(?:obrazov\w+|monitor\w*|plose)\b|^co (?:to )?(?:tu |tady )?(?:vidis|je tohle)|^co je to tady|^podivej se/.test(n) && !/^(napis|otevri|spust|vyfot|udelej|najdi)/.test(n)) return E('obrazovka', { dotaz: t });

  // psaní
  if ((z = zbytek(/^(?:napis|sepis|vymysli|vytvor)(?: mi)? (?=(?:e-?mail|mail|zpravu|dopis|clanek|prispevek|popisek|inzerat|nabidku|text (?:o|na|pro)|pozvanku|podekovani|omluvu|reklamaci|basnicku|vtip|odstavec|seznam|osnovu|smlouvu|upominku|kratk|strucn|slusn|zdvoril|formaln)\w*)/)) && z.text.split(' ').length > 1) return E('sepis', { ukol: t });
  if ((z = zbytek(/^(?:napis|pis|napsat|dej|pridej|zapis)(?: mi| si)? do (?:poznamek|poznamky|zapisniku)[ ,:]+(?:ze )?/)) && z.text) return E('poznamka', { text: z.text });
  { const v = /^(?:tady )?do (?!(?:poznamek|vyhledavace|googlu?|googlu|chatu|zpravy|toho|wordu|excelu)\b)((?:pole |kolonky |policka )?\S+(?: \S+){0,2}?) (?:napis|vypln|zadej|dej|vepis)(?: mi)?[ ,:]+(.+)$/.exec(n) || /^(?:napis|vypln|zadej|vepis)(?: mi)? do ((?:pole|kolonky|policka) \S+)[ ,:]+(.+)$/.exec(n) || /^vypln (\S+(?: \S+)?)(?: jako|:) (.+)$/.exec(n); if (v) return E('vypln', { pole: v[1], text: t.slice(-v[2].length) }); }
  if (/^(?:za|vy|pre)pni (?:mi )?(?:tady|tu) /.test(n) || /^(?:otevri|ukaz|zobraz) (?:mi )?tady /.test(n)) return E('ovladej', { co: t });
  if ((z = zbytek(/^(?:napis|pis|napsat)(?: tam| tady| mi| sem| do toho)?[ ,:]+/)) && z.text) return E('pis', { text: z.text.replace(/^["„]|["“”]$/g, '') });

  // výpočty, čas, počítač
  if (/^(?:kolik je|jaky je|rekni mi)(?: ted| prave)? (?:hodin|cas)$|^kolik je hodin$/.test(n)) return E('cas');
  if (/^(?:kolikateho je|kolikateho mame|jake je(?: dnes| dneska)? datum|co je dnes(?:ka)? za den|jaky je dnes(?:ka)? den|jaky mame den|kolikateho je dnes(?:ka)?)$/.test(n)) return E('datum');
  if (/^kolik (?:mam|mi zbyva|je) (?:volneho )?(?:mista|volneho mista)(?: na disku| na pocitaci)?$/.test(n)) return E('disk');
  if ((z = zbytek(/^(?:kolik je|spocitej|vypocitej|kolik dela|vypocti)(?: mi)? /))) { const v = pocitej(bez(z.text)); if (v != null) return E('vypocet', { zadani: z.text, vysledek: v }); }
  if (/^[\d(].*[*/+×÷x-].*\d/.test(n)) { const v = pocitej(n); if (v != null) return E('vypocet', { zadani: t, vysledek: v }); }

  // zvuk a hudba
  if ((m = n.match(new RegExp(`^(?:nastav |dej |zmen )?(?:hlasitost|zvuk)(?: na)? (${CS}) ?(?:%|procent\\w*)?$`))) && cislo(m[1]) != null) return E('hlasitost', { na: Math.max(0, Math.min(100, cislo(m[1]))) });
  if (/^(?:zesil|pridej (?:zvuk|hlasitost)|hlasiteji|vic nahlas|dej to vic nahlas|dej to hlasiteji)(?: (?:to|zvuk|hudbu|hlasitost))?(?: (?:trosku|trochu|malinko|jeste|o neco|vic))*$/.test(n)) return E('hlasitost', { o: 10 });
  if (/^(?:ztis|ztisit|uber (?:zvuk|hlasitost)|snizt? (?:zvuk|hlasitost)|potichu|tiseji|dej to tiseji|sniz hlasitost)(?: (?:to|zvuk|hudbu|hlasitost))?$/.test(n)) return E('hlasitost', { o: -10 });
  if (/^(?:ztlum|vypni zvuk|vypni zvuk pocitace|ztlum to|ztlum zvuk|ztlum pocitac|zapni zvuk|odtlum|zrus ztlumeni)(?: to)?$/.test(n)) return E('media', { co: 'mute' });
  if (/^(?:pauza|pozastav(?: to| hudbu| video)?|stopni(?: to| hudbu| video)|zastav (?:hudbu|video|pisnicku)|pokracuj(?: v prehravani)?|prehraj|pust to|(?:pust|zapni|prehraj) (?:hudbu|muziku|pisnicky)|pusti? dal)$/.test(n)) return E('media', { co: 'play', hraj: !/^(?:pauza|pozastav|stopni|zastav)/.test(n) });
  if (/^(?:dalsi|preskoc|pristi)(?: (?:pisnick[ua]|skladb[ua]|song|video|to))?$/.test(n)) return E('media', { co: 'next' });
  if (/^(?:predchozi|minula|vrat)(?: (?:pisnick[ua]|skladb[ua]|song|video))$/.test(n)) return E('media', { co: 'prev' });

  // záložky prohlížeče
  const ZAL = '(?:zalozk[uya]|kart[uya]|panely?|taby?)', VS = '(?:vsechny |vsechna |vsecky )';
  if ((m = n.match(new RegExp(`^(?:muzes |prosim )?(?:zavri|zavrit|pozavirej|zrus)(?: mi)? (${VS}?)(?:ty |tyhle |tyto |svoje |sve )?((?:ostatni |jine )?)${ZAL}(?:[ ,]+(.+))?$`))) && !(/^zavri (?:tuhle |tu |tuto |aktualni )?(?:zalozku|kartu|panel)$/.test(n))) {
    const co = (m[3] || '').trim(); if (m[2] || /^krome (?:teto|tehle|tyhle|aktualni)/.test(co)) return E('zavriZalozky', { co: 'ostatni' }); if (/^(?:co|ktere|ktery|kterou|cos|coz) |^(?:z |od |s )?(?:toho )?(?:porovnani|porovnavani|hledani|srovnani|tebe|nabidkami|nabidek)$/.test(co)) return E('zavriZalozky', { co: 'moje' });
    if (co) return E('zavriZalozky', { co: 'jmeno', text: t.slice(-co.length).replace(/^(?:s názvem|se jménem|s|se|na|z|od) /i, '') }); return E('zavriZalozky', { co: m[1] ? 'vse' : 'moje' });
  }
  // porovnání nabídek přes víc webů
  if (/^(?:zrus|zastav|ukonci|prestan)(?: to| ten)? (?:ukol|planovani|hledani|porovnavani|porovnani|pruzkum|vyzkum|hledat|porovnavat)$/.test(n)) return E('porovnejStop');
  if (/^(?:jak (?:jsi|to jde|to vypada|si) ?(?:daleko)?(?: s (?:hledanim|porovnanim|tim))?|uz (?:to )?mas(?: to)?|co (?:jsi|uz jsi) nasel)$/.test(n)) return E('porovnejStav');
  if (/^(?:ukaz|otevri|zobraz)(?: mi)? (?:posledni |to )?(?:porovnani|srovnani|plan|vysledky (?:hledani|porovnani))$/.test(n)) return E('porovnejUkaz');
  if (!/ (?:na|v|ve) (?:you ?tube|jutub\w*|google|googlu|mapach|wikipedii|spotify)\b/.test(n)) {
    if ((z = zbytek(/^(?:porovnej|srovnej|udelej (?:porovnani|srovnani|pruzkum))(?: mi)?(?: (?:ceny|nabidky))?(?: (?:na|u|pro))? /)) && z.text && !/^(?:to|tohle|text|tyhle|tyto|oznacen)/.test(bez(z.text))) return E('porovnej', { co: z.text });
    if ((z = zbytek(/^(?:(?:muzes|prosim|zkus)(?: mi)? )?(?:(?:projdi|projed|prohledej) (?:weby|internet|obchody|eshopy) a )?(?:najdi|najit|vyber|vybrat|porad|sezen|vyhledej|vyhledat|hledej|zjisti)(?: mi)?(?: na (?:internetu|webu|netu|googlu))? (?=(?:\S+ ){0,3}?(?:nejvyhodnejsi|nejlepsi|nejlevnejsi|nejvhodnejsi)\w* )/)) && z.text) return E('porovnej', { co: z.text });
    if ((z = zbytek(/^(?=(?:jaky|jaka|jake|ktery|ktera|ktere) .*(?:koupit|poridit|vyhodnejsi|se vyplati))/)) && z.text) return E('porovnej', { co: z.text });
  }
  // průzkum stránky
  const HLEDEJ = '(?:najdi|vyhledej|hledej|zjisti|podivej se)(?: mi)?';
  if ((m = n.match(new RegExp(`^(?:${HLEDEJ} na (?:webu|strankach|strance) |na (?:webu|strankach|strance) )((?:www\\.)?[a-z0-9-]+(?:\\.[a-z0-9-]+)*\\.[a-z]{2,})[ ,]+(?:${HLEDEJ} )?(.+)$`)))) return E('prozkoumej', { url: 'https://' + m[1], co: t.slice(-m[2].length) });
  if ((z = zbytek(new RegExp(`^${HLEDEJ} (?:na (?:teto |tehle |tyhle |ty |tyto )?(?:strance|strankach)|na (?:tomhle |tomto |tom )?webu|tady(?: na (?:strance|webu))?|tu)[ ,]+(?:kde (?:je|jsou|najdu) )?`))) && z.text) return E('prozkoumej', { co: z.text });
  if ((z = zbytek(/^(?:nemuzu|nemohu|nedokazu|neumim) (?:tu |tady |na (?:teto |tehle )?strance )*(?:najit|nalezt)(?: (?:tu|tady|na (?:teto |tehle )?strance))?[ ,]+(?:kde (?:je|jsou) )?/)) && z.text) return E('prozkoumej', { co: z.text });
  if ((z = zbytek(/^kde (?:tady|tu|na (?:teto |tehle )?(?:strance|webu)) (?:je|jsou|najdu|mam|maji) /)) && z.text) return E('prozkoumej', { co: z.text });
  if (/^(?:odklikni|zavri|zrus|odmitni|schovej)(?: mi)? (?:to |ten |tu |ty )?(?:okenko|okynko|cookies|cookie|listu|vyskakovaci okno|reklamu|souhlas)(?: .*)?$/.test(n)) return E('odklid');
  // vzhled kapky
  if ((m = n.match(/^(?:zmen|nastav|prepni|dej)(?: si| mi)? (?:barvu|vzhled|kapku|barvu kapky|vzhled kapky)(?: na)? (.+)$/))) { const id = [['inkoust', /inkoust|cern|vychozi|puvodni/], ['purpur', /purpur|cerven|vinov/], ['kobalt', /kobalt|modr/], ['smaragd', /smaragd|zelen/], ['jantar', /jantar|oranzov/], ['perla', /perl|bil/], ['rtut', /rtut|stribr|kov/], ['zlato', /zlat/], ['noc', /noc|hvezd|oblo/]].find(x => x[1].test(m[1])); if (id) return E('vzhled', { id: id[0] }); }
  // ukazování a mačkání čehokoliv na obrazovce vlastním kurzorem
  if ((m = /^(?:(?:ne|no|tak|ale) )*(?:musis|mel bys|mas|potrebuju|muzes|chci) (?:(?:tam|na to|ted|prosim|at) )*(?:kliknout|klikni|kliknes|zmacknout|stisknout)(?: (?:na|do))? /.exec(n))) return jeden('Klikni na ' + t.slice(m[0].length), rutiny);
  if ((z = zbytek(/^(?:klikni|kliknout|zmackni|stiskni|zmacknout|tukni|rozklikni)(?: mi)?(?: prosim)?(?: (?:na|do))?(?: (?:to|ten|tu|ta))?(?: (?:tlacitko|odkaz|ikonu|zalozku|polozku|nabidku|pole|policko))? /)) && z.text && !/^(?:enter|escape|mezernik|ctrl|alt|shift|tabulator|delete|backspace)\b/.test(bez(z.text))) return E('klikni', { co: z.text });
  if ((z = zbytek(/^(?:ukaz(?: mi)?|porad(?: mi)?|najdi(?: mi)?)[ ,]+kde (?:je|jsou|najdu|mam|se nachazi)(?: (?:tu|tady|tlacitko|odkaz|ikona|nabidka|to))* /)) && z.text) return E('ukazKde', { co: z.text });
  if ((z = zbytek(/^kde (?:je|najdu|mam) (?:tu |tady )?(?:tlacitko|odkaz|ikona|ikonu|nabidka|nabidku|policko|pole) /)) && z.text) return E('ukazKde', { co: z.text });
  if ((z = zbytek(/^ukaz(?: mi)? (?:tlacitko|odkaz|ikonu|nabidku|policko|pole) /)) && z.text) return E('ukazKde', { co: z.text });

  // klávesové zkratky a okna
  for (const [re, k, hlaska] of KLAVESY) if (new RegExp(re).test(n)) return E('klavesa', { k, hlaska });
  if (/^(?:ukaz|zobraz|jdi na|otevri) plochu$|^(?:schovej|minimalizuj) (?:vsechno|vse|vsechna okna)$/.test(n)) return E('klavesa', { k: 'win+d', hlaska: 'Plocha' });
  if (/^(?:zavri|zavrit)(?: (?:to|tohle|okno|aktualni okno|toto okno|tohle okno|tuhle aplikaci|program))$/.test(n)) return E('okno', { co: 'zavri' });
  if (/^minimalizuj(?: (?:to|tohle|okno|toto okno|tohle okno))?$/.test(n)) return E('okno', { co: 'min' });
  if (/^(?:maximalizuj|zvetsi okno|roztahni)(?: (?:to|tohle|okno|toto okno|tohle okno))?$/.test(n)) return E('okno', { co: 'max' });
  if ((m = n.match(/^(?:dej |posun |presun |hod |prichyt )?(?:to |okno |tohle |tohle okno )?(?:do|na)? ?(?:pul\w+ |okno )?(doleva|doprava|vlevo|vpravo|levou stranu|pravou stranu|leve poloviny|prave poloviny)$/))) return E('klavesa', { k: /lev|vlevo/.test(m[1]) ? 'win+left' : 'win+right', hlaska: /lev|vlevo/.test(m[1]) ? 'Okno je vlevo' : 'Okno je vpravo' });
  if (/^(?:dej |posun |presun |hod |prepni )?(?:to |okno |tohle )*(?:na|na ten) (?:druhy|vedlejsi|dalsi) (?:monitor|obrazovku|displej)$/.test(n)) return E('klavesa', { k: 'win+shift+right', hlaska: 'Na druhém monitoru' });
  if (/^(?:ukaz|zobraz) (?:vsechna |otevrena )*okna$|^prepinani oken$/.test(n)) return E('klavesa', { k: 'win+tab', hlaska: 'Přehled oken' });
  if ((z = zbytek(/^(?:prepni|prepnout|jdi|prejdi|ukaz)(?: se)?(?: mi)?(?: na| do| okno)+ /))) return E('prepni', { co: z.text });
  // „otevři poslední stažený soubor“
  if (/^(?:otevri|ukaz|spust)(?: mi)? (?:(?:ten|to),? )?(?:(?:posledni|nejnovejsi|naposled)(?:ho|e)? (?:stazen\w+|stahnut\w+)(?: soubor\w*)?|(?:soubor )?co (?:jsem|se) (?:ted |prave |naposledy? )?(?:stahl\w*|stahnul\w*)(?: naposledy?)?)$/.test(n)) return E('posledniStazeny');
  if ((z = zbytek(/^(?:zavri|ukonci|vypni) /)) && !/^(?:pocitac|komp|pc|windows|zvuk|mikrofon)/.test(bez(z.text))) return E('zavriApku', { co: z.text });

  // snímek, systém
  if (/^(?:udelej|porid|vyfot|sejmi)?(?: mi)? ?(?:snimek|screenshot|skrinsot|print ?screen|fotku)?(?: cele)? ?(?:obrazovky|obrazovku|monitoru|monitor)?$/.test(n) && /(snimek|screenshot|skrinsot|print|vyfot|obrazovk|sejmi)/.test(n)) return E('snimek');
  if (/^(?:vyrizni|vystrizek|udelej vystrizek|vyber cast obrazovky)/.test(n)) return E('klavesa', { k: 'win+shift+s', hlaska: 'Označ část obrazovky' });
  if (/^(?:zamkni|zamknout|uzamkni)(?: (?:pocitac|obrazovku|to|pc|komp))?$/.test(n)) return E('system', { co: 'zamkni' });
  if ((m = n.match(/^(vypni|vypnout|restartuj|restartovat|uspi|uspat) (?:pocitac|komp|pc|windows|to)$/))) return E('system', { co: /^vyp/.test(m[1]) ? 'vypni' : /^res/.test(m[1]) ? 'restart' : 'uspi' });

  if ((z = zbytek(/^najdi (?:na strance|v textu|v dokumentu|tady) /))) return E('najdiZde', { text: z.text });

  // vyhledávání
  const Q = encodeURIComponent, hledej = (url, popis) => E('web', { url, popis });
  if ((m = n.match(/^(?:jak (?:je|bude|ma byt)(?: dnes(?:ka)?| zitra)?|jake (?:je|bude|ma byt))(?: (dnes(?:ka)?|zitra|venku))? ?(?:pocasi|venku)?(.*)$/)) && /pocasi|venku/.test(n)) return E('web', { otazka: t, url: 'https://www.google.com/search?q=' + Q(('počasí ' + (/zitra/.test(n) ? 'zítra ' : '') + t.slice(n.length - m[2].length).replace(/^\s*(dnes\w*|z[ií]tra|venku)/i, '').replace(/^\s*(?:ve?|na)\s/i, '')).trim()), popis: 'Počasí' });
  if ((z = zbytek(/^(?:ukaz(?: mi)? |najdi(?: mi)? )?(?:cestu|trasu|navigaci|navigaci|naviguj(?: me)?|jak se dostanu|kudy)(?: na| do| k| z| ze)* /))) {
    const r = t.slice(n.match(/^(?:ukaz(?: mi)? |najdi(?: mi)? )?\S+(?: se dostanu| me)?/)[0].length).trim(), rn = bez(r), a = rn.match(/^(?:z|ze|od) (.+?) (?:do|na|k) (.+)$/);
    if (a) return hledej(`https://www.google.com/maps/dir/?api=1&origin=${Q(r.slice(rn.indexOf(a[1]), rn.indexOf(a[1]) + a[1].length))}&destination=${Q(r.slice(r.length - a[2].length))}`, 'Trasa');
    return hledej('https://www.google.com/maps/dir/?api=1&destination=' + Q(z.text), 'Trasa: ' + z.text);
  }
  const NA = { 'you ?tube|jutub\\w*|y-?u-?tube|y-?outube|youtubu': ['https://www.youtube.com/results?search_query=', 'YouTube'], 'mapach|mape|google mapach': ['https://www.google.com/maps/search/', 'Mapy'], 'wikipedii|wiki': ['https://cs.wikipedia.org/w/index.php?search=', 'Wikipedie'], 'alze|alza': ['https://www.alza.cz/search.htm?exps=', 'Alza'], 'seznamu': ['https://search.seznam.cz/?q=', 'Seznam'], 'heurece': ['https://www.heureka.cz/?h%5Bfraze%5D=', 'Heureka'], 'bazosi': ['https://www.bazos.cz/search.php?hledat=', 'Bazoš'], 'obrazcich|obrazkach|google obrazcich': ['https://www.google.com/search?tbm=isch&q=', 'Obrázky'], 'gmailu|mailu|mailech|emailech|e-mailech|poste': ['https://mail.google.com/mail/u/0/#search/', 'Gmail'], 'githubu': ['https://github.com/search?q=', 'GitHub'] };
  if ((z = zbytek(/^(?:najdi|vyhledej|hledej|vyhledat|najit|pust|prehraj|zahraj|ukaz|otevri|vygoogli|vygugli)(?: mi)? /))) {
    const zn = bez(z.text);
    for (const w of HLEDANI) { let a = zn.match(new RegExp(`^(?:na|v|ve) (?:${w[0]})(?: |, )(.+)$`)); if (a) return hledejWeb(w, z.text.slice(z.text.length - a[1].length)); a = zn.match(new RegExp(`^(.+?) (?:na|v|ve) (?:${w[0]})$`)); if (a) return hledejWeb(w, z.text.slice(0, a[1].length)); }
    for (const k in NA) {
      let a = zn.match(new RegExp(`^(?:na|v|ve) (?:${k})(?: |, )(.+)$`)); if (a) return hledej(NA[k][0] + Q(z.text.slice(z.text.length - a[1].length)), `${NA[k][1]}: ${z.text.slice(z.text.length - a[1].length)}`);
      a = zn.match(new RegExp(`^(.+?) (?:na|v|ve) (?:${k})$`)); if (a) return hledej(NA[k][0] + Q(z.text.slice(0, a[1].length)), `${NA[k][1]}: ${z.text.slice(0, a[1].length)}`);
    }
  }
  if ((z = zbytek(/^(?:pust|prehraj|zahraj)(?: mi)? (?:(?:pisnick\w+|song|skladbu|hudbu|video|neco)(?: od| od skupiny)? )?/)) && z.text && !najdiWeb(bez(z.text)) && !/^(?:to|ten|tu|ta|tohle|tenhle|tuhle|toto|dalsi|predchozi|predesl\w+|nasledujici|posledni|nejnovejsi|prvni|druh[eyoua]\w*|treti\w*|znovu|od zacatku|dal)(?: |$)/.test(bez(z.text)) && /^(?:pust|prehraj|zahraj)/.test(n)) return { ...hledej('https://www.youtube.com/results?search_query=' + Q(z.text), 'YouTube: ' + z.text), ...(/^pust(?: mi)? (?!pisnick|song|sklad|hudb|video|neco)/.test(n) ? { program: z.text } : {}) }; // „pusť Spotify“ je program, když tu takový je
  if ((z = zbytek(/^(?:najdi|vyhledej|hledej|otevri)(?: mi)? (?:soubor|dokument|slozku|fakturu)(?:y)?(?: s nazvem| jmenem)? /)) && !/^(?:hledej|najdi|vyhledej) fakturu/.test(n) || (z && z.text)) if (z && z.text && /soubor|slozk|dokument/.test(n.slice(0, 30)) && !Object.values(SLOZKY).some(v => plny(v).test(n.replace(/^otevri (?:mi )?/, '')))) return E('soubor', { co: z.text });
  if ((z = zbytek(/^(?:najdi|vyhledej|hledej|vyhledat|najit|vygoogli|vygugli|zagoogli|googli|zjisti|podivej se na internet\w*)(?: mi| si)?(?: neco)?(?: na (?:internetu|googlu|google|webu|netu))?(?: o| ohledne)?[ ,:]+/)) && z.text) return E('web', { url: 'https://www.google.com/search?q=' + Q(z.text), popis: z.text, ...(/^(?:zjisti|podivej)/.test(n) || (z.text.split(/\s+/).length > 3 && !/googl|vygugl/.test(n)) ? { otazka: t } : {}) });

  // otevírání
  if ((m = n.match(/^(?:otevri|vytvor|udelej|zaloz|napis|chci)(?: mi)? (?:novy|novou|nove|nova) (.+)$/)) || (m = n.match(/^(?:novy|nova|nove|novou) (.+)$/))) for (const [re, url] of NOVE) if (plny(re).test(m[1])) return hledej(url, 'Nový ' + m[1]);
  if ((z = zbytek(/^(?:otevri|otevrit|otevrete|spust|spustit|zapni|pust|ukaz|zobraz|jdi na|prejdi na|bez na|nacti)(?: mi| tam| mne)?(?: (?:aplikaci|program|stranku|stranky|web|hru|okno|ten|tu))* /)) && z.text) {
    let co = z.text.replace(/^(?:na )?/i, ''), cn = bez(co);
    const bezNa = cn.replace(/ (?:v prohlizeci|na internetu|v chromu)$/, ''); co = co.slice(0, bezNa.length); cn = bezNa;
    for (const k in SLOZKY) if (plny(SLOZKY[k]).test(cn)) return E('slozka', { co: k });
    for (const k in NASTAV) if (plny(NASTAV[k]).test(cn)) return E('web', { url: k, popis: co });
    const pop = /^(?:s|se|kde jsou|kde je|na|pro) (?:\w+ )?(videama|videi|videa|filmama|filmy|serialama|serialy|mapama|mapami|mapy|prekladama|preklady)\b/.exec(cn); if (pop) { const p = /^vid/.test(pop[1]) ? 'youtube' : /^(?:film|serial)/.test(pop[1]) ? 'netflix' : /^map/.test(pop[1]) ? 'mapy' : 'prekladac', u = najdiWeb(p); if (u) return E('web', { url: u, popis: p === 'youtube' ? 'YouTube' : p[0].toUpperCase() + p.slice(1), apka: p }); }
    const w = najdiWeb(cn);
    if (w) return E('web', { url: w, popis: co, apka: co });
    const dom = cn.replace(/ tecka /g, '.').replace(/ (cz|com|sk|eu|org|net)$/, '.$1').replace(/\s/g, '');
    if (/^(?:https?:\/\/)?[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:cz|com|sk|eu|org|net|io|ai|app|dev|info|tv|de|pl|co\.uk)(?:\/\S*)?$/.test(dom)) return hledej(/^https?:/.test(dom) ? dom : 'https://' + dom, dom);
    const p = podobnyWeb(cn); return E('apka', { co, ...(p ? { mozna: p } : {}) });
  }
  const w = najdiWeb(n); if (w && n.length > 3 && !/^(mail|email|postu)$/.test(n)) return E('web', { url: w, popis: t, apka: t });
  return E('ai', { text: t });
}

// roztržená a zkomolená jména: „i Phone“, „na zbožíc ze“, „na sboží CZ“; „20, třikrát 7“ je dvacet tři krát sedm
const spoj = text => text.replace(/(?<!\p{L})i[ -](?=(?:Phone|Pad|Mac|Cloud)(?!\p{L}))/gu, 'i').replace(/(?<!\p{L})[zs]bož[ií](?:c ze|c\.? ?z|[ .]*(?:cz|c z|ce ?z|tečka cz))(?!\p{L})/giu, 'Zboží.cz').replace(/^((?:prosím )?otevři(?: mi)? )i dnes(?=[.!?]*$)/iu, '$1iDNES')
    .replace(/((?:^|\s)(?:kolik je|spočítej|vypočítej)(?: mi)? )([2-9]0),? (jedna|dva|tři|čtyři|pět|šest|sedm|osm|devět)krát (?=\d)/giu, (m, a, d, j) => `${a}${+d + ['jedna', 'dva', 'tři', 'čtyři', 'pět', 'šest', 'sedm', 'osm', 'devět'].indexOf(j.toLowerCase()) + 1} krát `);
// Nejdřív přesně to, co bylo slyšet. Teprve když to nedává smysl, zkusí se opravit přeslechnutá slova.
function rozeber(text, rutiny = []) {
  const a = rozeberJednu(text, rutiny); if (a.length > 4 || String(text).length > 260 || /^(?:mail|sepis|pis|ulozRutinu|kresli|azPak|dokument|prezentace)$/.test(a[0]?.typ)) return a; return slozene.rozloz(text, x => rozeberJednu(x, rutiny), a) || a;
}
function rozeberJednu(text, rutiny = []) {
  text = jasne.krouzkem(spoj(text)).replace(/(?<!\p{L})v (pravo|levo)(?!\p{L})/giu, 'v$1').replace(/(vlevo|vpravo) dle(?= )/gi, '$1 dole').replace(/^(\s*(?:klikni|klepni|otevři)) (?:zase|znovu|ještě|teď) /i, '$1 '); if (jasne.HLEDA.test(bez(text))) text = jasne.barvou(text);
  { const m = /^(\s*(?:a |tak |prosím |teď )*)((?:mi )?(?:zakroužkuj|zakrouzkuj|označ|oznac|zvýrazni|zvyrazni|podtrhni)(?: mi| tam| tady| tu)*) (?:ještě|jeste|taky|také|i)(?: ještě| taky| i)* (.+)$/iu.exec(text) || /^(\s*(?:a |tak )?)()(?:ještě|taky) (zakroužkuj .+)$/iu.exec(text); if (m) { const b = rozeberPresne(m[2] ? `${m[2]} ${m[3]}` : m[3], rutiny); if (/^(?:zakrouzkuj|vText)$/.test(b[0]?.typ)) return b.map(x => ({ ...x, jeste: true, ...(x.jinak ? { jinak: { ...x.jinak, jeste: true } } : {}) })); } }
  const a = rozeberPresne(text, rutiny), nejasne = x => x.some(y => y.typ === 'ai'); let o = text.replace(/(?<!\p{L})n[áa][vl]{0,2}ze(?!\p{L})/giu, 'na Alze').replace(/(?<=\s)(na|v) (\p{L}{4,11})(?=$|[.,!?]|\s)/giu, (m, p, w) => { const n = bez(w); if (HLEDANI.some(x => plny(x[0]).test(n)) || /^(?:mape|mapach|strance|strankach|webu|internetu|obrazovce|plose)$/.test(n)) return m; const k = jmeno(w, OBCHODY); return k ? `${p} ${{ Alza: 'Alze', Heureka: 'Heurece', Datart: 'Datartu', Allegro: 'Allegru', 'Bazoš': 'Bazoši', YouTube: 'YouTube', Seznam: 'Seznamu', Wikipedie: 'Wikipedii', Google: 'Googlu' }[k] || k}` : m; });
  const hledani = a.length === 1 && a[0].typ === 'web' && /google\.com\/search/.test(a[0].url); if (o !== text && (nejasne(a) || hledani)) { const b = rozeberPresne(o, rutiny); if (!nejasne(b)) return b; }
  const uvnitr = !nejasne(a) && !/^(?:pis|poznamka|sepis|minutka|budik|ulozRutinu)$/.test(a[0]?.typ) && slovesa(ocisti(o)).split(/\s+/)[0] === ocisti(o).split(/\s+/)[0]; if (!nejasne(a) && !uvnitr) return a; o = slovesa(ocisti(o)); if (o === ocisti(text)) return a; const b = rozeberPresne(o, rutiny); return nejasne(b) ? a : b;
}
function rozeberPresne(text, rutiny = [], hl = 0) {
  { const b = navic.poznej(text) || udaje.poznej(text) || kontakt.poznej(text) || nahravka.poznej(text) || prezentace.poznej(text) || video.poznej(text) || seznamy.poznej(text) || azpak.poznej(text) || mysi.poznej(text) || rychlovky.poznej(text) || bezne.poznej(text) || stranka.poznej(text); if (b?.prepis && hl < 3 && b.prepis !== text) return rozeberPresne(b.prepis, rutiny, hl + 1); /* přepis se nesmí točit dokola */ if (b && !b.prepis) return Array.isArray(b) ? b : [b]; }
  { const d = dokumenty.poznej(text) || soubory.poznej(text) || navazani.poznej(text) || pruvodce.poznej(text) || nej.poznej(text) || prohlizec.poznej(text) || pocitac.poznej(text) || pomocnik.poznej(text) || drobnosti.poznej(text); if (d?.hledej) { const v = rozeberPresne('Najdi ' + d.hledej, rutiny); delete d.hledej; return [v.length === 1 && v[0].typ === 'web' ? { ...v[0], kam: d.kam } : d]; } if (d) return [d]; }
  // přepínač Windows: otevře správnou stránku nastavení a tam ho přepne
  { const n = bez(text).replace(/[.?!]+$/, '').trim(), m = n.match(/^(?:prosim )?(?:zapni|zapnout|vypni|vypnout|aktivuj|deaktivuj)(?: mi)? (.+)$/); if (m) for (const [k, v] of PREPINACE) if (plny(v).test(m[1])) return [{ typ: 'web', url: k, popis: text }, { typ: 'udelej', co: text + ' (správná stránka nastavení už je otevřená, stačí přepínač)' }]; }
  { const c = vyctem(text); if (c) { const v = c.map(x => rozeberPresne('Otevři ' + x, rutiny)); if (v.every(x => x.length === 1 && /^(?:web|apka)$/.test(x[0].typ))) return v.flat(); } }
  if (jenOsloveni(text)) return [E('osloveni')];
  // „YouTube“ přepis občas zadrhne: Y-O YouTube, Y-U-Tube, You Tube
  text = text.replace(/(?<![\p{L}])(?:Y-?[OU]?[\s-]+)?(?:You ?Tube|Y-?U-?Tube|Y-?Outube)/giu, 'YouTube').replace(/(?<!\p{L})Y{1,2}[,.]? (?=YouTube)/gu, '');
  let t = ocisti(text); if (!t) return []; let rici = false; { const m = /^(?:trochu|trosku|kousek|malinko|jeste) (?=(?:to )?(?:zesil|ztis|zvetsi|zmensi|pribliz|oddal|hlasiteji|tiseji))/.exec(bez(t)); if (m) t = t.slice(m[0].length).replace(/^to (\S+)$/i, '$1 to'); } { const j = jasne.jasny(t) || schopnosti.poznej(text.trim()) || schopnosti.poznej(t) || drobnosti.poznej(t); if (j) return [j]; } t = jasne.pres(t, x => najdiWeb(x) || HLEDANI.some(y => plny(y[0]).test(x)));
  t = t.replace(/(^|[,\s](?:a|i|potom|pak|aby|ať|že)\s+(?:(?:tam|mi|si|v něm|na něm|ať)\s+)*)(vyhledá|najde|otevře|otevřeš|zavře|spustí|pustí|přehraje|klikne|napíše|zapne|vypne)(?=\s)/giu, (m, a, v) => a + { vyhledá: 'vyhledej', najde: 'najdi', otevře: 'otevři', otevřeš: 'otevři', zavře: 'zavři', spustí: 'spusť', pustí: 'pusť', přehraje: 'přehraj', klikne: 'klikni', napíše: 'napiš', zapne: 'zapni', vypne: 'vypni' }[v.toLowerCase()]);
  { const v = povidani(bez(t).replace(/[?.!,]+/g, ' ').replace(/ +/g, ' ').trim()); if (v) return [E('povidani', { text: v })]; }
  // „v novém okně“, „v nové záložce“
  // „zavři to okno“ je okno vpředu
  if (/^(?:prosim )?(?:zavri|zavrit|ukonci)(?: mi)? (?:to|tohle|toto|tamto|tenhle|tuhle) okno$/.test(bez(t).replace(/[.?!]+$/, ''))) return [E('okno', { co: 'zavri' })];
  { const m = misto(t); if (m?.nove) return [E('noveOkno', { kam: m.nove })]; if (m) { let dano = false; const v = rozeberPresne(m.t, rutiny).map(x => { if (dano || !/^(?:web|apka|prozkoumej)$/.test(x.typ)) return x; dano = true; return { ...x, kam: m.kam }; }); if (v.length) return v; } }
  { const n = bez(t), a = RIKEJ.exec(n), b = REKNI.exec(n); if (a && a.index > 3) { t = t.slice(0, a.index).trim(); rici = true; } else if (b) t = t.slice(b[0].length).trim(); }
  { const n = bez(t).replace(/[?.!]+$/, ''), c = CENA.exec(n), co = c && (c[1] || c[2]); if (co && co.length > 2 && !/^(?:to|tohle|tamto|zivot|me|mi)\b/.test(co) && !/\b(?:a|nebo) (?:porovnej|vyber)/.test(co)) return [E('cena', { co: t.slice(n.length - co.length).replace(/[?.!]+$/, ''), otazka: t })]; }
  if (rici && /^(?:najdi|zjisti|vyhledej|hledej|podivej)/.test(bez(t))) return [E('zjisti', { co: t.replace(/^\S+(?: (?:mi|si|se|na internetu|na webu|na netu))*\s+/i, '') })];
  // „pusť mi ten web s filmama netflix“: popis je omáčka, jméno stojí na konci
  { const m = /^(?:pust|otevri|spust|zapni|najed na)(?: mi)? (?:ten |tu |to )?(?:web|stranku|stranky|aplikaci|appku|program) .*?(\S+)$/.exec(bez(t)); if (m) { const r = rozeberPresne('Otevři ' + t.slice(-m[1].length)); if (r.length === 1 && r[0].typ === 'web' && !/search|results|hledej|\?q=/.test(r[0].url)) return r; } }
  { const n = bez(t).replace(/[.!?]+$/, ''), v = veta(t.slice(0, n.length), n); if (v && (/^(?:kresli|oknaNova)$/.test(v.typ) || v.typ === 'mail' || (v.typ === 'oknoVyber' && !/ (?:a|potom|pak) /.test(n)))) return [v]; }
  { const k = kroky(t); if (k) return [E('ovladej', { co: t, ...k })]; }
  // větší zadání se nedělí, celé ho dostane mozek
  if (/^(?:(?:prosim|potrebuju|potrebuji|chci|muzes|zkus)(?: te)?(?: mi)? )*(?:naplanuj|naplanovat|zorganizuj|zorganizovat|vymysli (?:mi |nam )?(?:vylet|dovolen|program|plan|oslav|cestu)|(?:udelej|priprav|sestav) (?:mi |nam )?(?:plan|program|itinerar|rozpocet)|pomoz mi (?:naplanovat|zaridit|zorganizovat|vymyslet))/.test(bez(t))) return [E('ukol', { co: t })];
  // úkol na webu se pozná dřív, než se věta rozdělí na kousky
  const casti = rozdel(t), v = []; for (let i = 0; i < casti.length; i++) { const sam = naWebu(casti[i]), spolu = !sam && casti[i + 1] && naWebu(casti[i] + ' a ' + casti[i + 1]); if (spolu) { v.push(spolu); i++; } else v.push(sam || jeden(casti[i], rutiny)); }
  if (casti.length > 1 && v[0]?.typ === 'ai') return [E('ai', { text: t })]; // první kousek neznáme, takže spolu nejspíš souvisí
  // „otevři YouTube a pusť…“ otevře rovnou výsledky, ne dvě záložky
  return v.filter((x, i) => !(x.typ === 'web' && v[i + 1]?.typ === 'web' && v[i + 1].url !== x.url && v[i + 1].url.startsWith(x.url.replace(/\/$/, '') + '/')));
}

// na pozdrav a poděkování se nemusí přemýšlet, odpověď je hned
const jedno = (...x) => x[Math.floor(Math.random() * x.length)], POVIDANI = [
  [/^(?:(?:hej|no) )?(?:ahoj\w*|cau\w*|cus|nazdar|zdar|zdravim|cago|hi|hello|dobry den|dobre rano|dobre odpoledne|dobry vecer)(?: (?:kamarade|ty|enkauste?|asistente))?$/, () => { const h = new Date().getHours(); return jedno('Ahoj, co pro tebe můžu udělat?', 'Čau, s čím začneme?', h < 10 ? 'Dobré ráno, co potřebuješ?' : h > 18 ? 'Dobrý večer, co potřebuješ?' : 'Ahoj, jsem tu. Co potřebuješ?'); }],
  [/^(?:(?:ahoj|cau|nazdar|dobry den|tak|a) )?(?:jak se (?:mas|dari|vede|ti dari|citis)|jak (?:je|to jde)|co delas|jak zijes)(?: (?:dneska|dnes|ty|kamarade))?$/, () => jedno('Mám se dobře, díky. Co pro tebe můžu udělat?', 'Dobře, jsem připravený. S čím ti pomůžu?')],
  [/^(?:(?:jo|ok|super|tak|dobre) )?(?:diky\w*|dik|dekuju|dekuji|dekuju ti|moc diky|diky moc|dekuju moc|mockrat dekuju|diky kamarade|thanks?)(?: (?:moc|ti|za to|za pomoc|kamarade))*$/, () => jedno('Není zač.', 'Rádo se stalo.', 'Kdykoliv.')],
  [/^(?:super|parada|skvele|vyborne|skvela prace|dobra prace|dobry|hezky|pecka|bomba|perfektni|to je super|to je ono|jses dobrej|jsi dobry|jsi nejlepsi)$/, () => jedno('To mám radost.', 'Prima, jsem tu dál.')],
  [/^(?:jsi tam|jses tam|slysis me|slysis|posloucha[sj]|jsi tu|funguje[sj]|test|zkouska|haló|halo|raz dva(?: tri)?)$/, () => jedno('Slyším tě.', 'Jsem tady, poslouchám.')],
  [/^(?:promin\w*|pardon|omlouvam se|sorry)$/, () => 'V pohodě.'],
  [/^(?:kdo jsi|co jsi zac|jak se jmenujes|jak ti rikaji)$/, () => 'Jsem Enkaust, tvůj hlasový asistent. Řekni mi, co potřebuješ, a udělám to.']
], povidani = n => { const v = POVIDANI.find(([re]) => re.test(n)); return v ? v[1]() : ''; };

// výplně, které si rozpoznávání řeči vymýšlí z ticha
const VYPLN = /^(?:titulky vytvoril.*|titulky.*johnyx.*|dekuji(?: vam)? za (?:pozornost|sledovani).*|www\..*|preklad.*titulky.*|\[.*\]|\(.*\)|\*.*\*|hm+|m+h*m*|e+h*m*|a+h+|\W*|na shledanou v dalsim.*|konec|odebirejte.*)$/;
const jeVypln = t => VYPLN.test(bez(t.trim()).replace(/[.!?…]+$/, '')) && bez(t.trim()) !== 'konec';

// jestli věta vůbec říká, co se má udělat; zaslechnutý hovor, hra nebo video nesmí rozhýbat myš
const POKYN = /(?:^|[ ,])(?:klik|klepn|tukn|zmackn|stisk|otev[rir]|spust|zapn|pust|najd|najit|vyhled|hled|napis|napsat|zavr|zavir|minimaliz|maximaliz|zesil|ztis|ztlum|nastav|zapis|zapsat|udel|ukaz|prepn|prepin|zkopir|kopir|vloz|vlozit|oznac|uloz|prehr|preloz|oprav|shrn|zamkn|dej |dat |sjed|sjet|srol|scroll|posun|posouv|vypln|vyplnit|odskrt|zaskrt|prid|smaz|vymaz|odstra|prejmen|presun|serad|seradit|setrid|vyber|vybrat|zvol|odpov|odepis|odesl|posl|pis |stah|prihl|odhl|zmen|vypn|pokrac|vrat|jdi |jit |bez |prejd|prejit|precti|precist|spoc|nakresl|namaluj|zvets|zmens|rozbal|zkus|zarid|objedn|rezerv|kup |koup|vytvor|tiskn|vytisk|nahra|pripoj|odpoj|aktualiz|nainstal|restart|obnov|filtr|zobraz|skryj|schov|prehod|uprav|dopln|naplan|zastav|preskoc|odeber|odebir|vysyp|vyfiltr|porovn|odmitn|prijm|prijmi|povol|zavol|preved|spoj |sluc|zpomal|zrychl|podepis|zmer|vymysl|porad|hod |rozklikn|vycist|uklid|sdil|zapoj|vyplnit|zjist|podiv|koukn|mrkn|chci |chtel|potreb|muzes |mohl|nechci|zrus|storn|prohod|usporad|srovn|open|click|press|search|find |close|play|type |write|go to|turn |switch|delete|add |show |select|save|send|create)/;
// rozkaz se pozná i podle tvaru slova (zakroužkuj, podtrhni, ořízni) a prosba podle „dokážeš, umíš, můžeš“
const ROZKAZ = /^(?:(?:prosim|tak|hele|a|no|jo|ted|enkauste?)[ ,]+)*(?:(?:dokazes|dokazal bys|muzes|mohl bys|umis|zvladnes|zvladl bys)[ ,]+\S|[a-z]{3,}(?:uj|[hkpzrv]ni|cti|jed)(?=[ ,]))/;
const jePokyn = t => { const n = bez(t).replace(/[.!?]+/g, ' ') + ' '; return POKYN.test(n) || ROZKAZ.test(n) || !!jasne.jasny(ocisti(t)) || !!navic.poznej(t) || !!udaje.poznej(t) || !!schopnosti.poznej(ocisti(t)) || !!drobnosti.poznej(ocisti(t)) || !!pruvodce.poznej(t) || !!pomocnik.poznej(t) || !!nej.poznej(t) || !!prohlizec.poznej(t) || !!pocitac.poznej(t) || !!dokumenty.poznej(t) || !!navazani.poznej(t) || !!soubory.poznej(t) || !!!!azpak.poznej(t) || !!mysi.poznej(t) || !!rychlovky.poznej(t) || bezne.poznej(t) || !!stranka.poznej(t) || !!video.poznej(t) || !!seznamy.poznej(t) || !!prezentace.poznej(t) || !!nahravka.poznej(t) || !!kontakt.poznej(t); };
// Pravidlo smí jednat, jen když větě rozumí celé. Jakmile v tom, co má hledat nebo otevřít, zbyl další pokyn, vedlejší věta
// nebo odkaz na něco na obrazovce, nerozuměl jí a rozhodne mozek podle toho, co je vidět.
const ZBYLO = /(?:^|[ ,])(?:ze|at|aby|jen|jenom|ten|tu|ty|ta|tuhle|tenhle|tahle|tomhle|tyhle|tom|tech|mi|si|mu|jim|jinak|pak|potom|nejdriv|vsechny|kazdy|kazdou)(?= |,|$)/, POKYN_UVNITR = /(?:^|[ ,])(?:dej|pridej|pridat|posli|poslat|uloz|ulozit|napis|napsat|rekni|vyber|vybrat|zaskrtni|odskrtni|smaz|smazat|zmen|zmenit|nastav|nastavit|serad|seradit|klikni|prepni|prejmenuj|presun|vypln|odesli|odpovez|zavri|otevri|otevrit|spust|zapni|vypni|objednej|kup|ukaz|stahni|oznac|zkopiruj|vloz|otoc|zakrouzkuj)(?= |,|$)/;
function rozumi(text, akce) {
  if (!akce.length) return true; const n = bez(text).replace(/[.?!]+$/, ''), prvni = akce[0];
  if (prvni.typ === 'pis' && /^(?:napis|pis|napsat)(?: mi)? (?:do|na|k|ke) (?!toho |zitra|pondeli|utery|stredy|ctvrtka|patku|soboty|nedele|konce|rana|vecera|obeda)[a-z]/.test(n)) return false; // „napiš do vyhledávání hotel Brno“ říká i kam
  if (prvni.typ === 'pis') return !/^(?:napis|pis|napsat)(?: \S+){0,3},? (?:ze|at|aby|jestli|zda) /.test(n);
  // „najdi nejlevnější sluchátka a dej mi je do košíku“: druhá půlka patří k tomu, co je na obrazovce
  if (akce.length > 1 && /^(?:porovnej|prozkoumej)$/.test(prvni.typ)) return false; if (prvni.typ === 'prozkoumej') { const po = / a (.+)$/.exec(bez(prvni.co || '')); return !(po && POKYN_UVNITR.test(' ' + po[1])); } if (prvni.typ === 'apka' && /^(?:ukaz|zobraz)/.test(n) && !najdiWeb(bez(prvni.co))) return false;
  if (prvni.typ === 'zavriApku' && /(?:^| )(?:vsechn\w*|vse|vsecko|krome|mimo|ostatni|zbytek)(?: |$)/.test(bez(prvni.co || ''))) return false;
  if (akce.some(a => a.typ === 'apka' && /^(?:dalsi|predchozi|nasledujici|posledni|nejnovejsi|prvni|druh|treti|vsechn|ostatni)/.test(bez(a.co || '')))) return false;
  return akce.every(a => { const hled = a.typ === 'web' && /[?=]|search|hled/.test(a.url || ''), co = hled ? String(a.popis || '').replace(/^[^:]{2,14}: /, '') : /^(?:apka|hledejTam|slozka|soubor)$/.test(a.typ) ? String(a.co || '') : ''; if (!co) return true; const c = bez(co).trim(); if (hled && /^(?:ukaz|dej|jen|jenom|a |at |chci|vyber|serad|nech)/.test(n) && / na seznam$/.test(n)) return false; return !(POKYN_UVNITR.test(c) || ZBYLO.test(c)) && !(a.typ === 'apka' && c.split(/\s+/).length > 4); });
}
const jePrikaz = t => new RegExp('^(?:' + SLOVESA + ')').test(bez(ocisti(t)));
// adresa hledání v obchodě, který uživatel jmenoval
const vObchodu = (kde, co) => { const w = kde && HLEDANI.find(x => plny(x[0]).test(bez(kde))); return w ? hledejWeb(w, co) : null; };
module.exports = { vObchodu, rozumi, jePokyn, misto, chceSlyset, kroky, jePrikaz, hledaniNa, rozeber, ocisti, bez, cislo, doba, pocitej, jeVypln };
