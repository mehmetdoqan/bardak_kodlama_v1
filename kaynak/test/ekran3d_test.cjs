const { JSDOM, VirtualConsole } = require('jsdom'); const vc = new VirtualConsole(); vc.on('jsdomError', e => { if (!/Not implemented/.test(e.message)) console.log('JSDOM ERR', e.message, (e.detail && e.detail.stack || '').split('\n').slice(0,3).join(' | ')); }); vc.on('error', e => console.log('CONSOLE ERR', e)); const fs = require('fs'); const { PNG } = require('pngjs');
const html = fs.readFileSync(process.argv[2], 'utf8');
const W0 = 600, H0 = 480;
const gl = require('gl')(W0, H0, { preserveDrawingBuffer: true, antialias: true });
let traced = 0;
for (const k of Object.getOwnPropertyNames(Object.getPrototypeOf(gl)).concat(Object.keys(gl))) {
  const f = gl[k]; if (typeof f !== 'function' || k === 'getError') continue;
  gl[k] = function (...a) { const r = f.apply(gl, a); const e = gl.getError(); if (e && traced < 6) { traced++; console.log('GLERR', e, k, a.map(x => typeof x === 'object' && x ? (x.constructor && x.constructor.name) : x).slice(0, 9).join(',')); } return r; };
}
const dom = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc, beforeParse(win) {
  for (const n of ['Float32Array','Float64Array','Int8Array','Int16Array','Int32Array','Uint8Array','Uint8ClampedArray','Uint16Array','Uint32Array','ArrayBuffer','DataView']) win[n] = globalThis[n];
  win.matchMedia = () => ({ matches: false, addEventListener() {} });
  const orig = win.HTMLCanvasElement.prototype.getContext;
  win.HTMLCanvasElement.prototype.getContext = function (t) { if (t === 'webgl' || t === 'experimental-webgl') return gl; if (t === 'webgl2') return null; return null; };
  win.console.warn = () => {}; win.Element.prototype.scrollIntoView = function () {};
  win.addEventListener('error', e => console.log('PAGE ERROR', e.message));
} });
const win = dom.window, doc = win.document, $ = id => doc.getElementById(id);
const shot = n => { const px = new Uint8Array(W0 * H0 * 4); gl.readPixels(0, 0, W0, H0, gl.RGBA, gl.UNSIGNED_BYTE, px); const p = new PNG({ width: W0, height: H0 }); for (let y = 0; y < H0; y++) for (let x = 0; x < W0; x++) { const s = ((H0 - 1 - y) * W0 + x) * 4, d = (y * W0 + x) * 4; const a = px[s + 3] / 255; p.data[d] = px[s] + (1 - a) * 225; p.data[d + 1] = px[s + 1] + (1 - a) * 238; p.data[d + 2] = px[s + 2] + (1 - a) * 250; p.data[d + 3] = 255; } fs.writeFileSync(`/tmp/r5/tools/it_${n}.png`, PNG.sync.write(p)); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const click = id => $(id).click();
(async () => {
  await sleep(500);
  console.log('3D on:', doc.body.classList.contains('d3'), 'canvas:', !!$('stage').querySelector('canvas'));
  console.log('bubble:', $('bubble').textContent);
  const W3 = win.__bardak3d; console.log('info', JSON.stringify(W3.renderer.info.render), W3.renderer.getContext()===gl, JSON.stringify(W3.renderer.getSize(new (W3.camera.position.constructor.prototype.constructor)(0,0,0))));
  const px1 = new Uint8Array(4); W3.renderer.setClearColor(0xff0000, 1); W3.render(); gl.readPixels(300, 240, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px1); console.log('center px', [...px1], 'cam', W3.camera.position.toArray().map(v=>v.toFixed(2)).join(','), 'fov', W3.camera.fov, 'aspect', W3.camera.aspect, 'children', W3.scene.children.length);
  W3.render(); console.log('after manual', JSON.stringify(W3.renderer.info.render), gl.getError());
  shot('start');
  // bölüm 26'ya git, çözümü yükle, çalıştır, ara ekran görüntüleri
  for (let i = 0; i < 25; i++) click('nextLvl');
  console.log('lvl', $('lvlTitle').textContent);
  click('egtBtn'); click('solBtn'); if (!$('askDlg').hidden) click('askOk');
  click('runBtn');
  for (let k = 0; k < 6; k++) { await sleep(1500); shot('run' + k); }
  for (let i = 0; i < 400 && $('runBtn').hidden; i++) await sleep(100);
  console.log('after run:', $('bubble').textContent);
  await sleep(300); shot('end');
  process.exit(0);
})().catch(e => { console.log('FAIL', e); process.exit(1); });
