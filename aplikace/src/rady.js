'use strict';
// „Co umíš“: místo pevného seznamu poradí tři až čtyři věty, které se hodí k tomu, co má člověk zrovna otevřené. Pokaždé jiné.
const SKUPINY = {
  clanek: ['Shrň mi to ve třech větách', 'Zvýrazni, co je nejdůležitější', 'Vyzkoušej mě z toho', 'Najdi v textu, kde se píše o penězích, a zakroužkuj to', 'Přečti mi tenhle odstavec (najeď na něj myší)', 'Co znamená tohle slovo (najeď na něj myší)', 'Vypiš z toho všechna data', 'Jak dlouho to budu číst', 'Přelož mi tuhle stránku', 'Udělej z toho prezentaci'],
  obchod: ['Zakroužkuj nejlevnější', 'Seřaď to podle ceny', 'Najdi to levněji jinde', 'Přečti si recenze a řekni mi, jestli to stojí za to', 'Hlídej tuhle cenu', 'Najdi podobné', 'Kolik je to bez DPH', 'Ukaž jen skladem'],
  video: ['Najdi ve videu, kde mluví o ceně', 'Shrň mi to video', 'Přeskoč o třicet vteřin', 'Zrychli video', 'Přeskoč úvod', 'Ztlum tuhle stránku', 'Dej to na celou obrazovku'],
  mail: ['Co po mně chce', 'Odpověz, že přijdu ve čtvrtek', 'Vypiš mi z toho úkoly', 'Dej to do kalendáře', 'Zkrať to a napiš to slušněji'],
  formular: ['Vyplň to za mě', 'Zapamatuj si, že můj telefon je…', 'Vrať to', 'Ukaž mi, kde se to odesílá'],
  slozka: ['Ukliď tuhle složku', 'Zmenši označené fotky', 'Udělej z těch fotek PDF', 'Najdi stejné soubory', 'Které soubory zabírají nejvíc', 'Přejmenuj fotky podle data'],
  psani: ['Oprav mi pravopis', 'Přepiš to slušněji', 'Zkrať to na polovinu', 'Přelož to do angličtiny', 'Diktuj', 'Pokračuj v textu'],
  program: ['Ukaž mi, jak se tu mění písmo', 'Co je to pod myší', 'Zakroužkuj, kde to najdu', 'Vyfoť tohle okno', 'Dej to na druhý monitor', 'Nahraj tohle okno'],
  plocha: ['Dobré ráno', 'Najdi mi letenky do Londýna', 'Připomeň mi každý den v deset léky', 'Přidej do nákupu mléko a rohlíky', 'Napiš mi ve Wordu žádost o dovolenou', 'Kdo má dneska svátek', 'Namaluj mi domeček', 'Bude zítra pršet', 'Udělej prezentaci o včelách', 'Ukliď počítač'],
  vzdy: ['Až se to stáhne, vypni počítač', 'Nahraj obrazovku', 'Ztiš Spotify', 'Co jsem dělal včera', 'Nech otevřený jen Chrome', 'Připomeň mi za hodinu trénink']
};
const UVOD = { clanek: 'U článku můžeš říct třeba', obchod: 'V obchodě můžeš říct třeba', video: 'U videa můžeš říct třeba', mail: 'U mailu můžeš říct třeba', formular: 'U formuláře můžeš říct třeba', slozka: 'Ve složce můžeš říct třeba', psani: 'Když píšeš, můžeš říct třeba', program: 'Tady můžeš říct třeba', plocha: 'Zkus třeba' };
const jeObchod = /(?:alza|datart|heureka|zbozi|smarty|allegro|bazos|aliexpress|ebay|amazon|czc|mall|kaufland|notino|zalando|aboutyou|mironet|tsbohemia|okay|electroworld|planeo|sportisimo|decathlon|ikea|hornbach|obi|dm|rohlik|kosik)\./;
function druh({ exe = '', adresa = '', titulek = '' } = {}) {
  const e = exe.toLowerCase(), a = String(adresa).toLowerCase(), t = titulek.toLowerCase(); if (!e) return 'plocha'; if (e === 'explorer') return 'slozka'; if (/^(?:olk|outlook|thunderbird|hxoutlook|mailspring)$/.test(e) || /mail\.google|outlook\.|email\.seznam|mail\./.test(a)) return 'mail'; if (/^(?:winword|notepad|soffice|swriter|onenote|obsidian)$/.test(e) || /docs\.google\.com\/document/.test(a)) return 'psani';
  if (/^(?:chrome|msedge|brave|firefox|opera)$/.test(e)) { if (/youtube\.com\/(?:watch|shorts)|vimeo\.com\/\d|twitch\.tv\/\w/.test(a)) return 'video'; if (jeObchod.test(a)) return 'obchod'; if (/registr|prihlask|formular|checkout|objednavk|kontaktni|sign-?up/.test(a.normalize('NFD').replace(/[\u0300-\u036f]/g, '') + ' ' + t.normalize('NFD').replace(/[\u0300-\u036f]/g, ''))) return 'formular'; if (!a || /^(?:about|chrome|edge):|google\.[a-z.]+\/?(?:$|search)|youtube\.com\/?$|seznam\.cz\/?$/.test(a.replace(/^https?:\/\/(?:www\.)?/, ''))) return 'plocha'; return 'clanek'; }
  return 'program';
}
// aby se rady neopakovaly, pamatuje si, co už řekl
const receno = new Set(); function vyber(D, kolik = 4, nahoda = Math.random) { const V = SKUPINY[D] || SKUPINY.plocha, z = []; for (const [S, n] of [[V, kolik - 1], [SKUPINY.vzdy, 1]]) { let nove = S.filter(x => !receno.has(x)); if (nove.length < n) { S.forEach(x => receno.delete(x)); nove = S.slice(); } for (let i = 0; i < n && nove.length; i++) { const x = nove.splice(Math.floor(nahoda() * nove.length), 1)[0]; receno.add(x); z.push(x); } } return z; }
const rada = (o, nahoda) => { const D = druh(o); return `${UVOD[D]}:\n${vyber(D, 4, nahoda).map(x => '• ' + x).join('\n')}\nŘekni „co ještě“ a poradím další. Nemusíš to říkat přesně, mluv normálně.`; };
module.exports = { rada, druh, vyber, SKUPINY };
// co přibylo, stručně a hned k vyzkoušení
const NOVE = ['Ukaž myší a řekni „přelož tenhle odstavec“ nebo „co znamená tohle slovo“', '„Najdi v textu, kde se píše o ceně, a zakroužkuj to“', '„Až se to stáhne, vypni počítač“', '„Vyplň to za mě“ ve formuláři', '„O čem je to video“ a „skoč tam, kde mluví o…“', '„Napiš tátovi, že přijdu pozdě“', '„Udělej z toho prezentaci“ nebo tabulku', '„Vyzkoušej mě z toho“', 'Dvě věci naráz: „zkopíruj tenhle odstavec a vlož ho do Wordu“'];
const novinky = v => `Verze ${v}. Víc hlídám bezpečí: před placením, odesláním a neznámou adresou se zeptám a „stop“ nebo schování mě hned zastaví.\n\nZkus třeba:\n${NOVE.map(x => '• ' + x).join('\n')}\nNa „co umíš“ poradím podle toho, co máš zrovna otevřené.`;
module.exports.novinky = novinky;
