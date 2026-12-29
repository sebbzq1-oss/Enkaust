// Hledání na webu, který má člověk otevřený, a poctivá kontrola, co se opravdu našlo.
const { bez } = require('./prikazy');
const slovaN = t => bez(t).replace(/[®™©]/g, ' ').split(/[^a-z0-9]+/).filter(x => x.length > 1 || /\d/.test(x));
// příslušenství česky i anglicky, protože stejný obchod může mít člověk v jiném jazyce
const DOPL = /\b(?:obal\w*|kryt\w*|cases?\b|covers?\b|bumper|ochrann\w*|pouzdr\w*|foli\w*|skl[oaeu]\b|skel\b|tvrzen\w*|\w*glass\w*|\w*guard\w*|tempered|protectors?|protection|hydrogel\w*|screen film|aplikator\w*|instalacni\w*|nabijec\w*|chargers?|charging|kabel\w*|cables?|adapter\w*|remin\w*|straps?|drzak\w*|holders?|mounts?|stojan\w*|stands?|dock\w*|samolep\w*|stickers?|skins?|lens|power ?bank\w*|popsocket\w*|magsafe (?:wallet|card)|penezenk\w*|nahradni|spare|replacement)\b/;
const BARVY = { bil: 'white|bil|silver|stribr|starlight', cern: 'black|cern|midnight|graphite', modr: 'blue|modr|ultramarin', cerven: 'red|cerven|burgundy|vinov|wine', zelen: 'green|zelen|teal', ruzov: 'pink|ruzov', zlat: 'gold|zlat', fialov: 'purple|fialov|violet|lavender|levandul|burgundy|vinov|plum|mauve|lila|orchid', stribrn: 'silver|stribr', sed: 'gray|grey|sed[aeiy]|graphite|space', zlut: 'yellow|zlut', oranzov: 'orange|oranz', hned: 'brown|hned', bezov: 'beige|bezov', tyrkys: 'turquoise|tyrkys|teal' };
const ANGL = { bil: 'white', cern: 'black', modr: 'blue', cerven: 'red', zelen: 'green', ruzov: 'pink', zlat: 'gold', fialov: 'purple', stribrn: 'silver', sed: 'gray', zlut: 'yellow', oranzov: 'orange', hned: 'brown', bezov: 'beige', tyrkys: 'turquoise' };
const barvaZ = x => /^(?:(?:bil|cern|modr|cerven|zelen|ruzov|zlat|fialov|stribrn|sed|zlut|oranzov|hned|bezov|tyrkysov)(?:y|a|e|ej|ou|eho|emu|em|ych|ym|ymi|o|u|i)|bile|white|black|blue|red|green|pink|gold|purple|silver|gray|grey|yellow|orange|brown|beige)$/.test(x) ? Object.keys(ANGL).filter(k => x.startsWith(k) || ANGL[k] === x || (k === 'sed' && x === 'grey')).sort((a, b) => b.length - a.length)[0] : null;
const maSlovo = (n, x) => { const b = barvaZ(x); if (b) return new RegExp('\\b(?:' + BARVY[b] + ')').test(n); const w = slovaN(n), k = x.length > 4 && !/\d/.test(x) ? x.slice(0, -1) : x; return w.some(y => y === x || (k !== x && y.startsWith(k)) || (x.length > 3 && !/\d/.test(x) && y.startsWith(x)) || (/^\d+$/.test(x) && new RegExp('^[a-z]+' + x + '$').test(y))) || (/\d/.test(x) && w.join('').includes(x) && x.length > 2); };
// „iPhone 16 Pro“ není „iPhone 16 Pro Max“ ani „iPhone 16“
const JINY = new Set('pro max plus ultra slim mini lite fe ti super air se neo edge fold flip duo xl'.split(' '));
const model = (nazev, co) => { const n = bez(nazev).replace(/(\d)\s*(gb|tb)\b/g, '$1$2').match(/[a-z]+(?=\d)|\d+[a-z]+|[a-z]+|\d+/g) || [], K = slovaN(co).filter(x => !barvaZ(x) && !/^\d+(?:gb|tb)$/.test(x) && !DOPL.test(x)); if (!K.some(x => /\d/.test(x))) return true; const kon = K.at(-1); for (let i = 0; i < n.length; i++) if (n[i] === kon || (kon.length > 4 && n[i].startsWith(kon.slice(0, -1)))) { const p = n.slice(Math.max(0, i - K.length - 2), i + 1).join(' '); if (K.every(k => p.includes(k)) && !(JINY.has(n[i + 1]) && !K.includes(n[i + 1]))) return true; } return false; };
const CLANEK = /\((?:recenze|test|srovnani|video)\)|^(?:recenze|test|srovnani|porovnani|navod|clanek|video|jak (?:vybrat|na)|review|unboxing)\b|\b(?:recenze|review)\b ?[:|]|\b(?:jak vybrat|vse, co vime)\b/;
const sedi = (nazev, co) => { const n = bez(nazev); if (CLANEK.test(n) && !/\b(?:recenz|test|srovnan|porovnan|navod|clanek|video|review)/.test(bez(co))) return false; return slovaN(co).every(x => maSlovo(n, x)) && (DOPL.test(bez(co)) || !DOPL.test(n)) && (!/\d/.test(co) || model(nazev, co)); }; // u jména bez čísla je Mini nebo Pro jen součást názvu

