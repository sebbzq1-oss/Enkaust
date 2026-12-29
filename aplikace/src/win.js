// Přímé volání Windows: klávesy, psaní, okna. Bez dalších programů, takže reaguje hned.
const koffi = require('koffi');
const u = koffi.load('user32.dll'), k = koffi.load('kernel32.dll'), dwm = koffi.load('dwmapi.dll');
const INPUT = koffi.struct('INPUT', { type: 'uint32', p0: 'uint32', wVk: 'uint16', wScan: 'uint16', dwFlags: 'uint32', time: 'uint32', p1: 'uint32', extra: 'uint64', p2: 'uint64' });
const SendInput = u.func('uint32 __stdcall SendInput(uint32 n, INPUT *p, int cb)');
const GetForegroundWindow = u.func('intptr __stdcall GetForegroundWindow()');
const SetForegroundWindow = u.func('bool __stdcall SetForegroundWindow(intptr h)');
const ShowWindow = u.func('bool __stdcall ShowWindow(intptr h, int c)');
const GetWindow = u.func('intptr __stdcall GetWindow(intptr h, uint32 c)');
const IsIconic = u.func('bool __stdcall IsIconic(intptr h)');
const IsWindowVisible = u.func('bool __stdcall IsWindowVisible(intptr h)');
const GetWindowTextW = u.func('int __stdcall GetWindowTextW(intptr h, _Out_ uint16 *b, int n)');
const GetClassNameW = u.func('int __stdcall GetClassNameW(intptr h, _Out_ uint16 *b, int n)');
const GetPid = u.func('uint32 __stdcall GetWindowThreadProcessId(intptr h, _Out_ uint32 *p)');
const PostMessageW = u.func('bool __stdcall PostMessageW(intptr h, uint32 m, uintptr w, intptr l)');
const GetAsyncKeyState = u.func('int16 __stdcall GetAsyncKeyState(int k)');
const GetClipSeq = u.func('uint32 __stdcall GetClipboardSequenceNumber()');
const LockWorkStation = u.func('bool __stdcall LockWorkStation()');
const RECT = koffi.struct('RECT', { l: 'int32', t: 'int32', r: 'int32', b: 'int32' });
const SetWindowPos = u.func('bool __stdcall SetWindowPos(intptr h, intptr za, int x, int y, int w, int v, uint32 f)');
const LASTINPUT = koffi.struct('LASTINPUT', { cb: 'uint32', t: 'uint32' }); const GetLastInputInfo = u.func('bool __stdcall GetLastInputInfo(_Inout_ LASTINPUT *p)');
const GetWindowRect = u.func('bool __stdcall GetWindowRect(intptr h, _Out_ RECT *r)');
const FindWindowW = u.func('intptr __stdcall FindWindowW(str16 a, str16 b)');
const EnumCb = koffi.proto('bool __stdcall EnumCb(intptr h, intptr l)');
const EnumWindows = u.func('bool __stdcall EnumWindows(EnumCb *cb, intptr l)');
const OpenProcess = k.func('intptr __stdcall OpenProcess(uint32 a, bool i, uint32 p)');
const CloseHandle = k.func('bool __stdcall CloseHandle(intptr h)');
const QueryName = k.func('bool __stdcall QueryFullProcessImageNameW(intptr h, uint32 f, _Out_ uint16 *b, _Inout_ uint32 *n)');
const DwmGet = dwm.func('int __stdcall DwmGetWindowAttribute(intptr h, uint32 a, _Out_ uint32 *v, uint32 n)');

