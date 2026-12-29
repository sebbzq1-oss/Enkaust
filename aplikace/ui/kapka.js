'use strict';
const $ = s => document.querySelector(s), TAU = Math.PI * 2, W = 460, H = 240, CX = 230, dpr = Math.min(2, devicePixelRatio || 1);
const platno = (s, o) => { const e = $(s); e.width = W * dpr; e.height = (H + o) * dpr; const x = e.getContext('2d'); x.scale(dpr, dpr); x.translate(0, o); return x; };
const g = platno('#goo', 40), c = platno('#cv', 0);
const mix = (a, b, t) => a + (b - a) * t, sv = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const pr = (x = 0, k = 120, t = 14) => ({ x, v: 0, k, t, c: x, krok(d) { this.v += ((this.c - this.x) * this.k - this.v * this.t) * d; this.x += this.v * d; return this.x; } });
let N = { velikost: 50, zvuky: true, hlas: false }, V = .5, stav = 'pryc', tStav = 0, cas = 0, hlas = 0, cil = 0, ztl = false, bezi = false, posl = 0, gpu = true, diktat = false, klidOd = 0, padla = null, minutky = [], tKonec = 0;
const kaluz = pr(0, 95, 17), jede = pr(0, 150, 13), rozdel = pr(0, 60, 11), fajfka = pr(0, 120, 18), duta = pr(0, 130, 15), houpe = pr(0, 42, 3), klid = pr(1, 60, 14), najed = pr(0, 200, 20), mx = pr(0, 60, 11), my = pr(0, 60, 11);
const mys = { x: -999, y: -999 };

