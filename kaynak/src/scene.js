// Bardak Robotu 5x5: 2.5D sahne (önden-üstten eğik, perspektifli)
const SW = 600, SH = 620, PD = 16, PF = 1728, PHC = 12.8, PCX = 300, PHOR = 590 - 12.8 * 108;
const CUP_H = 0.4, CUP_RB = 0.26, CUP_RT = 0.18, CARRY = 0.56, FORK0 = 0.04, ROB_OFF = 0.32;
const VBY = 140, VBH = SH - VBY;
// dünya: X sağa (-2.5..2.5), Z derinlik (0 ön .. 5 arka), h yukarı
function P(X, Z, h = 0) { const s = PF / (PD + Z); return [PCX + X * s, PHOR + PHC * s - h * s, s]; }
const kOf = Z => PHC / (PD + Z);
const cellW = (x, y) => [x - 2, 4.5 - y];          // kare merkezi -> dünya
const f1 = n => n.toFixed(1);
const poly = (pts, attr) => `<path d="M${pts.map(p => f1(p[0]) + ' ' + f1(p[1])).join('L')}Z" ${attr}/>`;
function matSVG3() {
  let s = poly([P(-2.62, -0.12), P(2.62, -0.12), P(2.62, 5.12), P(-2.62, 5.12)], 'fill="#57a5ae"');
  s += poly([P(-2.62, -0.12), P(2.62, -0.12), P(2.62, -0.12, -0.12), P(-2.62, -0.12, -0.12)], 'fill="#3f858d"');
  for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) {
    const X = x - 2.5, Z = 4 - y, g = 0.035;
    s += poly([P(X + g, Z + g), P(X + 1 - g, Z + g), P(X + 1 - g, Z + 1 - g), P(X + g, Z + 1 - g)], `fill="${(x + y) % 2 ? '#fbf7ec' : '#ffffff'}"`);
  }
  return s;
}
function cellQuad(x, y, inset, attr) { const X = x - 2.5, Z = 4 - y, g = inset; return poly([P(X + g, Z + g), P(X + 1 - g, Z + g), P(X + 1 - g, Z + 1 - g), P(X + g, Z + 1 - g)], attr); }
function ellipseAt(X, Z, h, r, attr) { const [sx, sy, s] = P(X, Z, h); return `<ellipse cx="${f1(sx)}" cy="${f1(sy)}" rx="${f1(r * s)}" ry="${f1(r * s * kOf(Z))}" ${attr}/>`; }
function startSVG3(L) {
  const [x, y] = L.start, [X, Z] = cellW(x, y), [sx, sy, s] = P(X, Z - 0.36);
  return cellQuad(x, y, 0.08, 'fill="none" stroke="#ffb703" stroke-width="4" stroke-dasharray="2 8" stroke-linecap="round"') +
    `<text x="${f1(sx)}" y="${f1(sy)}" text-anchor="middle" class="lbl" font-size="${f1(s * .15)}">Başla</text>`;
}
function goalSVG3(x, y, want, done) {
  const [X, Z] = cellW(x, y), top = COLORS[want[want.length - 1]];
  let s = cellQuad(x, y, 0.06, `fill="${top.c}" opacity=".12"`);
  s += ellipseAt(X, Z, 0, 0.36, `fill="none" stroke="${top.c}" stroke-width="4" stroke-dasharray="8 6"`);
  const [sx, sy, sc] = P(X, Z); const k = sc / 108;
  s += `<g transform="translate(${f1(sx)} ${f1(sy)}) scale(${f1(k * 1.0)} ${f1(k * kOf(Z))})"><path d="M0-15l4.4 9.6 10.6 1.2-7.9 7.1 2.2 10.4L0 8.9l-9.3 5.4 2.2-10.4-7.9-7.1 10.6-1.2Z" fill="${done ? '#ffb703' : top.c}" opacity="${done ? 1 : .6}"/></g>`;
  return s;
}
// hedef tabelası: karenin sol arka köşesinde, ayakta duran küçük kart
function signSVG3(x, y, want) {
  const [X, Z] = cellW(x, y), top = COLORS[want[want.length - 1]];
  const [bx, by, s] = P(X - 0.38, Z + 0.34, 0), k = s / 108;
  const H = 15 * want.length + 8;
  return `<g transform="translate(${f1(bx)} ${f1(by)}) scale(${f1(k * 1.25)})"><rect x="-1.5" y="-10" width="3" height="10" fill="#8a776c"/><rect x="-14" y="${-10 - H}" width="28" height="${H}" rx="5" fill="#fff" stroke="${top.c}" stroke-width="2"/>${miniTower(0, -14, want, true)}</g>`;
}
function rockSVG3(x, y) {
  const [X, Z] = cellW(x, y), [sx, sy, s] = P(X, Z), k = s / 108, ky = kOf(Z) / 0.7;
  return `<g transform="translate(${f1(sx)} ${f1(sy)}) scale(${f1(k)})"><ellipse cx="2" cy="2" rx="44" ry="${f1(26 * ky)}" fill="rgba(0,0,0,.14)"/>` +
    `<path d="M-42 4C-44-18-30-40-6-46 14-52 38-38 42-14 46 2 40 10 30 12 8 16-24 16-42 4Z" fill="#9aa3a8" stroke="#5b6670" stroke-width="3" stroke-linejoin="round"/>` +
    `<path d="M-30-14C-24-30-10-38 6-40" fill="none" stroke="#cfd6da" stroke-width="6" stroke-linecap="round"/>` +
    `<path d="M-42 4C-24 16 8 16 30 12 40 10 46 2 42-14 40 0 22 6-2 6-22 6-36 2-42 4Z" fill="#7b858b"/></g>`;
}
// ağzı aşağı bardak, tabanı h yüksekliğinde
function cupSVG3(X, Z, h, c, ghost) {
  const C = COLORS[c] || COLORS.r, [sx, sb, s] = P(X, Z, h), [, st] = P(X, Z, h + CUP_H), k = kOf(Z);
  const rb = CUP_RB * s, rt = CUP_RT * s, eb = rb * k, et = rt * k;
  const body = `M${f1(sx - rb)} ${f1(sb)}A${f1(rb)} ${f1(eb)} 0 0 0 ${f1(sx + rb)} ${f1(sb)}L${f1(sx + rt)} ${f1(st)}A${f1(rt)} ${f1(et)} 0 0 1 ${f1(sx - rt)} ${f1(st)}Z`;
  const bandY = sb - (sb - st) * 0.16, rbn = rb - (rb - rt) * 0.16;
  if (ghost) return `<path d="${body}" fill="none" stroke="${C.c}" stroke-width="2.5" stroke-dasharray="6 4"/>`;
  return `<g><path d="${body}" fill="${C.c}" stroke="#4d4d44" stroke-width="2" stroke-linejoin="round"/>` +
    `<path d="M${f1(sx - rb * .55)} ${f1(sb + eb * .55)}L${f1(sx - rt * .5)} ${f1(st + et * .6)}" stroke="#fff" stroke-opacity=".45" stroke-width="${f1(s * .05)}" stroke-linecap="round"/>` +
    `<path d="M${f1(sx - rb)} ${f1(sb)}A${f1(rb)} ${f1(eb)} 0 0 0 ${f1(sx + rb)} ${f1(sb)}L${f1(sx + rbn)} ${f1(bandY)}A${f1(rbn)} ${f1(rbn * k)} 0 0 1 ${f1(sx - rbn)} ${f1(bandY)}Z" fill="#fff" fill-opacity=".55"/>` +
    `<ellipse cx="${f1(sx)}" cy="${f1(st)}" rx="${f1(rt)}" ry="${f1(et)}" fill="${C.i}" stroke="#4d4d44" stroke-width="1.8"/></g>`;
}
// kutunun görünen yüzleri: merkez (X,Z), yön açısı a (derece, 0 = arkaya/yukarı), yerel u (sağ) v (ileri)
function boxSVG3(X, Z, a, u0, u1, v0, v1, h0, h1, top, side, side2) {
  const r = a * Math.PI / 180, fx = Math.sin(r), fz = Math.cos(r), rx = Math.cos(r), rz = -Math.sin(r);
  const W = (u, v) => [X + u * rx + v * fx, Z + u * rz + v * fz];
  const c = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => W(u, v));
  let s = '';
  for (let i = 0; i < 4; i++) {
    const A = c[i], B = c[(i + 1) % 4], mx = (A[0] + B[0]) / 2, mz = (A[1] + B[1]) / 2;
    const nx = B[1] - A[1], nz = -(B[0] - A[0]);           // dışa doğru normal (saat yönü sırası)
    const cxw = (c[0][0] + c[2][0]) / 2, czw = (c[0][1] + c[2][1]) / 2;
    const out = (mx - cxw) * nx + (mz - czw) * nz > 0 ? 1 : -1;
    if (out * (nx * (0 - mx) + nz * (-PD - mz)) > 0)
      s += poly([P(A[0], A[1], h0), P(B[0], B[1], h0), P(B[0], B[1], h1), P(A[0], A[1], h1)], `fill="${Math.abs(nx) > Math.abs(nz) ? side : (side2 || side)}" stroke="rgba(0,0,0,.35)" stroke-width="1.2" stroke-linejoin="round"`);
  }
  s += poly(c.map(p => P(p[0], p[1], h1)), `fill="${top}" stroke="rgba(0,0,0,.35)" stroke-width="1.2" stroke-linejoin="round"`);
  return s;
}
// robot parçaları: [{z, svg}] ; rob = {x, y (kare, ondalıklı), a (derece), h (çatal yüksekliği)}
function robotItems3(rob, held) {
  const [cx0, cz0] = cellW(rob.x, rob.y), r = rob.a * Math.PI / 180, fx = Math.sin(r), fz = Math.cos(r);
  const X = cx0 - fx * ROB_OFF, Z = cz0 - fz * ROB_OFF, a = rob.a;
  const at = (u, v) => [X + u * Math.cos(r) + v * fx, Z - u * Math.sin(r) + v * fz];
  const items = [];
  const add = (u, v, svg, dz = 0) => { const p = at(u, v); items.push({ z: p[1] - dz, svg }); };
  // gölge
  const sh = ellipseAt(X, Z, 0, 0.42, 'fill="rgba(0,0,0,.16)"');
  items.push({ z: 99, svg: sh });
  // paletler
  for (const su of [-1, 1]) add(su * 0.31, 0, boxSVG3(X, Z, a, su * 0.25, su * 0.37, -0.3, 0.24, 0, 0.2, '#374151', '#1f2937', '#111827'));
  // gövde
  let body = boxSVG3(X, Z, a, -0.25, 0.25, -0.3, 0.2, 0.08, 0.3, '#ffd35a', '#ffc21a', '#f2b200');
  // yüz (üstün ön kenarında gözler)
  for (const eu of [-0.1, 0.1]) { const [ex, ez] = at(eu, 0.1), [px, py, s] = P(ex, ez, 0.305); body += `<ellipse cx="${f1(px)}" cy="${f1(py)}" rx="${f1(s * .07)}" ry="${f1(s * .07 * kOf(ez) * 1.3)}" fill="#fff" stroke="#9a6a00" stroke-width="1"/>`; const [qx, qz] = at(eu, 0.12), [qx2, qy2] = P(qx, qz, 0.31); body += `<circle cx="${f1(qx2)}" cy="${f1(qy2)}" r="${f1(s * .032)}" fill="#1d1d1b"/>`; }
  { const [m1x, m1z] = at(-0.07, -0.02), [m2x, m2z] = at(0.07, -0.02), [mcx, mcz] = at(0, -0.06); const A = P(m1x, m1z, 0.305), B = P(m2x, m2z, 0.305), C = P(mcx, mcz, 0.305); body += `<path d="M${f1(A[0])} ${f1(A[1])}Q${f1(C[0])} ${f1(C[1])} ${f1(B[0])} ${f1(B[1])}" fill="none" stroke="#1d1d1b" stroke-width="2" stroke-linecap="round"/>`; }
  add(0, -0.05, body);
  // direk (iki ray) ve üst çubuk
  for (const su of [-1, 1]) add(su * 0.2, 0.235, boxSVG3(X, Z, a, su * 0.2 - 0.03, su * 0.2 + 0.03, 0.2, 0.26, 0.1, 1.2, '#cbd5e1', '#94a3b8', '#7c8a9c'), 0.01);
  add(0, 0.23, boxSVG3(X, Z, a, -0.24, 0.24, 0.2, 0.26, 1.16, 1.22, '#cbd5e1', '#94a3b8', '#7c8a9c'), 0.02);
  // çatal (kaldıraç)
  const h = rob.h;
  let fork = boxSVG3(X, Z, a, -0.21, 0.21, 0.26, 0.34, h, h + 0.12, '#fbbf24', '#f59e0b', '#d97706');
  for (const su of [-1, 1]) fork += boxSVG3(X, Z, a, su * 0.14 - 0.04, su * 0.14 + 0.04, 0.3, 0.62, h, h + 0.04, '#fbbf24', '#f59e0b', '#d97706');
  add(0, 0.45, fork, 0.03);
  if (held) { const [hx, hz] = at(0, ROB_OFF); items.push({ z: 98, svg: ellipseAt(hx, hz, 0, 0.27, 'fill="rgba(0,0,0,.18)"') }); items.push({ z: hz - 0.04, svg: cupSVG3(hx, hz, h + 0.04, held) }); }
  return items;
}
// bütün sahne; skip = üst bardağı çizilmeyecek kare
function sceneSVG3(L, g, rob, opt = {}) {
  let s = matSVG3() + startSVG3(L);
  for (const [k, w] of Object.entries(g.goals)) { const [x, y] = k.split(',').map(Number); s += goalSVG3(x, y, w, (g.cells[k] || []).join('') === w); }
  const items = [];
  for (const [k, w] of Object.entries(g.goals)) { const [x, y] = k.split(',').map(Number); items.push({ z: cellW(x, y)[1] + 0.34, svg: signSVG3(x, y, w) }); }
  for (const k of g.rocks) { const [x, y] = k.split(',').map(Number); items.push({ z: cellW(x, y)[1], svg: rockSVG3(x, y) }); }
  for (const [k, l] of Object.entries(g.cells)) {
    const [x, y] = k.split(',').map(Number), [X, Z] = cellW(x, y);
    const list = opt.skip === k ? l.slice(0, -1) : l;
    let st = list.length ? ellipseAt(X, Z, 0, 0.33, 'fill="rgba(0,0,0,.13)"') : '';
    list.forEach((c, i) => { st += cupSVG3(X, Z, i * CUP_H, c); });
    items.push({ z: Z, svg: st });
  }
  if (rob) {
    const mx = Math.round(rob.x), my = Math.round(rob.y);
    s += cellQuad(mx, my, 0.1, 'fill="#ffd400" opacity=".38"');
    items.push(...robotItems3(rob, opt.held === undefined ? g.held : opt.held));
  }
  items.sort((a, b) => b.z - a.z);
  return s + items.map(i => i.svg).join('');
}
function levelSVG(L, opt = {}) {
  const g = makeGame(L);
  return `<svg viewBox="0 ${VBY} ${SW} ${VBH}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Bölüm haritası">` +
    sceneSVG3(L, g, { x: L.start[0], y: L.start[1], a: L.start[2] * 90, h: FORK0 }) +
    (opt.label ? `<text x="${SW - 20}" y="${SH - 20}" text-anchor="end" class="lvlno">${opt.label}</text>` : '') + `</svg>`;
}
if (typeof module !== 'undefined') module.exports = { SW, SH, VBY, VBH, P, cellW, sceneSVG3, levelSVG, cupSVG3, CUP_H, CARRY, FORK0, ROB_OFF };