const PAMET = koffi.struct('PAMET', { cb: 'uint32', zatez: 'uint32', ram: 'uint64', ramVolna: 'uint64', celkem: 'uint64', volno: 'uint64', v1: 'uint64', v2: 'uint64', v3: 'uint64' }); const GlobalMemoryStatusEx = k.func('bool __stdcall GlobalMemoryStatusEx(_Inout_ PAMET *p)');
// Kolik MB drží na grafice všechny programy dohromady. Vulkan cizí programy nevidí, Windows ano, a to u každé značky grafiky.
let pdh; const grafikaObsazeno = () => { try {
  pdh ||= (() => { const l = koffi.load('pdh.dll'); return { otevri: l.func('uint32 __stdcall PdhOpenQueryW(str16 a, uintptr b, _Out_ intptr *q)'), pridej: l.func('uint32 __stdcall PdhAddEnglishCounterW(intptr q, str16 c, uintptr b, _Out_ intptr *p)'), sber: l.func('uint32 __stdcall PdhCollectQueryData(intptr q)'), pole: l.func('uint32 __stdcall PdhGetFormattedCounterArrayW(intptr p, uint32 f, _Inout_ uint32 *v, _Inout_ uint32 *n, _Out_ uint8 *b)'), zavri: l.func('uint32 __stdcall PdhCloseQuery(intptr q)') }; })();
  const q = [0], c = [0]; if (pdh.otevri(null, 0, q)) return 0; try { if (pdh.pridej(q[0], '\\GPU Adapter Memory(*)\\Dedicated Usage', 0, c) || pdh.sber(q[0])) return 0; const v = [0], n = [0]; pdh.pole(c[0], 0x400, v, n, null); if (!v[0]) return 0; const b = Buffer.alloc(v[0]); if (pdh.pole(c[0], 0x400, v, n, b)) return 0; let m = 0; for (let i = 0; i < n[0]; i++) m = Math.max(m, Number(b.readBigInt64LE(i * 24 + 16))); return Math.round(m / 1048576); } finally { pdh.zavri(q[0]); }
} catch { return 0; } };
// kolečko myši přímo do okna; myš uživatele se nepohne a okno nemusí být vpředu
const BOD = koffi.struct('BOD', { x: 'int32', y: 'int32' }), ScreenToClient = u.func('bool __stdcall ScreenToClient(intptr h, _Inout_ BOD *p)'), ChildAt = u.func('intptr __stdcall ChildWindowFromPointEx(intptr h, BOD p, uint32 f)');
function kolecko(h, smer, dilek = 120) { h = Number(h); const r = {}; if (!GetWindowRect(h, r)) return false; const x = Math.round((r.l + r.r) / 2), y = Math.round(r.t + (r.b - r.t) * .6); let c = h; if (!/^Chrome_WidgetWin/.test(info(h).trida)) for (let i = 0; i < 12; i++) { const p = { x, y }; ScreenToClient(c, p); const d = Number(ChildAt(c, p, 1)); if (!d || d === c) break; c = d; } return PostMessageW(c, 0x20A, ((smer * dilek & 0xffff) << 16) >>> 0, ((y & 0xffff) << 16 | x & 0xffff) | 0); }
// kolik MB paměti můžou programy ještě dostat, i se stránkovacím souborem
const pametVolna = () => { try { const p = { cb: koffi.sizeof(PAMET) }; return GlobalMemoryStatusEx(p) ? Math.round(Number(p.volno) / 1048576) : 1e6; } catch { return 1e6; } };
const VK = { ctrl: 0x11, shift: 0x10, alt: 0x12, win: 0x5B, enter: 13, esc: 27, tab: 9, delete: 46, backspace: 8, left: 37, up: 38, right: 39, down: 40, home: 36, end: 35, pageup: 33, pagedown: 34, plus: 0xBB, minus: 0xBD, '.': 0xBE, mute: 0xAD, voldown: 0xAE, volup: 0xAF, next: 0xB0, prev: 0xB1, play: 0xB3 };
for (let i = 1; i < 13; i++) VK['f' + i] = 0x6F + i;
const vk = x => VK[x] ?? x.toUpperCase().charCodeAt(0);
const ROZS = new Set([37, 38, 39, 40, 36, 35, 33, 34, 46, 0x5B, 0xAD, 0xAE, 0xAF, 0xB0, 0xB1, 0xB3]);
const ev = (v, dolu, scan = 0, uni = false) => ({ type: 1, p0: 0, wVk: uni ? 0 : v, wScan: scan, dwFlags: (dolu ? 0 : 2) | (uni ? 4 : 0) | (!uni && ROZS.has(v) ? 1 : 0), time: 0, p1: 0, extra: 0, p2: 0 });
let svujKdy = 0; const posli = a => { if (process.env.ENKAUST_PLOCHA === '1') return 0; // zkouška na oddělené ploše nesmí mačkat klávesy
  svujKdy = Date.now(); return SendInput(a.length, a, koffi.sizeof(INPUT)); };
const spi = ms => new Promise(r => setTimeout(r, ms));

