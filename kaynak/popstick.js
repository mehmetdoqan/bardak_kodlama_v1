// Popstick ekranı: bardakları ve renkli çubukları elle sürükleyip kule kurma
// (robot oyunundan ayrı; logic.js'e dokunmaz)
{
const $ = id => document.getElementById(id);
const T = 0.1;                    // çubuk kalınlığı (kat cinsinden)
const SL = 1.35;                  // çubuğun yarı boyu (nokta cinsinden)
const SW = SL * 2 * U;            // matta çubuk genişliği (px)
const SH = T * STEP;              // matta çubuk kalınlığı (px)
const TOPMAX = 7.1;               // en yüksek kat
const COLS = [['#0080ff', '#0057b0'], ['#f9e600', '#b8a600'], ['#ff2020', '#b00000'], ['#00e01a', '#008f11'], ['#e600ff', '#9a00ad'], ['#ffb300', '#b87d00']];
const PAL = { x: -182, y: 96, w: 160, h: 420 };   // çubuk kutusu (matın solunda)
const palY = i => PAL.y + 46 + i * 64;
const VB = { x: -196, y: 0, w: 196 + VBW, h: VBH };

// Örnek kartlar: sırayla kurulur. '3D' = 3. halkaya ağzı aşağı bardak, 'S4:2' = 4. halkanın üstüne 2. renk çubuk
// Gruplar bardak sayısına göre; her grupta 10 kart (3-1 ... 18-10)
const PGROUPS = [
  { id: '3', ad: "3'lü", frame: '#8b5cf6', line: '#5b21b6', bg: '#ede9fe' },
  { id: '4', ad: "4'lü", frame: '#0d9488', line: '#115e59', bg: '#ccfbf1' },
  { id: '5', ad: "5'li", frame: '#f97316', line: '#9a3412', bg: '#ffedd5' },
  { id: '6', ad: "6'lı", frame: '#db2777', line: '#831843', bg: '#fce7f3' },
  { id: '12', ad: "12'li", frame: '#2563eb', line: '#1e3a8a', bg: '#dbeafe' },
  { id: '18', ad: "18'li", frame: '#16a34a', line: '#14532d', bg: '#dcfce7' },
];
/*PDATA*/const PDATA = {
  '3': [
    ['3D', '5D', 'S4:0', '4D'],
    ['5D', 'S5:1', '5D', 'S5:3', '5D'],
    ['7D', 'S7:2', '3D', '7D'],
    ['6D', '8D', 'S6:3', '6D'],
    ['7D', 'S7:3', '4D', '7D'],
    ['1D', 'S1:0', '1D', '6D'],
    ['8D', 'S8:0', '5D', '8D'],
    ['4U', 'S4:2', '4D', '7D'],
    ['5D', 'S5:4', '5D', '2D'],
    ['1D', 'S1:5', '5D', '1U'],
  ],
  '4': [
    ['3D', '5D', 'S4:2', '4D', 'S4:5', '4D'],
    ['3U', '5U', 'S4:3', '4U', 'S4:4', '4U'],
    ['5D', 'S5:2', '5U', 'S5:0', '5D', 'S5:4', '5U'],
    ['2D', '7D', 'S7:5', '4D', '7D'],
    ['4D', '6D', 'S5:1', '6U', '1D'],
    ['2D', '6U', 'S4:4', '4D', '9D'],
    ['8D', '1D', 'S1:4', '1D', '4D'],
    ['2D', '8D', '5D', 'S4:3', '4D'],
    ['6D', 'S6:3', '2D', '6U', '6D'],
    ['8D', '2D', 'S2:4', '2D', '5D'],
  ],
  '5': [
    ['4D', '6D', 'S5:5', '5D', 'S5:1', '5U', 'S5:4', '5D'],
    ['3D', '1D', '6D', 'S5:1', '6D', '8D'],
    ['5D', '8D', 'S6:4', '5D', '2D', '2U'],
    ['8D', '6D', '4D', 'S7:4', '5D', '1D'],
    ['3D', '9D', '7D', 'S8:5', 'S5:0', '6D', '1U'],
    ['1D', '7D', 'S1:4', 'S7:4', '4U', '1D', '7D'],
    ['4D', '9U', '9D', 'S4:4', '4D', '1D'],
    ['9D', '2D', 'S2:1', '5D', '2D', '7U'],
    ['3D', '5D', '9D', 'S3:1', '3U', '7D'],
    ['1D', '5U', '3D', 'S2:4', '1D', '5D'],
  ],
  '6': [
    ['2D', '4D', '6D', '8D', 'S3:0', 'S7:2', '3D', '7D'],
    ['3D', '5D', 'S4:2', '4D', 'S4:3', '3D', '5D', 'S4:5', '4D'],
    ['5D', '2U', 'S3:2', '2D', '8D', 'S6:2', '6D', 'S4:3', '4D'],
    ['4D', '9U', '2D', 'S2:0', '2D', 'S2:2', '6D', '2D'],
    ['9D', '5D', '2D', 'S3:1', 'S9:0', '3D', '3U', '9D'],
    ['7D', '5D', 'S7:1', '3D', '1D', 'S4:2', '7D', '2D'],
    ['1D', '8D', '6D', 'S7:1', 'S1:3', '1D', '7D', '4D'],
    ['9U', '3D', 'S3:1', '3D', '6D', 'S7:4', 'S3:2', '3D', '7D'],
    ['2D', '6U', 'S4:4', '3U', '9D', 'S7:4', '8D', '6D'],
    ['9U', '6D', '2D', 'S2:5', 'S6:1', '9D', '6D', '2D'],
  ],
  '12': [
    ['3D', '5D', 'S5:3', '1D', '8D', '5D', '2D', 'S5:4', 'S8:1', '8D', 'S2:4', '2D', 'S8:5', '8D', '5D', '8U', '8D'],
    ['3D', '9D', '1D', '5D', '7D', '2D', 'S8:0', 'S5:5', '5U', '7D', 'S3:3', '9D', 'S7:3', '5D', '7D', '2D'],
    ['2D', '4D', '6D', '8U', 'S5:3', 'S8:0', '3D', '5D', '8D', 'S7:2', '7D', '4D', 'S4:2', '4D', 'S4:4', '4U', '4D'],
    ['2D', '5D', 'S5:4', '9D', 'S2:3', '2D', 'S9:1', '5D', '9D', 'S7:5', '8D', '6D', '7D', 'S3:2', '4D', '5D', '2D'],
    ['2D', '7D', '9D', '5D', 'S6:3', 'S3:2', '3U', '6D', '8D', 'S4:2', '5D', '7D', 'S6:1', '3D', '7D', '4D'],
    ['6D', '4D', '9D', 'S7:3', '1D', 'S1:4', '1D', 'S4:4', '8D', '4D', 'S3:4', 'S8:4', '8D', '4D', '2D', '2U', '4U'],
    ['8D', '5D', '2D', 'S6:5', '5D', '7D', 'S2:1', '2D', '6D', 'S2:0', '2D', 'S4:0', '5D', '3D', '4D', '4U'],
    ['1D', '7D', '3D', 'S3:3', '9D', 'S7:3', '7D', '3U', '3D', 'S3:1', '7U', '7D', '3D', 'S3:2', 'S7:3', '3D', '7D'],
    ['4D', '6D', 'S5:1', '9D', '1D', 'S2:1', 'S9:4', '4D', '2D', 'S3:2', '9D', '6D', '2D', 'S9:4', '4D', '9D', '3D'],
    ['8D', '1D', '4D', 'S8:3', 'S1:2', '8D', 'S8:5', '8D', 'S4:0', '4D', '1D', 'S3:5', '2D', '4D', '4U', '4D', '2U'],
  ],
  '18': [
    ['7U', '5D', '3D', 'S4:1', '6D', '9D', '1U', '3D', 'S4:2', '8D', 'S8:1', '1D', '2D', '5D', 'S3:4', '2D', '4D', '8D', 'S7:1', '8D', 'S3:0', '6D', '5D', '3D'],
    ['6D', '9D', 'S7:4', '8D', '3D', 'S4:5', '6D', '1D', '3D', 'S7:0', 'S4:3', '7D', '4D', '1U', '1D', 'S7:3', 'S1:2', '1D', '3D', '7D', '2D', '7U', '7D', '2U'],
    ['3D', '9D', '1D', '6D', 'S8:4', 'S5:2', '5D', '7D', '2D', 'S3:4', 'S6:4', '6D', '9D', '8D', '2D', '4D', 'S7:2', '8D', 'S4:1', '4D', '6D', '7D', '5D', '6D'],
    ['3U', '7D', '9D', '1D', '3D', 'S9:3', '5D', 'S6:1', '6D', '9D', 'S4:2', 'S8:1', '9D', '4D', '7D', '8D', 'S5:5', '5D', 'S7:1', '7D', '1U', '2D', '3D', '4D'],
    ['3D', '1D', '5D', '2D', '7D', '6D', 'S6:5', '9D', 'S9:2', '9D', 'S2:2', 'S9:5', '2D', '9D', '6D', 'S4:0', 'S8:2', '7D', '3D', '9D', '5D', '8D', '6D', '7D'],
    ['9D', '4D', 'S4:0', '7D', '4D', 'S8:2', '7D', '1D', '9D', 'S5:1', 'S8:0', '6D', '1U', '8D', 'S7:0', '4D', '1D', 'S1:5', '6D', '3D', '1D', '8D', '2D', '7D'],
    ['6D', '3D', 'S4:0', '8D', '1D', '2D', '5D', 'S8:4', 'S2:2', '8D', '2D', 'S7:5', '6D', '8D', '7D', 'S4:0', '5D', '3D', 'S4:1', '3D', '5D', '7U', '6D', '4D'],
    ['3D', '7D', '5D', 'S5:4', '1U', 'S2:4', '9D', '3D', 'S8:0', '9D', '5D', '4U', '7D', '6D', 'S9:5', '1D', '4D', '2U', '2D', 'S2:1', '2D', '9D', 'S7:4', '7D'],
    ['3D', '1D', 'S1:4', '6D', '8D', 'S5:4', '6D', '4D', 'S5:4', '6D', '1D', 'S2:3', '3U', '3D', '1D', 'S6:3', '6D', 'S5:2', '4D', '1U', '1D', '6D', '4U', '1U'],
    ['9D', '1D', '3D', '5U', '4D', 'S4:4', '7D', 'S8:3', '1U', '9D', '4D', '7D', '8D', '1D', 'S3:0', '4D', '2D', 'S8:3', '8D', '3D', 'S6:2', '7D', '5D'],
  ],
};/*PDATA_END*/
const PCARDS = [], PNAME = [], PGRP = [];
PGROUPS.forEach(g => (PDATA[g.id] || []).forEach((c, k) => { PCARDS.push(c); PNAME.push(g.id + '-' + (k + 1)); PGRP.push(g); }));
const P = { card: 1, solving: 0, solved: {}, n: 12, cups: [], sticks: [], nid: 0, drag: null, open: false };
try { const d = JSON.parse(localStorage.getItem('bardakKodlama.pop') || '{}'); if (d.n >= 1 && d.n <= 20) P.n = d.n; if (typeof d.card === 'string') P.card = d.card === '' ? 0 : Math.max(0, PNAME.indexOf(d.card) + 1) || 1; if (d.solved) P.solved = d.solved; } catch (e) {}
function saveP() { try { localStorage.setItem('bardakKodlama.pop', JSON.stringify({ n: P.n, card: P.card ? PNAME[P.card - 1] : '', solved: P.solved })); } catch (e) {} }
// P.card: 1..60 (PCARDS sırası), 0 = serbest kurma
const cname = () => PNAME[P.card - 1];
const cardSpec = () => P.card > 0 ? PCARDS[P.card - 1] : null;

// ---------- ses ----------
let AC = null;
function tone(f, ms, type = 'triangle', vol = 0.15, f2) {
  try {
    if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === 'suspended') AC.resume();
    const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime;
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + ms / 1000);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + ms / 1000);
    o.connect(g).connect(AC.destination); o.start(t); o.stop(t + ms / 1000 + 0.02);
  } catch (e) {}
}
const snd = {
  al: () => tone(620, 70),
  koy: () => tone(300, 120, 'triangle', 0.2, 180),
  cubuk: () => { tone(880, 60, 'square', 0.05); setTimeout(() => tone(1175, 70, 'square', 0.05), 60); },
  cevir: () => tone(300, 300, 'sine', 0.12, 900),
  dus: () => tone(500, 450, 'sawtooth', 0.06, 90),
};

