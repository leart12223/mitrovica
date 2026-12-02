'use strict';
/* =====================================================================
   CHAOS — very Kosovo things that happen while you fight
   - Birra Peja: heals, then Flamur gets tipsy and starts singing tallava
   - Korriku: July. The diaspora is home and every road is full of their cars
   - KEDS: the power goes out across the whole city
   ===================================================================== */

// ---------------------------------------------------------------------
//  shared: a path along the nearest real road
// ---------------------------------------------------------------------
function roadPathNear(tx, ty, half = 1000) {
  let best = null, bd = 1e9;
  for (const r of roadsF) {
    if (r.c > 6 || tx < r.bb[0] - 600 || tx > r.bb[2] + 600 || ty < r.bb[1] - 600 || ty > r.bb[3] + 600) continue;
    const p = r.p; for (let i = 0; i < p.length - 2; i += 2) { const d = segDist(tx, ty, p[i], p[i + 1], p[i + 2], p[i + 3]); if (d < bd) { bd = d; best = { r, i }; } }
  }
  let path;
  if (best && bd < 500) {
    const p = best.r.p, pts = []; for (let i = 0; i < p.length; i += 2) pts.push({ x: p[i], y: p[i + 1] });
    const k = best.i / 2; let s = k, len = 0; while (s > 0 && len < half) { len += Math.hypot(pts[s].x - pts[s - 1].x, pts[s].y - pts[s - 1].y); s--; }
    let e = k + 1; len = 0; while (e < pts.length - 1 && len < half) { len += Math.hypot(pts[e + 1].x - pts[e].x, pts[e + 1].y - pts[e].y); e++; }
    path = pts.slice(s, e + 1); if (Math.random() < .5) path.reverse();
  }
  if (!path || path.length < 2) { const a = rnd(TAU); path = [{ x: tx - Math.cos(a) * half, y: ty - Math.sin(a) * half }, { x: tx + Math.cos(a) * half, y: ty + Math.sin(a) * half }]; }
  const cum = [0]; for (let i = 1; i < path.length; i++) cum.push(cum[i - 1] + Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y));
  return { path, cum, total: cum[cum.length - 1] };
}
const pathPos = (pp, s) => convoyPos(pp, s);

// ---------------------------------------------------------------------
//  BIRRA PEJA
// ---------------------------------------------------------------------
const TALLAVA = [
  ['Ooo zemër, zemër, sonte s\'po fle!', 'Ooo my heart, my heart, no sleep tonight!'],
  ['Hajde, hajde, ma jep nji Peja!', 'Come on, come on, give me a Peja!'],
  ['Zombitë vallëzojnë, unë këndoj!', 'The zombies dance, and I sing!'],
  ['Oj Mitrovicë, oj Mitrovicë...', 'Oh Mitrovica, oh Mitrovica...'],
  ['Ma bjeni klarinetën, bre!', 'Hit me with the clarinet, man!'],
  ['Te dua ma shumë se burekun...', 'I love you more than burek...'],
  ['Aaaaman, aman, aman!', 'Aaaaman, aman, aman!']
];
// a little tallava phrase on a reedy synth: D Eb F# G A Bb C# D
const TALLAVA_SCALE = [293.7, 311.1, 370, 392, 440, 466.2, 554.4, 587.3];
function tallavaRiff(at = 0) {
  if (!AC) return;
  const notes = [4, 5, 4, 3, 2, 3, 2, 1, 0, 1, 2, 0];
  notes.forEach((n, i) => { const f = TALLAVA_SCALE[n] * (Math.random() < .15 ? 2 : 1); tone(f, .16, { type: 'square', vol: .045, lp: 1700, at: at + i * .13, det: rnd(-25, 25) }); tone(f / 2, .14, { type: 'sawtooth', vol: .02, lp: 600, at: at + i * .13 }); });
  for (let i = 0; i < 6; i++) { tone(70, .12, { f2: 40, vol: .12, at: at + i * .26 }); noise(.05, { f: 4000, vol: .05, at: at + i * .26 + .13 }); }
}
function drinkPeja() {
  heal(40);
  G.tipsy = Math.min(30, (G.tipsy || 0) + 15); G.tipsyN = (G.tipsyN || 0) + 1; G.singT = .6;
  noise(.25, { type: 'highpass', f: 3000, vol: .18 }); tone(520, .08, { vol: .05, at: .05 });
  floater(P.x, P.y - 60, '+40', '#ffd98a', 16, 1);
  if (G.tipsyN === 1) say('FLAMUR', 'Nji Peja e ftohtë... ah, kjo asht jeta.', 2.6, 'A cold Peja... ah, this is life.');
}
ITEMS.peja = { n: 'Birra Peja', en: '+40 health, then you get tipsy for 15 s', p: 12, use: drinkPeja };
for (const k of ['food', 'cafe', 'market', 'fuel', 'shop']) if (SHOP_STOCK[k] && !SHOP_STOCK[k].includes('peja')) SHOP_STOCK[k].push('peja');

