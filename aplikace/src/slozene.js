'use strict';
// Víc povelů v jedné větě: „zesil a pusť další písničku“, „udělej screenshot a otevři ho v malování“, „zkopíruj tenhle odstavec a vlož ho do Wordu“.
// Rozdělí se jen tehdy, když program jistě zná KAŽDOU část; jinak zůstane věta vcelku a rozhodne o ní mozek.
const { bez } = require('./jasne-slova');
const SL = 'otevri|zavri|spust|zapni|vypni|pust|prehraj|zastav|stopni|zesil|ztis|ztlum|najdi|vyhledej|ukaz|precti|preloz|shrn|vysvetli|zkopiruj|vloz|oznac|vyber|smaz|uloz|stahni|klikni|zakrouzkuj|podtrhni|zvyrazni|sjed|vrat|jdi|bez|prejdi|prepni|obnov|minimalizuj|maximalizuj|schovej|zvetsi|zmensi|nastav|pripomen|upozorni|vzbud|pridej|zapis|napis|udelej|vyfot|posli|odesli|vytiskni|zamkni|uspi|restartuj|serad|seradi|hod|dej|presun|zapamatuj|rekni|nahraj|namaluj|nakresli|zhasni|zrus|preskoc|zrychli|zpomal|skoc|hlidej|spocitej|vypln|uklid|prejmenuj|nech';
const DELI = new RegExp(`(?:\\s*,\\s*(?:a )?(?:(?:pak|potom|hned|nakonec|zaroven|rovnou) )*|\\s+(?:a|pak|potom)\\s+(?:(?:pak|potom|hned|nakonec|zaroven|rovnou|mi) )*)(?=(?:(?:to|ho|ji|je|mi|mi to) )?(?:${SL})\\b)`, 'g');
const TEXT = /^(?:pis|mail|sepis|poznamka|dokument|prezentace|seznam|zapamatuj|ulozRutinu|kresli|pripominka|minutka|qr|udaj)$/, NEJISTE = /^(?:osloveni|ai|udelej|ovladej|ukol|porovnej|prozkoumej|zjisti|nahoda|povidani|vypocet)$/, ZAJMENO = /(?:^|\s)(?:ho|ji|je|to|tam|nej|neho|toho|tim)(?=\s|$)/;
// „ho přelož“ → „přelož ho“
const srovnej = s => { const m = /^(mi to|to|ho|ji|je|mi) (\S+)(.*)$/i.exec(bez(s)); if (!m) return s; const z = s.slice(0, m[1].length), r = s.slice(m[1].length + 1), i = r.search(/\s|$/); return `${r.slice(0, i)} ${z}${r.slice(i)}`; };
function casti(t) { const n = bez(t); if (n.length !== t.length) return [t]; const v = []; let od = 0, m; DELI.lastIndex = 0; while (m = DELI.exec(n)) { if (m.index <= od) continue; v.push(t.slice(od, m.index)); od = m.index + m[0].length; } v.push(t.slice(od)); return v.map(x => x.trim()).filter(Boolean).map((x, i) => i ? srovnej(x) : x); }
// část, která mluví o výsledku té předchozí
function navaz(pred, text) {
  const n = bez(text).replace(/[.!?]+$/, ''); let m; if (!pred) return null;
  if (pred.typ === 'snimek') { if (m = /^otevri (?:ho|to|ji|ten snimek|ten obrazek) (?:v|ve) (.+)$/.exec(n)) return [{ typ: 'otevriSnimek', v: text.slice(text.length - m[1].length) }]; if (/^(?:otevri|ukaz)(?: mi)? (?:ho|to|ji|ten snimek)$/.test(n)) return [{ typ: 'otevriSnimek', v: '' }]; }
  if (/^(?:podMysi|klavesa|zeStranky)$/.test(pred.typ) && (pred.typ !== 'klavesa' || /ctrl\+[cx]/.test(pred.k)) && (pred.typ !== 'zeStranky' || pred.co === 'zkopiruj') && (m = /^(?:vloz|hod|dej|uloz)(?: (?:ho|to|ji|je))? (?:do|na) (?!plochu|kosiku)(.+)$/.exec(n))) return [{ typ: 'vlozDo', kam: text.slice(text.length - m[1].length) }];
  if ((pred.typ === 'podMysi' || pred.typ === 'zeStranky' && pred.druh === 'odstavec') && (m = /^(preloz|precti|shrn|vysvetli|zkopiruj|zvyrazni|podtrhni|zakrouzkuj)(?: mi)? (?:ho|to|ji)(?: do (\S+))?$/.exec(n))) { const J = { anglict: 'angličtiny', nemcin: 'němčiny', slovens: 'slovenštiny', cestin: 'češtiny', polstin: 'polštiny', spanels: 'španělštiny', francou: 'francouzštiny' }; return [{ ...pred, co: m[1], jazyk: m[2] ? J[Object.keys(J).find(k => m[2].startsWith(k))] || '' : '' }]; }
  if (/^(?:prepni|klavesa)$/.test(pred.typ) && /zalozk/.test(bez(pred.hlaska || '')) && /^(?:obnov|zavri) (?:ji|to)$/.test(n)) return [/^obnov/.test(n) ? { typ: 'klavesa', k: 'f5', hlaska: 'Obnoveno' } : { typ: 'klavesa', k: 'ctrl+w', hlaska: 'Záložka zavřená' }];
  return null;
}
// vrátí akce, nebo null, když si není jistý
function rozloz(text, jeden, dosud) {
  const C = casti(String(text || '').trim().replace(/[.!?…]+$/, '')); if (C.length < 2 || C.length > 5) return null; const spatne = dosud.length < C.length || dosud.some(a => a.typ === 'apka' && /^(?:ho|ji|to|je|další|dalsi)(?: |$)/i.test(a.co || '') || a.typ === 'nahoda' || a.typ === 'ai'); if (!spatne) return null;
  if (dosud.length === 1 && dosud[0].typ === 'web' && !/google\.com\/search/.test(dosud[0].url || '') && /[?&](?:q|search_query|exps|h\[fraze\])=|search|hledej/.test(dosud[0].url || '')) return null; /* „otevři YouTube a pusť…“ už vede rovnou na výsledky */
  const v = []; for (let i = 0; i < C.length; i++) { const p = v.at(-1), nv = i && navaz(p, C[i]); if (nv) { v.push(...nv); continue; } let c = C[i]; if (i && p && /^(?:pripomen|upozorni)\S*(?: mi| me)? to\b/.test(bez(c)) && p.typ === 'poznamka') { const h = jeden(c)[0]; if (!/^(?:pripominka|minutka)$/.test(h?.typ)) return null; v.push({ ...h, text: p.text }); continue; }
    if (i && TEXT.test(p?.typ) && p.typ !== 'pripominka' && p.typ !== 'minutka' && p.typ !== 'seznam' && p.typ !== 'zapamatuj' && p.typ !== 'poznamka') return null; const r = jeden(c); if (!r?.length || r.some(a => NEJISTE.test(a.typ) || a.typ === 'web' && /google\.com\/search/.test(a.url || ''))) return null; if (i && /(?:^|\s)(?:tam|nej|neho)(?=\s|$)/.test(bez(c))) return null; if (i && ZAJMENO.test(bez(c)) && !/^(?:klavesa|zeStranky|uprav|rozeber|otevriNalez|vText|hlasitost|media|podMysi|posun|posliMailem)$/.test(r[0].typ)) return null; if (r[0].typ === 'posliMailem') r[0].navazuje = i > 0; if (r[0].typ === 'apka' && /^(?:další|dalsi|předchozí|ho|ji|to)\b/i.test(r[0].co || '')) return null; v.push(...r); }
  return v.length >= C.length ? v : null;
}
module.exports = { rozloz, casti };
