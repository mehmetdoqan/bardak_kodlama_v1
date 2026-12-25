// Bardak kodlama: oyunun kuralları (çizimden bağımsız)
// Konumlar: 0 = siyah halka (bardak deposu), 1..9 = renkli halkalar.
// Bir bardak 2 nokta genişliğindedir: komşu noktadaki bardaklarla çakışır.
// y: bardağın tabanının yerden yüksekliği (1 = bir bardak boyu).
const NEST = 0.12; // aynı yöne bakan bardak iç içe girince yükselme
const MAXPOS = 9;

const CMDS = {
  basa:  { ad: 'Başa dön', kisa: 'Başa' },
  al:    { ad: 'Al',       kisa: 'Al' },
  birak: { ad: 'Bırak',    kisa: 'Bırak' },
  cevir: { ad: 'Çevir',    kisa: 'Çevir' },
  sag:   { ad: 'Sağa',     kisa: 'Sağa' },
};
const CMD_ORDER = ['basa', 'al', 'birak', 'cevir', 'sag'];

function near(a, b) { // iki konum birbirine değiyor mu?
  if (a === 0 || b === 0) return a === b;
  return Math.abs(a - b) <= 1;
}

function landing(cups, p, up) {
  let s = 0; const sup = [];
  for (const c of cups) {
    if (!near(c.pos, p)) continue;
    const ct = c.y + ((c.pos === p && c.up === up) ? NEST : 1);
    sup.push([c.pos - p, ct]);
    if (ct > s) s = ct;
  }
  s = Math.round(s * 1000) / 1000;
  const stable = s === 0 || sup.some(([dx, ct]) => dx === 0 && Math.abs(ct - s) < 1e-6) ||
    (sup.some(([dx, ct]) => dx === -1 && ct >= s - 0.2) && sup.some(([dx, ct]) => dx === 1 && ct >= s - 0.2));
  return { y: s, stable };
}

function placeCup(cups, p, up, id) {
  const L = landing(cups, p, up);
  cups.push({ id, pos: p, up, y: L.y });
  return L;
}

function topIndex(cups, p) {
  let best = -1;
  cups.forEach((c, i) => { if (c.pos === p && (best < 0 || c.y > cups[best].y)) best = i; });
  return best;
}

// Bu konumdaki en üst bardak alınabilir mi?
function pickCheck(cups, p) {
  const i = topIndex(cups, p);
  if (i < 0) return { ok: false, why: 'bos' };
  const c = cups[i];
  const blocked = cups.some(o => o !== c && near(o.pos, p) && o.pos !== p && o.y > c.y + 0.05);
  if (blocked) return { ok: false, why: 'ustu', i };
  return { ok: true, i };
}

function startCups(n) {
  const cups = [];
  for (let k = 0; k < n; k++) placeCup(cups, 0, false, k);
  return cups;
}

function parseSpec(s) {
  const out = [];
  for (let i = 0; i < s.length; i += 2) out.push([+s[i], s[i + 1] === 'U']);
  return out;
}

function buildCups(spec) {
  const cups = [];
  spec.forEach(([p, up], k) => placeCup(cups, p, up, k));
  return cups;
}

function keyOf(c) { return c.pos + (c.up ? 'U' : 'D') + Math.round(c.y * 100); }

// İki durumun kaç bardağı aynı yerde/aynı yönde?
function matchCount(cups, target) {
  const bag = {};
  for (const c of target) bag[keyOf(c)] = (bag[keyOf(c)] || 0) + 1;
  let m = 0;
  for (const c of cups) { const k = keyOf(c); if (bag[k] > 0) { bag[k]--; m++; } }
  return m;
}

function sameState(cups, target) {
  return cups.length === target.length && matchCount(cups, target) === target.length;
}

// Program: [{c:'sag', n:3}, ...]  ->  tek tek eylemler
function expand(prog) {
  const out = [];
  prog.forEach((s, i) => { for (let k = 0; k < (s.n || 1); k++) out.push({ c: s.c, slot: i, rep: k }); });
  return out;
}

// Mantık motoru: bir eylemi uygular, ne olduğunu döndürür (animasyon için)
function makeGame(n) {
  return { cups: startCups(n), hand: 0, held: null, nextId: n };
}

function step(g, c) {
  switch (c) {
    case 'sag':
      if (g.hand >= MAXPOS) return { err: 'kenar' };
      g.hand++; return { ok: true };
    case 'basa':
      g.hand = 0; return { ok: true };
    case 'al': {
      if (g.held) return { err: 'dolu' };
      const r = pickCheck(g.cups, g.hand);
      if (!r.ok) return { err: r.why };
      g.held = g.cups.splice(r.i, 1)[0];
      return { ok: true, cup: g.held };
    }
    case 'cevir':
      if (!g.held) return { err: 'bosEl' };
      g.held.up = !g.held.up; return { ok: true };
    case 'birak': {
      if (!g.held) return { err: 'bosEl2' };
      const cup = g.held;
      const L = landing(g.cups, g.hand, cup.up);
      g.held = null;
      if (!L.stable) {
        // devrilir, siyah halkaya geri döner
        const L0 = placeCup(g.cups, 0, cup.up, cup.id);
        return { ok: false, err: 'devrildi', y: L.y, fellTo: L0.y };
      }
      if (L.y > 5.95) { g.held = cup; return { err: 'yuksek' }; }
      cup.pos = g.hand; cup.y = L.y; g.cups.push(cup);
      return { ok: true, y: L.y };
    }
  }
  return { err: 'bilinmeyen' };
}

// Öğretmen için örnek çözüm: her bardağı depodan alıp yerine taşır.
function solve(spec) {
  const prog = [];
  const g = makeGame(spec.length);
  const push = (c, n = 1) => { const last = prog[prog.length - 1]; prog.push({ c, n }); };
  const nonzero = spec.filter(([p]) => p > 0);
  const zeros = spec.filter(([p]) => p === 0);
  let at = 0;
  for (const [p, up] of nonzero) {
    if (at !== 0) push('basa');
    push('al'); if (up) push('cevir');
    push('sag', p); push('birak'); at = p;
  }
  // depoda kalanlar: yukarıdan aşağı ters duranları düzelt (sadece tek bardak durumu)
  if (zeros.length && zeros.some(([, up]) => up)) {
    const topUp = zeros[zeros.length - 1][1];
    if (zeros.filter(([, up]) => up).length === 1 && topUp) {
      if (at !== 0) push('basa');
      push('al'); push('cevir'); push('birak');
    }
  }
  // 9'dan büyük tekrarı böl (tekrar en fazla 9)
  return prog.flatMap(s => { const a = []; let n = s.n; while (n > 9) { a.push({ c: s.c, n: 9 }); n -= 9; } a.push({ c: s.c, n }); return a; });
}

function runProgram(n, prog) {
  const g = makeGame(n);
  for (const a of expand(prog)) {
    const r = step(g, a.c);
    if (r.err) return { g, err: r.err, at: a };
  }
  return { g };
}

if (typeof module !== 'undefined') module.exports = { NEST, MAXPOS, CMDS, CMD_ORDER, landing, placeCup, pickCheck, startCups, parseSpec, buildCups, matchCount, sameState, expand, makeGame, step, solve, runProgram, topIndex, keyOf };