/* ---------- vzhled ---------- */
let VZ = vzhled(N); const HV = Array.from({ length: 16 }, (_, i) => { const a = i * 2.4, r = Math.sqrt((i + .6) / 16); return [Math.cos(a) * r, Math.sin(a) * r, .7 + (i * 7 % 5) * .28, i * 1.7]; });
function pouzijVzhled() { V = N.velikost / 100; VZ = vzhled(N); document.documentElement.style.setProperty('--v', V); document.documentElement.style.setProperty('--okraj', VZ.okraj); $('#filtry').innerHTML = filtrKapky(VZ, 'slij'); klidOd = cas; }
/* ---------- kresba kapky ---------- */
function kresli(d) {
  const B = sv(kaluz.x, 0, 1.15), J = jede.x, nac = stav === 'nacita'; if (B < .01 && J < .01) return;
  // při pohybu dolů se kapka protáhne, při dopadu zploští
  const nat = sv(jede.v * .055, -.24, .42), R0 = mix(4, 44, sv(J, 0, 1.12)) * klid.x * (1 + najed.x * .045) + (nac ? 2.5 * Math.sin(cas * 4.2) : 0);
  const x = CX + houpe.x * 46 + mx.x, y = mix(-20, 82, J) * mix(1, klid.x, .5) + my.x, q = sv(rozdel.x, 0, 1.2), RR = R0 * mix(1, .58, q), vl = hlas * (stav === 'slysi' ? 1 : 0);
  g.fillStyle = '#0c0e10'; const s = mix(12, 190, sv(B)), h = mix(0, 20, sv(J)) + (nac ? 13 + 4 * Math.sin(cas * 4.2) : 0);
  g.beginPath(); g.moveTo(CX - s, -40); g.lineTo(CX - s, 0); g.bezierCurveTo(CX - s * .5, 2, CX - 34, h * .7, CX, h); g.bezierCurveTo(CX + 34, h * .7, CX + s * .5, 2, CX + s, 0); g.lineTo(CX + s, -40); g.fill();
  if (J > .03) {
    const kr = mix(15, 3, sv(rozdel.x)) * (1.1 - sv(J) * .35) * (1 - sv(nat, 0, .4) * 1.1);
    g.beginPath(); g.moveTo(CX - kr * 1.8, 0); g.quadraticCurveTo(CX - kr * .4, y * .5, x - kr * 1.5, y); g.lineTo(x + kr * 1.5, y); g.quadraticCurveTo(CX + kr * .4, y * .5, CX + kr * 1.8, 0); g.fill();
    const sy = 1 + nat, sx = 1 / Math.sqrt(sy);
    g.beginPath(); for (let i = 0; i <= 90; i++) { const a = i / 90 * TAU, r = RR * (1 + vl * (.13 * Math.sin(3 * a + cas * 7) + .1 * Math.sin(5 * a - cas * 11) + .05 * Math.sin(8 * a + cas * 16)) + .018 * Math.sin(2 * a + cas * 2.2)); g.lineTo(x + Math.cos(a) * r * (1 + vl * .12) * sx, y + 8 + Math.sin(a) * r * sy); } g.fill();
    if (q > .02) for (let i = 0; i < 3; i++) { const a = cas * 2.6 + i * TAU / 3; g.beginPath(); g.arc(x + Math.cos(a) * 62 * q, y + 8 + Math.sin(a) * 34 * q, 15 * q + 4, 0, TAU); g.fill(); }
    if (stav === 'dela') for (let i = 0; i < 2; i++) { const t = (cas * .75 + i * .5) % 1, sm = i ? 1 : -1; g.beginPath(); g.arc(CX + sm * mix(150, 0, t), mix(2, y, t * t * t), mix(4, 11, t), 0, TAU); g.fill(); }
  }
  // jedna malá kapička, která se při příchodu utrhne
  if (padla) { padla.t += d; const p = padla.t / .5, yy = 128 + 95 * p * p; if (p > 1) padla = null; else { g.beginPath(); g.ellipse(CX, yy, 10 * (1 - p * .5), 12 * (1 - p * .35), 0, 0, TAU); g.fill(); } }
  // ztlumená kapka je dutá: nic do ní neteče
  const D = sv(duta.x); if (D > .02 && J > .4) { g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(x, y + 8, Math.max(0, RR - 15) * D, 0, TAU); g.fill(); g.restore(); }
  const o = sv((J - .5) * 2) * (1 - D); if (o > .02) {
    c.lineCap = 'round'; c.globalAlpha = o; c.strokeStyle = 'rgba(255,255,255,.72)'; c.lineWidth = 4.2; c.beginPath(); c.arc(x, y + 8, Math.max(1, RR - 10), -2.55, -1.95); c.stroke(); c.fillStyle = 'rgba(255,255,255,.72)'; c.beginPath(); c.arc(x + (RR - 10) * Math.cos(-1.7), y + 8 + (RR - 10) * Math.sin(-1.7), 1.7, 0, TAU); c.fill();
    if (VZ.hvezdy) for (const [hx, hy, hr, hf] of HV) { c.globalAlpha = o * (.35 + .6 * Math.abs(Math.sin(cas * .9 + hf))) * (1 - sv(fajfka.x)); c.fillStyle = '#e9edff'; c.beginPath(); c.arc(x + hx * (RR - 9), y + 8 + hy * (RR - 9), hr, 0, TAU); c.fill(); } c.globalAlpha = o;
    if (fajfka.x > .03) { const t = sv(fajfka.x), a = sv(t * 2.4), b = sv(t * 1.7 - .7); c.strokeStyle = VZ.f; c.lineWidth = 6.5; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x - 15, y + 9); c.lineTo(x - 15 + 11 * a, y + 9 + 11 * a); if (b > 0) c.lineTo(x - 4 + 21 * b, y + 20 - 23 * b); c.stroke(); }
    c.globalAlpha = 1;
  }
}
function snimek(ted) {
  if (!bezi) return; const klidne = stav === 'slysi' && !mluvim && !padla && hlas < .05 && cas - klidOd > 3 && Math.abs(klid.v) < .02 && Math.abs(mx.v) + Math.abs(my.v) < 1.5 && Math.abs(houpe.v) < .02;
  // v klidu stačí pár snímků za vteřinu, vlnění je menší než jeden bod; při pohybu, řeči a práci 120
  if (klidne) setTimeout(() => requestAnimationFrame(snimek), cas - klidOd > 10 ? 95 : 25); else requestAnimationFrame(snimek); if (ted - posl < 7.5) return;
  const d = Math.min(.04, (ted - posl) / 1000); posl = ted; cas += d; tStav += d;
  hlas += (cil - hlas) * (cil > hlas ? .4 : .13); if (mluvi && hraje.length) { analyzator.getFloatTimeDomainData(vlny); let e = 0; for (const v of vlny) e += v * v; cil = sv(Math.sqrt(e / vlny.length) * 5) * .8; klidOd = cas; } else if (ztl || stav !== 'slysi') cil = 0;
  rozdel.c = stav === 'mysli' ? 1 : 0; fajfka.c = stav === 'hotovo' ? 1 : 0; duta.c = ztl && stav === 'slysi' ? 1 : 0; klid.c = stav === 'slysi' && (ztl || cas - klidOd > 9) ? .8 : 1; najed.c = nadKapkou ? 1 : 0;
  const dx = mys.x - innerWidth / 2, dy = mys.y - 45 * V * 2, dl = Math.hypot(dx, dy), bl = stav === 'pryc' ? 0 : sv(1 - (dl - 30) / 260); mx.c = dl ? dx / dl * 13 * bl : 0; my.c = dl ? dy / dl * 8 * bl : 0;
  for (let i = 0; i < 3; i++) for (const p of [kaluz, jede, rozdel, fajfka, duta, houpe, klid, najed, mx, my]) p.krok(d / 3);
  g.clearRect(0, -40, W, H + 40); c.clearRect(0, 0, W, H); kresli(d);
  if (stav === 'pryc' && kaluz.x < .006 && jede.x < .006 && tStav > .5) bezi = false;
}
function rozjed() { if (!bezi) { bezi = true; posl = performance.now(); requestAnimationFrame(snimek); } }
function nastav(s) { if (s !== stav) { stav = s; tStav = 0; } if (s === 'slysi') klidOd = cas; }