// počká, až uživatel pustí klávesy vlastní zkratky, jinak by se smíchaly s naší
async function pockejNaKlavesy() { for (let i = 0; i < 40; i++) { if (![0x10, 0x11, 0x12, 0x5B, 0x5C].some(x => GetAsyncKeyState(x) & 0x8000)) return; await spi(20); } }
async function klavesa(zkr) { await pockejNaKlavesy(); const c = zkr.split('+').map(vk); posli([...c.map(x => ev(x, true)), ...c.reverse().map(x => ev(x, false))]); }
async function pis(text) {
  await pockejNaKlavesy();
  const z = text.replace(/\r\n/g, '\n');
  // celý kus jde do Windows najednou, takže se do něj uživatelovo psaní nemůže zamíchat
  for (let i = 0; i < z.length; i += 600) {
    const a = []; for (const j of z.slice(i, i + 600).split('')) { if (j === '\n') a.push(ev(13, true), ev(13, false)); else { const c = j.charCodeAt(0); a.push(ev(0, true, c, true), ev(0, false, c, true)); } }
    posli(a); await spi(8);
  }
}
const txt = (f, h, n = 512) => { const b = new Uint16Array(n); const d = f(h, b, n); return String.fromCharCode(...b.subarray(0, Math.max(0, d))); };
function proces(h) {
  const p = [0]; GetPid(h, p); const o = OpenProcess(0x1000, false, p[0]); let cesta = '';
  if (o) { const b = new Uint16Array(1024), n = [1024]; if (QueryName(o, 0, b, n)) cesta = String.fromCharCode(...b.subarray(0, n[0])); CloseHandle(o); }
  return { pid: p[0], cesta, exe: cesta.split('\\').pop().replace(/\.exe$/i, '') };
}
function info(h) { return { h, titulek: txt(GetWindowTextW, h), trida: txt(GetClassNameW, h, 128), ...proces(h) }; }
const PLOCHA = new Set(['Progman', 'WorkerW', 'Shell_TrayWnd', 'Shell_SecondaryTrayWnd']);
function aktivni() { const h = GetForegroundWindow(); if (!h) return null; const i = info(h); i.plocha = PLOCHA.has(i.trida); i.nase = i.pid === process.pid; return i; }
function okna() { return vsechnaOkna().filter(x => !(x.trida === 'Chrome_WidgetWin_1' && GetWindow(x.h, 4))); } // bubliny Chromu („Obnovit stránky?“) patří jinému oknu, nejsou to okna prohlížeče
function vsechnaOkna() {
  const v = []; const cb = koffi.register(h => { v.push(h); return true; }, koffi.pointer(EnumCb));
  try { EnumWindows(cb, 0); } finally { koffi.unregister(cb); }
  return v.filter(h => { if (!IsWindowVisible(h)) return false; const c = [0]; DwmGet(h, 14, c, 4); return !c[0]; }).map(info).filter(i => i.titulek && !PLOCHA.has(i.trida) && i.pid !== process.pid && !/^(TextInputHost|ShellExperienceHost)$/i.test(i.exe));
}
// prázdná klávesa 0xE8 dá právo přepnout okno a na rozdíl od Altu neotevře v programech nabídku
function dopredu(h) { posli([ev(0xE8, true), ev(0xE8, false)]); if (IsIconic(h)) ShowWindow(h, 9); const ok = SetForegroundWindow(h); if (!ok) try { fce('nahoru', 'user32.dll', 'bool __stdcall SetWindowPos(intptr h, intptr po, int x, int y, int w, int v, uint32 f)')(h, 0, 0, 0, 0, 0, 0x13); } catch { } /* Windows přepnutí odmítly: okno aspoň zvednout nad ostatní, bez přebrání klávesnice */ return ok; }
// vytáhne okno nad ostatní, ale klávesnici nechá tam, kde je
function nahoru(h) { if (IsIconic(h)) ShowWindow(h, 4); SetWindowPos(h, -1, 0, 0, 0, 0, 0x13); SetWindowPos(h, -2, 0, 0, 0, 0, 0x13); }
// Přepnul okno sám uživatel? Pak mu do toho nemluvíme.
const uzivatelPrepina = () => [1, 2, 0x12, 0x5B, 0x5C].some(x => GetAsyncKeyState(x) & 0x8001);
// Provede věc, při které si cizí okno bere klávesnici, a hned ji vrátí tam, kde uživatel píše. Vrací dobu výpadku v ms.
async function vratKlavesnici(f, ms = 400) {
  const h = GetForegroundWindow(); uzivatelPrepina(); let bezi = true, pryc = 0;
  const hlidka = (async () => { let konec = Infinity; for (; ;) { const t = performance.now(); if (!bezi && konec === Infinity) konec = t + ms; if (t > konec) return; const a = GetForegroundWindow(); if (uzivatelPrepina() || IsIconic(h) || !IsWindowVisible(h)) return; if (h && a && a !== h) { dopredu(h); pryc += performance.now() - t; } if (bezi || t < konec - ms + 1500) await new Promise(r => setImmediate(r)); else await spi(1); } })();
  try { await f(); } finally { bezi = false; } await hlidka; return Math.round(pryc * 10) / 10;
}
const schovejOkno = koffi.load('user32.dll').func('bool __stdcall ShowWindowAsync(intptr h, int c)');
// hra, film nebo prezentace přes celou obrazovku: do té se nesmí nic otevřít
const StavOznameni = koffi.load('shell32.dll').func('int __stdcall SHQueryUserNotificationState(_Out_ int *s)');
function pres() { try { const s = [0]; return StavOznameni(s) === 0 && s[0] >= 2 && s[0] <= 4; } catch { return false; } }
// zkratka přímo do daného okna; na zkušební ploše, kam klávesnice nedosáhne, ji dostane jako zprávu
async function klavesaDo(h, zkr) { if (process.env.ENKAUST_PLOCHA === '1') { const v = vk(zkr.split('+').pop()); PostMessageW(h, 0x100, v, 1); PostMessageW(h, 0x101, v, 0xC0000001 | 0); return; } if (h && GetForegroundWindow() !== h) { dopredu(h); await spi(80); } return klavesa(zkr); }
const jeOkno = koffi.load('user32.dll').func('bool __stdcall IsWindow(intptr h)');
// Pomocné programy (mozek, poslech, hlas, ruka) patří do společné úlohy Windows: když Enkaust jakkoliv skončí, i pádem, Windows je hned ukončí a uvolní jejich paměť.
let uloha = null; const sRodicem = pid => { if (!pid) return false; try {
  const F = sRodicem.f ||= { cj: k.func('intptr __stdcall CreateJobObjectW(void *a, void *n)'), sj: k.func('bool __stdcall SetInformationJobObject(intptr h, int c, void *i, uint32 l)'), aj: k.func('bool __stdcall AssignProcessToJobObject(intptr j, intptr p)'), op: k.func('intptr __stdcall OpenProcess(uint32 a, bool i, uint32 pid)'), ch: k.func('bool __stdcall CloseHandle(intptr h)') };
  if (!uloha) { uloha = F.cj(null, null); const b = Buffer.alloc(144); b.writeUInt32LE(0x2000 | 0x1000, 16); if (!uloha || !F.sj(uloha, 9, b, 144)) { uloha = null; return false; } } const h = F.op(0x0101, false, pid); if (!h) return false; const ok = F.aj(uloha, h); F.ch(h); return ok; } catch { return false; } };
