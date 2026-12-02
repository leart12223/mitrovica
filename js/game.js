
'use strict';
/* =====================================================================
   MITROVICE MASSACRE
   One level. Three waves. One bodybuilder. One airstrike to end it all.
   ===================================================================== */

// ---------- utils ----------
const TAU = Math.PI * 2;
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const rint = (a, b) => Math.floor(rnd(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const easeOut = t => 1 - Math.pow(1 - t, 3);
const easeInOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
function mulberry(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const FT = '"Bebas Neue", Impact, "Arial Narrow", sans-serif';
const FB = 'Rubik, "Segoe UI", system-ui, sans-serif';
const QS = new URLSearchParams(location.search);

// ---------- canvas ----------
const cv = document.getElementById('c'); let ctx = cv.getContext('2d'); const mainCtx = ctx;
const lightCv = document.createElement('canvas'), lctx = lightCv.getContext('2d');
let W = 0, H = 0, DPR = 1;
function resize() {
  DPR = Math.min(2, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  cv.style.width = W + 'px'; cv.style.height = H + 'px';
  lightCv.width = Math.ceil(W / 3); lightCv.height = Math.ceil(H / 3);
}
addEventListener('resize', resize); resize();

// =====================================================================
//  AUDIO — everything procedural
// =====================================================================
let AC = null, master, sfxGain, musicGain, noiseBuf, muted = false;
function initAudio() {
  MUS.unlocked = true;
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    const lim = AC.createDynamicsCompressor(); lim.threshold.value = -10; lim.knee.value = 6; lim.ratio.value = 8; lim.attack.value = .003; lim.release.value = .2; lim.connect(AC.destination);
    master = AC.createGain(); master.gain.value = 1; master.connect(lim);
    sfxGain = AC.createGain(); sfxGain.gain.value = 1.8; sfxGain.connect(master);
    musicGain = AC.createGain(); musicGain.gain.value = 0.28; musicGain.connect(master);
    noiseBuf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  } catch (e) { AC = null; }
}
function noise(dur, o = {}) {
  if (!AC) return; const t = AC.currentTime + (o.at || 0);
  const s = AC.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  const f = AC.createBiquadFilter(); f.type = o.type || 'lowpass'; f.frequency.setValueAtTime(o.f || 1000, t); if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + dur); f.Q.value = o.q || 1;
  const gn = AC.createGain(); gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(o.vol || .3, t + (o.attack || .005)); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(gn); gn.connect(o.dest || sfxGain); s.start(t, Math.random() * 1.5); s.stop(t + dur + .05);
}
function tone(freq, dur, o = {}) {
  if (!AC) return; const t = AC.currentTime + (o.at || 0);
  const os = AC.createOscillator(); os.type = o.type || 'sine'; os.frequency.setValueAtTime(freq, t); if (o.f2) os.frequency.exponentialRampToValueAtTime(o.f2, t + dur);
  if (o.det) os.detune.value = o.det;
  const gn = AC.createGain(); gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(o.vol || .2, t + (o.attack || .005)); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let node = os;
  if (o.lp) { const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; os.connect(f); node = f; }
  node.connect(gn); gn.connect(o.dest || sfxGain); os.start(t); os.stop(t + dur + .05);
}
const sfxLast = {};
function sfx(n, v = 1) {
  if (!AC || muted) return;
  const now = AC.currentTime; if (sfxLast[n] && now - sfxLast[n] < 0.03) return; sfxLast[n] = now;
  switch (n) {
    case 'slash': noise(.15, { type: 'bandpass', f: 2600, f2: 700, q: 1.4, vol: .22 }); break;
    case 'heavy': noise(.35, { type: 'bandpass', f: 1500, f2: 250, q: .8, vol: .32 }); tone(110, .3, { f2: 40, vol: .3 }); break;
    case 'hit': noise(.09, { f: 1800, vol: .3 }); tone(150, .09, { type: 'square', f2: 60, vol: .07 }); break;
    case 'crunch': noise(.18, { f: 900, f2: 200, vol: .45 }); tone(80, .2, { f2: 35, vol: .35 }); break;
    case 'shot': noise(.1, { f: 5000, f2: 500, vol: .32 }); tone(170, .07, { type: 'square', f2: 50, vol: .1 }); break;
    case 'fmj': noise(.12, { f: 7000, f2: 400, vol: .36 }); tone(240, .06, { type: 'sawtooth', f2: 60, vol: .1 }); tone(1900, .04, { type: 'square', vol: .03 }); break;
    case 'boom': noise(1.3 * v, { f: 1100, f2: 50, vol: .65 }); tone(62, .9 * v, { f2: 24, vol: .55 }); break;
    case 'mega': noise(4, { f: 1600, f2: 40, vol: .9 }); tone(48, 3, { f2: 18, vol: .8 }); noise(2.5, { type: 'bandpass', f: 300, f2: 60, vol: .5, at: .1 }); break;
    case 'jet': noise(4.2, { type: 'bandpass', f: 260, f2: 2400, q: .6, vol: .38, attack: 1.4 }); noise(4.2, { f: 180, vol: .32, attack: 1.2 }); break;
    case 'groan': { const f = rnd(70, 120); tone(f, .7, { type: 'sawtooth', f2: f * .7, vol: .05, lp: 500, attack: .1 }); break; }
    case 'hurt': tone(260, .18, { type: 'sawtooth', f2: 110, vol: .14 }); noise(.12, { f: 1200, vol: .2 }); break;
    case 'pickup': tone(660, .09, { type: 'triangle', vol: .18 }); tone(990, .14, { type: 'triangle', vol: .18, at: .08 }); break;
    case 'ready': [523, 659, 784, 1047].forEach((f, i) => tone(f, .16, { type: 'square', vol: .07, at: i * .07 })); break;
    case 'roar': noise(1.6, { type: 'bandpass', f: 500, f2: 180, q: 1.2, vol: .5, attack: .1 }); tone(75, 1.5, { type: 'sawtooth', f2: 55, vol: .18, lp: 600, attack: .1 }); break;
    case 'whoosh': noise(.22, { type: 'bandpass', f: 700, f2: 2200, vol: .16 }); break;
    case 'splat': noise(.2, { f: 700, f2: 200, vol: .3 }); break;
    case 'beep': tone(1300, .06, { type: 'square', vol: .05 }); break;
    case 'qok': tone(880, .08, { type: 'square', vol: .1 }); tone(1320, .12, { type: 'square', vol: .1, at: .06 }); break;
    case 'qperfect': [880, 1175, 1760].forEach((f, i) => tone(f, .12, { type: 'square', vol: .09, at: i * .05 })); break;
    case 'qbad': tone(180, .5, { type: 'sawtooth', f2: 70, vol: .2 }); break;
    case 'laser': tone(2200, .05, { type: 'sine', vol: .03 }); break;
    case 'radio': noise(.18, { type: 'bandpass', f: 2500, q: 3, vol: .12 }); break;
    case 'thud': tone(70, .35, { f2: 30, vol: .5 }); noise(.3, { f: 400, vol: .35 }); break;
    case 'spit': noise(.2, { type: 'bandpass', f: 900, f2: 400, vol: .2 }); break;
    case 'click': tone(400, .05, { type: 'square', vol: .06 }); break;
  }
}
// Music: original arrangements in the style of traditional valle (tools/valle.py, see CREDITS.md).
// Each file is a seamless loop; modes crossfade between them.
const TRACKS = { menu: 'music/menu.mp3', story: 'music/story.mp3', wave1: 'music/wave1.mp3', wave2: 'music/wave2.mp3', horde: 'music/horde.mp3', boss: 'music/boss.mp3', finalboss: 'music/finalboss.mp3', wedding: 'music/wedding.mp3', endless: 'music/endless.mp3', victory: 'music/victory.mp3' };
const MODE_TRACK = { title: 'menu', story: 'story', wave: 'wave1', wave2: 'wave2', w3: 'horde', boss: 'boss', finalboss: 'finalboss', wedding: 'wedding', endless: 'endless', fest: 'victory' };
const MUS = { want: null, el: {}, vol: {}, unlocked: false, level: .12 };
try { const v = JSON.parse(localStorage.getItem('mm_musicvol2')); if (typeof v === 'number') MUS.level = v; } catch (e) { }
function music(mode) { MUS.want = mode ? (MODE_TRACK[mode] || mode) : null; }
function musicUpdate(dt = .016) {
  if (!MUS.unlocked) return;
  for (const name of new Set([...Object.keys(MUS.el), MUS.want].filter(Boolean))) {
    let el = MUS.el[name];
    if (!el) { if (name !== MUS.want) continue; el = MUS.el[name] = new Audio(TRACKS[name]); el.loop = true; el.preload = 'auto'; el.volume = 0; MUS.vol[name] = 0; }
    const target = name === MUS.want && !muted ? MUS.level : 0;
    const v = MUS.vol[name] = Math.abs(target - MUS.vol[name]) < dt * .5 ? target : clamp(MUS.vol[name] + Math.sign(target - MUS.vol[name]) * dt * .5, 0, 1);
    try { el.volume = v; } catch (e) { }
    if (target > 0 && el.paused) el.play().catch(() => { });
    if (v <= 0 && target === 0 && !el.paused) el.pause();
  }
}

// =====================================================================
//  INPUT (keyboard, mouse, touch)
// =====================================================================
const keys = {}, kp = {}, mouse = { x: 0, y: 0, l: false, r: false, lp: false, rp: false, moved: false };
let isTouch = false; const tstate = {}, tp = {}; const stick = { id: null, x0: 0, y0: 0, x: 0, y: 0 }; const touches = {};
const inp = {};
const PREVENT = ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'];
addEventListener('keydown', e => { if (PREVENT.includes(e.code)) e.preventDefault(); if (e.repeat) return; keys[e.code] = true; kp[e.code] = true; isTouch = false; initAudio(); });
addEventListener('keyup', e => { keys[e.code] = false; });
cv.addEventListener('mousedown', e => { initAudio(); isTouch = false; if (e.button === 0) { mouse.l = true; mouse.lp = true; } if (e.button === 2) { mouse.r = true; mouse.rp = true; } });
addEventListener('mouseup', e => { if (e.button === 0) mouse.l = false; if (e.button === 2) mouse.r = false; });
cv.addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.moved = true; });
cv.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouse.l = mouse.r = false; if (['play', 'break', 'boss'].includes(G.state)) G.paused = true; });
function touchButtons() {
  const b = [];
  if (G.state === 'qte') {
    const q = G.qte;
    b.push({ id: 'act', x: W - 92, y: H - 110, r: 58, label: 'ACTION' });
    if (q && q.step === 'seq') { const cx = 110, cy = H - 220; b.push({ id: 'U', x: cx, y: cy - 62, r: 34, label: '▲' }, { id: 'D', x: cx, y: cy + 62, r: 34, label: '▼' }, { id: 'L', x: cx - 62, y: cy, r: 34, label: '◀' }, { id: 'R', x: cx + 62, y: cy, r: 34, label: '▶' }); }
    return b;
  }
  if (G.shopOpen || !['play', 'break', 'boss'].includes(G.state)) return b;
  b.push({ id: 'atk', x: W - 86, y: H - 96, r: 50, label: P.weapon === 'gun' ? 'FIRE' : 'SLASH' });
  b.push({ id: 'heavy', x: W - 196, y: H - 62, r: 36, label: 'HEAVY' });
  b.push({ id: 'dodge', x: W - 70, y: H - 212, r: 36, label: 'ROLL' });
  if (P.gun) b.push({ id: 'swap', x: W - 172, y: H - 170, r: 28, label: 'SWAP' });
  const sx = W - 46; ['s1', 's2', 's3', 's4', 's5'].forEach((id, i) => b.push({ id, x: i < 3 ? sx : sx - 58, y: H - 300 - (i % 3) * 62 - (i >= 3 ? 31 : 0), r: 24, label: String(i + 1), streak: i }));
  b.push({ id: 'pause', x: W - 30, y: 30, r: 20, label: 'II' });
  if (G.nearShop) b.push({ id: 'shop', x: W / 2, y: H / 2 + 100, r: 30, label: 'HYR' });
  return b;
}
function hitButton(x, y) { for (const b of touchButtons()) if (Math.hypot(x - b.x, y - b.y) < b.r + 8) return b; return null; }
cv.addEventListener('touchstart', e => {
  e.preventDefault(); isTouch = true; initAudio(); tp.any = true; if (e.changedTouches[0]) G.lastTap = { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY };
  for (const t of e.changedTouches) {
    const b = hitButton(t.clientX, t.clientY);
    if (b) { touches[t.identifier] = { role: 'btn', id: b.id }; tstate[b.id] = true; tp[b.id] = true; }
    else if (t.clientX < W * 0.5 && stick.id === null) { stick.id = t.identifier; stick.x0 = stick.x = t.clientX; stick.y0 = stick.y = t.clientY; touches[t.identifier] = { role: 'stick' }; }
    else touches[t.identifier] = { role: 'tap' };
  }
}, { passive: false });
cv.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === stick.id) { stick.x = t.clientX; stick.y = t.clientY; } }, { passive: false });
function tend(e) { e.preventDefault(); for (const t of e.changedTouches) { const o = touches[t.identifier]; if (o && o.role === 'btn') tstate[o.id] = false; if (t.identifier === stick.id) stick.id = null; delete touches[t.identifier]; } }
cv.addEventListener('touchend', tend, { passive: false }); cv.addEventListener('touchcancel', tend, { passive: false });

function screenToWorld(sx, sy) { return { x: cam.x + (sx - W / 2) / cam.z, y: cam.y + (sy - H / 2) / cam.z }; }
function worldToScreen(x, y) { return { x: (x - cam.x) * cam.z + W / 2, y: (y - cam.y) * cam.z + H / 2 }; }
function buildInput() {
  let mx = 0, my = 0;
  if (keys.KeyW || keys.ArrowUp) my--; if (keys.KeyS || keys.ArrowDown) my++; if (keys.KeyA || keys.ArrowLeft) mx--; if (keys.KeyD || keys.ArrowRight) mx++;
  if (stick.id !== null) { const dx = stick.x - stick.x0, dy = stick.y - stick.y0, d = Math.hypot(dx, dy); if (d > 8) { const m = Math.min(1, d / 55); mx = dx / d * m; my = dy / d * m; } }
  const ml = Math.hypot(mx, my); if (ml > 1) { mx /= ml; my /= ml; }
  inp.mx = mx; inp.my = my;
  inp.attack = mouse.l || keys.KeyJ || !!tstate.atk; inp.attackP = mouse.lp || !!kp.KeyJ || !!tp.atk;
  inp.heavy = mouse.r || keys.KeyK || !!tstate.heavy; inp.heavyP = mouse.rp || !!kp.KeyK || !!tp.heavy;
  inp.dodgeP = !!(kp.Space || kp.ShiftLeft || kp.ShiftRight || tp.dodge);
  inp.s1 = !!(kp.Digit1 || tp.s1); inp.s2 = !!(kp.Digit2 || tp.s2); inp.s3 = !!(kp.Digit3 || tp.s3); inp.s4 = !!(kp.Digit4 || tp.s4); inp.s5 = !!(kp.Digit5 || tp.s5);
  inp.swapP = !!(kp.KeyQ || tp.swap);
  inp.actionP = !!(kp.Space || kp.Enter || kp.KeyJ || mouse.lp || tp.act);
  inp.action = !!(keys.Space || keys.Enter || keys.KeyJ || mouse.l || tstate.act);
  inp.dirP = (kp.KeyW || kp.ArrowUp || tp.U) ? 'U' : (kp.KeyS || kp.ArrowDown || tp.D) ? 'D' : (kp.KeyA || kp.ArrowLeft || tp.L) ? 'L' : (kp.KeyD || kp.ArrowRight || tp.R) ? 'R' : null;
  inp.cancelP = !!(kp.Escape || mouse.rp);
  inp.pauseP = !!(kp.KeyP || kp.Escape || tp.pause);
  inp.anyP = Object.keys(kp).length > 0 || mouse.lp || !!tp.any;
  inp.skipP = !!(kp.Enter || kp.Space || mouse.lp || tp.any);
  if (kp.KeyM) { muted = !muted; if (master) master.gain.value = muted ? 0 : 1; if (muted && VOICE.ok) speechSynthesis.cancel(); }
  if (kp.Minus || kp.NumpadSubtract || kp.Equal || kp.NumpadAdd || kp.KeyN) {
    if (kp.KeyN) MUS.level = MUS.level > 0 ? 0 : .12; else MUS.level = clamp(Math.round((MUS.level + (kp.Minus || kp.NumpadSubtract ? -.05 : .05)) * 100) / 100, 0, 1);
    try { localStorage.setItem('mm_musicvol2', JSON.stringify(MUS.level)); } catch (e) { }
    if (G) G.volT = { t: 1.6 };
  }
  if (kp.KeyV) { VOICE.on = !VOICE.on; if (!VOICE.on && VOICE.ok) speechSynthesis.cancel(); }
  if (!isTouch) { const w = screenToWorld(mouse.x, mouse.y); inp.ax = w.x; inp.ay = w.y; }
  else {
    let best = null, bd = 380;
    for (const e of G.enemies) { if (e.dead) continue; const d = dist(e, P); if (d < bd) { bd = d; best = e; } }
    if (G.boss && G.state === 'boss') { const d = dist(G.boss, P); if (d < 420 && (!best || d < bd + 60)) best = G.boss; }
    if (best) { inp.ax = best.x; inp.ay = best.y; }
    else { const a = (mx || my) ? Math.atan2(my, mx) : P.face; inp.ax = P.x + Math.cos(a) * 100; inp.ay = P.y + Math.sin(a) * 100; }
  }
}
function endInput() { for (const k in kp) delete kp[k]; mouse.lp = mouse.rp = false; mouse.moved = false; for (const k in tp) delete tp[k]; }

// =====================================================================
//  GAME STATE
// =====================================================================
loadMap(QS.get('map') || 'mitrovica');
const cam = { x: START.x, y: START.y, z: 1 };
let G, P;
function freshState() {
  G = {
    state: 'title', stateT: 0, time: 0, wave: 0, kills: 0, streak: 0, bestStreak: 0, combo: 0, comboT: 0, maxCombo: 0, score: 0,
    charges: { k: 0, f: 0, d: 0, b: 0, a: 0 }, cyc: { k: false, f: false, d: false, b: false, a: false }, convoys: [], cones: [], smogs: [], ally: null, mode: null, chapter: 0, band: null, dancers: [], tip: null,
    enemies: [], bullets: [], eproj: [], lobs: [], parts: [], fx: [], pickups: [], floaters: [], lights: [], puddles: [], strikes: [],
    shake: 0, flash: 0, flashCol: '255,255,255', hitstop: 0, boss: null, qte: null, targeting: false, banner: null, subs: [], sub: null,
    letter: 0, camT: null, ws: null, breakT: 0, runT: 0, qteAttempts: 0, qteRank: '-', qteScore: 0, god: QS.has('god'), paused: false,
    flowT: 0, checkpoint: 0, deaths: 0, redFlash: 0, finished: false
  };
  P = {
    x: START.x, y: START.y, r: 13, hp: 100, max: 100, face: 0, walk: 0, moving: false, kx: 0, ky: 0,
    dodgeT: 0, dodgeA: 0, dodgeCd: 0, inv: 0, atkT: 0, atkDur: 0, atkStep: 0, atkQ: false, atkHit: false, atkA: 0, atkKind: '', hitAt: .35, comboWin: 0, lungeT: 0, lungeV: 0, swingDir: 1, heavyC: 0,
    charging: false, charge: 0, weapon: 'sickle', gun: null, ammo: 0, maxAmmo: 1, fireCd: 0, hurtFlash: 0, alive: true, recoil: 0
  };
}
freshState();

const WAVES = [
  { name: 'WAVE I', sub: 'THE NIGHT SHIFT', counts: { walker: 22, runner: 7 }, maxAlive: 12, rate: .95, pts: ['WS', 'ES', 'S', 'WQ'], surge: 0, mus: 'wave' },
  { name: 'WAVE II', sub: 'THE RIVERBANKS', counts: { walker: 28, runner: 14, spitter: 8, brute: 4 }, maxAlive: 20, rate: .62, pts: ['WQ', 'WS', 'ES', 'WN', 'EN', 'SW', 'SE'], surge: 0, mus: 'wave2' },
  { name: 'WAVE III', sub: 'THE HORDE', counts: { walker: 34, runner: 22, spitter: 12, brute: 9, bloater: 10 }, maxAlive: 30, rate: .42, pts: [], surge: 17, mus: 'w3' }
];
const ETYPES = {
  walker: { hp: 45, spd: 58, dmg: 10, r: 14, score: 10 },
  runner: { hp: 26, spd: 150, dmg: 7, r: 12, score: 15 },
  brute: { hp: 200, spd: 46, dmg: 22, r: 22, armor: .6, score: 45 },
  spitter: { hp: 38, spd: 54, dmg: 11, r: 14, score: 20 },
  bloater: { hp: 70, spd: 42, dmg: 24, r: 20, score: 25 }
};
const SUITS = [['#22305a', '#e8e8e8'], ['#1b1b1d', '#ffffff'], ['#5a1e24', '#d9c35a'], ['#2f4f2f', '#f0f0f0'], ['#4a4a4f', '#c33'], ['#6b5a2a', '#222'], ['#3b2d5a', '#e0e0e0']];

// ---------- voices (browser speech synthesis; Flamur speaks Gheg) ----------
const VOICE = { on: true, sq: null, en: null, ok: 'speechSynthesis' in window };
function loadVoices() {
  if (!VOICE.ok) return;
  const vs = speechSynthesis.getVoices();
  // an Albanian voice if the device has one; otherwise Italian reads Albanian spelling closest
  VOICE.sq = vs.find(v => /^sq/i.test(v.lang)) || vs.find(v => /^it/i.test(v.lang)) || vs.find(v => /^(es|pt|ro)/i.test(v.lang)) || null;
  VOICE.en = vs.find(v => /^en[-_]GB/i.test(v.lang)) || vs.find(v => /^en/i.test(v.lang)) || null;
}
if (VOICE.ok) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }
function speak(text, who, interrupt = true) {
  if (!VOICE.ok || !VOICE.on || muted) return;
  try {
    if (!interrupt && speechSynthesis.speaking) return;
    const u = new SpeechSynthesisUtterance(text.replace(/\.\.\./g, ','));
    const SQP = { FLAMUR: [.75, 1.02], BOSS_SQ: [.4, .92], BABAROKKA: [.1, .8], TRIBI: [1.05, 1.15], 'SKËNDERBEU': [.45, .85], DAJA: [.6, 1], 'KUSHËRIRI': [1.2, 1.2], 'ADEM JASHARI': [.6, .9] };
    if (SQP[who]) { if (VOICE.sq) u.voice = VOICE.sq; u.lang = VOICE.sq ? VOICE.sq.lang : 'sq-AL'; u.pitch = SQP[who][0]; u.rate = SQP[who][1]; }
    else if (who === 'BOSS') { if (VOICE.en) u.voice = VOICE.en; u.lang = 'en-GB'; u.pitch = .35; u.rate = .92; }
    else { if (VOICE.en) u.voice = VOICE.en; u.lang = 'en-US'; u.pitch = 1.15; u.rate = 1.18; }
    if (interrupt) speechSynthesis.cancel();
    speechSynthesis.speak(u);
  } catch (e) { }
}
const BARKS = {
  kill: ['Hajt!', 'Merre!', 'Ik bre!', 'Kqyr qysh bahet!', 'Hajde, hajde!', 'Valla po!', 'Edhe nji!'],
  hurt: ['Uf!', 'Ah, nana!', 'Ec bre!'],
  burek: ['Burek me mish, ah!', 'Ky burek m\'shpëtoi.'],
  low: ['M\'duhet nji burek...'],
  bomb: ['Hajt, lshojeni krejt!'],
  boss: ['Hajt, ti me xhaketë!', 'Ku po ikë, bre?']
};
function bark(kind, force) {
  if (!force && (G.barkT > 0 || Math.random() < .35)) return;
  const t = pick(BARKS[kind]); G.barkT = 5; if (kind !== 'kill') P.bubble = { text: t, t: 1.8 };
  speak(t, 'FLAMUR', false);
}
function say(who, text, dur, tr) { G.subs.push({ who, text, tr, dur: dur || clamp(1.6 + text.length * .05, 2.2, 4.6) }); }
function banner(title, sub, dur = 3) { G.banner = { title, sub, t: 0, dur }; }
function floater(x, y, text, col = '#fff', size = 16, life = .8) { G.floaters.push({ x, y, text, col, size, life, max: life, vy: -55 }); }
function addShake(v) { G.shake = Math.min(1.6, G.shake + v); }
function light(x, y, r, a, life) { G.lights.push({ x, y, r, a, life, max: life }); }