/* ---------- zvuky: kapnutí, vyrobené přímo tady ---------- */
const kap = (f, kdy, sila) => zvuk(N, f, kdy, sila);

/* ---------- text pod kapkou ---------- */
const deska = $('#deska'), textEl = $('#text'), tl = $('#tl'); let casovac, panel = false, zvoneni;
function rekni(t, { ms = 0, cast = false, dlouhy = false, tlacitka = [] } = {}) {
  clearTimeout(casovac); panel = dlouhy; textEl.textContent = t; if (dlouhy) textEl.scrollTop = 0; deska.classList.toggle('castecny', cast); deska.classList.toggle('panel', dlouhy); deska.style.top = 148 * V + 8 + 'px';
  tl.replaceChildren(...tlacitka.map(([n, f, hl]) => { const b = document.createElement('button'); b.textContent = n; b.className = hl ? 'hl' : ''; b.onclick = () => f(b); return b; })); tl.classList.toggle('je', !!tlacitka.length); deska.classList.remove('pryc'); if (ms) zmizne(ms);
}
function zmizne(ms) { clearTimeout(casovac); casovac = setTimeout(() => { if (nadDeskou || mluvi) return zmizne(mluvi ? 700 : 1500); ticho(); }, ms); }
function ticho() { tazaSe = false; clearTimeout(casovac); clearInterval(zvoneni); panel = false; deska.classList.add('pryc'); if (stav !== 'pryc' && stav !== 'nacita') nastav('slysi'); }
const cteni = t => sv(1400 + t.length * 48, 1700, 30000);
/* ---------- mluvení ---------- */
let mluvi = false, mluvId = 0, mluvText = '', posledniRec = '', reproduktor, analyzator, vlny, dalOd = 0, hraje = [], recKonec = false, tazaSe = false;
let ctuCasy = [];
function umlc() { if (ctuCasy.length) { for (const c of ctuCasy) clearTimeout(c); ctuCasy = []; E.ctu(-1); } mluvId++; E.mlc(); for (const s of hraje) { s.onended = null; try { s.stop(); } catch { } } hraje = []; dalOd = 0; recKonec = false; speechSynthesis.cancel(); mluvi = false; cil = 0; }
let naPozadani = false; // hlas je připravený, ale mlčí, dokud si o něj uživatel neřekne
function nahlas(t, vzdy, casti) { if ((!(N.hlas && (N.mluvVzdy || naPozadani)) && !vzdy) || !t) return; umlc(); mluvText = posledniRec = t; if (casti) ctuCasy = [0]; E.mluv(mluvId, t, casti); }
const domluvil = id => setTimeout(() => { if (id === mluvId) { if (ctuCasy.length) { ctuCasy = []; E.ctu(-2); } mluvi = false; cil = 0; klidOd = cas; } }, 250);
function hlasWindows(t) { const v = speechSynthesis.getVoices().find(x => /^cs/i.test(x.lang)), id = mluvId; if (!v) return domluvil(id); const u = new SpeechSynthesisUtterance(t); u.voice = v; u.lang = v.lang; u.rate = 1.05; mluvi = true; u.onend = u.onerror = () => domluvil(id); speechSynthesis.speak(u); }
async function zvukHlasu(m) {
  if (m.id !== mluvId) return; if (m.nahradni) return hlasWindows(mluvText); const id = m.id;
  if (!reproduktor) { reproduktor = new AudioContext({ latencyHint: 'interactive' }); analyzator = reproduktor.createAnalyser(); analyzator.fftSize = 512; vlny = new Float32Array(512); analyzator.connect(reproduktor.destination); } if (reproduktor.state !== 'running') await reproduktor.resume(); if (id !== mluvId) return;
  if (m.konec) recKonec = true; if (!m.pcm?.length) { if (recKonec && !hraje.length) domluvil(id); return; }
  const b = reproduktor.createBuffer(1, m.pcm.length, m.sr), s = reproduktor.createBufferSource(); b.copyToChannel(new Float32Array(m.pcm), 0); s.buffer = b; s.connect(analyzator); const od = Math.max(reproduktor.currentTime + .03, dalOd + (m.pauza || 0)); s.start(od); if (m.veta != null) ctuCasy.push(setTimeout(() => E.ctu(m.veta), Math.max(0, (od - reproduktor.currentTime) * 1000 - 40))); dalOd = od + b.duration; hraje.push(s); mluvi = true; s.onended = () => { hraje = hraje.filter(x => x !== s); if (recKonec && !hraje.length) domluvil(id); };
}
// Do řeči se dá skočit: „stop“ ji utne, „Enkauste…“ rovnou zadá další věc. Vlastní hlas z reproduktorů se jako příkaz nebere.
const holy = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(), STUJ = /^(?:stop|stacilo|staci|dost|mlc|ticho|prestan|pockej|zastav|jo dik|dik|diky|dekuju|jasne|chapu|rozumim)(?: (?:stop|staci|uz|to|mi|dik|diky|mluvit|chapu))*$/;
function skoceni(t) { const h = holy(t); if (STUJ.test(h)) return 'stop'; const v = new Set(holy(mluvText).split(' ')), s = h.split(' ').filter(x => x.length > 2), sve = s.length && s.filter(x => v.has(x)).length / s.length > .5; if (/^(?:hej |ahoj |ok )?(?:enk\w*st\w*|inkoust\w*)/.test(h) || (!sve && s.length && (!mluvi || tazaSe))) return 'prikaz'; return ''; }