function dropPeja(x, y, vx = 0, vy = 0) { (G.pejas = G.pejas || []).push({ x, y, z: vx || vy ? 30 : 0, vx, vy, vz: vx || vy ? 160 : 0, t: 0 }); }
function updatePeja(dt) {
  if (G.pejas) {
    for (const b of G.pejas) {
      b.t += dt;
      if (b.z > 0 || b.vz > 0) { b.x += b.vx * dt; b.y += b.vy * dt; b.vz -= 600 * dt; b.z = Math.max(0, b.z + b.vz * dt); if (b.z === 0) { b.vx = b.vy = 0; b.vz = 0; } }
      if (b.z === 0 && Math.hypot(b.x - P.x, b.y - P.y) < 30 && P.alive) { b.taken = true; drinkPeja(); }
      if (b.t > 25) b.taken = true;
    }
    G.pejas = G.pejas.filter(b => !b.taken);
  }
  if (!(G.tipsy > 0)) return;
  G.tipsy -= dt; G.singT -= dt;
  if (G.singT <= 0 && P.alive) {
    G.singT = rnd(3.2, 5);
    const [l, tr] = pick(TALLAVA); P.bubble = { text: '♪ ' + l, t: 2.4 }; G.barkT = 3;
    if (Math.random() < .5) say('FLAMUR', '♪ ' + l, 2.4, tr);
    speak(l, 'FLAMUR', false); tallavaRiff();
  }
  // nearby zombies sway to it
  if (Math.random() < .3) for (const e of G.enemies) if (!e.dead && Math.hypot(e.x - P.x, e.y - P.y) < 200) e.kx += Math.sin(G.time * 6 + e.walk) * 18;
  if (G.tipsy <= 0) { G.tipsy = 0; say('FLAMUR', 'Ok... ok. U kthjellova. Pak.', 2.2, 'Ok... ok. I\'ve sobered up. A bit.'); }
}
// aim drifts and you walk a little sideways
function tipsyInput() {
  if (!(G.tipsy > 0) || !['play', 'break', 'boss'].includes(G.state)) return;
  const k = Math.min(1, G.tipsy / 6), t = G.time;
  const sway = (Math.sin(t * 2.3) * .45 + Math.sin(t * 5.1) * .15) * k;
  const dx = inp.ax - P.x, dy = inp.ay - P.y, c = Math.cos(sway), s = Math.sin(sway);
  inp.ax = P.x + dx * c - dy * s; inp.ay = P.y + dx * s + dy * c;
  if (inp.mx || inp.my) { const w = Math.sin(t * 1.7) * .55 * k, mx = inp.mx, my = inp.my; inp.mx = mx * Math.cos(w) - my * Math.sin(w); inp.my = mx * Math.sin(w) + my * Math.cos(w); }
}
function drawPejas() {
  if (!G.pejas) return;
  for (const b of G.pejas) {
    const bob = b.z === 0 ? Math.sin(b.t * 4) * 2 : 0, y = b.y - b.z - 8 + bob;
    shadow(b.x, b.y, 7, 3, .3);
    ctx.save(); ctx.translate(b.x, y); if (b.z > 0) ctx.rotate(b.t * 12);
    ctx.fillStyle = '#5a3412'; rrect(-4, -8, 8, 16, 3); ctx.fill();
    ctx.fillRect(-1.6, -14, 3.2, 7); ctx.fillStyle = '#d8d0c0'; ctx.fillRect(-1.8, -15, 3.6, 2);
    ctx.fillStyle = '#e9e2cf'; ctx.fillRect(-4, -3, 8, 6); ctx.fillStyle = '#c8102e'; ctx.fillRect(-4, -1, 8, 2);
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(-3, -7, 1.5, 12);
    ctx.restore();
  }
}