// ---------- particles ----------
function part(o) { if (G.parts.length > 650) G.parts.splice(0, 120); if (o.k === 'smoke' && o.s > 34) o.s = 34; o.max = o.life; o.z = o.z || 0; o.vz = o.vz || 0; G.parts.push(o); }
function bloodBurst(x, y, a, n = 8, col = '#7a1010') {
  if (G.enemies.length > 35) n = Math.ceil(n / 2);
  for (let i = 0; i < n; i++) { const s = rnd(60, 260), aa = a + rnd(-.8, .8); part({ k: 'blood', x, y, z: 14, vx: Math.cos(aa) * s, vy: Math.sin(aa) * s, vz: rnd(40, 180), life: rnd(.4, .8), s: rnd(1.5, 3.5), c: col }); }
}
function sparks(x, y, n = 8, col = '#ffd27a') { for (let i = 0; i < n; i++) { const a = rnd(TAU), s = rnd(120, 420); part({ k: 'spark', x, y, z: 12, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rnd(.15, .35), s: 2, c: col }); } }
function dustRing(x, y, n = 14, r = 30) { for (let i = 0; i < n; i++) { const a = i / n * TAU; part({ k: 'smoke', x: x + Math.cos(a) * r * .3, y: y + Math.sin(a) * r * .3, vx: Math.cos(a) * r * 3, vy: Math.sin(a) * r * 1.6, life: rnd(.5, .9), s: rnd(8, 14), c: '150,140,120' }); } }
function explode(x, y, R, dmg, o = {}) {
  for (const e of G.enemies) { if (e.dead) continue; const d = Math.hypot(e.x - x, e.y - y); if (d < R + e.r) damageEnemy(e, dmg * (1 - .45 * d / (R + e.r)), Math.atan2(e.y - y, e.x - x), 520, 'boom'); }
  if (o.boss && G.boss && G.state === 'boss' && Math.hypot(G.boss.x - x, G.boss.y - y) < R + G.boss.r) hurtBoss(o.boss);
  if (o.pdmg && Math.hypot(P.x - x, P.y - y) < R + P.r) hurtPlayer(o.pdmg, x, y, 520);
  const big = R > 100;
  part({ k: 'flash', x, y, life: .12, s: R * 1.3 });
  for (let i = 0; i < (big ? 26 : 16); i++) { const a = rnd(TAU), s = rnd(40, R * 3); part({ k: 'fire', x: x + rnd(-8, 8), y: y + rnd(-8, 8), z: rnd(0, 20), vx: Math.cos(a) * s, vy: Math.sin(a) * s * .7, vz: rnd(20, 160), life: rnd(.35, .8), s: rnd(R * .12, R * .3) }); }
  for (let i = 0; i < (big ? 16 : 9); i++) { const a = rnd(TAU), s = rnd(20, R * 1.4); part({ k: 'smoke', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s * .7 - 20, life: rnd(1, 2.2), s: rnd(R * .15, R * .35), c: '40,36,34' }); }
  for (let i = 0; i < (big ? 12 : 6); i++) { const a = rnd(TAU), s = rnd(120, 420); part({ k: 'debris', x, y, z: 6, vx: Math.cos(a) * s, vy: Math.sin(a) * s, vz: rnd(150, 420), life: rnd(.7, 1.3), s: rnd(2, 4), c: pick(['#3a3530', '#5a4a3a', '#222']) }); }
  sparks(x, y, big ? 14 : 8, '#ffcf6a');
  G.fx.push({ t: 'ring', x, y, r: 6, R: R * 1.5, spd: R * 5, col: '255,210,140', w: 6 });
  light(x, y, R * 3.4, 1, .5);
  decalScorch(x, y, R * .8);
  if (!o.silent) sfx('boom', big ? 1.4 : 1);
  addShake(o.shake !== undefined ? o.shake : (big ? .5 : .3));
}

// =====================================================================
//  ENEMIES
// =====================================================================
function spawnEnemy(type, x, y, rise) {
  const T = ETYPES[type];
  const e = { type, x, y, vx: 0, vy: 0, kx: 0, ky: 0, r: T.r, hp: T.hp, max: T.hp, spd: T.spd * rnd(.88, 1.14), dmg: T.dmg, armor: T.armor || 0, face: 0, walk: rnd(TAU), atk: 0, atkCd: rnd(.4, 1), flash: 0, stag: 0, dead: false, spitCd: rnd(1, 2.5), fuse: -1, suit: pick(SUITS), groanT: rnd(2, 9), rise: rise ? 1 : 0, score: T.score, skin: pick(['#8b9a74', '#7f8e6c', '#9aa384', '#8a957a']) };
  G.enemies.push(e); return e;
}
function damageEnemy(e, dmg, a, kb, src) {
  if (e.dead) return;
  e.hp -= dmg; e.flash = .1;
  const kr = e.type === 'brute' ? .3 : e.type === 'bloater' ? .55 : 1;
  e.kx += Math.cos(a) * kb * kr; e.ky += Math.sin(a) * kb * kr;
  if (src !== 'bullet') { e.stag = e.type === 'brute' ? .08 : .25; if (e.type !== 'brute') e.atk = 0; } else e.stag = Math.max(e.stag, .04);
  bloodBurst(e.x, e.y, a, src === 'bullet' ? 3 : 7, e.type === 'bloater' || e.type === 'spitter' ? '#4f6a1a' : '#6e0f0f');
  if (src === 'heavy' && dmg >= 40) floater(e.x + rnd(-6, 6), e.y - 40, Math.round(dmg), '#ffcf4a', 18, .6);
  G.combo++; G.comboT = 2.2; G.maxCombo = Math.max(G.maxCombo, G.combo);
  if (e.hp <= 0) killEnemy(e, src, a);
}
function killEnemy(e, src, a = rnd(TAU)) {
  if (e.dead) return; e.dead = true;
  if (e.type === 'bloater') { explode(e.x, e.y, 105, 90, { pdmg: 22, shake: .35 }); bloodBurst(e.x, e.y, a, 22, '#5a7a1e'); decalBlood(e.x, e.y, 2.2, 'rgba(70,95,25,.55)'); }
  bloodBurst(e.x, e.y, a, src === 'heavy' || src === 'boom' ? 18 : 10, e.type === 'spitter' ? '#4f6a1a' : '#6e0f0f');
  decalBlood(e.x, e.y, e.type === 'brute' ? 1.8 : 1.2);
  if (src === 'heavy' || src === 'boom') for (let i = 0; i < 5; i++) part({ k: 'debris', x: e.x, y: e.y, z: 12, vx: rnd(-220, 220), vy: rnd(-220, 220), vz: rnd(150, 380), life: rnd(.6, 1), s: rnd(2.5, 4.5), c: pick(['#6b1212', e.skin, e.suit[0]]) });
  part({ k: 'corpse', x: e.x, y: e.y, life: 2.4, s: e.r, c: e.suit[0], skin: e.skin, face: e.face, type: e.type });
  G.score += e.score * (1 + Math.min(5, Math.floor(G.combo / 10)));
  if (src === 'heavy' || (G.combo > 0 && G.combo % 12 === 0)) bark('kill');
  if (G.state === 'play' || G.state === 'boss') addKill();
  if (Math.random() < .05 || (e.type === 'brute' && Math.random() < .4)) G.pickups.push({ x: e.x, y: e.y, t: 0, kind: 'burek' });
}
function addKill() {
  G.kills++; G.streak++; G.bestStreak = Math.max(G.bestStreak, G.streak);
  if (!G.cyc.k && G.streak >= 8) { G.cyc.k = true; grant('k'); }
  if (!G.cyc.f && G.streak >= 18) { G.cyc.f = true; grant('f'); }
  if (!G.cyc.b && G.streak >= 30) { G.cyc.b = true; grant('b'); }
}
function grant(k) {
  sfx('ready');
  if (k === 'k') { G.charges.k = Math.min(2, G.charges.k + 1); banner('KILLSTREAK', 'TIRANA KALASHNIKOV READY — PRESS ' + (isTouch ? '[1]' : '1'), 2.2); }
  if (k === 'f') {
    if (P.gun === 'ak') { P.gun = 'fmj'; P.ammo = P.maxAmmo = 220; banner('KILLSTREAK', 'FMJ UPGRADE — KALASH UPGRADED IN HAND', 2.2); }
    else { G.charges.f = Math.min(2, G.charges.f + 1); banner('KILLSTREAK', 'FMJ KALASH READY — PRESS 2', 2.2); }
  }
  if (k === 'b') { G.charges.b = Math.min(2, G.charges.b + 1); banner('KILLSTREAK', 'CARPET BOMB READY — PRESS 3', 2.6); say('EAGLE-2', 'Joint package is airborne. Give us a target, Flamur.'); sfx('radio'); }
}
function updateEnemies(dt) {
  const es = G.enemies;
  for (const e of es) {
    if (e.dead) continue;
    e.flash -= dt; e.stag -= dt; e.atkCd -= dt; e.spitCd -= dt;
    if (e.rise > 0) { e.rise -= dt * 1.3; if (Math.random() < .3) part({ k: 'smoke', x: e.x + rnd(-10, 10), y: e.y, vx: rnd(-20, 20), vy: rnd(-20, 0), life: .6, s: 8, c: '90,80,60' }); continue; }
    const TG = enemyTarget(e), dx = TG.x - e.x, dy = TG.y - e.y, d = Math.hypot(dx, dy) || 1;
    let mx = 0, my = 0, handled = false; const bm = e.buff > 0 ? 1.35 : 1;
    const canAct = P.alive && G.state !== 'qte';
    if (e.groanT -= dt, e.groanT <= 0) { e.groanT = rnd(4, 11); if (d < 600) sfx('groan'); }
    if (e.atk > 0) {
      e.atk -= dt;
      if (e.atk <= 0) { if (TG !== P) { if (d < e.r + TG.r + 18) damageBand(e.dmg * bm); } else if (d < e.r + P.r + 18 && canAct) hurtPlayer(e.dmg * bm, e.x, e.y, e.type === 'brute' ? 420 : 200); e.atkCd = e.type === 'brute' ? 1.5 : 1.05; }
    } else if (e.stag <= 0 && canAct && (handled = specialAI(e, dt, dx, dy, d))) {
    } else if (e.stag <= 0 && canAct) {
      if (e.type === 'spitter' && d < 340 && d > 110 && e.spitCd <= 0 && los(e, P)) {
        e.spitCd = rnd(2.2, 3.2); const a = Math.atan2(dy, dx);
        G.eproj.push({ kind: 'spit', x: e.x + Math.cos(a) * 16, y: e.y + Math.sin(a) * 16, vx: Math.cos(a) * 320, vy: Math.sin(a) * 320, r: 7, dmg: e.dmg, life: 2 }); sfx('spit');
      }
      if (e.type === 'spitter' && d < 190) { mx = -dx / d * .7; my = -dy / d * .7; }
      else if (d < e.r + (TG === P ? P.r : TG.r) + 8) {
        if (e.type === 'bloater') { if (e.fuse < 0) { e.fuse = .55; } }
        else if (e.atkCd <= 0) e.atk = e.type === 'brute' ? .55 : .36;
      } else {
        let dir = d < 120 ? { x: dx / d, y: dy / d } : flowDir(e.x, e.y);
        if (!dir) dir = { x: dx / d, y: dy / d };
        mx = dir.x; my = dir.y;
      }
    }
    if (e.fuse >= 0) { e.fuse -= dt; if (e.fuse <= 0) { killEnemy(e, 'fuse'); continue; } }
    const slow = (e.atk > 0 ? .2 : d > 520 ? 1.8 : 1) * bm;
    if (!handled) { e.vx = lerp(e.vx, mx * e.spd * slow, Math.min(1, dt * 8)); e.vy = lerp(e.vy, my * e.spd * slow, Math.min(1, dt * 8)); }
    e.x += (e.vx + e.kx) * dt; e.y += (e.vy + e.ky) * dt;
    const kd = Math.max(0, 1 - 7 * dt); e.kx *= kd; e.ky *= kd; if (e.type === 'taxi') { e.kx *= .3; e.ky *= .3; }
    if (Math.abs(e.vx) + Math.abs(e.vy) > 5) { e.walk += dt * e.spd * .09; }
    if (d > 1 && !(e.type === 'taxi' && e.st !== 'cruise')) e.face = e.type === 'taxi' ? Math.atan2(e.vy, e.vx) : Math.atan2(dy, dx);
  }
  // separation
  for (let i = 0; i < es.length; i++) {
    const a = es[i]; if (a.dead) continue;
    for (let j = i + 1; j < es.length; j++) {
      const b = es[j]; if (b.dead) continue;
      const dx = b.x - a.x, dy = b.y - a.y, rr = a.r + b.r, d2 = dx * dx + dy * dy;
      if (d2 < rr * rr && d2 > .01) { const d = Math.sqrt(d2), o = (rr - d) / 2, nx = dx / d, ny = dy / d; a.x -= nx * o; a.y -= ny * o; b.x += nx * o; b.y += ny * o; }
    }
    const dx = a.x - P.x, dy = a.y - P.y, rr = a.r + P.r, d2 = dx * dx + dy * dy;
    if (d2 < rr * rr && d2 > .01 && P.dodgeT <= 0) { const d = Math.sqrt(d2), o = rr - d; a.x += dx / d * o * .8; a.y += dy / d * o * .8; P.x -= dx / d * o * .2; P.y -= dy / d * o * .2; }
    if (G.boss && !G.boss.dead) { const B = G.boss, ddx = a.x - B.x, ddy = a.y - B.y, r2 = a.r + B.r, dd = ddx * ddx + ddy * ddy; if (dd < r2 * r2 && dd > .01) { const d = Math.sqrt(dd); a.x += ddx / d * (r2 - d); a.y += ddy / d * (r2 - d); } }
    resolve(a);
  }
  G.enemies = es.filter(e => !e.dead);
}

// ---------- waves ----------
function startWave(i) {
  G.wave = i; G.checkpoint = i;
  if (G.mode === 'endless' && endlessBossWave()) { startBossIntro(); return; }
  const w = curWave(i);
  G.ws = { t: 0, dur: waveDuration(i), spawnT: 1.2, surgeT: w.surge, over: false };
  G.state = 'play'; G.stateT = 0;
  banner(w.name, w.sub, 3.4); music(w.mus);
  const lines = [["Hajt bre, afrohuni!", "Come on then, get closer!"], ["Valla paskan dalë prej çdo qoshe!", "I swear, they're coming out of every corner!"], ["Krejt qyteti plot me ta... e unë me papuqe.", "The whole town full of them... and me in slippers."], ['Edhe ma shumë? Ku po i gjeni, bre?', 'Even more? Where do you find them, man?']];
  if (i < 6) say('FLAMUR', lines[i % lines.length][0], 0, lines[i % lines.length][1]);
}
function pickSpawn(w) {
  // any reachable cell further out
  for (let i = 0; i < 200; i++) { const c = rint(0, GW * GH - 1); if (!blocked[c] && flow[c] > 20 && flow[c] < 90) return { x: (c % GW + .5) * CELL, y: ((c / GW | 0) + .5) * CELL, name: 'THE STREETS' }; }
  return { x: P.x + 600, y: P.y, name: 'THE STREETS' };
}
// spawn just off-screen around Flamur, on ground that has a walking path to him
function ringSpawn(w) {
  const hw = W / 2 / cam.z + 60, hh = H / 2 / cam.z + 80;
  for (let i = 0; i < 60; i++) {
    const a = rnd(TAU), r = rnd(Math.max(hw, hh) * .9, Math.max(hw, hh) * .9 + 320);
    const x = P.x + Math.cos(a) * r, y = P.y + Math.sin(a) * r;
    if (x < 40 || y < 40 || x > WW - 40 || y > WH - 40) continue;
    if (Math.abs(x - cam.x) < hw && Math.abs(y - cam.y) < hh) continue;
    const c = ((y / CELL) | 0) * GW + ((x / CELL) | 0);
    if (blocked[c] || flow[c] < 0 || flow[c] > 45) continue;
    const z = zoneAt(x, y); return { x, y, name: z ? z.name : 'THE STREETS' };
  }
  return pickSpawn(w);
}
function spawnAt(sp, type) { const e = spawnEnemy(type, sp.x + rnd(-30, 30), sp.y + rnd(-30, 30)); resolve(e); return e; }
function updateWaves(dt) {
  // survive the clock: spawning speeds up and the crowd grows as the wave goes on
  const ws = G.ws, w = curWave(G.wave);
  ws.t += dt; const p = clamp(ws.t / ws.dur, 0, 1);
  const cap = Math.min(60, Math.round(lerp(w.maxAlive * 1.0, w.maxAlive * 2.2, p))), rate = w.rate * lerp(.7, .28, p);
  ws.spawnT -= dt;
  if (ws.spawnT <= 0 && G.enemies.length < cap) {
    const sp = ringSpawn(w), n = rint(2, G.wave + 3 + Math.floor(p * 3));
    for (let i = 0; i < n; i++) spawnAt(sp, pickType(w, p));
    ws.spawnT = rate * rnd(.7, 1.3) * n;
  }
  if (w.surge) {
    ws.surgeT -= dt * (1 + p);
    if (ws.surgeT <= 0) {
      ws.surgeT = w.surge; const sp = ringSpawn(w);
      banner('HORDE INCOMING', 'FROM ' + sp.name, 2.2); sfx('roar');
      for (let i = 0; i < 8 + Math.floor(p * 6); i++) spawnAt(sp, Math.random() < .6 ? 'runner' : pickType(w, p));
    }
  }
  if (ws.dur - ws.t < 10 && !ws.warned) { ws.warned = true; say('FLAMUR', 'Edhe dhjetë sekonda! Duro!', 1.6, 'Ten more seconds! Hold on!'); }
  if (ws.t >= ws.dur) {
    // time's up: the rest of the wave collapses
    for (const e of G.enemies) { e.dead = true; bloodBurst(e.x, e.y, rnd(TAU), 4); part({ k: 'corpse', x: e.x, y: e.y, life: 2.4, s: e.r, c: e.suit[0], skin: e.skin, face: e.face, type: e.type }); }
    G.enemies = []; G.eproj = []; G.lobs = [];
    waveClear();
  }
}
function waveDuration(i) { return G.mode === 'endless' ? Math.min(150, 40 + i * 10) : G.mode === 'wedding' ? 50 + i * 15 : 45 + i * 20; }
// pick a zombie type: the wave's counts are the mix; heavy types grow more likely as the wave goes on
function pickType(w, p) {
  let tot = 0; const ks = Object.keys(w.counts), wt = ks.map(k => { const v = w.counts[k] * (['brute', 'bloater', 'taxi', 'shepherd'].includes(k) ? .4 + p * 1.2 : 1); tot += v; return v; });
  let r = Math.random() * tot; for (let i = 0; i < ks.length; i++) { r -= wt[i]; if (r <= 0) return ks[i]; } return ks[0];
}
function waveClear() {
  const last = G.mode !== 'endless' && G.wave >= waveTotal() - 1;
  G.state = 'break'; G.breakT = last ? 6 : 7; G.stateT = 0;
  banner(curWave(G.wave).name + ' SURVIVED', last && G.mode === 'story' ? 'SOMETHING BIG IS COMING...' : 'BREATHE. EAT A BUREK.', 3.5);
  P.hp = Math.min(P.max, P.hp + 25);
  for (let i = 0; i < 2; i++) G.pickups.push({ x: P.x + rnd(-120, 120), y: P.y + rnd(-120, 120), t: 0, kind: 'burek' });
  for (const p of G.pickups) resolve(Object.assign(p, { r: 10 }));
  const q = last && G.mode === 'story' && G.chapter === 0 ? ["Qka po dridhet dheu kshtu? Dikush po bon skuat?", "Why is the ground shaking like that? Is someone doing squats?"] : CLEAR_LINES[G.wave % CLEAR_LINES.length];
  say('FLAMUR', q[0], 0, q[1]);
}

