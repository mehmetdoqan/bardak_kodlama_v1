// Bardak Robotu 5x5: Three.js ile 3B sahne
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const CUP_H = 0.32, CUP_RW = 0.22, CUP_RN = 0.15, CARRY = 1.0, FORK0 = 1.0;
const COLS = { r: 0xe30613, s: 0xf5c400, m: 0x009fe3, y: 0x00a651 };
const COLS_LIGHT = { r: 0xff8a8a, s: 0xffe27a, m: 0x8fd6f7, y: 0x86d39a };
const cellPos = (x, y) => new THREE.Vector3(x - 2, 0, y - 2);

function mat(color, o = {}) { return new THREE.MeshStandardMaterial({ color, roughness: o.r ?? 0.55, metalness: o.m ?? 0.05, flatShading: !!o.flat, transparent: !!o.t, opacity: o.t ?? 1 }); }
function shadowy(o, cast = true, recv = true) { o.traverse(c => { if (c.isMesh) { c.castShadow = cast; c.receiveShadow = recv; } }); return o; }
function canvasTex(w, h, draw) {
  try {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext && c.getContext('2d'); if (!g) return null;
    draw(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  } catch (e) { return null; }
}
const HEX = n => '#' + n.toString(16).padStart(6, '0');

// ---------- parçalar ----------
const cupGeo = (() => {
  // ağzı aşağı bardak: geniş ağız yerde (y=0), dar taban yukarıda
  const pts = [new THREE.Vector2(0, CUP_H), new THREE.Vector2(CUP_RN, CUP_H), new THREE.Vector2(CUP_RN + 0.004, CUP_H - 0.01), new THREE.Vector2(CUP_RW, 0.012), new THREE.Vector2(CUP_RW + 0.012, 0.004), new THREE.Vector2(CUP_RW + 0.012, 0)];
  return new THREE.LatheGeometry(pts.reverse(), 40);
})();
const bandGeo = new THREE.CylinderGeometry(CUP_RW - 0.012, CUP_RW + 0.008, 0.05, 40, 1, true);
const cupMats = {};
function cupMesh(c) {
  const g = new THREE.Group();
  const m = cupMats[c] || (cupMats[c] = mat(COLS[c] || COLS.r, { r: 0.35 }));
  const body = new THREE.Mesh(cupGeo, m); g.add(body);
  const band = new THREE.Mesh(bandGeo, cupMats.w || (cupMats.w = mat(0xffffff, { r: 0.4 }))); band.position.y = 0.035; g.add(band);
  const top = new THREE.Mesh(new THREE.CircleGeometry(CUP_RN, 32), cupMats['l' + c] || (cupMats['l' + c] = mat(COLS_LIGHT[c] || 0xffffff, { r: 0.5 })));
  top.rotation.x = -Math.PI / 2; top.position.y = CUP_H + 0.001; g.add(top);
  return shadowy(g);
}
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function rockMesh(k) {
  seed = 1000 + k.charCodeAt(0) * 31 + k.charCodeAt(2) * 7;
  const geo = new THREE.IcosahedronGeometry(0.34, 1), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const f = 0.82 + rnd() * 0.32; p.setXYZ(i, p.getX(i) * f, Math.max(-0.05, p.getY(i) * f * 0.75), p.getZ(i) * f); }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat(0x9aa3a8, { flat: true, r: 0.9 }));
  m.position.y = 0.18; m.rotation.y = rnd() * 6;
  const g = new THREE.Group(); g.add(m);
  const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.15, 0), mat(0x7b858b, { flat: true, r: 0.9 }));
  s.position.set(0.22, 0.08, 0.16); g.add(s);
  return shadowy(g);
}
function starShape(r1, r2) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const r = i % 2 ? r2 : r1, a = i * Math.PI / 5 - Math.PI / 2; const x = Math.cos(a) * r, y = Math.sin(a) * r; i ? s.lineTo(x, y) : s.moveTo(x, y); }
  return s;
}
function towerTex(want) {
  return canvasTex(128, 192, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    g.strokeStyle = HEX(COLS[want[want.length - 1]]); g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10);
    const n = want.length, ch = Math.min(46, (h - 40) / n);
    want.split('').forEach((c, i) => {
      const yb = h - 20 - i * ch, yt = yb - ch + 4;
      g.beginPath(); g.moveTo(w / 2 - 36, yb); g.lineTo(w / 2 + 36, yb); g.lineTo(w / 2 + 24, yt); g.lineTo(w / 2 - 24, yt); g.closePath();
      g.fillStyle = HEX(COLS[c]); g.fill(); g.lineWidth = 4; g.strokeStyle = '#4d4d44'; g.stroke();
    });
  });
}
function textTex(text, color) {
  return canvasTex(256, 64, (g, w, h) => { g.font = "800 44px 'Baloo 2', 'Trebuchet MS', sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(text, w / 2, h / 2 + 3); });
}

// gantri robot: iki yan ayak, üstte kiriş, ortada bardağı tutan halka
function makeRobot() {
  const R = new THREE.Group();
  const yellow = mat(0xffc21a, { r: 0.45 }), dark = mat(0x1f2937, { r: 0.8 }), grey = mat(0x94a3b8, { r: 0.35, m: 0.4 }), orange = mat(0xf59e0b, { r: 0.4 });
  const wheels = [];
  for (const sx of [-1, 1]) {
    const pod = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.16, 0.74, 3, 0.05), yellow); pod.position.set(sx * 0.36, 0.13, 0); R.add(pod);
    for (const z of [-0.24, 0.24]) {
      const wg = new THREE.Group(); wg.position.set(sx * 0.46, 0.1, z);
      const tyre = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.07, 24), dark); tyre.rotation.z = Math.PI / 2; wg.add(tyre);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.075, 12), grey); hub.rotation.z = Math.PI / 2; wg.add(hub);
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.076, 0.16, 0.025), grey); wg.add(spoke);
      R.add(wg); wheels.push(wg);
    }
    const pil = new THREE.Mesh(new RoundedBoxGeometry(0.12, 1.2, 0.14, 2, 0.04), yellow); pil.position.set(sx * 0.36, 0.78, 0); R.add(pil);
  }
  const beam = new THREE.Mesh(new RoundedBoxGeometry(0.92, 0.2, 0.34, 3, 0.07), yellow); beam.position.set(0, 1.44, 0); R.add(beam);
  // yüz (öne bakan kirişte; ön = -z)
  const white = mat(0xffffff, { r: 0.3 }), black = mat(0x111111, { r: 0.3 });
  for (const sx of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.065, 20, 14), white); e.position.set(sx * 0.13, 1.47, -0.16); e.scale.z = 0.6; R.add(e);
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.032, 14, 10), black); p.position.set(sx * 0.13, 1.48, -0.2); R.add(p);
  }
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 8, 20, Math.PI), black); smile.rotation.z = Math.PI; smile.position.set(0, 1.4, -0.172); R.add(smile);
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 8), grey); ant.position.set(0.3, 1.64, 0.05); R.add(ant);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 14, 10), mat(0xe30613, { r: 0.3 })); bulb.position.set(0.3, 1.77, 0.05); R.add(bulb);
  // önde ok (yönü göstermek için kirişin üstünde)
  const arr = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.16, 3), orange); arr.rotation.x = -Math.PI / 2; arr.position.set(0, 1.56, -0.06); R.add(arr);
  // kaldıraç halkası ve halatlar
  const lift = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(CUP_RN + 0.045, 0.022, 10, 32), orange); ring.rotation.x = Math.PI / 2; lift.add(ring);
  const ropes = [];
  for (const a of [0, 2.1, 4.2]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1, 6), grey); r.position.set(Math.cos(a) * (CUP_RN + 0.045), 0.5, Math.sin(a) * (CUP_RN + 0.045)); lift.add(r); ropes.push(r); }
  const heldG = new THREE.Group(); heldG.position.y = -CUP_H * 0.8; lift.add(heldG);
  R.add(lift);
  // gölge pulu
  shadowy(R);
  return { R, wheels, lift, ropes, heldG, bulb };
}

