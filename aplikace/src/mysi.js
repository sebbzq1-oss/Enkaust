'use strict';
// Ukaž a řekni: „přelož tenhle odstavec“, „co znamená tohle slovo“, „co je to pod myší“. Bere to, na čem stojí myš, nic se nemusí označovat.
const { bez } = require('./jasne-slova');
const U = '(?:(?:prosim|prosim te|hele|enkauste|enkaust|a|tak|muzes|potrebuju|chci|ted|jo|jeste)(?: mi)? )*', R = s => new RegExp(`^${U}(?:${s})$`), MI = '(?: (?:mi|me|mne|to|prosim|nahlas))*';
const TEN = '(?:tenhle|tenhleten|tento|tuhle|tuhletu|tuto|tohle|tohleto|toto|tahle|ten|tu|to|tohohle|tehle)', PODM = '(?:pod (?:mysi|mysitkem|kurzorem|sipkou)|(?:u|kolem) (?:mysi|kurzoru)|(?:na |kam |tam kde )?(?:co |kam |kde )?(?:ted )?ukazuju(?: mysi)?|kde (?:mam|je) (?:mys|kurzor))', CO = '(odstav\\w+|vet[aue]|slov\\w+|vyraz|radek|text|obrazek|vec|ikon\\w+|tlacitko|cislo)';
const JAZ = { anglictin: 'angličtiny', nemcin: 'němčiny', slovenstin: 'slovenštiny', cestin: 'češtiny', polstin: 'polštiny', ukrajinstin: 'ukrajinštiny', spanelstin: 'španělštiny', francouzstin: 'francouzštiny', italstin: 'italštiny', rustin: 'ruštiny' };
const jednotka = s => /^slov|^vyraz|^cislo/.test(s || '') ? 'slovo' : /^vet|^radek/.test(s || '') ? 'veta' : /^odstav|^text/.test(s || '') ? 'odstavec' : '';
function poznej(veta) {
  const n = bez(String(veta || '').trim().replace(/[.!?…]+$/, '').replace(/,/g, ' ').replace(/ +/g, ' ')); let m; if (n.length > 90) return null; const E = (co, j, x = {}) => ({ typ: 'podMysi', co, jednotka: j, ukazuje: false, ...x });
  if (m = R(`(preloz|vysvetli|precti|zkopiruj|shrn|zvyrazni|podtrhni|zakrouzkuj)${MI} (?:${TEN} )?(?:${CO} )?${PODM}(?: do (\\w+))?`).exec(n)) return E(m[1], jednotka(m[2]) || (m[1] === 'zkopiruj' || m[1] === 'zakrouzkuj' ? 'veta' : 'odstavec'), { ukazuje: true, jazyk: jaz(m[3]) });
  if (m = R(`(preloz|vysvetli|precti|zkopiruj|shrn|zvyrazni|podtrhni|zakrouzkuj)${MI} ${TEN} (odstavec|vet[ua]|slovo|vyraz|radek)(?: do (\\w+))?`).exec(n)) return E(m[1], jednotka(m[2]), { jazyk: jaz(m[3]) });
  if (m = R(`(?:co (?:to )?(?:znamena|je)|jak se (?:prekl\\w+|rekne cesky)|rekni mi co (?:znamena|je)) ${TEN} (slovo|vyraz|slovicko)(?: ${PODM})?`).exec(n)) return E('slovo', 'slovo', { ukazuje: / (?:mysi|kurzor|ukazuj)/.test(n) });
  if (R(`(?:co|kdo) (?:to )?(?:je|znamena|dela)(?: (?:to|tohle|toto))?(?: (?:${CO}|za \\w+))? ?(?:to )?${PODM}|(?:co|kdo) (?:je )?(?:to )?(?:to )?(?:mam|je) pod (?:mysi|kurzorem)|(?:na co|co) (?:to )?(?:ted )?ukazuju|k cemu (?:je|slouzi) ${TEN}(?: \\w+)? ${PODM}`).test(n)) return E('coje', '', { ukazuje: true });
  return null;
}
const jaz = s => s ? Object.entries(JAZ).find(([k]) => s.startsWith(k))?.[1] || '' : '';
// z odstavce a místa v něm vybere větu nebo slovo
function vyber(text, off, j) {
  const o = Math.max(0, Math.min(text.length - 1, off)); if (j === 'odstavec' || !j) { const a = text.length - text.trimStart().length; return { i: a, d: text.trim().length }; }
  if (j === 'slovo') { const P = /[\p{L}\p{N}’'-]/u; let a = o; if (!P.test(text[a] || '')) { if (P.test(text[a - 1] || '')) a--; else { const r = text.slice(a).search(P); if (r < 0) return null; a += r; } } let b = a; while (a > 0 && P.test(text[a - 1])) a--; while (b < text.length && P.test(text[b])) b++; return { i: a, d: b - a }; }
  const K = [0]; const re = /[.!?…]["“”)\]]*(?:\[\d+\])*\s+(?=["„“(\[]?[\p{Lu}\d])|\n+/gu; let m; while (m = re.exec(text)) { if (/(?:^|[\s(])(?:\p{L}|\d{1,2}|např|tzv|atd|apod|cca|mj|tj|resp|sv|dr|mr|mrs|st|č|ing|mgr|str|obr|ul|nám)\.\s*$/iu.test(text.slice(0, m.index + 1)) && m[0][0] === '.') continue; K.push(m.index + m[0].length); } K.push(text.length); let i = 0; while (i < K.length - 2 && K[i + 1] <= o) i++; const s = text.slice(K[i], K[i + 1]), a = s.length - s.trimStart().length; return { i: K[i] + a, d: s.trim().length };
}
const HLAS = { preloz: 'Překládám', vysvetli: 'Čtu to', shrn: 'Čtu to', slovo: 'Čtu to', coje: 'Dívám se' };
function tovarna(d) {
  const okno = (x, y) => d.win.okna().find(o => { if (o.nase || o.min) return false; const r = d.win.ramec(o.h); return r && x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h; });
  return { AKCE: { podMysi: async a => {
    if (d.NASUCHO) return HLAS[a.co] || 'Hotovo'; let t = '', veta = '', w = null, kde = null, celek = null; const m = d.mys();
    // označený text má přednost, pokud člověk výslovně neřekl, že ukazuje myší
    w = okno(m.x, m.y); const p = w && await d.kurzor().posli('podMysi', { h: Number(w.h), x: m.x, y: m.y }, 4000).catch(() => null), pred = d.win.aktivni();
    if (!a.ukazuje && p && (pred?.nase || String(pred?.h) === String(w.h))) t = veta = String(p.vyber || '').replace(/\ufffc/g, '').trim(); else if (!a.ukazuje) { t = String((await d.oznaceny().catch(() => '')) || '').trim(); if (t) veta = t; }
    if (!t) { if (!w) return 'Pod myší nic nevidím'; if (p?.text?.trim() && p.blizko) { const v = vyber(p.text, p.off, a.jednotka || 'veta'); if (v?.d) { t = p.text.slice(v.i, v.i + v.d); veta = p.text.trim(); kde = v; celek = p; } } d.log('pod myší', w.exe, p ? `${p.off}/${p.text?.length} blízko ${p.blizko}` : 'bez textu', t.slice(0, 60)); }
    const ukaz = async styl => { if (!w || !celek) return; const T = await d.textOkna(w.h); if (!T) return; const i = T.text.indexOf(celek.text.trim()); if (i < 0) return; const z = celek.text.length - celek.text.trimStart().length; await d.oznacText(w, T.text, [{ i: i + kde.i - z, d: kde.d }], 0, styl, { nehybej: true }); };
    if (a.co === 'coje' || !t) {
      if (a.co !== 'coje' && a.co !== 'vysvetli') return 'Pod myší žádný text nevidím. Najeď na něj a řekni mi to znovu'; if (!d.umiMyslet()) return t ? { dlouhe: t } : d.BEZ_MOZKU(); w ||= okno(m.x, m.y); const f = w && await d.kurzor().posli('foto', { h: Number(w.h), max: 9000 }, 5000).catch(() => null); if (!f?.data) return 'Tohle okno se vyfotit nedá';
      const k = f.bw / f.w, W = Math.min(f.bw, Math.round(620 * k)), H = Math.min(f.bh, Math.round(460 * k)), x = Math.max(0, Math.min(f.bw - W, Math.round((m.x - f.x) * k - W / 2))), y = Math.max(0, Math.min(f.bh - H, Math.round((m.y - f.y) * k - H / 2))), im = d.nativeImage.createFromBuffer(Buffer.from(f.data, 'base64')).crop({ x, y, width: W, height: H }), px = (m.x - f.x) * k - x, py = (m.y - f.y) * k - y, svisle = py < H * .34 ? 'nahoře' : py > H * .66 ? 'dole' : 'uprostřed', vodor = px < W * .34 ? 'vlevo' : px > W * .66 ? 'vpravo' : '';
      return d.ai(async s => ({ dlouhe: await d.mozek().obraz(`Je to výřez obrazovky z okna „${w.titulek.slice(0, 80)}“. Člověk ukazuje myší na místo ${[svisle, vodor].filter(Boolean).join(' ')} ve výřezu${t ? `, kde je text „${t.slice(0, 160)}“` : ''}. Řekni česky jednou nebo dvěma krátkými větami, co přesně to je a k čemu to slouží. Nepopisuj zbytek obrazovky a nezmiňuj výřez.`, im.toJPEG(85), s) }), HLAS.coje);
    }
    if (a.co === 'zkopiruj') { await d.clipboard.writeText(t); ukaz('zvyraz').catch(() => { }); return `Zkopírováno: ${t.length > 70 ? t.slice(0, 68).trim() + '…' : t}`; } if (a.co === 'precti') { ukaz('zvyraz').catch(() => { }); return { dlouhe: t, precti: true }; }
    if (/^(?:zvyrazni|podtrhni|zakrouzkuj)$/.test(a.co)) { if (!celek) return 'Najeď na to myší a řekni mi to znovu'; await ukaz({ zvyrazni: 'zvyraz', podtrhni: 'podtrh', zakrouzkuj: 'kruh' }[a.co]); return 'Tady'; }
    if (!d.umiMyslet()) return d.BEZ_MOZKU(); if (celek) ukaz('zvyraz').catch(() => { }); const cesky = /[ěřůščžý]/i.test(veta), kam = a.jazyk || (cesky ? 'angličtiny' : 'češtiny');
    return d.ai(async s => { if (a.co === 'preloz' && t.length > 60) await d.velky?.(s); const M = d.mozek(), jedno = a.jednotka === 'slovo' || !/\s/.test(t);
      if (a.co === 'slovo' || (jedno && a.co === 'vysvetli')) return { dlouhe: (await M.text(`Vysvětli česky jednou nebo dvěma krátkými větami, co znamená slovo „${t}“ v téhle větě.${cesky ? '' : ' Začni českým překladem toho slova.'} Neurčuj slovní druh, pád ani tvar. Nic dalšího nepiš.`, veta.slice(0, 900), s)).trim() };
      if (a.co === 'preloz') return { dlouhe: (await M.text(jedno ? `Přelož do ${kam} slovo „${t}“ tak, jak je myšlené v téhle větě. Napiš jen překlad toho slova, případně druhý význam za čárku.` : `Přelož do ${kam}. Přelož všechno, nic nevynech ani nepřidej. Napiš jen překlad.`, jedno ? veta.slice(0, 900) : t, s)).trim() };
      return { dlouhe: (await M.text(a.co === 'shrn' ? 'Shrň to česky jednou větou.' : 'Vysvětli česky a jednoduše, co se tu píše, dvěma nebo třemi krátkými větami, jako kamarádovi, který oboru nerozumí. Čísla a letopočty opiš přesně. Nic si nepřidávej.', t, s)).trim() };
    }, HLAS[a.co]);
  } } };
}
module.exports = { poznej, vyber, tovarna };