// =====================================================================
//  PLAYER
// =====================================================================
function hurtPlayer(dmg, sx, sy, kb = 220) {
  if (P.inv > 0 || !P.alive || G.state === 'qte' || G.state === 'bossIntro') return false;
  if (G.god) dmg = 0;
  if (G.up) dmg *= 1 - .12 * G.up.arm;
  P.hp -= dmg; P.inv = .45; P.hurtFlash = 1; G.redFlash = .5;
  const a = Math.atan2(P.y - sy, P.x - sx); P.kx += Math.cos(a) * kb; P.ky += Math.sin(a) * kb;
  G.streak = Math.max(0, G.streak - 3);
  P.charging = false; P.charge = 0;
  addShake(.28); sfx('hurt'); bloodBurst(P.x, P.y, a, 6); if (dmg >= 15) bark('hurt');
  if (P.hp <= 0) { P.hp = 0; playerDie(); }
  return true;
}
function playerDie() {
  P.alive = false; G.deaths++; G.state = 'dead'; G.stateT = 0; music(null); if (G.mode === 'endless') endlessSaveBest();
  banner('', '', .1); G.subs = []; G.sub = null; G.targeting = false;
  bloodBurst(P.x, P.y, 0, 30); decalBlood(P.x, P.y, 2.5); sfx('thud');
}
function startLight(aim) {
  const step = (P.comboWin > 0 || P.atkT > 0) ? (P.atkStep + 1) % 3 : 0;
  P.atkStep = step; P.atkKind = 'l'; P.atkDur = step === 2 ? .36 : .22; P.atkT = P.atkDur; P.hitAt = .35; P.atkHit = false; P.atkA = aim; P.face = aim;
  P.lungeT = .08; P.lungeV = step === 2 ? 440 : 270; P.swingDir = step === 1 ? -1 : 1; sfx('slash');
}
function startHeavy(aim, c) {
  P.atkKind = 'h'; P.heavyC = c; P.atkDur = .42; P.atkT = .42; P.hitAt = .45; P.atkHit = false; P.atkA = aim; P.face = aim; P.lungeT = .12; P.lungeV = 220 + 260 * c; P.swingDir = 1; sfx('heavy');
}
function doMelee() {
  const h = P.atkKind === 'h', c = P.heavyC || 0, step = P.atkStep;
  const range = h ? 104 + 34 * c : (step === 2 ? 94 : 78), arc = h ? 3.4 : (step === 2 ? 3.8 : 2.2);
  const dmg = (h ? 45 + 70 * c : (step === 2 ? 36 : 20 + rnd(0, 6))) * (G.buffs && G.buffs.dmg > 0 ? 1.3 : 1), kb = h ? 380 + 260 * c : (step === 2 ? 340 : 150);
  G.fx.push({ t: 'slash', x: P.x, y: P.y - 14, a: P.atkA, arc, range, life: h ? .24 : .17, max: h ? .24 : .17, heavy: h, dir: P.swingDir, c });
  let hits = 0;
  for (const e of G.enemies) {
    if (e.dead || e.rise > 0) continue;
    const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy);
    if (d > range + e.r) continue;
    if (Math.abs(angDiff(P.atkA, Math.atan2(dy, dx))) > arc / 2 && d > e.r + 10) continue;
    let dd = dmg;
    if (e.armor > 0) { if (h) { e.armor = 0; sparks(e.x, e.y - 30, 16, '#cfd6e0'); floater(e.x, e.y - 60, 'ARMOUR BROKEN', '#9fd3ff', 15, 1); part({ k: 'debris', x: e.x, y: e.y, z: 40, vx: rnd(-150, 150), vy: rnd(-150, 150), vz: 300, life: 1.2, s: 6, c: '#2b2f36' }); sfx('crunch'); dd *= 1.2; } else { dd *= 1 - e.armor; sparks(e.x, e.y - 20, 4, '#cfd6e0'); } }
    damageEnemy(e, dd, Math.atan2(dy, dx), kb, h ? 'heavy' : 'slash'); hits++;
  }
  const B = G.boss;
  if (B && G.state === 'boss' && (B.z || 0) < 50) {
    const dx = B.x - P.x, dy = B.y - P.y, d = Math.hypot(dx, dy);
    if (d < range + B.r && (Math.abs(angDiff(P.atkA, Math.atan2(dy, dx))) < arc / 2 + .3 || d < B.r + 14)) { hurtBoss(h ? dmg * 1.1 : dmg); hits++; bloodBurst(B.x, B.y - 30, Math.atan2(dy, dx), 6); }
  }
  for (const p of G.eproj) {
    if (p.dead || p.kind === 'car') continue;
    const dx = p.x - P.x, dy = p.y - P.y, d = Math.hypot(dx, dy);
    if (d < range + 14 && Math.abs(angDiff(P.atkA, Math.atan2(dy, dx))) < arc / 2 + .2) { p.dead = true; sparks(p.x, p.y, 10, '#fff2b0'); floater(p.x, p.y - 20, 'PARRY!', '#7ff0ff', 18, .8); G.score += 50; sfx('click'); }
  }
  if (hits) { G.hitstop = h ? .075 + .04 * c : .028; addShake(h ? .3 + .35 * c : .08); sfx(h ? 'crunch' : 'hit'); }
  if (h) { decalCrack(P.x + Math.cos(P.atkA) * 50, P.y + Math.sin(P.atkA) * 50, 30 + 30 * c); dustRing(P.x + Math.cos(P.atkA) * 50, P.y + Math.sin(P.atkA) * 50, 10, 20 + 20 * c); }
}
function equipGun(kind) {
  P.gun = kind; P.weapon = 'gun'; P.ammo = P.maxAmmo = kind === 'fmj' ? 220 : 150;
  banner(kind === 'fmj' ? 'FMJ KALASH' : 'TIRANA KALASHNIKOV', kind === 'fmj' ? 'ARMOUR-PIERCING. THROUGH-AND-THROUGH.' : 'Q TO SWAP BACK TO THE SICKLE', 1.8);
  sfx('click'); if (kind === 'fmj') say('FLAMUR', "Fishekë t'blinduem. Si Mercedesi i dajës.", 0, "Armour-piercing rounds. Like my uncle's Mercedes."); else say('FLAMUR', "Drejt prej Tirone. A po t'vjen era?", 0, 'Straight from Tirana. Can you smell it?');
}
function fireGun(aim) {
  const fmj = P.gun === 'fmj';
  P.fireCd = fmj ? .072 : .088;
  const spr = fmj ? .03 : .065, a = aim + rnd(-spr, spr);
  const mx = P.x + Math.cos(aim) * 36, my = P.y + Math.sin(aim) * 36;
  G.bullets.push({ x: mx, y: my, px: mx, py: my, vx: Math.cos(a) * 1900, vy: Math.sin(a) * 1900, dmg: (fmj ? 18 : 11) * (G.buffs && G.buffs.dmg > 0 ? 1.3 : 1), pierce: fmj ? 4 : 0, ap: fmj, life: .55, hit: new Set(), fmj });
  P.ammo--; P.recoil = 1;
  light(mx, my, 150, .95, .05);
  G.fx.push({ t: 'muzzle', x: mx, y: my - 14, a: aim, life: .05, max: .05, fmj });
  part({ k: 'shell', x: P.x, y: P.y, z: 18, vx: Math.cos(aim + 1.6) * rnd(80, 140), vy: Math.sin(aim + 1.6) * rnd(80, 140), vz: rnd(80, 160), life: .8, s: 2, c: fmj ? '#e8c34a' : '#c9a24a' });
  P.kx -= Math.cos(aim) * 22; P.ky -= Math.sin(aim) * 22; addShake(fmj ? .05 : .04); sfx(fmj ? 'fmj' : 'shot');
  if (P.ammo <= 0) { P.gun = null; P.weapon = 'sickle'; floater(P.x, P.y - 60, 'OUT OF AMMO', '#ff8a6a', 16, 1.2); }
}
function updatePlayer(dt) {
  if (!P.alive) return;
  P.inv -= dt; P.dodgeCd -= dt; P.fireCd -= dt; P.comboWin -= dt; P.hurtFlash = Math.max(0, P.hurtFlash - dt * 3); P.recoil = Math.max(0, P.recoil - dt * 12);
  const aim = Math.atan2(inp.ay - P.y, inp.ax - P.x);
  const locked = G.state === 'bossIntro';
  const spdM = G.up ? (1 + .08 * G.up.spd) * (G.buffs.spd > 0 ? 1.3 : 1) : 1;
  let vx = locked ? 0 : inp.mx * 235 * spdM, vy = locked ? 0 : inp.my * 235 * spdM;
  if (!locked && inp.dodgeP && P.dodgeCd <= 0 && P.dodgeT <= 0 && !(P.atkT > 0 && P.atkKind === 'h' && P.atkHit === false && P.atkT < .25)) {
    P.dodgeA = (inp.mx || inp.my) ? Math.atan2(inp.my, inp.mx) : aim; P.dodgeT = .26; P.inv = Math.max(P.inv, .32); P.dodgeCd = .5;
    P.charging = false; P.charge = 0; if (P.atkT > 0) P.atkT = 0; sfx('whoosh');
  }
  if (P.dodgeT > 0) {
    P.dodgeT -= dt; vx = Math.cos(P.dodgeA) * 590; vy = Math.sin(P.dodgeA) * 590;
    if (Math.random() < .7) part({ k: 'ghost', x: P.x, y: P.y, life: .22, s: 1, a: P.dodgeA });
    if (inp.attackP && P.weapon === 'sickle' && P.dodgeT < .18) { P.dodgeT = 0; P.atkStep = 1; P.comboWin = 1; startLight(aim); floater(P.x, P.y - 50, 'DASH SLASH', '#ffd27a', 13, .5); }
  } else if (!locked) {
    if (P.weapon === 'gun' && P.gun) { if (inp.attack && P.fireCd <= 0 && P.atkT <= 0 && !P.charging) fireGun(aim); }
    else if (inp.attackP && !P.charging) { if (P.atkT > 0) P.atkQ = true; else startLight(aim); }
    if (inp.heavyP && P.atkT <= 0 && !P.charging) { P.charging = true; P.charge = 0; }
    if (P.charging) {
      const was = P.charge; P.charge = Math.min(1, P.charge + dt / .7); if (was < 1 && P.charge >= 1) { sfx('click'); sparks(P.x, P.y - 40, 6, '#ffb347'); }
      vx *= .45; vy *= .45; P.face = aim;
      if (!inp.heavy) { P.charging = false; startHeavy(aim, P.charge); P.charge = 0; }
    }
  }
  if (P.atkT > 0) {
    P.atkT -= dt; vx *= .3; vy *= .3;
    if (P.lungeT > 0) { P.lungeT -= dt; vx += Math.cos(P.atkA) * P.lungeV; vy += Math.sin(P.atkA) * P.lungeV; }
    const pr = 1 - P.atkT / P.atkDur;
    if (!P.atkHit && pr >= P.hitAt) { P.atkHit = true; doMelee(); }
    if (P.atkT <= 0) { P.comboWin = .45; if (P.atkQ) { P.atkQ = false; startLight(aim); } }
  }
  for (const p of G.puddles) if (Math.hypot(P.x - p.x, P.y - p.y) < p.r) { vx *= .5; vy *= .5; break; }
  for (const c of G.cones) if (Math.hypot(P.x - c.x, P.y - c.y) < c.r) { vx *= .5; vy *= .5; break; }
  P.x += (vx + P.kx) * dt; P.y += (vy + P.ky) * dt;
  const kd = Math.max(0, 1 - 9 * dt); P.kx *= kd; P.ky *= kd;
  resolve(P);
  P.moving = Math.abs(vx) + Math.abs(vy) > 12; if (P.moving) P.walk += dt * 13;
  if (P.atkT <= 0 && P.dodgeT <= 0) P.face = aim;
  // pickups
  for (const p of G.pickups) if (!p.taken && p.kind !== 'lek' && Math.hypot(p.x - P.x, p.y - P.y) < 30) { p.taken = true; P.hp = Math.min(P.max, P.hp + 25); floater(P.x, P.y - 50, '+25 BUREK', '#ffd98a', 16, 1); sfx('pickup'); bark('burek'); }
  G.pickups = G.pickups.filter(p => !p.taken);
}
function updateStreakInput() {
  if (G.state === 'bossIntro') return;
  if (G.targeting) {
    if (inp.cancelP) { G.targeting = false; inp.heavyP = false; inp.heavy = false; return; }
    if (mouse.lp || inp.s3 || kp.Enter) { callStrike(inp.ax, inp.ay); G.targeting = false; }
    inp.attackP = false; inp.attack = false; return;
  }
  if (inp.s1 && G.charges.k > 0) { G.charges.k--; equipGun('ak'); }
  if (inp.s2 && G.charges.f > 0) { G.charges.f--; equipGun('fmj'); }
  if (inp.s3 && G.charges.b > 0) {
    if (isTouch) { const t = bestCluster(); callStrike(t.x, t.y); }
    else { G.targeting = true; sfx('beep'); }
  }
  if (inp.swapP && P.gun) { P.weapon = P.weapon === 'gun' ? 'sickle' : 'gun'; sfx('click'); }
}
function bestCluster() {
  let best = null, bn = -1;
  const cands = G.enemies.slice(0, 60); if (G.boss && G.state === 'boss') cands.push(G.boss);
  for (const a of cands) { let n = 0; for (const b of cands) if (Math.hypot(a.x - b.x, a.y - b.y) < 260) n++; if (a === G.boss) n += 3; if (n > bn) { bn = n; best = a; } }
  return best ? { x: best.x, y: best.y } : { x: P.x + Math.cos(P.face) * 300, y: P.y + Math.sin(P.face) * 300 };
}

// ---------- killstreak 3: carpet bomb ----------
function callStrike(tx, ty) {
  G.charges.b--; G.streak = 0; G.cyc = { k: false, f: false, d: false, b: false, a: false };
  let a = Math.atan2(ty - P.y, tx - P.x); if (Math.hypot(tx - P.x, ty - P.y) < 30) a = P.face;
  const dx = Math.cos(a), dy = Math.sin(a), L = 400;
  const A = { x: tx - dx * L, y: ty - dy * L }, Bp = { x: tx + dx * L, y: ty + dy * L };
  const start = { x: A.x - dx * 1800, y: A.y - dy * 1800 }, spd = 1250;
  const drops = []; const n = 18;
  for (let i = 0; i < n; i++) { const f = i / (n - 1), lat = rnd(-75, 75); const x = lerp(A.x, Bp.x, f) - dy * lat, y = lerp(A.y, Bp.y, f) + dx * lat; drops.push({ x, y, tt: (1800 + f * 2 * L) / spd, rel: false, done: false, jet: i % 3 }); }
  G.strikes.push({ a, dx, dy, A, B: Bp, start, spd, t: -1.6, drops, jet: false, tx, ty });
  bark('bomb', true);
  say('EAGLE-1', pick(['Israeli–Somaliland joint package, cleared hot. Keep your head down, Flamur.', 'Coordinates locked. Carpet coming in, danger close!', 'Eagle flight rolling in. Somaliland Air Wing on our left. Weapons free.']));
  sfx('radio'); banner('CARPET BOMB', 'INBOUND — 1.6 SECONDS', 1.6);
}
function updateStrikes(dt) {
  for (const s of G.strikes) {
    s.t += dt;
    if (s.t >= -.4 && !s.jet) { s.jet = true; sfx('jet'); }
    for (const d of s.drops) {
      if (!d.rel && s.t >= d.tt) { d.rel = true; }
      if (d.rel && !d.done && s.t >= d.tt + .45) { d.done = true; explode(d.x, d.y, 112, 300, { boss: 70, shake: .45 }); }
    }
    if (s.t > s.drops[s.drops.length - 1].tt + 2.8) s.dead = true;
  }
  G.strikes = G.strikes.filter(s => !s.dead);
}

// ---------- projectiles ----------
function updateBullets(dt) {
  for (const b of G.bullets) {
    b.life -= dt; b.px = b.x; b.py = b.y;
    const steps = 3;
    for (let s = 0; s < steps && !b.dead; s++) {
      b.x += b.vx * dt / steps; b.y += b.vy * dt / steps;
      if (solidAt(b.x, b.y)) { b.dead = true; sparks(b.x, b.y, 4); break; }
      for (const e of G.enemies) {
        if (e.dead || b.hit.has(e) || e.rise > 0) continue;
        const dx = e.x - b.x, dy = e.y - b.y; if (dx * dx + dy * dy < (e.r + 5) * (e.r + 5)) {
          b.hit.add(e); let dmg = b.dmg; if (e.armor > 0 && !b.ap) { dmg *= 1 - e.armor; sparks(b.x, b.y, 3, '#cfd6e0'); }
          damageEnemy(e, dmg, Math.atan2(b.vy, b.vx), b.ap ? 90 : 55, 'bullet');
          if (b.pierce-- <= 0) { b.dead = true; break; }
        }
      }
      const B = G.boss;
      if (!b.dead && B && G.state === 'boss' && !b.hitB && (B.z || 0) < 60 && Math.hypot(B.x - b.x, B.y - b.y) < B.r + 6) { b.hitB = true; hurtBoss(b.dmg * (b.ap ? 1 : .8)); bloodBurst(b.x, b.y, Math.atan2(b.vy, b.vx), 2); if (!b.ap) b.dead = true; }
    }
    if (b.life <= 0) b.dead = true;
  }
  G.bullets = G.bullets.filter(b => !b.dead);
}
function updateEproj(dt) {
  for (const p of G.eproj) {
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.spin = (p.spin || 0) + dt * 14;
    if (solidAt(p.x, p.y)) { p.dead = true; sparks(p.x, p.y, 5, p.kind === 'spit' ? '#9be04a' : '#ccc'); }
    if (!p.dead && Math.hypot(p.x - P.x, p.y - P.y) < p.r + P.r) { if (hurtPlayer(p.dmg, p.x - p.vx, p.y - p.vy, 260)) p.dead = true; }
    if (p.life <= 0) p.dead = true;
    if (p.kind === 'spit' && Math.random() < .4) part({ k: 'blood', x: p.x, y: p.y, z: 12, vx: 0, vy: 0, vz: 0, life: .3, s: 2, c: '#7fbf2a' });
  }
  G.eproj = G.eproj.filter(p => !p.dead);
}
function updateLobs(dt) {
  for (const l of G.lobs) {
    l.t += dt;
    if (l.t >= l.T) {
      l.dead = true;
      if (l.kind === 'shake') {
        G.puddles.push({ x: l.tx, y: l.ty, r: 62, life: 4.5, max: 4.5 });
        for (let i = 0; i < 14; i++) { const a = rnd(TAU); part({ k: 'blood', x: l.tx, y: l.ty, z: 6, vx: Math.cos(a) * rnd(60, 200), vy: Math.sin(a) * rnd(60, 200), vz: rnd(60, 200), life: .6, s: 3, c: '#f3e6b0' }); }
        if (Math.hypot(P.x - l.tx, P.y - l.ty) < 62) hurtPlayer(12, l.tx, l.ty, 200);
        sfx('splat');
      } else if (l.kind === 'coffee') {
        G.puddles.push({ x: l.tx, y: l.ty, r: 48, life: 4, max: 4, col: '110,70,40' });
        for (let i = 0; i < 10; i++) { const a = rnd(TAU); part({ k: 'blood', x: l.tx, y: l.ty, z: 6, vx: Math.cos(a) * rnd(60, 160), vy: Math.sin(a) * rnd(60, 160), vz: rnd(60, 160), life: .5, s: 2.5, c: '#6b3e1f' }); }
        if (Math.hypot(P.x - l.tx, P.y - l.ty) < 48) hurtPlayer(10, l.tx, l.ty, 160); sfx('splat');
      } else if (l.kind === 'coal') {
        explode(l.tx, l.ty, 62, 30, { pdmg: 14, shake: .2, silent: Math.random() < .5 });
        G.fx.push({ t: 'wreck', x: l.tx, y: l.ty, life: 2.5, max: 2.5, fireOnly: true });
      } else if (l.kind === 'lidl') {
        for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + rnd(-.2, .2); G.eproj.push({ kind: 'can', x: l.tx, y: l.ty, vx: Math.cos(a) * 300, vy: Math.sin(a) * 300, r: 7, dmg: 8, life: 1 }); }
        sfx('splat'); floater(l.tx, l.ty - 30, 'LIDL!', '#ffd400', 16, .8);
      } else if (l.kind === 'car') {
        explode(l.tx, l.ty, 135, 120, { pdmg: 34, shake: .8 });
        G.fx.push({ t: 'wreck', x: l.tx, y: l.ty, life: 9, max: 9, col: l.col });
        sfx('thud');
      }
    }
  }
  G.lobs = G.lobs.filter(l => !l.dead);
  for (const p of G.puddles) p.life -= dt; G.puddles = G.puddles.filter(p => p.life > 0);
}
function updateFx(dt) {
  for (const f of G.fx) {
    if (f.t === 'ring') {
      f.r += f.spd * dt;
      if (f.dmg && !f.hit && Math.abs(Math.hypot(P.x - f.x, P.y - f.y) - f.r) < 22) { f.hit = true; if (P.dodgeT <= 0) hurtPlayer(f.dmg, f.x, f.y, f.kb || 450); }
      if (f.push && !f.hit && Math.abs(Math.hypot(P.x - f.x, P.y - f.y) - f.r) < 30) { f.hit = true; const a = Math.atan2(P.y - f.y, P.x - f.x); P.kx += Math.cos(a) * f.push; P.ky += Math.sin(a) * f.push; }
      if (f.r >= f.R) f.dead = true;
    } else { f.life -= dt; if (f.life <= 0) f.dead = true; if (f.t === 'wreck' && Math.random() < .3) part({ k: 'fire', x: f.x + rnd(-20, 20), y: f.y + rnd(-10, 10), z: 10, vx: rnd(-10, 10), vy: rnd(-10, 10), vz: rnd(40, 90), life: rnd(.4, .8), s: rnd(6, 12) }); }
  }
  G.fx = G.fx.filter(f => !f.dead);
  for (const l of G.lights) l.life -= dt; G.lights = G.lights.filter(l => l.life > 0);
}
function updateParts(dt) {
  for (const p of G.parts) {
    p.life -= dt;
    switch (p.k) {
      case 'blood': case 'debris': case 'shell':
        p.vz -= 900 * dt; p.z += p.vz * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.z <= 0) { p.z = 0; if (p.k === 'blood') { if (Math.random() < .07) decalDot(p.x, p.y, p.s * 1.3, p.c === '#7fbf2a' ? 'rgba(90,140,30,.4)' : p.c === '#f3e6b0' ? 'rgba(240,230,190,.35)' : 'rgba(90,12,12,.45)'); p.life = 0; } else { p.vz = -p.vz * .35; p.vx *= .6; p.vy *= .6; } }
        break;
      case 'fire': p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vx *= .92; p.vy *= .92; p.vz *= .97; break;
      case 'smoke': p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .95; p.vy = p.vy * .95 - 8 * dt; p.s += dt * 14; break;
      case 'spark': p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .9; p.vy *= .9; break;
      case 'mega': p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vx *= .96; p.vy *= .96; p.vz = p.vz * .985 + 30 * dt; p.s += dt * p.grow; break;
    }
  }
  G.parts = G.parts.filter(p => p.life > 0);
  for (const f of G.floaters) { f.life -= dt; f.y += f.vy * dt; f.vy *= .95; } G.floaters = G.floaters.filter(f => f.life > 0);
}
function updatePickups(dt) { for (const p of G.pickups) p.t += dt; }

