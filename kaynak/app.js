{
const $ = id => document.getElementById(id);
const CARD_NAMES = Object.keys(CARDS);
const ERR = {
  bos: 'Burada alacak bardak yok.',
  ustu: 'Bu bardağın üstünde başka bardak var. Önce üsttekini al.',
  dolu: 'Elimde zaten bir bardak var. Önce bırak!',
  bosEl: 'Çevirecek bardağım yok. Önce bir bardak al.',
  bosEl2: 'Elim boş, bırakacak bardak yok. Önce bir bardak al.',
  kenar: 'Daha sağa gidemem, mat burada bitiyor.',
  devrildi: 'Bardak devrildi! Altında iki yanda da bardak olmalı.',
  yuksek: 'Kule çok yükseldi, daha yukarı koyamam.',
};
const SPEEDS = { yavas: 1.7, normal: 1, hizli: 0.45 };

// ---------- durum ----------
const S = {
  mode: 'kart',          // 'kart' | 'serbest'
  card: '1',
  freeN: 6,
  kumanda: false,
  progs: {},             // kart adı -> program
  sel: -1,               // seçili satır
  ghost: false,
  solved: {},
  okuIdx: 0, okuDone: {},
  showSol: false,
  sound: true, voice: false, speed: 'normal',
};
let G = null;            // oyun (logic.js)
let running = false, runTok = 0, stepPtr = 0, stepDirty = true;
let targetCups = null, targetSpec = null;
const claw = { x: X0, y: 200, open: 48, rot: 0 };

function key() { return S.mode === 'serbest' ? 'serbest' : S.mode === 'oku' ? 'oku:' + okuCard() : S.card; }
// Kodu oku: sorular en kısa koddan uzuna doğru
// Kodu oku bölümleri: 1-9 bardak, her biri 10 bölüm (levels.js)
const OKU = [];
for (let n = 1; n <= 9; n++) LEVELS[n].forEach((s, k) => OKU.push({ id: n + '-' + (k + 1), n, k: k + 1, s }));
function okuItem() { return OKU[S.okuIdx] || OKU[0]; }
function okuCard() { return okuItem().id; }
const LETTERS = ['A', 'B', 'C', 'D'];
const okuSet = n => SETS.filter(s => s.id !== 'kule')[(n - 1) % 6];
const progSel = () => S.mode === 'oku' ? '#okuCode' : '#prog';
function prog() { return S.progs[key()] || (S.progs[key()] = []); }
// Kart 0: boş tanıtım kartı (kule yok); depoda serbest oyundaki kadar bardak durur
const isZero = () => S.mode === 'kart' && S.card === '0';
function cupN() { return S.mode === 'serbest' || isZero() ? S.freeN : targetSpec.length; }

// ---------- kayıt ----------
function save() {
  try { localStorage.setItem('bardakKodlama.v1', JSON.stringify({ okuIdx: S.okuIdx, okuDone: S.okuDone, solved: S.solved, showSol: S.showSol, sound: S.sound, voice: S.voice, speed: S.speed, card: S.card, freeN: S.freeN })); } catch (e) {}
}
function load() {
  try { const d = JSON.parse(localStorage.getItem('bardakKodlama.v1') || '{}'); for (const k of ['okuIdx', 'okuDone', 'solved', 'showSol', 'sound', 'voice', 'speed', 'card', 'freeN']) if (k in d) S[k] = d[k]; } catch (e) {}
  if (!CARDS[S.card]) S.card = '1';
}

// ---------- ses ----------
let AC = null;
function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } } if (AC && AC.state === 'suspended') AC.resume().catch(() => {}); return AC; }
function tone(f, ms, type = 'sine', vol = 0.18, f2) {
  if (!S.sound) return; const a = ac(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain(), t = a.currentTime;
  o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + ms / 1000);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + ms / 1000);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + ms / 1000 + 0.02);
}
const SND = {
  tik: () => tone(700, 70, 'triangle', 0.15),
  git: () => tone(420, 60, 'sine', 0.08),
  al: () => { tone(520, 80, 'triangle', 0.16); setTimeout(() => tone(780, 90, 'triangle', 0.14), 70); },
  koy: () => { tone(300, 120, 'triangle', 0.2, 180); },
  cevir: () => tone(300, 380, 'sine', 0.12, 900),
  hata: () => { tone(170, 260, 'square', 0.07); setTimeout(() => tone(140, 260, 'square', 0.07), 180); },
  dus: () => tone(500, 500, 'sawtooth', 0.06, 90),
  kazan: () => [523, 659, 784, 1046, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 180, 'triangle', 0.16), i * 120)),
};
let trVoice = null;
function pickVoice() { try { const v = speechSynthesis.getVoices(); trVoice = v.find(x => /^tr/i.test(x.lang)) || null; } catch (e) {} }
try { speechSynthesis.onvoiceschanged = pickVoice; pickVoice(); } catch (e) {}
function say(t, force) {
  if (!S.voice && !force) return;
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'tr-TR'; if (trVoice) u.voice = trVoice; u.rate = 1; speechSynthesis.speak(u); } catch (e) {}
}

// ---------- sahne ----------
function stageInit() {
  $('stage').innerHTML =
    `<rect x="0" y="0" width="${VBW}" height="${VBH}" fill="transparent"/>` +
    `<ellipse id="posMark" cx="${X0}" cy="${GROUND}" rx="44" ry="17" fill="#ffd400" opacity=".55"/>` +
    ringsSVG() +
    `<g id="ghostG"></g><g id="cupsG"></g><g id="fallG"></g><g id="parkG"></g>` +
    `<g id="clawG">` +
      `<rect x="-70" y="-90" width="140" height="200" fill="transparent"/>` +
      `<line x1="0" y1="-1400" x2="0" y2="-62" stroke="#5b6670" stroke-width="5"/>` +
      `<g id="heldG"></g>` +
      `<g id="fL"><rect x="-6" y="-34" width="12" height="50" rx="6" fill="#64748b" stroke="#334155" stroke-width="2"/></g>` +
      `<g id="fR"><rect x="-6" y="-34" width="12" height="50" rx="6" fill="#64748b" stroke="#334155" stroke-width="2"/></g>` +
      `<rect id="botBody" x="-50" y="-66" width="100" height="38" rx="14" fill="#ffc21a" stroke="#9a6a00" stroke-width="3"/>` +
      `<circle cx="-18" cy="-47" r="8" fill="#fff"/><circle cx="18" cy="-47" r="8" fill="#fff"/>` +
      `<circle id="eyeL" cx="-17" cy="-46" r="4" fill="#1d1d1b"/><circle id="eyeR" cx="19" cy="-46" r="4" fill="#1d1d1b"/>` +
      `<path id="mouth" d="M-8-36Q0-31 8-36" fill="none" stroke="#1d1d1b" stroke-width="2.5" stroke-linecap="round"/>` +
    `</g>`;
}
function drawCups() {
  $('cupsG').innerHTML = cupsSVG(G.cups);
  $('posMark').setAttribute('cx', xOf(G.hand));
}
function drawGhost() {
  $('ghostG').innerHTML = (S.ghost && targetCups && S.mode === 'kart') ? cupsSVG(targetCups, 'gh') : '';
}
function drawHeld() {
  const h = G.held;
  $('heldG').innerHTML = h ? `<g transform="rotate(${claw.rot} 0 ${CUPH / 2})">${cupSVG(0, CUPH, h.up)}</g>` : '';
}
function drawClaw() {
  $('clawG').setAttribute('transform', `translate(${claw.x.toFixed(1)} ${claw.y.toFixed(1)})`);
  $('fL').setAttribute('transform', `translate(${-claw.open} 0)`);
  $('fR').setAttribute('transform', `translate(${claw.open} 0)`);
  if (G.held) $('heldG').firstChild?.setAttribute('transform', `rotate(${claw.rot} 0 ${CUPH / 2})`);
}
function travelY() {
  const top = Math.max(0, ...G.cups.map(c => c.y + 1));
  return Math.max(96, GROUND - top * STEP - CUPH - 22);
}
function gripW(up) { return up ? 42 : 29; }

