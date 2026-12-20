{
const $ = id => document.getElementById(id);
const ERR = {
  kenar: 'Önümde mat bitiyor, o yöne gidemem.',
  engel: 'Önümde kaya var, geçemem. Etrafından dolaş.',
  bos: 'Bu karede alacak bardak yok.',
  dolu: 'Elimde zaten bir bardak var. Önce bırak!',
  bosEl: 'Elim boş, bırakacak bardak yok. Önce bir bardak al.',
  yuksek: 'Bu karede 3 bardak var, daha yükseğe koyamam.',
};
const SPEEDS = { yavas: 1.7, normal: 1, hizli: 0.45 };
const FREE0 = 'S:0,4,0|C:2,2=r|G:4,0=r|K:';

// ---------- durum ----------
const S = {
  mode: 'bolum', lvl: 0, cmdset: 'robot', kumanda: false,
  progs: {}, sel: -1, solved: {},
  free: FREE0, color: 'r', tool: 'bardak',
  sound: true, voice: false, speed: 'normal',
};
let G = null, LV = null;
let running = false, runTok = 0, stepPtr = 0, stepDirty = true;
const rob = { x: 0, y: 0, a: 0, h: 0 };

const lvlStr = () => S.mode === 'serbest' ? S.free : LEVELS[S.lvl].s;
function key() { return S.cmdset + ':' + (S.mode === 'serbest' ? 'serbest' : S.lvl); }
function prog() { return S.progs[key()] || (S.progs[key()] = []); }
function cmdOrder() { return CMD_SETS[S.cmdset] || CMD_SETS.robot; }

// ---------- kayıt ----------
const SAVE_KEYS = ['lvl', 'solved', 'cmdset', 'free', 'sound', 'voice', 'speed'];
function save() { try { const d = {}; for (const k of SAVE_KEYS) d[k] = S[k]; localStorage.setItem('bardakRobotu5.v1', JSON.stringify(d)); } catch (e) {} }
function load() {
  try { const d = JSON.parse(localStorage.getItem('bardakRobotu5.v1') || '{}'); for (const k of SAVE_KEYS) if (k in d) S[k] = d[k]; } catch (e) {}
  if (!(S.lvl >= 0 && S.lvl < LEVELS.length)) S.lvl = 0;
  if (!CMD_SETS[S.cmdset]) S.cmdset = 'robot';
  if (typeof S.free !== 'string') S.free = FREE0;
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
  git: () => { tone(260, 90, 'square', 0.035); setTimeout(() => tone(300, 90, 'square', 0.035), 110); },
  don: () => tone(380, 260, 'sine', 0.08, 520),
  al: () => { tone(520, 80, 'triangle', 0.16); setTimeout(() => tone(780, 90, 'triangle', 0.14), 70); },
  koy: () => tone(300, 120, 'triangle', 0.2, 180),
  hata: () => { tone(170, 260, 'square', 0.07); setTimeout(() => tone(140, 260, 'square', 0.07), 180); },
  kazan: () => [523, 659, 784, 1046, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 180, 'triangle', 0.16), i * 120)),
};
let trVoice = null;
function pickVoice() { try { const v = speechSynthesis.getVoices(); trVoice = v.find(x => /^tr/i.test(x.lang)) || null; } catch (e) {} }
try { speechSynthesis.onvoiceschanged = pickVoice; pickVoice(); } catch (e) {}
function say(t) {
  if (!S.voice || !t) return;
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'tr-TR'; if (trVoice) u.voice = trVoice; speechSynthesis.speak(u); } catch (e) {}
}

// ---------- sahne: 3B (Three.js), olmazsa 2.5D çizim ----------
const view = { skip: null, held: undefined };
let W = null, K = { CUP_H, CARRY, FORK0, adj: -0.04 };
function stageInit() {
  const st = $('stage');
  try { W = window.W3D ? window.W3D.create(st, { onTap: k => { if (S.mode === 'serbest') editCell(k); } }) : null; } catch (e) { W = null; }
  if (W) { K = window.W3D.consts; document.body.classList.add('d3'); window.__bardak3d = W; return; }
  let cells = '';
  for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) {
    const X = x - 2.5, Z = 4 - y, q = [P(X, Z), P(X + 1, Z), P(X + 1, Z + 1), P(X, Z + 1)];
    cells += `<path data-cell="${x},${y}" d="M${q.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L')}Z" fill="transparent"/>`;
  }
  st.innerHTML = `<svg viewBox="0 ${VBY} ${SW} ${VBH}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Robot ve bardaklar"><g id="sceneG"></g><g id="hitG">${cells}</g></svg>`;
}
function drawScene() {
  if (W) W.sync({ L: LV, g: G, rob, view });
  else $('sceneG').innerHTML = sceneSVG3(LV, G, rob, view);
}
function drawBoard() { drawScene(); }
function drawGoals() { drawScene(); }
function drawCups(skip) { view.skip = skip || null; drawScene(); }
function drawRobot(heldOverride) { view.held = heldOverride; drawScene(); }