// =====================================================================
//  THE BODYBUILDER
// =====================================================================
const BOSS_HP = 3400;
function makeBoss(x, y) { return { type: 'bodybuilder', x, y, r: 30, hp: BOSS_HP, max: BOSS_HP, phase: 1, st: 'walk', t: 0, cool: 1.6, face: Math.PI, vx: 0, vy: 0, kx: 0, ky: 0, z: 0, vz: 0, walk: 0, flash: 0, charges: 0, jumps: 0, aimA: 0, tx: 0, ty: 0, sx: 0, sy: 0, punchCd: 0, did: false, last: '', bubble: null, tauntT: 7, spin: 0, spinA: 0, hitP: false, enraged: false }; }
const B_LINES = {
  taunt: ["Do you even lift, Flamur?", "These trainers cost more than your house!", "Careful! This jacket is FENDI!", "I've been bulking since 2009!", "Skinny jeans. Skinny chances.", "Feel the PUMP!", "Rest day? Never heard of her.", "One more rep. ONE MORE REP!", "My protein has protein in it.", "Who's your PT, bro? A pensioner?"],
  hit: ["Ow! My delts!", "Not the face! I have a shoot tomorrow!", "That's gonna leave a mark on my GAINS!", "Hey! Watch the leather!"],
  stun: ["OW! Who put a HOUSE there?!", "My traps... my beautiful traps...", "Okay. That one was leg day's fault.", "Why is Mitrovice so full of WALLS?!"],
  water: ["I can't swim in skinny jeans!"],
  flex: ["Look at these GAINS!", "Behold. The front double biceps.", "Gun show! Tickets are FREE!"],
  shake: ["Protein shake! Banana flavour!", "Hydrate or die-drate!"],
  car: ["I deadlift YUGOS for warm-up!", "Catch! It's a 1987 Zastava!"],
  summon: ["GYM BROS! SPOT ME!", "Members! Assemble! Your membership is DUE!"],
  charge: ["MOVE!", "Coming through!", "CARDIO TIME!"]
};
function bossSay(kind) { const B = G.boss; if (!B) return; B.bubble = { text: pick(B_LINES[kind]), t: 2.2 }; }
function startBossIntro() {
  G.state = 'bossIntro'; G.stateT = 0; G.checkpoint = 'boss';
  const type = G.mode === 'endless' ? ENDLESS_BOSSES[((G.wave + 1) / 5 - 1) % 4] : G.mode === 'story' ? CHAPTERS[G.chapter].boss : 'bodybuilder';
  const anchorKey = G.mode === 'story' && CHAPTERS[G.chapter].bossAt || 'boss';
  const ba = MAP.anchors[anchorKey] || MAP.anchors.boss || [P.x + 500, P.y]; let sp = freeNear(ba[0], ba[1], 34);
  if (G.mode === 'endless' || Math.hypot(P.x - sp.x, P.y - sp.y) < 380 || (anchorKey !== 'statue' && Math.hypot(P.x - sp.x, P.y - sp.y) > 1400)) sp = freeNear(P.x + 480, P.y, 34);
  let bx = sp.x, by = sp.y;
  G.boss = makeBossX(bx, by, type); G.boss.face = Math.atan2(P.y - by, P.x - bx); if (type === 'skanderbeg' && anchorKey === 'statue') G.boss.fromStatue = true;
  G.bi = { line: 0, t: 0, lines: BOSS_DEFS[type].intro };
  G.subs = []; G.sub = null;
  music(BOSS_DEFS[G.boss.type].music === 'finalboss' ? 'story' : 'story'); sfx('roar'); addShake(.6);
  for (let i = 0; i < 10; i++) dustRing(bx, by, 12, 40);
}
function updateBossIntro(dt) {
  const bi = G.bi, B = G.boss;
  G.letter = Math.min(1, G.letter + dt * 2);
  G.camT = { x: lerp(P.x, B.x, .75), y: lerp(P.y, B.y, .75) - 20, z: baseZoom() * 1.25 };
  bi.t += dt;
  if (bi.line < bi.lines.length) {
    if (bi.t === dt || !bi.shown) { const [w, l, tr] = bi.lines[bi.line]; G.sub = { who: w, text: l, tr, t: 0, dur: 99 }; speak(l, w); bi.shown = true; if (w === 'BOSS' && B.type === 'bodybuilder') { B.st = bi.line === 3 ? 'flex' : 'walk'; B.t = 0; } }
    if (bi.t > 3.2 || (inp.skipP && bi.t > .25)) { bi.line++; bi.t = 0; bi.shown = false; G.sub = null; }
    B.vx = B.vy = 0; B.t += dt; B.face = Math.atan2(P.y - B.y, P.x - B.x);
  } else {
    G.state = 'boss'; G.stateT = 0; G.camT = null; B.st = 'roar'; B.t = 0; B.introRoar = true;
    banner(BOSS_DEFS[B.type].name, BOSS_DEFS[B.type].phases[0], 3); music(BOSS_DEFS[B.type].music);
  }
}
function hurtBoss(dmg) {
  const B = G.boss; if (!B || G.state !== 'boss' || B.st === 'roar' || B.st === 'down' || B.dead || B.inv || B.hidden) return;
  if (B.st === 'flex' && B.type === 'bodybuilder') { dmg *= .15; if (Math.random() < .3) floater(B.x, B.y - 120, 'TOO SWOLE', '#ffd700', 14, .6); }
  B.hp -= dmg; B.flash = .1; G.combo++; G.comboT = 2.2; G.maxCombo = Math.max(G.maxCombo, G.combo); G.score += Math.round(dmg);
  if (dmg >= 60) floater(B.x + rnd(-20, 20), B.y - 110, Math.round(dmg), '#ffe08a', 15, .6);
  if (Math.random() < .04 && !B.bubble) { if (B.type === 'bodybuilder') bossSay('hit'); else bossLine(B, 'hit'); }
  if (B.hp <= 0) { B.hp = 0; bossDown(); return; }
  const ph = B.hp > B.max * .66 ? 1 : B.hp > B.max * .33 ? 2 : 3;
  if (ph > B.phase) { B.phase = ph; B.st = 'roar'; B.t = 0; B.did = false; }
}
function bossDown() {
  const B = G.boss; B.st = 'down'; B.t = 0; B.vx = B.vy = 0; B.z = 0; B.flash = 0;
  for (const e of G.enemies) { e.dead = true; part({ k: 'corpse', x: e.x, y: e.y, life: 2, s: e.r, c: e.suit[0], skin: e.skin, face: e.face, type: e.type }); }
  G.enemies = []; G.eproj = []; G.lobs = []; G.fx = G.fx.filter(f => f.t === 'wreck'); G.targeting = false; G.strikes = [];
  if (B.type === 'bodybuilder' && G.mode === 'story') startQTE(); else { B.st = 'walk'; bossDefeat(B); }
}
function setSt(B, st) { B.st = st; B.t = 0; B.did = false; }
function chooseAttack(B, d) {
  const o = [];
  if (d > 170) o.push(['charge', 3]);
  o.push(['jump', d < 420 ? 3 : 1.5]);
  if (d > 160) o.push(['throw', 2]);
  if (B.phase >= 2) { o.push(['shakes', 2]); o.push(['flex', 1.2]); if (G.enemies.length < 5) o.push(['summon', 1]); }
  if (B.phase >= 3) { o.push(['car', d > 180 ? 3 : 1.2]); o.push(['charge', 2]); }
  let f = o.filter(x => x[0] !== B.last); if (!f.length) f = o; let tot = 0; for (const x of f) tot += x[1]; let r = Math.random() * tot, ch = f[0][0];
  for (const x of f) { r -= x[1]; if (r <= 0) { ch = x[0]; break; } }
  B.last = ch; B.cool = (B.phase === 1 ? 1.9 : B.phase === 2 ? 1.45 : 1.05) * rnd(.8, 1.2);
  if (ch === 'charge') { B.charges = B.phase; setSt(B, 'chargeWind'); if (Math.random() < .5) bossSay('charge'); }
  else if (ch === 'jump') { B.jumps = B.phase === 3 ? 2 : 1; setSt(B, 'jump'); B.sx = B.x; B.sy = B.y; B.tx = P.x; B.ty = P.y; }
  else if (ch === 'throw') setSt(B, 'throw');
  else if (ch === 'shakes') { setSt(B, 'shakes'); bossSay('shake'); }
  else if (ch === 'flex') { setSt(B, 'flex'); bossSay('flex'); }
  else if (ch === 'summon') { setSt(B, 'summon'); bossSay('summon'); }
  else if (ch === 'car') { setSt(B, 'car'); bossSay('car'); B.carCol = pick(['#b3261e', '#e9e4d8', '#3a5f8a', '#c9a227']); }
}
function bossRing(B, R, dmg, spd = 620) { G.fx.push({ t: 'ring', x: B.x, y: B.y, r: 10, R, spd, dmg, col: '255,170,90', w: 10, boss: true }); }
function updateBoss(dt) {
  const B = G.boss; if (!B) return;
  if (B.type !== 'bodybuilder') return updateBossX(B, dt);
  B.flash -= dt; B.t += dt; B.punchCd -= dt;
  if (B.bubble) { B.bubble.t -= dt; if (B.bubble.t <= 0) B.bubble = null; }
  const dx = P.x - B.x, dy = P.y - B.y, d = Math.hypot(dx, dy) || 1;
  const fast = B.phase === 3 ? 1.35 : B.phase === 2 ? 1.15 : 1;
  let move = true;
  if (B.phase === 3 && Math.random() < .3) part({ k: 'smoke', x: B.x + rnd(-14, 14), y: B.y - 70 - rnd(20), vx: rnd(-10, 10), vy: -30, life: .7, s: 5, c: '255,120,90' });
  switch (B.st) {
    case 'walk': {
      B.face = Math.atan2(dy, dx); B.cool -= dt * fast;
      let dir = d < 220 ? { x: dx / d, y: dy / d } : (flowDir(B.x, B.y) || { x: dx / d, y: dy / d });
      const sp = (d > 92 ? 112 : 0) * fast; B.vx = dir.x * sp; B.vy = dir.y * sp; if (sp) B.walk += dt * 7 * fast;
      B.tauntT -= dt; if (B.tauntT <= 0) { B.tauntT = rnd(7, 12); if (!B.bubble) bossSay('taunt'); }
      if (d < 100 && B.punchCd <= 0) setSt(B, 'punch');
      else if (B.cool <= 0 && P.alive) chooseAttack(B, d);
      break;
    }
    case 'punch':
      B.vx = B.vy = 0;
      if (B.t < .3) B.face = Math.atan2(dy, dx);
      if (B.t >= .42 && !B.did) {
        B.did = true; G.fx.push({ t: 'slash', x: B.x, y: B.y - 40, a: B.face, arc: 2.2, range: 120, life: .2, max: .2, heavy: true, dir: 1, boss: true });
        if (d < 128 && Math.abs(angDiff(B.face, Math.atan2(dy, dx))) < 1.2) hurtPlayer(18 * (B.phase === 3 ? 1.3 : 1), B.x, B.y, 420); sfx('whoosh');
      }
      if (B.t >= .8) { B.punchCd = 1.1 / fast; setSt(B, 'walk'); }
      break;
    case 'chargeWind': {
      B.vx = B.vy = 0; const wt = B.phase === 3 ? .5 : .75;
      if (B.t < wt - .18) { B.aimA = Math.atan2(dy, dx); B.face = B.aimA; }
      if (Math.random() < .5) part({ k: 'smoke', x: B.x - Math.cos(B.aimA) * 20 + rnd(-10, 10), y: B.y + rnd(-6, 6), vx: -Math.cos(B.aimA) * 60, vy: -Math.sin(B.aimA) * 60, life: .5, s: 7, c: '150,140,120' });
      if (B.t >= wt) { setSt(B, 'charge'); B.hitP = false; sfx('whoosh'); }
      break;
    }
    case 'charge': {
      const sp = 720 * (B.phase === 3 ? 1.12 : 1); B.vx = Math.cos(B.aimA) * sp; B.vy = Math.sin(B.aimA) * sp; B.walk += dt * 20;
      if (Math.random() < .8) part({ k: 'smoke', x: B.x + rnd(-12, 12), y: B.y + rnd(-4, 4), vx: rnd(-20, 20), vy: rnd(-20, 20), life: .5, s: 8, c: '150,140,120' });
      if (!B.hitP && d < B.r + P.r + 12) { B.hitP = true; hurtPlayer(28, B.x, B.y, 650); }
      for (const e of G.enemies) if (Math.hypot(e.x - B.x, e.y - B.y) < B.r + e.r + 6) damageEnemy(e, 60, B.aimA, 500, 'heavy');
      if (B.t >= .85) { if (--B.charges > 0) { setSt(B, 'chargeWind'); B.t = .25; } else setSt(B, 'recover'); }
      break;
    }
    case 'stunned': B.vx = B.vy = 0; if (B.t >= 1.8) { setSt(B, 'walk'); B.cool = .6; } break;
    case 'recover': B.vx = B.vy = 0; if (B.t >= .55) setSt(B, 'walk'); break;
    case 'jump': {
      move = false; const up = .18, air = B.phase === 3 ? .62 : .75;
      if (B.t < up) { B.face = Math.atan2(B.ty - B.y, B.tx - B.x); break; }
      const p = Math.min(1, (B.t - up) / air);
      if (B.phase >= 2 && p < .6) { B.tx = lerp(B.tx, P.x, dt * 2); B.ty = lerp(B.ty, P.y, dt * 2); }
      B.x = lerp(B.sx, B.tx, easeInOut(p)); B.y = lerp(B.sy, B.ty, easeInOut(p)); B.z = Math.sin(Math.PI * p) * 190;
      if (p >= 1) {
        B.z = 0; resolve(B); bossRing(B, B.phase === 3 ? 340 : 290, 22); addShake(.75); sfx('thud'); sfx('boom', .6);
        decalCrack(B.x, B.y, 70); decalScorch(B.x, B.y, 40); dustRing(B.x, B.y, 22, 60);
        if (d < B.r + P.r + 20) hurtPlayer(30, B.x, B.y, 600);
        if (--B.jumps > 0) { B.t = 0; B.sx = B.x; B.sy = B.y; B.tx = P.x; B.ty = P.y; } else setSt(B, 'recover');
      }
      break;
    }
    case 'throw':
      B.vx = B.vy = 0; B.face = Math.atan2(dy, dx);
      if (B.t >= .5 && !B.did) {
        B.did = true; const n = B.phase === 1 ? 3 : 5, sp = B.phase === 1 ? .35 : .28;
        for (let i = 0; i < n; i++) { const a = B.face + (i - (n - 1) / 2) * sp; G.eproj.push({ kind: 'db', x: B.x + Math.cos(a) * 40, y: B.y + Math.sin(a) * 40, vx: Math.cos(a) * 430, vy: Math.sin(a) * 430, r: 11, dmg: 15, life: 2.4 }); }
        sfx('whoosh');
      }
      if (B.t >= .95) setSt(B, 'walk');
      break;
    case 'shakes':
      B.vx = B.vy = 0;
      if (B.t >= .45 && !B.did) {
        B.did = true;
        const pts = [{ x: P.x + P.kx * .2, y: P.y }]; for (let i = 0; i < (B.phase === 3 ? 7 : 5); i++) { const a = rnd(TAU), r = rnd(60, 190); pts.push({ x: P.x + Math.cos(a) * r, y: P.y + Math.sin(a) * r }); }
        pts.forEach((p, i) => G.lobs.push({ kind: 'shake', sx: B.x, sy: B.y, tx: p.x, ty: p.y, t: -i * .08, T: 1.05, h: 220 }));
        sfx('whoosh');
      }
      if (B.t >= 1.0) setSt(B, 'walk');
      break;
    case 'flex':
      B.vx = B.vy = 0;
      if (Math.random() < .4) sparks(B.x + rnd(-30, 30), B.y - rnd(40, 100), 1, '#ffd700');
      if (B.t >= 1.7 && !B.did) { B.did = true; bossRing(B, 260, 18, 560); addShake(.4); sfx('roar'); }
      if (B.t >= 2.0) setSt(B, 'walk');
      break;
    case 'summon':
      B.vx = B.vy = 0;
      if (B.t >= .55 && !B.did) {
        B.did = true; const n = B.phase === 3 ? 5 : 4;
        for (let i = 0; i < n; i++) { const a = rnd(TAU), r = rnd(160, 260); const e = spawnEnemy(i === 0 && B.phase === 3 ? 'brute' : 'runner', B.x + Math.cos(a) * r, B.y + Math.sin(a) * r, true); resolve(e); }
        sfx('roar');
      }
      if (B.t >= 1.1) setSt(B, 'walk');
      break;
    case 'car':
      B.vx = B.vy = 0; B.face = Math.atan2(dy, dx);
      if (B.t >= 1.05 && !B.did) {
        B.did = true; const tx = P.x + (inp.mx || 0) * 90, ty = P.y + (inp.my || 0) * 90;
        G.lobs.push({ kind: 'car', sx: B.x, sy: B.y - 1, tx, ty, t: 0, T: 1.15, h: 320, col: B.carCol }); sfx('whoosh');
      }
      if (B.t >= 1.5) setSt(B, 'walk');
      break;
    case 'roar': {
      B.vx = B.vy = 0;
      if (B.t >= .5 && !B.did) {
        B.did = true; sfx('roar'); addShake(.7); G.fx.push({ t: 'ring', x: B.x, y: B.y, r: 10, R: 420, spd: 700, push: 650, col: '255,120,80', w: 14 });
        if (B.introRoar) { B.introRoar = false; }
        else if (B.reborn) { B.reborn = false; B.bubble = { text: "HAH! You can't bomb THESE gains!", t: 2.5 }; }
        else if (B.phase === 2) { banner('PHASE II', 'CUTTING', 2.6); B.bubble = { text: "Okay. Cutting season starts NOW.", t: 2.6 }; for (let i = 0; i < 6; i++) { const a = rnd(TAU); resolve(spawnEnemy('runner', B.x + Math.cos(a) * 260, B.y + Math.sin(a) * 260, true)); } G.pickups.push({ x: P.x + 60, y: P.y + 40, t: 0, kind: 'burek' }); }
        else if (B.phase === 3) { banner('PHASE III', 'ROID RAGE', 2.6); B.bubble = { text: "THAT'S IT. NO MORE CARDIO.", t: 2.6 }; for (let i = 0; i < 4; i++) { const a = rnd(TAU); resolve(spawnEnemy(i < 2 ? 'brute' : 'bloater', B.x + Math.cos(a) * 280, B.y + Math.sin(a) * 280, true)); } G.pickups.push({ x: P.x - 60, y: P.y + 40, t: 0, kind: 'burek' }); }
      }
      if (B.t >= 1.9) { setSt(B, 'walk'); B.cool = .8; }
      break;
    }
    case 'down': B.vx = B.vy = 0; move = false; break;
  }
  if (move) {
    B.x += (B.vx + B.kx) * dt; B.y += (B.vy + B.ky) * dt; B.kx *= .9; B.ky *= .9;
    const hit = resolve(B);
    if (B.st === 'charge' && hit && hit !== 'table') {
      setSt(B, 'stunned'); addShake(.7); sfx('thud'); sparks(B.x + Math.cos(B.aimA) * 30, B.y + Math.sin(B.aimA) * 30, 18, '#ddd');
      for (let i = 0; i < 10; i++) part({ k: 'debris', x: B.x + Math.cos(B.aimA) * 30, y: B.y + Math.sin(B.aimA) * 30, z: 30, vx: rnd(-200, 200), vy: rnd(-200, 200), vz: rnd(100, 300), life: 1, s: rnd(3, 6), c: pick(['#a5533a', '#ccc', '#777']) });
      B.bubble = { text: pick(hit === 'water' ? B_LINES.water : B_LINES.stun), t: 2 };
    }
  }
}

// =====================================================================
//  FINAL QTE — IDF jets, the finishing run
// =====================================================================
function startQTE() {
  G.state = 'qte'; G.stateT = 0; music(null);
  const B = G.boss, again = G.qteAttempts > 0;
  // approach from the south-west, high and fast
  const ang = rnd(-.9, -.5), dx = Math.cos(ang), dy = Math.sin(ang);
  const jets = [0, 1, 2].map(i => ({ x: B.x - dx * 2600 + (i - 1) * -dy * 160 - (i === 1 ? 0 : 140) * dx, y: B.y - dy * 2600 + (i - 1) * dx * 160 - (i === 1 ? 0 : 140) * dy, a: ang, orbit: false, th: 0, R: 0, off: (i - 1) * .35, liv: i === 1 ? 'idf' : i === 0 ? 'idf' : 'idf' }));
  G.qte = { step: 'arrive', t: 0, score: 0, jets, ang, dx, dy, arriveT: again ? 2.2 : 3.6,
    paint: { x: B.x + 140, y: B.y - 90, vx: 0, vy: 0, m: 0, on: false, lastMx: mouse.x, lastMy: mouse.y },
    seq: { keys: [], i: 0, t: 0, res: [] }, time: { n: 0, t: 0, res: [], gap: 0 }, mash: { m: 0, t: 0 }, res: '', resT: 0, bombs: [], ok: true };
  for (let i = 0; i < 5; i++) G.qte.seq.keys.push(pick(['U', 'D', 'L', 'R']));
  G.subs = []; G.sub = null;
  say('BOSS', again ? "Not... AGAIN..." : "Wait... what's that noise?", 2);
  say('EAGLE-1', again ? "Eagle flight, coming back around. Last chance, Flamur!" : "Eagle flight, inbound on Mitrovice. Flamur, we have eyes on the big guy. Paint the target!", 3.6);
  sfx('jet'); sfx('radio');
  B.bubble = null;
}
function qteFail(reason) {
  const q = G.qte; q.step = 'fail'; q.t = 0; q.res = reason; q.resT = 2.4; sfx('qbad'); addShake(.4);
  G.subs = []; G.sub = null;
  say('EAGLE-1', "Target lost! Breaking off — we'll circle back!", 2.4);
  // jets peel off
  for (const j of q.jets) { j.orbit = false; j.a = j.a + rnd(-.6, .6); }
}
function qteDirName(k) { return isTouch ? { U: '▲', D: '▼', L: '◀', R: '▶' }[k] : { U: 'W', D: 'S', L: 'A', R: 'D' }[k]; }
function updateQTE(rdt) {
  const q = G.qte, B = G.boss; q.t += rdt;
  let wdt = rdt * .35; // world runs slow during the sequence
  G.letter = Math.min(1, G.letter + rdt * 2.5);
  const bz = baseZoom();
  // jets
  for (const j of q.jets) {
    if (q.step === 'run' || q.step === 'mash' || q.step === 'boom') continue;
    if (j.orbit) { j.th += rdt * .9; j.R = lerp(j.R, 720, rdt); j.x = B.x + Math.cos(j.th + j.off) * j.R; j.y = B.y + Math.sin(j.th + j.off) * j.R * .8; j.a = j.th + j.off + Math.PI / 2; }
    else {
      j.x += Math.cos(j.a) * 1500 * rdt; j.y += Math.sin(j.a) * 1500 * rdt;
      if (q.step !== 'fail' && Math.hypot(j.x - B.x, j.y - B.y) > 900 && ((j.x - B.x) * Math.cos(q.ang) + (j.y - B.y) * Math.sin(q.ang)) > 0) { j.orbit = true; j.th = Math.atan2((j.y - B.y) / .8, j.x - B.x) - j.off; j.R = Math.hypot(j.x - B.x, j.y - B.y); }
    }
  }
  // boss struggles on the ground
  B.t += rdt;
  switch (q.step) {
    case 'arrive': {
      const lead = q.jets[1], p = q.t / q.arriveT;
      if (p < .55) G.camT = { x: lerp(B.x, lead.x, .55), y: lerp(B.y, lead.y, .55), z: bz * .55 };
      else G.camT = { x: B.x, y: B.y - 40, z: bz * 1.45 };
      if (q.t >= q.arriveT) { q.step = 'paint'; q.t = 0; say('EAGLE-1', 'Hold the laser on him. Steady... steady...', 3); }
      break;
    }
    case 'paint': {
      G.camT = { x: B.x, y: B.y - 40, z: bz * 1.45 };
      const pt = q.paint;
      // the target struggles; the reticle drifts off him
      pt.vx += (rnd(-1, 1) * 500 + Math.sin(q.t * 2.7) * 180) * rdt; pt.vy += (rnd(-1, 1) * 500 + Math.cos(q.t * 2.1) * 180) * rdt;
      pt.vx += inp.mx * 2600 * rdt; pt.vy += inp.my * 2600 * rdt;
      pt.vx *= Math.pow(.04, rdt); pt.vy *= Math.pow(.04, rdt);
      pt.x += pt.vx * rdt; pt.y += pt.vy * rdt;
      if (!isTouch && mouse.moved) { const w = screenToWorld(mouse.x, mouse.y); pt.x = lerp(pt.x, w.x, .5); pt.y = lerp(pt.y, w.y, .5); }
      const bx = B.x + Math.sin(q.t * 3) * 10, by = B.y - 40;
      { const ax = bx - pt.x, ay = by - pt.y, as = isTouch ? 4 : 1.6; pt.x += ax * Math.min(1, as * rdt); pt.y += ay * Math.min(1, as * rdt); } // aim assist pulls the laser onto him
      const dd = Math.hypot(pt.x - bx, pt.y - by); if (dd > 260) { pt.x = bx + (pt.x - bx) / dd * 260; pt.y = by + (pt.y - by) / dd * 260; }
      pt.on = dd < 90;
      if (q.t > .5 && inp.action && pt.on) { pt.m += rdt / 1.1; if (Math.random() < .3) sfx('laser'); }
      else pt.m = Math.max(0, pt.m - rdt * .1);
      if (pt.m >= 1) { q.score += Math.max(8, 32 - Math.max(0, q.t - 2) * 6); q.step = 'seq'; q.t = 0; sfx('qperfect'); q.res = 'TARGET PAINTED'; q.resT = 1; say('EAGLE-1', 'Good lock! Arm the package — input the release codes!', 2.8); }
      else if (q.t > 14) qteFail('LOCK LOST');
      break;
    }
    case 'seq': {
      G.camT = { x: B.x, y: B.y - 30, z: bz * 1.3 };
      const s = q.seq; if (q.t < .6) break;
      s.t += rdt; const lim = 3.5;
      const dirIn = inp.dirP || (isTouch && inp.actionP ? s.keys[s.i] : null);
      if (dirIn) {
        if (dirIn === s.keys[s.i]) { s.res.push(s.t); q.score += 5 + Math.max(0, 3 - s.t * 3); s.i++; s.t = 0; sfx('qok'); }
        else { q.score = Math.max(0, q.score - 3); s.t = 0; sfx('qbad'); addShake(.15); q.res = 'WRONG — TRY AGAIN'; q.resT = .7; }
      }
      if (s.t > lim) { s.res.push(lim); s.i++; s.t = 0; sfx('qok'); q.res = 'AUTO-ENTERED'; q.resT = .6; }
      if (s.i >= s.keys.length) { q.step = 'time'; q.t = 0; q.res = 'CODES ACCEPTED'; q.resT = 1; say('EAGLE-1', 'Package armed. Call the release — three bays, on your mark!', 2.6); }
      break;
    }
    case 'time': {
      G.camT = { x: B.x, y: B.y - 30, z: bz * 1.5 };
      const tm = q.time; if (q.t < .6) break;
      if (tm.gap > 0) { tm.gap -= rdt; break; }
      const D = [1.8, 1.6, 1.5][tm.n]; tm.t += rdt;
      const r = 180 * (1 - tm.t / D) + 20;
      if (inp.actionP) {
        const err = Math.abs(r - 52);
        if (err < 16) { tm.res.push('PERFECT'); q.score += 12; sfx('qperfect'); q.res = 'PERFECT!'; q.resT = .7; }
        else if (err < 45) { tm.res.push('GOOD'); q.score += 7; sfx('qok'); q.res = 'GOOD'; q.resT = .7; }
        else { tm.res.push('OK'); q.score += 3; sfx('qok'); q.res = r > 52 ? 'BIT EARLY — RELEASED' : 'BIT LATE — RELEASED'; q.resT = .7; }
        tm.n++; tm.t = 0; tm.gap = .35;
        if (tm.n >= 3) { startBombRun(); }
      } else if (r < 6) { tm.res.push('OK'); q.score += 2; q.res = 'AUTO-RELEASED'; q.resT = .7; tm.n++; tm.t = 0; tm.gap = .35; if (tm.n >= 3) startBombRun(); }
      break;
    }
    case 'run': // jets on final approach — mash to get clear
    case 'mash': {
      const m = q.mash; m.t += rdt;
      const runT = 3.2, p = m.t / runT;
      for (const j of q.jets) { j.x = lerp(j.sx, j.ex, p); j.y = lerp(j.sy, j.ey, p); j.a = q.runA; }
      G.camT = { x: lerp(B.x, P.x, .35), y: lerp(B.y, P.y, .35) - 30, z: bz * 1.15 };
      if (inp.actionP || (isTouch && tp.any)) { m.m += .16; sfx('click'); addShake(.03); }
      m.m = Math.max(0, m.m - rdt * .08);
      // Flamur sprints away from the target
      const a = Math.atan2(P.y - B.y, P.x - B.x), sp = 60 + m.m * 320;
      P.x += Math.cos(a) * sp * rdt; P.y += Math.sin(a) * sp * rdt; resolve(P); P.face = a; P.moving = true; P.walk += rdt * 16;
      if (m.m >= 1 && !m.clear) { m.clear = true; q.score += Math.max(4, 14 - m.t * 3); q.res = 'CLEAR!'; q.resT = 1; sfx('qperfect'); say('FLAMUR', 'Jam larg! Lshojeni!', 1.8, "I'm clear! Drop it!"); }
      if (p >= .78 && !q.released) {
        if (!m.clear) { m.clear = true; q.res = 'DIVE!'; q.resT = 1; P.x += Math.cos(Math.atan2(P.y - B.y, P.x - B.x)) * 140; P.y += Math.sin(Math.atan2(P.y - B.y, P.x - B.x)) * 140; resolve(P); say('FLAMUR', 'Ufff! Për pak!', 1.6, 'Phew! That was close!'); }
        q.released = true; releaseBombs();
      }
      if (q.released && m.t >= runT * .78 + .75) { q.step = 'boom'; q.t = 0; megaBlast(); }
      break;
    }
    case 'boom': {
      wdt = rdt * (q.t < 1.4 ? .3 : q.t < 2.6 ? lerp(.3, 1, (q.t - 1.4) / 1.2) : 1);
      for (const j of q.jets) { j.x += Math.cos(j.a) * 1700 * rdt; j.y += Math.sin(j.a) * 1700 * rdt; }
      // the bodybuilder takes flight
      if (B.st === 'flung') {
        B.vz -= 1500 * wdt; B.z += B.vz * wdt; B.x += B.vx * wdt; B.y += B.vy * wdt; B.spinA += 11 * wdt * (B.vx >= 0 ? 1 : -1);
        if (Math.random() < .6) part({ k: 'smoke', x: B.x, y: B.y - B.z, vx: 0, vy: 0, life: 1, s: 10, c: '30,28,26' });
        if (B.z <= 0 && B.vz < 0) { B.z = 0; B.st = 'dead'; B.t = 0; resolve(B); addShake(.8); sfx('thud'); dustRing(B.x, B.y, 24, 70); decalCrack(B.x, B.y, 90); q.jacket = { x: B.x + 50, y: B.y + 10, z: 700, t: 0 }; }
      }
      G.camT = { x: B.x, y: B.y - Math.min(300, B.z) * .7 - 30, z: bz * (B.st === 'dead' ? 1.35 : q.t < 1.2 ? 1.5 : lerp(1.5, 1.05, Math.min(1, (q.t - 1.2) / 1.5))) };
      if (q.jacket) { const jk = q.jacket; jk.t += rdt; jk.z = Math.max(0, jk.z - 110 * rdt); jk.x += Math.sin(jk.t * 2.2) * 50 * rdt; }
      if (B.st === 'dead' && !q.defeat) {
        q.defeat = true; q.dT = 0;
        say('BOSS', 'My... jacket... it was... vintage... Fendi...', 3);
        say('BOSS', 'Tell my protein... I loved her...', 2.8);
        say('FLAMUR', "Mitrovica s'asht palestër e jotja, bre.", 3, "Mitrovica isn't your gym, bro.");
        say('EAGLE-1', 'Good hits, good hits! Target destroyed. Eagle flight RTB — Mirupafshim, Flamur!', 3.4);
      }
      if (q.defeat) {
        q.dT += rdt;
        if (q.dT > 4.5 && !q.safe) { q.safe = true; banner('MITROVICE IS SAFE', 'THE BODYBUILDER HAS BEEN SPOTTED. PERMANENTLY.', 5); music('fest'); }
        if (q.dT > 12.5 || (q.dT > 5 && inp.skipP && !G.subs.length && !G.sub)) finishGame();
      }
      break;
    }
    case 'fail': {
      wdt = rdt * .6;
      G.camT = { x: B.x, y: B.y - 30, z: bz * 1.2 };
      for (const j of q.jets) { j.x += Math.cos(j.a) * 1700 * rdt; j.y += Math.sin(j.a) * 1700 * rdt; }
      if (q.t > .6 && !q.getup) { q.getup = true; B.bubble = { text: "HAH! Missed me! Back to the BENCH PRESS!", t: 2.4 }; sfx('roar'); }
      if (q.t >= 2.8) {
        G.qteAttempts++; G.qte = null; G.camT = null; G.state = 'boss'; G.stateT = 0;
        B.hp = B.max * .22; B.phase = 3; B.reborn = true; setSt(B, 'roar'); B.cool = 1.5; B.z = 0; P.inv = 1.5;
        music('boss'); banner('HE GOT BACK UP', 'KNOCK HIM DOWN AGAIN — THE JETS ARE CIRCLING', 2.8);
        return rdt;
      }
      break;
    }
  }
  if (q.resT > 0) q.resT -= rdt;
  return wdt;
}
function startBombRun() {
  const q = G.qte, B = G.boss; q.step = 'mash'; q.t = 0; q.mash = { m: 0, t: 0 };
  const a = Math.atan2(B.y - P.y, B.x - P.x) + Math.PI / 2 + rnd(-.3, .3); q.runA = a;
  const dx = Math.cos(a), dy = Math.sin(a);
  q.jets.forEach((j, i) => { const lat = (i - 1) * 120, back = i === 1 ? 0 : 160; j.sx = B.x - dx * (2300 + back) - dy * lat; j.sy = B.y - dy * (2300 + back) + dx * lat; j.ex = B.x + dx * (650 - back) - dy * lat; j.ey = B.y + dy * (650 - back) + dx * lat; j.x = j.sx; j.y = j.sy; j.a = a; });
  q.res = 'PAYLOAD RELEASED'; q.resT = 1; sfx('jet');
  say('EAGLE-1', 'Weapons release in three... Flamur, GET CLEAR!', 2.6);
}
function releaseBombs() {
  const q = G.qte, B = G.boss;
  for (let i = 0; i < 9; i++) { const a = rnd(TAU), r = i === 0 ? 0 : rnd(40, 150); q.bombs.push({ x: B.x + Math.cos(a) * r, y: B.y + Math.sin(a) * r, t: -i * .06, T: .7, done: false }); }
}
function updateQTEBombs(dt) {
  const q = G.qte; if (!q) return;
  for (const b of q.bombs) { b.t += dt; if (!b.done && b.t >= b.T) { b.done = true; explode(b.x, b.y, 90, 0, { shake: .5 }); } }
}
function megaBlast() {
  const q = G.qte, B = G.boss;
  G.flash = 1; G.flashCol = '255,250,235'; addShake(1.6); sfx('mega');
  const x = B.x, y = B.y;
  for (let i = 0; i < 180; i++) { const a = rnd(TAU), s = rnd(60, 820); part({ k: 'mega', x, y, z: rnd(0, 40), vx: Math.cos(a) * s, vy: Math.sin(a) * s * .7, vz: rnd(30, 260), life: rnd(1, 2.4), s: rnd(14, 38), grow: rnd(6, 26), fire: true }); }
  for (let i = 0; i < 60; i++) part({ k: 'mega', x: x + rnd(-40, 40), y: y + rnd(-20, 20), z: rnd(0, 80), vx: rnd(-50, 50), vy: rnd(-30, 30), vz: rnd(220, 520), life: rnd(2.5, 4), s: rnd(20, 40), grow: rnd(20, 40), fire: false });
  for (let i = 0; i < 70; i++) { const a = rnd(TAU), s = rnd(200, 900); part({ k: 'debris', x, y, z: 10, vx: Math.cos(a) * s, vy: Math.sin(a) * s, vz: rnd(250, 700), life: rnd(1, 2), s: rnd(2, 6), c: pick(['#3a3530', '#5a4a3a', '#222', '#a5533a']) }); }
  sparks(x, y, 50, '#ffe2a0');
  for (let k = 0; k < 4; k++) G.fx.push({ t: 'ring', x, y, r: 10 + k * 30, R: 900 + k * 200, spd: 900 - k * 140, col: k % 2 ? '255,255,255' : '255,190,110', w: 22 - k * 4 });
  light(x, y, 1800, 1, 2.5); decalScorch(x, y, 260); decalCrack(x, y, 220);
  B.st = 'flung'; B.z = 1; B.vz = 980; B.vx = Math.cos(Math.atan2(B.y - P.y, B.x - P.x)) * 120; B.vy = Math.sin(Math.atan2(B.y - P.y, B.x - P.x)) * 120; B.spinA = 0;
  const rank = q.score >= 95 ? 'S' : q.score >= 78 ? 'A' : q.score >= 58 ? 'B' : 'C';
  G.qteRank = rank; G.qteScore = Math.round(q.score);
  q.res = 'RANK ' + rank; q.resT = 2.5;
}
function finishGame() {
  G.score += { S: 5000, A: 3000, B: 1500, C: 500 }[G.qteRank] || 0;
  chapterComplete();
}