// ---------- animasyon ----------
const STOP = { stop: true };
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
function ease(t) { return t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2; }
let tmul = 1;   // Topla sırasında hareketler hızlanır
function tween(ms, f) {
  ms = ms * (SPEEDS[S.speed] || 1) * (reduce ? 0.3 : 1) * tmul;
  const tok = runTok;
  return new Promise((res, rej) => {
    const t0 = performance.now();
    const fr = now => {
      if (tok !== runTok) return rej(STOP);
      const t = Math.min(1, (now - t0) / ms); f(ease(t));
      if (t < 1) requestAnimationFrame(fr); else res();
    };
    requestAnimationFrame(fr);
  });
}
function lerp(a, b, t) { return a + (b - a) * t; }
async function moveTo(x, y, ms) {
  const x0 = claw.x, y0 = claw.y;
  if (Math.abs(x - x0) < .5 && Math.abs(y - y0) < .5) return;
  await tween(ms, t => { claw.x = lerp(x0, x, t); claw.y = lerp(y0, y, t); drawClaw(); });
}
async function fingers(to, ms = 160) { const a = claw.open; await tween(ms, t => { claw.open = lerp(a, to, t); drawClaw(); }); }
async function rise(ms = 260) { await moveTo(claw.x, travelY(), ms); }
// alıp bırakma çocuklar izleyebilsin diye yavaş: iniş, tutma, kısa bekleme, kalkış
const wait = ms => tween(ms, () => {});
async function shake() {
  const x0 = claw.x;
  await tween(420, t => { claw.x = x0 + Math.sin(t * Math.PI * 6) * 9 * (1 - t); drawClaw(); });
  claw.x = x0; drawClaw();
}

// Bir eylemi canlandırarak uygula. Hata varsa {err} döner.
async function act(c) {
  unline();
  await rise();
  if (c === 'sag' || c === 'basa') {
    const r = step(G, c);
    if (r.err) { SND.hata(); await shake(); return r; }
    SND.git();
    const d = Math.abs(xOf(G.hand) - claw.x);
    $('posMark').setAttribute('cx', xOf(G.hand));
    await moveTo(xOf(G.hand), claw.y, Math.min(900, 160 + d * 3.2));
    return r;
  }
  if (c === 'cevir') {
    const r = step(G, c);
    if (r.err) { SND.hata(); await shake(); return r; }
    // mantık bardağı çevirdi; görüntü 180° döndükten sonra eşitlenir
    G.held.up = !G.held.up; drawHeld(); SND.cevir();
    await tween(520, t => { claw.rot = 180 * t; drawClaw(); });
    G.held.up = !G.held.up; claw.rot = 0; drawHeld(); drawClaw();
    return r;
  }
  if (c === 'al') {
    if (G.held) { SND.hata(); await shake(); return { err: 'dolu' }; }
    if (relay && relay.left > 0 && G.hand === 0 && depotEmpty()) await swapBot();
    const chk = pickCheck(G.cups, G.hand);
    if (!chk.ok) {
      if (chk.why === 'bos') await moveTo(claw.x, Math.min(claw.y + 60, GROUND - CUPH - 10), 220);
      SND.hata(); await shake(); await rise(); return { err: chk.why };
    }
    const cup = G.cups[chk.i];
    await fingers(52, 300);
    await moveTo(claw.x, yOf(cup.y) - CUPH, 750);
    await wait(150);
    await fingers(gripW(cup.up), 400);
    const r = step(G, 'al');
    SND.al(); drawCups(); drawHeld();
    await wait(300);
    await rise(700);
    return r;
  }
  if (c === 'birak') {
    if (!G.held) { SND.hata(); await shake(); return { err: 'bosEl2' }; }
    const L = landing(G.cups, G.hand, G.held.up);
    if (L.y > 5.95) { SND.hata(); await shake(); return { err: 'yuksek' }; }
    await moveTo(claw.x, yOf(L.y) - CUPH, 800);
    await wait(250);
    const up = G.held.up;
    const r = step(G, 'birak');
    await fingers(gripW(up) + 10, 380);
    await wait(200);
    if (r.err === 'devrildi') {
      drawHeld();
      // devrilme
      const x = claw.x, yb = yOf(L.y);
      const dir = (G.hand >= 5 ? 1 : -1);
      SND.dus();
      await tween(700, t => {
        $('fallG').innerHTML = `<g opacity="${1 - t * .7}" transform="translate(${dir * 60 * t} ${t * t * 120}) rotate(${dir * 95 * t} ${x} ${yb})">${cupSVG(x, yb, up)}</g>`;
      });
      $('fallG').innerHTML = '';
      drawCups();
      await rise();
      await fingers(48, 120);
      return r;
    }
    if (relay) { const pc = G.cups[G.cups.length - 1]; if (pc) pc.by = relay.bot; }
    SND.koy(); drawCups(); drawHeld();
    await rise(650);
    await fingers(48, 200);
    if (relay && relay.left > 0 && depotEmpty()) await swapBot();
    return r;
  }
  return { err: 'bilinmeyen' };
}

// ---------- program alanı ----------
function renderProg() {
  const p = prog();
  const el = $(S.mode === 'oku' ? 'okuCode' : 'prog');
  if (!p.length) {
    el.innerHTML = `<p class="empty">${S.kumanda ? 'Kumanda modunda: aşağıdaki bir komuta dokun, robot kol hemen yapsın.' : 'Kodu buraya yazacağız. Aşağıdaki komutlara dokun ya da buraya sürükle.'}</p>`;
  } else if (S.mode === 'oku') {
    const slot = (s, i) => `<button class="slot${s.n > 1 ? ' rep' : ''}" data-i="${i}" aria-label="${i + 1}. ${CMDS[s.c].ad}${s.n > 1 ? ' ' + s.n + ' kere' : ''}"><span class="no">${i + 1}</span>${iconSVG(s.c)}${s.n > 1 ? `<span class="x">×${s.n}</span>` : ''}</button>`;
    el.innerHTML = cupGroups(p).map((g, gi) => `<div class="grp" data-g="${gi}" style="--gc:${GRP_COL[gi % GRP_COL.length]}"><span class="glab"><b>${gi + 1}.</b> bardak</span>${g.map(i => slot(p[i], i)).join('')}<span class="gok" aria-hidden="true">✓</span></div>`).join('');
  } else {
    el.innerHTML = p.map((s, i) => `<button class="slot${i === S.sel ? ' sel' : ''}${s.n > 1 ? ' rep' : ''}" data-i="${i}" aria-label="${i + 1}. ${CMDS[s.c].ad}${s.n > 1 ? ' ' + s.n + ' kere' : ''}"><span class="no">${i + 1}</span>${iconSVG(s.c)}${s.n > 1 ? `<span class="x">×${s.n}</span>` : ''}</button>`).join('');
  }
  const tot = expand(p).length;
  $('progInfo').textContent = p.length ? `${p.length} satır, ${tot} adım` : '';
  $('repN').textContent = curSlot() ? '×' + (curSlot().n || 1) : '';
  stepDirty = true; stepPtr = 0;
  markSlot(-1);
  if (S.mode === 'oku') fitOkuSoon();
}
// Kodu oku: her bardağın komutları bir grup ("Al" ile başlar)
const GRP_COL = ['#ffd3d3', '#fff0a8', '#cdeebf', '#c9e3ff', '#e6d3ff', '#ffd9b8', '#c7f0ea', '#ffcde8', '#e2e2d6'];
function cupGroups(p) {
  const gs = [];
  p.forEach((s, i) => { if (s.c === 'al' || !gs.length) gs.push([]); gs[gs.length - 1].push(i); });
  return gs;
}
function groupOf(i) { return cupGroups(prog()).findIndex(g => g.includes(i)); }
function groupEnd(i) { const g = cupGroups(prog()).find(g => g.includes(i)); return g && g[g.length - 1] === i; }
const doneG = new Set();
function groupDone(gi) {
  doneG.add(gi);
  const el = document.querySelector(`#okuCode .grp[data-g="${gi}"]`); if (el) el.classList.add('done');
  const total = cupGroups(prog()).length;
  SND.koy();
  bubble(gi + 1 < total ? `${gi + 1}. bardak bitti! Şimdi ${gi + 2}. bardak.` : `${gi + 1}. bardak bitti! Bütün bardaklar yerinde.`, 'ok');
}
function clearGroups() { doneG.clear(); document.querySelectorAll('#okuCode .grp.done').forEach(e => e.classList.remove('done')); }
// Kodu oku: bütün kod çerçeveye sığsın diye kutuları küçült
function fitOku() {
  const el = $('okuCode'); if (!el || S.mode !== 'oku' || !el.style) return;
  let s = 76; el.style.setProperty('--s', s + 'px');
  while (s > 30 && el.scrollHeight > el.clientHeight + 1) { s -= 3; el.style.setProperty('--s', s + 'px'); }
}
function fitOkuSoon() { fitOku(); requestAnimationFrame(fitOku); }
function curSlot() { const p = prog(); return p[S.sel] || p[p.length - 1]; }
function markSlot(i, cls = 'now') {
  document.querySelectorAll(progSel() + ' .slot').forEach(b => b.classList.remove('now', 'bad'));
  if (i >= 0) { const b = document.querySelector(`${progSel()} .slot[data-i="${i}"]`); if (b) { b.classList.add(cls); b.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reduce ? 'auto' : 'smooth' }); } }
}
function addCmd(c) {
  ac();
  if (running && !S.kumanda) return;
  const p = prog();
  if (S.kumanda) {
    const last = p[p.length - 1];
    if (last && last.c === c && last.n < 9) last.n++; else p.push({ c, n: 1 });
    S.sel = -1; renderProg(); snap();
    queueDirect(c);
    return;
  }
  SND.tik();
  const at = S.sel >= 0 ? S.sel + 1 : p.length;
  p.splice(at, 0, { c, n: 1 });
  S.sel = S.sel >= 0 ? at : -1;
  renderProg(); snap();
  bubble('');
}
function repeatCmd() {
  if (running) return;
  const s = curSlot(); if (!s) { bubble('Önce bir komut ekle, sonra kaç kere yapılacağını seç.', 'info'); return; }
  s.n = (s.n || 1) % 9 + 1; SND.tik(); renderProg(); snap();
}
function delCmd() {
  if (running) return;
  const p = prog(); if (!p.length) return;
  const i = S.sel >= 0 ? S.sel : p.length - 1;
  p.splice(i, 1); S.sel = S.sel >= 0 ? Math.min(i, p.length - 1) : -1;
  SND.tik(); renderProg(); snap();
}
function clearProg() {
  if (running) return;
  const p = prog(); if (!p.length) return;
  ask('Kodun hepsi silinsin mi?', 'Sil', () => { p.length = 0; S.sel = -1; renderProg(); snap(); });
}

