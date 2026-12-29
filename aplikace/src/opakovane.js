'use strict';
// Opakované připomínky („každý den v deset léky“, „každé pondělí“, „každou hodinu se protáhnout“) a budík řečený jakkoliv („na půl osmou“)
const { bez } = require('./jasne-slova');
const DEN = [['nedel[ieyu]?', 0, 'neděli'], ['pondel[ik]?i?', 1, 'pondělí'], ['uter[yk]?y?', 2, 'úterý'], ['stred[auy]?', 3, 'středu'], ['ctvrt(?:ek|ky)', 4, 'čtvrtek'], ['pat(?:ek|ky)', 5, 'pátek'], ['sobot[auy]?', 6, 'sobotu']];
const RAD = { prvni: 'jednu', druhou: 'dvě', treti: 'tři', ctvrtou: 'čtyři', patou: 'pět', sestou: 'šest', sedmou: 'sedm', osmou: 'osm', devatou: 'devět', desatou: 'deset', jedenactou: 'jedenáct', dvanactou: 'dvanáct' }, PUL = { jednu: 'jedné', druhou: 'druhé', treti: 'třetí', ctvrtou: 'čtvrté', patou: 'páté', sestou: 'šesté', sedmou: 'sedmé', osmou: 'osmé', devatou: 'deváté', desatou: 'desáté', jedenactou: 'jedenácté', dvanactou: 'dvanácté' };
const CIS = { dve: 2, tri: 3, ctyri: 4, pet: 5, deset: 10, patnact: 15, dvacet: 20, tricet: 30, ctyricet: 40, pul: 30 };
const HOD = '(?:pul |ctvrt na |tri ?ctvrte na |\\d|jedn|dve|dva|tri|ctyr|pet|sest|sedm|osm|dev|des|jeden|dvan|prvni|druh|treti|ctvrt|pat|sest)';
// vytáhne z věty opakování a narovná slovosled: „každý den v deset mi připomeň léky“ → „připomeň mi v deset léky“ + opakování
function priprav(veta) {
  let t = veta.trim().replace(/[.!?…]+$/, '').replace(/,/g, ' ').replace(/ +/g, ' '), n = bez(t), opak = null; if (n.length !== t.length) return { t: veta, opak: null }; const ven = m => { t = (t.slice(0, m.index) + ' ' + t.slice(m.index + m[0].length)).replace(/ +/g, ' ').trim(); n = bez(t); }; let m;
  if (m = /\b(?:kazd(?:ou|y|e|ych)|po) (?:(\d{1,3}|dve|tri|ctyri|pet|deset|patnact|dvacet|tricet|ctyricet|pul) )?(minut\w*|hodin\w*)\b/.exec(n)) { const k = (+m[1] || CIS[m[1]] || 1) * (/^hod/.test(m[2]) && m[1] !== 'pul' ? 60 : 1); if (k >= 5 && k <= 1440) { opak = { min: k }; ven(m); } }
  if (!opak && (m = /\b(?:kazdy|kazde|ve|v|o) (?:vsedni|pracovni|vsednich|pracovnich) (?:den|dny|dnech|rano|vecer)\b|\bv tydnu kazdy den\b/.exec(n))) { const kus = /rano|vecer/.exec(m[0]); opak = { dny: [1, 2, 3, 4, 5] }; const i = m.index; ven(m); if (kus) { t = t.slice(0, i) + ' ' + (kus[0] === 'rano' ? 'ráno' : 'večer') + ' ' + t.slice(i); n = bez(t); } }
  if (!opak && (m = /\b(?:kazdy|o kazdem) vikend\w*\b/.exec(n))) { opak = { dny: [0, 6] }; ven(m); }
  if (!opak && (m = /\bkazd(?:y|e|ou) (?=(rano|vecer|odpoledne|poledne)\b)/.exec(n))) { opak = { dny: [0, 1, 2, 3, 4, 5, 6] }; ven(m); }
  if (!opak && (m = /\b(?:kazdy den|denne|kazdodenne|den co den)\b/.exec(n))) { opak = { dny: [0, 1, 2, 3, 4, 5, 6] }; ven(m); }
  if (!opak) for (const [r, d] of DEN) if (m = new RegExp(`\\b(?:kazd(?:y|e|ou)|vzdy(?: v| ve)?) ${r}\\b(?: a (?:kazd\\w+ )?(${DEN.map(x => x[0]).join('|')})\\b)?`).exec(n)) { const druhy = m[1] && DEN.find(x => new RegExp(`^${x[0]}$`).test(m[1])); opak = { dny: [d, ...(druhy ? [druhy[1]] : [])].sort() }; ven(m); break; }
  if (!opak && (m = /\bkazd(?:y|ou) (\d{1,2})\.? ?(?:den |dne )?(?:v mesici|dne v mesici|den v mesici)\b|\bkazdeho (\d{1,2})\.?(?: ?(?:v mesici|dne))?\b/.exec(n))) { const d = +(m[1] || m[2]); if (d >= 1 && d <= 31) { opak = { mesic: d }; ven(m); } }
  // čas na začátku věty
  if (m = /^(?:prosim |hele |a |tak )*(.*?) ?(?:mi |me |mne )?(pripomen|pripominej|upozorni|upozornuj|vzbud|probud|bud)\b(?: (?:mi|me|mne))?(?= |$)/.exec(n)) { const pred = t.slice(n.indexOf(m[1]), n.indexOf(m[1]) + m[1].length).trim(), po = t.slice(m.index + m[0].length).trim(), sl = /^(?:vzbud|probud|bud)$/.test(m[2]) ? 'probuď mě' : 'připomeň mi'; if (!m[1] || /\d|\b(?:zitra|pozitri|dnes|dneska|vecer|rano|odpoledne|poledne|v|ve|za|na|pondeli|utery|stredu|ctvrtek|patek|sobotu|nedeli)\b/.test(m[1])) { t = `${sl} ${pred} ${po}`.replace(/ +/g, ' ').trim(); n = bez(t); } }
  if (opak && (m = /^(?:nastav(?: mi)? |dej(?: mi)? )?(?:opakovan\w+ )?(?:pripominku|pripominky|budik)\b/.exec(n))) { t = (/budik/.test(m[0]) ? 'probuď mě' : 'připomeň mi') + t.slice(m[0].length); n = bez(t); }
  // budík na sedm / na sedmou / na půl osmou
  if (/budik|vzbud|probud/.test(n)) { if ((m = /^budik(?= )/.exec(n))) { t = 'nastav budík' + t.slice(5); n = bez(t); } if (m = new RegExp(`\\bna (?=${HOD})`).exec(n.slice(0)) && new RegExp(`(?:budik|zitra|rano|vecer|me|mi|den|dny) na (?=${HOD})`).exec(n)) { const i = m.index + m[0].length - 3; t = t.slice(0, i) + 'v ' + t.slice(i + 3); n = bez(t); } if (m = /\bv (pul )?([a-z]+ou|treti|prvni)\b(?: hodinu)?/.exec(n)) { const x = m[1] ? PUL[m[2]] : RAD[m[2]]; if (x) { t = t.slice(0, m.index) + 'v ' + (m[1] ? 'půl ' : '') + x + t.slice(m.index + m[0].length); } } }
  return { t: t.trim(), opak };
}
// kdy připomenout příště (po čase „kdy“ a zároveň až po „ted“)
function dalsi(opak, kdy, ted = Date.now()) {
  if (opak.min) { const k = opak.min * 60e3; return kdy + k * Math.max(1, Math.ceil((ted - kdy + 1) / k)); }
  const d = new Date(kdy), h = d.getHours(), mi = d.getMinutes(); for (let i = 1; i < 800; i++) { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + i, h, mi, 0, 0); if (+x > ted && sedi(opak, x)) return +x; } return null;
}
const sedi = (opak, x) => opak.dny ? opak.dny.includes(x.getDay()) : opak.mesic ? x.getDate() === Math.min(opak.mesic, new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate()) : true;
// první termín: když den nesedí, posune na nejbližší správný
const prvni = (opak, kdy, ted = Date.now()) => opak.min ? ted + opak.min * 60e3 : sedi(opak, new Date(kdy)) && kdy > ted ? (() => { const v = new Date(ted), k = new Date(kdy); const dnes = new Date(v.getFullYear(), v.getMonth(), v.getDate(), k.getHours(), k.getMinutes()); return +dnes > ted && sedi(opak, dnes) ? +dnes : dalsi(opak, +dnes, ted); })() : dalsi(opak, kdy, Math.min(kdy, ted) === kdy ? ted : kdy - 1);
function slovy(opak) { if (opak.min) return opak.min === 60 ? 'každou hodinu' : opak.min % 60 ? `každých ${opak.min} minut` : `každé ${opak.min / 60} hodiny`.replace(/^každé ((?:[5-9]|\d\d) )hodiny/, 'každých $1hodin'); if (opak.mesic) return `každý měsíc ${opak.mesic}.`; const d = opak.dny.join(); if (d === '0,1,2,3,4,5,6') return 'každý den'; if (d === '1,2,3,4,5') return 'každý všední den'; if (d === '0,6') return 'každý víkend'; const J = opak.dny.map(x => DEN.find(y => y[1] === x)[2]), k = x => /[au]$/.test(x) || x === 'neděli' ? 'každou ' : x === 'pondělí' || x === 'úterý' ? 'každé ' : 'každý '; return k(J[0]) + J.join(' a '); }
module.exports = { priprav, dalsi, prvni, slovy };