// =====================================================================
//  CAMERA
// =====================================================================
function baseZoom() { return clamp(Math.sqrt(W * H) / 860, .58, 1.3); }
function updateCamera(dt) {
  let tx, ty, tz;
  if (G.camT) { tx = G.camT.x; ty = G.camT.y; tz = G.camT.z; }
  else if (G.state === 'title') { tx = WW / 2 + Math.sin(G.time * .07) * WW * .3; ty = WH / 2 + Math.cos(G.time * .045) * WH * .3; tz = baseZoom() * .8; }
  else {
    tz = baseZoom();
    let lx = 0, ly = 0; if (!isTouch) { lx = (mouse.x - W / 2) / tz * .18; ly = (mouse.y - H / 2) / tz * .18; }
    tx = P.x + lx; ty = P.y + ly;
    if (G.state === 'boss' && G.boss) { const d = dist(P, G.boss); if (d < 700) { tx = lerp(tx, (P.x + G.boss.x) / 2, .3); ty = lerp(ty, (P.y + G.boss.y) / 2, .3); tz *= lerp(1, .85, clamp(d / 700, 0, 1)); } }
    if (G.targeting) tz *= .78;
  }
  const k = Math.min(1, dt * (G.camT ? 2.6 : 7));
  cam.x = lerp(cam.x, tx, k); cam.y = lerp(cam.y, ty, k); cam.z = lerp(cam.z, tz, Math.min(1, dt * 2.5));
  const hw = W / 2 / cam.z, hh = H / 2 / cam.z;
  if (hw * 2 < WW) cam.x = clamp(cam.x, hw, WW - hw); else cam.x = WW / 2;
  if (hh * 2 < WH) cam.y = clamp(cam.y, hh, WH - hh); else cam.y = WH / 2;
}

// =====================================================================
//  MAIN UPDATE
// =====================================================================
function startGame() {
  freshState(); G.state = 'intro'; G.stateT = 0; music('title'); P.x = START.x; P.y = START.y;
  decals.length = 0; tiles.clear();
  const st = QS.get('start');
  if (st === 'w2') { startWave(1); } else if (st === 'w3') { startWave(2); }
  else if (st === 'boss') { startBossIntro(); }
  else if (st === 'qte') { startBossIntro(); G.bi.line = 99; G.boss.x = P.x + 200; G.boss.y = P.y + 40; G.boss.hp = 30; G.boss.phase = 3; }
  if (QS.has('streaks')) { G.charges = { k: 2, f: 2, b: 2 }; }
}
function retry() {
  P.hp = P.max; P.alive = true; P.inv = 2; P.kx = P.ky = 0; P.dodgeT = 0; P.atkT = 0; P.charging = false;
  G.enemies = []; G.eproj = []; G.lobs = []; G.fx = []; G.puddles = []; G.strikes = []; G.bullets = []; G.subs = []; G.sub = null;
  G.streak = 0; G.cyc = { k: false, f: false, d: false, b: false, a: false }; G.combo = 0; G.convoys = []; G.cones = []; G.smogs = []; G.ally = null; P.grabbed = null;
  P.x = START.x; P.y = START.y;
  if (G.checkpoint === 'boss') { { const type = G.boss ? G.boss.type : 'bodybuilder', ba = MAP.anchors.boss || [P.x + 500, P.y], sp = freeNear(ba[0], ba[1], 34); G.boss = makeBossX(sp.x, sp.y, type); } G.state = 'boss'; G.stateT = 0; G.boss.st = 'roar'; G.boss.introRoar = true; music(BOSS_DEFS[G.boss.type].music); banner('ROUND TWO', BOSS_DEFS[G.boss.type].name, 2.5); G.charges.k = Math.max(1, G.charges.k); }
  else if (G.mode === 'endless') { startMode('endless'); return; }
  else startWave(G.checkpoint);
  if (G.mode === 'wedding' && G.band) { G.band.hp = G.band.max; G.bandDead = false; }
}
function updateSubs(dt) {
  if (G.sub) { G.sub.t += dt; if (G.sub.t >= G.sub.dur) G.sub = null; }
  if (!G.sub && G.subs.length) { const s = G.subs.shift(); G.sub = { who: s.who, text: s.text, tr: s.tr, t: 0, dur: s.dur }; if (s.who === 'EAGLE-1' || s.who === 'EAGLE-2') sfx('radio'); speak(s.text, s.who); }
}
function update(rdt) {
  musicUpdate(rdt); updateSubs(rdt);
  if (G.banner) { G.banner.t += rdt; if (G.banner.t > G.banner.dur) G.banner = null; }
  G.stateT += rdt;
  G.shake = Math.max(0, G.shake - rdt * 1.8); G.flash = Math.max(0, G.flash - rdt * 1.2); G.redFlash = Math.max(0, G.redFlash - rdt * 1.5);
  if (G.state === 'title') { if (inp.anyP && G.stateT > .3) { initAudio(); toMenu(); } updateCamera(rdt); return; }
  if (G.state === 'menu') { updateMenu(rdt); updateCamera(rdt); return; }
  if (G.state === 'card') { updateCard(rdt); updateCamera(rdt); return; }
  if (G.state === 'chapterDone') { updateParts(rdt); updateCamera(rdt); if (G.stateT > 1.5 && inp.anyP) afterChapterDone(); return; }
  if (G.state === 'victory' || G.state === 'dead') {
    updateParts(rdt); updateFx(rdt); updateCamera(rdt);
    if (G.stateT > 1.5 && inp.anyP) { if (G.state === 'victory') { toMenu(); } else if (kp.Escape) toMenu(); else retry(); }
    return;
  }
  const playable = ['play', 'break', 'boss'].includes(G.state);
  if (G.shopOpen) { updateShop(); updateCamera(rdt); return; }
  if (playable && inp.pauseP && !(G.targeting && kp.Escape)) { G.paused = !G.paused; if (G.paused) sfx('click'); }
  if (G.paused) { if (inp.attackP || tp.any) G.paused = false; return; }
  let dt = rdt;
  if (G.hitstop > 0) { G.hitstop -= rdt; dt = rdt * .08; }
  if (G.state !== 'bossIntro' && G.state !== 'qte') G.letter = Math.max(0, G.letter - rdt * 2);
  if (G.state === 'intro') {
    if (G.stateT > 7.5 || (inp.skipP && G.stateT > .6)) startWave(0);
    updateCamera(rdt); return;
  }
  if (G.state === 'bossIntro') updateBossIntro(rdt);
  if (G.state === 'qte') { dt = updateQTE(rdt); if (G.state === 'qte') updateQTEBombs(rdt); }
  if (playable) { G.runT += dt; updateStreakInput(); updatePlayer(dt); updateExplore(dt); }
  if (G.state === 'play') updateWaves(dt);
  if (G.state === 'break') { G.breakT -= dt; if (G.breakT <= 0) afterBreak(); }
  if (G.state === 'bossDead') updateBossDead(rdt);
  if (playable || G.state === 'bossDead') { updateConvoys(dt); updateAlly(dt); updateCones(dt); updateSmogs(dt); updateWedding(dt); }
  updateEnemies(dt);
  if (G.boss && G.state === 'boss') updateBoss(dt);
  updateBullets(dt); updateEproj(dt); updateLobs(dt); updateFx(dt); updateParts(dt); updatePickups(dt); updateStrikes(dt);
  if (playable) { G.flowT -= dt; if (G.flowT <= 0) { G.flowT = .25; computeFlow(P.x, P.y); } }
  G.comboT -= dt; if (G.comboT <= 0) G.combo = 0;
  G.barkT = (G.barkT || 0) - rdt; if (P.bubble) { P.bubble.t -= rdt; if (P.bubble.t <= 0) P.bubble = null; }
  if (G.boss && G.boss.bubble && !G.boss.bubble.spoken) { G.boss.bubble.spoken = true; speak(G.boss.bubble.text, G.boss.type === 'bodybuilder' ? 'BOSS' : 'BOSS_SQ', !(P.bubble)); }
  if (playable || G.state === 'qte') { const z = zoneAt(P.x, P.y); if (!G.zone || !z || z.name !== G.zone.name) { G.zone = z; G.zoneT = 0; } G.zoneT = (G.zoneT || 0) + rdt; }
  if (playable && P.alive && P.hp < 30 && !G.lowSaid) { G.lowSaid = true; bark('low', true); } if (P.hp > 50) G.lowSaid = false;
  updateCamera(rdt);
}

// =====================================================================
//  RENDERING
// =====================================================================
function rrect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function circ(x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); }
function shadow(x, y, rx, ry, a = .35) { ctx.fillStyle = `rgba(0,0,0,${a})`; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill(); }
function shade(hex, f) { const n = parseInt(hex.slice(1), 16); let r = n >> 16, gg = (n >> 8) & 255, b = n & 255; r = clamp(Math.round(r * f), 0, 255); gg = clamp(Math.round(gg * f), 0, 255); b = clamp(Math.round(b * f), 0, 255); return `rgb(${r},${gg},${b})`; }

