// Pevné zákazy, o kterých mozek nerozhoduje: co uživatel neřekl, to se nezavře.
const ZAVRE = /^(?:zavrit|zavri|close|ukoncit|exit|quit|konec|minimalizovat|minimize|maximalizovat|maximize|obnovit(?: dolu)?|restore(?: down)?)(?=$|[^a-z])|\b(?:zavrit|close) (?:\w+ )?(?:kartu|karty|zalozk\w*|okno|okna|panel|tabs?|window|pane|aplikaci|app|others?|ostatni)\b|\b(?:kill|terminate|end) (?:task|terminal|process)\b/;
const OKNO = /kart[uy]|zalozk|okn[oa]|\btabs?\b|window|\bpane\b|aplikac|\bapp\b/;
const CHCE = /\b(?:zavri|zavrit|zavir|uzavri|ukonc|vypni|close|exit|quit|skryj|schovej|pryc|minimaliz|maximaliz|zvets|zmens|odklid|kriz[eko]|zrus|konec|obnov)/;
const TERMINAL = /^(?:powershell|pwsh|cmd|windowsterminal|conhost|openconsole|wt|regedit|mmc)$/i, OTERM = /\b(?:terminal\w*|prikazov\w*|konzol\w*|powershell\w*|cmd|claude\w*|kart[auy]?|zalozk\w*)\b/;
// vrátí důvod, proč se na prvek kliknout nesmí, jinak prázdno. ramec = poloha okna
function zakaz(jm, e, prani, bez, { exe = '', ramec = null, web = false } = {}) {
  const n = bez(jm || '').replace(/\s+/g, ' ').trim(), p = bez(prani || '');
  if (TERMINAL.test(exe) && !OTERM.test(p)) return 'v příkazové řádce se nekliká, uživatel myslel něco jiného';
  if (!ZAVRE.test(n) || CHCE.test(p)) return '';
  if (/^(?:kill|terminate|end) /.test(n)) return 'o ukončení uživatel nežádal, tohle tlačítko nech být';
  // křížek u okénka uprostřed stránky nebo programu zavřít smí, lištu okna a karty nikdy
  if (OKNO.test(n) || !e || !ramec) return 'o zavření uživatel nežádal, tohle tlačítko nech být';
  return e.y - ramec.y < (web ? 130 : 60) ? 'o zavření uživatel nežádal, tohle tlačítko nech být' : '';
}
const ZKRATKY = /^(?:alt\+f4|ctrl\+(?:shift\+)?w|ctrl\+f4|ctrl\+(?:shift\+)?q|ctrl\+shift\+d|alt\+space|win\+(?:m|d|down|dolu))$/;
const zakazKlavesy = (z, prani, bez) => ZKRATKY.test(z) && !CHCE.test(bez(prani || '')) ? 'o zavření uživatel nežádal' : '';
const KE_STRANCE = /^(?:(?:a|tak|ted|no|prosim|hele|potom|pak) )*(?:klik|klepn|zmackn|stiskn|rozklikn|tukn|otevri|najdi|serad|vyber|zvol|popojed|sjed|vyjed|scroll|srol|posun|dej|pridej|vypln|zaskrtn|odskrtn|jdi|bez|vrat|zpatky|zpet|prejdi|smaz|zavri|zvets|zmens|pust|prehraj|dolu|nahoru|co jsi)/;
const WEB = /^(?:chrome|msedge|brave|opera|vivaldi)$/i;
// vepředu je příkazová řádka, ale věta patří stránce: vrátí okno prohlížeče, které je vidět
const zaRadkou = (n, w, okna) => w && TERMINAL.test(w.exe) && !OTERM.test(n) && KE_STRANCE.test(n) ? okna.find(o => WEB.test(o.exe) && o.trida === 'Chrome_WidgetWin_1') || null : null;
// „dole“, „vlevo nahoře“: s rezervou, lidé to říkají zhruba. Vrátí slovo, které nesedí
function jinde(e, r, n) { if (!r || !(r.w > 0) || !(e.w > 0)) return ''; const x = (e.x + e.w / 2 - r.x) / r.w, y = (e.y + e.h / 2 - r.y) / r.h; for (const [re, sedi, jm] of [[/\b(?:dole|dolu)\b/, y > .4, 'dole'], [/\bnahore\b/, y < .6, 'nahoře'], [/\b(?:vlevo|nalevo)\b/, x < .6, 'vlevo'], [/\b(?:vpravo|napravo)\b/, x > .4, 'vpravo']]) if (re.test(n) && !sedi) return jm; return ''; }
module.exports = { jinde, zaRadkou, zakaz, zakazKlavesy, TERMINAL, OTERM };
