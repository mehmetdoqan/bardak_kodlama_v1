// Bardak Robotu 5x5: çizim (üstten görünüş)
const VB = 600, M0 = 20, CELL = 112;
const cx = x => M0 + CELL * x + CELL / 2, cy = y => M0 + CELL * y + CELL / 2;
function matSVG() {
  let s = `<rect x="${M0 - 6}" y="${M0 - 6}" width="${CELL * 5 + 12}" height="${CELL * 5 + 12}" rx="14" fill="#57a5ae"/>`;
  for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++)
    s += `<rect x="${M0 + CELL * x + 2}" y="${M0 + CELL * y + 2}" width="${CELL - 4}" height="${CELL - 4}" rx="8" fill="${(x + y) % 2 ? '#fbf7ec' : '#ffffff'}"/>`;
  return s;
}
function startSVG(L) {
  const [x, y] = L.start;
  return `<rect x="${M0 + CELL * x + 8}" y="${M0 + CELL * y + 8}" width="${CELL - 16}" height="${CELL - 16}" rx="10" fill="none" stroke="#ffb703" stroke-width="5" stroke-dasharray="2 9" stroke-linecap="round"/>` +
    `<text x="${cx(x)}" y="${M0 + CELL * y + CELL - 12}" text-anchor="middle" class="lbl">Başla</text>`;
}
function rockSVG(x, y) {
  const a = cx(x), b = cy(y);
  return `<g><ellipse cx="${a + 3}" cy="${b + 30}" rx="40" ry="9" fill="rgba(0,0,0,.12)"/>` +
    `<path d="M${a - 38} ${b + 26}L${a - 30} ${b - 10}L${a - 8} ${b - 32}L${a + 20} ${b - 26}L${a + 38} ${b + 2}L${a + 32} ${b + 28}Z" fill="#9aa3a8" stroke="#5b6670" stroke-width="3" stroke-linejoin="round"/>` +
    `<path d="M${a - 26} ${b - 6}L${a - 6} ${b - 24}L${a + 14} ${b - 20}" fill="none" stroke="#cfd6da" stroke-width="5" stroke-linecap="round"/></g>`;
}
// üstten bardak (ağzı yukarı): dış halka renkli, iç açık
function cupTop(a, b, c, r = 30) {
  const C = COLORS[c] || COLORS.r;
  return `<circle cx="${a}" cy="${b}" r="${r}" fill="${C.c}" stroke="#4d4d44" stroke-width="2.5"/>` +
    `<circle cx="${a}" cy="${b}" r="${r * .72}" fill="${C.i}" stroke="rgba(0,0,0,.25)" stroke-width="1.5"/>` +
    `<circle cx="${a}" cy="${b}" r="${r * .38}" fill="${C.c}" opacity=".55"/>`;
}
// yandan küçük kule simgesi (alttan üste renkler)
function miniTower(a, b, list, dashed) {
  let s = '';
  list.split('').forEach((c, i) => {
    const y = b - i * 15, C = COLORS[c];
    s += `<path d="M${a - 9} ${y}H${a + 9}L${a + 12} ${y - 14}H${a - 12}Z" fill="${dashed ? C.i : C.c}" stroke="${dashed ? C.c : '#4d4d44'}" stroke-width="2"${dashed ? ' stroke-dasharray="3 2"' : ''}/>`;
  });
  return s;
}
function stackSVG(x, y, list) {
  const a = cx(x), b = cy(y); let s = `<ellipse cx="${a}" cy="${b + 6}" rx="34" ry="30" fill="rgba(0,0,0,.10)"/>`;
  list.forEach((c, i) => { s += cupTop(a, b - i * 9, c, 30 - i * 1.5); });
  if (list.length > 1) s += `<g transform="translate(${a + 38} ${b + 40})"><rect x="-17" y="${-16 * list.length - 2}" width="34" height="${16 * list.length + 6}" rx="6" fill="#fff" stroke="#c9c1ae" stroke-width="1.5"/>${miniTower(0, 0, list.join(''))}</g>`;
  return s;
}
function goalSVG(x, y, want, done) {
  const a = cx(x), b = cy(y), top = COLORS[want[want.length - 1]];
  let s = `<rect x="${M0 + CELL * x + 6}" y="${M0 + CELL * y + 6}" width="${CELL - 12}" height="${CELL - 12}" rx="10" fill="${top.c}" opacity=".10"/>`;
  s += `<circle cx="${a}" cy="${b}" r="36" fill="none" stroke="${top.c}" stroke-width="5" stroke-dasharray="9 7"/>`;
  s += `<path d="M${a} ${b - 13}l4 9 10 1-7.5 6.5 2.3 9.7L${a} ${b + 8.6}l-8.8 4.6 2.3-9.7-7.5-6.5 10-1Z" fill="${done ? '#ffb703' : top.c}" opacity="${done ? 1 : .55}"/>`;
  s += `<g transform="translate(${a - 36} ${b + 46}) scale(1.3)"><rect x="-15" y="${-15 * want.length - 3}" width="30" height="${15 * want.length + 6}" rx="6" fill="#fff" stroke="${top.c}" stroke-width="1.5"/>${miniTower(0, 0, want, true)}</g>`;
  return s;
}
// robot: merkez (0,0), yukarı bakar; döndürmeyi çağıran yapar
function robotSVG(held, lift = 0) {
  let s = `<ellipse cx="3" cy="6" rx="48" ry="50" fill="rgba(0,0,0,.14)"/>`;
  for (const sx of [-1, 1]) s += `<rect x="${sx * 44 - 9}" y="-30" width="18" height="60" rx="7" fill="#1f2937"/>` +
    [-20, -8, 4, 16].map(t => `<rect x="${sx * 44 - 9}" y="${t}" width="18" height="4" fill="#4b5563"/>`).join('');
  s += `<rect x="-36" y="-40" width="72" height="80" rx="18" fill="#ffc21a" stroke="#9a6a00" stroke-width="3"/>`;
  s += `<rect x="-26" y="-50" width="10" height="20" rx="3" fill="#94a3b8" stroke="#334155" stroke-width="2"/><rect x="16" y="-50" width="10" height="20" rx="3" fill="#94a3b8" stroke="#334155" stroke-width="2"/>`;
  s += `<circle cx="-14" cy="-24" r="8" fill="#fff"/><circle cx="14" cy="-24" r="8" fill="#fff"/><circle cx="-14" cy="-26" r="4" fill="#1d1d1b"/><circle cx="14" cy="-26" r="4" fill="#1d1d1b"/>`;
  s += `<path d="M-8-13Q0-8 8-13" fill="none" stroke="#1d1d1b" stroke-width="2.5" stroke-linecap="round"/>`;
  s += `<circle cx="0" cy="12" r="22" fill="#f59e0b" stroke="#9a6a00" stroke-width="2"/>`;
  if (held) s += `<g transform="translate(0 ${12 - lift * 6}) scale(${0.9 + lift * 0.1})">${cupTop(0, 0, held, 27)}</g>`;
  return s;
}
function levelSVG(L, opt = {}) {
  const g = makeGame(L);
  let s = `<svg viewBox="0 0 ${VB} ${VB}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Bölüm haritası">` + matSVG() + startSVG(L);
  for (const [k, w] of Object.entries(L.goals)) { const [x, y] = k.split(',').map(Number); s += goalSVG(x, y, w); }
  for (const k of L.rocks) { const [x, y] = k.split(',').map(Number); s += rockSVG(x, y); }
  for (const [k, c] of Object.entries(g.cells)) { const [x, y] = k.split(',').map(Number); s += stackSVG(x, y, c); }
  const [x, y, d] = L.start;
  s += `<g transform="translate(${cx(x)} ${cy(y)}) rotate(${d * 90})">${robotSVG(null)}</g>`;
  if (opt.label) s += `<text x="${VB - 26}" y="${VB - 26}" text-anchor="end" class="lvlno">${opt.label}</text>`;
  return s + `</svg>`;
}
if (typeof module !== 'undefined') module.exports = { VB, M0, CELL, cx, cy, matSVG, startSVG, rockSVG, cupTop, miniTower, stackSVG, goalSVG, robotSVG, levelSVG };