// ---------------------------------------------------------------------
//  KORRIKU — the diaspora is home
// ---------------------------------------------------------------------
const KORRIKU_PLATES = [['D', '#1b1b1d'], ['D', '#e9e4d8'], ['CH', '#2a2f3a'], ['CH', '#8a8f98'], ['S', '#b3261e'], ['A', '#9a9da2'], ['NO', '#1f3a5a'], ['B', '#4a4a50'], ['NL', '#d8d2c4'], ['GB', '#3a5f8a'], ['F', '#2b2b2e'], ['I', '#6b1d1d']];
const KORRIKU_CITIES = { D: ['M·KS 1389', 'S·AL 912', 'F·GJ 44', 'B·KS 2008'], CH: ['ZH 912 44', 'SG 1999', 'BE 4400'], S: ['KSV 044', 'ALB 912'], A: ['W·44 KS', 'L·1912'], NO: ['KS 4444'], B: ['1-ALB-44'], NL: ['KS-91-ZH'], GB: ['LD24 KSV'], F: ['KS-912-AL'], I: ['AL 044 KS'] };
const UNCLE_LINES = [
  ['U trashe, Flamur!', "You've got fat, Flamur!"], ['A po punon diçka, a?', 'Are you working at all, eh?'], ['Kur po martohesh?', 'When are you getting married?'],
  ['N\'Gjermani e kom shpinë me tre kate!', 'In Germany I have a three-storey house!'], ['Shiko veturën! E re, me leasing!', 'Look at the car! New, on lease!'],
  ['Hajde n\'dasëm të shtunën!', 'Come to the wedding on Saturday!'], ['Shatzi, bëj nji foto me Flamurin!', 'Shatzi, take a photo with Flamur!'],
  ['Qysh i ke prindt? Ç\'ka bon baba?', 'How are your parents? What\'s your dad up to?'], ['A e din sa e kom pagu naftën n\'Serbi?', 'Do you know how much I paid for fuel in Serbia?'],
  ['Ik prej rrugës, bre! Kom ngut për qebapa!', 'Out of the road, man! I\'m in a hurry for qebapa!'], ['Euro ma shumë se lekë, a?', 'More euros than lek, eh?']
];
function startKorriku() {
  if (G.korriku) return;
  G.korriku = { t: 0, dur: 38, spawnT: 1 };
  banner('KORRIKU', 'korriku — the diaspora is home. watch the roads.', 3);
  say('FLAMUR', 'O jo... asht korrik. Erdhën gurbetqarët.', 2.6, 'Oh no... it\'s July. The diaspora has arrived.');
  for (let i = 0; i < 4; i++) korrikuHorn(i * .25);
}
function korrikuHorn(at = 0) { const f = pick([330, 392, 440, 494, 523]); tone(f, .3, { type: 'square', vol: .07, at, lp: 2200 }); tone(f * 1.26, .3, { type: 'square', vol: .05, at, lp: 2200 }); }
function updateKorriku(dt) {
  const K = G.korriku; if (!K) return;
  K.t += dt; K.spawnT -= dt;
  if (K.spawnT <= 0 && K.t < K.dur - 4) {
    K.spawnT = rnd(1.2, 2.2);
    const a = rnd(TAU), d = rnd(60, 380), pp = roadPathNear(P.x + Math.cos(a) * d, P.y + Math.sin(a) * d, 1100);
    const n = rint(2, 4), cars = [];
    for (let i = 0; i < n; i++) { const [c, col] = pick(KORRIKU_PLATES); cars.push({ off: -i * 95, plate: [c, pick(KORRIKU_CITIES[c]), col], hit: new Set(), bossHit: false, korr: true, said: false, tossed: false }); }
    G.convoys.push({ ...pp, t: 0, spd: rnd(240, 330), cars, korr: true });
    korrikuHorn();
  }
  if (Math.random() < dt * 1.4) korrikuHorn();
  // the cars bump Flamur out of the way, and the uncles lean out to talk
  for (const cv of G.convoys) if (cv.korr) for (const c of cv.cars) {
    if (c.x === undefined) continue; const s = cv.t * cv.spd + c.off; if (s < 0 || s > cv.total) continue;
    const d = Math.hypot(P.x - c.x, P.y - c.y);
    if (d < 40 && P.alive) { const a = Math.atan2(P.y - c.y, P.x - c.x); P.kx += Math.cos(a) * 520; P.ky += Math.sin(a) * 520; if (!c.bumped) { c.bumped = true; korrikuHorn(); addShake(.15); floater(P.x, P.y - 60, 'BIP BIP', '#ffd27a', 14, .7); } }
    if (!c.said && d < 220 && !G.sub && Math.random() < .02) { c.said = true; const [l, tr] = pick(UNCLE_LINES); say('XHAXHI ' + c.plate[0], l, 2.6, tr); speak(l, 'DAJA', false); c.bubble = { text: l, t: 2.6 }; }
    if (!c.tossed && d < 260 && Math.random() < .006) { c.tossed = true; const a = Math.atan2(P.y - c.y, P.x - c.x); dropPeja(c.x, c.y, Math.cos(a) * d * .9, Math.sin(a) * d * .9); }
    if (c.bubble) { c.bubble.t -= dt; if (c.bubble.t <= 0) c.bubble = null; }
  }
  if (K.t >= K.dur) { G.korriku = null; say('FLAMUR', 'Shkuen n\'Shqipëri për plazh. Më n\'fund.', 2.4, 'They\'ve gone to Albania for the beach. Finally.'); }
}
function drawKorrikuBubbles() {
  for (const cv of G.convoys) if (cv.korr) for (const c of cv.cars) if (c.bubble && c.x !== undefined) drawBubble(c.x, c.y - 56, c.bubble.text);
}

