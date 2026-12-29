// Oddělený proces s hlasem. Dostane text, vrací zvuk po větách, takže začne mluvit dřív, než má hotový celý odstavec.
const { Tts } = require('./tts'), { vyslov } = require('./vyslov'); const P = process.parentPort; const RODIC = process.ppid; setInterval(() => { try { process.kill(RODIC, 0); } catch { process.exit(); } }, 15000).unref?.(); /* když hlavní program spadne, nenechat za sebou plnou paměť */ let tts, gpu = true, kolo = 0, ctuVetu = 0; const pamet = new Map();
async function nacti() {
  const t0 = Date.now(), M = process.argv[2]; if (process.env.ENKAUST_HLAS !== 'cpu') try { tts = await new Tts(M).nacti(4, true); const z = await tts.rekni('Dobrý den, tohle je zkouška.', 'F1', 1, 3); if (!z.length || z.some(x => !Number.isFinite(x))) throw new Error('nesmyslný zvuk'); await tts.rekni('Ano.', 'F1', 1, 2); } catch (e) { P.postMessage({ log: 'hlas na grafice nejde: ' + e.message.slice(0, 160) }); tts = null; }
  if (!tts) { gpu = false; tts = await new Tts(M).nacti(Math.min(6, Math.max(2, require('node:os').cpus().length >> 1))); } P.postMessage({ log: `hlas připravený ${gpu ? 'na grafice' : 'na procesoru'} za ${Date.now() - t0} ms` });
}
// kousky po větách; první je krátký, aby odpověď začala co nejdřív
function kousky(text) {
  // Švy patří jen tam, kde se člověk nadechne. Na grafice trvá krátký i dlouhý kousek stejně, tak se věta nekrájí vůbec, dokud se vejde.
  const v = [], M = 150; for (let s of text.split(/(?<=[.!?…])\s+/)) { const prvni = () => !v.length && !gpu ? 90 : M; while (s.length > prvni()) { const m = prvni(); let i = -1; for (const z of ['; ', ': ', ', ', ' protože ', ' takže ', ' ale ', ' nebo ', ' a ', ' ']) { i = s.lastIndexOf(z, m); if (i > m * .35) { i += /^[;:,]/.test(z) ? 1 : 0; break; } } if (i <= 24) break; v.push(s.slice(0, i).trim()); s = s.slice(i).trim(); } if (s) { if (v.length > 1 && /[.!?…]$/.test(v.at(-1)) && v.at(-1).length + s.length < 120 || v.length === 1 && v[0].length < 22) v[v.length - 1] += ' ' + s; else v.push(s); } } return v;
}
// uřízne ticho na krajích a kraje zjemní, aby navazování nelupalo a pauzy byly pořád stejné
function orizni(x, sr) { let a = 0, b = x.length - 1; while (a < b && Math.abs(x[a]) < .006) a++; while (b > a && Math.abs(x[b]) < .006) b--; a = Math.max(0, a - Math.round(sr * .025)); b = Math.min(x.length, b + Math.round(sr * .07)); const v = Float32Array.from(x.subarray(a, b)), f = Math.min(Math.round(sr * .012), v.length >> 2); for (let i = 0; i < f; i++) { v[i] *= i / f; v[v.length - 1 - i] *= i / f; } return v; }
const prvni = nacti();
P.on('message', async ({ data: m }) => {
  if (m.ix != null) { ctuVetu = m.ix; return; } const k = ++kolo; if (m.stop) return; ctuVetu = 0; try {
    await prvni; const kde = [], casti = m.casti ? m.casti.flatMap((s, q) => kousky(vyslov(s)).map(x => (kde.push(q), x))) : kousky(vyslov(m.text)); for (const [i, c] of casti.entries()) {
      while (m.casti && k === kolo && kde[i] > ctuVetu + 5) await new Promise(r => setTimeout(r, 120)); /* u dlouhého čtení se nechystá celá stránka dopředu */ if (k !== kolo) return; const klic = m.hlas + m.rychlost + c; let pcm = pamet.get(klic); const t0 = Date.now(); if (!pcm) { pcm = orizni(await tts.rekni(c, m.hlas, m.rychlost, gpu ? 16 : 7), tts.sr); if (c.length < 60) { pamet.set(klic, pcm); if (pamet.size > 40) pamet.delete(pamet.keys().next().value); } } if (k !== kolo) return;
      if (!i) P.postMessage({ log: `hlas: první kousek za ${Date.now() - t0} ms, ${c.length} znaků` }); P.postMessage({ id: m.id, veta: m.casti ? kde[i] : undefined, pcm, sr: tts.sr, pauza: i ? /[.!?…]$/.test(casti[i - 1]) ? .24 : /[,;:]$/.test(casti[i - 1]) ? .08 : .01 : 0, konec: i === casti.length - 1 });
    } if (!casti.length) P.postMessage({ id: m.id, konec: true });
  } catch (e) { P.postMessage({ id: m.id, nahradni: true, log: 'hlas selhal: ' + e.message }); }
});
module.exports = { kousky };
