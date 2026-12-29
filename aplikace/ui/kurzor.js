'use strict';
// Vlastní inkoustový kurzor. Vyteče z kapky, změní se v šipku, a po práci se zase slije do kapky.
const TAU = Math.PI * 2, dpr = Math.max(1, devicePixelRatio || 1), k = document.getElementById('k'), kr = document.getElementById('kruh'), x = k.getContext('2d'), o = kr.getContext('2d');
const S = 200, P = 100, N = 96; k.width = k.height = S * dpr; const sv = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
function vzorkuj(d) { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); const L = p.getTotalLength(); return Array.from({ length: N }, (_, i) => { const q = p.getPointAtLength(L * i / N); return [q.x, q.y]; }); }
// obě podoby začínají ve špičce a jdou stejným směrem, proto se dají plynule přelít
const SIPKA = vzorkuj('M0 0 Q1.2 .2 2.4 1.2 L20.6 17.6 Q23.6 20.6 19.4 21 L11.6 21.6 Q10.2 21.8 9.3 22.9 L4.6 29.2 Q2 32.4 1.2 28.2 L-1.4 2.6 Q-1.6 -.2 0 0 Z'), KAPKA = vzorkuj('M0 -11 C3 -5 9 0 9 6 A9 9 0 0 1 -9 6 C-9 0 -3 -5 0 -11 Z');
let poz = { x: 0, y: 0 }, tvar = 0, vel = 0, naklon = 0, stisk = 0, vlny = [], cesta = null, konec = null, start = null, kruh = null, bezi = false, posl = 0, cas = 0;
let VZ = vzhled({}); const obrys = a => VZ.svetla ? `rgba(18,22,26,${a})` : `rgba(244,248,248,${a})`, vypln = q => { if (!VZ.kov) return VZ.b; const h = q.createLinearGradient(-4, 0, 16, 26); h.addColorStop(0, smes(VZ.rgb, 1, .75)); h.addColorStop(.45, VZ.b); h.addColorStop(1, smes(VZ.rgb, 0, .45)); return h; };
function kresli() {
  x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, S, S); k.style.transform = `translate(${poz.x - P}px,${poz.y - P}px)`; if (vel < .01) return;
  for (const v of vlny) { const t = v.t / .5; x.globalAlpha = 1 - ease(t); x.lineWidth = mix(4, .5, t); x.strokeStyle = VZ.b; x.beginPath(); x.arc(P, P, mix(5, 25, 1 - Math.pow(1 - t, 3)), 0, TAU); x.stroke(); x.lineWidth = .8; x.strokeStyle = obrys(.85); x.beginPath(); x.arc(P, P, mix(5, 25, 1 - Math.pow(1 - t, 3)) + mix(2.6, .8, t), 0, TAU); x.stroke(); } x.globalAlpha = 1;
  x.save(); x.translate(P, P); x.rotate(naklon * tvar); x.scale(vel * (1 - stisk * .2), vel * (1 - stisk * .2)); x.beginPath(); for (let i = 0; i < N; i++) x.lineTo(mix(KAPKA[i][0], SIPKA[i][0], tvar), mix(KAPKA[i][1], SIPKA[i][1], tvar)); x.closePath();
  x.lineJoin = 'round'; x.shadowColor = 'rgba(0,0,0,.32)'; x.shadowBlur = 7 * dpr; x.shadowOffsetY = 2 * dpr; x.strokeStyle = obrys(.95); x.lineWidth = 2.6; x.stroke(); x.shadowColor = 'transparent'; x.fillStyle = vypln(x); x.fill();
  x.globalAlpha = tvar * .7; x.strokeStyle = '#fff'; x.lineWidth = 1.5; x.lineCap = 'round'; x.beginPath(); x.moveTo(2.4, 6.6); x.lineTo(3.4, 15.5); x.stroke(); x.restore();
}
const inkoust = (sirka, cary) => { for (const [w, c] of [[sirka + 2.7, obrys(.92)], [sirka, VZ.b]]) { o.strokeStyle = c; o.lineCap = o.lineJoin = 'round'; o.lineWidth = w; o.beginPath(); cary(); o.stroke(); } };
function jedenKruh(k, a) { const t = sv(k.t / .6), cx = k.x + k.w / 2, cy = k.y + k.h / 2, rx = k.w / 2 + 13, ry = k.h / 2 + 11, n = 3.2, dyh = 1 + .012 * Math.sin(k.t * 5); o.globalAlpha = a;
  inkoust(3.8, () => { const K = Math.max(2, Math.round(110 * ease(t))); for (let i = 0; i <= K; i++) { const u = -2.3 + i / 110 * (TAU + .22), C = Math.cos(u), Z = Math.sin(u), r = i / 110 * 2.6; o.lineTo(cx + Math.sign(C) * Math.pow(Math.abs(C), 2 / n) * (rx + r) * dyh, cy + Math.sign(Z) * Math.pow(Math.abs(Z), 2 / n) * (ry + r) * dyh); } }); o.globalAlpha = 1; }
