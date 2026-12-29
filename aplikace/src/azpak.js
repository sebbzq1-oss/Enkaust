'use strict';
// „Až se to stáhne, vypni počítač“: dvojice podmínka a povel. Na nebezpečné věci se zeptá hned, protože u toho pak člověk nebude.
const { bez } = require('./jasne-slova');
const U = '(?:(?:prosim|hele|enkauste|enkaust|a|tak|muzes|potrebuju|chci|jo|jeste)(?: mi)? )*', VEDET = /^(?:mi )?(?:dej|rekni|upozorni|ozvi|hlidej|pripomen|zavolej|zazvon|pipni|houkni|vzbud|napis mi|hned mi rekni)/;
function poznej(veta) {
  const t = String(veta || '').trim().replace(/[.!?…]+$/, '').replace(/\s+/g, ' '), n = bez(t); if (n.length !== t.length || n.length > 150) return null; let m, x, y;
  if (m = new RegExp(`^${U}(?:az|jakmile|hned jak) (.+?)(?:, ?(?:tak |hned |pak )*| tak (?:hned )?| pak )(.+)$`).exec(n)) { y = t.slice(t.length - m[2].length); const i = n.indexOf(m[1]); x = t.slice(i, i + m[1].length); }
  else if (m = new RegExp(`^${U}(.+?),? (?:az|jakmile|hned jak) (.+)$`).exec(n)) { const i = n.indexOf(m[1]); y = t.slice(i, i + m[1].length); x = t.slice(t.length - m[2].length); if (/^(?:za|v|ve|kolem) \w+|minut|hodin|rano|vecer|zitra/.test(bez(x))) return null; } else return null;
  y = y.replace(/,$/, '').trim(); if (/\b(?:naplano|driv|dopisu|prectu|dohraju|domluvim|reknu|budu)\w*/.test(bez(x)) || y.split(' ').length > 12) return null;
  const S = require('./schopnosti').poznej; if (VEDET.test(bez(y))) { const h = S(`dej mi vědět až ${x}`); return h?.typ === 'hlidej' ? h : null; }
  const h = S(`dej mi vědět až ${x}`); if (h?.typ !== 'hlidej') return null; if (h.druh === 'zmena' || h.druh === 'objevi' && h.co.split(' ').length > 5) { if (h.druh !== 'zmena') return null; }
  if (h.druh === 'stahovani' && /^(?:to |ho |ji )?(?:otevri|spust|zapni|nainstaluj|ukaz)(?: (?:to|ho|ji|mi))*$/.test(bez(y))) y = 'otevři poslední stažený soubor'; return { typ: 'azPak', hlidej: h, pak: y };
}
module.exports = { poznej };