// ---------- çalıştırma ----------
// G kartları: her robotun 6 bardağı var; bitince sağdan çıkıp başka renkte bir arkadaşını çağırır
const RELAY_N = 6;
const BOT_COL = [['#ffc21a', '#9a6a00'], ['#4fc3f7', '#0277bd'], ['#f06292', '#ad1457'], ['#66bb6a', '#2e7d32'], ['#ba68c8', '#6a1b9a']];
let relay = null;
const relayOn = () => S.mode === 'kart' && typeof S.card === 'string' && S.card[0] === 'G' && cupN() > RELAY_N;
// bekleyen ya da yanında gelen robot arkadaşın çizimi
function botSVG(ci, x, y, sc, open = 30) {
  const [f, s] = BOT_COL[ci % BOT_COL.length];
  return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${sc.toFixed(3)})">` +
    `<line x1="0" y1="-1400" x2="0" y2="-62" stroke="#5b6670" stroke-width="5"/>` +
    `<rect x="${-open - 6}" y="-34" width="12" height="50" rx="6" fill="#64748b" stroke="#334155" stroke-width="2"/>` +
    `<rect x="${open - 6}" y="-34" width="12" height="50" rx="6" fill="#64748b" stroke="#334155" stroke-width="2"/>` +
    `<rect x="-50" y="-66" width="100" height="38" rx="14" fill="${f}" stroke="${s}" stroke-width="3"/>` +
    `<circle cx="-18" cy="-47" r="8" fill="#fff"/><circle cx="18" cy="-47" r="8" fill="#fff"/>` +
    `<circle cx="-17" cy="-46" r="4" fill="#1d1d1b"/><circle cx="19" cy="-46" r="4" fill="#1d1d1b"/>` +
    `<path d="M-8-36Q0-31 8-36" fill="none" stroke="#1d1d1b" stroke-width="2.5" stroke-linecap="round"/></g>`;
}
const PARK_Y = 52, PARK_SC = 0.7, parkX = i => VBW - 44 - i * 80;
function drawPark(extra = '') { $('parkG').innerHTML = (relay ? relay.parked.map(p => botSVG(p.ci, p.x, PARK_Y, PARK_SC)).join('') : '') + extra; }
function freeParkX() { for (let i = 0; ; i++) if (!relay.parked.some(p => p.x === parkX(i))) return parkX(i); }
const BOT_AD = ['Sarı', 'Mavi', 'Pembe', 'Yeşil', 'Mor'];
function botColor(i) { const [f, s] = BOT_COL[i % BOT_COL.length]; const b = $('botBody'); if (b) { b.setAttribute('fill', f); b.setAttribute('stroke', s); } }
const depotEmpty = () => !G.cups.some(c => c.pos === 0);
async function swapBot() {
  const k = Math.min(RELAY_N, relay.left), back = G.hand;
  bubble('Bardaklarım bitti! Arkadaşımı çağırmaya gidiyorum.', 'info'); say('Bardaklarım bitti! Arkadaşımı çağırmaya gidiyorum.');
  for (let i = 0; i < 2; i++) { tone(660, 120, 'square', 0.06); await fingers(20, 140); tone(440, 140, 'square', 0.06); await fingers(48, 140); }
  await rise();
  SND.git();
  await moveTo(VBW + 140, claw.y, 900 + (VBW + 140 - claw.x) * 3.2);
  const old = relay.bot;
  relay.bot++; botColor(relay.bot);
  claw.open = gripW(false); claw.rot = 0; drawClaw();
  // arkadaş robot iç içe k bardağı taşıyarak sağdan gelir; bardağı biten robot da yanında gelip köşede bekler
  let s = ''; for (let j = k - 1; j >= 0; j--) s += cupSVG(0, CUPH + j * NEST * STEP, false);
  $('heldG').innerHTML = s;
  tone(523, 120, 'triangle', 0.12); setTimeout(() => tone(784, 160, 'triangle', 0.12), 130);
  bubble(k < RELAY_N ? `Arkadaşımı getirdim! O son ${k} bardağı koyacak, ben bekleyeceğim.` : `Arkadaşımı getirdim! Şimdi o ${k} bardakla devam edecek, ben bekleyeceğim.`, 'info');
  const x0 = claw.x, y0 = claw.y, bx1 = freeParkX();
  // önce ikisi birlikte yavaşça girer, bekleyecek olan köşeye çekilir, sonra yeni robot depoya gider
  const xm = Math.max(X0, bx1 - 108 - 230);
  await tween(1000 + (x0 - xm) * 7, t => {
    claw.x = lerp(x0, xm, t); drawClaw();
    const pos = claw.x + 108;
    if (pos > bx1) drawPark(botSVG(old, pos, y0, 1));
    else { const p = Math.min(1, (bx1 - pos) / 230), e = ease(p); drawPark(botSVG(old, bx1, lerp(y0, PARK_Y, e), lerp(1, PARK_SC, e))); }
  });
  relay.parked.push({ ci: old, x: bx1 }); drawPark();
  await wait(500);
  if (xm > X0) await moveTo(X0, y0, 600 + (xm - X0) * 3.2);
  await moveTo(X0, yOf((k - 1) * NEST) - CUPH, 700);
  await fingers(gripW(false) + 10, 300);
  for (let j = 0; j < k; j++) placeCup(G.cups, 0, false, G.nextId++);
  $('heldG').innerHTML = ''; SND.koy(); drawCups();
  relay.left -= k;
  say(k < RELAY_N ? `Son ${k} bardak bende. Devam!` : `${k} bardak getirdim. Devam!`);
  await rise(500); await fingers(48, 160);
  if (back !== 0) { SND.git(); $('posMark').setAttribute('cx', xOf(back)); await moveTo(xOf(back), claw.y, Math.min(900, 160 + Math.abs(xOf(back) - claw.x) * 3.2)); }
  bubble('');
}
function resetWorld() {
  runTok++; running = false; setRunUI();
  lined = false;
  relay = relayOn() ? { left: cupN() - RELAY_N, bot: 0, parked: [] } : null; botColor(0); drawPark();
  G = makeGame(relay ? RELAY_N : cupN());
  claw.x = X0; claw.open = 48; claw.rot = 0; claw.y = travelY();
  drawCups(); drawHeld(); drawClaw(); drawGhost(); updateScore();
  stepPtr = 0; stepDirty = false; markSlot(-1); clearGroups();
}
function setRunUI() {
  document.body.classList.toggle('running', running);
  $('runBtn').hidden = running; $('stopBtn').hidden = !running;
  $('okuRun').textContent = running ? 'Dur' : 'Robot kol yapsın';
  const sb = $('sbRun'); if (sb) { sb.textContent = running ? '■ Dur' : '▶ Çalıştır'; sb.classList.toggle('stop', running); }
}
// robota dokununca: tam ekranda el sallayıp merhaba der; Harikasınız düğmesi de aynı robotu kullanır
let helloT = 0;
function clap(at) {
  if (!S.sound) return; const a = ac(); if (!a) return;
  const n = Math.floor(a.sampleRate * 0.09), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime + at;
  s.buffer = b; f.type = 'bandpass'; f.frequency.value = 1500 + Math.random() * 900; g.gain.value = 0.5;
  s.connect(f).connect(g).connect(a.destination); s.start(t);
}
function showBot(text, speech, cheer) {
  ac();
  $('helloText').textContent = text;
  const d = $('helloDlg'); d.classList.toggle('cheer', !!cheer); d.hidden = false;
  if (cheer) {
    for (let i = 0; i < 14; i++) clap(i * 0.16 + Math.random() * 0.05);
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 180, 'triangle', 0.14), 300 + i * 130));
  } else {
    [523, 659, 784, 659, 880].forEach((f, i) => setTimeout(() => tone(f, 140, 'triangle', 0.15), i * 110));
  }
  say(speech, true);
  clearTimeout(helloT); if (cheer) helloT = setTimeout(closeHello, 7000);   // Merhaba robotu dokunulana kadar kalır
}
function hello() { if (running) return; showBot('Merhaba çocuklar! 👋', 'Merhaba çocuklar!'); }
function cheer() { showBot('Harikasınız! 👏', 'Harikasınız!', true); }
function closeHello() { clearTimeout(helloT); $('helloDlg').hidden = true; }
// robot ekranını tam ekran yap / küçült
function setStageFull(on) {
  document.body.classList.toggle('stageFull', on);
  $('stageFullBtn').setAttribute('aria-pressed', on);
  try {
    if (on && !document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    if (!on && document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
  } catch (e) {}
  fit();
}
async function run() {
  ac();
  if (running) return;
  const p = prog();
  if (!p.length) { bubble('Önce kod yaz: aşağıdaki komutlara dokun.', 'info'); return; }
  resetWorld(); S.sel = -1;
  document.querySelectorAll('#prog .slot.sel').forEach(b => b.classList.remove('sel'));
  running = true; setRunUI(); bubble('');
  const tok = runTok;
  try {
    for (const a of expand(p)) {
      markSlot(a.slot);
      if (a.rep === 0) say(CMDS[a.c].ad);
      const r = await act(a.c);
      if (tok !== runTok) return;
      if (r.err) { fail(r.err, a.slot); return; }
      if (S.mode === 'oku' && a.rep === (p[a.slot].n || 1) - 1 && groupEnd(a.slot)) groupDone(groupOf(a.slot));
    }
    finish();
  } catch (e) { if (e !== STOP) console.error(e); }
  finally { if (tok === runTok) { running = false; setRunUI(); } }
}
async function stepOnce() {
  ac();
  if (running) return;
  const p = prog();
  if (!p.length) { bubble('Önce kod yaz: aşağıdaki komutlara dokun.', 'info'); return; }
  const list = expand(p);
  if (stepDirty || stepPtr >= list.length) { resetWorld(); }
  const a = list[stepPtr];
  running = true; setRunUI(); markSlot(a.slot); bubble('');
  const tok = runTok;
  try {
    say(CMDS[a.c].ad);
    const r = await act(a.c);
    if (tok !== runTok) return;
    stepPtr++;
    if (r.err) { fail(r.err, a.slot); stepPtr = list.length; return; }
    if (stepPtr >= list.length) finish();
    else bubble(`Adım ${stepPtr} / ${list.length}`, 'info');
  } catch (e) { if (e !== STOP) console.error(e); }
  finally { if (tok === runTok) { running = false; setRunUI(); } }
}
// Topla: robot kol bardakları tek tek alır, ağzı aşağı çevirip 0 halkasına iç içe dizer.
// G kartlarında her robot kendi koyduğu bardakları toplar: önce en son gelen, sonra bir önceki…
async function goTo(p) {
  await rise();
  G.hand = p; $('posMark').setAttribute('cx', xOf(p));
  const d = Math.abs(xOf(p) - claw.x); SND.git();
  await moveTo(xOf(p), claw.y, Math.min(900, 160 + d * 3.2));
}
async function collectLoop(tok, mine) {
  const own = c => !mine || mine(c);
  for (let guard = 0; guard < 60; guard++) {
    if (!G.held) {
      // alınabilen bardaklardan en yüksekte olanı seç
      let best = -1, bestY = -1;
      const c0 = pickCheck(G.cups, 0);
      if (c0.ok && G.cups[c0.i].up && own(G.cups[c0.i])) best = 0;   // depodaki ağzı yukarı bardak önce düzeltilir
      else for (let p = 9; p >= 0; p--) {
        const ch = pickCheck(G.cups, p); if (!ch.ok) continue;
        const c = G.cups[ch.i]; if ((p === 0 && !c.up) || !own(c)) continue;
        if (c.y > bestY + 0.01) { bestY = c.y; best = p; }
      }
      if (best < 0) return true;
      await goTo(best);
      const r = await act('al'); if (tok !== runTok) return false; if (r.err) return false;
    }
    if (G.held.up) { await act('cevir'); if (tok !== runTok) return false; }
    await goTo(0);
    const r = await act('birak'); if (tok !== runTok) return false; if (r.err) return false;
  }
  return true;
}
// işini bitiren robot köşeye çekilir, bir önceki robot köşeden inip işi alır
async function handBack(from, to) {
  await rise();
  const x0 = claw.x, y0 = claw.y, px = freeParkX(), slot = relay.parked.find(p => p.ci === to);
  claw.x = -400; drawClaw();
  await tween(1600, t => { const e = ease(t); drawPark(botSVG(from, lerp(x0, px, e), lerp(y0, PARK_Y, e), lerp(1, PARK_SC, e))); });
  relay.parked = relay.parked.filter(p => p !== slot); relay.parked.push({ ci: from, x: px });
  const ty = travelY();
  await tween(1600, t => { const e = ease(t); drawPark(botSVG(to, lerp(slot.x, X0, e), lerp(PARK_Y, ty, e), lerp(PARK_SC, 1, e))); });
  relay.bot = to; botColor(to); G.hand = 0; $('posMark').setAttribute('cx', xOf(0));
  claw.x = X0; claw.y = ty; claw.open = 48; drawClaw(); drawPark();
}
async function collect() {
  ac();
  if (running) return;
  unline();
  if (S.kumanda) await dq;
  const outside = () => G.cups.some(c => c.pos !== 0 || c.up);
  if (!outside() && !G.held) { bubble('Bütün bardaklar zaten depoda.', 'info'); return; }
  running = true; setRunUI(); markSlot(-1);
  const tok = runTok;
  try {
    if (relay && relay.bot > 0) {
      for (let r = relay.bot; r >= 0; r--) {
        tmul = 0.45;
        const ad = BOT_AD[r % BOT_AD.length];
        bubble(`${ad} robot kendi bardaklarını topluyor…`, 'info'); say(`${ad} robot topluyor`);
        const ok = await collectLoop(tok, c => (c.by || 0) === r || (r === 0 && c.by === undefined));
        if (tok !== runTok) return;
        if (!ok) break;
        tmul = 1;
        if (r > 0) { bubble(`${ad} robot bitirdi. Şimdi ${BOT_AD[(r - 1) % BOT_AD.length].toLocaleLowerCase('tr')} robot kendi bardaklarını toplayacak.`, 'info'); await handBack(r, r - 1); if (tok !== runTok) return; }
      }
      relay.left = 0;
    } else {
      bubble('Robot kol bardakları topluyor…', 'info'); say('Topluyorum');
      tmul = 0.45;
      await collectLoop(tok);
      if (tok !== runTok) return;
    }
    stepDirty = true; updateScore();
    bubble(outside() ? 'Bazı bardakları toplayamadım.' : 'Bütün bardaklar depoda, ağzı aşağı ve iç içe.', outside() ? 'err' : 'ok');
    if (!outside() && relay && relay.parked.length) teamCheer({ collect: true });
  } catch (e) { if (e !== STOP) console.error(e); }
  finally { tmul = 1; if (tok === runTok) { running = false; setRunUI(); } }
}
function stop() { runTok++; running = false; setRunUI(); bubble('Durdu. Baştan başlamak için Çalıştır.', 'info'); }
function fail(err, slot) {
  running = false; setRunUI();
  markSlot(slot, 'bad');
  bubble(`${slot + 1}. satır: ${ERR[err] || 'Bir sorun oldu.'}`, 'err');
  say(ERR[err] || '');
  updateScore();
}
function finish() {
  updateScore();
  markSlot(-1);
  if (S.mode === 'oku') { bubble('Robot kol kodu bitirdi. Sizin bardaklarınız da böyle mi? Şimdi doğru şekli bulun.', 'info'); showChoices(); return; }
  if (S.mode !== 'kart') { bubble('Kod bitti.', 'info'); return; }
  if (isZero()) { bubble('Kod bitti. Kart 0 boş bir kart, kurulacak kule yok.', 'info'); return; }
  if (sameState(G.cups, targetCups)) win();
  else {
    const m = matchCount(G.cups, targetCups);
    bubble(`Kod bitti. ${m} / ${targetCups.length} bardak kartla aynı. Gölgeyi açıp farkı bulabilirsin.`, 'info');
  }
}
function win() {
  SND.kazan(); say('Harika! Kart tamam.');
  const first = !S.solved[S.card];
  S.solved[S.card] = Math.min(...[S.solved[S.card] || 999, prog().length]);
  save(); renderSide();
  bubble(`Harika! Kart ${S.card} tamam${first ? '' : ''}. ${prog().length} satırlık kod.`, 'ok', true);
  if (relay && relay.parked.length) teamCheer(); else confetti();
}
// birden fazla robot çalıştıysa hepsi yan yana gelip birlikte sevinir; öğretmen bir düğmeye ya da tuşa basana kadar orada beklerler
let lined = false;
function unline() {
  if (!lined) return; lined = false;
  if (relay) { claw.x = X0; claw.y = travelY(); G.hand = 0; $('posMark').setAttribute('cx', xOf(0)); drawClaw(); drawPark(); }
}
async function teamCheer(opt = {}) {
  await Promise.resolve();
  running = true; setRunUI();
  const tok = runTok, park = relay.parked.slice(), act0 = relay.bot;
  const team = [...park.map(p => ({ ci: p.ci, x: p.x, y: PARK_Y, sc: PARK_SC })), { ci: act0, x: claw.x, y: claw.y, sc: 1, me: true }].sort((p, q) => p.ci - q.ci);
  const n = team.length, Y = 150, gap = Math.min(118, (VBW - 120) / Math.max(1, n - 1));
  team.forEach((m, i) => { m.tx = VBW / 2 + (i - (n - 1) / 2) * gap; });
  const me = team.find(m => m.me);
  const draw = (f) => { let s = ''; for (const m of team) { const p = f(m); if (m.me) { claw.x = p.x; claw.y = p.y; drawClaw(); } else s += botSVG(m.ci, p.x, p.y, p.sc); } $('parkG').innerHTML = s; };
  lined = true;
  try {
    await rise();
    me.x = claw.x; me.y = claw.y;
    await tween(1600, t => { const e = ease(t); draw(m => ({ x: lerp(m.x, m.tx, e), y: lerp(m.y, Y, e), sc: lerp(m.sc, 1, e) })); });
    if (opt.collect) { say('Hep birlikte topladık!'); bubble(`Bütün bardaklar depoda. ${n} robot hep birlikte topladı.`, 'ok'); }
    else { confetti(); say('Hep birlikte bitirdik!'); bubble(`Harika! ${n} robot hep birlikte bitirdi. Kart ${S.card} tamam, ${prog().length} satırlık kod.`, 'ok', true); }
    tone(523, 140, 'triangle', 0.12); setTimeout(() => tone(659, 140, 'triangle', 0.12), 150); setTimeout(() => tone(784, 260, 'triangle', 0.12), 300);
    await tween(2600, t => draw(m => { const i = team.indexOf(m); return { x: m.tx, y: Y - Math.abs(Math.sin(t * Math.PI * 5 + i * 0.9)) * 22, sc: 1 }; }));
    draw(m => ({ x: m.tx, y: Y, sc: 1 }));
  } catch (e) { if (e !== STOP) console.error(e); unline(); }
  finally { if (tok === runTok) { running = false; setRunUI(); } }
}

// Kumanda: komutlar sırayla hemen yapılır
let dq = Promise.resolve();
function queueDirect(c) {
  dq = dq.then(async () => {
    running = true; document.body.classList.add('running');
    const tok = runTok;
    try {
      say(CMDS[c].ad);
      const r = await act(c);
      if (tok !== runTok) return;
      const p = prog();
      if (r.err) {
        // başarısız komut koddan çıkar
        const last = p[p.length - 1]; if (last) { last.n--; if (last.n <= 0) p.pop(); }
        renderProg();
        bubble(ERR[r.err] || 'Bir sorun oldu.', 'err'); say(ERR[r.err] || '');
      } else {
        bubble('');
        updateScore();
        if (S.mode === 'kart' && !isZero() && sameState(G.cups, targetCups) && !G.held) win();
      }
    } catch (e) { if (e !== STOP) console.error(e); }
    finally { running = false; document.body.classList.remove('running'); }
  });
}

// ---------- yan panel ----------
function updateScore() {
  if (isZero()) { $('score').textContent = 'Boş kart: kurulacak kule yok.'; $('meter').style.width = '0%'; return; }
  if (S.mode !== 'kart' || !targetCups) { $('score').textContent = `Elde ${G.held ? 'bir bardak var' : 'bardak yok'}.`; return; }
  const m = matchCount(G.cups, targetCups);
  $('score').innerHTML = `<b>${m} / ${targetCups.length}</b> bardak kartla aynı yerde`;
  $('meter').style.width = (100 * m / targetCups.length) + '%';
}
function renderSide() {
  const kart = S.mode === 'kart', oku = S.mode === 'oku';
  $('cardBox').hidden = !kart; $('freeBox').hidden = S.mode !== 'serbest'; $('okuBox').hidden = !oku;
  document.body.classList.toggle('serbest', S.mode === 'serbest');
  document.body.classList.toggle('oku', oku);
  $('modeKart').setAttribute('aria-pressed', kart); $('modeSerbest').setAttribute('aria-pressed', S.mode === 'serbest'); $('modeOku').setAttribute('aria-pressed', oku);
  $('cardNav').hidden = !(kart || oku);
  if (oku) {
    const it = okuItem();
    $('cardBtn').textContent = `${it.n} bardak · ${it.k}`;
    $('okuTitle').textContent = `${it.n} bardak · Bölüm ${it.k}`;
    $('okuSub').textContent = S.okuDone[it.id] ? 'bulundu ★' : '';
    $('okuHint').textContent = `Depoya (0 halkasına) ${it.n} bardağı ağzı aşağı${it.n > 1 ? ', iç içe' : ''} koyun. Bu kodu bardaklarla sırayla yapın. Sonunda hangi şekil çıktı?`;
  }
  if (kart) {
    const st = setOf(S.card);
    $('target').innerHTML = cardSVG(S.card, targetSpec);
    $('cardTitle').textContent = `Kart ${S.card}`;
    $('cardSet').textContent = S.card === '0' ? 'Boş kart: halkaları ve numaraları tanıyalım' : `${st.ad}: ${st.alt}`;
    $('cardBtn').textContent = `Kart ${S.card}`;
    $('starNote').textContent = S.solved[S.card] ? `Bu kartı çözdünüz (en kısa: ${S.solved[S.card]} satır).` : '';
    $('ghostBtn').setAttribute('aria-pressed', S.ghost);
  } else {
    $('freeN').textContent = S.freeN;
  }
  $('freeMini').hidden = S.mode !== 'serbest'; $('miniN').textContent = S.freeN;
  $('kumandaBtn').setAttribute('aria-pressed', S.kumanda);
  $('kodBtn').setAttribute('aria-pressed', !S.kumanda);
  document.body.classList.toggle('kumanda', S.kumanda);
  fit();
}
function loadCard(name) {
  S.mode = 'kart'; S.card = name; S.sel = -1;
  targetSpec = parseSpec(CARDS[name]); targetCups = buildCups(targetSpec);
  save(); renderSide(); resetWorld(); renderProg(); bubble(''); snap();
}
function cardStep(d) {
  if (S.mode === 'oku') { loadOku(S.okuIdx + d); return; }
  const i = CARD_NAMES.indexOf(S.card);
  loadCard(CARD_NAMES[(i + d + CARD_NAMES.length) % CARD_NAMES.length]);
}
function loadOku(idx) {
  S.mode = 'oku'; S.kumanda = false; S.sel = -1; okuPtr = 0;
  S.okuIdx = ((idx % OKU.length) + OKU.length) % OKU.length;
  targetSpec = parseSpec(okuItem().s); targetCups = buildCups(targetSpec);
  S.progs[key()] = solve(targetSpec);
  $('okuChoices').hidden = true; $('okuChoices').innerHTML = '';
  save(); renderSide(); resetWorld(); renderProg(); snap();
  bubble('Kodu bardaklarla yapın, sonra Hangi şekil? düğmesine basın.', 'info');
}
let okuPtr = 0;
function okuNext() {
  if (running) return;
  const p = prog();
  if (okuPtr > 0 && groupEnd(okuPtr - 1) && !doneG.has(groupOf(okuPtr - 1))) { markSlot(-1); groupDone(groupOf(okuPtr - 1)); return; }
  if (okuPtr >= p.length) { markSlot(-1); okuPtr = 0; bubble('Kod bitti! Hangi şekil çıktı?', 'info'); showChoices(); return; }
  if (okuPtr === 0) clearGroups();
  markSlot(okuPtr); SND.tik();
  const s = p[okuPtr];
  bubble(`${okuPtr + 1}. satır: ${CMDS[s.c].ad}${s.n > 1 ? ' (' + s.n + ' kere)' : ''}`, 'info');
  say(CMDS[s.c].ad + (s.n > 1 ? ', ' + s.n + ' kere' : ''));
  okuPtr++;
}
let okuList = [];
function okuChoicesList() {
  const me = okuItem();
  const others = OKU.filter(o => o.n === me.n && o.id !== me.id && !sameState(buildCups(parseSpec(o.s)), targetCups))
    .map(o => [o, matchCount(buildCups(parseSpec(o.s)), targetCups)])
    .sort((x, y) => y[1] - x[1] || x[0].k - y[0].k).slice(0, 3).map(x => x[0]);
  const list = [me, ...others];
  let seed = S.okuIdx * 7 + 3;
  for (let i = list.length - 1; i > 0; i--) { seed = (seed * 9301 + 49297) % 233280; const j = seed % (i + 1); [list[i], list[j]] = [list[j], list[i]]; }
  return list;
}
function showChoices() {
  const box = $('okuChoices');
  if (!box.hidden && box.innerHTML) return;
  okuList = okuChoicesList();
  const st = okuSet(okuItem().n);
  box.innerHTML = okuList.map((o, i) => `<button class="pick" data-ans="${o.id}" aria-label="${LETTERS[i]} seçeneği">${cardSVG(LETTERS[i], parseSpec(o.s), { set: st })}</button>`).join('');
  box.hidden = false;
  fitOkuSoon();
}
function answer(id, btn) {
  const o = OKU.find(x => x.id === id); if (!o) return;
  const letter = LETTERS[okuList.indexOf(o)] || '';
  if (id === okuCard() || sameState(buildCups(parseSpec(o.s)), targetCups)) {
    btn.classList.add('right'); SND.kazan(); say('Doğru!'); confetti();
    S.okuDone[okuCard()] = 1; save(); renderSide();
    bubble(`Doğru! Bu kodla ${letter} şekli çıkıyor.`, 'ok');
    const b = $('bubble'); const nx = document.createElement('button'); nx.className = 'btn small'; nx.textContent = 'Sonraki bölüm'; nx.onclick = () => loadOku(S.okuIdx + 1); b.append(nx);
  } else {
    btn.classList.add('wrong'); SND.hata();
    bubble(`${letter} değil. Kodu bir daha satır satır takip edin.`, 'err');
  }
}
function okuReveal() {
  showChoices();
  document.querySelectorAll('#okuChoices .pick').forEach(b => { if (b.dataset.ans === okuCard()) b.classList.add('right'); });
  const letter = LETTERS[okuList.findIndex(o => o.id === okuCard())];
  bubble(`Cevap: ${letter} şekli. Robot kol yapsın düğmesiyle kodu izleyebilirsiniz.`, 'info');
}
function buildLevels() {
  $('lvlBody').innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => {
    const st = okuSet(n);
    return `<div class="lvlRow"><span class="lvlName"><span class="dot" style="background:${st.frame}"></span>${n} bardak</span><div class="lvlBtns">` +
      OKU.filter(o => o.n === n).map(o => `<button class="btn lvl${OKU.indexOf(o) === S.okuIdx ? ' cur' : ''}" data-lvl="${OKU.indexOf(o)}" aria-label="${n} bardak, bölüm ${o.k}">${o.k}${S.okuDone[o.id] ? '<span class="lstar">★</span>' : ''}</button>`).join('') +
      `</div></div>`;
  }).join('');
}
function setFree() {
  S.mode = 'serbest'; S.sel = -1; targetCups = null;
  renderSide(); resetWorld(); renderProg(); bubble('Serbest oyun: istediğin kuleyi kur.', 'info'); snap();
}

// ---------- mesaj ve kutlama ----------
let bubTimer = 0;
function bubble(t, kind = 'info', next) {
  const b = $('bubble'); clearTimeout(bubTimer);
  if (!t) { b.hidden = true; return; }
  b.hidden = false; b.className = 'bubble ' + kind;
  b.innerHTML = '';
  const s = document.createElement('span'); s.textContent = t; b.append(s);
  if (next && S.mode === 'kart') {
    const n = document.createElement('button'); n.className = 'btn small'; n.textContent = 'Sonraki kart';
    n.onclick = () => cardStep(1); b.append(n);
  }
}
function confetti() {
  if (reduce) return;
  const box = $('confetti'); box.innerHTML = '';
  const cols = RING_COL.slice(1);
  for (let i = 0; i < 70; i++) {
    const e = document.createElement('i');
    e.style.left = Math.random() * 100 + '%';
    e.style.background = cols[i % cols.length];
    e.style.animationDelay = (Math.random() * .6) + 's';
    e.style.setProperty('--r', (Math.random() * 720 - 360) + 'deg');
    e.style.setProperty('--d', (Math.random() * 40 - 20) + 'vw');
    box.append(e);
  }
  setTimeout(() => box.innerHTML = '', 3400);
}

// ---------- pencereler ----------
function openDlg(id) { const d = $(id); d.hidden = false; d.querySelector('[data-close]')?.focus(); }
function closeDlg(el) { el.closest('.dlg').hidden = true; }
let askCb = null;
function ask(q, ok, cb) { $('askQ').textContent = q; $('askOk').textContent = ok; askCb = cb; openDlg('askDlg'); }
function buildPicker() {
  $('pickBody').innerHTML = SETS.map(st => {
    const names = CARD_NAMES.filter(n => setOf(n) === st);
    return `<section><h3><span class="dot" style="background:${st.frame}"></span>${st.ad} <small>${st.alt}</small></h3><div class="grid">` +
      names.map(n => `<button class="pick${n === S.card && S.mode === 'kart' ? ' cur' : ''}" data-card="${n}" aria-label="Kart ${n}">${cardSVG(n, parseSpec(CARDS[n]))}${S.solved[n] ? '<span class="star" title="Çözüldü">★</span>' : ''}</button>`).join('') +
      `</div></section>`;
  }).join('');
}
function showBig() {
  $('bigBody').innerHTML = cardSVG(S.card, targetSpec);
  openDlg('bigDlg');
}
function fullScreen() {
  try {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.().catch(() => bubble('Tarayıcı tam ekrana izin vermedi. F11 tuşunu deneyebilirsin.', 'info'));
  } catch (e) { bubble('Tarayıcı tam ekrana izin vermedi. F11 tuşunu deneyebilirsin.', 'info'); }
}
function loadSolution() {
  if (S.mode !== 'kart') { bubble('Çözüm sadece kartlarda var.', 'info'); return; }
  if (isZero()) { $('egtDlg').hidden = true; bubble('Kart 0 boş bir kart, çözümü yok.', 'info'); return; }
  const go = () => { S.progs[key()] = solve(targetSpec); S.sel = -1; renderProg(); resetWorld(); snap(); $('egtDlg').hidden = true; bubble('Örnek çözüm yüklendi. Çalıştır ile izleyin; daha kısa kod bulabilir misiniz?', 'info'); };
  if (prog().length) ask('Şu anki kod silinip örnek çözüm yüklensin mi?', 'Yükle', go); else go();
}

// ---------- canlı kayıt ----------
function snap() { /* claude.hot için durum */ }
const hot = window.claude?.hot;
if (hot) hot.snapshot(() => ({ mode: S.mode, okuIdx: S.okuIdx, card: S.card, freeN: S.freeN, progs: S.progs, kumanda: S.kumanda, ghost: S.ghost }));


// ---------- sürükle bırak ----------
let drag = null, justDragged = false;
function dropIndex(x, y) {
  const slots = [...document.querySelectorAll('#prog .slot')].filter(b => !b.classList.contains('lift'));
  for (let k = 0; k < slots.length; k++) {
    const r = slots[k].getBoundingClientRect();
    if (y < r.top - 3) return +slots[k].dataset.i;
    if (y <= r.bottom + 3 && x < r.left + r.width / 2) return +slots[k].dataset.i;
  }
  return prog().length;
}
function inStrip(x, y) {
  const r = $('prog').getBoundingClientRect();
  return x > r.left - 24 && x < r.right + 24 && y > r.top - 30 && y < r.bottom + 24;
}
function placeMark(x, y) {
  const el = $('prog'), m = $('dropMark'); if (!m) return;
  if (!inStrip(x, y)) { m.hidden = true; return; }
  m.hidden = false;
  const pr = el.getBoundingClientRect();
  const idx = dropIndex(x, y);
  const slots = [...el.querySelectorAll('.slot')].filter(b => !b.classList.contains('lift'));
  let left = 8, top = 6;
  const at = slots.find(b => +b.dataset.i === idx);
  if (at) { const r = at.getBoundingClientRect(); left = r.left - pr.left + el.scrollLeft - 6; top = r.top - pr.top + el.scrollTop; }
  else if (slots.length) { const r = slots[slots.length - 1].getBoundingClientRect(); left = r.right - pr.left + el.scrollLeft + 1; top = r.top - pr.top + el.scrollTop; }
  m.style.left = left + 'px'; m.style.top = top + 'px';
  if (y < pr.top + 22) el.scrollTop -= 8; else if (y > pr.bottom - 22) el.scrollTop += 8;
}
function dragDown(e) {
  if (running || S.kumanda || S.mode === 'oku' || (e.button && e.button > 0)) return;
  const cb = e.target.closest('#palette [data-cmd]'), sb = e.target.closest('#prog .slot');
  if (!cb && !sb) return;
  const from = sb ? +sb.dataset.i : -1;
  drag = { x0: e.clientX, y0: e.clientY, on: false, id: e.pointerId, from, c: cb ? cb.dataset.cmd : prog()[from].c, n: sb ? prog()[from].n : 1 };
}
function dragMove(e) {
  if (!drag || e.pointerId !== drag.id) return;
  if (!drag.on) {
    if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 12) return;
    drag.on = true; ac();
    const g = document.createElement('div'); g.id = 'dragGhost'; g.className = 'slot' + (drag.n > 1 ? ' rep' : '');
    g.innerHTML = iconSVG(drag.c) + (drag.n > 1 ? `<span class="x">×${drag.n}</span>` : '');
    document.body.append(g);
    if (drag.from >= 0) document.querySelector(`#prog .slot[data-i="${drag.from}"]`)?.classList.add('lift');
    const empty = $('prog').querySelector('.empty'); if (empty) empty.hidden = true;
    const m = document.createElement('div'); m.id = 'dropMark'; m.hidden = true; $('prog').append(m);
  }
  e.preventDefault();
  const g = $('dragGhost'); if (g) g.style.transform = `translate(${e.clientX - 38}px, ${e.clientY - 38}px)`;
  placeMark(e.clientX, e.clientY);
}
function dragEnd(e, cancel) {
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag; drag = null;
  if (!d.on) return;
  justDragged = true; setTimeout(() => justDragged = false, 80);
  $('dragGhost')?.remove();
  const inside = !cancel && inStrip(e.clientX, e.clientY);
  const idx = inside ? dropIndex(e.clientX, e.clientY) : -1;
  $('dropMark')?.remove();
  const p = prog();
  if (d.from < 0) {
    if (inside) { p.splice(idx, 0, { c: d.c, n: 1 }); S.sel = -1; SND.tik(); bubble(''); }
  } else if (!cancel) {
    const item = p.splice(d.from, 1)[0];
    if (inside) { p.splice(idx > d.from ? idx - 1 : idx, 0, item); SND.tik(); }
    else { SND.tik(); bubble('Satırı şeridin dışına bıraktın, silindi.', 'info'); }
    S.sel = -1;
  }
  renderProg(); snap();
}