/* ---------- mikrofon: pozná začátek a konec věty ---------- */
let vad, vadSlib, ramce = [], pred = [], mluvim = false, castBezi = false, castKdy = 0, castId = 0, chceMik = false, doReci = false, tichych = 0, predem = null;
const zdroj = async () => { const a = { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 }; try { return await navigator.mediaDevices.getUserMedia({ audio: N.mikrofon ? { ...a, deviceId: { exact: N.mikrofon } } : a }); } catch (e) { if (N.mikrofon) return navigator.mediaDevices.getUserMedia({ audio: a }); throw e; } };
const spoj = a => { const r = new Float32Array(a.reduce((s, x) => s + x.length, 0)); let o = 0; for (const x of a) { r.set(x, o); o += x.length; } return r; };
async function mikrofon(zap) {
  chceMik = zap;
  try {
    if (zap) {
      if (!vad) {
        ort.env.wasm.numThreads = 1;
        vadSlib ||= window.vad.MicVAD.new({ model: 'v5', baseAssetPath: '/vad/', onnxWASMBasePath: '/vad/', startOnLoad: false, getStream: zdroj, resumeStream: zdroj, positiveSpeechThreshold: .55, negativeSpeechThreshold: .38, redemptionMs: 600, preSpeechPadMs: 320, minSpeechMs: 190, submitUserSpeechOnPause: false,
          onFrameProcessed: (p, f) => { let s = 0; for (const v of f) s += v * v; if (stav === 'slysi' && !mluvi) { cil = sv((Math.sqrt(s / f.length) - .004) * 9) * (p.isSpeech > .3 ? 1 : .35); if (p.isSpeech > .5) klidOd = cas; } if (mluvim) { ramce.push(new Float32Array(f));
            // jakmile zmlkne, přepisujeme hned a nečekáme, až bude jisté, že domluvil; když pokračuje, zahodí se to
            if (p.isSpeech < .38) { if (++tichych === 8 && ramce.length > 14) { castId++; predem = E.prepis(spoj(ramce).buffer).catch(() => null); } } else { tichych = 0; predem = null; } if (tichych < 4) castecne(); } else { pred.push(new Float32Array(f)); if (pred.length > 10) pred.shift(); } },
          onSpeechStart: () => { if (!ztl) E.zacina(); doReci = mluvi; mluvim = true; tichych = 0; predem = null; ramce = pred.slice(); castKdy = performance.now() + 380; }, onVADMisfire: () => { mluvim = false; castId++; }, onSpeechEnd: async a => { if (!mluvim) return; mluvim = false; castId++; if (ztl || !chceMik) return; try { const pres = doReci || mluvi, hotove = predem, t = (hotove && await hotove) || await E.prepis(a.buffer); if (pres) { const c = t ? skoceni(t) : ''; if (!c) return; umlc(); if (c === 'stop') return ticho(); } if (t && !ztl && chceMik) { if (stav === 'slysi' && !panel) rekni(t, { ms: 2500 }); E.prikaz(t); } else if (!panel) ticho(); } catch { rekni('Tohle jsem nestihl zachytit', { ms: 2200 }); } } });
        vad = await vadSlib; if (!chceMik) return;
      }
      await vad.start(); if (!chceMik) await vad.pause();
    } else if (vad) { mluvim = false; castId++; await vad.pause(); cil = 0; }
  } catch (e) { console.error('mikrofon', e); vadSlib = null; if (zap) rekni(/NotFound/.test(e.name) ? 'Nevidím žádný mikrofon' : 'K mikrofonu se nedostanu. Zkontroluj ho ve Windows v Nastavení, Soukromí', { ms: 6000 }); }
}
// průběžný přepis, aby bylo vidět, že poslouchá
async function castecne() { const t = performance.now(); if (!gpu || castBezi || t < castKdy || stav !== 'slysi' || panel || ztl || mluvi || doReci) return; castBezi = true; const id = castId; try { const s = await E.prepis(spoj(ramce).buffer, true); if (id === castId && mluvim && s && !panel && stav === 'slysi') rekni(s, { cast: true }); } catch { } castBezi = false; castKdy = performance.now() + 280; }