// barva bodu pod myší a jestli si program přeje, aby se kopie nikam neukládala (správci hesel)
const barvaPodMysi = () => { const g = barvaPodMysi.g ||= koffi.load('gdi32.dll').func('uint32 __stdcall GetPixel(intptr dc, int x, int y)'), d = barvaPodMysi.d ||= u.func('intptr __stdcall GetDC(intptr h)'), z = barvaPodMysi.z ||= u.func('int __stdcall ReleaseDC(intptr h, intptr dc)'), c = barvaPodMysi.c ||= u.func('bool __stdcall GetCursorPos(_Out_ int32 *p)'); const p = new Int32Array(2); c(p); const dc = d(0), v = g(dc, p[0], p[1]); z(0, dc); return v === 0xffffffff ? null : { r: v & 255, g: v >> 8 & 255, b: v >> 16 & 255, x: p[0], y: p[1] }; };
const schrankaTajna = () => { const rf = schrankaTajna.r ||= u.func('uint32 __stdcall RegisterClipboardFormatW(str16 n)'), je = schrankaTajna.j ||= u.func('bool __stdcall IsClipboardFormatAvailable(uint32 f)'); return je(rf('ExcludeClipboardContentFromMonitorProcessing')) || je(rf('Clipboard Viewer Ignore')) || je(rf('KeePass')); };
const FL = {}, fce = (jm, dll, sig) => FL[jm] ||= koffi.load(dll).func(sig);
const kos = () => { const b = Buffer.alloc(24); b.writeUInt32LE(24, 0); fce('kos', 'shell32.dll', 'int __stdcall SHQueryRecycleBinW(str16 r, void *i)')(null, b); return { b: Number(b.readBigInt64LE(8)), kolik: Number(b.readBigInt64LE(16)) }; }, vysypKos = () => fce('vysyp', 'shell32.dll', 'int __stdcall SHEmptyRecycleBinW(intptr h, str16 r, uint32 f)')(0, null, 7);
const zhasni = () => fce('zpr', 'user32.dll', 'bool __stdcall PostMessageW(intptr h, uint32 m, intptr w, intptr l)')(0xffff, 0x112, 0xF170, 2), navrch = (h, zap) => fce('pos', 'user32.dll', 'bool __stdcall SetWindowPos(intptr h, intptr po, int x, int y, int cx, int cy, uint32 f)')(h, zap ? -1 : -2, 0, 0, 0, 0, 0x13), jeMax = h => fce('zoom', 'user32.dll', 'bool __stdcall IsZoomed(intptr h)')(h);
// okraje, které je u okna opravdu vidět (bez neviditelného rámečku, kterým by na snímku prosvítalo pozadí)
const DwmRam = dwm.func('int __stdcall DwmGetWindowAttribute(intptr h, uint32 a, _Out_ int32 *v, uint32 n)');
module.exports = { viditelny: h => { const r = new Int32Array(4); try { if (DwmRam(h, 9, r, 16) || r[2] <= r[0]) return null; } catch { return null; } return { x: r[0], y: r[1], w: r[2] - r[0], h: r[3] - r[1] }; }, visi: h => { try { return !!fce('visi', 'user32.dll', 'bool __stdcall IsHungAppWindow(intptr h)')(h); } catch { return false; } }, ukonci: h => { const o = okna().find(x => String(x.h) === String(h)); if (o?.pid) try { process.kill(o.pid); } catch { } }, kdeMys: () => { const f = fce('kurz', 'user32.dll', 'bool __stdcall GetCursorPos(_Out_ int32 *p)'), p = new Int32Array(2); f(p); return { x: p[0], y: p[1] }; }, mysDole: () => (GetAsyncKeyState(1) & 0x8000) !== 0, kos, vysypKos, zhasni, navrch, jeMax, sRodicem, barvaPodMysi, schrankaTajna, grafikaObsazeno, kolecko, pametVolna, klavesaDo, zije: h => jeOkno(h) && IsWindowVisible(h), umisti: (h, x, y, w, v) => { ShowWindow(h, 9); return SetWindowPos(h, 0, Math.round(x), Math.round(y), Math.round(w), Math.round(v), 0x14); }, pres, dolu: h => schovejOkno(Number(h), 7), prepina: () => uzivatelPrepina(), vratKlavesnici, nahoru, prikazOkna: (h, c) => PostMessageW(h, 0x319, h, c << 16), svujVstup: () => svujKdy, tlacitko: () => !!((GetAsyncKeyState(1) | GetAsyncKeyState(2)) & 0x8000), posliKlavesu: (h, v) => { PostMessageW(h, 0x100, v, 0x1C0001); PostMessageW(h, 0x101, v, 0xC01C0001 | 0); }, posledniVstup: () => { const p = { cb: 8, t: 0 }; GetLastInputInfo(p); return p.t; }, ramec: h => { const r = {}; return GetWindowRect(h, r) ? { x: r.l, y: r.t, w: r.r - r.l, h: r.b - r.t } : null; }, lista: () => FindWindowW('Shell_TrayWnd', null), mala: h => IsIconic(h), schrankaCislo: () => GetClipSeq(), klavesa, pis, aktivni, okna, dopredu, spi, zavri: h => PostMessageW(h, 0x10, 0, 0), min: h => ShowWindow(h, 6), max: h => ShowWindow(h, 3), zamkni: () => LockWorkStation(),
  media: async x => posli([ev(VK[x], true), ev(VK[x], false)]),
  hlasitost: async ({ na, o }) => { const kr = (x, n) => { const a = []; for (let i = 0; i < n; i++) a.push(ev(VK[x], true), ev(VK[x], false)); if (a.length) posli(a); }; if (na != null) { kr('voldown', 50); await spi(60); kr('volup', Math.round(na / 2)); } else kr(o > 0 ? 'volup' : 'voldown', Math.round(Math.abs(o) / 2)); } };
