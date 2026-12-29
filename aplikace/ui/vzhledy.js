'use strict';
// Vzhledy kapky a zvuky na jednom místě. Používá je kapka, kurzor i nastavení.
const VZHLEDY = { inkoust: { n: 'Inkoust', b: '#0d0e10' }, purpur: { n: 'Purpur', b: '#8a1c3c' }, kobalt: { n: 'Kobalt', b: '#1c3fae' }, smaragd: { n: 'Smaragd', b: '#0a6249' }, jantar: { n: 'Jantar', b: '#c9780e' }, perla: { n: 'Perla', b: '#efeae0' }, rtut: { n: 'Rtuť', b: '#a9b2ba', kov: true }, zlato: { n: 'Zlato', b: '#d9a22e', kov: true }, noc: { n: 'Noční obloha', b: '#101a3d', hvezdy: true }, vlastni: { n: 'Vlastní', b: '#5b3a8e' } };
function vzhled(N) {
  const id = VZHLEDY[N.vzhled] ? N.vzhled : 'inkoust', v = { id, ...VZHLEDY[id] }; if (id === 'vlastni' && /^#[0-9a-f]{6}$/i.test(N.barva || '')) v.b = N.barva;
  v.rgb = [1, 3, 5].map(i => parseInt(v.b.slice(i, i + 2), 16) / 255); v.svetla = v.rgb[0] * .3 + v.rgb[1] * .59 + v.rgb[2] * .11 > .58; v.f = v.svetla ? '#16181a' : '#f3f0ea'; v.okraj = v.svetla ? 'rgba(18,22,26,.55)' : 'rgba(225,240,242,.5)'; return v;
}
const smes = (rgb, k, t) => `rgb(${rgb.map(c => Math.round((c + (k - c) * t) * 255)).join()})`;
// filtr, který slévá tvary do jedné kapaliny; kov má navíc odlesky podle zakřivení
function filtrKapky(v, id, r = 7) {
  const m = `0 0 0 0 ${v.rgb[0]} 0 0 0 0 ${v.rgb[1]} 0 0 0 0 ${v.rgb[2]} 0 0 0 26 -11`; const telo = `<feGaussianBlur in="SourceGraphic" stdDeviation="${r}"/><feColorMatrix values="${m}" result="t"/>`; const L = '<feDistantLight azimuth="238" elevation="46"/>';
  return `<filter id="${id}" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB">${telo}${v.kov ? `<feGaussianBlur in="SourceAlpha" stdDeviation="${r * 1.7}" result="v"/><feDiffuseLighting in="v" surfaceScale="${r * 2.5}" diffuseConstant="1.3" lighting-color="${v.b}" result="d0">${L}</feDiffuseLighting><feSpecularLighting in="v" surfaceScale="${r * 2.5}" specularConstant="1.05" specularExponent="20" lighting-color="#ffffff" result="s0">${L}</feSpecularLighting><feGaussianBlur in="d0" stdDeviation="${r * .42}" result="d1"/><feGaussianBlur in="s0" stdDeviation="${r * .5}" result="s"/><feComposite in="d1" in2="t" operator="arithmetic" k2=".74" k3=".3" result="d"/><feComposite in="d" in2="t" operator="in" result="dt"/><feComposite in="s" in2="t" operator="in" result="st"/><feMerge><feMergeNode in="dt"/><feMergeNode in="st"/></feMerge>` : ''}</filter>`;
}
const ZVUKY = { kapka: 'Kapka', drevo: 'Dřevo', sklo: 'Sklo', bublina: 'Bublina' }; let ac_;
function zvuk(N, f = 1, kdy = 0, sila = .055) {
  const hl = (N.zvukHlasitost ?? 60) / 60; if (!N.zvuky || hl <= 0) return; ac_ ||= new AudioContext(); if (ac_.state === 'suspended') ac_.resume(); const t = ac_.currentTime + kdy;
  const ton = (typ, od, kam, trva, doz, s) => { const o = ac_.createOscillator(), z = ac_.createGain(); o.type = typ; o.frequency.setValueAtTime(od * f, t); if (kam !== od) o.frequency.exponentialRampToValueAtTime(kam * f, t + trva); z.gain.setValueAtTime(.0001, t); z.gain.exponentialRampToValueAtTime(Math.max(.0002, s * sila * hl), t + .008); z.gain.exponentialRampToValueAtTime(.0001, t + doz); o.connect(z).connect(ac_.destination); o.start(t); o.stop(t + doz + .03); };
  if (N.zvukSada === 'drevo') { ton('triangle', 520, 300, .03, .085, 1.5); ton('sine', 210, 170, .05, .11, 1.3); } else if (N.zvukSada === 'sklo') { ton('sine', 1240, 1240, 0, .5, .6); ton('sine', 3120, 3120, 0, .22, .22); } else if (N.zvukSada === 'bublina') { ton('sine', 260, 560, .14, .2, 1.15); } else ton('sine', 430, 1080, .075, .17, 1);
}