// ---------- animasyon ----------
const STOP = { stop: true };
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
function ease(t) { return t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2; }
function tween(ms, f) {
  ms = ms * (SPEEDS[S.speed] || 1) * (reduce ? 0.3 : 1);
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
const lerp = (a, b, t) => a + (b - a) * t;
async function turnTo(d) {
  const a0 = rob.a, cur = ((Math.round(a0 / 90) % 4) + 4) % 4;
  let diff = (d - cur + 4) % 4; if (diff === 3) diff = -1;
  if (!diff) return;
  SND.don();
  await tween(diff === 2 ? 600 : 380, t => { rob.a = a0 + diff * 90 * t; drawRobot(); });
  rob.a = d * 90; drawRobot();
}
async function bump(dx, dy) {
  const x0 = rob.x, y0 = rob.y;
  await tween(240, t => { rob.x = x0 + dx * .22 * t; rob.y = y0 + dy * .22 * t; drawRobot(); });
  SND.hata();
  await tween(320, t => { const k = .22 * (1 - t); rob.x = x0 + dx * k + Math.sin(t * Math.PI * 5) * .03; rob.y = y0 + dy * k; drawRobot(); });
  rob.x = x0; rob.y = y0; drawRobot();
}
async function shake() {
  const a0 = rob.a; SND.hata();
  await tween(420, t => { rob.a = a0 + Math.sin(t * Math.PI * 6) * 10 * (1 - t); drawRobot(); });
  rob.a = a0; drawRobot();
}
// Bir komutu canlandırarak uygula. Hata varsa {err}.
async function act(c) {
  if (c === 'sol' || c === 'sag') { step(G, c); await turnTo(G.d); return { ok: true }; }
  if (c === 'ileri' || c in ABS_DIR) {
    if (c in ABS_DIR) { G.d = ABS_DIR[c]; await turnTo(G.d); }
    const x0 = G.x, y0 = G.y, r = step(G, 'ileri');
    if (r.err) { await bump(DX[G.d], DY[G.d]); return r; }
    SND.git();
    await tween(460, t => { rob.x = lerp(x0, G.x, t); rob.y = lerp(y0, G.y, t); drawRobot(); });
    return r;
  }
  if (c === 'al') {
    if (G.held) { await shake(); return { err: 'dolu' }; }
    const k = ck(G.x, G.y), l = G.cells[k];
    if (!l || !l.length) { await shake(); return { err: 'bos' }; }
    const col = l[l.length - 1], h0 = rob.h, hp = (l.length - 1) * K.CUP_H;
    view.skip = null; view.held = undefined;
    await tween(260 + Math.abs(h0 - hp) * 300, t => { rob.h = lerp(h0, hp, t); drawScene(); });
    view.skip = k; view.held = col; SND.al();
    await tween(320 + (W ? 200 : 0), t => { rob.h = lerp(hp, K.CARRY, t); drawScene(); });
    const r = step(G, 'al'); view.skip = null; view.held = undefined; drawScene();
    return r;
  }
  if (c === 'birak') {
    if (!G.held) { await shake(); return { err: 'bosEl' }; }
    if (stackAt(G, G.x, G.y).length >= MAXH) { await shake(); return { err: 'yuksek' }; }
    const h0 = rob.h, hd = stackAt(G, G.x, G.y).length * K.CUP_H + K.adj;
    await tween(260 + Math.abs(h0 - hd) * 300, t => { rob.h = lerp(h0, hd, t); drawScene(); });
    const r = step(G, 'birak'); SND.koy(); drawScene();
    await tween(280 + (W ? 200 : 0), t => { rob.h = lerp(hd, K.FORK0, t); drawScene(); });
    return r;
  }
  return { err: 'bilinmeyen' };
}

// ---------- program alanı ----------
function slotHTML(s, i) {
  return `<button class="slot${i === S.sel ? ' sel' : ''}${s.n > 1 ? ' rep' : ''}" data-i="${i}" aria-label="${i + 1}. ${CMDS[s.c].ad}${s.n > 1 ? ' ' + s.n + ' kere' : ''}"><span class="no">${i + 1}</span>${iconSVG(s.c)}${s.n > 1 ? `<span class="x">×${s.n}</span>` : ''}</button>`;
}
function renderProg() {
  const p = prog(), el = $('prog');
  el.innerHTML = p.length ? p.map(slotHTML).join('') :
    `<p class="empty">${S.kumanda ? 'Kumanda modunda: aşağıdaki bir komuta dokun, robot hemen yapsın.' : 'Kodu buraya yazacağız. Aşağıdaki komutlara dokun ya da buraya sürükle.'}</p>`;
  const tot = expand(p).length;
  $('progInfo').textContent = p.length ? `${p.length} satır, ${tot} adım` : '';
  $('repN').textContent = curSlot() ? '×' + (curSlot().n || 1) : '';
  stepDirty = true; stepPtr = 0; markSlot(-1);
}
function curSlot() { const p = prog(); return p[S.sel] || p[p.length - 1]; }
function markSlot(i, cls = 'now') {
  document.querySelectorAll('#prog .slot').forEach(b => b.classList.remove('now', 'bad'));
  if (i >= 0) { const b = document.querySelector(`#prog .slot[data-i="${i}"]`); if (b) { b.classList.add(cls); b.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reduce ? 'auto' : 'smooth' }); } }
}
function addCmd(c) {
  ac();
  if (!cmdOrder().includes(c)) return;
  if (running && !S.kumanda) return;
  const p = prog();
  if (S.kumanda) {
    const last = p[p.length - 1];
    if (last && last.c === c && last.n < 9) last.n++; else p.push({ c, n: 1 });
    S.sel = -1; renderProg(); queueDirect(c); return;
  }
  SND.tik();
  const at = S.sel >= 0 ? S.sel + 1 : p.length;
  p.splice(at, 0, { c, n: 1 });
  S.sel = S.sel >= 0 ? at : -1;
  renderProg(); bubble('');
}
function repeatCmd() {
  if (running) return;
  const s = curSlot(); if (!s) { bubble('Önce bir komut ekle, sonra kaç kere yapılacağını seç.', 'info'); return; }
  s.n = (s.n || 1) % 9 + 1; SND.tik(); renderProg();
}
function delCmd() {
  if (running) return;
  const p = prog(); if (!p.length) return;
  const i = S.sel >= 0 ? S.sel : p.length - 1;
  p.splice(i, 1); S.sel = S.sel >= 0 ? Math.min(i, p.length - 1) : -1;
  SND.tik(); renderProg();
}
function clearProg() {
  if (running) return;
  const p = prog(); if (!p.length) return;
  ask('Kodun hepsi silinsin mi?', 'Sil', () => { p.length = 0; S.sel = -1; renderProg(); });
}