// ---------- kurallar ----------
// p konumuna bırakılan bardak nereye oturur? (bardak 2 nokta, çubuk 2,7 nokta genişliğinde)
function cupLand(p, up, cups = P.cups, sticks = P.sticks) {
  let y = 0; const sup = [];
  for (const c of cups) {
    if (p === 0 ? c.pos !== 0 : (c.pos === 0 || Math.abs(c.pos - p) > 1)) continue;
    const ct = c.y + ((c.pos === p && c.up === up) ? NEST : 1);
    sup.push([c.pos - p, ct]); if (ct > y) y = ct;
  }
  if (p > 0) for (const s of sticks) {
    const d = s.pos - p; if (Math.abs(d) > 2) continue;
    const ct = s.y + T;
    sup.push([Math.abs(d) <= 1 ? 0 : Math.sign(d), ct]); if (ct > y) y = ct;
  }
  y = Math.round(y * 1000) / 1000;
  const stable = y === 0 || sup.some(([d, ct]) => d === 0 && Math.abs(ct - y) < 1e-6) ||
    (sup.some(([d, ct]) => d < 0 && ct >= y - 0.2) && sup.some(([d, ct]) => d > 0 && ct >= y - 0.2));
  return { y, stable };
}
// q konumuna bırakılan çubuk nereye oturur? Ortasından ya da iki ucundan desteklenmeli.
function stickLand(q, cups = P.cups, sticks = P.sticks) {
  let y = 0; const sup = [];
  for (const c of cups) { if (c.pos === 0 || Math.abs(c.pos - q) > 2) continue; const t = c.y + 1; sup.push([c.pos - q, t]); if (t > y) y = t; }
  for (const s of sticks) { if (Math.abs(s.pos - q) > 2) continue; const t = s.y + T; sup.push([s.pos - q, t]); if (t > y) y = t; }
  y = Math.round(y * 1000) / 1000;
  const top = sup.filter(([, t]) => t >= y - 0.15);
  const stable = y === 0 || top.some(([d]) => d === 0) || (top.some(([d]) => d < 0) && top.some(([d]) => d > 0));
  return { y, stable };
}
// üstünde bir şey var mı?
function cupFree(c) {
  if (c.pos === 0) return !P.cups.some(o => o !== c && o.pos === 0 && o.y > c.y);
  return !P.cups.some(o => o !== c && o.pos !== 0 && Math.abs(o.pos - c.pos) <= 1 && o.y > c.y + 0.05) &&
    !P.sticks.some(s => Math.abs(s.pos - c.pos) <= 2 && s.y > c.y + 0.05);
}
function stickFree(s) {
  return !P.cups.some(c => c.pos !== 0 && Math.abs(c.pos - s.pos) <= 2 && c.y > s.y + 0.05) &&
    !P.sticks.some(o => o !== s && Math.abs(o.pos - s.pos) <= 2 && o.y > s.y + 0.05);
}
// kartı kurallarla sırayla kurar
function buildCard(spec) {
  const cups = [], sticks = [];
  for (const it of spec) {
    if (it[0] === 'S') { const [q, ci] = it.slice(1).split(':').map(Number); sticks.push({ pos: q, y: stickLand(q, cups, sticks).y, ci: ci || 0 }); }
    else { const p = +it[0], up = it[1] === 'U'; cups.push({ pos: p, up, y: cupLand(p, up, cups, sticks).y }); }
  }
  return { cups, sticks };
}
const cardCups = spec => spec.filter(it => it[0] !== 'S').length;
function keysOf(cups, sticks) {
  return [...cups.filter(c => c.pos !== 0).map(c => 'c' + c.pos + (c.up ? 'U' : 'D') + Math.round(c.y * 100)), ...sticks.map(s => 's' + s.pos + ':' + Math.round(s.y * 100))].sort().join(',');
}
function solvedNow() { const sp = cardSpec(); if (!sp) return false; const t = buildCard(sp); return keysOf(P.cups, P.sticks) === keysOf(t.cups, t.sticks); }
function reset() {
  P.cups = []; P.sticks = [];
  const sp = cardSpec(); const n = sp ? cardCups(sp) : P.n;
  for (let k = 0; k < n; k++) { const L = cupLand(0, false); P.cups.push({ id: P.nid++, pos: 0, up: false, y: L.y }); }
}