// ---------- olaylar ----------
function bind() {
  $('palette').addEventListener('click', e => { if (justDragged) return; const b = e.target.closest('[data-cmd]'); if (b) addCmd(b.dataset.cmd); });
  document.addEventListener('pointerdown', dragDown);
  document.addEventListener('pointermove', dragMove, { passive: false });
  document.addEventListener('pointerup', e => dragEnd(e, false));
  document.addEventListener('pointercancel', e => dragEnd(e, true));
  $('repBtn').onclick = repeatCmd;
  $('delBtn').onclick = delCmd;
  $('clrBtn').onclick = clearProg;
  $('runBtn').onclick = run;
  $('stopBtn').onclick = stop;
  $('stepBtn').onclick = stepOnce;
  $('resetBtn').onclick = () => { resetWorld(); bubble('Bardaklar başa döndü.', 'info'); };
  $('collectBtn').onclick = collect;
  // yan yana bekleyen robotlar: herhangi bir düğmeye ya da tuşa basılınca yerlerine geçer
  document.addEventListener('pointerdown', e => { if (lined && !running && e.target.closest && e.target.closest('button')) unline(); }, true);
  document.addEventListener('keydown', () => { if (lined && !running) unline(); }, true);
  $('stage').addEventListener('click', e => { if (e.target.closest && e.target.closest('#clawG')) hello(); });
  $('helloDlg').addEventListener('click', () => closeHello());
  $('cheerBtn').onclick = cheer;
  $('sbCheer').onclick = cheer;
  $('stageFullBtn').onclick = () => setStageFull(true);
  $('sbExit').onclick = () => setStageFull(false);
  $('sbRun').onclick = () => { if (running) stop(); else if (S.mode === 'oku') $('okuRun').onclick(); else run(); };
  $('sbStep').onclick = () => { if (S.mode === 'oku') okuNext(); else stepOnce(); };
  $('sbReset').onclick = () => { if (running) return; if (S.mode === 'oku') $('okuReset').onclick(); else $('resetBtn').onclick(); };
  $('sbCollect').onclick = collect;
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && document.body.classList.contains('stageFull')) setStageFull(false); });
  $('prog').addEventListener('click', e => {
    const b = e.target.closest('.slot'); if (!b || running || justDragged || S.mode === 'oku') return;
    const i = +b.dataset.i; S.sel = S.sel === i ? -1 : i; SND.tik(); renderProg();
  });
  $('modeKart').onclick = () => loadCard(S.card);
  $('modeSerbest').onclick = setFree;
  $('modeOku').onclick = () => loadOku(S.okuIdx);
  $('okuNext').onclick = okuNext;
  $('okuAsk').onclick = () => { showChoices(); bubble('Bardaklarınız hangi şekildeki gibi oldu? Seçin.', 'info'); };
  $('okuRun').onclick = () => { if (running) stop(); else { okuPtr = 0; clearGroups(); run(); } };
  $('okuReset').onclick = () => { okuPtr = 0; clearGroups(); resetWorld(); bubble('Bardaklar başa döndü.', 'info'); };
  $('okuShow').onclick = okuReveal;
  $('okuChoices').addEventListener('click', e => { const b = e.target.closest('[data-ans]'); if (b) answer(b.dataset.ans, b); });
  $('kodBtn').onclick = () => { if (!S.kumanda) return; S.kumanda = false; resetWorld(); renderSide(); renderProg(); snap(); };
  $('kumandaBtn').onclick = () => { if (S.kumanda) return; S.kumanda = true; S.progs[key()] = []; S.sel = -1; resetWorld(); renderSide(); renderProg(); snap(); bubble('Kumanda: her dokunuşta robot kol hemen hareket eder.', 'info'); };
  $('prevCard').onclick = () => cardStep(-1);
  $('nextCard').onclick = () => cardStep(1);
  $('cardBtn').onclick = () => { if (S.mode === 'oku') { buildLevels(); openDlg('lvlDlg'); return; } buildPicker(); openDlg('pickDlg'); };
  $('lvlBody').addEventListener('click', e => { const b = e.target.closest('[data-lvl]'); if (b) { $('lvlDlg').hidden = true; loadOku(+b.dataset.lvl); } });
  $('pickBody').addEventListener('click', e => { const b = e.target.closest('[data-card]'); if (b) { $('pickDlg').hidden = true; loadCard(b.dataset.card); } });
  $('bigBtn').onclick = showBig;
  $('target').onclick = showBig;
  $('target').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); showBig(); } };
  $('bigPrev').onclick = () => { cardStep(-1); $('bigBody').innerHTML = cardSVG(S.card, targetSpec); };
  $('bigNext').onclick = () => { cardStep(1); $('bigBody').innerHTML = cardSVG(S.card, targetSpec); };
  $('ghostBtn').onclick = () => { S.ghost = !S.ghost; drawGhost(); renderSide(); snap(); };
  $('fsBtn').onclick = fullScreen;
  $('helpBtn').onclick = () => openDlg('helpDlg');
  $('setBtn').onclick = () => { syncSettings(); openDlg('setDlg'); };
  $('freeMinus').onclick = () => { S.freeN = Math.max(1, S.freeN - 1); save(); renderSide(); resetWorld(); };
  $('freePlus').onclick = () => { S.freeN = Math.min(15, S.freeN + 1); save(); renderSide(); resetWorld(); };
  $('miniMinus').onclick = () => $('freeMinus').onclick();
  $('miniPlus').onclick = () => $('freePlus').onclick();
  $('sndChk').onchange = e => { S.sound = e.target.checked; save(); };
  $('voiceChk').onchange = e => { S.voice = e.target.checked; save(); if (S.voice) say('Merhaba! Bardak kodlamaya hazırım.'); };
  document.querySelectorAll('input[name=speed]').forEach(r => r.onchange = e => { S.speed = e.target.value; save(); });
  $('solBtn').onclick = loadSolution;
  $('egtBtn').onclick = () => openDlg('egtDlg');
  $('starReset').onclick = () => ask('Bütün yıldızlar silinsin mi?', 'Sil', () => { S.solved = {}; save(); renderSide(); $('egtDlg').hidden = true; });
  $('askOk').onclick = () => { $('askDlg').hidden = true; const cb = askCb; askCb = null; cb && cb(); };
  document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => closeDlg(b));
  document.querySelectorAll('.dlg').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.hidden = true; }));
  document.addEventListener('keydown', e => {
    const open = [...document.querySelectorAll('.dlg')].find(d => !d.hidden);
    if (e.key === 'Escape') { if (open) open.hidden = true; else if (running) stop(); else if (document.body.classList.contains('stageFull')) setStageFull(false); return; }
    if (open || e.target.closest('input,select,textarea')) return;
    if (S.mode === 'oku') { if (e.key === 'Enter') { e.preventDefault(); okuNext(); } return; }
    const m = { ArrowRight: 'sag', ArrowUp: 'al', ArrowDown: 'birak', r: 'cevir', R: 'cevir', Home: 'basa', b: 'basa', B: 'basa', '0': 'basa' }[e.key];
    if (m) { e.preventDefault(); addCmd(m); return; }
    if (e.key === 'Enter' && !e.target.closest('button')) { e.preventDefault(); run(); }
    if (e.key === 'Backspace') { e.preventDefault(); delCmd(); }
  });
}
function syncSettings() {
  $('sndChk').checked = S.sound; $('voiceChk').checked = S.voice;
  document.querySelectorAll('input[name=speed]').forEach(r => r.checked = r.value === S.speed);
  $('voiceNote').textContent = trVoice ? `Ses: ${trVoice.name}` : 'Bu tarayıcıda Türkçe ses bulunamadı; açılırsa varsayılan ses okur.';
}