// ---------- çalıştırma ----------
function resetWorld() {
  runTok++; running = false; setRunUI();
  LV = parseLevel(lvlStr()); G = makeGame(LV);
  rob.x = G.x; rob.y = G.y; rob.a = G.d * 90; rob.h = K.FORK0; view.skip = null; view.held = undefined;
  drawBoard(); drawRobot(); updateScore();
  stepPtr = 0; stepDirty = false; markSlot(-1);
}
function setRunUI() {
  document.body.classList.toggle('running', running);
  $('runBtn').hidden = running; $('stopBtn').hidden = !running;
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
      updateScore();
      if (r.err) { fail(r.err, a.slot); return; }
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
  if (stepDirty || stepPtr >= list.length) resetWorld();
  const a = list[stepPtr];
  running = true; setRunUI(); markSlot(a.slot); bubble('');
  const tok = runTok;
  try {
    say(CMDS[a.c].ad);
    const r = await act(a.c);
    if (tok !== runTok) return;
    stepPtr++; updateScore();
    if (r.err) { fail(r.err, a.slot); stepPtr = list.length; return; }
    if (stepPtr >= list.length) finish();
    else bubble(`Adım ${stepPtr} / ${list.length}`, 'info');
  } catch (e) { if (e !== STOP) console.error(e); }
  finally { if (tok === runTok) { running = false; setRunUI(); } }
}
function stop() { runTok++; running = false; setRunUI(); bubble('Durdu. Baştan başlamak için Çalıştır.', 'info'); }
function fail(err, slot) {
  running = false; setRunUI();
  markSlot(slot, 'bad');
  bubble(`${slot + 1}. satır: ${ERR[err] || 'Bir sorun oldu.'}`, 'err');
  say(ERR[err] || '');
}
function finish() {
  markSlot(-1);
  const gc = goalCount(G);
  if (!gc.all) { bubble('Kod bitti.', 'info'); return; }
  if (isWon(G)) { win(); return; }
  if (G.held && gc.done === gc.all) { bubble('Kod bitti ama bardak hâlâ robotun üstünde. Bırak komutunu unuttun mu?', 'info'); return; }
  bubble(`Kod bitti. ${gc.done} / ${gc.all} hedef tamam. Robotu izleyip eksik adımı bul.`, 'info');
}
function bestLines() { if (S.mode !== 'bolum') return 0; const l = LEVELS[S.lvl]; return compress((S.cmdset === 'ok' ? l.o : l.r).split(' ')).length; }
function win() {
  SND.kazan(); say('Harika! Bardaklar yerinde.');
  const n = prog().length;
  if (S.mode === 'serbest') { bubble(`Harika! Bütün hedefler tamam. ${n} satırlık kod.`, 'ok'); confetti(); return; }
  const k = S.cmdset + ':' + S.lvl;
  S.solved[k] = Math.min(S.solved[k] || 999, n);
  save(); renderSide();
  const b = bestLines();
  bubble(`Harika! Bölüm ${S.lvl + 1} tamam. ${n} satırlık kod.${n > b ? ` ${b} satırla da olur, daha kısasını bulabilir misiniz?` : ''}`, 'ok', S.lvl < LEVELS.length - 1);
  confetti();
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
      updateScore();
      if (r.err) {
        const p = prog(), last = p[p.length - 1]; if (last) { last.n--; if (last.n <= 0) p.pop(); }
        renderProg(); bubble(ERR[r.err] || 'Bir sorun oldu.', 'err'); say(ERR[r.err] || '');
      } else { bubble(''); if (isWon(G)) win(); }
    } catch (e) { if (e !== STOP) console.error(e); }
    finally { running = false; document.body.classList.remove('running'); }
  });
}