// ---------- dünya ----------
export function create(container, opts = {}) {
  let renderer = opts.renderer;
  if (!renderer) {
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); if (!renderer.getContext()) return null; } catch (e) { return null; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.2;
  }
  container.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1.25, 0.1, 100);
  const CAM0 = new THREE.Vector3(0, 5.5, 5.3), TGT0 = new THREE.Vector3(0, 0.15, 0.3);
  camera.position.copy(CAM0); camera.lookAt(TGT0);

  scene.add(new THREE.HemisphereLight(0xffffff, 0xe6d6b4, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 2.1); sun.position.set(-3.5, 8, 4.5); sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536); Object.assign(sun.shadow.camera, { left: -4.5, right: 4.5, top: 4.5, bottom: -4.5, near: 1, far: 20 }); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.02;
  scene.add(sun);

  // masa ve mat
  const table = new THREE.Mesh(new THREE.CircleGeometry(9, 64), mat(0xe9d3a8, { r: 0.95 })); table.rotation.x = -Math.PI / 2; table.position.y = -0.13; table.receiveShadow = true; scene.add(table);
  const frame = new THREE.Mesh(new RoundedBoxGeometry(5.36, 0.14, 5.36, 3, 0.05), mat(0x57a5ae, { r: 0.6 })); frame.position.y = -0.07; frame.receiveShadow = true; frame.castShadow = true; scene.add(frame);
  const tiles = [];
  const tileGeo = new RoundedBoxGeometry(0.93, 0.06, 0.93, 2, 0.025);
  const tileMats = [mat(0xffffff, { r: 0.9 }), mat(0xffe9b8, { r: 0.9 })];
  for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) {
    const t = new THREE.Mesh(tileGeo, tileMats[(x + y) % 2]); t.position.copy(cellPos(x, y)); t.position.y = 0.0; t.receiveShadow = true;
    t.userData.cell = x + ',' + y; scene.add(t); tiles.push(t);
  }
  const TOP = 0.031;   // karo üstü

  const staticG = new THREE.Group(); scene.add(staticG);
  const cupsG = new THREE.Group(); scene.add(cupsG);
  const mark = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshBasicMaterial({ color: 0xffd400, transparent: true, opacity: 0.45, depthWrite: false }));
  mark.rotation.x = -Math.PI / 2; mark.position.y = TOP + 0.004; scene.add(mark);
  const bot = makeRobot(); scene.add(bot.R);
  const stars = [];

  let staticKey = '', cupsKey = '', heldKey = '', wheelTurn = 0, lastPos = null;
  function buildStatic(L, g) {
    staticG.clear(); stars.length = 0;
    // başla karesi
    const [sx, sy] = L.start, sp = cellPos(sx, sy);
    const dashM = new THREE.MeshBasicMaterial({ color: 0xffb703 });
    for (let i = 0; i < 4; i++) for (let k = 0; k < 5; k++) {
      const d = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.012, 0.04), dashM), t = -0.36 + k * 0.18, e = 0.4;
      const pos = [[t, -e], [e, t], [-t, e], [-e, -t]][i];
      d.position.set(sp.x + pos[0], TOP + 0.006, sp.z + pos[1]); d.rotation.y = i % 2 ? Math.PI / 2 : 0; staticG.add(d);
    }
    const tt = textTex('Başla', '#b07800');
    if (tt) { const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.155), new THREE.MeshBasicMaterial({ map: tt, transparent: true, depthWrite: false })); lab.rotation.x = -Math.PI / 2; lab.position.set(sp.x, TOP + 0.008, sp.z + 0.3); staticG.add(lab); }
    // hedefler
    for (const [k, want] of Object.entries(g.goals)) {
      const [x, y] = k.split(',').map(Number), p = cellPos(x, y), top = want[want.length - 1], col = COLS[top];
      const tint = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.88), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.16, depthWrite: false }));
      tint.rotation.x = -Math.PI / 2; tint.position.set(p.x, TOP + 0.003, p.z); staticG.add(tint);
      const segM = new THREE.MeshBasicMaterial({ color: col });
      for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, s = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.012, 0.035), segM); s.position.set(p.x + Math.cos(a) * 0.33, TOP + 0.007, p.z + Math.sin(a) * 0.33); s.rotation.y = -a + Math.PI / 2; staticG.add(s); }
      const st = new THREE.Mesh(new THREE.ExtrudeGeometry(starShape(0.15, 0.065), { depth: 0.03, bevelEnabled: false }), mat(col, { r: 0.4 }));
      st.rotation.x = -Math.PI / 2; st.position.set(p.x, TOP + 0.01, p.z); st.userData = { k, want, col }; staticG.add(st); stars.push(st);
      // tabela
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.42, 8), mat(0x8a776c)); post.position.set(p.x - 0.36, 0.21, p.z - 0.36); staticG.add(shadowy(post));
      const tex = towerTex(want);
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.02), [mat(0xffffff), mat(0xffffff), mat(0xffffff), mat(0xffffff), tex ? new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 }) : mat(col), mat(0xffffff)]);
      board.position.set(p.x - 0.36, 0.56, p.z - 0.36); staticG.add(shadowy(board));
    }
    for (const k of g.rocks) { const [x, y] = k.split(',').map(Number), p = cellPos(x, y), r = rockMesh(k); r.position.set(p.x, TOP, p.z); staticG.add(r); }
  }
  function buildCups(g, skip) {
    cupsG.clear();
    for (const [k, l] of Object.entries(g.cells)) {
      const [x, y] = k.split(',').map(Number), p = cellPos(x, y);
      const list = skip === k ? l.slice(0, -1) : l;
      list.forEach((c, i) => { const m = cupMesh(c); m.position.set(p.x, TOP + i * CUP_H, p.z); cupsG.add(m); });
    }
  }
  function sync(st) {
    const { L, g, rob, view } = st;
    const sk = JSON.stringify([L.start, g.goals, [...g.rocks]]);
    if (sk !== staticKey) { staticKey = sk; buildStatic(L, g); }
    const skip = view && view.skip || null;
    const ck = JSON.stringify(g.cells) + '|' + skip;
    if (ck !== cupsKey) { cupsKey = ck; buildCups(g, skip); }
    const held = view && view.held !== undefined ? view.held : g.held;
    if ((held || '') !== heldKey) { heldKey = held || ''; bot.heldG.clear(); if (held) bot.heldG.add(cupMesh(held)); }
    // robot
    const p = cellPos(rob.x, rob.y);
    if (lastPos) { const d = Math.hypot(p.x - lastPos.x, p.z - lastPos.z); wheelTurn += d / 0.1; } lastPos = p.clone();
    bot.R.position.set(p.x, TOP, p.z);
    bot.R.rotation.y = -rob.a * Math.PI / 180;
    bot.wheels.forEach(w => { w.rotation.x = -wheelTurn; });
    // halka: bardağın üst (dar) kısmını tutar; rob.h = tutulan bardağın taban yüksekliği
    const ringY = rob.h + CUP_H * 0.8;
    bot.lift.position.y = ringY;
    const ropeLen = Math.max(0.02, 1.34 - ringY);
    bot.ropes.forEach(r => { r.scale.y = ropeLen; r.position.y = ropeLen / 2; });
    mark.position.x = Math.round(rob.x) - 2; mark.position.z = Math.round(rob.y) - 2;
    for (const s of stars) { const ok = (g.cells[s.userData.k] || []).join('') === s.userData.want; s.material.color.setHex(ok ? 0xffb703 : s.userData.col); s.userData.ok = ok; }
    dirty = true;
  }

  // kamera
  let controls = null;
  if (!opts.noControls) {
    controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(TGT0); controls.enablePan = false; controls.enableDamping = true; controls.dampingFactor = 0.12;
    controls.minDistance = 5; controls.maxDistance = 13; controls.minPolarAngle = 0.25; controls.maxPolarAngle = 1.2;
    controls.minAzimuthAngle = -1.2; controls.maxAzimuthAngle = 1.2; controls.update();
    controls.addEventListener('change', () => { dirty = true; });
  }
  function resetCamera() { camera.position.copy(CAM0); if (controls) { controls.target.copy(TGT0); controls.update(); } else camera.lookAt(TGT0); dirty = true; }

  // dokunma: karoyu bul (sürüklemeyi sayma)
  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2();
  let down = null;
  renderer.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
  renderer.domElement.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8) { down = null; return; }
    down = null;
    const r = renderer.domElement.getBoundingClientRect();
    v2.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(v2, camera);
    const hit = ray.intersectObjects(tiles, false)[0];
    if (hit && opts.onTap) opts.onTap(hit.object.userData.cell);
  });

  // boyut ve çizim döngüsü
  let dirty = true, w0 = 0, h0 = 0, t0 = 0;
  function resize() {
    const w = container.clientWidth || 600, h = container.clientHeight || 480;
    if (w === w0 && h === h0) return; w0 = w; h0 = h;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.fov = w / h < 1.05 ? 46 : 38; camera.updateProjectionMatrix(); dirty = true;
  }
  function tick(t) {
    resize();
    if (controls) controls.update();
    let anim = false;
    for (const s of stars) if (s.userData.ok) { s.rotation.z = t / 700; s.position.y = 0.06 + Math.sin(t / 250) * 0.03; anim = true; } else { s.rotation.z = 0; s.position.y = 0.041; }
    bot.bulb.material.emissive && bot.bulb.material.emissive.setHex(Math.sin(t / 300) > 0 ? 0x550000 : 0x000000);
    if (dirty || anim || t - t0 > 500) { renderer.render(scene, camera); dirty = false; t0 = t; }
  }
  if (!opts.manual) renderer.setAnimationLoop(tick);
  return { sync, resetCamera, render: () => { resize(); renderer.render(scene, camera); }, scene, camera, renderer, CUP_H, CARRY, FORK0 };
}
export const consts = { CUP_H, CARRY, FORK0, adj: 0 };