// ---------- çizim ----------
function stickSVG(x, yb, ci, w = SW, h = SH, cls = '') {
  const [f, s] = COLS[ci % COLS.length];
  return `<g class="${cls}"><rect x="${(x - w / 2).toFixed(1)}" y="${(yb - h).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${(h / 2).toFixed(1)}" fill="${f}" stroke="${s}" stroke-width="1.6"/>` +
    `<rect x="${(x - w / 2 + h / 2 + 2).toFixed(1)}" y="${(yb - h + h * 0.22).toFixed(1)}" width="${(w - h - 4).toFixed(1)}" height="${(h * 0.22).toFixed(1)}" rx="1" fill="#fff" opacity=".45"/></g>`;
}
function itemsSVG(cups = P.cups, sticks = P.sticks, plain) {
  if (plain) return [...cups.map(c => ({ k: 'c', o: c })), ...sticks.map(s => ({ k: 's', o: s }))]
    .sort((a, b) => a.o.y - b.o.y || (a.k === 's') - (b.k === 's') || a.o.pos - b.o.pos)
    .map(({ k, o }) => k === 'c' ? cupSVG(xOf(o.pos), yOf(o.y), o.up) : stickSVG(xOf(o.pos), yOf(o.y), o.ci)).join('') + nestBadges(cups);
  const all = [...P.cups.map(c => ({ k: 'c', o: c })), ...P.sticks.map(s => ({ k: 's', o: s }))]
    .sort((a, b) => a.o.y - b.o.y || (a.k === 's') - (b.k === 's') || a.o.pos - b.o.pos);
  return all.map(({ k, o }) => k === 'c'
    ? `<g class="psCup${cupFree(o) ? ' free' : ''}" data-c="${o.id}">${cupSVG(xOf(o.pos), yOf(o.y), o.up)}</g>`
    : `<g class="psStick${stickFree(o) ? ' free' : ''}" data-s="${o.id}">${stickSVG(xOf(o.pos), yOf(o.y), o.ci)}<rect x="${xOf(o.pos) - SW / 2}" y="${yOf(o.y) - SH - 10}" width="${SW}" height="${SH + 20}" fill="#fff" fill-opacity="0"/></g>`).join('') +
    nestBadges(P.cups);
}
function palSVG() {
  let s = `<rect x="${PAL.x}" y="${PAL.y}" width="${PAL.w}" height="${PAL.h}" rx="16" fill="#fff" stroke="#9b5cf6" stroke-width="6"/>` +
    `<text x="${PAL.x + PAL.w / 2}" y="${PAL.y - 14}" text-anchor="middle" font-size="24" font-weight="800" fill="#6d28d9" font-family="'Baloo 2',sans-serif">Çubuklar</text>`;
  COLS.forEach((_, i) => { s += `<g class="psPal" data-p="${i}">${stickSVG(PAL.x + PAL.w / 2, palY(i) + 10, i, 124, 20)}<rect x="${PAL.x + 6}" y="${palY(i) - 22}" width="${PAL.w - 12}" height="52" fill="#fff" fill-opacity="0"/></g>`; });
  return s;
}
function cardSVGp(i) {
  const t = buildCard(PCARDS[i - 1]), g = PGRP[i - 1];
  const top = Math.max(1, ...t.cups.map(c => c.y + 1), ...t.sticks.map(o => o.y + T));
  const y0 = Math.min(GROUND - top * STEP - 70, 290), h = VBH - y0 - 12, w = VBW, fw = 16;
  return `<svg viewBox="0 ${y0} ${w} ${h}" class="card" role="img" aria-label="Popstick kartı ${PNAME[i - 1]}">` +
    `<rect x="0" y="${y0}" width="${w}" height="${h}" fill="${g.frame}"/>` +
    `<rect x="${fw - 3}" y="${y0 + fw - 3}" width="${w - 2 * fw + 6}" height="${h - 2 * fw + 6}" fill="${g.line}"/>` +
    `<rect x="${fw}" y="${y0 + fw}" width="${w - 2 * fw}" height="${h - 2 * fw}" fill="${g.bg}"/>` +
    `<text class="cardno" x="${fw + 8}" y="${y0 + fw + 58}">${PNAME[i - 1]}</text>` + ringsSVG() + itemsSVG(t.cups, t.sticks, true) + `</svg>`;
}
function renderSide() {
  const c = P.card, sp = c ? PCARDS[c - 1] : null, g = c ? PGRP[c - 1] : null;
  $('psCardTitle').textContent = c ? `Kart ${cname()}` + (P.solved[cname()] ? ' ✓' : '') : 'Serbest kurma';
  $('psCardSub').textContent = c ? `${cardCups(sp)} bardak, ${sp.length - cardCups(sp)} çubuk. Aynısını kur!` : 'Kart yok, istediğin kuleyi kur.';
  $('psTarget').innerHTML = c ? cardSVGp(c) : '';
  $('psTarget').hidden = !c;
  $('psFree').setAttribute('aria-pressed', !c);
  $('psNBox').hidden = !!c;
  $('psN').textContent = P.n;
  $('psGroups').innerHTML = PGROUPS.map(G => `<button class="btn small" data-g="${G.id}" aria-pressed="${g === G}" style="--gc:${G.frame}">${G.ad}</button>`).join('');
  const gg = g || PGROUPS[0];
  $('psList').innerHTML = PCARDS.map((_, i) => PGRP[i] === gg ? `<button class="btn small${P.solved[PNAME[i]] ? ' ok' : ''}" data-k="${i + 1}" aria-pressed="${c === i + 1}">${PNAME[i].split('-')[1]}</button>` : '').join('');
  $('psSolve').hidden = !c;
}
function setCard(i) {
  if (busy || P.drag) return;
  P.card = (i + PCARDS.length + 1) % (PCARDS.length + 1);
  saveP(); reset(); renderSide(); draw();
  msg(P.card ? `Kart ${cname()}: karttaki kuleyi kur. Çubuk renklerini istediğin gibi seçebilirsin.` : 'Serbest kurma: istediğin kuleyi kur.', '');
}
function confetti() {
  const pcs = Array.from({ length: 46 }, (_, i) => ({ x: Math.random() * VBW, y: -20 - Math.random() * 200, r: Math.random() * 360, c: COLS[i % 6][0], v: 300 + Math.random() * 300 }));
  [523, 659, 784, 1046, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 180, 'triangle', 0.16), i * 120));
  tween(2200, t => { $('psFx').innerHTML = pcs.map(p => `<rect x="${p.x.toFixed(0)}" y="${(p.y + p.v * t * 2.2).toFixed(0)}" width="14" height="7" fill="${p.c}" transform="rotate(${(p.r + t * 720).toFixed(0)} ${p.x.toFixed(0)} ${(p.y + p.v * t * 2.2).toFixed(0)})"/>`).join(''); })
    .then(() => { if (!busy) $('psFx').innerHTML = ''; });
}
function check() {
  if (!solvedNow()) return;
  P.solved[cname()] = 1; saveP(); renderSide();
  msg(`Harika! Kart ${cname()} tamam. 🎉`, 'ok'); confetti();
}
function draw() {
  $('psItems').innerHTML = itemsSVG();
  const cn = P.cups.filter(c => c.pos !== 0).length, sn = P.sticks.length;
  $('psCount').textContent = `Kulede ${cn} bardak, ${sn} çubuk`;
}
function stageInit() {
  $('psStage').setAttribute('viewBox', `${VB.x} ${VB.y} ${VB.w} ${VB.h}`);
  $('psStage').innerHTML =
    `<rect x="4" y="30" width="${VBW - 8}" height="${VBH - 34}" rx="10" fill="#fff" stroke="#57a5ae" stroke-width="6"/>` +
    palSVG() + ringsSVG() + `<g id="psGhost"></g><g id="psItems"></g><g id="psFx"></g><g id="psDrag"></g>`;
}
let msgT = 0;
function msg(t, kind) {
  const b = $('psMsg'); b.textContent = t; b.className = 'psMsg ' + (kind || ''); b.hidden = !t;
  clearTimeout(msgT); if (t && kind) msgT = setTimeout(() => { b.hidden = true; }, 4200);
}

