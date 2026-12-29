// Co program opravdu udělal po posledních větách. Na „co jsi udělal“ odpovídá odsud, ne z domněnek mozku.
let V = [];
const nova = text => { V.push({ text: String(text || '').trim(), kroky: [], vysledek: '' }); if (V.length > 6) V.shift(); };
const krok = co => { const p = V.at(-1); if (p && co && p.kroky.length < 12) p.kroky.push(String(co)); };
const vysledek = t => { const p = V.at(-1); if (p && t) p.vysledek = String(t).replace(/\s+/g, ' ').slice(0, 140); };
function popis() {
  const p = V.at(-1); if (!p) return 'Zatím nic, ještě jsi mi nic neřekl';
  const veta = p.text.replace(/[.\s]+$/, ''); if (!p.kroky.length) return { dlouhe: `Slyšel jsem „${veta}“. ${p.vysledek ? `Výsledek: ${p.vysledek.replace(/[.\s]+$/, '')}.` : 'Nic jsem neudělal.'}` }; const co = p.kroky.slice(-5).join(', potom ');
  return { dlouhe: `Slyšel jsem „${veta}“ a udělal jsem: ${co}. Když to bylo špatně, řekni „to jsem nechtěl“.` };
}
const veta = () => V.at(-1)?.text || '';
module.exports = { veta, nova, krok, vysledek, popis, _smaz: () => { V = []; } };