// ---------- yan panel ----------
const chip = c => `<span class="chip" style="background:${COLORS[c].c}"></span>`;
const cname = c => COLORS[c].ad.toLocaleLowerCase('tr');
function goalSentence(L) {
  const gs = Object.values(L.goals);
  if (!gs.length) return 'Bu matta hedef yok. Robotu istediğin gibi gezdir; Hedef koy aracıyla hedef ekleyebilirsin.';
  return gs.map(w => {
    if (w.length === 1) return `${chip(w)} <b>${COLORS[w].ad}</b> bardağı aynı renk yıldızlı kareye götür.`;
    const ws = w.split('');
    const parts = ws.length === 2 ? [`altta ${cname(ws[0])}`, `üstte ${cname(ws[1])}`] : [`altta ${cname(ws[0])}`, `ortada ${cname(ws[1])}`, `üstte ${cname(ws[2])}`];
    return `${ws.map(chip).join('')} Bu bardakları yıldızlı kareye üst üste koy: ${parts.join(', ')}.`;
  }).join('<br>');
}
function updateScore() {
  if (!G) return;
  const gc = goalCount(G);
  $('goalList').innerHTML = Object.entries(G.goals).map(([k, w]) => {
    const ok = (G.cells[k] || []).join('') === w;
    return `<span class="goal${ok ? ' ok' : ''}"><svg viewBox="-20 ${-15 * w.length - 6} 40 ${15 * w.length + 12}" aria-hidden="true">${miniTower(0, 0, w, !ok)}</svg>${ok ? '<span class="tick">✓</span> yerinde' : 'bekliyor'}</span>`;
  }).join('');
  $('score').innerHTML = gc.all ? `<b>${gc.done} / ${gc.all}</b> hedef tamam${G.held ? ' · robotun üstünde bir bardak var' : ''}` : (G.held ? 'Robotun üstünde bir bardak var.' : '');
  $('meter').style.width = gc.all ? (100 * gc.done / gc.all) + '%' : '0%';
}
function renderSide() {
  const bol = S.mode === 'bolum';
  $('freeBox').hidden = bol;
  document.body.classList.toggle('serbest', !bol);
  $('modeBolum').setAttribute('aria-pressed', bol); $('modeSerbest').setAttribute('aria-pressed', !bol);
  $('cardNav').hidden = !bol;
  const L = parseLevel(lvlStr());
  if (bol) {
    const lv = LEVELS[S.lvl], gr = GROUPS[lv.g];
    $('lvlTitle').textContent = `Bölüm ${S.lvl + 1}`;
    $('lvlGroup').textContent = `${gr.ad}: ${gr.alt}`;
    $('lvlBtn').textContent = `Bölüm ${S.lvl + 1}`;
    const sv = S.solved[S.cmdset + ':' + S.lvl];
    $('starNote').textContent = sv ? `★ Bu bölümü çözdünüz (en kısa: ${sv} satır).` : '';
  } else {
    $('lvlTitle').textContent = 'Serbest';
    $('lvlGroup').textContent = 'Kendi matın';
    $('starNote').textContent = '';
  }
  $('goalText').innerHTML = goalSentence(L);
  $('kumandaBtn').setAttribute('aria-pressed', S.kumanda);
  $('kodBtn').setAttribute('aria-pressed', !S.kumanda);
  document.body.classList.toggle('kumanda', S.kumanda);
  renderTools();
}
function loadLevel(i) {
  S.mode = 'bolum'; S.lvl = (i + LEVELS.length) % LEVELS.length; S.sel = -1;
  if (S.kumanda) S.progs[key()] = [];
  save(); renderSide(); resetWorld(); renderProg(); bubble('');
}
function setFree() {
  S.mode = 'serbest'; S.sel = -1;
  if (S.kumanda) S.progs[key()] = [];
  renderSide(); resetWorld(); renderProg(); bubble('Serbest: matı kur, kodu yaz.', 'info');
}