// ---------- „ale bílý“, „radši 256 giga“, „najdi ho v černé“: jen upřesnění toho, co se hledalo naposledy ----------
const OMACKA = /^(?:ne|no|hele|prosim|te|ale|a|i|tak|teda|tedy|radsi|radeji|spis|spise|jen|jenom|jeste|najdi|najit|najde|vyhledej|vyhledat|hledej|ukaz|chci|chtel|chtela|chtelo|potrebuju|dej|vyber|zkus|otevri|otevrit|mi|si|ho|ji|je|to|ten|tu|ta|toho|tam|tady|v|ve|s|se|za|do|na|o|barve|barvu|barvy|verzi|verze|variante|variantu|provedeni|velikosti|velikost|pameti|pamet|uloziste|ulozistem|by|bych|byl|byla|bylo|byt|mel|mela|musi|model|modelu|misto|toho|jako|trochu|neco|nejaky|nejakou)$/;
const VLASTNOST = [['barva', x => !!barvaZ(x) || /^(?:barevn|pruhledn|svetl|tmav)\w+$/.test(x)], ['kapacita', x => /^\d+(?:gb|tb|giga|tera|g|gigu)$/.test(x)], ['model', x => /^(?:pro|max|plus|mini|ultra|air|lite|slim)$/.test(x)], ['jine', x => /^(?:vets|mens|velk|mal[yaeo]|dams|pans|dets|levnejs|drazs|novejs|star[sy]|bezdrat|kabelov|kozen|drevn|kovov|plastov|sklenen|dlouh|kratk|sirok|uzk|nov[yaeou]\b|pouzit|repasovan)\w*$/.test(x) || /^\d+(?:cm|mm|w|kg|l|hz|palcu|palcovy|palcova)$/.test(x)]];
function upresni(text, minule) {
  if (!minule) return null; const cista = text.replace(/[.,!?;„“"]+/g, ' ').replace(/(\d+)\s*(gb|tb|giga|gigu|tera|cm|mm|kg|w|l|hz|palc\S*)(?=\s|$)/gi, '$1$2').trim(), w = cista.split(/\s+/); if (w.length > 11) return null;
  const v = w.filter(x => !OMACKA.test(bez(x))); if (!v.length || v.length > 3 || /^(?:otevri|spust|zapni)$/.test(bez(w[0])) && w.length === 2 && v.every(x => /^(?:pro|max|air|edge)$/i.test(x))) return null; const druhy = v.map(x => VLASTNOST.find(([, f]) => f(bez(x)))?.[0]); if (druhy.some(x => !x)) return null;
  const nech = minule.split(/\s+/).filter(x => { const d = VLASTNOST.find(([, f]) => f(bez(x)))?.[0]; return !(d && d !== 'jine' && druhy.includes(d)); }); return { co: [...nech, ...v.map(x => x.replace(/^(\d+)(?:giga|gigu|g)$/i, '$1GB').replace(/^(\d+)tera$/i, '$1TB'))].join(' '), otevri: /^(?:otevri|otevrit|rozklikni)/.test(bez(cista)), co2: v.join(' ') };
}

class Hledani {
  model(nazev, co) { return model(nazev, co); }
  constructor(d) { Object.assign(this, d); }
  async dokument(h) { const v = await this.kurzor.posli('seznam', { h: Number(h), typy: ['Document'], stav: 1, probud: 1 }, 3000).catch(() => []), d = v.filter(e => /^(?:https?|file):/.test(e.st)).sort((a, b) => b.w * b.h - a.w * a.h)[0]; return d ? d.st : ''; }
  // pole pro hledání na stránce; pole v adresním řádku se nepočítá
  async pole(h) {
    const v = (await this.kurzor.posli('seznam', { h: Number(h), typy: ['Edit'], stav: 1, probud: 1 }, 4000).catch(() => [])).filter(e => e.c !== 'OmniboxViewViews' && !e.heslo && e.akt !== false && e.w > 40), S = /hled|vyhled|search|such|buscar|recherche|szukaj|zoek|cerca/;
    return v.map(e => ({ e, b: (S.test(bez(e.n)) ? 4 : 0) + (S.test(bez(e.a + ' ' + e.c)) ? 3 : 0) - e.y / 3000 })).filter(x => x.b > 1).sort((a, b) => b.b - a.b)[0]?.e || null;
  }
  // napíše text a přesvědčí se, že v poli opravdu je; prohlížeč ho někdy převezme až za chvilku
  async zapis(e, text, h, k) {
    const cel = x => String(x || '').replace(/\s+/g, ' ').trim(), hot = async ms => { for (const t0 = Date.now(); ;) { const v = await this.kurzor.posli('hodnota', { id: e.id }).catch(() => null); if (cel(v).includes(cel(text).slice(0, 60))) return true; if (Date.now() - t0 > ms) return false; await this.spi(60); } };
    await this.kurzor.posli('fokus', { id: e.id }).catch(() => { }); await this.kurzor.posli('napis', { id: e.id, text }).catch(() => { }); if (await hot(process.env.ENKAUST_PLOCHA ? 4000 : 900)) return true;
    await this.kurzor.posli('fokus', { id: e.id }).catch(() => { }); await this.spi(60); await this.napisRukou(h, text, k); return hot(process.env.ENKAUST_PLOCHA ? 4000 : 1200);
  }
  // po Enteru se musí změnit stránka; když ne, zmáčkne lupu vedle pole
  async potvrd(h, e, co) {
    const pred = await this.dokument(h), tit = () => this.win.okna().find(o => String(o.h) === String(h))?.titulek || '', t1 = tit(), zmena = async ms => { for (const t0 = Date.now(); Date.now() - t0 < ms;) { await this.spi(140); const d = await this.dokument(h); if ((d && d !== pred) || tit() !== t1) return true; } return false; }, m = process.env.ENKAUST_PLOCHA ? 5000 : 0;
    await this.kurzor.posli('fokus', { id: e.id }).catch(() => { }); await this.spi(50); await this.klavesa(h, 'enter'); if (await zmena(2600 + m)) return true;
    const b = (await this.kurzor.posli('seznam', { h: Number(h), typy: ['Button', 'Hyperlink'] }, 3000).catch(() => [])).filter(x => /^(?:hledat|vyhledat|hledej|search|najit)\b/.test(bez(x.n).trim()) && Math.abs(x.y + x.h / 2 - e.y - e.h / 2) < 60).sort((x, y) => Math.abs(x.x - e.x - e.w) - Math.abs(y.x - e.x - e.w))[0]; if (!b) return false; await this.kurzor.jed(b); await this.kurzor.klik(); await this.kurzor.posli('klik', { id: b.id }).catch(() => { }); return zmena(3000 + m);
  }
  // vyplní hledání na jakémkoliv webu; vrací false, když tam žádné hledání není nebo nezabralo
  async vPoli(w, co, k) {
    let e = await this.pole(w.h); if (!e) { const b = (await this.kurzor.posli('seznam', { h: Number(w.h), typy: ['Button', 'Hyperlink'] }, 3000).catch(() => [])).find(x => /^(?:hledat|vyhledat|vyhledavani|hledani|search|otevrit vyhledavani|open search)\b/.test(bez(x.n).trim())); if (!b) return false; await this.kurzor.jed(b); this.hlidej(k); await this.kurzor.klik(); await this.kurzor.posli('klik', { id: b.id }).catch(() => { }); for (let i = 0; i < 10 && !e; i++) { await this.spi(150); e = await this.pole(w.h); } if (!e) return false; }
    await this.kurzor.jed(e); this.hlidej(k); await this.kurzor.klik(); if (!await this.zapis(e, co, w.h, k)) { this.log('do hledání se nepodařilo napsat'); return false; } this.hlidej(k); const ok = await this.potvrd(w.h, e, co); this.log('hledání v poli', co, ok ? 'proběhlo' : 'nic nezměnilo'); return ok;
  }
  // při prvním pohledu na stránku Chrome teprve zapíná čtení a vrátí prázdno, proto se zkusí znovu
  async odkazy(w) { let v = []; for (let i = 0; i < 5; i++) { v = await this.kurzor.posli('seznam', { h: Number(w.h), typy: ['Hyperlink'], web: 1, probud: 1, stav: 1 }, 6000).catch(() => []); if (v.length) break; await this.spi(200); } const byl = new Set(); return v.filter(e => /^https?:/.test(e.st) && String(e.n).trim().length > 3).map(e => ({ ...e, dal: 1, n: e.n.replace(/\s+/g, ' ').trim(), url: e.st })).filter(e => { const k = e.url.split(/[?#]/)[0] + '|' + e.n; if (byl.has(k)) return false; byl.add(k); return true; }); }
  // co z hledané věci na stránce opravdu je: samotná věc, její kategorie, jiné barvy, nebo jen příslušenství
  rozbor(v, co) {
    // placenou reklamu nabídne, jen když tam nic jiného není
    { const bezR = v.filter(e => !/^(?:reklama|sponzorovan\w*|sponsored|ad|advertisement|anzeige)\b/.test(bez(e.n).trim())); if (bezR.length) v = bezR; }
    // tentýž výrobek má na stránce víc odkazů; když je u jednoho napsáno „ochranné sklo“, platí to pro všechny
    const klic = e => e.url.split(/[?#]/)[0]; if (!DOPL.test(bez(co))) { const d = new Set(v.filter(e => DOPL.test(bez(e.n)) || this.daleko(e.n, co)).map(klic)), poc = {}; for (const e of v) poc[klic(e)] = (poc[klic(e)] || 0) + 1; for (const x of [...d]) if (poc[x] > 6 || v.some(e => klic(e) === x && e.url.endsWith('#'))) d.delete(x); /* odkazy na „#“ nebo stejnou stránku nic neříkají */ v = v.map(e => d.has(klic(e)) ? { ...e, prisl: 1 } : e); }
    const W = slovaN(co), bezB = W.filter(x => !barvaZ(x)).join(' '), kat = e => /[?&]ste=cat\b|\/(?:kategorie|category|c)\//.test(e.url) || slovaN(e.n).length <= W.length, zb = v.filter(e => !e.prisl && sedi(e.n, co)), vec = zb.filter(e => !kat(e)), presna = zb.filter(kat), jine = bezB && bezB !== W.join(' ') ? v.filter(e => !e.prisl && sedi(e.n, bezB) && !kat(e)) : [];
    const K = slovaN(co).filter(x => !barvaZ(x)), dopl = v.filter(e => (e.prisl || DOPL.test(bez(e.n))) && K.every(x => maSlovo(bez(e.n), x))).length; return { vec, kat: presna, jine, dopl };
  }
  // „Mobile Origin … pro iPhone 16“: hledaná věc je až na konci dlouhého názvu, takže jde o něco k ní
  daleko(n, co) { const K = slovaN(co).filter(x => !barvaZ(x)); if (!K.some(x => /\d/.test(x))) return false; const w = slovaN(n), i = w.findIndex(x => maSlovo(x, K[0])); return i > 4 || (i > 0 && /^(?:pro|for|na|k)$/.test(w[i - 1])) || (i > 1 && /^(?:pro|for|na)$/.test(w[i - 2])); }
  anglicky(v) { const t = v.map(e => e.n).join(' '), h = (t.match(/[ěščřžůťďňĚŠČŘŽ]/g) || []).length; return t.length > 400 && h / t.length < .004; }
  // „bílý“ na anglické stránce nic nenajde, „white“ ano
  jazykem(co, angl) { return angl ? co.split(/\s+/).map(x => { const b = barvaZ(bez(x)); return b ? ANGL[b] : x; }).join(' ') : co; }
}
module.exports = { Hledani, upresni, DOPL, maSlovo, slovaN, sedi, model, barvaZ };
