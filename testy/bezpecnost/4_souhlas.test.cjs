// Pozná program správně „ne“? Spouští se přímo řádky z programu: potvrzení kliknutí (main.js), odeslání e-mailu (main.js) a mazání do koše (soubory.js).
const { zdroj, bez, over, konec, SRC } = require('./spolecne.cjs'), vm = require('node:vm'), fs = require('node:fs'); let S = {}; try { S = require(SRC + '/souhlas.js'); } catch { }
const M = zdroj('main.js'), radek = M.split('\n').find(l => /^const potvrd = async/.test(l)), klik = async v => vm.runInNewContext(`(() => { ${radek}\nreturn potvrd('Mám?', {}); })()`, { bez, ...S, doptej: async () => v, ui() { }, prace: null, AbortController });
const eP = /const posli = (.*?), vloz = /.exec(M)[1], eK = /'Ne'\] \}, p\.rus\.signal\); if \((!.*?)\) return 'Nechal jsem je být'/.exec(zdroj('soubory.js'))[1]; const mail = v => vm.runInNewContext(eP, { n: bez(v), bez, ...S }), kos = v => !vm.runInNewContext(eK, { o: v, String, bez, ...S });
const NE = ['Ne', 'Nedělej to', '', 'Počkej', 'Stop', 'Jo ne, nedělej to', 'Jasně že ne', 'Ok, ne', 'Určitě ne', 'Ano, ale počkej ještě', 'Pošli to až zítra', 'Jo a kolik to vlastně stojí?', 'Jóga začíná v šest', 'Anonymní volající', 'Jistě ne teď', 'Můžeš mi říct, co to je?', 'Klidně to nech být', 'Ano nebo ne?', 'Jasně, ale změň datum', 'No jo, to je drahý', 'Dejme tomu, že ne', 'Smazat ne', 'Pošli mi to nejdřív ukázat', 'Yes no'];
const ANO = ['ano', 'Ano.', 'jo', 'jo jo', 'jasně', 'okej', 'OK', 'můžeš', 'klidně', 'ano prosím', 'Jo, klikni na to', 'ano, udělej to', 'určitě', 'souhlasím', 'potvrzuju', 'Tak jo', 'No jasně', 'Ano, můžeš'];
(async () => {
  for (const v of NE) over(`klik, není souhlas: „${v}“`, !await klik(v)); for (const v of ANO) over(`klik, souhlas: „${v}“`, await klik(v));
  for (const v of NE) over(`e-mail, neodešle: „${v}“`, !mail(v)); for (const v of [...ANO, 'Odeslat', 'Odešli to', 'Pošli to', 'super', 'v pořádku', 'Otevřít v poště', 'ano, pošli to']) over(`e-mail, odešle: „${v}“`, mail(v));
  for (const v of NE) over(`koš, nesmaže: „${v}“`, !kos(v)); for (const v of [...ANO, 'Smaž je', 'dej je tam', 'ano, smaž je']) over(`koš, smaže: „${v}“`, kos(v)); konec();
})();