// ---------- canlandırma ----------
function tween(ms, f) {
  return new Promise(res => { const t0 = performance.now(); const fr = now => { const t = Math.min(1, (now - t0) / ms); f(t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2); if (t < 1) requestAnimationFrame(fr); else res(); }; requestAnimationFrame(fr); });
}
async function fallFx(svg, x, yb, dir) {
  snd.dus();
  await tween(650, t => { $('psFx').innerHTML = `<g opacity="${1 - t * .8}" transform="translate(${dir * 60 * t} ${t * t * 120}) rotate(${dir * 95 * t} ${x} ${yb})">${svg}</g>`; });
  $('psFx').innerHTML = '';
}
let busy = false;

// ---------- sürükleme ----------
function svgPt(e) {
  const m = $('psStage').getScreenCTM(); if (!m) return { x: 0, y: 0 };
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()); return { x: p.x, y: p.y };
}
const onMat = pt => pt.x > 0 && pt.x < VBW && pt.y > 30 && pt.y < VBH;
const inPal = pt => pt.x >= PAL.x - 10 && pt.x <= PAL.x + PAL.w + 10 && pt.y >= PAL.y - 30 && pt.y <= PAL.y + PAL.h + 10;
function nearPos(x, min) { let b = min, bd = 1e9; for (let p = min; p <= 9; p++) { const d = Math.abs(xOf(p) - x); if (d < bd) { bd = d; b = p; } } return b; }
// sürüklenen şey matta nereye düşer?
function target(d, pt) {
  if (!onMat(pt)) return null;
  if (d.kind === 'c') {
    // bardağın tabanının ortası: işaretçiden aşağı
    const p = nearPos(pt.x - d.dx, 0);
    const L = cupLand(p, d.up); return { p, ...L, ok: L.stable && L.y + 1 <= TOPMAX };
  }
  const q = nearPos(pt.x - d.dx, 1);
  const L = stickLand(q); return { p: q, ...L, ok: L.stable && L.y + T <= TOPMAX };
}
function drawDrag(pt) {
  const d = P.drag; const x = pt.x - d.dx, yb = pt.y - d.dy;
  $('psDrag').innerHTML = d.kind === 'c' ? `<g class="lift">${cupSVG(x, yb, d.up)}</g>` : `<g class="lift">${stickSVG(x, yb, d.ci)}</g>`;
  const tg = target(d, pt);
  $('psGhost').innerHTML = tg && tg.ok ? (d.kind === 'c' ? `<g class="psGh">${cupSVG(xOf(tg.p), yOf(tg.y), d.up)}</g>` : `<g class="psGh">${stickSVG(xOf(tg.p), yOf(tg.y), d.ci)}</g>`) : '';
}
function down(e) {
  if (!P.open || busy || P.drag) return;
  const g = e.target.closest && e.target.closest('.psCup, .psStick, .psPal'); if (!g) return;
  const pt = svgPt(e);
  if (g.classList.contains('psPal')) {
    const ci = +g.dataset.p;
    P.drag = { kind: 's', ci, from: 'pal', dx: 0, dy: -SH / 2, id: e.pointerId, x0: e.clientX, y0: e.clientY, moved: true };
  } else if (g.classList.contains('psStick')) {
    const s = P.sticks.find(o => o.id === +g.dataset.s); if (!s) return;
    if (!stickFree(s)) { msg('Bu çubuğun üstünde bardak var. Önce üstündekileri al.', 'err'); return; }
    P.sticks = P.sticks.filter(o => o !== s);
    P.drag = { kind: 's', ci: s.ci, from: s, dx: pt.x - xOf(s.pos), dy: pt.y - yOf(s.y), id: e.pointerId, x0: e.clientX, y0: e.clientY, moved: false };
  } else {
    const c = P.cups.find(o => o.id === +g.dataset.c); if (!c) return;
    let pick = c;
    if (c.pos === 0) pick = P.cups.filter(o => o.pos === 0).sort((a, b) => b.y - a.y)[0];   // depodan en üsttekini al
    if (!cupFree(pick)) { msg('Bu bardağın üstünde başka bardak ya da çubuk var. Önce üsttekini al.', 'err'); return; }
    P.cups = P.cups.filter(o => o !== pick);
    P.drag = { kind: 'c', up: pick.up, from: pick, dx: pt.x - xOf(pick.pos), dy: pt.y - yOf(pick.y), id: e.pointerId, x0: e.clientX, y0: e.clientY, moved: false };
  }
  e.preventDefault();
  try { $('psStage').setPointerCapture(e.pointerId); } catch (er) {}
  snd.al(); msg(''); draw(); drawDrag(pt);
}
function move(e) {
  const d = P.drag; if (!d || e.pointerId !== d.id) return;
  if (!d.moved && Math.hypot(e.clientX - d.x0, e.clientY - d.y0) > 10) d.moved = true;
  e.preventDefault(); drawDrag(svgPt(e));
}
async function up(e, cancel) {
  const d = P.drag; if (!d || e.pointerId !== d.id) return;
  P.drag = null; const pt = svgPt(e);
  $('psGhost').innerHTML = '';
  // dokunma (sürüklemeden): bardağı çevir
  if (!d.moved && d.kind === 'c') {
    $('psDrag').innerHTML = '';
    const c = d.from; c.up = !c.up; const L = cupLand(c.pos, c.up);
    c.y = L.y; P.cups.push(c); snd.cevir(); draw(); check(); return;
  }
  if (!d.moved && d.kind === 's') { $('psDrag').innerHTML = ''; P.sticks.push(d.from); draw(); return; }
  const tg = cancel ? null : target(d, pt);
  const x0 = pt.x - d.dx, y0 = pt.y - d.dy;
  busy = true;
  try {
    if (d.kind === 's') {
      if (!tg) {   // kutuya ya da matın dışına bırakıldı: çubuk kutuya döner
        $('psDrag').innerHTML = ''; if (d.from !== 'pal') snd.al(); draw(); return;
      }
      if (!tg.ok) {
        $('psDrag').innerHTML = '';
        await fallFx(stickSVG(xOf(tg.p), yOf(tg.y), d.ci), xOf(tg.p), yOf(tg.y), tg.p >= 5 ? 1 : -1);
        msg(tg.y + T > TOPMAX ? 'Çok yükseldi, daha yukarı koyamayız.' : 'Çubuk düştü! Ortasından ya da iki ucundan bardağa dayanmalı.', 'err');
        draw(); return;
      }
      await tween(160, t => { $('psDrag').innerHTML = stickSVG(x0 + (xOf(tg.p) - x0) * t, y0 + (yOf(tg.y) - y0) * t, d.ci); });
      $('psDrag').innerHTML = '';
      P.sticks.push({ id: P.nid++, pos: tg.p, y: tg.y, ci: d.ci }); snd.cubuk(); draw(); check();
      return;
    }
    // bardak
    const home = () => { const c = d.from; c.pos = 0; c.y = cupLand(0, c.up).y; P.cups.push(c); };
    if (!tg) { $('psDrag').innerHTML = ''; home(); snd.koy(); draw(); return; }
    if (!tg.ok) {
      $('psDrag').innerHTML = '';
      if (tg.y + 1 > TOPMAX) { home(); msg('Kule çok yükseldi, daha yukarı koyamayız.', 'err'); draw(); return; }
      await fallFx(cupSVG(xOf(tg.p), yOf(tg.y), d.up), xOf(tg.p), yOf(tg.y), tg.p >= 5 ? 1 : -1);
      home(); msg('Bardak devrildi! Altında iki yanda da bardak ya da bir çubuk olmalı.', 'err'); draw(); return;
    }
    await tween(160, t => { $('psDrag').innerHTML = cupSVG(x0 + (xOf(tg.p) - x0) * t, y0 + (yOf(tg.y) - y0) * t, d.up); });
    $('psDrag').innerHTML = '';
    const c = d.from; c.pos = tg.p; c.y = tg.y; P.cups.push(c); snd.koy(); draw(); check();
  } finally { busy = false; }
}