// ---------------------------------------------------------------------
//  KEDS — the power goes out
// ---------------------------------------------------------------------
function startKeds() {
  if (G.keds) return;
  // shops close to Flamur that run a generator, so they stay lit
  const gens = shops.filter(s => Math.hypot(s.door.x - P.x, s.door.y - P.y) < 1400).sort(() => Math.random() - .5).slice(0, 6).map(s => ({ x: s.door.x, y: s.door.y, ph: rnd(TAU) }));
  G.keds = { t: 0, dur: 30, gens, van: null, vanT: 3, fixed: false };
  // the transformer next to Flamur blows
  const l = lamps.reduce((b, l) => (Math.hypot(l.x - P.x, l.y - P.y) < Math.hypot(b.x - P.x, b.y - P.y) ? l : b), lamps[0] || { x: P.x + 120, y: P.y });
  sparks(l.x + 10, l.y - 66, 24, '#bfe6ff'); light(l.x, l.y - 60, 300, 1, .25); addShake(.25);
  noise(.5, { type: 'bandpass', f: 2200, q: 4, vol: .3 }); tone(220, 1.1, { type: 'sawtooth', f2: 28, vol: .16, lp: 900 }); tone(110, 1.3, { f2: 20, vol: .2, at: .1 });
  banner('KEDS', 'keds e ka qi instalimin e rrymës', 3);
  say('FLAMUR', 'KEDS e ka qi instalimin e rrymës!', 2.6, 'KEDS has wrecked the power again!');
  say('FLAMUR', 'Gjithë ' + MAP.name.split(' —')[0] + ' n\'terr... edhe zombitë po m\'shohin ma mirë se unë.', 3, 'All of ' + MAP.name.split(' —')[0] + ' in the dark... even the zombies can see better than me.');
  for (const e of G.enemies) if (!e.kedsBoost) { e.kedsBoost = true; e.spd *= 1.18; }
}
function updateKeds(dt) {
  const K = G.keds; if (!K) return;
  K.t += dt;
  for (const g of K.gens) light(g.x, g.y - 20, 210 + Math.sin(G.time * 9 + g.ph) * 20, .85, .05);
  // the KEDS van drives around "fixing" it, and bills anyone it meets
  K.vanT -= dt;
  if (!K.van && K.vanT <= 0 && !K.fixed) { const a = rnd(TAU), pp = roadPathNear(P.x + Math.cos(a) * 250, P.y + Math.sin(a) * 250, 1200); K.van = { ...pp, s: 0, spd: 210, billT: 0, hit: new Set() }; say('FLAMUR', 'Ja ku erdh KEDS-i. Me faturë, jo me rrymë.', 2.4, 'Here comes KEDS. With a bill, not with power.'); }
  const V = K.van;
  if (V) {
    V.s += V.spd * dt; V.billT -= dt; const p = pathPos(V, V.s); V.x = p.x; V.y = p.y; V.a = p.a;
    light(V.x, V.y - 30, 160, Math.sin(G.time * 14) > 0 ? .9 : .4, .05);
    for (const e of G.enemies) if (!e.dead && !V.hit.has(e) && Math.hypot(e.x - V.x, e.y - V.y) < e.r + 34) { V.hit.add(e); damageEnemy(e, 300, V.a + (Math.random() < .5 ? 1.4 : -1.4), 600, 'boom'); }
    if (P.alive && V.billT <= 0 && Math.hypot(P.x - V.x, P.y - V.y) < 46) {
      V.billT = 3; const a = Math.atan2(P.y - V.y, P.x - V.x); P.kx += Math.cos(a) * 480; P.ky += Math.sin(a) * 480;
      const bill = Math.min(G.lek || 0, Math.max(5, Math.round((G.lek || 0) * .2))); G.lek = (G.lek || 0) - bill;
      floater(P.x, P.y - 64, '−' + bill + ' LEK · FATURË', '#ffb36a', 15, 1.4); sfx('qbad');
      say('KEDS', pick(['Fatura e muajit të kaluar, zotëri.', 'Keni borxh prej 2009.', 'Rryma vjen nesër. Fatura sot.']), 2.4, pick(['Last month\'s bill, sir.', 'You\'ve owed us since 2009.', 'Power comes tomorrow. The bill comes today.']));
    }
    if (V.s > V.total) K.van = null;
  }
  if (K.t >= K.dur - 2.5 && !K.fixed) { K.fixed = true; tone(60, 2, { type: 'sawtooth', f2: 240, vol: .12, lp: 800 }); }
  if (K.t >= K.dur) {
    G.keds = null; for (const e of G.enemies) if (e.kedsBoost) { e.kedsBoost = false; e.spd /= 1.18; }
    sfx('click'); G.flash = .25; G.flashCol = '255,240,200';
    say('FLAMUR', 'U kthye rryma! Deri nesër.', 2.2, 'The power\'s back! Until tomorrow.');
  }
}
function kedsDark() { const K = G.keds; if (!K) return 0; if (K.t < .6) return K.t / .6 * (Math.random() < .5 ? 1 : .4); if (K.fixed) return Math.random() < .5 ? 1 : 0; return 1; }
function drawKedsVan() {
  const V = G.keds && G.keds.van; if (!V || V.x === undefined) return;
  shadow(V.x, V.y, 40, 16, .45);
  ctx.save(); ctx.translate(V.x, V.y - 12); ctx.rotate(V.a);
  ctx.fillStyle = '#c9c9c4'; rrect(-38, -18, 76, 36, 6); ctx.fill(); ctx.fillStyle = '#f2f2ee'; rrect(-34, -16, 62, 32, 5); ctx.fill();
  ctx.fillStyle = '#e8741e'; ctx.fillRect(-34, -16, 62, 6); ctx.fillRect(-34, 10, 62, 6);
  ctx.fillStyle = '#1e2630'; rrect(22, -14, 12, 28, 3); ctx.fill();
  ctx.strokeStyle = '#8a8a86'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-28, -8); ctx.lineTo(14, -8); ctx.moveTo(-28, 8); ctx.lineTo(14, 8); for (let i = -26; i < 14; i += 7) { ctx.moveTo(i, -8); ctx.lineTo(i, 8); } ctx.stroke();
  ctx.fillStyle = Math.sin(G.time * 14) > 0 ? '#ffb000' : '#7a4a00'; ctx.fillRect(16, -4, 6, 8);
  ctx.fillStyle = '#ffe9a8'; ctx.fillRect(36, -14, 3, 6); ctx.fillRect(36, 8, 3, 6);
  ctx.restore();
  ctx.fillStyle = '#e8741e'; ctx.font = `700 10px ${FB}`; ctx.textAlign = 'center'; ctx.fillText('KEDS', V.x, V.y - 38); ctx.textAlign = 'left';
}

