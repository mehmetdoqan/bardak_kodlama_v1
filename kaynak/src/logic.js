// Bardak Robotu 5x5: kurallar
const N5 = 5, MAXH = 3;
const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];   // 0 yukarı, 1 sağ, 2 aşağı, 3 sol
const COLORS = {
  r: { ad: 'Kırmızı', c: '#e30613', i: '#ff8a8a' },
  s: { ad: 'Sarı', c: '#f5c400', i: '#ffe27a' },
  m: { ad: 'Mavi', c: '#009fe3', i: '#8fd6f7' },
  y: { ad: 'Yeşil', c: '#009640', i: '#86d39a' },
};
const CMDS = {
  ileri: { ad: 'İleri' }, sol: { ad: 'Sola dön' }, sag: { ad: 'Sağa dön' },
  yukari: { ad: 'Yukarı' }, asagi: { ad: 'Aşağı' }, solagit: { ad: 'Sola' }, sagagit: { ad: 'Sağa' },
  al: { ad: 'Al' }, birak: { ad: 'Bırak' },
};
const CMD_SETS = {
  robot: ['ileri', 'sol', 'sag', 'al', 'birak'],
  ok: ['yukari', 'asagi', 'solagit', 'sagagit', 'al', 'birak'],
};
const ABS_DIR = { yukari: 0, sagagit: 1, asagi: 2, solagit: 3 };
const ck = (x, y) => x + ',' + y;

// bölüm metni: "S:x,y,d|C:x,y=rm;..|G:x,y=rm;..|K:x,y;.."
function parseLevel(str) {
  const L = { start: [0, 4, 0], cups: {}, goals: {}, rocks: [] };
  for (const part of str.split('|')) {
    const [k, v] = [part[0], part.slice(2)];
    if (!v) continue;
    if (k === 'S') L.start = v.split(',').map(Number);
    if (k === 'C' || k === 'G') for (const e of v.split(';')) { const [p, c] = e.split('='); (k === 'C' ? L.cups : L.goals)[p] = c; }
    if (k === 'K') L.rocks = v.split(';');
  }
  return L;
}
function levelStr(L) {
  const m = o => Object.entries(o).map(([p, c]) => p + '=' + c).join(';');
  return `S:${L.start.join(',')}|C:${m(L.cups)}|G:${m(L.goals)}|K:${L.rocks.join(';')}`;
}
function makeGame(L) {
  const cells = {};
  for (const [p, c] of Object.entries(L.cups)) cells[p] = c.split('');
  return { x: L.start[0], y: L.start[1], d: L.start[2], held: null, cells, rocks: new Set(L.rocks), goals: L.goals };
}
function cloneGame(g) {
  const cells = {}; for (const k in g.cells) cells[k] = g.cells[k].slice();
  return { x: g.x, y: g.y, d: g.d, held: g.held, cells, rocks: g.rocks, goals: g.goals };
}
function stackAt(g, x, y) { return g.cells[ck(x, y)] || []; }
// bir komutu uygula; {ok} ya da {err}
function step(g, c) {
  if (c === 'sol') { g.d = (g.d + 3) % 4; return { ok: true }; }
  if (c === 'sag') { g.d = (g.d + 1) % 4; return { ok: true }; }
  if (c in ABS_DIR) { g.d = ABS_DIR[c]; c = 'ileri'; }
  if (c === 'ileri') {
    const nx = g.x + DX[g.d], ny = g.y + DY[g.d];
    if (nx < 0 || ny < 0 || nx >= N5 || ny >= N5) return { err: 'kenar' };
    if (g.rocks.has(ck(nx, ny))) return { err: 'engel' };
    g.x = nx; g.y = ny; return { ok: true };
  }
  if (c === 'al') {
    if (g.held) return { err: 'dolu' };
    const s = g.cells[ck(g.x, g.y)];
    if (!s || !s.length) return { err: 'bos' };
    g.held = s.pop(); if (!s.length) delete g.cells[ck(g.x, g.y)];
    return { ok: true };
  }
  if (c === 'birak') {
    if (!g.held) return { err: 'bosEl' };
    const k = ck(g.x, g.y), s = g.cells[k] || (g.cells[k] = []);
    if (s.length >= MAXH) { if (!s.length) delete g.cells[k]; return { err: 'yuksek' }; }
    s.push(g.held); g.held = null; return { ok: true };
  }
  return { err: 'bilinmeyen' };
}
function goalCount(g) { const ks = Object.keys(g.goals); return { done: ks.filter(k => (g.cells[k] || []).join('') === g.goals[k]).length, all: ks.length }; }
function isWon(g) { const c = goalCount(g); return c.all > 0 && c.done === c.all && !g.held; }
function expand(p) { const out = []; p.forEach((s, i) => { for (let r = 0; r < (s.n || 1); r++) out.push({ c: s.c, slot: i, rep: r }); }); return out; }
function compress(list) { const p = []; for (const c of list) { const l = p[p.length - 1]; if (l && l.c === c && l.n < 9) l.n++; else p.push({ c, n: 1 }); } return p; }
function stateKey(g) { return g.x + ',' + g.y + ',' + g.d + ',' + (g.held || '') + '|' + Object.keys(g.cells).sort().map(k => k + '=' + g.cells[k].join('')).join(';'); }
// en kısa çözüm (komut sayısı en az); bulunamazsa null
function solve(L, set, limit = 600000) {
  const cmds = CMD_SETS[set || 'robot'];
  const g0 = makeGame(L);
  const seen = new Map([[stateKey(g0), null]]);
  let q = [g0], par = [{ k: stateKey(g0), p: -1, c: null }], qi = [0];
  const nodes = par;
  for (let h = 0; h < q.length; h++) {
    const g = q[h], id = qi[h];
    if (isWon(g)) { const out = []; let n = id; while (nodes[n].p >= 0) { out.push(nodes[n].c); n = nodes[n].p; } return out.reverse(); }
    for (const c of cmds) {
      const g2 = cloneGame(g); if (step(g2, c).err) continue;
      const k = stateKey(g2); if (seen.has(k)) continue;
      seen.set(k, 1); nodes.push({ k, p: id, c }); q.push(g2); qi.push(nodes.length - 1);
      if (nodes.length > limit) return null;
    }
  }
  return null;
}
if (typeof module !== 'undefined') module.exports = { N5, MAXH, DX, DY, COLORS, CMDS, CMD_SETS, ABS_DIR, ck, parseLevel, levelStr, makeGame, cloneGame, stackAt, step, goalCount, isWon, expand, compress, stateKey, solve };
