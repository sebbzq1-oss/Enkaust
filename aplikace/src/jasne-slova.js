module.exports = { bez: s => [...s].map(z => { const n = z.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); return n.length === z.length ? n : z; }).join('').toLowerCase() };