function paletteInit() {
  $('palette').innerHTML = CMD_ORDER.map(c => `<button class="cmd" data-cmd="${c}">${iconSVG(c)}<span>${CMDS[c].ad}</span></button>`).join('');
  $('helpCmds').innerHTML = CMD_ORDER.map(c => `<li>${iconSVG(c, 'hic')}<div><b>${CMDS[c].ad}</b> ${{
    basa: 'Robot kol siyah 0 halkasına (bardak deposuna) geri döner.',
    al: 'Robot kol bulunduğu halkadaki en üstteki bardağı alır.',
    birak: 'Elindeki bardağı bulunduğu halkaya bırakır. Bardak altındakilerin üstüne oturur.',
    cevir: 'Elindeki bardağı ters çevirir: ağzı yukarı ya da aşağı.',
    sag: 'Robot kol bir sonraki halkaya (sağa) gider.',
  }[c]}</div></li>`).join('') +
  `<li><span class="hic rep">?</span><div><b>Kodu oku</b> Sağda bitmiş bir şeklin kodu görünür. Öğrenciler kodu gerçek bardaklarla satır satır yapar, sonra hangi şeklin çıktığını 4 seçenek arasından bulur. 1 bardaktan 9 bardağa, her biri 10 bölüm; bölüm adına dokununca öğretmen bölüm seçer. <b>Sıradaki satır</b> sıradaki satırı yakar, <b>Robot kol yapsın</b> kodu ekranda oynatır.</div></li>` +
  `<li><span class="hic rep">×3</span><div><b>Tekrar</b> Seçili satırı birkaç kere yapar. Her dokunuşta sayı bir artar (en çok 9).</div></li>`;
}