// ---------- Albanian flag ----------
function drawEagle(s, col = '#0d0d0d') {
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.ellipse(0, s * .05, s * .17, s * .42, 0, 0, TAU); ctx.fill();
  for (const d of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(d * s * .1, -s * .25); ctx.lineTo(d * s * .5, -s * .62); ctx.lineTo(d * s * .6, -s * .42); ctx.lineTo(d * s * .88, -s * .5); ctx.lineTo(d * s * .78, -s * .22); ctx.lineTo(d * s * .98, -s * .2); ctx.lineTo(d * s * .8, 0); ctx.lineTo(d * s * .92, s * .1); ctx.lineTo(d * s * .62, s * .22); ctx.lineTo(d * s * .15, s * .12); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(d * s * .05, -s * .34); ctx.quadraticCurveTo(d * s * .08, -s * .76, d * s * .32, -s * .8); ctx.lineTo(d * s * .42, -s * .7); ctx.lineTo(d * s * .27, -s * .64); ctx.quadraticCurveTo(d * s * .18, -s * .5, d * s * .17, -s * .3); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(d * s * .07, s * .34); ctx.lineTo(d * s * .32, s * .56); ctx.lineTo(d * s * .22, s * .62); ctx.lineTo(d * s * .04, s * .46); ctx.closePath(); ctx.fill();
  }
  ctx.beginPath(); ctx.moveTo(-s * .14, s * .38); ctx.lineTo(s * .14, s * .38); ctx.lineTo(s * .24, s * .8); ctx.lineTo(-s * .24, s * .8); ctx.closePath(); ctx.fill();
}
function drawFlagAL(x, y, w, h, t, wave = 1) {
  const n = 10;
  for (let i = 0; i < n; i++) { const off = Math.sin(t * 5 - i * .7) * h * .08 * wave * (i / n), lum = 1 + Math.cos(t * 5 - i * .7) * .08 * wave; ctx.fillStyle = `rgb(${Math.min(255, 214 * lum) | 0},${(26 * lum) | 0},${(30 * lum) | 0})`; ctx.fillRect(x + i * w / n, y + off, w / n + .7, h); }
  const off = Math.sin(t * 5 - n * .35) * h * .04 * wave;
  ctx.save(); ctx.translate(x + w / 2, y + h / 2 + off); drawEagle(h * .42); ctx.restore();
}
function drawFlagPole(f) {
  const x = f.x, y = f.y, h = f.h, fw = 44 * f.big, fh = 30 * f.big;
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(x + 3, y + 2, 5, 2, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#c9ccd0'; ctx.fillRect(x - 1.5, y - h, 3, h); ctx.fillStyle = '#e8c34a'; circ(x, y - h - 2, 3); ctx.fill();
  drawFlagAL(x + 1.5, y - h + 2, fw, fh, G.time + f.ph);
}
function drawFlamur() {
  const p = P, x = p.x, y = p.y;
  shadow(x, y, 13, 5);
  if (!p.alive) { ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 2); ctx.fillStyle = '#4d5734'; ctx.fillRect(-20, -8, 22, 14); ctx.fillStyle = '#d6a47a'; circ(8, -1, 6); ctx.fill(); ctx.fillStyle = '#f4efe4'; ctx.fillRect(12, -6, 4, 10); ctx.restore(); return; }
  if (p.dodgeT > 0) {
    ctx.save(); ctx.translate(x, y - 12); ctx.rotate((1 - p.dodgeT / .26) * TAU * (Math.cos(p.dodgeA) >= 0 ? 1 : -1));
    ctx.fillStyle = '#4d5734'; circ(0, 0, 11); ctx.fill(); ctx.fillStyle = '#26304a'; circ(4, 5, 6); ctx.fill(); ctx.fillStyle = '#f4efe4'; circ(-5, -6, 5); ctx.fill(); ctx.restore(); return;
  }
  const fl = (p.hurtFlash > .6 && Math.floor(G.time * 30) % 2) || (p.inv > 0 && G.state === 'boss' && Math.floor(G.time * 20) % 2 && p.inv > .5);
  const fx = Math.cos(p.face) >= 0 ? 1 : -1, sw = p.moving ? Math.sin(p.walk) : 0, bob = p.moving ? Math.abs(Math.sin(p.walk)) * 2 : Math.sin(G.time * 2) * .6;
  ctx.save(); ctx.translate(x, y); ctx.scale(fx, 1);
  ctx.fillStyle = fl ? '#fff' : '#26304a'; ctx.fillRect(-6 + sw * 3, -15, 5, 13); ctx.fillRect(1 - sw * 3, -15, 5, 13);
  ctx.fillStyle = '#f2f2f2'; ctx.fillRect(-7 + sw * 3, -3, 7, 3); ctx.fillRect(0 - sw * 3, -3, 7, 3);
  ctx.translate(0, -bob);
  ctx.fillStyle = fl ? '#fff' : '#4d5734'; rrect(-8, -31, 16, 18, 4); ctx.fill();
  ctx.fillStyle = '#3a4227'; ctx.fillRect(-8, -15, 16, 3); ctx.fillStyle = '#b8a15a'; ctx.fillRect(-.5, -30, 1, 14);
  ctx.fillStyle = '#b02a22'; ctx.fillRect(-8, -31, 16, 2);
  ctx.fillStyle = fl ? '#fff' : '#d6a47a'; circ(1, -37, 6.5); ctx.fill();
  ctx.fillStyle = 'rgba(50,30,18,.6)'; ctx.beginPath(); ctx.arc(2, -35, 5.5, .2, Math.PI - .4); ctx.fill();
  ctx.fillStyle = '#2a1d14'; ctx.beginPath(); ctx.arc(0, -38, 6.6, Math.PI * .95, Math.PI * 1.6); ctx.fill();
  ctx.fillStyle = '#f4efe4'; ctx.beginPath(); ctx.ellipse(0, -42, 6.8, 4.4, 0, Math.PI, 0); ctx.fill(); ctx.fillRect(-6.8, -42.2, 13.6, 1.6);
  ctx.fillStyle = '#111'; ctx.fillRect(4, -38.5, 1.6, 1.6);
  ctx.restore();
  drawWeapon(x, y - 26 - bob, fx);
}
function drawWeapon(sx, sy, fx) {
  const p = P; let ang = p.face;
  const gun = p.weapon === 'gun' && p.gun && p.atkT <= 0 && !p.charging;
  if (!gun) {
    if (p.atkT > 0) { const pr = easeOut(1 - p.atkT / p.atkDur), arc = p.atkKind === 'h' ? 3.2 : p.atkStep === 2 ? 4.4 : 2.2, d = p.swingDir * fx; ang = p.atkA + d * lerp(-arc / 2, arc / 2, pr); if (p.atkKind === 'h') ang = p.atkA + fx * lerp(-2.4, .9, pr); }
    else if (p.charging) ang = p.face - fx * (1.6 + p.charge * .9) + Math.sin(G.time * 40) * p.charge * .05;
    else ang = p.face + fx * .9;
  }
  ctx.save(); ctx.translate(sx, sy); ctx.rotate(ang); if (Math.cos(ang) < 0) ctx.scale(1, -1);
  if (gun) {
    const fmj = p.gun === 'fmj', rc = -p.recoil * 4;
    ctx.translate(rc, 0);
    ctx.strokeStyle = '#4d5734'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(10, 2); ctx.stroke();
    ctx.fillStyle = fmj ? '#141414' : '#8a5a2b'; ctx.fillRect(-6, -1, 11, 5);
    ctx.fillStyle = fmj ? '#1f1f22' : '#2e2e2e'; ctx.fillRect(5, -3, 17, 6);
    ctx.fillStyle = fmj ? '#141414' : '#9a6630'; ctx.fillRect(22, -2.5, 9, 5);
    ctx.fillStyle = '#1a1a1a'; ctx.fillRect(31, -1.2, 11, 2.4); ctx.fillRect(16, -4.5, 7, 1.5);
    ctx.fillStyle = fmj ? '#2a2a2a' : '#3a3a3a'; ctx.beginPath(); ctx.moveTo(13, 3); ctx.lineTo(18, 3); ctx.lineTo(21, 12); ctx.lineTo(16, 13); ctx.closePath(); ctx.fill();
    if (fmj) {
      ctx.fillStyle = '#e8c34a'; ctx.fillRect(7, -3, 2, 6); ctx.fillRect(19, -3, 2, 6); ctx.fillRect(40, -1.6, 3, 3.2);
      ctx.fillStyle = '#ffd86a'; ctx.fillRect(13.5, 3, 4, 1.5);
      ctx.strokeStyle = 'rgba(255,40,40,.4)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(42, 0); ctx.lineTo(260, 0); ctx.stroke();
      ctx.fillStyle = '#ff3030'; ctx.fillRect(30, 2, 3, 2);
    } else { ctx.fillStyle = '#c9a24a'; ctx.fillRect(9, -1, 6, 1); }
    ctx.fillStyle = '#d6a47a'; circ(11, 2, 2.6); ctx.fill(); circ(24, 1, 2.4); ctx.fill();
  } else {
    ctx.strokeStyle = '#4d5734'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(11, 0); ctx.stroke();
    ctx.fillStyle = '#d6a47a'; circ(12, 0, 2.8); ctx.fill();
    ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(21, 0); ctx.stroke();
    if (p.charging && p.charge > .2) { ctx.strokeStyle = `rgba(255,170,60,${p.charge * .6})`; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(28, -5, 9, Math.PI * .55, Math.PI * 2.05); ctx.stroke(); }
    ctx.strokeStyle = '#e4e9ef'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.arc(28, -5, 9, Math.PI * .55, Math.PI * 2.05); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(28, -5, 10.5, Math.PI * 1.3, Math.PI * 1.9); ctx.stroke();
  }
  ctx.restore();
}
function drawZombie(e) {
  if (drawZombieX(e)) return;
  if (e.ghost) ctx.globalAlpha = .7; drawZombieBody(e); ctx.globalAlpha = 1; drawZombieExtras(e);
}
function drawZombieBody(e) {
  const T = e.type, s = T === 'brute' ? 1.55 : T === 'bloater' ? 1.25 : T === 'runner' ? .95 : 1;
  const ry = e.rise > 0 ? e.rise * 40 : 0;
  shadow(e.x, e.y, e.r * 1.05, e.r * .42);
  const fl = e.flash > 0, fx = Math.cos(e.face) >= 0 ? 1 : -1, sw = Math.sin(e.walk), bob = Math.abs(Math.cos(e.walk)) * 1.5;
  ctx.save();
  if (ry) { ctx.beginPath(); ctx.rect(e.x - 40, e.y - 120, 80, 120); ctx.clip(); }
  ctx.translate(e.x, e.y + ry); ctx.scale(fx * s, s);
  const W2 = fl ? '#fff' : null, skin = W2 || e.skin, top = W2 || (T === 'brute' ? '#2f3338' : e.suit[0]), str = W2 || e.suit[1];
  ctx.fillStyle = W2 || e.suit[0]; ctx.fillRect(-6 + sw * 2.5, -15, 5, 13); ctx.fillRect(1 - sw * 2.5, -15, 5, 13);
  ctx.fillStyle = W2 || '#1a1a1a'; ctx.fillRect(-7 + sw * 2.5, -3, 7, 3); ctx.fillRect(0 - sw * 2.5, -3, 7, 3);
  ctx.translate(0, -bob); ctx.rotate(T === 'runner' ? .28 : T === 'spitter' ? .2 : .08);
  if (T === 'bloater') {
    const pulse = 1 + Math.sin(G.time * 6 + e.walk) * .05 + (e.fuse >= 0 ? .15 : 0);
    ctx.fillStyle = e.fuse >= 0 && Math.floor(G.time * 16) % 2 ? '#ff5030' : (W2 || '#a3ad6a'); ctx.beginPath(); ctx.ellipse(1, -22, 13 * pulse, 12 * pulse, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = W2 || '#7d8a3e'; for (let i = 0; i < 5; i++) { circ(-6 + i * 3.5, -26 + (i % 2) * 7, 2); ctx.fill(); }
    ctx.fillStyle = top; ctx.fillRect(-7, -34, 14, 5);
  } else {
    ctx.fillStyle = top; rrect(-8, -31, 16, 18, 4); ctx.fill();
    if (T === 'brute' && e.armor > 0) { ctx.fillStyle = W2 || '#4a5058'; ctx.fillRect(-9, -30, 18, 7); ctx.fillRect(-9, -21, 18, 6); ctx.fillStyle = '#d8d8d8'; ctx.font = '4px sans-serif'; }
    else { ctx.fillStyle = str; ctx.fillRect(-8, -30, 2, 16); ctx.fillRect(6, -30, 2, 16); }
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(-3, -24, 6, 3); ctx.fillRect(2, -19, 4, 2);
  }
  // arms reaching forward
  const raise = e.atk > 0 ? -.9 : Math.sin(G.time * 3 + e.walk) * .1;
  ctx.save(); ctx.translate(3, -27); ctx.rotate(raise); ctx.fillStyle = top; ctx.fillRect(0, -2.5, 8, 5); ctx.fillStyle = skin; ctx.fillRect(8, -2, 8, 4); circ(16, 0, 2.6); ctx.fill(); ctx.restore();
  ctx.save(); ctx.translate(-1, -26); ctx.rotate(raise + .15); ctx.fillStyle = shade(T === 'brute' ? '#2f3338' : e.suit[0], .8); ctx.fillRect(0, -2.5, 8, 5); ctx.fillStyle = skin; ctx.fillRect(8, -2, 7, 4); ctx.restore();
  if (T === 'spitter') { const p = 1 + Math.sin(G.time * 5 + e.walk) * .15; ctx.fillStyle = W2 || '#8fc43a'; ctx.beginPath(); ctx.ellipse(4, -31, 6 * p, 4.5 * p, 0, 0, TAU); ctx.fill(); }
  ctx.fillStyle = skin; circ(2, -37, 6); ctx.fill();
  ctx.fillStyle = 'rgba(40,20,20,.7)'; ctx.fillRect(4, -34, 4, 2.5);
  ctx.fillStyle = '#ff3b26'; ctx.fillRect(4.5, -39, 2, 2);
  if (T === 'brute' && e.armor > 0) { ctx.fillStyle = W2 || '#2b2f36'; ctx.beginPath(); ctx.arc(2, -38, 7.2, Math.PI, 0); ctx.fill(); ctx.fillStyle = 'rgba(120,180,220,.45)'; ctx.fillRect(3, -39, 6, 3); }
  else { ctx.fillStyle = 'rgba(30,30,25,.6)'; ctx.beginPath(); ctx.arc(1, -39, 6, Math.PI * 1.05, Math.PI * 1.7); ctx.fill(); }
  ctx.restore();
  if (e.hp < e.max && !e.dead && (T === 'brute' || T === 'bloater' || (G.enemies.length < 35 && e.hp < e.max * .99))) { const w = e.r * 2; ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(e.x - w / 2, e.y - 52 * s, w, 3); ctx.fillStyle = '#d33'; ctx.fillRect(e.x - w / 2, e.y - 52 * s, w * Math.max(0, e.hp / e.max), 3); }
}
// The Bodybuilder
function bArm(sx, sy, a1, a2, sleeve, skin, ink, big = 1) {
  const ex = sx + Math.cos(a1) * 11, ey = sy + Math.sin(a1) * 11, hx = ex + Math.cos(a2) * 10, hy = ey + Math.sin(a2) * 10;
  ctx.lineCap = 'round';
  ctx.strokeStyle = sleeve; ctx.lineWidth = 9 * big; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
  ctx.fillStyle = sleeve; circ((sx + ex) / 2 + Math.cos(a1 - Math.PI / 2) * 2, (sy + ey) / 2 + Math.sin(a1 - Math.PI / 2) * 2, 5.6 * big); ctx.fill();
  ctx.strokeStyle = skin; ctx.lineWidth = 6.5 * big; ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(hx, hy); ctx.stroke();
  ctx.strokeStyle = ink; ctx.lineWidth = .8; ctx.beginPath(); ctx.moveTo(ex + Math.cos(a2) * 2, ey + Math.sin(a2) * 2 - 1); ctx.lineTo(ex + Math.cos(a2) * 5, ey + Math.sin(a2) * 5 + 1.5); ctx.lineTo(ex + Math.cos(a2) * 8, ey + Math.sin(a2) * 8 - 1); ctx.stroke();
  ctx.fillStyle = skin; circ(hx, hy, 3.8 * big); ctx.fill();
}
function drawBoss(B) {
  if (B.type !== 'bodybuilder' || B.dying) { if (B.type === 'bodybuilder') { const t = Math.min(1, B.t / 1.5); ctx.save(); ctx.globalAlpha = 1 - t * .6; B.dying = false; B.st = 'down'; drawBoss(B); B.dying = true; B.st = 'dying'; ctx.restore(); return; } return drawBossX(B); }
  const s = 2.25, z = B.z || 0, st = B.st, t = B.t;
  if (G.state === 'qte' || st === 'flung') { if (st !== 'flung' && st !== 'dead') {} }
  const sh = Math.max(.25, 1 - z / 700); shadow(B.x, B.y, 36 * sh, 13 * sh, .45);
  if (st === 'dead') {
    ctx.save(); ctx.translate(B.x, B.y); ctx.scale(s, s);
    ctx.fillStyle = '#6d8cc2'; ctx.fillRect(-20, -4, 14, 3); ctx.fillRect(-20, 0, 14, 3);
    ctx.fillStyle = '#f5f5f5'; ctx.fillRect(-25, -5, 5, 8);
    ctx.fillStyle = '#3a2e28'; ctx.beginPath(); ctx.moveTo(-6, -7); ctx.lineTo(14, -10); ctx.lineTo(14, 6); ctx.lineTo(-6, 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#a77e5b'; circ(19, -1, 5.5); ctx.fill(); ctx.fillStyle = '#111'; ctx.fillRect(18, -3, 6, 2);
    ctx.fillStyle = 'rgba(20,15,10,.6)'; for (let i = 0; i < 6; i++) { circ(rnd(-15, 15), rnd(-6, 6), 2); ctx.fill(); }
    ctx.restore();
    if (Math.random() < .4) part({ k: 'smoke', x: B.x + rnd(-20, 20), y: B.y - 10, vx: rnd(-10, 10), vy: -30, life: 1.4, s: 6, c: '50,45,40' });
    return;
  }
  const fx = Math.cos(B.face) >= 0 ? 1 : -1, moving = Math.abs(B.vx) + Math.abs(B.vy) > 5, sw = moving ? Math.sin(B.walk) : 0, breath = Math.sin(G.time * 3) * .6;
  let lean = 0, crouch = 0, pose = 'idle';
  switch (st) {
    case 'chargeWind': crouch = 3; lean = .15 + Math.sin(G.time * 40) * .03; pose = 'back'; break;
    case 'charge': lean = .35; pose = 'back'; break;
    case 'jump': if (t < .18) { crouch = 4; pose = 'back'; } else pose = 'up'; break;
    case 'flex': pose = 'flex'; break;
    case 'throw': pose = t < .5 ? 'windup' : 'fwd'; break;
    case 'car': pose = 'up'; break;
    case 'shakes': pose = t < .45 ? 'windup' : 'fwd'; break;
    case 'punch': pose = t < .42 ? 'windup' : 'punch'; lean = t < .42 ? -.08 : .15; break;
    case 'roar': case 'summon': pose = 'roar'; lean = -.12; break;
    case 'stunned': pose = 'limp'; lean = Math.sin(G.time * 6) * .12; break;
    case 'down': pose = 'limp'; crouch = 7; lean = .25 + Math.sin(G.time * 9) * .04; break;
    case 'recover': crouch = 2; break;
  }
  const fl = B.flash > 0;
  const skin = fl ? '#fff' : '#b0835e', leather = fl ? '#fff' : '#1f1916', ink = '#26355e', jean = fl ? '#fff' : '#6d8cc2';
  // aura
  if (B.phase === 3 && st !== 'down' && st !== 'flung') { const gr = ctx.createRadialGradient(B.x, B.y - 50 - z, 10, B.x, B.y - 50 - z, 90); gr.addColorStop(0, 'rgba(255,60,30,.28)'); gr.addColorStop(1, 'rgba(255,60,30,0)'); ctx.fillStyle = gr; ctx.fillRect(B.x - 90, B.y - 140 - z, 180, 180); }
  if (st === 'flex') { ctx.strokeStyle = `rgba(255,215,0,${.4 + Math.sin(G.time * 20) * .2})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(B.x, B.y - 50, 60, 75, 0, 0, TAU); ctx.stroke(); }
  ctx.save(); ctx.translate(B.x, B.y - z);
  if (st === 'flung') ctx.rotate(B.spinA);
  ctx.scale(fx * s, s); ctx.translate(0, crouch); ctx.rotate(lean);
  // legs: skinny jeans on a giant
  ctx.fillStyle = jean; ctx.fillRect(-5 + sw * 2.5, -17, 3.6, 15); ctx.fillRect(1.4 - sw * 2.5, -17, 3.6, 15);
  ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fillRect(-4.6 + sw * 2.5, -10, 2.5, 1); ctx.fillRect(1.8 - sw * 2.5, -8, 2.5, 1);
  ctx.fillStyle = fl ? '#fff' : '#f6f6f6'; rrect(-8 + sw * 2.5, -4.5, 9, 4.8, 1.6); ctx.fill(); rrect(.2 - sw * 2.5, -4.5, 9, 4.8, 1.6); ctx.fill();
  ctx.fillStyle = '#d4af37'; ctx.fillRect(-8 + sw * 2.5, -.8, 9, 1.1); ctx.fillRect(.2 - sw * 2.5, -.8, 9, 1.1);
  ctx.fillStyle = '#c8202a'; ctx.fillRect(-4 + sw * 2.5, -3.6, 3, 1.4); ctx.fillRect(4 - sw * 2.5, -3.6, 3, 1.4);
  ctx.fillStyle = '#111'; ctx.fillRect(-6, -19, 12, 2.6); ctx.fillStyle = '#e8c34a'; ctx.fillRect(-1.6, -19.3, 3.2, 3.2);
  // back arm
  const P2 = {
    idle: [[1.75 + sw * .3, 1.5], [1.35 - sw * .3, 1.65]], back: [[2.6, 2.3], [2.8, 2.5]], up: [[-1.9, -1.6], [-1.6, -1.4]],
    flex: [[-.2, -1.55], [-2.95, -1.6]], windup: [[-2.7, -2.1], [1.5, 1.6]], fwd: [[-.25, -.1], [1.3, 1.6]], punch: [[.05, 0], [1.4, 1.7]],
    roar: [[-.6, -.95], [-2.5, -2.2]], limp: [[1.6, 1.6], [1.5, 1.6]]
  }[pose];
  bArm(-12, -38 + breath * .3, P2[1][0], P2[1][1], fl ? '#fff' : '#120e0c', fl ? '#fff' : '#9a7150', ink);
  // torso: a refrigerator in Fendi leather
  ctx.fillStyle = leather; ctx.beginPath(); ctx.moveTo(-6.5, -19); ctx.lineTo(6.5, -19); ctx.lineTo(18, -38 + breath); ctx.lineTo(12, -45); ctx.lineTo(-12, -45); ctx.lineTo(-18, -38 + breath); ctx.closePath(); ctx.fill();
  if (!fl) {
    ctx.fillStyle = 'rgba(176,132,64,.55)';
    for (let yy = -42; yy < -21; yy += 5) for (let xx = -15; xx < 16; xx += 6) { const ww = 15 - (yy + 42) * .45; if (Math.abs(xx) > ww || Math.abs(xx) < 5) continue; ctx.fillRect(xx, yy, .8, 2.6); ctx.fillRect(xx, yy, 2, .7); ctx.fillRect(xx, yy + 1.2, 1.5, .6); }
    ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-14, -39); ctx.lineTo(-8, -22); ctx.stroke();
  }
  ctx.fillStyle = skin; ctx.beginPath(); ctx.moveTo(-2.5, -24); ctx.lineTo(2.5, -24); ctx.lineTo(8.5, -44); ctx.lineTo(-8.5, -44); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(80,45,25,.6)'; ctx.lineWidth = .8; ctx.beginPath(); ctx.moveTo(-6, -36); ctx.quadraticCurveTo(-2, -33, 0, -36); ctx.quadraticCurveTo(2, -33, 6, -36); ctx.moveTo(0, -36); ctx.lineTo(0, -26); ctx.moveTo(-2, -31); ctx.lineTo(2, -31); ctx.moveTo(-1.6, -28); ctx.lineTo(1.6, -28); ctx.stroke();
  ctx.strokeStyle = ink; ctx.beginPath(); ctx.arc(-4, -40, 2, 0, TAU); ctx.moveTo(3, -41); ctx.lineTo(6, -38); ctx.stroke();
  ctx.strokeStyle = '#f0c94a'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(0, -46, 5.5, .3, Math.PI - .3); ctx.stroke(); ctx.fillStyle = '#f0c94a'; ctx.fillRect(-1, -41.5, 2, 2.5);
  ctx.fillStyle = leather; ctx.beginPath(); ctx.moveTo(-12, -45); ctx.lineTo(-7, -45); ctx.lineTo(-9, -39); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.moveTo(12, -45); ctx.lineTo(7, -45); ctx.lineTo(9, -39); ctx.closePath(); ctx.fill();
  // neck + small head
  ctx.fillStyle = skin; ctx.fillRect(-4.5, -49, 9, 5);
  ctx.strokeStyle = ink; ctx.lineWidth = .7; ctx.beginPath(); ctx.moveTo(-3, -48); ctx.lineTo(-1, -46); ctx.lineTo(-3, -45); ctx.stroke();
  const hy = st === 'roar' ? -53 : -52.5;
  ctx.fillStyle = skin; circ(1.2, hy, 5.4); ctx.fill();
  ctx.fillStyle = 'rgba(30,20,15,.55)'; ctx.beginPath(); ctx.arc(1.8, hy + 1.5, 4.4, .15, Math.PI - .5); ctx.fill();
  ctx.fillStyle = fl ? '#fff' : '#0b0b0c'; ctx.beginPath(); ctx.arc(.6, hy - 1, 5.6, Math.PI * .92, Math.PI * 1.95); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(-1.5, hy - 5.5, 4, .9);
  ctx.fillStyle = '#060606'; ctx.fillRect(1.5, hy - 1.6, 5.8, 2.3); ctx.fillStyle = 'rgba(120,200,255,.5)'; ctx.fillRect(4.5, hy - 1.4, 2, .7);
  if (st === 'roar' || st === 'summon' || (st === 'flex' && Math.floor(G.time * 4) % 2)) { ctx.fillStyle = '#3a0d0d'; ctx.fillRect(3.5, hy + 1.6, 3, 2); }
  if (st === 'stunned') { ctx.fillStyle = '#ffe14a'; for (let i = 0; i < 3; i++) { const a = G.time * 5 + i * TAU / 3; ctx.font = '5px sans-serif'; ctx.fillText('★', Math.cos(a) * 8 - 2, hy - 8 + Math.sin(a) * 2.5); } }
  // front arm
  bArm(12, -38 + breath * .3, P2[0][0], P2[0][1], leather, skin, ink);
  ctx.restore();
  // car held overhead
  if (st === 'car' && t < 1.05) { const lift = Math.min(1, t / .4); ctx.save(); ctx.translate(B.x - 37, B.y - z - 120 - lift * 40); drawCar(0, 0, 74, 34, B.carCol, true, 16); ctx.restore(); }
  // speech bubble
  if (B.bubble && G.state !== 'qte') drawBubble(B.x, B.y - 150 - z, B.bubble.text);
}
function drawBubble(x, y, text) {
  ctx.font = `700 13px ${FB}`; const w = Math.min(320, ctx.measureText(text).width + 22);
  ctx.fillStyle = 'rgba(255,255,255,.95)'; rrect(x - w / 2, y - 22, w, 28, 8); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - 6, y + 6); ctx.lineTo(x + 4, y + 6); ctx.lineTo(x - 4, y + 16); ctx.fill();
  ctx.fillStyle = '#121212'; ctx.textAlign = 'center'; ctx.fillText(text, x, y - 3, w - 14); ctx.textAlign = 'left';
}
function drawJet(x, y, a, sc, alt) {
  // shadow on the ground
  ctx.save(); ctx.translate(x + alt * .35, y + alt * .55); ctx.rotate(a); ctx.scale(sc, sc); ctx.fillStyle = 'rgba(0,0,0,.28)'; jetShape(); ctx.fill(); ctx.restore();
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(sc, sc);
  ctx.fillStyle = '#8d949b'; jetShape(); ctx.fill();
  ctx.fillStyle = '#6f767d'; ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(-30, -22); ctx.lineTo(-34, -22); ctx.lineTo(-22, 0); ctx.lineTo(-34, 22); ctx.lineTo(-30, 22); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3d5a73'; ctx.beginPath(); ctx.ellipse(20, 0, 8, 3.2, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.ellipse(22, -1, 3, 1, 0, 0, TAU); ctx.fill();
  // roundels on the wings: blue Star of David in a white disc
  for (const sy of [-17, 17]) { ctx.fillStyle = '#fff'; circ(-8, sy, 5); ctx.fill(); ctx.strokeStyle = '#1d4fa8'; ctx.lineWidth = 1.1; for (const r of [0, Math.PI]) { ctx.beginPath(); for (let k = 0; k < 3; k++) { const aa = r + k * TAU / 3 - Math.PI / 2; ctx.lineTo(-8 + Math.cos(aa) * 3.6, sy + Math.sin(aa) * 3.6); } ctx.closePath(); ctx.stroke(); } }
  // afterburner
  ctx.fillStyle = `rgba(255,${150 + Math.random() * 80},60,.9)`; ctx.beginPath(); ctx.moveTo(-36, -3); ctx.lineTo(-48 - Math.random() * 12, 0); ctx.lineTo(-36, 3); ctx.fill();
  ctx.restore();
}
function jetShape() { ctx.beginPath(); ctx.moveTo(42, 0); ctx.lineTo(28, -4); ctx.lineTo(8, -5); ctx.lineTo(-14, -34); ctx.lineTo(-22, -34); ctx.lineTo(-14, -6); ctx.lineTo(-36, -5); ctx.lineTo(-36, 5); ctx.lineTo(-14, 6); ctx.lineTo(-22, 34); ctx.lineTo(-14, 34); ctx.lineTo(8, 5); ctx.lineTo(28, 4); ctx.closePath(); }
function drawStrikeJet(x, y, a, sc, liv) {
  drawJet(x, y, a, sc, 220);
  if (liv === 'so') { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(sc, sc); ctx.fillStyle = '#1a8a3a'; ctx.fillRect(-34, -3, 8, 2); ctx.fillStyle = '#fff'; ctx.fillRect(-34, -1, 8, 2); ctx.fillStyle = '#c8202a'; ctx.fillRect(-34, 1, 8, 2); ctx.restore(); }
}

// ---------- particles ----------
function drawParts(layer) {
  for (const p of G.parts) {
    const a = clamp(p.life / p.max, 0, 1);
    if (layer === 'ground') {
      if (p.k === 'corpse') {
        ctx.save(); ctx.globalAlpha = Math.min(1, a * 2); ctx.translate(p.x, p.y); ctx.rotate(Math.cos(p.face) >= 0 ? -1.4 : 1.4);
        const s = p.type === 'brute' ? 1.5 : 1; ctx.scale(s, s);
        ctx.fillStyle = p.c; ctx.fillRect(-6, -14, 12, 22); ctx.fillStyle = p.skin; circ(0, -18, 5.5); ctx.fill();
        ctx.restore();
      }
      continue;
    }
    switch (p.k) {
      case 'blood': case 'debris': case 'shell': ctx.fillStyle = p.c; ctx.fillRect(p.x - p.s / 2, p.y - p.z - p.s / 2, p.s, p.s); break;
      case 'spark': ctx.strokeStyle = p.c; ctx.globalAlpha = a; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(p.x, p.y - 12); ctx.lineTo(p.x - p.vx * .03, p.y - 12 - p.vy * .03); ctx.stroke(); ctx.globalAlpha = 1; break;
      case 'smoke': ctx.fillStyle = `rgba(${p.c},${a * .32})`; circ(p.x, p.y - 10, Math.min(p.s, 60)); ctx.fill(); break;
      case 'ghost': ctx.globalAlpha = a * .5; ctx.fillStyle = '#9fd3ff'; rrect(p.x - 8, p.y - 40, 16, 38, 6); ctx.fill(); ctx.globalAlpha = 1; break;
    }
  }
  if (layer === 'air') {
    ctx.globalCompositeOperation = 'lighter';
    for (const p of G.parts) {
      const a = clamp(p.life / p.max, 0, 1);
      if (p.k === 'fire') { const s = p.s * (.4 + a * .8); ctx.fillStyle = a > .6 ? `rgba(255,240,180,${a})` : a > .3 ? `rgba(255,150,40,${a})` : `rgba(160,50,20,${a})`; circ(p.x, p.y - p.z, s); ctx.fill(); }
      else if (p.k === 'flash') { const gr = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.s); gr.addColorStop(0, `rgba(255,250,220,${a})`); gr.addColorStop(1, 'rgba(255,200,120,0)'); ctx.fillStyle = gr; circ(p.x, p.y, p.s); ctx.fill(); }
      else if (p.k === 'mega' && p.fire) { const s = p.s; ctx.fillStyle = a > .7 ? `rgba(255,245,200,${a * .8})` : a > .4 ? `rgba(255,140,40,${a * .7})` : `rgba(120,40,20,${a * .6})`; circ(p.x, p.y - p.z, s); ctx.fill(); }
    }
    ctx.globalCompositeOperation = 'source-over';
    for (const p of G.parts) if (p.k === 'mega' && !p.fire) { const a = clamp(p.life / p.max, 0, 1); ctx.fillStyle = `rgba(78,70,64,${a * .22})`; circ(p.x, p.y - p.z, Math.min(p.s, 90)); ctx.fill(); }
  }
}
function drawGroundFx() {
  // puddles
  for (const p of G.puddles) { ctx.fillStyle = `rgba(${p.col || '240,225,170'},${.55 * Math.min(1, p.life)})`; ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r, p.r * .7, 0, 0, TAU); ctx.fill(); }
  // wrecks
  for (const f of G.fx) if (f.t === 'wreck' && !f.fireOnly) { ctx.save(); ctx.globalAlpha = Math.min(1, f.life); ctx.translate(f.x - 37, f.y - 10); ctx.rotate(.3); drawCar(0, 0, 74, 34, '#2a2522', true, 12); ctx.restore(); }
  // rings
  for (const f of G.fx) if (f.t === 'ring') { const a = 1 - f.r / f.R; ctx.strokeStyle = `rgba(${f.col},${a * .85})`; ctx.lineWidth = f.w * (0.4 + a); ctx.beginPath(); ctx.ellipse(f.x, f.y, f.r, f.r * .72, 0, 0, TAU); ctx.stroke(); }
  // boss telegraphs
  const B = G.boss;
  if (B && G.state === 'boss') {
    const pulse = .5 + Math.sin(G.time * 18) * .5;
    if (B.st === 'chargeWind') { ctx.save(); ctx.translate(B.x, B.y); ctx.rotate(B.aimA); ctx.fillStyle = `rgba(255,40,30,${.18 + pulse * .15})`; ctx.fillRect(0, -34, 620, 68); ctx.strokeStyle = 'rgba(255,60,40,.7)'; ctx.lineWidth = 2; ctx.strokeRect(0, -34, 620, 68); for (let i = 60; i < 600; i += 70) { ctx.beginPath(); ctx.moveTo(i, -20); ctx.lineTo(i + 20, 0); ctx.lineTo(i, 20); ctx.stroke(); } ctx.restore(); }
    if (B.st === 'jump') { const R = B.phase === 3 ? 340 : 290; ctx.strokeStyle = `rgba(255,60,40,${.35 + pulse * .3})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(B.tx, B.ty, 60, 42, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([10, 10]); ctx.beginPath(); ctx.ellipse(B.tx, B.ty, R, R * .72, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
  }
  for (const l of G.lobs) { const p = clamp(l.t / l.T, 0, 1), R = l.kind === 'car' ? 135 : 62; ctx.fillStyle = `rgba(255,50,30,${.12 + p * .25})`; ctx.beginPath(); ctx.ellipse(l.tx, l.ty, R, R * .72, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(255,80,50,.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(l.tx, l.ty, R * p, R * .72 * p, 0, 0, TAU); ctx.stroke(); }
  // airstrike zones
  for (const s of G.strikes) {
    const last = s.drops[s.drops.length - 1]; if (s.t > last.tt + .5) continue;
    ctx.save(); ctx.translate((s.A.x + s.B.x) / 2, (s.A.y + s.B.y) / 2); ctx.rotate(s.a);
    ctx.fillStyle = `rgba(255,40,30,${.12 + Math.sin(G.time * 12) * .06})`; ctx.fillRect(-400, -95, 800, 190);
    ctx.strokeStyle = 'rgba(255,70,50,.75)'; ctx.lineWidth = 3; ctx.setLineDash([18, 12]); ctx.strokeRect(-400, -95, 800, 190); ctx.setLineDash([]);
    ctx.restore();
  }
  if (G.targeting) {
    const a = Math.atan2(inp.ay - P.y, inp.ax - P.x);
    ctx.save(); ctx.translate(inp.ax, inp.ay); ctx.rotate(a);
    ctx.fillStyle = 'rgba(255,60,40,.2)'; ctx.fillRect(-400, -95, 800, 190); ctx.strokeStyle = 'rgba(255,90,60,.9)'; ctx.lineWidth = 3; ctx.strokeRect(-400, -95, 800, 190);
    ctx.fillStyle = 'rgba(255,120,80,.8)'; for (let i = -360; i < 400; i += 80) { ctx.beginPath(); ctx.moveTo(i, -18); ctx.lineTo(i + 24, 0); ctx.lineTo(i, 18); ctx.closePath(); ctx.fill(); }
    ctx.restore();
  }
  // shells and bombs falling shadows (qte)
  if (G.qte) for (const b of G.qte.bombs) if (!b.done && b.t > 0) { const p = b.t / b.T; ctx.fillStyle = `rgba(0,0,0,${.2 + p * .4})`; ctx.beginPath(); ctx.ellipse(b.x, b.y, 6 + p * 10, (6 + p * 10) * .6, 0, 0, TAU); ctx.fill(); }
}
function drawAirFx() {
  for (const f of G.fx) {
    if (f.t === 'slash') {
      const p = 1 - f.life / f.max, a = 1 - p;
      ctx.save(); ctx.translate(f.x, f.y);
      const a0 = f.a - f.arc / 2, a1 = f.a + f.arc / 2, r = f.range * (0.75 + p * .3);
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = f.boss ? `rgba(255,80,60,${a * .45})` : f.heavy ? `rgba(255,${170 - f.c * 60},60,${a * .55})` : `rgba(210,235,255,${a * .5})`;
      ctx.beginPath(); ctx.arc(0, 0, r, a0, a1); ctx.arc(0, 0, r * (f.heavy ? .45 : .62), a1, a0, true); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = f.boss ? `rgba(255,200,180,${a})` : `rgba(255,255,255,${a})`; ctx.lineWidth = f.heavy ? 4 : 2.5; ctx.beginPath(); ctx.arc(0, 0, r, a0, a1); ctx.stroke();
      ctx.globalCompositeOperation = 'source-over'; ctx.restore();
    } else if (f.t === 'muzzle') {
      ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.a); ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = f.fmj ? 'rgba(255,90,60,.95)' : 'rgba(255,210,120,.95)'; ctx.beginPath(); ctx.moveTo(0, -5); ctx.lineTo(22 + rnd(8), 0); ctx.lineTo(0, 5); ctx.fill(); circ(2, 0, 5); ctx.fill();
      ctx.globalCompositeOperation = 'source-over'; ctx.restore();
    }
  }
  // bullets
  ctx.lineCap = 'round';
  for (const b of G.bullets) { ctx.strokeStyle = b.fmj ? 'rgba(255,70,50,.95)' : 'rgba(255,230,150,.95)'; ctx.lineWidth = b.fmj ? 2.6 : 1.8; ctx.beginPath(); ctx.moveTo(b.x - b.vx * .018, b.y - 14 - b.vy * .018); ctx.lineTo(b.x, b.y - 14); ctx.stroke(); }
  // enemy projectiles
  for (const p of G.eproj) {
    if (p.kind === 'spear') { ctx.save(); ctx.translate(p.x, p.y - 22); ctx.rotate(Math.atan2(p.vy, p.vx)); ctx.strokeStyle = '#8a9c7e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-24, 0); ctx.lineTo(18, 0); ctx.stroke(); ctx.fillStyle = '#d8e6f2'; ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(16, -5); ctx.lineTo(16, 5); ctx.fill(); ctx.restore(); }
    else if (p.kind === 'can') { ctx.fillStyle = '#c8102e'; ctx.fillRect(p.x - 3, p.y - 18, 6, 9); ctx.fillStyle = '#ddd'; ctx.fillRect(p.x - 3, p.y - 19, 6, 2); }
    else if (p.kind === 'spit') { ctx.fillStyle = '#9be04a'; circ(p.x, p.y - 14, p.r); ctx.fill(); ctx.fillStyle = '#d9ff9a'; circ(p.x - 2, p.y - 16, 2.5); ctx.fill(); }
    else { shadow(p.x, p.y, 10, 4, .3); ctx.save(); ctx.translate(p.x, p.y - 22); ctx.rotate(p.spin); ctx.fillStyle = '#2a2a2a'; ctx.fillRect(-12, -2, 24, 4); ctx.fillStyle = '#111'; ctx.fillRect(-14, -7, 6, 14); ctx.fillRect(8, -7, 6, 14); ctx.fillStyle = '#c9a24a'; ctx.fillRect(-13, -1, 4, 2); ctx.restore(); }
  }
  // lobbed objects
  for (const l of G.lobs) {
    const p = clamp(l.t / l.T, 0, 1); if (l.t < 0) continue;
    const x = lerp(l.sx, l.tx, p), y = lerp(l.sy, l.ty, p), zz = Math.sin(Math.PI * p) * l.h + (1 - p) * (l.kind === 'car' ? 160 : 60);
    shadow(x, y, l.kind === 'car' ? 40 : 8, l.kind === 'car' ? 16 : 4, .3);
    if (l.kind === 'shake') { ctx.save(); ctx.translate(x, y - zz); ctx.rotate(l.t * 9); ctx.fillStyle = '#f2e7c2'; ctx.fillRect(-5, -9, 10, 16); ctx.fillStyle = '#e8c34a'; ctx.fillRect(-5, -9, 10, 4); ctx.fillStyle = '#333'; ctx.fillRect(-4, -12, 8, 3); ctx.restore(); }
    else if (l.kind === 'car') { ctx.save(); ctx.translate(x, y - zz); ctx.rotate(l.t * 4); drawCar(-37, -17, 74, 34, l.col, true, 16); ctx.restore(); }
    else if (l.kind === 'coffee') { ctx.save(); ctx.translate(x, y - zz); ctx.rotate(l.t * 8); ctx.fillStyle = '#f2f2f2'; ctx.fillRect(-4, -5, 8, 9); ctx.fillStyle = '#6b3e1f'; ctx.fillRect(-4, -5, 8, 3); ctx.restore(); }
    else if (l.kind === 'coal') { ctx.fillStyle = '#1a1714'; circ(x, y - zz, 8); ctx.fill(); ctx.fillStyle = `rgba(255,${120 + Math.random() * 80 | 0},40,.9)`; circ(x + 2, y - zz - 2, 3.5); ctx.fill(); }
    else if (l.kind === 'lidl') { ctx.save(); ctx.translate(x, y - zz); ctx.rotate(Math.sin(l.t * 6) * .4); ctx.fillStyle = '#0050aa'; ctx.fillRect(-9, -12, 18, 18); ctx.fillStyle = '#ffd400'; circ(0, -3, 6); ctx.fill(); ctx.fillStyle = '#e60a14'; ctx.font = `6px ${FT}`; ctx.fillText('LIDL', -6, -1); ctx.restore(); }
  }
  // QTE falling bombs
  if (G.qte) for (const b of G.qte.bombs) if (!b.done && b.t > 0) { const p = b.t / b.T, zz = (1 - p) * 520; ctx.save(); ctx.translate(b.x, b.y - zz); ctx.fillStyle = '#3d4a2a'; rrect(-4, -12, 8, 22, 4); ctx.fill(); ctx.fillStyle = '#222'; ctx.fillRect(-6, -14, 12, 4); ctx.restore(); }
}
function drawPickups() {
  for (const p of G.pickups) {
    if (p.kind === 'lek') { const b = Math.sin(p.t * 6) * 2; shadow(p.x, p.y, 6, 2.5, .3); ctx.fillStyle = '#e8c34a'; circ(p.x, p.y - 10 + b, 5); ctx.fill(); ctx.fillStyle = '#b8902a'; circ(p.x, p.y - 10 + b, 3); ctx.fill(); continue; }
    const b = Math.sin(p.t * 4) * 3; shadow(p.x, p.y, 11, 4, .3);
    ctx.save(); ctx.translate(p.x, p.y - 14 + b);
    ctx.fillStyle = '#d99a3e'; ctx.beginPath(); ctx.arc(0, 0, 11, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#a8681e'; ctx.lineWidth = 1.5; ctx.beginPath(); for (let i = 0; i < 3; i++) ctx.arc(0, 0, 3 + i * 3, i, i + 4.5); ctx.stroke();
    ctx.fillStyle = 'rgba(255,240,200,.6)'; ctx.fillRect(-5, -6, 6, 2);
    ctx.restore();
    if (Math.floor(p.t * 3) % 2) { ctx.fillStyle = 'rgba(255,220,140,.8)'; ctx.font = `10px ${FB}`; ctx.textAlign = 'center'; ctx.fillText('BUREK', p.x, p.y - 32 + b); ctx.textAlign = 'left'; }
  }
}

// ---------- lighting ----------
function drawLighting() {
  const lw = lightCv.width, lh = lightCv.height, s = lw / W;
  const kd = typeof kedsDark === 'function' ? kedsDark() : 0; // KEDS power cut
  let dark = (MAP.theme.day ? .1 : .6) + .32 * kd;
  if (G.state === 'title') dark = .5;
  if (G.qte && (G.qte.step === 'boom')) dark = .45;
  lctx.globalCompositeOperation = 'source-over'; lctx.clearRect(0, 0, lw, lh);
  lctx.fillStyle = `rgba(6,9,26,${dark})`; lctx.fillRect(0, 0, lw, lh);
  lctx.globalCompositeOperation = 'destination-out';
  const L = (x, y, r, a) => {
    const sx = ((x - cam.x) * cam.z + W / 2) * s, sy = ((y - cam.y) * cam.z + H / 2) * s, sr = r * cam.z * s;
    if (sx < -sr || sy < -sr || sx > lw + sr || sy > lh + sr) return;
    lctx.globalAlpha = Math.min(1, a); lctx.drawImage(lightBlob(), sx - sr, sy - sr, sr * 2, sr * 2); lctx.globalAlpha = 1;
  };
  if (kd < .5) lightsFor(L); else for (const lm of landmarks) if (lm.kind !== 'label' && Math.random() < .02) L(lm.x, lm.y, 200, .3);
  if (G.state !== 'title') L(P.x, P.y - 10, kd > .5 ? 190 : 280, .8);
  for (let i = Math.max(0, G.lights.length - 24); i < G.lights.length; i++) { const l = G.lights[i]; L(l.x, l.y, l.r, l.a * clamp(l.life / l.max * 1.5, 0, 1)); }
  let fl = 0; for (const p of G.parts) if (((p.k === 'fire' && Math.random() < .25) || (p.k === 'mega' && p.fire && Math.random() < .08)) && fl++ < 16) L(p.x, p.y, p.s * 5, .5);
  for (const f of G.fx) if (f.t === 'wreck') L(f.x, f.y, 180, .6);
  if (G.boss && G.boss.phase === 3 && G.state === 'boss') L(G.boss.x, G.boss.y - 40, 200, .5);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(lightCv, 0, 0, cv.width, cv.height);
  // warm lamp halos
  ctx.setTransform(DPR * cam.z, 0, 0, DPR * cam.z, DPR * (W / 2 - cam.x * cam.z), DPR * (H / 2 - cam.y * cam.z));
  ctx.globalCompositeOperation = 'lighter';
  const hs = haloSprite(); if (kd < .5 && !MAP.theme.day) for (const l of lamps) { const x = l.x + 11, y = l.y - 66; if (Math.abs(x - cam.x) > W / cam.z || Math.abs(y - cam.y) > H / cam.z) continue; ctx.drawImage(hs, x - 26, y - 26, 52, 52); }
  ctx.globalCompositeOperation = 'source-over';
}

// ---------- world draw ----------
function render() {
  { const want = Math.min(1.5, Math.ceil(DPR * baseZoom() * 2) / 2); if (want !== sprScale) { sprScale = want; resetSprites(); } }
  sprBudget = 3;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#07080c'; ctx.fillRect(0, 0, cv.width, cv.height);
  const sh = G.shake * G.shake * 22, shx = rnd(-sh, sh), shy = rnd(-sh, sh);
  const z = cam.z, cx = cam.x + shx / z, cy = cam.y + shy / z;
  ctx.setTransform(DPR * z, 0, 0, DPR * z, DPR * (W / 2 - cx * z), DPR * (H / 2 - cy * z));
  const vx0 = cx - W / 2 / z - 60, vy0 = cy - H / 2 / z - 60, vx1 = cx + W / 2 / z + 60, vy1 = cy + H / 2 / z + 220;
  drawGround(vx0, vy0, vx1, vy1);
  riverShimmer(vx0, vy0, vx1, vy1);
  drawParts('ground');
  drawGroundFx(); drawCones(); drawSmogs(); drawWedding(); drawCrate();
  for (const sh of shops) if (sh.door.x > vx0 - 60 && sh.door.x < vx1 + 60 && sh.door.y > vy0 - 60 && sh.door.y < vy1 + 60) drawTerrace(sh);
  // sorted drawables
  const list = [];
  const inView = (x, y, m = 120) => x > vx0 - m && x < vx1 + m && y > vy0 - m && y < vy1 + m;
  for (const b of visibleBuildings(vx0, vy0, vx1, vy1)) list.push([b.bb[3] - 4, 0, b]);
  for (const t of trees) if (inView(t.x, t.y)) list.push([t.y, 1, t]);
  for (const l of lamps) if (inView(l.x, l.y)) list.push([l.y, 3, l]);
  for (const c of chimneys) if (inView(c.x, c.y, c.h + 100)) list.push([c.y, 4, c]);
  for (const f of flags) if (inView(f.x, f.y, 200)) list.push([f.y, 9, f]);
  for (const L of landmarks) if (L.kind !== 'label' && L.kind !== 'square' && L.kind !== 'bridge' && inView(L.x, L.y, 300)) list.push([L.y, 10, L]);
  for (const e of G.enemies) if (inView(e.x, e.y)) list.push([e.y, 6, e]);
  if (G.state !== 'title') list.push([P.y, 7, P]);
  if (G.boss) list.push([G.boss.y, 8, G.boss]);
  list.sort((a, b) => a[0] - b[0]);
  drawPickups();
  for (const [, k, o] of list) {
    switch (k) {
      case 0: drawBldCached(o); break; case 1: drawTreeCached(o); break;
      case 3: drawLamp(o); break; case 4: drawChimneyTower(o); break; case 9: drawFlagPole(o); break; case 10: drawLandmark(o); break; case 6: drawZombie(o); break;
      case 7: drawFlamur(); break; case 8: drawBoss(o); break;
    }
  }
  // x-ray silhouettes when hidden behind buildings
  if (G.state !== 'title' && P.alive) { ctx.globalAlpha = .28; drawFlamur(); ctx.globalAlpha = 1; }
  if (P.bubble && G.state !== 'title') drawBubble(P.x, P.y - 62, P.bubble.text);
  drawConvoys(); drawAlly();
  drawParts('air'); drawAirFx();
  // airstrike jets + bombs
  for (const s of G.strikes) {
    if (s.t < -.6) continue;
    const off = [[0, 0], [-120, -110], [-120, 110]];
    off.forEach(([back, lat], i) => { const d = s.spd * s.t + back; const x = s.start.x + s.dx * d - s.dy * lat, y = s.start.y + s.dy * d + s.dx * lat; if (inView(x, y, 400)) drawStrikeJet(x, y, s.a, 1.6, i === 2 ? 'so' : 'il'); });
    for (const d of s.drops) if (d.rel && !d.done) { const p = (s.t - d.tt) / .45, zz = (1 - p) * 260; ctx.fillStyle = `rgba(0,0,0,${.2 + p * .3})`; ctx.beginPath(); ctx.ellipse(d.x, d.y, 4 + p * 6, 3 + p * 3, 0, 0, TAU); ctx.fill(); ctx.save(); ctx.translate(d.x, d.y - zz); ctx.fillStyle = '#3d4a2a'; rrect(-3, -9, 6, 16, 3); ctx.fill(); ctx.restore(); }
  }
  if (G.qte) for (const j of G.qte.jets) drawJet(j.x, j.y, j.a, G.qte.step === 'mash' || G.qte.step === 'boom' ? 2.3 : 1.9, G.qte.step === 'mash' ? 160 : 300);
  if (G.qte && G.qte.jacket) drawJacket(G.qte.jacket);
  // floaters
  ctx.textAlign = 'center';
  for (const f of G.floaters) { const a = clamp(f.life / f.max * 2, 0, 1); ctx.globalAlpha = a; ctx.font = `${f.size}px ${FT}`; ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillText(f.text, f.x + 1.5, f.y + 1.5); ctx.fillStyle = f.col; ctx.fillText(f.text, f.x, f.y); }
  ctx.globalAlpha = 1; ctx.textAlign = 'left';
  drawLighting();
  // QTE world-space UI (reticle, laser, timing ring)
  ctx.setTransform(DPR * z, 0, 0, DPR * z, DPR * (W / 2 - cx * z), DPR * (H / 2 - cy * z));
  if (G.qte) drawQTEWorld();
  if (typeof drawDevWorld === 'function') drawDevWorld();
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (G.flash > 0) { ctx.fillStyle = `rgba(${G.flashCol},${Math.min(1, G.flash)})`; ctx.fillRect(0, 0, W, H); }
  drawHUD();
}
function drawJacket(j) {
  ctx.save(); ctx.translate(j.x, j.y - j.z); ctx.rotate(Math.sin(j.t * 2.2) * .5); ctx.scale(2, 2);
  ctx.fillStyle = '#1f1916'; ctx.beginPath(); ctx.moveTo(-10, -8); ctx.lineTo(10, -8); ctx.lineTo(14, 2); ctx.lineTo(8, 8); ctx.lineTo(-8, 8); ctx.lineTo(-14, 2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(176,132,64,.6)'; for (let i = -8; i < 9; i += 4) for (let k = -5; k < 6; k += 4) ctx.fillRect(i, k, .8, 2);
  ctx.restore();
  if (j.z <= 0) { ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.font = `12px ${FB}`; ctx.textAlign = 'center'; ctx.fillText('100% genuine Fendi. (Probably.)', j.x, j.y + 30); ctx.textAlign = 'left'; }
}

// =====================================================================
//  HUD
// =====================================================================
function txt(s, x, y, size, col, align = 'left', font = FT, stroke) {
  ctx.font = `${size}px ${font}`; ctx.textAlign = align;
  if (stroke) { ctx.lineWidth = stroke; ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.lineJoin = 'round'; ctx.strokeText(s, x, y); }
  ctx.fillStyle = col; ctx.fillText(s, x, y); ctx.textAlign = 'left';
}
function bar(x, y, w, h, v, col, bg = 'rgba(0,0,0,.6)') { ctx.fillStyle = bg; ctx.fillRect(x, y, w, h); ctx.fillStyle = col; ctx.fillRect(x + 1, y + 1, (w - 2) * clamp(v, 0, 1), h - 2); }
function drawHUD() {
  const small = W < 640;
  // letterbox
  if (G.letter > 0) { const h = H * .11 * easeOut(G.letter); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, h); ctx.fillRect(0, H - h, W, h); }
  if (G.redFlash > 0) { const gr = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .3, W / 2, H / 2, Math.max(W, H) * .7); gr.addColorStop(0, 'rgba(180,0,0,0)'); gr.addColorStop(1, `rgba(180,0,0,${G.redFlash})`); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H); }
  if (G.state === 'title') return drawTitle();
  if (drawHUDX()) return;
  if (G.state === 'intro') return drawIntro();
  const playable = ['play', 'break', 'boss'].includes(G.state);
  if (playable || G.state === 'dead') {
    if (P.hp < 30 && P.alive) { const a = .25 + Math.sin(G.time * 6) * .12; const gr = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .35, W / 2, H / 2, Math.max(W, H) * .7); gr.addColorStop(0, 'rgba(120,0,0,0)'); gr.addColorStop(1, `rgba(120,0,0,${a})`); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H); }
    // player panel
    const px = 16, py = 16;
    txt('FLAMUR BEQIRI XHOJHJ IBN DIAN', px, py + 14, small ? 15 : 18, '#f4efe4', 'left', FT, 3);
    bar(px, py + 22, small ? 170 : 240, 14, P.hp / P.max, P.hp < 30 ? '#ff3b2f' : '#d7263d');
    txt(Math.ceil(P.hp) + ' / ' + P.max, px + 6, py + 33, 12, '#fff', 'left', FB);
    const wname = P.weapon === 'gun' && P.gun ? (P.gun === 'fmj' ? 'FMJ KALASH' : 'TIRANA KALASHNIKOV') : 'SICKLE';
    txt(wname + (P.weapon === 'gun' && P.gun ? '  ' + P.ammo : ''), px, py + 56, 17, P.gun === 'fmj' && P.weapon === 'gun' ? '#ffcf4a' : '#cfd6e0', 'left', FT, 3);
    if (P.gun && P.weapon === 'gun') bar(px, py + 62, 120, 4, P.ammo / P.maxAmmo, P.gun === 'fmj' ? '#ffcf4a' : '#c9a24a');
    if (P.gun && P.weapon !== 'gun') txt((isTouch ? 'SWAP' : 'Q') + ' → ' + (P.gun === 'fmj' ? 'FMJ' : 'KALASH') + ' (' + P.ammo + ')', px, py + 74, 13, '#aaa', 'left', FB);
    if (P.charging) bar(W / 2 - 40, H / 2 + 46, 80, 6, P.charge, P.charge >= 1 ? '#ffcf4a' : '#ff9a3a');
    // where am I
    if (G.zone) { const zy = isTouch ? 176 : H - 222, fresh = G.zoneT < 3; txt(G.zone.name, 16, zy, fresh ? 24 : 16, fresh ? '#ffffff' : 'rgba(255,255,255,.7)', 'left', FT, 3); if (fresh) txt(G.zone.en, 16, zy + 16, 12, '#ccc', 'left', FB, 3); }
    // killstreaks
    drawStreaks(small);
    // wave / boss info
    if (G.state === 'boss' && G.boss) {
      const B = G.boss, w = Math.min(560, W - 40), x = (W - w) / 2, y = small ? 96 : 22;
      txt(BOSS_DEFS[B.type].name, W / 2, y, small ? 20 : 26, '#ffe08a', 'center', FT, 4);
      bar(x, y + 8, w, 14, B.hp / B.max, B.phase === 3 ? '#ff3b2f' : B.phase === 2 ? '#ff8a2a' : '#e0b030');
      for (const f of [.66, .33]) { ctx.fillStyle = 'rgba(0,0,0,.8)'; ctx.fillRect(x + w * f, y + 8, 2, 14); }
      txt(BOSS_DEFS[B.type].phases[B.phase - 1], W / 2, y + 38, 14, '#ddd', 'center', FT, 3);
    } else if (G.state === 'play' && G.ws) {
      const left = Math.max(0, G.ws.dur - G.ws.t), mm = Math.floor(left / 60), ss = Math.floor(left % 60), urgent = left < 10;
      txt(curWave(G.wave).name + ' — ' + curWave(G.wave).sub, W / 2, small ? 108 : 30, small ? 18 : 24, '#f4efe4', 'center', FT, 4);
      txt('SURVIVE  ' + mm + ':' + String(ss).padStart(2, '0'), W / 2, small ? 132 : 58, urgent ? 26 : 20, urgent && Math.floor(G.time * 4) % 2 ? '#ff3b2f' : '#ffe08a', 'center', FT, 4);
      bar(W / 2 - 110, small ? 140 : 66, 220, 5, G.ws.t / G.ws.dur, '#ff9a3a');
    } else if (G.state === 'break') txt('NEXT WAVE IN ' + Math.ceil(G.breakT), W / 2, small ? 108 : 30, small ? 20 : 26, '#ffe08a', 'center', FT, 4);
    // combo
    if (G.combo >= 3) {
      const words = ['', 'NICE', 'BRUTAL', 'SAVAGE', 'BALKAN', 'MASSACRE!'];
      const tier = Math.min(5, Math.floor(G.combo / 8) + 1), x = W - (small ? 70 : 110), y = small ? 190 : 210;
      txt('x' + G.combo, x, y, small ? 34 : 48, tier >= 4 ? '#ff3b2f' : '#ffe08a', 'center', FT, 5);
      txt(words[tier], x, y + 20, 16, '#fff', 'center', FT, 3);
      bar(x - 40, y + 26, 80, 3, G.comboT / 2.2, '#ffe08a');
    }
    if (isTouch) txt('SCORE ' + G.score.toLocaleString(), 16, 152, 15, '#ddd', 'left', FT, 3); else txt('SCORE ' + G.score.toLocaleString(), W - 16, small ? H - 20 : 196, 16, '#ddd', 'right', FT, 3);
    drawMinimap(small);
    if (G.targeting) txt('CARPET BOMB INBOUND', W / 2, H - 120, 18, '#ff8a6a', 'center', FT, 4);
  }
  // banner
  if (G.banner && G.banner.title !== undefined) {
    const b = G.banner, a = Math.min(1, b.t * 4, (b.dur - b.t) * 3), y = H * .32;
    ctx.globalAlpha = clamp(a, 0, 1);
    const sc = 1 + Math.max(0, .3 - b.t) * 1.5;
    ctx.save(); ctx.translate(W / 2, y); ctx.scale(sc, sc);
    if (b.title) { ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(-W, -46, W * 2, 76); txt(b.title, 0, 0, small ? 44 : 64, '#e8382a', 'center', FT, 6); }
    if (b.sub) txt(b.sub, 0, 24, small ? 15 : 20, '#f4efe4', 'center', FT, 4);
    ctx.restore(); ctx.globalAlpha = 1;
  }
  // subtitles
  if (G.sub) {
    const s = G.sub, a = clamp(Math.min(s.t * 5, (s.dur - s.t) * 4), 0, 1), ex = s.tr ? 20 : 0, y = H - (G.letter > .5 ? H * .055 : (isTouch ? 300 : 70)) - ex;
    ctx.globalAlpha = a;
    ctx.font = `700 ${small ? 14 : 17}px ${FB}`; const line = s.text; let tw = ctx.measureText(line).width + 40;
    if (s.tr) { ctx.font = `italic 400 ${small ? 12 : 14}px ${FB}`; tw = Math.max(tw, ctx.measureText(s.tr).width + 40); }
    tw = Math.min(W - 40, tw);
    ctx.fillStyle = 'rgba(0,0,0,.65)'; rrect(W / 2 - tw / 2, y - 40, tw, 48 + ex, 8); ctx.fill();
    if (s.tr) { ctx.font = `italic 400 ${small ? 12 : 14}px ${FB}`; ctx.fillStyle = '#b9c2cc'; ctx.textAlign = 'center'; ctx.fillText(s.tr, W / 2, y + 16, W - 60); ctx.textAlign = 'left'; }
    const col = s.who === 'BOSS' || BOSSNAMES.includes(s.who) ? '#ffcf4a' : s.who === 'FLAMUR' ? '#9fd3ff' : '#9cff8a';
    txt(s.who === 'BOSS' ? 'THE BODYBUILDER' : s.who === 'FLAMUR' ? 'FLAMUR  (GEGËRISHT)' : s.who, W / 2, y - 22, 14, col, 'center', FT);
    ctx.font = `700 ${small ? 14 : 17}px ${FB}`; ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(line, W / 2, y - 2, W - 60); ctx.textAlign = 'left';
    ctx.globalAlpha = 1;
  }
  if (G.state === 'bossIntro') txt(isTouch ? 'TAP TO CONTINUE' : 'CLICK / ENTER TO CONTINUE', W - 20, H - 14, 13, 'rgba(255,255,255,.6)', 'right', FB);
  if (G.state === 'qte') drawQTEScreen();
  if (G.state === 'dead') {
    ctx.fillStyle = `rgba(60,0,0,${Math.min(.65, G.stateT)})`; ctx.fillRect(0, 0, W, H);
    txt(G.bandDead ? 'MUZIKA U NDAL' : 'FLAMUR HAS FALLEN', W / 2, H / 2 - 10, small ? 46 : 80, '#e8382a', 'center', FT, 6);
    txt(G.bandDead ? 'The band went silent. The wedding is over.' : G.mode === 'endless' ? 'You reached wave ' + (G.wave + 1) + '.  Best: wave ' + ((store('endless') || {}).wave || 0) : G.checkpoint === 'boss' && G.boss ? BOSS_DEFS[G.boss.type].name + ' stands over your body.' : 'The undead feast on ' + MAP.name + '.', W / 2, H / 2 + 26, 18, '#ddd', 'center', FB, 3);
    if (G.stateT > 1.5) txt((isTouch ? 'TAP' : 'CLICK OR PRESS ANY KEY') + ' TO ' + (G.mode === 'endless' ? 'START AGAIN' : 'RETRY ' + (G.checkpoint === 'boss' ? 'THE BOSS' : curWave(G.checkpoint).name)) + (isTouch ? '' : '  •  ESC FOR THE MENU'), W / 2, H / 2 + 70, 20, '#fff', 'center', FT, 3);
  }
  if (G.state === 'victory') drawVictory();
  if (G.paused) { ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, 0, W, H); txt('PAUSED', W / 2, H / 2, 72, '#fff', 'center', FT, 6); txt((isTouch ? 'TAP' : 'CLICK') + ' TO RESUME  •  M TO MUTE', W / 2, H / 2 + 36, 18, '#ccc', 'center', FT); }
  if (G.volT && (G.volT.t -= 1 / 60) > 0) { ctx.fillStyle = 'rgba(0,0,0,.6)'; rrect(W / 2 - 110, H / 2 - 24, 220, 48, 8); ctx.fill(); txt('MUSIC ' + Math.round(MUS.level * 100) + '%', W / 2, H / 2 + 8, 24, '#ffe08a', 'center', FT); }
  if (playable) drawExploreHUD();
  drawShop();
  if (isTouch && (playable || G.state === 'qte') && !G.shopOpen) drawTouch();
}
function drawStreaks(small) {
  const tiers = [['TIRANA KALASHNIKOV', 8, 'k'], ['FMJ UPGRADE', 18, 'f'], ['CARPET BOMB', 30, 'b']];
  if (isTouch) {
    txt('KILLSTREAK ' + G.streak, 16, 132, 16, '#ffe08a', 'left', FT, 3);
    return;
  }
  const x = 16, y = H - 118;
  txt('KILLSTREAK  ' + G.streak, x, y - 6, 20, '#ffe08a', 'left', FT, 3);
  tiers.forEach(([n, need, k], i) => {
    const yy = y + i * 30, ready = G.charges[k] > 0, got = G.cyc[k];
    ctx.fillStyle = ready ? `rgba(255,${180 + Math.sin(G.time * 8) * 40},60,.9)` : 'rgba(0,0,0,.55)'; rrect(x, yy, 230, 24, 5); ctx.fill();
    ctx.fillStyle = ready ? '#1b1206' : '#fff'; ctx.font = `14px ${FT}`; ctx.fillText((i + 1) + '  ' + n + (G.charges[k] > 1 ? '  x' + G.charges[k] : ''), x + 8, yy + 17);
    if (!ready) { bar(x + 160, yy + 9, 62, 6, got ? 1 : G.streak / need, got ? '#666' : '#ffb347'); txt(got ? 'USED' : need + '', x + 191, yy + 8, 9, '#ccc', 'center', FB); }
    else txt('READY', x + 222, yy + 17, 14, '#1b1206', 'right', FT);
  });
}
function drawMinimap(small) {
  if (small && isTouch) return;
  const mw = small ? 110 : 170, mh = mw * WH / WW, x = W - mw - 16, y = 16, s = mw / WW;
  ctx.fillStyle = 'rgba(10,14,12,.75)'; ctx.fillRect(x - 2, y - 2, mw + 4, mh + 4);
  if (minimapCv) ctx.drawImage(minimapCv, x, y, mw, mh);
  drawMinimapX(x, y, s);
  ctx.fillStyle = '#ff3b2f'; for (const e of G.enemies) ctx.fillRect(x + e.x * s - 1, y + e.y * s - 1, 2, 2);
  if (G.boss && (G.state === 'boss')) { ctx.fillStyle = '#ffcf4a'; circ(x + G.boss.x * s, y + G.boss.y * s, 4); ctx.fill(); }
  ctx.fillStyle = '#fff'; circ(x + P.x * s, y + P.y * s, 3); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 1; const hw = W / 2 / cam.z, hh = H / 2 / cam.z; ctx.strokeRect(x + (cam.x - hw) * s, y + (cam.y - hh) * s, hw * 2 * s, hh * 2 * s);
  txt('▲ VERI   ' + MAP.name.toUpperCase(), x + mw, y + mh + 14, 11, '#999', 'right', FB);
}
function drawTouch() {
  if (stick.id !== null) { ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = 3; circ(stick.x0, stick.y0, 55); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.35)'; const dx = stick.x - stick.x0, dy = stick.y - stick.y0, d = Math.hypot(dx, dy), m = Math.min(d, 55); circ(stick.x0 + (d ? dx / d * m : 0), stick.y0 + (d ? dy / d * m : 0), 24); ctx.fill(); }
  else if (G.state !== 'qte') txt('DRAG HERE TO MOVE', 30, H - 30, 13, 'rgba(255,255,255,.35)', 'left', FB);
  for (const b of touchButtons()) {
    let on = tstate[b.id], col = 'rgba(255,255,255,.16)';
    if (b.streak !== undefined) { const k = ['k', 'f', 'd', 'b', 'a'][b.streak]; if (G.charges[k] > 0) col = `rgba(255,${170 + Math.sin(G.time * 8) * 40},60,.75)`; else col = 'rgba(0,0,0,.35)'; }
    if (b.id === 'act') col = `rgba(255,80,50,${.45 + Math.sin(G.time * 10) * .15})`;
    ctx.fillStyle = on ? 'rgba(255,255,255,.4)' : col; circ(b.x, b.y, b.r); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2; ctx.stroke();
    txt(b.label, b.x, b.y + 6, b.r > 40 ? 20 : 15, '#fff', 'center', FT);
  }
}
function drawTitle() {
  const g2 = ctx.createLinearGradient(0, 0, 0, H); g2.addColorStop(0, 'rgba(5,5,10,.55)'); g2.addColorStop(.5, 'rgba(5,5,10,.25)'); g2.addColorStop(1, 'rgba(5,5,10,.85)');
  ctx.fillStyle = g2; ctx.fillRect(0, 0, W, H);
  const small = W < 640, big = small ? 64 : Math.min(150, W / 7);
  const jit = () => rnd(-1.5, 1.5) * (Math.random() < .08 ? 4 : 0);
  ctx.save(); ctx.translate(W / 2 + jit(), H * .34);
  txt('MITROVICE', 0, 0, big, '#f4efe4', 'center', FT, 8);
  txt('MASSACRE', 0, big * .86, big, '#d7263d', 'center', FT, 8);
  ctx.restore();
  txt('ONE NEIGHBOURHOOD.  THREE WAVES.  ONE BODYBUILDER.', W / 2, H * .34 + big * 1.3, small ? 14 : 20, '#ddd', 'center', FT, 3);
  const a = .5 + Math.sin(G.time * 4) * .5;
  ctx.globalAlpha = .4 + a * .6; txt(isTouch ? 'TAP TO START' : 'CLICK OR PRESS ANY KEY', W / 2, H * .72, small ? 24 : 32, '#ffe08a', 'center', FT, 4); ctx.globalAlpha = 1;
  const ctl = isTouch || small ? ['LEFT STICK move • SLASH combo • HEAVY hold to charge', 'ROLL dodge • 1 / 2 / 3 killstreaks'] : ['WASD move   •   MOUSE aim   •   LMB slash combo (fire with a gun)   •   RMB hold heavy attack', 'SPACE / SHIFT dodge roll   •   1  Kalashnikov   •   2  FMJ upgrade   •   3  carpet bomb   •   Q swap   •   P pause   •   M mute   •   V voices'];
  ctl.forEach((l, i) => txt(l, W / 2, H * .82 + i * 22, small ? 12 : 14, '#bbb', 'center', FB, 3));
  txt('A work of fiction. All characters are made up.', W / 2, H - 16, 11, '#777', 'center', FB);
}
function drawIntro() {
  ctx.fillStyle = `rgba(0,0,0,${Math.max(0, .85 - G.stateT * .08)})`; ctx.fillRect(0, 0, W, H);
  const lines = ['MITROVICA.  03:12 AM.', 'The dead are walking down Flamur\'s street.', 'His neighbours are gone. The burek shop is still open.', 'He takes his grandfather\'s sickle off the wall.'];
  const small = W < 640;
  lines.forEach((l, i) => { const a = clamp((G.stateT - i * 1.2) * 1.5, 0, 1); ctx.globalAlpha = a; txt(l, W / 2, H * .38 + i * (small ? 30 : 40), i === 0 ? (small ? 26 : 36) : (small ? 15 : 22), i === 0 ? '#d7263d' : '#eee', 'center', i === 0 ? FT : FB, 3); });
  ctx.globalAlpha = 1;
  txt(isTouch ? 'TAP TO SKIP' : 'CLICK / ENTER TO SKIP', W - 20, H - 16, 13, 'rgba(255,255,255,.5)', 'right', FB);
}
function drawVictory() {
  const a = Math.min(1, G.stateT * .8); const small = W < 640;
  ctx.fillStyle = `rgba(5,5,10,${a * .78})`; ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = a;
  txt('VICTORY', W / 2, H * .2, small ? 64 : 110, '#ffcf4a', 'center', FT, 7);
  txt('MITROVICE IS SAFE — FOR NOW', W / 2, H * .2 + 34, small ? 16 : 22, '#f4efe4', 'center', FT, 3);
  const t = G.runT, mm = Math.floor(t / 60), ss = Math.floor(t % 60);
  const stats = [['TIME', mm + ':' + String(ss).padStart(2, '0')], ['UNDEAD SLAIN', G.kills], ['BEST KILLSTREAK', G.bestStreak], ['MAX COMBO', 'x' + G.maxCombo], ['AIRSTRIKE RANK', G.qteRank + '  (' + G.qteScore + ' pts)'], ['FINISHER ATTEMPTS', G.qteAttempts + 1], ['DEATHS', G.deaths], ['FINAL SCORE', G.score.toLocaleString()]];
  const bw = Math.min(460, W - 40), bx = W / 2 - bw / 2, by = H * .3;
  ctx.fillStyle = 'rgba(0,0,0,.5)'; rrect(bx, by, bw, stats.length * 30 + 20, 10); ctx.fill();
  stats.forEach(([k, v], i) => { txt(k, bx + 20, by + 34 + i * 30, 20, '#bbb', 'left', FT); txt(String(v), bx + bw - 20, by + 34 + i * 30, 22, i === stats.length - 1 ? '#ffcf4a' : '#fff', 'right', FT); });
  const cy = by + stats.length * 30 + 60;
  const credits = ['STARRING  FLAMUR BEQIRI XHOJHJ IBN DIAN', 'AND  THE BODYBUILDER (AND HIS JACKET)', 'AIR SUPPORT  EAGLE FLIGHT  •  SOMALILAND AIR WING', 'CATERING  BUREKTORE 24H'];
  credits.forEach((c, i) => txt(c, W / 2, cy + i * 22, 14, '#999', 'center', FB));
  if (G.stateT > 1.5) { ctx.globalAlpha = .5 + Math.sin(G.time * 4) * .5; txt(isTouch ? 'TAP TO PLAY AGAIN' : 'CLICK TO PLAY AGAIN', W / 2, H - 40, 24, '#ffe08a', 'center', FT, 3); }
  ctx.globalAlpha = 1;
}

// ---------- QTE overlay ----------
function drawQTEWorld() {
  const q = G.qte, B = G.boss;
  if (q.step === 'paint') {
    const p = q.paint, on = p.on;
    ctx.strokeStyle = on ? 'rgba(255,40,40,.9)' : 'rgba(255,40,40,.4)'; ctx.lineWidth = on ? 2.5 : 1.2;
    const top = cam.y - H / 2 / cam.z - 50;
    ctx.beginPath(); ctx.moveTo(p.x - 300, top); ctx.lineTo(p.x, p.y); ctx.stroke();
    if (inp.action && on) { ctx.strokeStyle = 'rgba(255,120,120,.5)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(p.x - 300, top); ctx.lineTo(p.x, p.y); ctx.stroke(); }
    ctx.strokeStyle = on ? '#ff3b2f' : '#ffb0a0'; ctx.lineWidth = 2;
    circ(p.x, p.y, 18); ctx.stroke(); circ(p.x, p.y, 4); ctx.stroke();
    for (const a of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) { ctx.beginPath(); ctx.moveTo(p.x + Math.cos(a) * 12, p.y + Math.sin(a) * 12); ctx.lineTo(p.x + Math.cos(a) * 28, p.y + Math.sin(a) * 28); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.setLineDash([4, 4]); circ(B.x + Math.sin(q.t * 3) * 10, B.y - 40, 42); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = '#ff3b2f'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(p.x, p.y, 26, -Math.PI / 2, -Math.PI / 2 + TAU * p.m); ctx.stroke();
  }
  if (q.step === 'time' && q.t >= .6) {
    const tm = q.time; const x = B.x, y = B.y - 40;
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 3; circ(x, y, 52); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 16; circ(x, y, 52); ctx.stroke();
    if (tm.gap <= 0 && tm.n < 3) { const D = [1.3, 1.1, .95][tm.n], r = 180 * (1 - tm.t / D) + 20; ctx.strokeStyle = Math.abs(r - 52) < 8 ? '#7dff6a' : '#ff9a3a'; ctx.lineWidth = 5; circ(x, y, Math.max(1, r)); ctx.stroke(); }
    for (let i = 0; i < 3; i++) { ctx.fillStyle = i < tm.n ? '#7dff6a' : 'rgba(255,255,255,.3)'; circ(x - 24 + i * 24, y + 80, 7); ctx.fill(); }
  }
}
function keyCap(x, y, label, state, size = 54) {
  const col = state === 'done' ? '#3cb043' : state === 'cur' ? '#ffcf4a' : 'rgba(255,255,255,.18)';
  ctx.fillStyle = 'rgba(0,0,0,.6)'; rrect(x - size / 2, y - size / 2 + 4, size, size, 8); ctx.fill();
  ctx.fillStyle = col; rrect(x - size / 2, y - size / 2, size, size, 8); ctx.fill();
  txt(label, x, y + size * .2, size * .62, state === 'cur' ? '#1b1206' : '#fff', 'center', FT);
}
function drawQTEScreen() {
  const q = G.qte; if (!q) return; const small = W < 640, cy = isTouch ? H * .44 : H * .72;
  const prompt = (t, sub) => { txt(t, W / 2, cy - 54, small ? 28 : 40, '#fff', 'center', FT, 5); if (sub) txt(sub, W / 2, cy - 26, small ? 13 : 16, '#ddd', 'center', FB, 3); };
  const act = isTouch ? 'ACTION' : 'SPACE';
  if (q.step === 'arrive') { const a = Math.min(1, q.t); ctx.globalAlpha = a; txt('ISRAELI AIR FORCE — EAGLE FLIGHT', W / 2, H * .2, small ? 22 : 34, '#9cc8ff', 'center', FT, 4); txt('INBOUND ON MITROVICE', W / 2, H * .2 + 28, small ? 14 : 18, '#fff', 'center', FT, 3); ctx.globalAlpha = 1; }
  if (q.step === 'paint') {
    prompt('HOLD [' + act + '] ON TARGET', isTouch ? 'The laser locks on by itself — just hold ACTION' : 'Keep the laser near him and hold SPACE');
    const w = Math.min(360, W - 60); bar(W / 2 - w / 2, cy - 10, w, 14, q.paint.m, q.paint.on ? '#ff3b2f' : '#aa5a50');
    txt('LOCK ' + Math.floor(q.paint.m * 100) + '%   •   ' + Math.max(0, 14 - q.t).toFixed(1) + 's', W / 2, cy + 24, 15, '#ccc', 'center', FB, 3);
  }
  if (q.step === 'seq') {
    prompt('INPUT RELEASE CODES', isTouch ? 'Tap ACTION for each code' : 'Press each key — a wrong key just costs points');
    const s = q.seq, n = s.keys.length, sp = small ? 58 : 72, sz = small ? 48 : 60;
    for (let i = 0; i < n; i++) {
      const x = W / 2 + (i - (n - 1) / 2) * sp, y = cy + 20, st = i < s.i ? 'done' : i === s.i ? 'cur' : 'todo';
      keyCap(x, y + (st === 'cur' ? Math.sin(G.time * 20) * 2 : 0), qteDirName(s.keys[i]), st, sz);
      if (st === 'cur' && q.t >= .6) { const lim = 1.45 - s.i * .1; ctx.strokeStyle = '#ffcf4a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, sz * .7, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - s.t / lim)); ctx.stroke(); }
    }
  }
  if (q.step === 'time') prompt('PRESS [' + act + '] WHEN THE RINGS MEET', 'Release bay ' + Math.min(3, q.time.n + 1) + ' of 3');
  if (q.step === 'mash') {
    prompt('MASH [' + act + '] — GET CLEAR!', 'Flamur needs to be out of the blast radius before release');
    const w = Math.min(360, W - 60); bar(W / 2 - w / 2, cy - 10, w, 16, q.mash.m, q.mash.clear ? '#3cb043' : '#ffcf4a');
    keyCap(W / 2 + rnd(-3, 3), cy + 50 + rnd(-3, 3), isTouch ? 'TAP' : 'SPACE', 'cur', 70);
  }
  if (q.step === 'fail') { txt('FINISHER FAILED', W / 2, H * .4, small ? 46 : 76, '#e8382a', 'center', FT, 6); txt(q.res, W / 2, H * .4 + 32, 20, '#fff', 'center', FT, 3); }
  if (q.resT > 0 && q.step !== 'fail' && q.res) { ctx.globalAlpha = clamp(q.resT * 2, 0, 1); txt(q.res, W / 2, H * .3, small ? 34 : 54, q.res.startsWith('RANK') ? '#ffcf4a' : '#7dff6a', 'center', FT, 5); ctx.globalAlpha = 1; }
}

// =====================================================================
//  LOOP
// =====================================================================
let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, .05); last = now; G.time += dt;
  requestAnimationFrame(frame);
  try { buildInput(); update(dt); render(); } catch (e) { console.error(e); } endInput();
}
music('title');
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => {});
addEventListener('load', () => requestAnimationFrame(frame));
window.__mm = { get G() { return G; }, get P() { return P; }, startBossIntro, startQTE, cam, killEnemy, hurtBoss, worldToScreen };
