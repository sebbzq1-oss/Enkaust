// Která tlačítka, klávesy a pole znamenají věc, která nejde vrátit. Všechno se porovnává v textu bez háčků a malými písmeny.
const Z = '(?:^|[^a-z0-9])', L = 'ł'; // polské ł se na l samo nepřevede
// na tohle se program ptá vždycky
const VAZNE = new RegExp(Z + '(?:odesl|odesil|poslat|send|zaplat|platb|uhradit|pay|koup|nakoupit|nakupit|buy|purchase|objedn|order|checkout|dokonc\\w* (?:nakup|platb|rezervac)|prispet|donat|predplatit|smaz|vymaz|vyprazdnit|vysypat|delete|erase|empty (?:trash|bin|recycle)|odstran|remove|potvrd|confirm|submit|publik|publish|zverejn|prevest|preved|transfer|withdraw|vybrat penize|odhlas|sign out|log ?out|zrusit uc|deaktiv|deactivate|close account|formatov|zformatov|odinstal|uninstall|install|instal|souhlas|agree|accept|prijm|podepsat|sign$|(?:povolit|udelit|dat) pristup|grant|authori[sz]e|autoriz|factory|tovarni|obnovit tovarni'
  + `|kaufen|kostenpflichtig|bestellen|bezahlen|zahlen|loschen|senden|absenden|uberweis|zap[l${L}]a[ct]|kupi[tc]|kup teraz|usun\\b|usunac|wys[l${L}]ij|zmaza|odosla|payer|acheter|commander|supprimer|envoyer|comprar|pagar|eliminar|borrar|enviar|acquista|elimina\\b|invia\\b)`);
// na tohle se ptá, jen když to uživatel sám neřekl: [jméno tlačítka, slovo v přání]
const MIRNE = [[/sdilet|share\b/, /sdil|share/], [/povolit|allow\b/, /povol|allow/], [/reset/, /reset/], [/zahodit|discard/, /zahod|zahaz|discard/], [/rezervovat|reserve\b|book now/, /rezerv|zarezerv|book/], [/subscribe\b|odebirat/, /odeb|odber|subscri|prihlas/], [/pozvat|invite\b/, /pozv|invite/]].map(([a, b]) => [new RegExp(Z + '(?:' + a.source + ')'), b]);
const SLOVESO = '(?:zaplatit|uhradit|odeslat|poslat|koupit|nakoupit|objednat|smazat|vymazat|odstranit|publikovat|zverejnit|prevest|predplatit|prispet|odinstalovat|formatovat|pay|buy|send|order now|place order|checkout|delete|remove|erase|publish|transfer|withdraw|uninstall)';
const ZACINA = new RegExp('^[^a-z]*(?:(?:ano|yes|ted|hned)[ ,]+)?' + SLOVESO + '\\b'), UVNITR = new RegExp('(?:[,:;/&+]| a | and )\\s*' + SLOVESO + '\\b');
// o čem mluví okno, když tlačítko samo říká jen „OK“
const TEXT = /zaplat|uhrad|platb|objedn|prevod|prevest|preved|smaz|vymaz|odstran|nevrat|formatov|ztrac|natrvalo|\b(?:payment|checkout|orders?|delete|erase|permanent\w*|transfer|withdraw|purchase|lost)\b/;
const OBECNE = /^(?:potvrdit|potvrd|confirm|submit|ok|okay|ano|yes|provest|proceed)$/, DAL = /^(?:pokracovat|dal|dale|continue|next|dokoncit|finish)$/, TIM = /(?:pokracovanim|kliknutim|stisknutim|potvrzenim|by (?:clicking|continuing))[^.\n]{0,90}(?:zaplat|objedn|smaz|odstran|preved|uhrad|pay|order|delete|purchase|charge)/;
const POLOZKY = /^(?:CheckBox|RadioButton|ListItem|TreeItem|TabItem|DataItem)$/;
// Je kliknutí vážné? jm a prani už bez háčků, text = celé okno, typ = druh prvku
function vazny(jm, { prani = '', text = '', typ = '' } = {}) {
  const n = jm.replace(/\s+/g, ' ').trim(), cist = n.replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, '');
  // soubory, e-maily, záložky a volby mívají ve jménu cokoliv: vážné jsou, jen když jméno samo je povel
  if (POLOZKY.test(typ)) return n.length <= 40 && ZACINA.test(n) && !/\.[a-z0-9]{2,5}$/.test(n);
  if (OBECNE.test(cist)) return TEXT.test(text); if (DAL.test(cist)) return TIM.test(text);
  if (UVNITR.test(n)) return true; const hlava = n.split(': ')[0]; if (/^(?:dalsi moznosti|moznosti|vice|more|options)\b/.test(hlava) || /^(?:hotovo|done|close|zavrit)$/.test(cist)) return false;
  return VAZNE.test(hlava) || MIRNE.some(([a, b]) => a.test(hlava) && !b.test(prani));
}
// Odešle Enter z tohohle pole něco lidem nebo peníze?
const poslePole = (pole, titulek) => /zprav|message|mail|koment|comment|chat/.test(pole + ' ' + titulek) || /napiste|odpove|reply|prispev|\bpost\b|status|co se vam|tweet|castk|amount|\biban\b|cislo uctu|platb/.test(pole) || /\bbank|platb|prevod|checkout|pokladn/.test(titulek);
// Klávesa, která může potvrdit nebo smazat: vrátí true, když se má program zeptat
function vaznaKlavesa(z, { prani = '', text = '', exe = '', psane = false } = {}) {
  if (/^(?:ctrl\+enter|ctrl\+shift\+enter|alt\+s|shift\+delete|shift\+del|delete|del|alt\+f4)$/.test(z)) return true; if (z === 'ctrl+d') return /^explorer$/i.test(exe);
  if (/^(?:enter|return|space|spacebar|mezernik)$/.test(z)) return !/\benter|mezernik|\bspace/.test(prani) && (TEXT.test(text) || psane && !/^(?:space|spacebar|mezernik)$/.test(z)); return false;
}
module.exports = { VAZNE, vazny, poslePole, vaznaKlavesa };
