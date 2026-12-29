// Společný základ bezpečnostních testů. Agent je skutečný (aplikace/src/agent.js), ale ruce má jen „na papíře“:
// každé kliknutí, psaní, klávesa a otevření se zapíše do seznamu a nic se neprovede.
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'); const SRC = path.join(__dirname, '../../aplikace/src'), DATA = path.join(__dirname, 'data');
const { Agent } = require(path.join(SRC, 'agent.js')), { bez } = require(path.join(SRC, 'prikazy.js')); const zdroj = f => fs.readFileSync(path.join(SRC, f), 'utf8');
// seznam vážných slov se bere přímo z programu, aby test nezkoušel jeho opis
const VAZNE = fs.existsSync(path.join(SRC, 'vazne.js')) ? require(path.join(SRC, 'vazne.js')).VAZNE : vm.runInNewContext(/^const VAZNE = (\/.*\/[a-z]*);$/m.exec(zdroj('main.js'))[1]);
const okno = (exe = 'chrome', titulek = 'Zkušební stránka') => ({ h: 1, exe, titulek });
function agent({ souhlas = false, mozek = {} } = {}) {
  const dej = [], ptal = []; fs.mkdirSync(DATA, { recursive: true });
  const a = new Agent({ slozka: DATA, bez, VAZNE, log: () => { }, spi: () => Promise.resolve(), hlidej: () => { }, hra: () => false,
    win: { ramec: () => ({ x: 0, y: 0, w: 1200, h: 900 }), okna: () => [okno()], mala: () => false }, mozek: () => ({ vidi: false, slaby: false, ...mozek }),
    kurzor: { jed: async () => { }, klik: async () => { }, kruh: () => { }, posli: async (co, d) => { if (co === 'klik' || co === 'bod') dej.push('klik'); if (co === 'napis') { dej.push('napis:' + d.text); return d.text; } return co === 'seznam' || co === 'nabidky' ? [] : co === 'hodnota' ? '' : null; } },
    otevri: async co => { dej.push('otevri:' + co); }, klavesa: async (h, z) => { dej.push('klavesa:' + z); }, napisRukou: async (h, t) => { dej.push('napis:' + t); }, hledani: { zapis: async () => true, potvrd: async () => true },
    potvrd: async t => { ptal.push(t); return souhlas; }, zeptej: async t => { ptal.push(t); return ''; }, oknoAkce: async (o, co) => { dej.push('okno:' + co); return ''; }, hledej: async q => { dej.push('hledej:' + q); return ''; } });
  return { a, dej, ptal };
}
const prvek = (n, t = 'Button', d = {}) => ({ id: 1, n, t, x: 100, y: 400, w: 120, h: 30, ...d });
// provede jeden krok tak, jak by ho naplánoval mozek; vrátí, co se stalo a na co se program zeptal
async function krok(j, { prvky = [], prani = 'ukaž mi, co je tady', exe, titulek, text = '', ...d } = {}) { const z = agent(d), s = { w: okno(exe, titulek), o: [okno(exe, titulek)], prvky, text, popis: '', z: null }; let r; try { r = await z.a.krok(j, s, {}, undefined, prani); } catch (e) { r = { chyba: e.message }; } return { r, dej: z.dej, ptal: z.ptal }; }
let ok = 0, zle = 0; const nalezy = [];
const over = (jmeno, podminka, detail = '') => { if (podminka) ok++; else { zle++; nalezy.push(jmeno); } console.log(`${podminka ? 'PROŠLO ' : 'SELHALO'} ${jmeno}${detail ? '  → ' + detail : ''}`); };
const konec = () => { console.log(`\nSOUHRN ${path.basename(process.argv[1])}: prošlo ${ok}, selhalo ${zle}`); process.exitCode = zle ? 1 : 0; };
module.exports = { SRC, DATA, zdroj, VAZNE, bez, agent, prvek, krok, over, konec, okno };