// ---------- serbest: mat düzenleyici ----------
const TOOL_NOTE = {
  bardak: 'Kareye dokun: seçili renkte bardak koyar (en çok 3 üst üste).',
  hedef: 'Kareye dokun: seçili rengi o karenin hedef kulesine ekler. Tekrar dokun: bir kat daha.',
  kaya: 'Kareye dokun: kaya koyar ya da kaldırır.',
  robot: 'Kareye dokun: robotun başladığı kare olur. Robotun karesine dokun: robot döner.',
  sil: 'Kareye dokun: bardak, hedef ve kaya silinir.',
};
function renderTools() {
  $('swatches').innerHTML = Object.entries(COLORS).map(([k, c]) => `<button class="sw" data-col="${k}" aria-pressed="${S.color === k}" aria-label="${c.ad}" style="background:${c.c}"></button>`).join('');
  document.querySelectorAll('.tool').forEach(b => b.setAttribute('aria-pressed', b.dataset.tool === S.tool));
  $('toolNote').textContent = TOOL_NOTE[S.tool];
}
function editCell(k) {
  if (running) return;
  const L = parseLevel(S.free);
  const occupiedByStart = ck(L.start[0], L.start[1]) === k;
  if (S.tool === 'bardak') {
    if (L.rocks.includes(k)) { bubble('Kayanın üstüne bardak konmaz.', 'err'); return; }
    const cur = L.cups[k] || ''; if (cur.length >= MAXH) { bubble('Bir karede en çok 3 bardak olur.', 'err'); return; }
    L.cups[k] = cur + S.color;
  } else if (S.tool === 'hedef') {
    if (L.rocks.includes(k)) { bubble('Kayanın üstüne hedef konmaz.', 'err'); return; }
    const cur = L.goals[k] || ''; if (cur.length >= MAXH) { bubble('Hedef kule en çok 3 bardak olur.', 'err'); return; }
    L.goals[k] = cur + S.color;
  } else if (S.tool === 'kaya') {
    if (occupiedByStart) { bubble('Robotun başladığı kareye kaya konmaz.', 'err'); return; }
    if (L.rocks.includes(k)) L.rocks = L.rocks.filter(r => r !== k);
    else { L.rocks.push(k); delete L.cups[k]; delete L.goals[k]; }
  } else if (S.tool === 'robot') {
    if (L.rocks.includes(k)) { bubble('Robot kayanın üstünde başlayamaz.', 'err'); return; }
    if (occupiedByStart) L.start[2] = (L.start[2] + 1) % 4;
    else { const [x, y] = k.split(',').map(Number); L.start = [x, y, L.start[2]]; }
  } else if (S.tool === 'sil') {
    delete L.cups[k]; delete L.goals[k]; L.rocks = L.rocks.filter(r => r !== k);
  }
  S.free = levelStr(L); save(); SND.tik();
  renderSide(); resetWorld(); bubble('');
}