// ---------- çöz: kartın kuruluşunu adım adım, yavaşça gösterir ----------
let solveTok = 0;
function setSolveUI(on) {
  P.solving = on ? 1 : 0;
  $('psSolve').textContent = on ? '■ Dur' : '💡 Çöz';
  $('psSolve').classList.toggle('stop', on);
}
async function arc(svgAt, x0, y0, x1, y1, ms, tok) {
  const yt = Math.max(70, Math.min(y0, y1) - 110);
  const l1 = Math.abs(y0 - yt), l2 = Math.abs(x1 - x0), l3 = Math.abs(y1 - yt), L = l1 + l2 + l3 || 1;
  await tween(ms, t => {
    if (tok !== solveTok) return;
    let d = t * L, x, y, k;
    if (d <= l1) { x = x0; y = y0 + (yt - y0) * (d / (l1 || 1)); k = 0; }
    else if (d <= l1 + l2) { x = x0 + (x1 - x0) * ((d - l1) / (l2 || 1)); y = yt; k = (d - l1) / (l2 || 1); }
    else { x = x1; y = yt + (y1 - yt) * ((d - l1 - l2) / (l3 || 1)); k = 1; }
    $('psDrag').innerHTML = `<g class="lift">${svgAt(x, y, k)}</g>`;
  });
  $('psDrag').innerHTML = '';
}
async function solve() {
  if (busy || P.drag || !P.card) return;
  const sp = PCARDS[P.card - 1], tok = ++solveTok;
  if (P.sticks.length || P.cups.some(c => c.pos !== 0 || c.up)) { await collect(true); if (tok !== solveTok) return; }
  reset(); draw();
  busy = true; setSolveUI(true);
  try {
    let i = 0;
    for (const it of sp) {
      if (tok !== solveTok) break;
      i++; msg(`Çözüm: ${i}. adım / ${sp.length}`, '');
      if (it[0] === 'S') {
        const [q, ci] = it.slice(1).split(':').map(Number);
        const L = stickLand(q);
        snd.al();
        await arc((x, y) => stickSVG(x, y, ci), PAL.x + PAL.w / 2, palY(ci) + 10, xOf(q), yOf(L.y), 1500, tok);
        if (tok !== solveTok) break;
        P.sticks.push({ id: P.nid++, pos: q, y: L.y, ci }); snd.cubuk();
      } else {
        const p = +it[0], upc = it[1] === 'U';
        const dep = P.cups.filter(c => c.pos === 0).sort((a, b) => b.y - a.y)[0]; if (!dep) break;
        P.cups = P.cups.filter(c => c !== dep); draw();
        const L = cupLand(p, upc);
        snd.al();
        await arc((x, y, k) => cupSVG(x, y, upc && k >= 0.5 ? true : dep.up), X0, yOf(dep.y), xOf(p), yOf(L.y), 1600, tok);
        if (tok !== solveTok) { dep.pos = 0; dep.y = cupLand(0, dep.up).y; P.cups.push(dep); draw(); break; }
        dep.pos = p; dep.up = upc; dep.y = L.y; P.cups.push(dep); snd.koy();
      }
      draw();
      await tween(450, () => {});
    }
    if (tok === solveTok) msg('Çözüm bitti. Şimdi Topla deyip siz kurun!', 'ok');
    else msg('Çözüm durdu.', 'info');
  } finally { busy = false; setSolveUI(false); }
}

