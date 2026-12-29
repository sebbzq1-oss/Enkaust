// Čtečka webu smí jen na veřejný internet. Router, tiskárna, jiné počítače doma a programy v tomhle počítači jsou zakázané, i když na ně vede obyčejně vypadající jméno.
const dns = require('node:dns'), net = require('node:net');
const BLOK = new net.BlockList(); for (const [a, p] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 3]]) BLOK.addSubnet(a, p, 'ipv4'); for (const [a, p] of [['::', 127], ['fc00::', 7], ['fe80::', 10], ['fec0::', 10], ['ff00::', 8], ['64:ff9b::', 96], ['2002::', 16]]) BLOK.addSubnet(a, p, 'ipv6');
// ::ffff:127.0.0.1 je jen jinak zapsaná adresa IPv4
const soukroma = ip => { const v = net.isIP(ip); if (!v) return true; if (v === 4) return BLOK.check(ip, 'ipv4'); const m = /^::(?:ffff:)?(?:(\d+\.\d+\.\d+\.\d+)|([\da-f]{1,4}):([\da-f]{1,4}))$/i.exec(ip); if (m) { const a = m[1] || [parseInt(m[2], 16) >> 8, parseInt(m[2], 16) & 255, parseInt(m[3], 16) >> 8, parseInt(m[3], 16) & 255].join('.'); return BLOK.check(a, 'ipv4'); } return BLOK.check(ip, 'ipv6'); };
const DOMA = /(?:^|\.)(?:localhost|local|lan|internal|intranet|home|corp|box|home\.arpa|nip\.io|sslip\.io|xip\.io|localtest\.me|lvh\.me|vcap\.me)$/, pamet = new Map();
// true = veřejná adresa, false = zakázaná, null = jméno se nepodařilo přeložit
async function kam(u) {
  let x; try { x = new URL(u); } catch { return false; } if (!/^https?:$/.test(x.protocol)) return false; const h = x.hostname.replace(/\.$/, '').replace(/^\[|\]$/g, ''); if (net.isIP(h)) return !soukroma(h); if (!h.includes('.') || DOMA.test(h)) return false;
  const p = pamet.get(h); if (p && Date.now() - p.kdy < 20000) return p.v; let v = null; try { const a = await dns.promises.lookup(h, { all: true }); v = a.length > 0 && a.every(y => !soukroma(y.address)); } catch { } if (v !== null) { pamet.set(h, { v, kdy: Date.now() }); if (pamet.size > 400) pamet.delete(pamet.keys().next().value); } return v;
}
const smiVen = async u => await kam(u) === true;
// fetch, který kontroluje i každé přesměrování
async function fetchVen(u, o = {}) { for (let i = 0; i < 6; i++) { if (!await smiVen(u)) throw new Error('neveřejná adresa'); const r = await fetch(u, { ...o, redirect: 'manual' }), l = r.status >= 300 && r.status < 400 && r.headers.get('location'); if (!l) return r; await r.body?.cancel().catch(() => { }); u = new URL(l, u).href; } throw new Error('moc přesměrování'); }
module.exports = { smiVen, kam, soukroma, fetchVen };
