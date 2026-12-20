const fs = require('fs');
const L = require('../src/logic.js');
let seed = 52026;
const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const ri = n => Math.floor(rnd() * n);
const pick = a => a[ri(a.length)];
const COLS = ['r', 's', 'm', 'y'];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = ri(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const cell = () => [ri(5), ri(5)];
const turns = s => s.filter(c => c === 'sol' || c === 'sag').length;
const GROUPS = [
  { ad: 'Düz git', alt: 'Dönmeden git, al, götür' },
  { ad: 'Bir kez dön', alt: 'Yolda bir kere dön' },
  { ad: 'Dönüşler', alt: 'Birkaç kere dönmen gerekir' },
  { ad: 'İki bardak', alt: 'İki bardağı iki yere götür' },
  { ad: 'Kayalar', alt: 'Kayaların etrafından dolaş' },
  { ad: 'Kule', alt: 'Bardakları üst üste diz' },
];
function free(occ, n) { for (let t = 0; t < 200; t++) { const [x, y] = cell(); const k = L.ck(x, y); if (!occ.has(k)) { occ.add(k); return k; } } return null; }
function make(gi) {
  const lv = { start: [0, 4, 0], cups: {}, goals: {}, rocks: [] };
  const occ = new Set();
  if (gi === 0) {
    const x = ri(5), yc = 1 + ri(3), yg = ri(yc);
    lv.start = [x, 4, 0]; const c = pick(COLS);
    lv.cups[L.ck(x, yc)] = c; lv.goals[L.ck(x, yg)] = c; return lv;
  }
  const sx = gi <= 2 ? pick([0, 4]) : ri(5), sy = gi <= 1 ? 4 : ri(5), sd = gi <= 1 ? 0 : ri(4);
  lv.start = [sx, sy, sd]; occ.add(L.ck(sx, sy));
  if (gi === 1 || gi === 2) { const c = pick(COLS); lv.cups[free(occ)] = c; lv.goals[free(occ)] = c; }
  if (gi === 3) { const cs = shuffle(COLS).slice(0, 2); for (const c of cs) { lv.cups[free(occ)] = c; } for (const c of cs) lv.goals[free(occ)] = c; }
  if (gi === 4) { const n = 1 + (rnd() < .45 ? 1 : 0); const cs = shuffle(COLS).slice(0, n); for (const c of cs) lv.cups[free(occ)] = c; for (const c of cs) lv.goals[free(occ)] = c; const r = 3 + ri(3); for (let i = 0; i < r; i++) lv.rocks.push(free(occ)); }
  if (gi === 5) { const n = 2 + (rnd() < .4 ? 1 : 0); const cs = shuffle(COLS).slice(0, n); for (const c of cs) lv.cups[free(occ)] = c; lv.goals[free(occ)] = cs.join(''); if (rnd() < .5) lv.rocks.push(free(occ)); }
  return lv;
}
function ok(gi, lv, sol) {
  const n = sol.length, t = turns(sol);
  if (gi === 0) return t === 0;
  if (gi === 1) return t === 1 && n >= 6 && n <= 11;
  if (gi === 2) return t >= 2 && t <= 4 && n >= 8 && n <= 15;
  if (gi === 3) return n >= 11 && n <= 18;
  if (gi === 4) { const no = L.solve({ ...lv, rocks: [] }); return no && n >= no.length + 2 && n <= 20; }
  if (gi === 5) return n >= 10 && n <= 22;
}
const OUT = [], seen = new Set();
const PER = [5, 5, 5, 5, 5, 5];
for (let gi = 0; gi < GROUPS.length; gi++) {
  const got = [];
  for (let tries = 0; got.length < PER[gi] * 3 && tries < 4000; tries++) {
    const lv = make(gi); if (!lv || Object.keys(lv.cups).includes(null)) continue;
    const s = L.levelStr(lv); if (seen.has(s)) continue;
    const sol = L.solve(lv, 'robot', 400000); if (!sol || !ok(gi, lv, sol)) continue;
    seen.add(s); got.push({ s, sol });
  }
  got.sort((a, b) => a.sol.length - b.sol.length);
  // uzunluklara yay: eşit aralıklarla seç
  const chosen = [];
  for (let k = 0; k < PER[gi]; k++) chosen.push(got[Math.round(k * (got.length - 1) / (PER[gi] - 1))]);
  for (const c of chosen) {
    const lv = L.parseLevel(c.s), so = L.solve(lv, 'ok', 400000);
    if (!so) throw new Error('ok çözümü yok ' + c.s);
    OUT.push({ g: gi, s: c.s, r: c.sol.join(' '), o: so.join(' ') });
  }
  console.log(gi, GROUPS[gi].ad, got.length, chosen.map(c => c.sol.length + '/' + L.compress(c.sol).length).join(' '));
}
fs.writeFileSync(__dirname + '/../src/levels.js',
  `// 30 bölüm, 6 grup; r = en kısa çözüm (Robot gibi), o = en kısa çözüm (Yön okları)\nconst GROUPS = ${JSON.stringify(GROUPS)};\nconst LEVELS = ${JSON.stringify(OUT).replace(/\},\{/g, '},\n{')};\nif (typeof module !== 'undefined') module.exports = { GROUPS, LEVELS };\n`);