// ---------- düğmeler ----------
async function collect(quiet) {
  if (busy || P.drag) { if (P.solving) { P.solving = 0; solveTok++; } return; }
  if (!P.sticks.length && !P.cups.some(c => c.pos !== 0 || c.up)) { if (!quiet) msg('Bütün bardaklar zaten depoda.', 'info'); return; }
  busy = true;
  const from = [...P.cups.map(c => ({ k: 'c', o: c, x: xOf(c.pos), y: yOf(c.y) })), ...P.sticks.map(s => ({ k: 's', o: s, x: xOf(s.pos), y: yOf(s.y) }))];
  const keep = P.cups.slice(); P.cups = []; P.sticks = []; draw();
  let di = 0;
  const dest = from.map(it => it.k === 's' ? { x: PAL.x + PAL.w / 2, y: palY(it.o.ci) + 10 } : { x: X0, y: yOf(Math.min(di++, 19) * NEST) });
  tone(523, 120); setTimeout(() => tone(392, 160), 120);
  await tween(700, t => {
    $('psFx').innerHTML = from.map((it, i) => {
      const x = it.x + (dest[i].x - it.x) * t, y = it.y + (dest[i].y - it.y) * t - Math.sin(t * Math.PI) * 60;
      return it.k === 's' ? `<g opacity="${1 - t * .6}">${stickSVG(x, y, it.o.ci)}</g>` : cupSVG(x, y, it.o.up && t < .5);
    }).join('');
  });
  $('psFx').innerHTML = '';
  if (!cardSpec()) P.n = keep.length; reset(); draw(); busy = false;
  if (!quiet) msg('Hepsi toplandı. Yeni kule kurabiliriz!', 'ok');
}
function setN(n) {
  if (busy || P.drag) return;
  n = Math.max(1, Math.min(20, n));
  const inDepot = P.cups.filter(c => c.pos === 0).sort((a, b) => a.y - b.y);
  const total = P.cups.length;
  if (n > total) { for (let k = total; k < n; k++) { const L = cupLand(0, false); P.cups.push({ id: P.nid++, pos: 0, up: false, y: L.y }); } }
  else if (n < total) {
    const take = Math.min(total - n, inDepot.length);
    if (!take) { msg('Depoda bardak kalmadı. Önce Topla.', 'info'); return; }
    const gone = new Set(inDepot.slice(inDepot.length - take).map(c => c.id));
    P.cups = P.cups.filter(c => !gone.has(c.id));
  }
  P.n = P.cups.length; $('psN').textContent = P.n; saveP();
  draw();
}
function open() {
  P.open = true; $('psScreen').hidden = false; document.body.classList.add('popOpen');
  if (!P.cups.length) reset();
  renderSide(); draw();
  msg('Bardağı depodan sürükle. Renkli çubuğu bardakların üstüne koy. Bardağa dokununca çevrilir.', '');
}
function close() { P.open = false; $('psScreen').hidden = true; document.body.classList.remove('popOpen'); }