/* ---------- zprávy z aplikace ---------- */
let otevrena = false;
function vyjed() { nastav('slysi'); jede.x = Math.max(jede.x, 0); jede.c = 1; jede.v += 3.2; kap(1, .16); padla = null; setTimeout(() => { if (stav !== 'pryc') padla = { t: 0 }; }, 230); }
const uvitani = p => rekni(p ? 'Poslouchám. Zkus třeba „otevři YouTube“' : 'Poslouchám', { ms: p ? 6500 : 1500 });
E.na(async m => {
  if (m.typ === 'stisk') return stisk(m.x, m.y);
  if (m.typ === 'mys') { mys.x = m.x; mys.y = m.y; zkontroluj(m.x, m.y); return; }
  if (m.typ === 'mluvit') { naPozadani = !!m.zap; return; }
  if (m.typ === 'nastaveni') { const st = N.mikrofon, mluvil = N.hlas, stale = N.mluvVzdy; N = m.N; if ((mluvil && !N.hlas) || (stale && !N.mluvVzdy)) umlc(); pouzijVzhled(); if (st !== undefined && st !== N.mikrofon && chceMik) { await mikrofon(false); await mikrofon(true); } return; }
  if (m.typ === 'ukaz') { rozjed(); otevrena = true; ztl = !m.poslouchat; zavriNabidku(); kaluz.c = 1; kaluz.v += 2; if (m.pripraveno) setTimeout(() => { if (otevrena) { vyjed(); if (m.poslouchat) uvitani(false); } }, 130); else { nastav('nacita'); jede.c = 0; setTimeout(() => { if (stav === 'nacita') rekni('Probouzím se'); }, 2200); setTimeout(() => { if (stav === 'nacita') rekni('Připravuju se na tvoji grafickou kartu. Poprvé to trvá asi minutu'); }, 7000); } if (m.poslouchat) mikrofon(true); return; }
  if (m.typ === 'pripraveno') { gpu = m.gpu; if (stav === 'nacita' && otevrena) { vyjed(); uvitani(m.poprve); } return; }
  if (m.typ === 'schovej') { otevrena = false; mys.x = mys.y = -999; nadKapkou = nadDeskou = chyta = false; mikrofon(false); umlc(); ticho(); zavriNabidku(); diktat = false; nastav('pryc'); jede.v += 2.4; setTimeout(() => { if (!otevrena) jede.c = -.1; }, 70); setTimeout(() => { if (!otevrena) { kaluz.c = 0; jede.c = 0; } }, 260); kap(.7, .1, .03); return; }
  if (m.typ === 'tuk') return kap(1.7, 0, .022);
  if (m.typ === 'vsakni') { jede.v += 1.1; houpe.v += (Math.random() - .5) * 2; return; }
  if (m.typ === 'mavni') { houpe.v += 3; kap(); return; }
  if (m.typ === 'ztlum') { ztl = m.z; nastav('slysi'); mikrofon(!m.z); kap(m.z ? .6 : 1.1, 0, .04); return rekni(m.z ? 'Neposlouchám' : 'Poslouchám', { ms: 1400 }); }
  if (m.typ === 'minutky') { minutky = m.m; return kresliMinutky(); }
  if (m.typ === 'diktat') { diktat = m.zap; return; }
  if (m.typ === 'pozadi') { if (stav === 'slysi' && !panel && !mluvim) { rekni(m.text); zmizne(2600); } return; }
  if (m.typ === 'mysli') { tazaSe = false; nastav('mysli'); return rekni(m.text || textEl.textContent || 'Přemýšlím'); }
  if (m.typ === 'dela') { nastav('dela'); return rekni(m.text); }
  if (m.typ === 'hotovo') { nastav(m.diktat || m.chyba ? 'slysi' : 'hotovo'); if (!m.diktat) kap(1.35, 0, .035); rekni(m.text, { ms: m.diktat ? 1500 : cteni(m.text) }); if (!m.diktat && !m.nemluv) nahlas(m.text); return; }
  if (m.typ === 'odpoved') { nastav('hotovo'); kap(1.35, 0, .035); setTimeout(() => { if (stav === 'hotovo') nastav('slysi'); }, 1300); const dl = m.vlozit || m.text.length > 90; rekni(m.text, { dlouhy: dl, ms: m.vlozit ? 60000 : cteni(m.text) + 1500, tlacitka: dl ? [...(m.vlozit ? [['Vložit', () => { E.vloz(m.text); ticho(); }, true]] : []), [m.vlozit ? 'Zkopírováno' : 'Kopírovat', b => { E.kopiruj(m.text); b.textContent = 'Zkopírováno'; }], ['Zavřít', () => { umlc(); ticho(); }]] : [] }); return nahlas(m.vlozit ? 'Hotovo, je to připravené. Řekni vlož.' : m.text); }
  if (m.typ === 'otazkaUkol') { tazaSe = true; nastav('slysi'); kap(.9); rekni(m.text, { ms: 600000, dlouhy: m.dlouhy || m.text.length > 150, tlacitka: [...m.moznosti.map((x, i) => [x, () => { E.prikaz(x); ticho(); }, !i]), ...(m.moznosti.length && m.moznosti.length < 4 && !m.jen ? [['Je to jedno', () => { E.prikaz('Je mi to jedno, vyber rozumně sám'); ticho(); }]] : [])] }); return nahlas(m.nahlas || m.text); }
  if (m.typ === 'otazka') { nastav('slysi'); kap(.9); return rekni(m.text, { ms: 19000, tlacitka: [['Ano', () => { E.prikaz('ano'); ticho(); }, true], ['Ne', () => { E.prikaz('ne'); ticho(); }]] }) || nahlas(m.text); }
  if (m.typ === 'zvoni') { nastav('hotovo'); houpe.v += 4; let n = 0; const z = () => { for (let i = 0; i < 3; i++) kap(1 + i * .25, i * .13, .11); houpe.v += 2.5; if (++n > 14) clearInterval(zvoneni); }; clearInterval(zvoneni); z(); zvoneni = setInterval(z, 2200); setTimeout(() => nahlas(m.text === 'Čas vypršel' || m.hlidac ? m.text : 'Připomínám: ' + m.text), 900); return rekni(m.text, { tlacitka: [['Díky, vím', ticho, true], ...m.hlidac ? [] : [['Za 5 minut znovu', () => { E.prikaz('připomeň mi za 5 minut ' + m.text); ticho(); }]]] }); }
  if (m.typ === 'hlaska') { if (stav === 'nacita' && otevrena) vyjed(); nastav('slysi'); return rekni(m.text, { ms: 9000 }); }
  if (m.typ === 'zrus') { umlc(); return ticho(); }
  if (m.typ === 'zvuk') return zvukHlasu(m);
  if (m.typ === 'cti') { if (m.zkouska) return nahlas(m.text, true); nastav('hotovo'); setTimeout(() => { if (stav === 'hotovo') nastav('slysi'); }, 1300); rekni('Čtu', { ms: 4000, tlacitka: [['Stop', () => { umlc(); ticho(); }, true]] }); return nahlas(m.text, true, m.casti); }
  if (m.typ === 'zopakuj') { if (!posledniRec) return rekni('Zatím jsem nic neříkal', { ms: 2000 }); rekni(posledniRec, { ms: cteni(posledniRec) }); return nahlas(posledniRec, true); }
  if (m.typ === 'ticho') { if (m.ai || stav === 'mysli') return ticho(); if (!panel && !mluvim) zmizne(250); }
});
function kresliMinutky() { const e = $('#minutky'); e.replaceChildren(...minutky.slice(0, 3).map(m => { const d = document.createElement('div'), s = Math.max(0, Math.round((m.kdy - Date.now()) / 1000)); d.textContent = s >= 3600 ? new Date(m.kdy).toLocaleTimeString('cs-CZ', { hour: 'numeric', minute: '2-digit' }) : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; d.title = m.text; return d; })); e.style.opacity = otevrena ? 1 : 0; }
setInterval(() => { if (minutky.length && bezi) kresliMinutky(); }, 1000);

