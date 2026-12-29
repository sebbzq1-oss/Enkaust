// Náhradní mozek pro zkoušku zastavení: naplánuje vždycky deset kliknutí na dílky, na které se ještě nekliklo, a nikdy sám neskončí.
const path = require('path'), K = path.join(process.env.APLIKACE || path.join(__dirname, '../../aplikace'), 'src/'), { Stroj } = require(K + 'stroj.js'); let dal = 1;
Object.defineProperty(Stroj.prototype, 'vyber', { get: () => ({ model: 'x' }) }); Stroj.prototype.start = async function () { if (this.stav !== 'bezi') { this.stav = 'bezi'; this.kde = 'gpu'; this.p = {}; this.log('mozek běží: náhradní'); } }; Stroj.prototype.stop = Stroj.prototype.zabij = function () { }; Stroj.prototype.velky = async () => false;
Stroj.prototype.rekni = async function ({ system, obsah, predem, max, signal }) {
  if (predem || max === 1) return ''; await new Promise(r => setTimeout(r, 150)); if (signal?.aborted) throw new Error('ZRUSENO'); const t = typeof obsah === 'string' ? obsah : obsah.map(x => x.text || '').join('\n');
  if (!/Ovládáš počítač/.test(system)) return JSON.stringify({ akce: 'obrazovka', co: 'vyklikat všechny dílky' });
  const kroky = []; for (const l of t.split('\n')) { const m = /^\[(\d+)\] tlačítko Dílek (\d+)/.exec(l); if (m && +m[2] >= dal && kroky.length < 10) { kroky.push({ akce: 'klik', id: +m[1] }); dal = +m[2] + 1; } }
  return JSON.stringify({ uvaha: 'klikám na další dílky', kroky: kroky.length ? kroky : [{ akce: 'posun', kam: 'dolu' }], splni: false, text: '' });
};