// zvýrazňovač, podtržení, šipka a číslo; každá značka má řádky a kreslí se postupně, jako když to dělá ruka
const nahoda = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
// pokyn průvodce u zakroužkované věci: „2. Klikni sem“
function pokyn(s, x, y, w, h, a) {
  o.globalAlpha = a; o.font = "600 14px 'Segoe UI Variable Text','Segoe UI',sans-serif"; const W = o.measureText(s).width + 24, H = 30, m = 20, X = sv(x + w / 2 - W / 2, 8, innerWidth - W - 8), dole = y + h + m + H < innerHeight - 8, Y = dole ? y + h + m : y - m - H; o.beginPath(); o.roundRect(X, Y, W, H, 12); o.fillStyle = VZ.b; o.fill(); o.strokeStyle = obrys(.95); o.lineWidth = 1.5; o.stroke(); o.fillStyle = VZ.svetla ? '#14181c' : '#fff'; o.textBaseline = 'middle'; o.fillText(s, X + 12, Y + H / 2 + .5); o.globalAlpha = 1;
}
function jednaZnacka(z, a) {
  const R = z.r, delka = R.reduce((q, r) => q + r.w, 0) || 1, cas = sv(.16 + delka / 1900, .2, .85); let hotovo = ease(sv((z.t - z.z) / cas)) * delka; if (z.t < z.z) return;
  if (z.druh === 'kruh') { const x = Math.min(...R.map(r => r.x)), y = Math.min(...R.map(r => r.y)); const w = Math.max(...R.map(r => r.x + r.w)) - x, h = Math.max(...R.map(r => r.y + r.h)) - y; jedenKruh({ x, y, w, h, t: z.t - z.z }, a); if (z.cislo) pokyn(z.cislo, x, y, w, h, a * sv((z.t - z.z - .15) * 5)); return; }
  if (z.druh === 'sipka') { const r = R[0], t = ease(sv((z.t - z.z) / .45)), vlevo = r.x > innerWidth - r.x - r.w ? 1 : -1, cx = vlevo > 0 ? r.x - 7 : r.x + r.w + 7, cy = r.y + r.h / 2, sx = cx - vlevo * 118, sy = cy + (cy > innerHeight * .75 ? -64 : 64), kx = cx - vlevo * 70, ky = cy + (sy - cy) * .12, h = 1 + .02 * Math.sin(z.t * 5), B = u => [(1 - u) ** 2 * sx + 2 * u * (1 - u) * kx + u * u * cx, (1 - u) ** 2 * sy + 2 * u * (1 - u) * ky + u * u * cy]; o.globalAlpha = a; inkoust(4, () => { for (let i = 0; i <= 30 * t; i++) o.lineTo(...B(i / 30)); if (t > .75) { const q = sv((t - .75) * 4) * 19 * h; o.moveTo(cx - vlevo * q, cy - q * .62); o.lineTo(cx, cy); o.lineTo(cx - vlevo * q * .82, cy + q * .74); } }); o.globalAlpha = 1; return; }
  R.forEach((r, i) => { const w = Math.min(r.w, hotovo); hotovo -= r.w; if (w < 1) return;
    if (z.druh === 'podtrh') { o.globalAlpha = a; inkoust(3.4, () => { const y = r.y + r.h - 1, vl = 1 + nahoda(i, 3); for (let x = -3; x <= w + 3; x += 6) o.lineTo(r.x + x, y + Math.sin(x / 41 * vl + i * 2) * 1.5 + x / Math.max(200, r.w) * -1.6); }); o.globalAlpha = 1; return; }
    // stopa fixu: rovné okraje se lehce vlní a konce jsou nakoso
    const p = 1.5, y0 = r.y - p, y1 = r.y + r.h + p, x0 = r.x - 4, x1 = r.x + w + 4, N = Math.max(3, Math.round(w / 42)); o.globalAlpha = a * (z.hlavni === false ? .55 : 1); o.fillStyle = FIX(); o.beginPath(); o.moveTo(x0 + 3, y0 + 1); for (let q = 1; q <= N; q++) o.lineTo(x0 + (x1 - x0) * q / N, y0 + (nahoda(q, i) - .5) * 1.8); o.lineTo(x1 - 3.5, y1 - .5); for (let q = N - 1; q >= 0; q--) o.lineTo(x0 + (x1 - x0) * q / N, y1 + (nahoda(q, i + 9) - .5) * 1.8); o.closePath(); o.fill(); o.globalAlpha = 1; });
  if (z.druh === 'zvyraz' && z.cislo) { const r = R[0]; o.globalAlpha = a * sv((z.t - z.z) * 5); o.font = "600 11.5px 'Segoe UI Variable Text','Segoe UI',sans-serif"; const s = z.cislo, w = o.measureText(s).width + 12, x = r.x - 6, y = r.y - 21 < 2 ? r.y + r.h + 4 : r.y - 21; o.beginPath(); o.roundRect(x, y, w, 18, [9, 9, 9, 3]); o.fillStyle = VZ.b; o.fill(); o.strokeStyle = obrys(.95); o.lineWidth = 1.5; o.stroke(); o.fillStyle = VZ.svetla ? '#14181c' : '#fff'; o.textBaseline = 'middle'; o.fillText(s, x + 6, y + 9.5); o.globalAlpha = 1; }
}
// černá kapka maluje žlutým fixem, barevná svojí barvou
const FIX = () => { const q = VZ.rgb; if (!q) return 'rgba(255,214,30,.42)'; const [r, g, b] = q.map(x => Math.round(x * 255)), M = Math.max(r, g, b), m = Math.min(r, g, b); return M - m < 46 ? 'rgba(255,214,30,.42)' : `rgba(${r},${g},${b},.36)`; };
let znacky = [], znZpet = null;
function kresliKruh() {
  o.setTransform(dpr, 0, 0, dpr, 0, 0); o.clearRect(0, 0, innerWidth, innerHeight); const a = znZpet != null ? 1 - sv(znZpet / .2) : 1; for (const z of znacky) if (z.druh === 'zvyraz') jednaZnacka(z, a); for (const z of znacky) if (z.druh !== 'zvyraz') jednaZnacka(z, a); if (kruh) jedenKruh(kruh, kruh.zpet != null ? 1 - sv(kruh.zpet / .25) : 1);
}
function snimek(ted) {
  if (!bezi) return; requestAnimationFrame(snimek); const d = Math.min(.04, (ted - posl) / 1000); posl = ted; cas += d; const px = poz.x;
  if (start) { start.t += d; const t = sv(start.t / .3); vel = sv(t * 1.6); tvar = ease(sv(t * 1.5 - .5)); if (t === 1) start = null; }
  if (cesta) { cesta.t += d * 1000; const t = ease(sv(cesta.t / cesta.ms)), i = 1 - t; poz.x = i * i * cesta.a.x + 2 * i * t * cesta.s.x + t * t * cesta.b.x; poz.y = i * i * cesta.a.y + 2 * i * t * cesta.s.y + t * t * cesta.b.y; if (cesta.t >= cesta.ms) cesta = null; }
  naklon += (sv((poz.x - px) / Math.max(d, .004) / 4200, -.3, .3) - naklon) * .16; stisk *= Math.pow(.0009, d); for (const v of vlny) v.t += d; vlny = vlny.filter(v => v.t < .5);
  if (konec) { konec.t += d; const t = sv(konec.t / konec.ms * 1000); tvar = 1 - ease(sv(t * 2.6)); if (konec.domu) vel = t > .82 ? 1 - (t - .82) / .18 : 1; else { vel = 1 - ease(sv(t * 1.5 - .5)); poz.y += d * 130 * t; } if (t === 1) { konec = null; vel = 0; } }
  const klidneZ = znacky.length && !znacky.some(z => z.t < z.z + 1.4 || z.druh === 'kruh' || z.druh === 'sipka') && znZpet == null; if (kruh || znacky.length && !klidneZ) { if (kruh) { kruh.t += d; if (kruh.zpet != null && (kruh.zpet += d) > .25) kruh = null; } for (const z of znacky) z.t += d; if (znZpet != null && (znZpet += d) > .2) { znacky = []; znZpet = null; } kresliKruh(); }
  kresli(); if (vel < .01 && !start && !kruh && !cesta && !konec && (!znacky.length || klidneZ)) bezi = false;
}
const rozjed = () => { if (!bezi) { bezi = true; posl = performance.now(); requestAnimationFrame(snimek); } };
const let_ = (b, ms, obl = .16) => { const a = { ...poz }, dx = b.x - a.x, dy = b.y - a.y; cesta = { t: 0, ms, a, b, s: { x: a.x + dx / 2 - dy * obl, y: a.y + dy / 2 + dx * obl * .6 } }; };
E.na(m => {
  if (m.typ === 'vzhled') { VZ = vzhled(m.N); return; }
  if (m.typ === 'cisla') { // malé inkoustové štítky, zajíždějí postupně shora dolů
    const o = document.getElementById('cisla'); if (!m.v.length) { o.className = ''; setTimeout(() => { if (!o.className) o.replaceChildren(); }, 200); return; }
    const obs = []; o.style.setProperty('--b', VZ.b); o.style.setProperty('--t', VZ.svetla ? '#14181c' : '#fff'); o.style.setProperty('--o', obrys(.95)); o.replaceChildren(...m.v.map((e, i) => { const s = document.createElement('i'), sir = e.c > 9 ? 25 : 18; let X = sv(e.x - 7, 2, m.W - sir - 2), Y = sv(e.y - 8, 2, m.H - 22); for (let q = 0; q < 6 && obs.some(z => Math.abs(z.X - X) < sir && Math.abs(z.Y - Y) < 17); q++) X = sv(X + sir, 2, m.W - sir - 2); obs.push({ X, Y }); s.textContent = e.c; s.style.cssText = `left:${X}px;top:${Y}px;min-width:${sir}px;transition-delay:${Math.min(i * 5, 220)}ms`; return s; })); requestAnimationFrame(() => requestAnimationFrame(() => { o.className = 'je'; })); return;
  }
  if (m.typ === 'znacky') { // nové značky; hned = už tam byly a jen se posunuly se stránkou
    if (!m.v) { if (m.hned) { znacky = []; znZpet = null; kresliKruh(); } else if (znacky.length) znZpet = 0; return rozjed(); } if (kr.width !== Math.round(innerWidth * dpr) || kr.height !== Math.round(innerHeight * dpr)) { kr.width = innerWidth * dpr; kr.height = innerHeight * dpr; } const bylo = m.pridej ? znacky : []; znZpet = null; znacky = [...bylo, ...m.v.map((z, i) => ({ ...z, t: m.hned ? 9 : 0, z: m.hned ? 0 : Math.min(i * .07, .9) }))]; kresliKruh(); return rozjed();
  }
  if (m.typ === 'start') { kr.width = innerWidth * dpr; kr.height = innerHeight * dpr; poz = { x: m.x, y: m.y }; konec = cesta = kruh = null; if (!m.nechej) { znacky = []; znZpet = null; } else kresliKruh(); vlny = []; tvar = vel = 0; start = { t: 0 }; }
  else if (m.typ === 'jed') { if (kruh && kruh.zpet == null) kruh.zpet = 0; let_({ x: m.x, y: m.y }, m.ms); } else if (m.typ === 'klik') { stisk = 1; vlny.push({ t: 0 }); } else if (m.typ === 'kruh') kruh = { ...m, t: 0 };
  else if (m.typ === 'zmiz') { if (kruh) kruh.zpet = 0; konec = { t: 0, ms: m.ms, domu: m.domu }; if (m.domu) let_({ x: m.x, y: m.y }, m.ms, -.12); } else return; rozjed();
});