function fit() {
  const m = document.querySelector('main'); if (!m || typeof getComputedStyle !== 'function') return;
  const b = document.body;
  if (matchMedia('(max-width:900px),(orientation:portrait)').matches) { m.style.gridTemplateColumns = ''; b.style.gridTemplateColumns = ''; return; }
  const cs = getComputedStyle(m);
  if (S.mode === 'serbest') {
    // serbest: kart alanı yok, kod sağda; mat bütün yüksekliği alır
    const hh = m.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    const mw0 = Math.max(240, Math.min(hh * 560 / 680, b.clientWidth * 0.62));
    m.style.gridTemplateColumns = 'minmax(0,1fr)';
    b.style.gridTemplateColumns = `${Math.floor(mw0 + parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight))}px minmax(0,1fr)`;
    return;
  }
  b.style.gridTemplateColumns = '';
  const h = m.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  const w = m.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const mw = Math.max(240, Math.min(h * 560 / 680, w * 0.62));
  m.style.gridTemplateColumns = `${Math.floor(mw)}px minmax(0,1fr)`;
  fitOkuSoon();
}
function start(d) {
  load();
  if (d && typeof d === 'object') {
    for (const k of ['mode', 'card', 'freeN', 'progs', 'kumanda', 'ghost', 'okuIdx']) if (k in d) S[k] = d[k];
    if (!CARDS[S.card]) S.card = '1';
  }
  stageInit(); paletteInit(); bind();
  fit(); if (typeof ResizeObserver === 'function') { const fitObs = new ResizeObserver(fit); fitObs.observe(document.querySelector('main')); } addEventListener('resize', fit);
  targetSpec = parseSpec(CARDS[S.card]); targetCups = buildCups(targetSpec);
  if (S.mode === 'serbest') { targetCups = null; }
  if (S.mode === 'oku') { loadOku(S.okuIdx); return; }
  renderSide(); resetWorld(); renderProg();
  if (!d || !d.card) bubble('Bir kart seç, kodu yaz, Çalıştır’a bas!', 'info');
}
hot?.ready ? hot.ready(start) : start(window.claude?.hot?.data ?? {});
}