/* ---------- myš: okno propouští kliknutí všude kromě kapky a textu ---------- */
let chyta = false, nadKapkou = false, nadDeskou = false; const nabidka = $('#nabidka'), psat = $('#psat'), pole = $('#pole');
const uvnitr = (e, x, y) => { if (e.classList.contains('pryc')) return false; const r = e.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; };
function zkontroluj(x, y) { nadKapkou = otevrena && jede.x > .6 && Math.hypot(x - innerWidth / 2, y - 88 * V) < 54 * V + 3; nadDeskou = uvnitr(deska, x, y); const z = nadKapkou || nadDeskou || uvnitr(nabidka, x, y) || uvnitr(psat, x, y); document.body.style.cursor = nadKapkou ? 'pointer' : ''; if (z !== chyta) { chyta = z; E.mys(z); } }

setInterval(() => { if (otevrena) zkontroluj(mys.x, mys.y); }, 120); // kapka nebo text se může objevit i pod nehybnou myší
let klikT; addEventListener('click', e => { if (e.isTrusted) klikni(e.clientX, e.clientY); });
function stisk(x, y) { zkontroluj(x, y); const b = document.elementFromPoint(x, y)?.closest('button'); if (b) b.click(); else klikni(x, y); }
function klikni(x, y) { zkontroluj(x, y); const e = { clientX: x, clientY: y }; if (!nadKapkou) { if (!uvnitr(nabidka, e.clientX, e.clientY)) zavriNabidku(); return; } if (!nabidka.classList.contains('pryc')) return zavriNabidku(); if (stav === 'nacita') return; if (stav === 'mysli') return E.prikaz('stop'); if (mluvi) return umlc(); if (klikT) { clearTimeout(klikT); klikT = null; return otevriPsani(); } klikT = setTimeout(() => { klikT = null; E.ztlum(!ztl); }, 230); }
addEventListener('contextmenu', e => { e.preventDefault(); zkontroluj(e.clientX, e.clientY); if (nadKapkou) nabidka.classList.contains('pryc') ? otevriNabidku() : zavriNabidku(); });
function otevriNabidku() { ticho(); const zk = (N.zkratka || '').replace('Control', 'Ctrl').replace('Space', 'Mezerník').replace(/\+/g, ' '); nabidka.style.top = 148 * V + 8 + 'px'; nabidka.replaceChildren(...[[ztl ? 'Poslouchat' : 'Neposlouchat', 'klik', () => E.ztlum(!ztl)], ['Napsat příkaz', 'dvojklik', otevriPsani], ['Poznámky', '', () => E.poznamky()], ['Nastavení', '', () => E.okno('nastaveni')], ['Schovat', zk, () => E.schovej()], ['Ukončit', '', () => E.konec()]].map(([n, p, f]) => { const b = document.createElement('button'), s = document.createElement('span'); b.textContent = n; s.textContent = p; b.append(s); b.setAttribute('role', 'menuitem'); b.onclick = ev => { ev.stopPropagation(); zavriNabidku(); f(); }; return b; })); nabidka.classList.remove('pryc'); }
function zavriNabidku() { nabidka.classList.add('pryc'); if (!psat.classList.contains('pryc')) zavriPsani(); }
function otevriPsani() { ticho(); psat.style.top = 148 * V + 8 + 'px'; psat.classList.remove('pryc'); E.fokus(true); setTimeout(() => pole.focus(), 60); }
function zavriPsani() { psat.classList.add('pryc'); pole.value = ''; pole.blur(); E.fokus(false); }
psat.onsubmit = e => { e.preventDefault(); const t = pole.value.trim(); zavriPsani(); if (t) { rekni(t, { ms: 2500 }); setTimeout(() => E.prikaz(t), 180); } }; pole.onkeydown = e => { if (e.key === 'Escape') zavriPsani(); };
E.nastaveni().then(n => { if (n) N = n; pouzijVzhled(); });