// ---------------------------------------------------------------------
//  when things happen: at most one event per wave, a few seconds in
// ---------------------------------------------------------------------
function updateChaosSchedule() {
  if (!G.mode) return;
  if (G.state === 'play' && G.ws) {
    if (G.chaosWave !== G.wave) { G.chaosWave = G.wave; G.chaosRoll = rnd(8, Math.max(12, G.ws.dur * .5)); G.chaosDone = false; }
    if (!G.chaosDone && G.ws.t >= G.chaosRoll) {
      G.chaosDone = true;
      if (G.wave >= 1 && Math.random() < .55) {
        const opts = (MAP.theme.day ? ['korriku'] : ['korriku', 'keds']).filter(k => k !== G.chaosLast || MAP.theme.day);
        const k = pick(opts); G.chaosLast = k; k === 'korriku' ? startKorriku() : startKeds();
      }
    }
  }
  if (G.state === 'boss' && !G.chaosBoss && G.stateT > 25 && Math.random() < .002) { G.chaosBoss = true; startKeds(); }
}
const _killEnemyC = killEnemy;
killEnemy = function (e, src, a) { const was = e.dead; _killEnemyC(e, src, a); if (!was && e.dead && G.mode && Math.random() < .015) dropPeja(e.x, e.y); };
const _spawnEnemyC = spawnEnemy;
spawnEnemy = function (type, x, y, rise) { const e = _spawnEnemyC(type, x, y, rise); if (G.keds && e) { e.kedsBoost = true; e.spd *= 1.18; } return e; };