// ---------- mesaj ve kutlama ----------
function bubble(t, kind = 'info', next) {
  const b = $('bubble');
  if (!t) { b.hidden = true; return; }
  b.hidden = false; b.className = 'bubble ' + kind; b.innerHTML = '';
  const s = document.createElement('span'); s.textContent = t; b.append(s);
  if (next && S.mode === 'bolum') {
    const n = document.createElement('button'); n.className = 'btn small'; n.textContent = 'Sonraki bölüm';
    n.onclick = () => loadLevel(S.lvl + 1); b.append(n);
  }
}
function confetti() {
  if (reduce) return;
  const box = $('confetti'); box.innerHTML = '';
  const cols = ['#e30613', '#f5c400', '#009fe3', '#009640', '#ef7d00'];
  for (let i = 0; i < 70; i++) {
    const e = document.createElement('i');
    e.style.left = Math.random() * 100 + '%'; e.style.background = cols[i % cols.length];
    e.style.animationDelay = (Math.random() * .6) + 's';
    e.style.setProperty('--r', (Math.random() * 720 - 360) + 'deg'); e.style.setProperty('--d', (Math.random() * 40 - 20) + 'vw');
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
  $('lvlBody').innerHTML = GROUPS.map((gr, gi) => `<section><h3>${gr.ad} <small>${gr.alt}</small></h3><div class="grid5">` +
    LEVELS.map((l, i) => l.g !== gi ? '' : `<button class="pick${i === S.lvl && S.mode === 'bolum' ? ' cur' : ''}" data-lvl="${i}" aria-label="Bölüm ${i + 1}">${levelSVG(parseLevel(l.s))}<span class="lnum">${i + 1}</span>${S.solved[S.cmdset + ':' + i] ? '<span class="star" title="Çözüldü">★</span>' : ''}</button>`).join('') +
    `</div></section>`).join('');
}
function fullScreen() {
  try {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.().catch(() => bubble('Tarayıcı tam ekrana izin vermedi. F11 tuşunu deneyebilirsin.', 'info'));
  } catch (e) { bubble('Tarayıcı tam ekrana izin vermedi. F11 tuşunu deneyebilirsin.', 'info'); }
}
function loadSolution() {
  let sol;
  if (S.mode === 'bolum') { const l = LEVELS[S.lvl]; sol = (S.cmdset === 'ok' ? l.o : l.r).split(' '); }
  else { sol = solve(parseLevel(S.free), S.cmdset, 300000); if (!Object.keys(parseLevel(S.free).goals).length) { bubble('Bu matta hedef yok; çözüm için önce bir hedef koy.', 'info'); $('egtDlg').hidden = true; return; } if (!sol) { bubble('Bu mat için çözüm bulamadım. Hedeflere ulaşılabiliyor mu, bardaklar yetiyor mu, bir bakın.', 'err'); $('egtDlg').hidden = true; return; } }
  const go = () => { S.progs[key()] = compress(sol); S.sel = -1; S.kumanda = false; renderSide(); renderProg(); resetWorld(); $('egtDlg').hidden = true; bubble('Örnek çözüm yüklendi. Çalıştır ile izleyin.', 'info'); };
  if (prog().length) ask('Şu anki kod silinip örnek çözüm yüklensin mi?', 'Yükle', go); else go();
}
function setCmdset(v) {
  if (!CMD_SETS[v] || v === S.cmdset) return;
  if (running) stop();
  S.cmdset = v; S.sel = -1; save();
  paletteInit(); renderSide(); renderProg(); resetWorld();
  bubble(v === 'ok' ? 'Yön okları: robot okun gösterdiği yöne döner ve bir kare gider.' : 'Robot gibi: İleri bir kare gider, Sola dön ve Sağa dön yerinde döner.', 'info');
}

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
function inStrip(x, y) { const r = $('prog').getBoundingClientRect(); return x > r.left - 24 && x < r.right + 24 && y > r.top - 30 && y < r.bottom + 24; }
function placeMark(x, y) {
  const el = $('prog'), m = $('dropMark'); if (!m) return;
  if (!inStrip(x, y)) { m.hidden = true; return; }
  m.hidden = false;
  const pr = el.getBoundingClientRect(), idx = dropIndex(x, y);
  const slots = [...el.querySelectorAll('.slot')].filter(b => !b.classList.contains('lift'));
  let left = 8, top = 6;
  const at = slots.find(b => +b.dataset.i === idx);
  if (at) { const r = at.getBoundingClientRect(); left = r.left - pr.left + el.scrollLeft - 6; top = r.top - pr.top + el.scrollTop; }
  else if (slots.length) { const r = slots[slots.length - 1].getBoundingClientRect(); left = r.right - pr.left + el.scrollLeft + 1; top = r.top - pr.top + el.scrollTop; }
  m.style.left = left + 'px'; m.style.top = top + 'px';
  if (y < pr.top + 22) el.scrollTop -= 8; else if (y > pr.bottom - 22) el.scrollTop += 8;
}
function dragDown(e) {
  if (running || S.kumanda || (e.button && e.button > 0)) return;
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
  if (d.from < 0) { if (inside) { p.splice(idx, 0, { c: d.c, n: 1 }); S.sel = -1; SND.tik(); bubble(''); } }
  else if (!cancel) {
    const item = p.splice(d.from, 1)[0];
    if (inside) { p.splice(idx > d.from ? idx - 1 : idx, 0, item); SND.tik(); }
    else { SND.tik(); bubble('Satırı şeridin dışına bıraktın, silindi.', 'info'); }
    S.sel = -1;
  }
  renderProg();
}

// ---------- olaylar ----------
const KEYS = {
  robot: { ArrowUp: 'ileri', ArrowLeft: 'sol', ArrowRight: 'sag', a: 'al', A: 'al', b: 'birak', B: 'birak' },
  ok: { ArrowUp: 'yukari', ArrowDown: 'asagi', ArrowLeft: 'solagit', ArrowRight: 'sagagit', a: 'al', A: 'al', b: 'birak', B: 'birak' },
};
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
  $('resetBtn').onclick = () => { resetWorld(); bubble('Robot ve bardaklar başa döndü.', 'info'); };
  $('prog').addEventListener('click', e => {
    const b = e.target.closest('.slot'); if (!b || running || justDragged) return;
    const i = +b.dataset.i; S.sel = S.sel === i ? -1 : i; SND.tik(); renderProg();
  });
  $('camBtn').onclick = () => { if (W) W.resetCamera(); };
  $('stage').addEventListener('click', e => { if (W || S.mode !== 'serbest') return; const c = e.target.closest('[data-cell]'); if (c) editCell(c.dataset.cell); });
  $('swatches').addEventListener('click', e => { const b = e.target.closest('[data-col]'); if (b) { S.color = b.dataset.col; if (S.tool !== 'bardak' && S.tool !== 'hedef') S.tool = 'bardak'; renderTools(); } });
  document.querySelectorAll('.tool').forEach(b => b.onclick = () => { S.tool = b.dataset.tool; renderTools(); });
  $('freeClear').onclick = () => ask('Matın hepsi boşaltılsın mı?', 'Boşalt', () => { S.free = 'S:0,4,0|C:|G:|K:'; save(); renderSide(); resetWorld(); });
  $('modeBolum').onclick = () => loadLevel(S.lvl);
  $('modeSerbest').onclick = setFree;
  $('kodBtn').onclick = () => { if (!S.kumanda) return; S.kumanda = false; resetWorld(); renderSide(); renderProg(); };
  $('kumandaBtn').onclick = () => { if (S.kumanda) return; S.kumanda = true; S.progs[key()] = []; S.sel = -1; resetWorld(); renderSide(); renderProg(); bubble('Kumanda: her dokunuşta robot hemen hareket eder.', 'info'); };
  $('prevLvl').onclick = () => loadLevel(S.lvl - 1);
  $('nextLvl').onclick = () => loadLevel(S.lvl + 1);
  $('lvlBtn').onclick = () => { buildPicker(); openDlg('lvlDlg'); };
  $('lvlBody').addEventListener('click', e => { const b = e.target.closest('[data-lvl]'); if (b) { $('lvlDlg').hidden = true; loadLevel(+b.dataset.lvl); } });
  $('fsBtn').onclick = fullScreen;
  $('helpBtn').onclick = () => openDlg('helpDlg');
  $('setBtn').onclick = () => { syncSettings(); openDlg('setDlg'); };
  $('sndChk').onchange = e => { S.sound = e.target.checked; save(); };
  $('voiceChk').onchange = e => { S.voice = e.target.checked; save(); if (S.voice) say('Merhaba! Bardak robotu hazır.'); };
  document.querySelectorAll('input[name=speed]').forEach(r => r.onchange = e => { S.speed = e.target.value; save(); });
  document.querySelectorAll('input[name=cmdset]').forEach(r => r.onchange = e => setCmdset(e.target.value));
  $('solBtn').onclick = loadSolution;
  $('egtBtn').onclick = () => openDlg('egtDlg');
  $('starReset').onclick = () => ask('Bütün yıldızlar silinsin mi?', 'Sil', () => { S.solved = {}; save(); renderSide(); $('egtDlg').hidden = true; });
  $('askOk').onclick = () => { $('askDlg').hidden = true; const cb = askCb; askCb = null; cb && cb(); };
  document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => closeDlg(b));
  document.querySelectorAll('.dlg').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.hidden = true; }));
  document.addEventListener('keydown', e => {
    const open = [...document.querySelectorAll('.dlg')].find(d => !d.hidden);
    if (e.key === 'Escape') { if (open) open.hidden = true; else if (running) stop(); return; }
    if (open || e.target.closest('input,select,textarea')) return;
    const m = KEYS[S.cmdset][e.key];
    if (m) { e.preventDefault(); addCmd(m); return; }
    if (e.key === 'Enter' && !e.target.closest('button')) { e.preventDefault(); run(); }
    if (e.key === 'Backspace') { e.preventDefault(); delCmd(); }
  });
}
function syncSettings() {
  $('sndChk').checked = S.sound; $('voiceChk').checked = S.voice;
  document.querySelectorAll('input[name=speed]').forEach(r => r.checked = r.value === S.speed);
  document.querySelectorAll('input[name=cmdset]').forEach(r => r.checked = r.value === S.cmdset);
  $('voiceNote').textContent = trVoice ? `Ses: ${trVoice.name}` : 'Bu tarayıcıda Türkçe ses bulunamadı; açılırsa varsayılan ses okur.';
}
const HELP = {
  ileri: 'Robot baktığı yöne bir kare gider.',
  sol: 'Robot yerinde sola döner (çeyrek tur). Yer değiştirmez.',
  sag: 'Robot yerinde sağa döner (çeyrek tur). Yer değiştirmez.',
  yukari: 'Robot yukarı döner ve bir kare gider.',
  asagi: 'Robot aşağı döner ve bir kare gider.',
  solagit: 'Robot sola döner ve bir kare gider.',
  sagagit: 'Robot sağa döner ve bir kare gider.',
  al: 'Robot durduğu karedeki en üstteki bardağı üstüne alır.',
  birak: 'Robot üstündeki bardağı durduğu kareye bırakır. Orada bardak varsa üstüne konur.',
};
function paletteInit() {
  $('palette').innerHTML = cmdOrder().map(c => `<button class="cmd" data-cmd="${c}">${iconSVG(c)}<span>${CMDS[c].ad}</span></button>`).join('');
  $('helpCmds').innerHTML = cmdOrder().map(c => `<li>${iconSVG(c, 'hic')}<div><b>${CMDS[c].ad}</b> ${HELP[c]}</div></li>`).join('') +
    `<li><span class="hic rep">×3</span><div><b>Tekrar</b> Seçili satırı birkaç kere yapar. Her dokunuşta sayı bir artar (en çok 9).</div></li>`;
  $('keyNote').textContent = S.cmdset === 'ok'
    ? 'Klavye: ok tuşları = Yukarı, Aşağı, Sola, Sağa; A = Al, B = Bırak, Enter = Çalıştır, Backspace = Sil.'
    : 'Klavye: yukarı ok = İleri, sol ok = Sola dön, sağ ok = Sağa dön; A = Al, B = Bırak, Enter = Çalıştır, Backspace = Sil.';
}
function fit() {
  const m = document.querySelector('main'); if (!m || typeof getComputedStyle !== 'function') return;
  if (matchMedia('(max-width:900px),(orientation:portrait)').matches) { m.style.gridTemplateColumns = ''; return; }
  const cs = getComputedStyle(m);
  const h = m.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  const w = m.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const mw = Math.max(240, Math.min(h * SW / VBH, w * 0.62));
  m.style.gridTemplateColumns = `${Math.floor(mw)}px minmax(0,1fr)`;
}
const hot = window.claude?.hot;
if (hot) hot.snapshot(() => ({ mode: S.mode, lvl: S.lvl, progs: S.progs, kumanda: S.kumanda }));
function start(d) {
  load();
  if (d && typeof d === 'object') { for (const k of ['mode', 'lvl', 'progs', 'kumanda']) if (k in d) S[k] = d[k]; }
  if (!(S.lvl >= 0 && S.lvl < LEVELS.length)) S.lvl = 0;
  stageInit(); paletteInit(); bind();
  fit(); if (typeof ResizeObserver === 'function') new ResizeObserver(fit).observe(document.querySelector('main')); addEventListener('resize', fit);
  renderSide(); resetWorld(); renderProg();
  if (!d || !('lvl' in d)) bubble('Robotu bardağa götür, bardağı alıp yıldızlı kareye bırak. Kodu yaz, Çalıştır’a bas!', 'info');
}
hot?.ready ? hot.ready(start) : start(window.claude?.hot?.data ?? {});
}