function init() {
  if (!$('psScreen')) return;
  stageInit(); reset();
  const st = $('psStage');
  st.addEventListener('pointerdown', down);
  st.addEventListener('pointermove', move, { passive: false });
  st.addEventListener('pointerup', e => up(e, false));
  st.addEventListener('pointercancel', e => up(e, true));
  $('modePop').onclick = open;
  $('psBack').onclick = close;
  $('psCollect').onclick = () => collect();
  $('psMinus').onclick = () => setN(P.n - 1);
  $('psPlus').onclick = () => setN(P.n + 1);
  $('psPrev').onclick = () => setCard(P.card - 1);
  $('psNext').onclick = () => setCard(P.card + 1);
  $('psFree').onclick = () => setCard(0);
  $('psList').onclick = e => { const b = e.target.closest('[data-k]'); if (b) setCard(+b.dataset.k); };
  $('psGroups').onclick = e => { const b = e.target.closest('[data-g]'); if (b) setCard(PGRP.findIndex(g => g.id === b.dataset.g) + 1); };
  $('psSolve').onclick = () => { if (P.solving) { P.solving = 0; solveTok++; } else solve(); };
  const big = () => { if (P.card) { $('psBigCard').innerHTML = cardSVGp(P.card); $('psBig').hidden = false; } };
  $('psTarget').onclick = big;
  $('psTarget').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); big(); } };
  $('psBig').onclick = () => { $('psBig').hidden = true; };
  $('psFs').onclick = () => { try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); } catch (e) {} };
  // Popstick açıkken robot oyununun klavye kısayolları çalışmasın
  window.addEventListener('keydown', e => { if (!P.open || e.key === 'F11') return; if (e.key === 'Escape' && !$('psBig').hidden) $('psBig').hidden = true; e.stopPropagation(); }, true);
}
if (typeof module !== 'undefined') module.exports = { P, PCARDS, PNAME, PGROUPS, PDATA, buildCard, keysOf, solvedNow, cardCups, cupLand, stickLand, cupFree, stickFree, reset, T };
else init();
}
