// G grup kartları: 12, 18, 24 bardak (8'er kart). Her kart: [konum, yön] sırası = kurma sırası.
const L = require(__dirname + '/../logic.js');
const D = false, U = true;
const t = (p, n, start) => { const a = []; for (let i = 0; i < n; i++) a.push([p, i % 2 ? !start : start]); return a; };   // kule: yönler sırayla değişir
const row = (ps, f) => ps.map((p, i) => [p, f(p, i)]);
const nest = (a, ps) => { const o = []; for (const c of a) { o.push(c); const k = ps.indexOf(c[0]); if (k >= 0 && !o.some(x => x !== c && x[0] === c[0] && x[2])) { o.push([c[0], c[1], 1]); ps = ps.filter((_, j) => j !== k); } } return o.map(c => [c[0], c[1]]); };
const B = [1, 3, 5, 7, 9], R2 = [2, 4, 6, 8], R3 = [3, 5, 7], R4 = [4, 6], R5 = [5];
const all = d => () => d, chk = (off = 0) => p => (p + off) % 4 < 2;
const P = (rows, fs, nests = []) => rows.flatMap((r, i) => row(r, fs[i % fs.length]).flatMap(c => (nests[i] || []).includes(c[0]) ? [c, [c[0], c[1]]] : [c]));
const T = (p, n, start, nb = 0) => { const a = t(p, n, start); return nb ? [a[0], [p, a[0][1]], ...a.slice(1)] : a; };
const B5 = [B, R2, R3, R4, R5], B4 = [B, R2, R3, R4];
const TT = (p, n, start) => { const a = t(p, n, start); return [...a, [p, a[a.length - 1][1]]]; };   // en üste iç içe bir bardak
const TN = (p, n, start) => { const a = T(p, n, start, 1); return [...a, [p, a[a.length - 1][1]]]; };   // altta ve üstte iç içe
const Z = k => Array.from({ length: k }, () => [0, D]);   // depoda (0) kalan bardaklar
const BR = (starts, top) => [...starts.flatMap((st, i) => t(B[i], 3, st)), ...row(R2, top)];   // 3 katlı kuleler + üstte köprü
const G = {
  12: [
    P([B, R2, R3], [all(D)]),
    P([B, R2, R3], [all(U)]),
    P([B, R2, R3], [all(D), all(U), all(D)]),
    P([B, R2, R3], [chk(0), chk(1)]),
    [...t(1, 3, D), ...t(3, 2, U), ...t(5, 2, D), ...t(7, 2, U), ...t(9, 3, D)],
    [...t(1, 3, U), ...t(3, 3, D), ...t(7, 3, D), ...t(9, 3, U)],
    [[1, D], [3, D], [2, U], [2, D], [7, D], [9, D], [8, U], [8, D], ...t(5, 4, U)],
    [...Z(2), ...P([R2, R3, R4, R5], [all(D), all(U), all(D), all(U)])],
  ],
  18: [
    [...Z(4), ...P(B4, [all(D)])],
    [...Z(4), ...P(B4, [all(U), all(D)])],
    [...t(1, 4, D), ...t(3, 3, U), ...t(5, 4, D), ...t(7, 3, U), ...t(9, 4, D)],
    [...t(1, 4, U), ...t(3, 4, D), ...t(5, 2, U), ...t(7, 4, D), ...t(9, 4, U)],
    [...Z(4), ...P(B4, [chk(0), chk(1)])],
    [...Z(3), ...t(1, 4, D), ...P([R3, R4, R5], [all(U), all(D), all(U)]), ...t(9, 4, D), [5, D]].slice(0, 18),
    [...t(1, 3, D), ...t(3, 4, U), ...t(5, 4, D), ...t(7, 4, U), ...t(9, 3, D)],
    [...Z(5), ...t(1, 4, U), ...P([R3, R4], [all(D), all(U)]), ...t(9, 4, U)],
  ],
  24: [
    [...Z(4), ...t(1, 4, D), ...t(3, 4, D), ...t(5, 4, D), ...t(7, 4, D), ...t(9, 4, D)],
    [...Z(4), ...t(1, 4, U), ...t(3, 4, U), ...t(5, 4, U), ...t(7, 4, U), ...t(9, 4, U)],
    [...Z(4), ...t(1, 4, D), ...t(3, 4, U), ...t(5, 4, D), ...t(7, 4, U), ...t(9, 4, D)],
    [...Z(5), ...t(1, 4, U), ...t(3, 4, D), ...t(5, 3, U), ...t(7, 4, D), ...t(9, 4, U)],
    [...Z(5), ...BR([D, D, D, D, D], all(U))],
    [...Z(5), ...BR([U, D, U, D, U], all(D))],
    [...Z(5), ...t(1, 3, D), ...t(3, 4, U), ...t(5, 4, D), ...t(7, 4, U), ...t(9, 4, D)],
    [...Z(5), ...BR([D, U, D, U, D], chk(0))],
  ],
};
const out = {}; let bad = 0;
for (const n of [12, 18, 24]) G[n].forEach((sp, i) => {
  const name = `G${n}-${i + 1}`;
  // ekstra yuvalanmış bardaklar sayıyı tutturmak için gerekebilir: say
  const cups = L.buildCups(sp);
  const prob = [];
  if (sp.length !== n) prob.push('sayı ' + sp.length);
  const z = sp.filter(c => c[0] === 0).length; if (z > 5) prob.push('depoda çok ' + z);
  const g = L.makeGame(0); g.cups = [];
  for (const [p, up] of sp) { const l = L.landing(g.cups, p, up); if (!l.stable) prob.push('dengesiz ' + p); if (l.y > 4.95) prob.push('yüksek ' + p); if (l.y > 3.4) prob.push('çok yüksek ' + p); L.placeCup(g.cups, p, up, g.cups.length); }
  const spec = sp.map(([p, up]) => p + (up ? 'U' : 'D')).join('');
  const r = L.runProgram(n, L.solve(L.parseSpec(spec)));
  if (r.err || !L.sameState(r.g.cups, L.buildCups(L.parseSpec(spec)))) prob.push('çözüm ' + (r.err || 'farklı'));
  const top = Math.max(...cups.map(c => c.y));
  console.log(name, sp.length, 'depo', sp.filter(c => c[0] === 0).length, 'top', top.toFixed(2), prob.join(', ') || 'ok', spec);
  if (prob.length) bad++;
  out[name] = spec;
});
require('fs').writeFileSync('/tmp/bk_gen/g.json', JSON.stringify(out));
console.log('bad', bad);
