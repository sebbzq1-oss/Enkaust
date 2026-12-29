// Opravy přeslechů: „Otvři Allzu“ -> „Otevři Alzu“. Mění jen slova, u kterých je jasné, co mělo být řečeno.
const bezH = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), slep = s => s.replace(/(.)\1+/g, '$1');
function vzd(a, b) { const d = [...Array(a.length + 1)].map((_, i) => [i, ...Array(b.length).fill(0)]); for (let j = 0; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) { d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] !== b[j - 1])); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1); } return d[a.length][b.length]; }
const SLOV = ['otevři', 'zavři', 'najdi', 'spusť', 'pusť', 'vyhledej', 'napiš', 'ukaž', 'přepni', 'zapni', 'vypni', 'připomeň', 'naplánuj', 'porovnej', 'klikni', 'zesil', 'ztiš', 'přelož', 'minimalizuj', 'maximalizuj', 'zapiš'].map(s => [s, bezH(s)]);
// nejbližší sloveso; skutečná česká slova jako „najdu“ nebo „otevřít“ nechává být
function sloveso(w) { const n = bezH(w); if (n.length < 4 || SLOV.some(x => x[1] === n) || /(?:u|e|it|at|out|a|o|y)$/.test(n)) return null; const k = SLOV.map(([s, b]) => ({ s, d: vzd(slep(n), slep(b)), b })).filter(x => x.b[0] === n[0] && x.d <= (x.b.length > 5 ? 2 : 1)).sort((a, b) => a.d - b.d); return k.length && (k.length === 1 || k[0].d < k[1].d) ? k[0].s : null; }
function slovesa(t) {
  const vel = (s, w) => /^\p{Lu}/u.test(w) ? s[0].toUpperCase() + s.slice(1) : s;
  t = t.replace(/^((?:[\p{L}]+,\s*)?)(\p{L}{2,4}) (\p{L}{2,5})(?=\s)/u, (m, a, x, y) => { const s = SLOV.find(z => z[1] === bezH(x + y)); return s ? a + vel(s[0], x) : m; }); // „Za vři“
  return t.replace(/(^|,\s*|\s(?:a|pak|potom)\s+)(\p{L}{4,12})(?=\s)/gu, (m, a, w) => { const s = sloveso(w); return s ? a + vel(s, w) : m; });
}
// nejpodobnější jméno ze seznamu [[klíč, [tvary]]], nebo null
function jmeno(co, seznam) { const n = slep(bezH(co).replace(/[^a-z0-9]/g, '')); if (n.length < 4) return null; let v = null; for (const [k, tvary] of seznam) for (const t of tvary) { const b = slep(bezH(t).replace(/[^a-z0-9]/g, '')); if (b.length < 4 || Math.abs(b.length - n.length) > 2) continue; const d = vzd(n, b), max = b.length > 7 ? 2 : 1; if (d <= max && (b[0] === n[0] || (b.length > 5 && d === 1)) && (!v || d < v.d)) v = { k, d }; } return v?.k ?? null; }
module.exports = { slovesa, sloveso, jmeno, vzd };