// ---------------------------------------------------------------------
//  hooks into the loop
// ---------------------------------------------------------------------
const _updateC = update;
update = function (rdt) {
  _updateC(rdt);
  const playable = ['play', 'break', 'boss'].includes(G.state);
  if (!playable || G.paused || G.shopOpen) return;
  const dt = rdt * (G.hitstop > 0 ? .08 : 1);
  updateChaosSchedule(); updatePeja(dt); updateKorriku(dt); updateKeds(dt);
  if (G.tipsy > 0) { const k = Math.min(1, G.tipsy / 6); cam.x += Math.sin(G.time * 1.3) * 1.1 * k; cam.y += Math.cos(G.time * 1.7) * .7 * k; }
};
const _buildInputC = buildInput;
buildInput = function () { _buildInputC(); tipsyInput(); };
const _drawConvoysC = drawConvoys;
drawConvoys = function () { drawPejas(); _drawConvoysC(); drawKedsVan(); drawKorrikuBubbles(); };

// dev panel: trigger them by hand
const _devActionsC = devActions;
devActions = function () {
  const rows = _devActionsC(), at = rows.findIndex(r => r[0] === '1–6');
  rows.splice(at, 0,
    ['P', 'drink a peja', () => { drinkPeja(); }],
    ['V', 'korriku (diaspora cars)', () => { G.korriku = null; startKorriku(); }],
    ['E', 'keds power cut', () => { G.keds = null; startKeds(); }]);
  return rows;
};
const _devKeyC = devKey;
devKey = function (k) { return { P: 'KeyP', V: 'KeyV', E: 'KeyE' }[k] || _devKeyC(k); };
