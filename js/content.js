'use strict';
/* =====================================================================
   CONTENT — chapters, modes, story, new enemies, killstreaks, bosses
   Loaded after game.js; it extends the tables and defines the hooks
   game.js calls (curWave, afterBreak, bossDefeat, updateBossX, ...).
   ===================================================================== */

// ---------------------------------------------------------------------
//  ENEMIES
// ---------------------------------------------------------------------
Object.assign(ETYPES, {
  taxi: { hp: 170, spd: 78, dmg: 26, r: 20, score: 40 },
  influencer: { hp: 34, spd: 62, dmg: 6, r: 13, score: 35 },
  roadworker: { hp: 75, spd: 55, dmg: 12, r: 15, score: 25 },
  waiter: { hp: 42, spd: 64, dmg: 9, r: 13, score: 25 },
  shepherd: { hp: 70, spd: 60, dmg: 12, r: 15, score: 30 },
  sheep: { hp: 14, spd: 170, dmg: 5, r: 10, score: 6 },
  cousin: { hp: 55, spd: 125, dmg: 9, r: 13, score: 20 },
  soot: { hp: 52, spd: 78, dmg: 11, r: 14, score: 15 },
  arber: { hp: 95, spd: 95, dmg: 14, r: 15, score: 30 }
});
const ZNAMES = { walker: 'ZOMBIE', runner: 'RUNNER', brute: 'RIOT BRUTE', spitter: 'SPITTER', bloater: 'BLOATER', taxi: 'ZOMBIE TAXI', influencer: 'INFLUENCER', roadworker: 'PUNËTORI I KOMUNËS', waiter: 'KAMARIERI', shepherd: 'BARIU', sheep: 'DELE', cousin: 'KUSHËRIRI', soot: 'NJERIU I BLOZËS', arber: 'LUFTËTARI ARBËR' };
const ZINTRO = {
  runner: 'FAST AND FRAGILE', spitter: 'SPITS ACID — SLASH IT OUT OF THE AIR', brute: 'ARMOURED — BREAK IT WITH A HEAVY ATTACK', bloater: 'EXPLODES — KEEP YOUR DISTANCE',
  taxi: 'NO METER. NO BRAKES. DODGE THE RAM.', influencer: 'FILMING — BUFFS EVERY ZOMBIE IN SHOT. KILL IT FIRST.', roadworker: 'PUTS DOWN ROADWORKS — CONES SLOW YOU DOWN',
  waiter: 'THROWS HOT MACCHIATO', shepherd: 'BRINGS HIS FLOCK', cousin: 'TRIBI\'S COUSIN. FAST. ANNOYING.', soot: 'COAL DUST WALKER FROM KOSOVA A', arber: 'SKANDERBEG\'S GHOST SOLDIER'
};
const _spawnEnemy = spawnEnemy;
spawnEnemy = function (type, x, y, rise) {
  const e = _spawnEnemy(type, x, y, rise);
  if (type === 'taxi') { e.st = 'cruise'; e.stT = rnd(1, 3); e.col = '#e8c33a'; }
  if (type === 'influencer') e.flashT = 0;
  if (type === 'roadworker') e.coneT = rnd(3, 6);
  if (type === 'waiter') e.throwT = rnd(2, 3.5);
  if (type === 'shepherd' && !rise) { for (let i = 0; i < 5; i++) { const s = _spawnEnemy('sheep', x + rnd(-40, 40), y + rnd(-40, 40)); s.herder = e; resolve(s); } }
  if (type === 'soot') e.skin = '#4a4844';
  if (type === 'arber') { e.skin = '#9fc3e6'; e.ghost = true; }
  if (type === 'cousin') e.suit = pick([['#111', '#d9c35a'], ['#1f2a6b', '#fff'], ['#6b1f1f', '#fff']]);
  // first time a type shows up: a short intro card
  if (!rise && ZINTRO[type] && G.mode && !(G.seen = G.seen || {})[type]) { G.seen[type] = true; G.tip = { title: 'NEW: ' + ZNAMES[type], sub: ZINTRO[type], t: 0 }; }
  return e;
};
// special behaviour; returns true when it handled movement itself
function specialAI(e, dt, dx, dy, d) {
  const T = e.type;
  if (G.buffT && e.buff > 0) e.buff -= dt;
  if (T === 'taxi') {
    e.stT -= dt;
    if (e.st === 'cruise') {
      if (d < 460 && e.stT <= 0 && los(e, P)) { e.st = 'aim'; e.stT = .65; e.aimA = Math.atan2(dy, dx); sfx('beep'); }
      return false;
    }
    if (e.st === 'aim') { e.vx *= .8; e.vy *= .8; e.face = e.aimA; if (e.stT <= 0) { e.st = 'ram'; e.stT = 1.1; e.hitP = false; sfx('whoosh'); } return true; }
    if (e.st === 'ram') {
      e.vx = Math.cos(e.aimA) * 560; e.vy = Math.sin(e.aimA) * 560; e.face = e.aimA;
      if (!e.hitP && d < e.r + P.r + 8) { e.hitP = true; hurtPlayer(e.dmg * (e.buff > 0 ? 1.3 : 1), e.x, e.y, 620); }
      for (const o of G.enemies) if (o !== e && !o.dead && Math.hypot(o.x - e.x, o.y - e.y) < o.r + e.r) damageEnemy(o, 40, e.aimA, 400, 'heavy');
      const hx = e.x + Math.cos(e.aimA) * (e.r + 6), hy = e.y + Math.sin(e.aimA) * (e.r + 6);
      if (fineAt(hx, hy) & 3 || e.stT <= 0) { e.st = 'cruise'; e.stT = rnd(2, 3.5); if (fineAt(hx, hy) & 1) { addShake(.2); sparks(hx, hy, 10, '#ddd'); sfx('thud'); e.stag = 1; } }
      return true;
    }
  }
  if (T === 'influencer') {
    e.flashT -= dt; if (e.flashT <= 0) { e.flashT = rnd(.6, 1.4); if (d < 700) floater(e.x + rnd(-10, 10), e.y - 50, pick(['❤', '👍', 'LIVE', '+1K']), '#ff6fa8', 13, .8); }
    for (const o of G.enemies) if (o !== e && !o.dead && o.type !== 'influencer' && Math.hypot(o.x - e.x, o.y - e.y) < 280) o.buff = .3;
    G.buffT = 1;
    if (d < 230) { const a = Math.atan2(-dy, -dx); e.vx = lerp(e.vx, Math.cos(a) * e.spd, dt * 6); e.vy = lerp(e.vy, Math.sin(a) * e.spd, dt * 6); return true; }
    if (d < 360) { e.vx *= .85; e.vy *= .85; return true; }
    return false;
  }
  if (T === 'roadworker') {
    e.coneT -= dt;
    if (e.coneT <= 0 && d < 520) { e.coneT = rnd(6, 8.5); const t = rnd(.35, .6); G.cones.push({ x: lerp(e.x, P.x, t) + rnd(-30, 30), y: lerp(e.y, P.y, t) + rnd(-30, 30), r: 58, life: 13, max: 13 }); sfx('click'); bubbleAt(e, pick(['Punime n\'rrugë!', 'Rruga mbyllet!', 'Prej 1998 jemi tu punu!'])); }
    return false;
  }
  if (T === 'waiter') {
    e.throwT -= dt;
    if (e.throwT <= 0 && d < 420 && d > 120 && los(e, P)) { e.throwT = rnd(2.6, 3.6); G.lobs.push({ kind: 'coffee', sx: e.x, sy: e.y, tx: P.x + P.kx * .2 + rnd(-20, 20), ty: P.y + rnd(-20, 20), t: 0, T: .8, h: 140 }); sfx('whoosh'); if (Math.random() < .3) bubbleAt(e, pick(['Makiato e madhe!', 'Pa sheqer?', 'Llogaria, ju lutem!'])); }
    if (d < 160) { const a = Math.atan2(-dy, -dx); e.vx = lerp(e.vx, Math.cos(a) * e.spd * .6, dt * 5); e.vy = lerp(e.vy, Math.sin(a) * e.spd * .6, dt * 5); return true; }
    return false;
  }
  if (T === 'sheep' && e.herder && !e.herder.dead && d > 320) {
    const h = e.herder, a = Math.atan2(h.y - e.y, h.x - e.x) + Math.sin(G.time * 2 + e.walk) * .8, hd = Math.hypot(h.x - e.x, h.y - e.y);
    if (hd > 50) { e.vx = lerp(e.vx, Math.cos(a) * 110, dt * 5); e.vy = lerp(e.vy, Math.sin(a) * 110, dt * 5); } else { e.vx *= .9; e.vy *= .9; }
    if (Math.random() < .004) sfx('groan');
    return true;
  }
  return false;
}
function bubbleAt(e, text) { e.bubble = { text, t: 1.8 }; }

// draw the new types (called from drawZombie)
function drawZombieX(e) {
  const T = e.type, fl = e.flash > 0, W2 = fl ? '#fff' : null;
  if (T === 'taxi') {
    const a = e.face; shadow(e.x, e.y, 34, 14, .4);
    ctx.save(); ctx.translate(e.x, e.y - 10); ctx.rotate(a);
    ctx.fillStyle = W2 || '#c9a227'; rrect(-30, -15, 60, 30, 6); ctx.fill();
    ctx.fillStyle = W2 || '#e8c33a'; rrect(-24, -13, 48, 26, 5); ctx.fill();
    ctx.fillStyle = '#1e2630'; rrect(-8, -11, 22, 22, 3); ctx.fill();
    ctx.fillStyle = e.skin; circ(2, 0, 5); ctx.fill(); ctx.fillStyle = '#ff3b26'; ctx.fillRect(4, -2, 2, 2);
    ctx.fillStyle = '#111'; ctx.fillRect(-6, -14, 12, 6); ctx.fillStyle = '#ffd84a'; ctx.font = `6px ${FT}`; ctx.fillText('TAXI', -6, -9.5);
    const on = e.st === 'aim' && Math.floor(G.time * 14) % 2;
    ctx.fillStyle = on ? '#fff' : '#ffe9a8'; ctx.fillRect(27, -12, 4, 6); ctx.fillRect(27, 6, 4, 6);
    ctx.restore();
    if (e.st === 'aim') { ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.aimA); ctx.fillStyle = 'rgba(255,240,180,.15)'; ctx.beginPath(); ctx.moveTo(30, -14); ctx.lineTo(420, -60); ctx.lineTo(420, 60); ctx.lineTo(30, 14); ctx.fill(); ctx.restore(); }
    if (e.hp < e.max) { ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(e.x - 24, e.y - 46, 48, 3); ctx.fillStyle = '#d33'; ctx.fillRect(e.x - 24, e.y - 46, 48 * Math.max(0, e.hp / e.max), 3); }
    return true;
  }
  if (T === 'sheep') {
    shadow(e.x, e.y, 12, 5, .3); const b = Math.abs(Math.sin(e.walk)) * 3, fx = Math.cos(e.face) >= 0 ? 1 : -1;
    ctx.save(); ctx.translate(e.x, e.y - b); ctx.scale(fx, 1);
    ctx.fillStyle = '#222'; ctx.fillRect(-8, -6, 3, 7); ctx.fillRect(4, -6, 3, 7);
    ctx.fillStyle = W2 || '#cfcabc'; for (const [px, py, r] of [[-6, -12, 7], [0, -14, 8], [6, -12, 7], [0, -9, 7]]) { circ(px, py, r); ctx.fill(); }
    ctx.fillStyle = W2 || '#5b6048'; circ(11, -13, 4.5); ctx.fill(); ctx.fillStyle = '#ff3b26'; ctx.fillRect(12, -15, 1.6, 1.6);
    ctx.restore(); return true;
  }
  return false;
}
// extra details painted over the regular zombie body for the humanoid new types
function drawZombieExtras(e) {
  const T = e.type, fx = Math.cos(e.face) >= 0 ? 1 : -1, s = 1;
  if (e.buff > 0 && T !== 'influencer') { ctx.strokeStyle = 'rgba(255,111,168,.55)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(e.x, e.y, e.r + 6, (e.r + 6) * .45, 0, 0, TAU); ctx.stroke(); }
  if (T === 'influencer') {
    ctx.save(); ctx.translate(e.x, e.y); ctx.scale(fx, 1);
    ctx.fillStyle = '#111'; ctx.fillRect(14, -36, 5, 9); ctx.fillStyle = Math.floor(G.time * 6) % 2 ? '#fff' : '#ffd6e8'; circ(16.5, -38, 4); ctx.fill();
    ctx.fillStyle = '#ff2d55'; ctx.fillRect(-12, -58, 18, 8); ctx.fillStyle = '#fff'; ctx.font = `7px ${FT}`; ctx.fillText('LIVE', -10, -51.5);
    ctx.restore();
    const gr = ctx.createRadialGradient(e.x, e.y - 20, 0, e.x, e.y - 20, 280); gr.addColorStop(0, 'rgba(255,111,168,.12)'); gr.addColorStop(1, 'rgba(255,111,168,0)'); ctx.fillStyle = gr; circ(e.x, e.y - 20, 280); ctx.fill();
  }
  if (T === 'roadworker') { ctx.fillStyle = '#ff7a00'; ctx.fillRect(e.x - 8, e.y - 31, 16, 7); ctx.fillStyle = '#e6ff3a'; ctx.fillRect(e.x - 8, e.y - 27, 16, 2); ctx.fillStyle = '#ffcc00'; ctx.beginPath(); ctx.arc(e.x + fx * 2, e.y - 42, 7, Math.PI, 0); ctx.fill(); ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(e.x - fx * 6, e.y - 30); ctx.lineTo(e.x - fx * 14, e.y - 4); ctx.stroke(); ctx.fillStyle = '#888'; ctx.fillRect(e.x - fx * 16 - 3, e.y - 6, 7, 6); }
  if (T === 'waiter') { ctx.fillStyle = '#fff'; ctx.fillRect(e.x - 8, e.y - 31, 16, 14); ctx.fillStyle = '#111'; ctx.fillRect(e.x - 3, e.y - 31, 6, 3); ctx.fillStyle = '#ddd'; ctx.beginPath(); ctx.ellipse(e.x + fx * 16, e.y - 30, 9, 3, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#6b3e1f'; ctx.fillRect(e.x + fx * 16 - 3, e.y - 36, 6, 6); }
  if (T === 'shepherd') { ctx.fillStyle = '#5a4630'; ctx.fillRect(e.x - 9, e.y - 32, 18, 18); ctx.fillStyle = '#f4efe4'; ctx.beginPath(); ctx.ellipse(e.x + fx, e.y - 44, 6.5, 4, 0, Math.PI, 0); ctx.fill(); ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(e.x + fx * 12, e.y - 2); ctx.lineTo(e.x + fx * 14, e.y - 50); ctx.arc(e.x + fx * 18, e.y - 50, 4, Math.PI, 0); ctx.stroke(); }
  if (T === 'cousin') { ctx.fillStyle = '#e8c34a'; ctx.beginPath(); ctx.arc(e.x, e.y - 30, 6, .3, Math.PI - .3); ctx.strokeStyle = '#e8c34a'; ctx.lineWidth = 1.2; ctx.stroke(); ctx.fillStyle = '#111'; ctx.fillRect(e.x + fx * 1, e.y - 39, 7 * fx, 2); }
  if (T === 'soot' && Math.random() < .2) part({ k: 'smoke', x: e.x + rnd(-8, 8), y: e.y - 20, vx: rnd(-10, 10), vy: -20, life: .8, s: 6, c: '30,30,30' });
  if (T === 'arber') { ctx.strokeStyle = '#d8e6f2'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(e.x + fx * 10, e.y - 4); ctx.lineTo(e.x + fx * 16, e.y - 62); ctx.stroke(); ctx.fillStyle = '#d8e6f2'; ctx.beginPath(); ctx.moveTo(e.x + fx * 16, e.y - 70); ctx.lineTo(e.x + fx * 13, e.y - 60); ctx.lineTo(e.x + fx * 19, e.y - 60); ctx.fill(); }
  if (e.bubble) { e.bubble.t -= 1 / 60; if (e.bubble.t <= 0) e.bubble = null; else drawBubble(e.x, e.y - 70, e.bubble.text); }
}
function updateCones(dt) { for (const c of G.cones) c.life -= dt; G.cones = G.cones.filter(c => c.life > 0); }
function drawCones() {
  for (const c of G.cones) {
    const a = Math.min(1, c.life);
    ctx.globalAlpha = a; ctx.fillStyle = 'rgba(255,140,0,.12)'; ctx.beginPath(); ctx.ellipse(c.x, c.y, c.r, c.r * .7, 0, 0, TAU); ctx.fill();
    for (let i = 0; i < 6; i++) { const t = i / 6 * TAU, x = c.x + Math.cos(t) * c.r * .8, y = c.y + Math.sin(t) * c.r * .55; ctx.fillStyle = '#ff6a00'; ctx.beginPath(); ctx.moveTo(x - 6, y); ctx.lineTo(x + 6, y); ctx.lineTo(x, y - 18); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(x - 3, y - 10, 6, 2.5); }
    ctx.fillStyle = '#1b1b1b'; ctx.fillRect(c.x - 22, c.y - 34, 44, 14); ctx.fillStyle = '#ffcc00'; ctx.font = `10px ${FT}`; ctx.textAlign = 'center'; ctx.fillText('PUNIME', c.x, c.y - 23); ctx.textAlign = 'left';
    ctx.globalAlpha = 1;
  }
}

// ---------------------------------------------------------------------
//  KILLSTREAKS: Diaspora Strike and Legjenda
// ---------------------------------------------------------------------
const STREAKS = [
  { key: 'k', need: 8, name: 'TIRANA KALASHNIKOV' }, { key: 'f', need: 15, name: 'FMJ UPGRADE' }, { key: 'd', need: 22, name: 'DIASPORA STRIKE' },
  { key: 'b', need: 30, name: 'CARPET BOMB' }, { key: 'a', need: 40, name: 'LEGJENDA' }
];
addKill = function () {
  G.kills++; G.streak++; G.bestStreak = Math.max(G.bestStreak, G.streak);
  for (const s of STREAKS) if (!G.cyc[s.key] && G.streak >= s.need) { G.cyc[s.key] = true; grant(s.key); }
  if (G.mode === 'endless') G.score += 5;
};
const _grant = grant;
grant = function (k) {
  if (k === 'd') { G.charges.d = Math.min(2, (G.charges.d || 0) + 1); sfx('ready'); banner('KILLSTREAK', 'DIASPORA STRIKE READY — PRESS 3', 2.4); say('KUSHËRIRI', 'Alo, Flamur! Jemi n\'autostradë, po vijmë prej Gjermanie!', 3, "Hello, Flamur! We're on the motorway, coming from Germany!"); return; }
  if (k === 'a') { G.charges.a = Math.min(1, (G.charges.a || 0) + 1); sfx('ready'); banner('KILLSTREAK', 'LEGJENDA READY — PRESS 5', 2.6); return; }
  if (k === 'b') { G.charges.b = Math.min(2, G.charges.b + 1); sfx('ready'); banner('KILLSTREAK', 'CARPET BOMB READY — PRESS 4', 2.6); say('EAGLE-2', 'Joint package is airborne. Give us a target, Flamur.'); sfx('radio'); return; }
  _grant(k);
};
updateStreakInput = function () {
  if (G.state === 'bossIntro') return;
  if (G.targeting) {
    if (inp.cancelP) { G.targeting = false; inp.heavyP = false; inp.heavy = false; return; }
    if (mouse.lp || inp.s4 || kp.Enter) { callStrike(inp.ax, inp.ay); G.targeting = false; }
    inp.attackP = false; inp.attack = false; return;
  }
  if (inp.s1 && G.charges.k > 0) { G.charges.k--; equipGun('ak'); }
  if (inp.s2 && G.charges.f > 0) { G.charges.f--; equipGun('fmj'); }
  if (inp.s3 && G.charges.d > 0) { G.charges.d--; const t = isTouch ? bestCluster() : { x: inp.ax, y: inp.ay }; callDiaspora(t.x, t.y); }
  if (inp.s4 && G.charges.b > 0) { if (isTouch) { const t = bestCluster(); callStrike(t.x, t.y); } else { G.targeting = true; sfx('beep'); } }
  if (inp.s5 && G.charges.a > 0 && !G.ally) { G.charges.a--; callLegend(); }
  if (inp.swapP && P.gun) { P.weapon = P.weapon === 'gun' ? 'sickle' : 'gun'; sfx('click'); }
};
// --- Diaspora Strike: a convoy of foreign-plated cars drives down the nearest real road
const PLATES = [['D', 'S·KS 1999', '#1b1b1d'], ['CH', 'ZH·44 077', '#e9e4d8'], ['GB', 'LD 24 TRB', '#3a5f8a'], ['A', 'W·2024·KS', '#9a9da2'], ['S', 'STK 123', '#b3261e']];
function callDiaspora(tx, ty) {
  // nearest road segment to the target
  let best = null, bd = 1e9;
  for (const r of roadsF) { if (r.c > 5 || tx < r.bb[0] - 500 || tx > r.bb[2] + 500 || ty < r.bb[1] - 500 || ty > r.bb[3] + 500) continue; const p = r.p; for (let i = 0; i < p.length - 2; i += 2) { const d = segDist(tx, ty, p[i], p[i + 1], p[i + 2], p[i + 3]); if (d < bd) { bd = d; best = { r, i }; } } }
  let path;
  if (best && bd < 450) {
    const p = best.r.p, pts = []; for (let i = 0; i < p.length; i += 2) pts.push({ x: p[i], y: p[i + 1] });
    const k = best.i / 2; let start = k, len = 0; while (start > 0 && len < 1000) { len += Math.hypot(pts[start].x - pts[start - 1].x, pts[start].y - pts[start - 1].y); start--; }
    let end = k + 1; len = 0; while (end < pts.length - 1 && len < 1000) { len += Math.hypot(pts[end + 1].x - pts[end].x, pts[end + 1].y - pts[end].y); end++; }
    path = pts.slice(start, end + 1);
    if (Math.random() < .5) path.reverse();
  }
  if (!path || path.length < 2) { const a = Math.atan2(ty - P.y, tx - P.x); path = [{ x: tx - Math.cos(a) * 900, y: ty - Math.sin(a) * 900 }, { x: tx + Math.cos(a) * 900, y: ty + Math.sin(a) * 900 }]; }
  const cum = [0]; for (let i = 1; i < path.length; i++) cum.push(cum[i - 1] + Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y));
  G.convoys.push({ path, cum, total: cum[cum.length - 1], t: -.6, spd: 640, cars: PLATES.map((pl, i) => ({ off: -i * 105, plate: pl, hit: new Set(), bossHit: false })) });
  G.streak = Math.max(0, G.streak - 0); sfx('jet'); horn(); horn(.3); horn(.55);
  say('FLAMUR', 'Erdhën gurbetqarët! Hapni rrugën!', 2.4, 'The diaspora is here! Clear the road!');
  banner('DIASPORA STRIKE', 'D · CH · GB · A · S — THEY CAME HOME FOR AUGUST', 2.2);
}
function horn(at = 0) { tone(392, .35, { type: 'square', vol: .08, at }); tone(494, .35, { type: 'square', vol: .06, at }); }
function convoyPos(cv, s) {
  s = clamp(s, 0, cv.total); let i = 1; while (i < cv.cum.length - 1 && cv.cum[i] < s) i++;
  const a = cv.path[i - 1], b = cv.path[i], seg = (cv.cum[i] - cv.cum[i - 1]) || 1, t = (s - cv.cum[i - 1]) / seg;
  return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), a: Math.atan2(b.y - a.y, b.x - a.x) };
}
function updateConvoys(dt) {
  for (const cv of G.convoys) {
    cv.t += dt; const head = cv.t * cv.spd;
    if (Math.random() < .02) horn();
    for (const c of cv.cars) {
      const s = head + c.off; if (s < 0 || s > cv.total) continue;
      const p = convoyPos(cv, s); c.x = p.x; c.y = p.y; c.a = p.a;
      for (const e of G.enemies) if (!e.dead && !c.hit.has(e) && Math.hypot(e.x - p.x, e.y - p.y) < e.r + 36) { c.hit.add(e); damageEnemy(e, 420, p.a + (Math.random() < .5 ? 1.4 : -1.4), 700, 'boom'); }
      if (G.boss && G.state === 'boss' && !c.bossHit && Math.hypot(G.boss.x - p.x, G.boss.y - p.y) < G.boss.r + 40) { c.bossHit = true; hurtBoss(90); }
      if (Math.random() < .25) part({ k: 'debris', x: p.x, y: p.y, z: 30, vx: rnd(-90, 90), vy: rnd(-90, 90), vz: rnd(100, 260), life: 1.4, s: 4, c: pick(['#7fb36a', '#c9a24a', '#8fb7d6']) });
    }
    if (head - 5 * 105 > cv.total) cv.dead = true;
  }
  G.convoys = G.convoys.filter(c => !c.dead);
}
function drawConvoys() {
  for (const cv of G.convoys) for (const c of cv.cars) {
    if (c.x === undefined) continue; const s = cv.t * cv.spd + c.off; if (s < 0 || s > cv.total) continue;
    shadow(c.x, c.y, 36, 15, .4);
    ctx.save(); ctx.translate(c.x, c.y - 10); ctx.rotate(c.a);
    ctx.fillStyle = shade(c.plate[2], .7); rrect(-32, -16, 64, 32, 7); ctx.fill(); ctx.fillStyle = c.plate[2]; rrect(-27, -14, 54, 28, 6); ctx.fill();
    ctx.fillStyle = '#1e2630'; rrect(-10, -12, 24, 24, 4); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(-33, -6, 4, 12); ctx.fillStyle = '#1f4fa0'; ctx.fillRect(-33, -6, 4, 3);
    ctx.fillStyle = '#ffe9a8'; ctx.fillRect(29, -12, 4, 6); ctx.fillRect(29, 6, 4, 6);
    ctx.restore();
    ctx.fillStyle = '#fff'; ctx.fillRect(c.x - 22, c.y - 44, 44, 12); ctx.fillStyle = '#1f4fa0'; ctx.fillRect(c.x - 22, c.y - 44, 7, 12); ctx.fillStyle = '#ffcc00'; ctx.font = `7px ${FB}`; ctx.fillText(c.plate[0], c.x - 21, c.y - 35); ctx.fillStyle = '#111'; ctx.font = `700 8px ${FB}`; ctx.fillText(c.plate[1], c.x - 13, c.y - 35);
  }
}
// --- Legjenda: Adem Jashari stands with Flamur for a while
function callLegend() {
  const sp = freeNear(P.x - 60, P.y + 20, 16);
  G.ally = { x: sp.x, y: sp.y, r: 13, t: 20, face: 0, fireCd: .5, walk: 0, appear: 1 };
  for (let i = 0; i < 18; i++) part({ k: 'smoke', x: sp.x + rnd(-20, 20), y: sp.y + rnd(-10, 10), vx: rnd(-30, 30), vy: rnd(-40, -10), life: 1.2, s: 12, c: '230,220,190' });
  banner('LEGJENDA', 'ADEM JASHARI', 3); sfx('ready');
  say('ADEM JASHARI', 'Jam këtu, djalë. Mbaje vendin.', 3, "I'm here, lad. Hold your ground.");
}
function updateAlly(dt) {
  const A = G.ally; if (!A) return;
  A.t -= dt; A.appear = Math.max(0, A.appear - dt); A.fireCd -= dt;
  const tx = P.x - Math.cos(P.face) * 70, ty = P.y - Math.sin(P.face) * 70 + 30, d = Math.hypot(tx - A.x, ty - A.y);
  if (d > 30) { const sp = Math.min(260, d * 3); A.x += (tx - A.x) / d * sp * dt; A.y += (ty - A.y) / d * sp * dt; A.walk += dt * 12; A.moving = true; } else A.moving = false;
  resolve(A);
  let tgt = null, bd = 520; for (const e of G.enemies) { if (e.dead) continue; const dd = Math.hypot(e.x - A.x, e.y - A.y); if (dd < bd && los(A, e)) { bd = dd; tgt = e; } }
  if (!tgt && G.boss && G.state === 'boss' && Math.hypot(G.boss.x - A.x, G.boss.y - A.y) < 600) tgt = G.boss;
  if (tgt) {
    A.face = Math.atan2(tgt.y - A.y, tgt.x - A.x);
    if (A.fireCd <= 0) {
      A.fireCd = .11; const a = A.face + rnd(-.04, .04), mx = A.x + Math.cos(A.face) * 30, my = A.y + Math.sin(A.face) * 30;
      G.bullets.push({ x: mx, y: my, px: mx, py: my, vx: Math.cos(a) * 1900, vy: Math.sin(a) * 1900, dmg: 18, pierce: 2, ap: true, life: .5, hit: new Set(), fmj: false });
      light(mx, my, 120, .8, .05); sfx('shot');
    }
  }
  if (A.t <= 0) {
    for (let i = 0; i < 18; i++) part({ k: 'smoke', x: A.x + rnd(-20, 20), y: A.y + rnd(-10, 10), vx: rnd(-30, 30), vy: rnd(-40, -10), life: 1.2, s: 12, c: '230,220,190' });
    say('ADEM JASHARI', 'Mbroje shtëpinë tënde.', 2.6, 'Defend your home.'); G.ally = null;
  }
}
function drawAlly() {
  const A = G.ally; if (!A) return;
  const fx = Math.cos(A.face) >= 0 ? 1 : -1, sw = A.moving ? Math.sin(A.walk) : 0;
  const gr = ctx.createRadialGradient(A.x, A.y - 25, 0, A.x, A.y - 25, 60); gr.addColorStop(0, 'rgba(255,230,160,.25)'); gr.addColorStop(1, 'rgba(255,230,160,0)'); ctx.fillStyle = gr; circ(A.x, A.y - 25, 60); ctx.fill();
  shadow(A.x, A.y, 13, 5);
  ctx.save(); ctx.globalAlpha = 1 - A.appear * .8; ctx.translate(A.x, A.y); ctx.scale(fx, 1);
  ctx.fillStyle = '#2f3a2a'; ctx.fillRect(-6 + sw * 3, -15, 5, 13); ctx.fillRect(1 - sw * 3, -15, 5, 13);
  ctx.fillStyle = '#1b1b1b'; ctx.fillRect(-7 + sw * 3, -3, 7, 3); ctx.fillRect(0 - sw * 3, -3, 7, 3);
  ctx.fillStyle = '#3a4632'; rrect(-8.5, -32, 17, 19, 4); ctx.fill(); ctx.fillStyle = '#2a3324'; ctx.fillRect(-8.5, -16, 17, 3);
  ctx.fillStyle = '#c9956c'; circ(1, -38, 6.5); ctx.fill();
  ctx.fillStyle = '#1d1712'; ctx.beginPath(); ctx.moveTo(-4, -37); ctx.quadraticCurveTo(1, -22, 7, -34); ctx.lineTo(7, -38); ctx.lineTo(-4, -38); ctx.fill();
  ctx.fillStyle = '#f4efe4'; ctx.beginPath(); ctx.ellipse(0, -43, 6.8, 4.4, 0, Math.PI, 0); ctx.fill(); ctx.fillRect(-6.8, -43.2, 13.6, 1.6);
  ctx.fillStyle = '#111'; ctx.fillRect(4, -39.5, 1.6, 1.6);
  ctx.restore();
  ctx.save(); ctx.translate(A.x, A.y - 26); ctx.rotate(A.face); if (Math.cos(A.face) < 0) ctx.scale(1, -1);
  ctx.fillStyle = '#6b4a2b'; ctx.fillRect(-4, -1, 10, 5); ctx.fillStyle = '#2b2b2b'; ctx.fillRect(6, -3, 18, 6); ctx.fillRect(24, -1, 12, 2.4); ctx.fillStyle = '#333'; ctx.beginPath(); ctx.moveTo(13, 3); ctx.lineTo(18, 3); ctx.lineTo(20, 11); ctx.lineTo(15, 12); ctx.fill();
  ctx.restore();
  txt('ADEM JASHARI', A.x, A.y - 58, 11, '#ffe9b0', 'center', FT, 3);
  bar(A.x - 20, A.y - 54, 40, 3, A.t / 20, '#ffe9b0');
}

// ---------------------------------------------------------------------
//  BOSSES
// ---------------------------------------------------------------------
const BOSS_DEFS = {
  bodybuilder: { name: 'THE BODYBUILDER', hp: 3400, r: 30, music: 'boss', phases: ['PHASE I — BULKING', 'PHASE II — CUTTING', 'PHASE III — ROID RAGE'], voice: 'BOSS',
    intro: [['BOSS', "So YOU'RE the guy who wrecked my whole gym."], ['BOSS', 'All my members. GONE. Do you know what that does to my monthly recurring revenue?!'],
      ['FLAMUR', 'Bre... sahati asht tre e natës. Pse e ke veshë xhaketën Fendi?', "Bro... it's three in the morning. Why are you wearing a Fendi jacket?"], ['BOSS', 'Because I am ALWAYS on, habibi. Now get SPOTTED.']] },
  babarokka: { name: 'BABAROKKA', hp: 3800, r: 34, music: 'boss', phases: ['I — PREJ OXHAKUT', 'II — TYMI I ZI', 'III — THESI'], voice: 'BOSS_SQ',
    intro: [['BABAROKKA', 'Kush po bën zhurmë n\'oborrin tem?', "Who's making noise in my yard?"], ['FLAMUR', 'Babarokka... nana m\'thojke qe vjen nëse s\'flej.', 'Babarokka... my nana said you come if I don\'t sleep.'],
      ['BABAROKKA', 'Edhe erdha. Tash ti hyn n\'thes!', 'And here I am. Now YOU go in the sack!'], ['FLAMUR', 'Prej qymyrit e bone proteinën? Pse, bre?', 'You made the protein out of coal? Why, man?'], ['BABAROKKA', 'Fëmijët s\'hajnë perime. Hanë proteinë!', "Kids don't eat vegetables. They eat protein!"]] },
  tribi: { name: 'TRIBI', hp: 3200, r: 22, music: 'boss', phases: ['I — GUSHTI', 'II — KUSHËRINJTË', 'III — BMW-JA'], voice: 'BOSS_SQ',
    intro: [['TRIBI', 'Oi! Flamur! A m\'njeh? Tribi, prej Banesave t\'Bardha!', 'Oi! Flamur! Remember me? Tribi, from Banesat e Bardha!'], ['FLAMUR', 'Tribi? Ai qe hyni n\'shpi t\'dajës tem n\'94?', "Tribi? The one who broke into my uncle's house in '94?"],
      ['TRIBI', 'Dera ishte e hapun, bruv. Teknikisht.', 'The door was open, bruv. Technically.'], ['TRIBI', 'Kom ardh prej Londre veç për gusht... e ti po m\'prish pushimet!', 'I came from London just for August... and you\'re ruining my holiday!'], ['FLAMUR', 'Ti e shite proteinën nëpër palestrat e diasporës?', 'You sold the protein to the diaspora gyms?'], ['TRIBI', 'Biznes asht biznes. Hajde!', 'Business is business. Come on!']] },
  skanderbeg: { name: 'GJERGJ KASTRIOTI SKËNDERBEU', hp: 4600, r: 30, music: 'finalboss', phases: ['I — MBI KALË', 'II — SHPATA', 'III — USHTRIA E ARBËRIT'], voice: 'BOSS_SQ',
    intro: [['SKËNDERBEU', 'Kush guxon me ma trazu gjumin prej bronzi?', 'Who dares disturb my bronze sleep?'], ['FLAMUR', 'Skënderbe?! Bac... jemi n\'2026. Ka zombie, ka makiato...', "Skanderbeg?! Uncle... it's 2026. There are zombies, there's macchiato..."],
      ['SKËNDERBEU', 'Më zgjuen me proteinë e me thirrje dasmash. Gjithë natën: Skënderbe, Skënderbe!', 'They woke me with protein and wedding chants. All night: Skanderbeg, Skanderbeg!'], ['SKËNDERBEU', 'Ta provoj zemrën, djalë. Nëse je arbër i vërtetë... mundmë!', "Let me test your heart, lad. If you are a true Arbër... beat me!"]] }
};
const BOSS_LINES_X = {
  babarokka: { taunt: ['Ku je, fëmijë?', 'N\'thes të futi!', 'Babarokka po vjen...', 'Qymyr për darkë!', 'Fle, fle, fle...'], hit: ['Au! Leshi im!', 'Mos ma prek thesin!'] },
  tribi: { taunt: ['Bruv, qka po bon?', 'Allah allah, sa i ngadalshëm!', 'Kjo xhaketë? Primark, lol.', 'Lockpick, bruv. Lockpick.', 'Kam me t\'thirr kushërinjtë!', 'Innit, Flamur?'], hit: ['Oi! Jo n\'fytyrë!', 'Xhinset! Mos m\'i gris xhinset!'] },
  skanderbeg: { taunt: ['Për Arbërinë!', 'Besa e Arbërit!', 'Nuk luftohet me papuqe!', 'Kam mund sulltanë, jo ma ty!', 'Hajde, djalë!'], hit: ['Mirë! Ashtu!', 'Zemër ke!'] }
};
function bossLine(B, kind) { const L = (BOSS_LINES_X[B.type] || {})[kind]; if (L && !B.bubble) B.bubble = { text: pick(L), t: 2.2 }; }
function makeBossX(x, y, type) {
  const D = BOSS_DEFS[type], B = makeBoss(x, y);
  const mul = G.mode === 'endless' ? (G.endlessBossMul || .6) : 1;
  B.type = type; B.hp = B.max = Math.round(D.hp * mul); B.r = D.r;
  if (type === 'skanderbeg') B.mounted = true;
  return B;
}
function bossChase(B, dt, spd) {
  const dx = P.x - B.x, dy = P.y - B.y, d = Math.hypot(dx, dy) || 1;
  const dir = d < 220 ? { x: dx / d, y: dy / d } : (flowDir(B.x, B.y) || { x: dx / d, y: dy / d });
  B.vx = dir.x * spd; B.vy = dir.y * spd; B.face = Math.atan2(dy, dx); if (spd) B.walk += dt * 7 * (spd / 110);
  return d;
}
function bossArc(B, range, arc, dmg, kb = 420) {
  G.fx.push({ t: 'slash', x: B.x, y: B.y - 40, a: B.face, arc, range, life: .2, max: .2, heavy: true, dir: 1, boss: true });
  const dx = P.x - B.x, dy = P.y - B.y, d = Math.hypot(dx, dy);
  if (d < range + P.r && Math.abs(angDiff(B.face, Math.atan2(dy, dx))) < arc / 2 + .2) hurtPlayer(dmg, B.x, B.y, kb);
  sfx('whoosh');
}
function pickW(o, last) { let f = o.filter(x => x[0] !== last); if (!f.length) f = o; let tot = 0; for (const x of f) tot += x[1]; let r = Math.random() * tot; for (const x of f) { r -= x[1]; if (r <= 0) return x[0]; } return f[0][0]; }
function bossPhaseCheck(B) {
  const ph = B.hp > B.max * .66 ? 1 : B.hp > B.max * .33 ? 2 : 3;
  if (ph > B.phase) { B.phase = ph; setSt(B, 'roar'); }
}
function bossRoarX(B, dt) {
  B.vx = B.vy = 0;
  if (B.t >= .5 && !B.did) {
    B.did = true; sfx('roar'); addShake(.7); G.fx.push({ t: 'ring', x: B.x, y: B.y, r: 10, R: 420, spd: 700, push: 650, col: '255,120,80', w: 14 });
    if (B.introRoar) { B.introRoar = false; return; }
    const D = BOSS_DEFS[B.type]; banner(D.name, D.phases[B.phase - 1], 2.6);
    G.pickups.push({ x: P.x + 60, y: P.y + 40, t: 0, kind: 'burek' });
    if (B.type === 'babarokka') { say('BABAROKKA', B.phase === 2 ? 'Tymi i Kosovës A... merre frymë!' : 'TASH HYN N\'THES!', 2.6, B.phase === 2 ? 'The smoke of Kosova A... breathe it in!' : 'NOW YOU GO IN THE SACK!'); for (let i = 0; i < 4; i++) { const a = rnd(TAU); resolve(spawnEnemy('soot', B.x + Math.cos(a) * 240, B.y + Math.sin(a) * 240, true)); } }
    if (B.type === 'tribi') { say('TRIBI', B.phase === 2 ? 'Kushërinj! Ejani shpejt, po m\'rrahin!' : 'OK. Tash e marr BMW-në.', 2.6, B.phase === 2 ? 'Cousins! Come quick, I\'m getting battered!' : 'OK. Now I\'m getting the BMW.'); if (B.phase === 2) for (let i = 0; i < 5; i++) { const a = rnd(TAU); resolve(spawnEnemy('cousin', B.x + Math.cos(a) * 260, B.y + Math.sin(a) * 260, true)); } }
    if (B.type === 'skanderbeg') {
      if (B.phase === 2) { B.mounted = false; for (let i = 0; i < 24; i++) part({ k: 'smoke', x: B.x + rnd(-40, 40), y: B.y + rnd(-20, 10), vx: rnd(-60, 60), vy: rnd(-60, 0), life: 1.4, s: 14, c: '160,190,160' }); say('SKËNDERBEU', 'Kali u lodh. Unë jo.', 2.4, 'The horse is tired. I am not.'); }
      else { say('SKËNDERBEU', 'Ngrihuni, luftëtarë t\'Arbërisë!', 2.6, 'Rise, warriors of Arbëria!'); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; resolve(spawnEnemy('arber', B.x + Math.cos(a) * 200, B.y + Math.sin(a) * 200, true)); } }
    }
  }
  if (B.t >= 1.9) { setSt(B, 'walk'); B.cool = .8; }
}
function updateBossX(B, dt) {
  B.flash -= dt; B.t += dt;
  if (B.bubble) { B.bubble.t -= dt; if (B.bubble.t <= 0) B.bubble = null; }
  B.tauntT -= dt; if (B.tauntT <= 0 && B.st === 'walk') { B.tauntT = rnd(7, 12); bossLine(B, 'taunt'); }
  let move = true;
  if (B.st === 'roar') bossRoarX(B, dt);
  else if (B.type === 'babarokka') move = updateBabarokka(B, dt);
  else if (B.type === 'tribi') move = updateTribi(B, dt);
  else if (B.type === 'skanderbeg') move = updateSkanderbeg(B, dt);
  if (move) {
    const hit = bossMoveX(B, dt);
    if (B.charging && hit && hit !== 'tree') { B.charging = false; setSt(B, 'stunned'); addShake(.6); sfx('thud'); sparks(B.x, B.y - 20, 16, '#ddd'); }
  }
}
function bossMoveX(B, dt) { B.x += (B.vx + B.kx) * dt; B.y += (B.vy + B.ky) * dt; B.kx *= .9; B.ky *= .9; return resolve(B); }

// --- BABAROKKA: the bogeyman of the Kosova A chimneys
function updateBabarokka(B, dt) {
  const f = B.phase === 3 ? 1.35 : B.phase === 2 ? 1.15 : 1;
  const dx = P.x - B.x, dy = P.y - B.y, d = Math.hypot(dx, dy) || 1;
  if (Math.random() < .3) part({ k: 'smoke', x: B.x + rnd(-20, 20), y: B.y - rnd(40, 90), vx: rnd(-10, 10), vy: -20, life: 1, s: 8, c: '25,25,25' });
  switch (B.st) {
    case 'walk':
      bossChase(B, dt, d > 90 ? 120 * f : 0); B.cool -= dt * f;
      if (d < 100 && B.cool < .8) { setSt(B, 'swipe'); break; }
      if (B.cool <= 0) {
        const o = [['grab', d < 420 ? 3 : 1], ['coal', 2], ['shadow', 2]];
        if (B.phase >= 2) { o.push(['smog', 1.5]); if (G.enemies.length < 6) o.push(['summon', 1]); }
        const ch = pickW(o, B.last); B.last = ch; B.cool = (B.phase === 1 ? 2 : B.phase === 2 ? 1.5 : 1.1) * rnd(.8, 1.2); setSt(B, ch === 'grab' ? 'grabWind' : ch);
        if (ch === 'grab') { B.aimA = Math.atan2(dy, dx); bossLine(B, 'taunt'); }
      }
      return true;
    case 'swipe': B.vx = B.vy = 0; B.face = Math.atan2(dy, dx); if (B.t > .4 && !B.did) { B.did = true; bossArc(B, 130, 2.4, 20); } if (B.t > .8) setSt(B, 'walk'); return true;
    case 'grabWind': B.vx = B.vy = 0; if (B.t < .45) { B.aimA = Math.atan2(dy, dx); B.face = B.aimA; } if (B.t > .6) { setSt(B, 'grab'); B.charging = true; } return true;
    case 'grab':
      B.vx = Math.cos(B.aimA) * 640; B.vy = Math.sin(B.aimA) * 640;
      if (d < B.r + P.r + 10 && P.inv <= 0 && P.dodgeT <= 0) { B.charging = false; setSt(B, 'holding'); P.grabbed = { n: 0, need: B.phase === 3 ? 10 : 7 }; sfx('crunch'); say('BABAROKKA', 'N\'thes!', 1.2, 'In the sack!'); }
      if (B.t > .55) { B.charging = false; setSt(B, 'recover'); }
      return true;
    case 'holding': {
      B.vx = B.vy = 0; const g = P.grabbed;
      if (!g) { setSt(B, 'walk'); return true; }
      P.x = B.x + Math.cos(B.face) * 30; P.y = B.y + 4; P.kx = P.ky = 0;
      if (inp.attackP || inp.dodgeP || inp.actionP || inp.heavyP) { g.n++; addShake(.06); sfx('click'); }
      G.godSkip = true; if (!G.god) P.hp -= 7 * dt; G.godSkip = false; if (P.hp <= 0) { P.hp = 0; P.grabbed = null; playerDie(); return true; }
      if (g.n >= g.need) { P.grabbed = null; P.inv = 1; const a = B.face + Math.PI; P.kx = Math.cos(a) * 600; P.ky = Math.sin(a) * 600; setSt(B, 'stunned'); floater(P.x, P.y - 60, 'ESCAPED!', '#7dff6a', 18, 1); bark('kill', true); }
      else if (B.t > 3.6) { P.grabbed = null; hurtPlayer(18, B.x, B.y, 700); setSt(B, 'recover'); }
      return true;
    }
    case 'coal':
      B.vx = B.vy = 0; B.face = Math.atan2(dy, dx);
      if (B.t > .5 && !B.did) { B.did = true; const n = B.phase === 3 ? 8 : B.phase === 2 ? 5 : 3; for (let i = 0; i < n; i++) { const a = rnd(TAU), r = i ? rnd(40, 200) : 0; G.lobs.push({ kind: 'coal', sx: B.x, sy: B.y, tx: P.x + Math.cos(a) * r, ty: P.y + Math.sin(a) * r, t: -i * .07, T: 1, h: 260 }); } sfx('whoosh'); }
      if (B.t > 1) setSt(B, 'walk'); return true;
    case 'shadow':
      B.vx = B.vy = 0; B.inv = true;
      if (B.t < .1 && !B.did) { B.did = true; for (let i = 0; i < 16; i++) part({ k: 'smoke', x: B.x + rnd(-30, 30), y: B.y - rnd(0, 80), vx: rnd(-40, 40), vy: rnd(-40, 0), life: 1, s: 14, c: '20,20,20' }); }
      if (B.t > .8 && !B.moved) { B.moved = true; const a = P.face + Math.PI + rnd(-.5, .5), sp = freeNear(P.x + Math.cos(a) * 120, P.y + Math.sin(a) * 120, B.r); B.x = sp.x; B.y = sp.y; for (let i = 0; i < 16; i++) part({ k: 'smoke', x: B.x + rnd(-30, 30), y: B.y - rnd(0, 80), vx: rnd(-40, 40), vy: rnd(-40, 0), life: 1, s: 14, c: '20,20,20' }); }
      if (B.t > 1.05) { B.inv = false; B.moved = false; B.face = Math.atan2(P.y - B.y, P.x - B.x); setSt(B, 'swipe'); if (B.phase === 3 && Math.random() < .5) B.cool = 0; }
      return true;
    case 'smog':
      B.vx = B.vy = 0;
      if (B.t > .4 && !B.did) { B.did = true; for (let i = 0; i < 3; i++) G.smogs.push({ x: B.x + rnd(-60, 60), y: B.y + rnd(-60, 60), r: 75, life: 8 }); sfx('roar'); }
      if (B.t > .9) setSt(B, 'walk'); return true;
    case 'summon':
      B.vx = B.vy = 0; if (B.t > .5 && !B.did) { B.did = true; for (let i = 0; i < 4; i++) { const a = rnd(TAU); resolve(spawnEnemy('soot', B.x + Math.cos(a) * 200, B.y + Math.sin(a) * 200, true)); } }
      if (B.t > 1) setSt(B, 'walk'); return true;
    case 'stunned': B.vx = B.vy = 0; if (B.t > 1.6) setSt(B, 'walk'); return true;
    case 'recover': B.vx = B.vy = 0; if (B.t > .6) setSt(B, 'walk'); return true;
  }
  return true;
}
function updateSmogs(dt) {
  for (const s of G.smogs) {
    s.life -= dt; const d = Math.hypot(P.x - s.x, P.y - s.y);
    s.x += (P.x - s.x) / (d || 1) * 45 * dt; s.y += (P.y - s.y) / (d || 1) * 45 * dt;
    if (d < s.r && G.state === 'boss' && !G.god) { P.hp -= 7 * dt; if (P.hp <= 0) { P.hp = 0; playerDie(); } }
    if (Math.random() < .5) part({ k: 'smoke', x: s.x + rnd(-s.r, s.r) * .7, y: s.y + rnd(-s.r, s.r) * .5, vx: rnd(-10, 10), vy: rnd(-15, 0), life: 1.4, s: rnd(16, 26), c: '28,26,24' });
  }
  G.smogs = G.smogs.filter(s => s.life > 0);
}
function drawBabarokka(B) {
  const s = 2.4, z = B.z || 0, fx = Math.cos(B.face) >= 0 ? 1 : -1, sw = Math.abs(B.vx) + Math.abs(B.vy) > 5 ? Math.sin(B.walk) : 0, fl = B.flash > 0;
  if (B.st === 'shadow' && B.t > .15 && B.t < .95) return;
  shadow(B.x, B.y, 40, 14, .5);
  const gr = ctx.createRadialGradient(B.x, B.y - 60, 10, B.x, B.y - 60, 110); gr.addColorStop(0, 'rgba(255,110,30,.18)'); gr.addColorStop(1, 'rgba(255,110,30,0)'); ctx.fillStyle = gr; circ(B.x, B.y - 60, 110); ctx.fill();
  ctx.save(); ctx.translate(B.x, B.y - z); ctx.scale(fx * s, s);
  const fur = fl ? '#fff' : '#2a2622', fur2 = fl ? '#fff' : '#3d3631';
  const lean = B.st === 'grab' ? .45 : B.st === 'grabWind' ? -.15 : .18; ctx.rotate(lean);
  // legs
  ctx.fillStyle = fur; ctx.fillRect(-7 + sw * 3, -14, 6, 14); ctx.fillRect(1 - sw * 3, -14, 6, 14);
  ctx.fillStyle = '#1a1714'; ctx.fillRect(-9 + sw * 3, -2, 9, 3); ctx.fillRect(0 - sw * 3, -2, 9, 3);
  // sack on the back
  ctx.fillStyle = fl ? '#fff' : '#7a6646'; ctx.beginPath(); ctx.ellipse(-12, -34, 10, 13, -.3, 0, TAU); ctx.fill(); ctx.strokeStyle = '#4a3a24'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-6, -46); ctx.lineTo(-14, -44); ctx.stroke();
  // shaggy body
  ctx.fillStyle = fur; ctx.beginPath(); ctx.ellipse(0, -30, 13, 19, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = fur2; ctx.lineWidth = 1.2; for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, r = 12 + (i % 3); ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * .8, -30 + Math.sin(a) * r * 1.3); ctx.lineTo(Math.cos(a) * (r + 4), -30 + Math.sin(a) * (r * 1.3 + 5)); ctx.stroke(); }
  // long arms
  const reach = B.st === 'grab' || B.st === 'holding' || B.st === 'swipe' ? -0.2 : 1.2;
  ctx.strokeStyle = fur; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(6, -38); ctx.lineTo(6 + Math.cos(reach) * 22, -38 + Math.sin(reach) * 22); ctx.stroke();
  ctx.strokeStyle = '#151210'; ctx.lineWidth = 1.4; for (let k = -1; k <= 1; k++) { const hx = 6 + Math.cos(reach) * 22, hy = -38 + Math.sin(reach) * 22; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + Math.cos(reach + k * .4) * 7, hy + Math.sin(reach + k * .4) * 7); ctx.stroke(); }
  // head with horns and glowing eyes
  ctx.fillStyle = fur; circ(4, -52, 9); ctx.fill();
  ctx.strokeStyle = fl ? '#fff' : '#c9c0a8'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(0, -59); ctx.quadraticCurveTo(-8, -70, -4, -76); ctx.moveTo(8, -59); ctx.quadraticCurveTo(14, -70, 10, -76); ctx.stroke();
  ctx.fillStyle = '#ff8a1e'; circ(7, -54, 1.8); ctx.fill(); circ(11, -53, 1.5); ctx.fill();
  ctx.fillStyle = '#e8dcc0'; for (let i = 0; i < 4; i++) ctx.fillRect(6 + i * 1.6, -48, 1, 2.5);
  ctx.restore();
  if (P.grabbed) { txt('MASH ATTACK / ROLL TO ESCAPE  ' + P.grabbed.n + '/' + P.grabbed.need, B.x, B.y - 210, 16, '#ff8a6a', 'center', FT, 4); }
  if (B.bubble) drawBubble(B.x, B.y - 200 - z, B.bubble.text);
}
function drawSmogs() { for (const s of G.smogs) { ctx.fillStyle = `rgba(20,18,16,${.28 * Math.min(1, s.life)})`; ctx.beginPath(); ctx.ellipse(s.x, s.y, s.r, s.r * .7, 0, 0, TAU); ctx.fill(); } }

// --- TRIBI: diaspora dad from London, Banesat e Bardha born, professional burglar
function updateTribi(B, dt) {
  const f = B.phase === 3 ? 1.3 : B.phase === 2 ? 1.15 : 1;
  const dx = P.x - B.x, dy = P.y - B.y, d = Math.hypot(dx, dy) || 1;
  switch (B.st) {
    case 'walk':
      bossChase(B, dt, d > 70 ? 165 * f : 0); B.cool -= dt * f;
      if (d < 80 && B.cool < 1) { setSt(B, 'jab'); break; }
      if (B.cool <= 0) {
        const o = [['breakin', 2.5], ['lidl', 2], ['steal', 2]]; if (B.phase >= 2 && G.enemies.length < 7) o.push(['cousins', 1.2]); if (B.phase >= 3) o.push(['bmw', 3]);
        const ch = pickW(o, B.last); B.last = ch; B.cool = (B.phase === 1 ? 1.8 : B.phase === 2 ? 1.4 : 1.1) * rnd(.8, 1.2); setSt(B, ch === 'steal' ? 'stealWind' : ch); if (ch === 'bmw') { B.rams = 3; B.inCar = true; sfx('thud'); horn(); }
      }
      return true;
    case 'jab': B.vx = B.vy = 0; B.face = Math.atan2(dy, dx); if (B.t > .25 && !B.did) { B.did = true; bossArc(B, 90, 1.8, 14, 300); } if (B.t > .5) setSt(B, 'walk'); return true;
    case 'breakin': {
      if (!B.hideB) {
        let best = null, bd = 380; for (const b of visibleBuildings(B.x - 400, B.y - 400, B.x + 400, B.y + 400)) { const c = { x: (b.bb[0] + b.bb[2]) / 2, y: b.bb[3] }; const dd = Math.hypot(c.x - B.x, c.y - B.y); if (dd < bd) { bd = dd; best = c; } }
        if (!best) { setSt(B, 'lidl'); return true; }
        B.hideB = best; bossLine(B, 'taunt');
      }
      const tgt = B.hideB, dd = Math.hypot(tgt.x - B.x, tgt.y - B.y);
      if (!B.hidden) { B.vx = (tgt.x - B.x) / (dd || 1) * 320; B.vy = (tgt.y - B.y) / (dd || 1) * 320; B.face = Math.atan2(B.vy, B.vx); if (dd < 40 || B.t > 1.6) { B.hidden = true; B.inv = true; B.hideT = 0; B.vx = B.vy = 0; sfx('click'); floater(tgt.x, tgt.y - 60, '🔓 B&E', '#ffcf4a', 18, 1.2); } return true; }
      B.hideT += dt; B.vx = B.vy = 0;
      if (B.hideT > 1.6) {
        // come out of another building, right next to Flamur
        let out = null, bd2 = 1e9; for (const b of visibleBuildings(P.x - 360, P.y - 360, P.x + 360, P.y + 360)) { const c = { x: (b.bb[0] + b.bb[2]) / 2, y: b.bb[3] + 18 }; const dd2 = Math.abs(Math.hypot(c.x - P.x, c.y - P.y) - 110); if (dd2 < bd2 && Math.hypot(c.x - tgt.x, c.y - tgt.y) > 120) { bd2 = dd2; out = c; } }
        const sp = freeNear(out ? out.x : P.x + 120, out ? out.y : P.y, B.r); B.x = sp.x; B.y = sp.y; B.hidden = false; B.inv = false; B.hideB = null; sfx('thud');
        floater(B.x, B.y - 70, 'SURPRISE, BRUV!', '#ff8a6a', 18, 1); B.face = Math.atan2(P.y - B.y, P.x - B.x); setSt(B, 'upper');
      }
      return true;
    }
    case 'upper': B.vx = Math.cos(B.face) * 300; B.vy = Math.sin(B.face) * 300; if (B.t > .2 && !B.did) { B.did = true; bossArc(B, 110, 2, 22, 520); } if (B.t > .45) setSt(B, 'walk'); return true;
    case 'lidl':
      B.vx = B.vy = 0; B.face = Math.atan2(dy, dx);
      if (B.t > .4 && !B.did) { B.did = true; const n = B.phase === 1 ? 2 : 3; for (let i = 0; i < n; i++) G.lobs.push({ kind: 'lidl', sx: B.x, sy: B.y, tx: P.x + rnd(-120, 120), ty: P.y + rnd(-120, 120), t: -i * .12, T: .9, h: 200 }); sfx('whoosh'); if (Math.random() < .5) bossLine(B, 'taunt'); }
      if (B.t > .9) setSt(B, 'walk'); return true;
    case 'stealWind': B.vx = B.vy = 0; B.aimA = Math.atan2(dy, dx); B.face = B.aimA; if (B.t > .35) { setSt(B, 'steal'); B.hitP = false; } return true;
    case 'steal':
      B.vx = Math.cos(B.aimA) * 720; B.vy = Math.sin(B.aimA) * 720;
      if (!B.hitP && d < B.r + P.r + 12 && P.dodgeT <= 0) {
        B.hitP = true; let what = null;
        if (P.gun) { what = P.gun === 'fmj' ? 'YOUR FMJ KALASH' : 'YOUR KALASH'; P.gun = null; P.weapon = 'sickle'; }
        else { for (const k of ['a', 'b', 'd', 'f', 'k']) if (G.charges[k] > 0) { G.charges[k]--; what = { a: 'LEGJENDA', b: 'YOUR CARPET BOMB', d: 'THE DIASPORA STRIKE', f: 'YOUR FMJ', k: 'YOUR KALASH' }[k]; break; } }
        if (!what) { what = '20 HP'; hurtPlayer(20, B.x, B.y, 300); } else hurtPlayer(8, B.x, B.y, 300);
        floater(P.x, P.y - 70, 'TRIBI STOLE ' + what, '#ffcf4a', 18, 1.6); say('TRIBI', 'Haha! E mora! Faleminderit, bruv!', 1.8, 'Haha! Got it! Cheers, bruv!');
      }
      if (B.t > .45) setSt(B, 'walk'); return true;
    case 'cousins':
      B.vx = B.vy = 0; if (B.t > .5 && !B.did) { B.did = true; for (let i = 0; i < 4; i++) { const a = rnd(TAU); resolve(spawnEnemy('cousin', B.x + Math.cos(a) * 240, B.y + Math.sin(a) * 240, true)); } sfx('roar'); }
      if (B.t > 1) setSt(B, 'walk'); return true;
    case 'bmw':
      if (B.t < .6) { B.vx = B.vy = 0; B.aimA = Math.atan2(dy, dx); B.face = B.aimA; return true; }
      B.vx = Math.cos(B.aimA) * 700; B.vy = Math.sin(B.aimA) * 700; B.charging = true; B.face = B.aimA;
      if (!B.hitP && d < B.r + P.r + 26) { B.hitP = true; hurtPlayer(30, B.x, B.y, 720); }
      for (const e of G.enemies) if (!e.dead && Math.hypot(e.x - B.x, e.y - B.y) < e.r + 34) damageEnemy(e, 80, B.aimA, 500, 'heavy');
      if (B.t > 1.5) { B.charging = false; B.hitP = false; if (--B.rams > 0) { B.t = 0; } else { B.inCar = false; setSt(B, 'recover'); } }
      return true;
    case 'stunned': B.vx = B.vy = 0; if (B.inCar) { B.inCar = false; } if (B.t > 1.4) setSt(B, 'walk'); return true;
    case 'recover': B.vx = B.vy = 0; if (B.t > .5) setSt(B, 'walk'); return true;
  }
  return true;
}
function drawTribi(B) {
  if (B.hidden) { if (B.hideB) { ctx.fillStyle = `rgba(255,207,74,${.5 + Math.sin(G.time * 10) * .3})`; txt('🔓', B.hideB.x, B.hideB.y - 30, 22, '#ffcf4a', 'center', FB); } return; }
  const fl = B.flash > 0, fx = Math.cos(B.face) >= 0 ? 1 : -1;
  if (B.inCar) {
    shadow(B.x, B.y, 46, 18, .45);
    ctx.save(); ctx.translate(B.x, B.y - 12); ctx.rotate(B.face);
    ctx.fillStyle = fl ? '#fff' : '#0f1012'; rrect(-42, -19, 84, 38, 8); ctx.fill(); ctx.fillStyle = fl ? '#fff' : '#1d1f24'; rrect(-36, -16, 72, 32, 7); ctx.fill();
    ctx.fillStyle = '#29313c'; rrect(-12, -13, 30, 26, 4); ctx.fill(); ctx.fillStyle = '#6f7fa0'; ctx.fillRect(30, -13, 6, 4); ctx.fillRect(30, 9, 6, 4);
    ctx.fillStyle = '#ffd400'; ctx.fillRect(-44, -7, 4, 14);
    ctx.fillStyle = '#c9956c'; circ(0, 0, 6); ctx.fill();
    ctx.restore();
    txt('LD24 TRB', B.x, B.y - 44, 12, '#ffd400', 'center', FT, 3);
    if (B.t < .6) { ctx.save(); ctx.translate(B.x, B.y); ctx.rotate(B.aimA); ctx.fillStyle = 'rgba(255,40,30,.2)'; ctx.fillRect(0, -40, 900, 80); ctx.restore(); }
    if (B.bubble) drawBubble(B.x, B.y - 90, B.bubble.text);
    return;
  }
  const s = 1.45, moving = Math.abs(B.vx) + Math.abs(B.vy) > 5, sw = moving ? Math.sin(B.walk) : 0;
  shadow(B.x, B.y, 18, 7, .4);
  ctx.save(); ctx.translate(B.x, B.y); ctx.scale(fx * s, s);
  ctx.fillStyle = fl ? '#fff' : '#121214'; ctx.fillRect(-4.5 + sw * 3, -16, 3.6, 14); ctx.fillRect(1 - sw * 3, -16, 3.6, 14);
  ctx.fillStyle = '#f7f7f7'; rrect(-6.5 + sw * 3, -3.5, 8, 4, 1.4); ctx.fill(); rrect(-.5 - sw * 3, -3.5, 8, 4, 1.4); ctx.fill();
  ctx.fillStyle = fl ? '#fff' : '#f2f2f2'; rrect(-7.5, -32, 15, 17, 3); ctx.fill();
  ctx.fillStyle = '#c8102e'; ctx.fillRect(-7.5, -32, 15, 1.6); ctx.fillRect(-1, -30, 2, 6); ctx.fillRect(-4, -28, 8, 2);
  ctx.fillStyle = fl ? '#fff' : '#2b3a4e'; ctx.fillRect(-7.5, -32, 3, 17); ctx.fillRect(4.5, -32, 3, 17);
  ctx.strokeStyle = '#e8c34a'; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.arc(0, -33, 4.5, .3, Math.PI - .3); ctx.stroke();
  ctx.fillStyle = '#c9956c'; circ(1, -38, 6); ctx.fill();
  ctx.fillStyle = 'rgba(40,30,22,.85)'; ctx.beginPath(); ctx.arc(1, -39, 6.3, Math.PI * .95, Math.PI * 2.05); ctx.fill();
  ctx.fillStyle = 'rgba(80,60,40,.6)'; for (let i = 0; i < 12; i++) ctx.fillRect(-4 + (i % 6) * 1.6, -45 + (i / 6 | 0) * 1.5, 1, 1);
  ctx.fillStyle = '#111'; ctx.fillRect(4, -39, 1.6, 1.6); ctx.fillStyle = 'rgba(60,40,30,.5)'; ctx.beginPath(); ctx.arc(2, -35, 4.5, .2, Math.PI - .4); ctx.fill();
  const arm = B.st === 'jab' || B.st === 'upper' ? -0.2 : B.st === 'lidl' ? -1.4 : 1.2 + sw * .3;
  ctx.strokeStyle = '#f2f2f2'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(4, -28); ctx.lineTo(4 + Math.cos(arm) * 9, -28 + Math.sin(arm) * 9); ctx.stroke();
  ctx.fillStyle = '#c9956c'; circ(4 + Math.cos(arm) * 11, -28 + Math.sin(arm) * 11, 2.4); ctx.fill();
  if (B.st === 'walk') { ctx.fillStyle = '#111'; ctx.fillRect(-9, -27, 3, 5); }
  ctx.restore();
  if (B.bubble) drawBubble(B.x, B.y - 90, B.bubble.text);
}

// --- SKANDERBEG reborn: the bronze statue on the square comes down to test Flamur
function updateSkanderbeg(B, dt) {
  const f = B.phase === 3 ? 1.3 : B.phase === 2 ? 1.12 : 1;
  const dx = P.x - B.x, dy = P.y - B.y, d = Math.hypot(dx, dy) || 1;
  if (Math.random() < .2) part({ k: 'spark', x: B.x + rnd(-20, 20), y: B.y - rnd(30, 90), vx: rnd(-30, 30), vy: -40, life: .4, s: 2, c: '#d9c38a' });
  switch (B.st) {
    case 'walk':
      bossChase(B, dt, d > 90 ? (B.mounted ? 170 : 125) * f : 0); B.cool -= dt * f;
      if (d < 110 && B.cool < 1) { setSt(B, B.mounted ? 'sweep' : 'combo'); break; }
      if (B.cool <= 0) {
        const o = B.mounted ? [['lance', 3], ['sweep', 1.5], ['rear', 2]] : [['combo', 2], ['bash', 1.5], ['besa', 2], ['spears', 2]];
        if (B.phase >= 3) { o.push(['whirl', 2.5]); if (G.enemies.length < 6) o.push(['summon', 1]); }
        const ch = pickW(o, B.last); B.last = ch; B.cool = (B.phase === 1 ? 1.8 : B.phase === 2 ? 1.4 : 1.05) * rnd(.8, 1.2); setSt(B, ch === 'lance' ? 'lanceWind' : ch); if (ch === 'lance' || ch === 'bash') bossLine(B, 'taunt');
      }
      return true;
    case 'lanceWind': B.vx = B.vy = 0; if (B.t < .45) { B.aimA = Math.atan2(dy, dx); B.face = B.aimA; } if (B.t > .65) { setSt(B, 'lance'); B.charging = true; B.hitP = false; sfx('whoosh'); } return true;
    case 'lance':
      B.vx = Math.cos(B.aimA) * 780; B.vy = Math.sin(B.aimA) * 780; B.walk += dt * 20;
      if (!B.hitP && d < B.r + P.r + 14) { B.hitP = true; hurtPlayer(28, B.x, B.y, 700); }
      for (const e of G.enemies) if (!e.dead && Math.hypot(e.x - B.x, e.y - B.y) < e.r + 34) damageEnemy(e, 90, B.aimA, 500, 'heavy');
      if (Math.random() < .8) part({ k: 'smoke', x: B.x, y: B.y, vx: rnd(-20, 20), vy: rnd(-20, 20), life: .5, s: 9, c: '150,140,120' });
      if (B.t > 1) { B.charging = false; setSt(B, 'recover'); }
      return true;
    case 'sweep': B.vx = B.vy = 0; B.face = Math.atan2(dy, dx); if (B.t > .45 && !B.did) { B.did = true; bossArc(B, 150, 3, 22, 520); } if (B.t > .9) setSt(B, 'walk'); return true;
    case 'rear': B.vx = B.vy = 0; if (B.t > .6 && !B.did) { B.did = true; bossRing(B, 300, 18); addShake(.6); sfx('thud'); dustRing(B.x, B.y, 20, 60); } if (B.t > 1.1) setSt(B, 'walk'); return true;
    case 'combo': {
      B.vx = Math.cos(B.face) * 90; B.vy = Math.sin(B.face) * 90;
      const hits = [.3, .65, 1.05]; for (let i = 0; i < 3; i++) if (B.t > hits[i] && !(B['h' + i])) { B['h' + i] = true; B.face = Math.atan2(P.y - B.y, P.x - B.x); bossArc(B, 125, 2.4, 18); }
      if (B.t > 1.4) { B.h0 = B.h1 = B.h2 = false; setSt(B, 'walk'); } return true;
    }
    case 'bash': B.face = Math.atan2(dy, dx); if (B.t < .3) { B.vx = B.vy = 0; return true; } B.vx = Math.cos(B.face) * 520; B.vy = Math.sin(B.face) * 520; if (!B.did && d < B.r + P.r + 12) { B.did = true; hurtPlayer(16, B.x, B.y, 640); } if (B.t > .65) setSt(B, 'walk'); return true;
    case 'besa': B.vx = B.vy = 0; if (B.t > .55 && !B.did) { B.did = true; bossRing(B, 340, 20, 600); addShake(.5); say('SKËNDERBEU', 'BESA!', 1, 'OATH!'); } if (B.t > 1) setSt(B, 'walk'); return true;
    case 'spears':
      B.vx = B.vy = 0; B.face = Math.atan2(dy, dx);
      if (B.t > .45 && !B.did) { B.did = true; const n = B.phase === 3 ? 5 : 3; for (let i = 0; i < n; i++) { const a = B.face + (i - (n - 1) / 2) * .22; G.eproj.push({ kind: 'spear', x: B.x + Math.cos(a) * 40, y: B.y + Math.sin(a) * 40, vx: Math.cos(a) * 560, vy: Math.sin(a) * 560, r: 10, dmg: 16, life: 2.2 }); } sfx('whoosh'); }
      if (B.t > .9) setSt(B, 'walk'); return true;
    case 'whirl':
      B.face += dt * 18; { const a = Math.atan2(dy, dx); B.vx = Math.cos(a) * 190; B.vy = Math.sin(a) * 190; }
      B.whirlT = (B.whirlT || 0) - dt; if (B.whirlT <= 0) { B.whirlT = .3; G.fx.push({ t: 'slash', x: B.x, y: B.y - 40, a: B.face, arc: 6.2, range: 100, life: .2, max: .2, heavy: true, dir: 1, boss: true }); if (d < 100 + P.r) hurtPlayer(14, B.x, B.y, 420); sfx('whoosh'); }
      if (B.t > 2.4) { setSt(B, 'recover'); B.face = Math.atan2(dy, dx); } return true;
    case 'summon': B.vx = B.vy = 0; if (B.t > .5 && !B.did) { B.did = true; for (let i = 0; i < 4; i++) { const a = rnd(TAU); resolve(spawnEnemy('arber', B.x + Math.cos(a) * 200, B.y + Math.sin(a) * 200, true)); } } if (B.t > 1) setSt(B, 'walk'); return true;
    case 'stunned': B.vx = B.vy = 0; if (B.t > 1.5) setSt(B, 'walk'); return true;
    case 'recover': B.vx = B.vy = 0; if (B.t > .55) setSt(B, 'walk'); return true;
  }
  return true;
}
function drawSkanderbeg(B) {
  const fl = B.flash > 0, fx = Math.cos(B.face) >= 0 ? 1 : -1, moving = Math.abs(B.vx) + Math.abs(B.vy) > 5, sw = moving ? Math.sin(B.walk) : 0;
  const br = fl ? '#fff' : '#5e6f57', brl = fl ? '#fff' : '#8a9c7e', brd = fl ? '#fff' : '#3f4c3a', gold = '#d9c38a';
  const glow = ctx.createRadialGradient(B.x, B.y - 60, 10, B.x, B.y - 60, 120); glow.addColorStop(0, 'rgba(220,200,140,.18)'); glow.addColorStop(1, 'rgba(220,200,140,0)'); ctx.fillStyle = glow; circ(B.x, B.y - 60, 120); ctx.fill();
  shadow(B.x, B.y, B.mounted ? 50 : 26, B.mounted ? 16 : 10, .45);
  const s = 2.1;
  ctx.save(); ctx.translate(B.x, B.y); ctx.scale(fx * s, s);
  if (B.mounted) {
    const rear = B.st === 'rear' ? -.35 : 0; ctx.rotate(rear);
    ctx.fillStyle = brd; ctx.fillRect(-16 + sw * 3, -14, 3.5, 14); ctx.fillRect(10 - sw * 3, -14, 3.5, 14); ctx.fillStyle = br; ctx.fillRect(-11 - sw * 3, -14, 3.5, 14); ctx.fillRect(14 + sw * 3, -14, 3.5, 14);
    ctx.fillStyle = br; ctx.beginPath(); ctx.ellipse(0, -18, 19, 8, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(14, -22); ctx.lineTo(24, -36); ctx.lineTo(30, -33); ctx.lineTo(22, -18); ctx.fill(); ctx.beginPath(); ctx.ellipse(28, -34, 6, 3.5, .4, 0, TAU); ctx.fill();
    ctx.strokeStyle = brl; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-18, -20); ctx.quadraticCurveTo(-26, -14, -24, -4); ctx.stroke();
    ctx.translate(0, -20);
  }
  if (!B.mounted) { ctx.fillStyle = brd; ctx.fillRect(-6 + sw * 3, -16, 5, 16); ctx.fillRect(1 - sw * 3, -16, 5, 16); }
  // cape
  ctx.fillStyle = fl ? '#fff' : '#4a5a44'; ctx.beginPath(); ctx.moveTo(-6, -34); ctx.quadraticCurveTo(-18, -18 + Math.sin(G.time * 4) * 2, -14, -2); ctx.lineTo(-4, -14); ctx.fill();
  // armoured torso
  ctx.fillStyle = br; rrect(-8, -36, 16, 22, 4); ctx.fill(); ctx.strokeStyle = brl; ctx.lineWidth = 1; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-7, -31 + i * 5); ctx.lineTo(7, -31 + i * 5); ctx.stroke(); }
  // long beard and face
  ctx.fillStyle = brl; circ(1, -42, 6.5); ctx.fill(); ctx.fillStyle = br; ctx.beginPath(); ctx.moveTo(-3, -40); ctx.quadraticCurveTo(2, -26, 7, -40); ctx.fill();
  // goat-horned helmet
  ctx.fillStyle = br; ctx.beginPath(); ctx.arc(1, -45, 7, Math.PI, 0); ctx.fill();
  ctx.strokeStyle = brl; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-3, -50); ctx.quadraticCurveTo(-9, -58, -4, -63); ctx.quadraticCurveTo(-1, -59, -3, -55); ctx.stroke();
  ctx.fillStyle = gold; ctx.beginPath(); ctx.moveTo(1, -60); ctx.lineTo(-2, -52); ctx.lineTo(4, -52); ctx.fill();
  // sword
  let sa = .5 + sw * .1; if (B.st === 'sweep' || B.st === 'combo') sa = -1.2 + (B.t % .4) * 6; if (B.st === 'whirl') sa = G.time * 20; if (B.st === 'besa') sa = -1.57;
  ctx.save(); ctx.translate(6, -30); ctx.rotate(sa);
  ctx.fillStyle = brd; ctx.fillRect(0, -2, 6, 4); ctx.fillStyle = gold; ctx.fillRect(5, -5, 2, 10); ctx.fillStyle = fl ? '#fff' : '#cfd7d0'; ctx.beginPath(); ctx.moveTo(7, -2); ctx.lineTo(40, -1); ctx.lineTo(44, 0); ctx.lineTo(40, 1); ctx.lineTo(7, 2); ctx.fill();
  ctx.restore();
  if (!B.mounted) { ctx.fillStyle = brd; ctx.beginPath(); ctx.ellipse(-8, -26, 5, 8, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#c8102e'; ctx.beginPath(); ctx.ellipse(-8, -26, 3, 5.5, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#111'; ctx.fillRect(-9, -27, 2, 3); }
  ctx.restore();
  if (B.st === 'lanceWind') { ctx.save(); ctx.translate(B.x, B.y); ctx.rotate(B.aimA); ctx.fillStyle = 'rgba(255,40,30,.22)'; ctx.fillRect(0, -36, 800, 72); ctx.restore(); }
  if (B.bubble) drawBubble(B.x, B.y - (B.mounted ? 190 : 150), B.bubble.text);
}
function drawBossX(B) {
  if (B.dying) return drawBossDying(B);
  if (B.type === 'babarokka') drawBabarokka(B);
  else if (B.type === 'tribi') drawTribi(B);
  else if (B.type === 'skanderbeg') drawSkanderbeg(B);
}
// defeat cinematic for the non-QTE bosses
function bossDefeat(B) {
  G.state = 'bossDead'; G.stateT = 0; B.dying = true; B.st = 'dying'; B.t = 0; B.vx = B.vy = 0;
  for (const e of G.enemies) { e.dead = true; part({ k: 'corpse', x: e.x, y: e.y, life: 2, s: e.r, c: e.suit[0], skin: e.skin, face: e.face, type: e.type }); }
  G.enemies = []; G.eproj = []; G.lobs = []; G.smogs = []; G.targeting = false; P.grabbed = null;
  G.subs = []; G.sub = null; music(null); sfx('roar'); addShake(1); G.flash = .7;
  const lines = {
    babarokka: [['BABAROKKA', 'Jo... jo! Kthehem n\'oxhak... po ju kthehem!', "No... no! Back to the chimney... I'll be back!"], ['FLAMUR', 'Fli, Babarokka. Fli.', 'Sleep, Babarokka. Sleep.']],
    tribi: [['TRIBI', 'OK OK! M\'fal! Po kthehem n\'Londër...', "OK OK! Sorry! I'm going back to London..."], ['TRIBI', 'A mundem me marrë nji burek për rrugë?', 'Can I take a burek for the road?'], ['FLAMUR', 'Merre. E paguj ti.', "Take it. You're paying."]],
    skanderbeg: [['SKËNDERBEU', 'Mjaft. Luftove si arbër.', 'Enough. You fought like an Arbër.'], ['SKËNDERBEU', 'Prishtina asht n\'duar t\'mira.', 'Prishtina is in good hands.'], ['FLAMUR', 'Hajde bac, po t\'qes nji burek te Lagom.', "Come on, uncle, I'll buy you a burek at Lagom."]]
  }[B.type] || [];
  for (const [w, t, tr] of lines) say(w, t, 3, tr);
  banner(BOSS_DEFS[B.type].name, 'DEFEATED', 3.2);
}
function updateBossDead(dt) {
  const B = G.boss; B.t += dt;
  G.camT = { x: B.x, y: B.y - 40, z: baseZoom() * 1.35 }; G.letter = Math.min(1, G.letter + dt * 2);
  if (B.type === 'babarokka' && Math.random() < .8) part({ k: 'smoke', x: B.x + rnd(-30, 30), y: B.y - rnd(0, 120), vx: rnd(-20, 20), vy: -rnd(60, 140), life: 2, s: rnd(14, 26), c: '25,25,25' });
  if (G.stateT > 9.5 || (G.stateT > 3 && inp.skipP && !G.subs.length)) { G.letter = 0; G.camT = null; if (G.mode === 'endless') endlessBossDone(); else chapterComplete(); }
}
function drawBossDying(B) {
  const p = Math.min(1, B.t / 2);
  if (B.type === 'babarokka') { ctx.save(); ctx.globalAlpha = 1 - p; drawBabarokka(Object.assign({}, B, { dying: false, st: 'walk', vx: 0, vy: 0, bubble: null })); ctx.restore(); return; }
  if (B.type === 'tribi') { const b = Object.assign({}, B, { dying: false, st: 'lidl', vx: 0, vy: 0, bubble: null, inCar: false, hidden: false }); drawTribi(b); txt('🍥', B.x + 18, B.y - 72, 18, '#fff', 'center', FB); return; }
  if (B.type === 'skanderbeg') { ctx.save(); ctx.translate(0, 14 * p); drawSkanderbeg(Object.assign({}, B, { dying: false, st: 'besa', mounted: false, vx: 0, vy: 0, bubble: null })); ctx.restore(); }
}

// ---------------------------------------------------------------------
//  CHAPTERS, STORY, MODES
// ---------------------------------------------------------------------
function WV(name, sub, counts, o = {}) { return Object.assign({ name, sub, counts, maxAlive: 16, rate: .8, surge: 0, mus: 'wave', pts: [] }, o); }
const CHAPTERS = [
  { map: 'mitrovica', num: 'KAPITULLI I', name: 'NATA E PARË', en: 'The First Night', boss: 'bodybuilder', place: 'Mitrovica',
    waves: [WV('WAVE I', 'THE NIGHT SHIFT', { walker: 20, runner: 6 }, { maxAlive: 12, rate: .95 }),
      WV('WAVE II', 'THE RIVERBANKS', { walker: 24, runner: 12, spitter: 6, waiter: 4 }, { maxAlive: 18, rate: .7, mus: 'wave2' }),
      WV('WAVE III', 'RUSH HOUR', { walker: 22, runner: 12, taxi: 3, influencer: 3, brute: 3 }, { maxAlive: 22, rate: .6 }),
      WV('WAVE IV', 'THE HORDE', { walker: 30, runner: 18, spitter: 8, brute: 6, bloater: 8, taxi: 2, influencer: 2 }, { maxAlive: 30, rate: .42, surge: 17, mus: 'w3' })] },
  { map: 'obiliq', num: 'KAPITULLI II', name: 'OXHAQET', en: 'The Chimneys', boss: 'babarokka', place: 'Obiliq',
    waves: [WV('WAVE I', 'SHIFT CHANGE AT KOSOVA A', { walker: 18, soot: 8, runner: 6 }, { maxAlive: 14, rate: .85 }),
      WV('WAVE II', 'ROADWORKS', { walker: 22, roadworker: 6, spitter: 6, shepherd: 2 }, { maxAlive: 20, rate: .65, mus: 'wave2' }),
      WV('WAVE III', 'THE ASH', { soot: 14, runner: 12, brute: 6, bloater: 6, taxi: 2 }, { maxAlive: 24, rate: .55 }),
      WV('WAVE IV', 'BLACK SMOKE', { walker: 30, soot: 14, runner: 16, brute: 6, bloater: 8, roadworker: 4, influencer: 2 }, { maxAlive: 32, rate: .4, surge: 16, mus: 'w3' })] },
  { map: 'bregu', num: 'KAPITULLI III', name: 'GUSHTI', en: 'August', boss: 'tribi', place: 'Bregu i Diellit',
    waves: [WV('WAVE I', 'THE COUSINS LAND', { walker: 20, cousin: 10, waiter: 4 }, { maxAlive: 16, rate: .8 }),
      WV('WAVE II', 'CONTENT CREATORS', { influencer: 5, runner: 14, spitter: 6, taxi: 3, walker: 12 }, { maxAlive: 22, rate: .6, mus: 'wave2' }),
      WV('WAVE III', 'THE VILLAGE CAME TOO', { shepherd: 3, roadworker: 5, brute: 5, cousin: 10, walker: 14 }, { maxAlive: 26, rate: .55 }),
      WV('WAVE IV', 'BANESAT E BARDHA', { walker: 30, cousin: 14, runner: 16, brute: 7, bloater: 8, taxi: 3, influencer: 3, waiter: 4 }, { maxAlive: 34, rate: .4, surge: 15, mus: 'w3' })] },
  { map: 'pallati', num: 'KAPITULLI IV', name: 'SKËNDERBEU', en: 'Skanderbeg', boss: 'skanderbeg', place: 'Prishtina', bossAt: 'statue',
    waves: [WV('WAVE I', 'NEWBORN', { walker: 26, runner: 12, influencer: 3, waiter: 4 }, { maxAlive: 20, rate: .7 }),
      WV('WAVE II', 'SHESHI NËNA TEREZË', { brute: 6, bloater: 6, taxi: 3, spitter: 8, cousin: 8, walker: 14 }, { maxAlive: 26, rate: .55, mus: 'wave2' }),
      WV('WAVE III', 'EVERYONE CAME TO PRISHTINA', { walker: 34, runner: 20, soot: 10, cousin: 10, brute: 8, bloater: 8, taxi: 3, influencer: 3, roadworker: 4, shepherd: 2 }, { maxAlive: 36, rate: .38, surge: 14, mus: 'w3' })] }
];
const NAR = 'NARRATOR';
const BOSSNAMES = ['BABAROKKA', 'TRIBI', 'SKËNDERBEU'];
const STORY = {
  0: [[NAR, 'MITROVICA. 03:12 AM.'], [NAR, 'Three months ago the "Olympia" gym started selling a new protein powder. Black. Gritty. Cheap.'], [NAR, 'Tonight the whole city has gains... and no pulse.'],
    ['FLAMUR', 'Nana thojke: mos ha gjana prej palestrës. E kishte hak.', 'Nana always said: never eat anything from a gym. She was right.'], [NAR, 'Flamur Beqiri Xhojhj ibn Dian takes his grandfather\'s sickle off the wall.']],
  1: [[NAR, 'The label on the Bodybuilder\'s tub: "OLYMPIA PROTEIN — 100% COAL ASH. MADE IN OBILIQ."'], ['FLAMUR', 'Proteinë prej hirit të Kosovës A?! Qa po ndodh n\'kët vend?', "Protein made from Kosova A's ash?! What is happening in this country?"],
    [NAR, 'Something lives in the chimneys of the power plant. Every grandmother in Kosovo knows its name.'], ['FLAMUR', 'Babarokka... nana m\'thojke qe vjen nëse s\'flej.', "Babarokka... my nana said he'd come if I didn't sleep."], [NAR, 'Flamur hasn\'t slept in two days.']],
  2: [[NAR, 'Babarokka was only the factory. Someone was shipping the powder to the diaspora gyms of London, Zürich and Stuttgart.'], [NAR, 'It is August. The diaspora is coming home. The motorway from Germany is one long queue of BMWs.'],
    ['FLAMUR', 'E di kush e ka bo këtë. Ai që e vodhi biçikletën teme n\'94.', 'I know who did this. The guy who stole my bike in \'94.'], [NAR, 'Bregu i Diellit. Banesat e Bardha. Tribi is home.']],
  3: [[NAR, 'Tribi talked. Fast. "The protein money paid for a ritual, bruv. Some wedding singers wanted Skanderbeg back for the summer season."'], [NAR, 'In Prishtina, the bronze horse on the square has started to breathe.'],
    ['FLAMUR', 'Skënderbeu?! Me u ngjall tash?! Më duhet nji makiato... e nji burek.', 'Skanderbeg?! Coming back to life now?! I need a macchiato... and a burek.']],
  end: [[NAR, 'The bronze knight puts down his sword.'], [NAR, 'At Lagom, Flamur Beqiri Xhojhj ibn Dian and Gjergj Kastrioti Skënderbeu share a burek. Skanderbeg orders a second one.'],
    ['SKËNDERBEU', 'Ky burek... ma i mirë se n\'Krujë.', 'This burek... better than in Krujë.'], ['FLAMUR', 'Mos i thuj askujt.', "Don't tell anyone."], [NAR, 'MITROVICE MASSACRE — THE END. Unless the diaspora comes back next August.']],
  wedding: [[NAR, 'Saturday night. Lagom, Mitrovica. Flamur\'s cousin is getting married.'], ['FLAMUR', 'Dasma e kushëririt tem... e zombitë erdhën pa ftesë!', "My cousin's wedding... and the zombies came uninvited!"],
    ['DAJA', 'Mos e ndal muzikën, Flamur! Nëse ndalet tupani, ndalet dasma!', "Don't let the music stop, Flamur! If the drum stops, the wedding stops!"]],
  endless: [[NAR, 'Pallati i Rinisë dhe Sporteve, Prishtina.'], [NAR, 'The horde never ends. Neither does Flamur.'], ['FLAMUR', 'Sa t\'vijnë. Kam burek për gjithë natën.', "Let them come. I've got burek for the whole night."]]
};
function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem('mm_' + k)); localStorage.setItem('mm_' + k, JSON.stringify(v)); } catch (e) { return null; } }
function unlocked() { return Math.max(1, store('unlocked') || 1, QS.has('all') ? 4 : 0); }

function startMode(mode, ch = 0, carry = null) {
  const mapId = mode === 'story' ? CHAPTERS[ch].map : mode === 'wedding' ? 'mitrovica' : 'pallati';
  loadMap(mapId); freshState();
  G.mode = mode; G.chapter = ch; G.state = 'card'; G.stateT = 0;
  initExplore(carry);
  if (mode === 'wedding') { const a = MAP.anchors.wedding || MAP.anchors.start, sp = freeNear(a[0], a[1], 60); START.x = sp.x; START.y = sp.y + 120; }
  if (mode === 'endless') { G.endlessBossMul = .6; }
  P.x = START.x; P.y = START.y; cam.x = P.x; cam.y = P.y;
  if (QS.has('streaks')) G.charges = { k: 2, f: 2, d: 2, b: 2, a: 1 };
  const lines = mode === 'story' ? STORY[ch] : STORY[mode];
  showCard(lines, () => beginMode());
  music('story');
}
function beginMode() {
  G.state = 'play';
  if (G.mode === 'wedding') setupWedding();
  const st = QS.get('start');
  if (st === 'boss' && G.mode === 'story') { startBossIntro(); return; }
  if (st === 'qte' && G.mode === 'story') { startBossIntro(); G.bi.line = 99; G.boss.x = P.x + 200; G.boss.y = P.y + 40; G.boss.hp = 30; G.boss.phase = 3; return; }
  startWave(st && /^w\d$/.test(st) ? +st[1] - 1 : 0);
}
function showCard(lines, done) { G.state = 'card'; G.card = { lines, i: 0, t: 0, done, spoken: -1 }; G.subs = []; G.sub = null; }
function updateCard(dt) {
  const c = G.card; c.t += dt;
  const L = c.lines[c.i];
  if (c.spoken !== c.i) { c.spoken = c.i; if (L[0] !== NAR) speak(L[1], L[0]); }
  if ((inp.skipP && c.t > .35) || c.t > Math.max(3.5, L[1].length * .065)) { c.i++; c.t = 0; if (c.i >= c.lines.length) { G.card = null; if (VOICE.ok) speechSynthesis.cancel(); c.done(); } }
}
function drawCard() {
  const c = G.card; if (!c) return; const small = W < 640;
  ctx.fillStyle = 'rgba(4,5,9,.82)'; ctx.fillRect(0, 0, W, H);
  if (G.mode === 'story') { const ch = CHAPTERS[G.chapter]; if (G.chapterEnd) txt('FUNDI', W / 2, H * .18, small ? 40 : 64, '#d7263d', 'center', FT, 5); else { txt(ch.num + ' — ' + ch.name, W / 2, H * .18, small ? 30 : 52, '#d7263d', 'center', FT, 5); txt(ch.en.toUpperCase() + '  •  ' + ch.place.toUpperCase(), W / 2, H * .18 + 30, small ? 13 : 17, '#ddd', 'center', FT, 3); } }
  else txt(G.mode === 'wedding' ? 'DASMA — WEDDING NIGHT' : 'PALLATI I RINISË — ENDLESS', W / 2, H * .18, small ? 30 : 52, '#d7263d', 'center', FT, 5);
  const maxW = Math.min(760, W - 50);
  for (let k = Math.max(0, c.i - 1); k <= c.i; k++) {
    const L = c.lines[k], y = H * .55 + (k - c.i) * (small ? 96 : 116), a = k === c.i ? clamp(c.t * 4, 0, 1) : .3;
    ctx.globalAlpha = a;
    if (L[0] !== NAR) txt(L[0] === 'FLAMUR' ? 'FLAMUR (GEGËRISHT)' : L[0], W / 2, y - 26, 14, L[0] === 'FLAMUR' ? '#9fd3ff' : '#ffcf4a', 'center', FT);
    wrapText(L[1], W / 2, y, maxW, small ? 16 : 21, L[0] === NAR ? '#f4efe4' : '#fff', L[0] === NAR ? `italic 400 ${small ? 16 : 21}px ${FB}` : `700 ${small ? 16 : 21}px ${FB}`);
    if (L[2]) wrapText(L[2], W / 2, y + (small ? 22 : 26), maxW, small ? 13 : 15, '#b9c2cc', `italic 400 ${small ? 13 : 15}px ${FB}`);
  }
  ctx.globalAlpha = 1;
  txt((isTouch ? 'TAP' : 'CLICK / ENTER') + ' TO CONTINUE', W - 20, H - 18, 13, 'rgba(255,255,255,.55)', 'right', FB);
}
function wrapText(s, x, y, maxW, size, col, font) {
  ctx.font = font; ctx.fillStyle = col; ctx.textAlign = 'center';
  const words = s.split(' '); let line = '', yy = y, lines = [];
  for (const w of words) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; }
  lines.push(line); yy = y - (lines.length - 1) * size * .6;
  for (const l of lines) { ctx.fillText(l, x, yy); yy += size * 1.25; }
  ctx.textAlign = 'left';
}
// waves per mode
function curWave(i) {
  if (G.mode === 'story') return CHAPTERS[G.chapter].waves[i];
  if (G.mode === 'wedding') return WEDDING_WAVES[i];
  return endlessWave(i);
}
function waveTotal() { return G.mode === 'story' ? CHAPTERS[G.chapter].waves.length : G.mode === 'wedding' ? WEDDING_WAVES.length : 9999; }
const CLEAR_LINES = [["A kaq ishit? Nana jem bjen ma fort me okllaj.", "Is that all? My nana hits harder with a rolling pin."], ["Dora m'u lodh. Drapni jo.", "My arm's tired. The sickle isn't."],
  ['Ku ishim? A! Te burekat.', 'Where were we? Ah! The bureks.'], ['Kjo ishte ma e randë se rruga Prishtinë–Mitrovicë.', 'That was harder than the Prishtina–Mitrovica road.'], ['Hajt, edhe nji valë.', 'Come on, one more wave.']];
function afterBreak() {
  if (G.mode === 'endless') { startWave(G.wave + 1); return; }
  if (G.wave < waveTotal() - 1) startWave(G.wave + 1);
  else if (G.mode === 'wedding') weddingWin();
  else startBossIntro();
}
function chapterComplete() {
  if (G.finished) return; G.finished = true;
  if (G.mode === 'story') store('unlocked', Math.max(unlocked(), G.chapter + 2));
  G.state = 'chapterDone'; G.stateT = 0; G.letter = 0; G.camT = null; music('fest');
  G.score += 5000;
}
function afterChapterDone() {
  if (G.mode !== 'story') { toMenu(); return; }
  if (G.chapter >= CHAPTERS.length - 1) { G.chapterEnd = true; G.state = 'card'; showCard(STORY.end, () => { G.state = 'victory'; G.stateT = 0; G.finalWin = true; music('fest'); }); return; }
  startMode('story', G.chapter + 1, { lek: G.lek || 0, up: G.up, max: P.max });
}
function toMenu() { freshState(); G.state = 'menu'; G.stateT = 0; G.menu = { list: 'main', i: 0 }; music('title'); }

// --- WEDDING NIGHT ---------------------------------------------------
const WEDDING_WAVES = [
  WV('VALA I', 'KANAGJEGJI — HENNA NIGHT', { walker: 18, runner: 6, waiter: 3 }, { maxAlive: 14, rate: .8, mus: 'wedding' }),
  WV('VALA II', 'KRUSHQIT — THE GROOM\'S PARTY', { walker: 20, cousin: 8, runner: 8, influencer: 2 }, { maxAlive: 18, rate: .65, mus: 'wedding' }),
  WV('VALA III', 'NUSJA — THE BRIDE ARRIVES', { walker: 20, runner: 10, spitter: 6, brute: 4, taxi: 2 }, { maxAlive: 22, rate: .55, mus: 'wedding' }),
  WV('VALA IV', 'VALLJA E MADHE', { walker: 24, runner: 14, bloater: 6, brute: 5, shepherd: 2, waiter: 4 }, { maxAlive: 26, rate: .5, mus: 'wedding' }),
  WV('VALA V', 'DASMA E MADHE', { walker: 34, runner: 18, cousin: 10, brute: 8, bloater: 8, taxi: 3, influencer: 3 }, { maxAlive: 34, rate: .38, surge: 15, mus: 'wedding' })
];
function setupWedding() {
  const a = MAP.anchors.wedding || MAP.anchors.start, sp = freeNear(a[0], a[1], 70);
  G.band = { x: sp.x, y: sp.y, r: 46, hp: 500, max: 500, hitT: 0 };
  G.dancers = []; for (let i = 0; i < 10; i++) G.dancers.push({ a: i / 10 * TAU, suit: pick(SUITS), skin: pick(['#d6a47a', '#c9956c', '#e0b48c']), hit: new Map() });
  G.valleT = 30; G.valle = 0;
}
function enemyTarget(e) {
  if (G.band && G.band.hp > 0) { const db = Math.hypot(G.band.x - e.x, G.band.y - e.y), dp = Math.hypot(P.x - e.x, P.y - e.y); if (db < dp * .9 && db < 900) return G.band; }
  return P;
}
function updateWedding(dt) {
  const B = G.band; if (!B) return;
  B.hitT -= dt;
  G.valleT -= dt;
  if (G.valleT <= 0 && !G.valle) { G.valle = 8; banner('VALLE E MADHE!', 'THE UNCLES STARTED A VALLE — IT TRAMPLES EVERYTHING', 2.4); say('DAJA', 'Hajt n\'valle, burra!', 1.6, 'Into the dance, men!'); sfx('ready'); }
  if (G.valle > 0) { G.valle -= dt; if (G.valle <= 0) { G.valle = 0; G.valleT = 32; } }
  const R = G.valle > 0 ? 250 : 100, spd = G.valle > 0 ? 1.6 : .5;
  for (const d of G.dancers) {
    d.a += dt * spd; d.x = B.x + Math.cos(d.a) * R; d.y = B.y + Math.sin(d.a) * R * .7;
    if (G.valle > 0) for (const e of G.enemies) if (!e.dead && Math.hypot(e.x - d.x, e.y - d.y) < e.r + 16 && (d.hit.get(e) || 0) < G.time) { d.hit.set(e, G.time + .5); damageEnemy(e, 60, d.a + Math.PI / 2, 380, 'heavy'); }
  }
  if (B.hp <= 0 && G.state !== 'dead') { G.bandDead = true; playerDie(); }
}
function damageBand(dmg) { const B = G.band; if (!B || G.god) return; B.hp -= dmg; B.hitT = .2; if (Math.random() < .3) say('DAJA', pick(['Mbroje bandën, Flamur!', 'Tupani! Mos e lsho tupanin!', 'Çiftelia u këput!']), 1.6, pick(['Protect the band, Flamur!', "The drum! Don't let the drum stop!", 'A çifteli string snapped!'])); }
function drawWedding() {
  const B = G.band; if (!B) return;
  // stage, string lights and tables
  ctx.fillStyle = 'rgba(120,90,60,.5)'; ctx.beginPath(); ctx.ellipse(B.x, B.y, 120, 80, 0, 0, TAU); ctx.fill();
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .3, x = B.x + Math.cos(a) * 180, y = B.y + Math.sin(a) * 130; ctx.fillStyle = '#f1ece0'; ctx.beginPath(); ctx.ellipse(x, y - 10, 22, 12, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#c8102e'; ctx.fillRect(x - 3, y - 18, 6, 6); }
  ctx.strokeStyle = 'rgba(255,230,150,.6)'; ctx.lineWidth = 1;
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; ctx.beginPath(); ctx.moveTo(B.x, B.y - 120); ctx.quadraticCurveTo(B.x + Math.cos(a) * 80, B.y - 60 + Math.sin(a) * 40, B.x + Math.cos(a) * 150, B.y + Math.sin(a) * 100 - 40); ctx.stroke(); for (let k = 1; k < 6; k++) { const t = k / 6; ctx.fillStyle = (k + i + (G.time * 4 | 0)) % 2 ? '#ffd86a' : '#ff7a7a'; circ(lerp(B.x, B.x + Math.cos(a) * 150, t), lerp(B.y - 120, B.y + Math.sin(a) * 100 - 40, t) + Math.sin(t * Math.PI) * 18, 2); ctx.fill(); } }
  ctx.fillStyle = '#8b6b4a'; ctx.fillRect(B.x - 2, B.y - 124, 4, 124); drawFlagAL(B.x + 2, B.y - 124, 34, 24, G.time);
  // the band: tupan and çifteli
  for (const [ox, kind] of [[-26, 'tupan'], [26, 'cifteli']]) {
    const x = B.x + ox, y = B.y; shadow(x, y, 12, 5);
    ctx.fillStyle = '#2b2b2e'; ctx.fillRect(x - 6, y - 15, 5, 13); ctx.fillRect(x + 1, y - 15, 5, 13);
    ctx.fillStyle = B.hitT > 0 ? '#fff' : kind === 'tupan' ? '#7a1f1f' : '#1f3a6b'; rrect(x - 8, y - 32, 16, 18, 4); ctx.fill();
    ctx.fillStyle = '#d6a47a'; circ(x + 1, y - 38, 6.5); ctx.fill(); ctx.fillStyle = '#f4efe4'; ctx.beginPath(); ctx.ellipse(x, y - 43, 6.8, 4.4, 0, Math.PI, 0); ctx.fill();
    if (kind === 'tupan') { const hitp = Math.abs(Math.sin(G.time * 9)); ctx.fillStyle = '#c9a26a'; ctx.beginPath(); ctx.ellipse(x + 12, y - 24, 7, 11, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#5a3a1a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 6, y - 30); ctx.lineTo(x + 14 + hitp * 4, y - 40 + hitp * 10); ctx.stroke(); }
    else { ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 10, y - 20); ctx.lineTo(x + 18, y - 44); ctx.stroke(); ctx.fillStyle = '#8a5a2b'; ctx.beginPath(); ctx.ellipse(x - 9, y - 19, 6, 4, -.7, 0, TAU); ctx.fill(); }
  }
  // dancers in a valle line, linked by handkerchiefs
  ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1.5; ctx.beginPath(); G.dancers.forEach((d, i) => { const y = d.y - 26; if (i) ctx.lineTo(d.x, y); else ctx.moveTo(d.x, y); }); ctx.stroke();
  for (const d of G.dancers) { const step = Math.sin(G.time * 8 + d.a * 3) * 2; shadow(d.x, d.y, 10, 4); ctx.fillStyle = '#222'; ctx.fillRect(d.x - 5 + step, d.y - 13, 4, 12); ctx.fillRect(d.x + 1 - step, d.y - 13, 4, 12); ctx.fillStyle = d.suit[0]; rrect(d.x - 7, d.y - 29, 14, 17, 3); ctx.fill(); ctx.fillStyle = d.skin; circ(d.x, d.y - 35, 5.5); ctx.fill(); }
  if (G.valle > 0) { ctx.strokeStyle = `rgba(255,215,120,${.4 + Math.sin(G.time * 12) * .2})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(B.x, B.y, 250, 175, 0, 0, TAU); ctx.stroke(); }
}
function weddingWin() { G.state = 'victory'; G.stateT = 0; G.weddingWin = true; music('fest'); store('wedding', Math.max(store('wedding') || 0, G.score)); }

// --- ENDLESS -----------------------------------------------------------
const ENDLESS_BOSSES = ['bodybuilder', 'babarokka', 'tribi', 'skanderbeg'];
function endlessWave(i) {
  const n = i + 1, c = { walker: 14 + n * 4, runner: 3 + n * 2 };
  if (n >= 2) c.spitter = 2 + n; if (n >= 3) { c.waiter = 2 + (n >> 1); c.cousin = n; } if (n >= 4) { c.brute = 1 + (n >> 1); c.taxi = 1 + (n >> 2); c.influencer = 1 + (n >> 2); }
  if (n >= 6) { c.bloater = n >> 1; c.soot = n; c.roadworker = 1 + (n >> 2); } if (n >= 8) c.shepherd = 1 + (n >> 3); if (n >= 10) c.arber = n >> 1;
  return WV('VALA ' + n, n % 5 === 0 ? 'BOSS WAVE' : 'PALLATI I RINISË', c, { maxAlive: Math.min(48, 14 + n * 2), rate: Math.max(.22, .8 - n * .04), surge: n >= 4 ? Math.max(10, 18 - n * .5) : 0, mus: n % 3 === 0 ? 'w3' : 'endless' });
}
function endlessBossWave() { return (G.wave + 1) % 5 === 0; }
function endlessBossDone() { G.endlessBossMul = (G.endlessBossMul || .6) + .2; G.state = 'break'; G.breakT = 5; G.stateT = 0; G.boss = null; banner('BOSS DOWN', 'NEXT WAVE IN 5', 2.5); music('endless'); P.hp = Math.min(P.max, P.hp + 40); }
function endlessSaveBest() { const b = store('endless') || { wave: 0, score: 0 }; const nb = { wave: Math.max(b.wave, G.wave + 1), score: Math.max(b.score, G.score) }; store('endless', nb); return nb; }

// --- MENU --------------------------------------------------------------
function menuItems() {
  const m = G.menu;
  if (m.list === 'main') return [
    { label: 'HISTORIA', sub: 'STORY — 4 CHAPTERS', go: () => { m.list = 'story'; m.i = 0; } },
    { label: 'DASMA', sub: 'WEDDING NIGHT — KEEP THE BAND PLAYING', go: () => startMode('wedding') },
    { label: 'PALLATI I RINISË', sub: 'ENDLESS — HOW LONG CAN YOU LAST?' + (store('endless') ? '  BEST: WAVE ' + store('endless').wave : ''), go: () => startMode('endless') },
    { label: 'KREDITË', sub: 'CREDITS', go: () => { m.list = 'credits'; m.i = 0; } }];
  if (m.list === 'story') { const u = unlocked(); return CHAPTERS.map((c, i) => ({ label: c.num + ' — ' + c.name, sub: i < u ? c.en.toUpperCase() + '  •  ' + c.place.toUpperCase() : '🔒 FINISH THE PREVIOUS CHAPTER', locked: i >= u, go: () => { if (i < u) startMode('story', i); } })).concat([{ label: 'MBRAPA', sub: 'BACK', go: () => { m.list = 'main'; m.i = 0; } }]); }
  return [{ label: 'MBRAPA', sub: 'BACK', go: () => { m.list = 'main'; m.i = 0; } }];
}
function menuLayout() { const items = menuItems(), small = W < 640, top = G.menu.list === 'credits' ? H * .8 : H * (small ? .36 : .4), gap = small ? 60 : 66; return items.map((it, i) => ({ ...it, x: W / 2, y: top + i * gap, w: Math.min(560, W - 40), h: gap - 10 })); }
function updateMenu(dt) {
  const m = G.menu, L = menuLayout();
  if (kp.ArrowDown || kp.KeyS) { m.i = (m.i + 1) % L.length; sfx('click'); }
  if (kp.ArrowUp || kp.KeyW) { m.i = (m.i - 1 + L.length) % L.length; sfx('click'); }
  if (kp.Escape && m.list !== 'main') { m.list = 'main'; m.i = 0; }
  if (!isTouch && mouse.moved) L.forEach((it, i) => { if (Math.abs(mouse.x - it.x) < it.w / 2 && Math.abs(mouse.y - it.y) < it.h / 2) m.i = i; });
  let pickI = -1;
  if (kp.Enter || kp.Space) pickI = m.i;
  if (mouse.lp) L.forEach((it, i) => { if (Math.abs(mouse.x - it.x) < it.w / 2 && Math.abs(mouse.y - it.y) < it.h / 2) pickI = i; });
  if (tp.any && G.lastTap) L.forEach((it, i) => { if (Math.abs(G.lastTap.x - it.x) < it.w / 2 && Math.abs(G.lastTap.y - it.y) < it.h / 2) pickI = i; });
  if (pickI >= 0 && G.stateT > .25) { m.i = pickI; sfx('qok'); L[pickI].go(); G.stateT = 0; }
}
function drawMenu() {
  const small = W < 640, m = G.menu;
  const g2 = ctx.createLinearGradient(0, 0, 0, H); g2.addColorStop(0, 'rgba(5,5,10,.7)'); g2.addColorStop(1, 'rgba(5,5,10,.9)'); ctx.fillStyle = g2; ctx.fillRect(0, 0, W, H);
  const big = small ? 46 : 80;
  txt('MITROVICE', W / 2, H * .13 + big * .5, big, '#f4efe4', 'center', FT, 7); txt('MASSACRE', W / 2, H * .13 + big * 1.35, big, '#d7263d', 'center', FT, 7);
  if (m.list === 'credits') {
    const lines = ['MUSIC — original arrangements in the style of traditional valle (Rugova, Tropoja, Kosovar wedding)', 'Traditional dance forms are public domain; melodies newly written for this game', 'MAPS — © OpenStreetMap contributors, ODbL', 'Mitrovica • Obiliq • Bregu i Diellit • Prishtina', 'All characters are fictional. Adem Jashari appears with respect, as an ally.'];
    lines.forEach((l, i) => wrapText(l, W / 2, H * .38 + i * 34, W - 40, small ? 13 : 16, '#ddd', `400 ${small ? 13 : 16}px ${FB}`));
  }
  const L = menuLayout();
  L.forEach((it, i) => {
    const sel = i === m.i, y = it.y;
    ctx.fillStyle = sel ? 'rgba(215,38,61,.85)' : 'rgba(0,0,0,.55)'; rrect(it.x - it.w / 2, y - it.h / 2, it.w, it.h, 8); ctx.fill();
    if (sel) { ctx.strokeStyle = '#ffcf4a'; ctx.lineWidth = 2; ctx.stroke(); }
    txt(it.label, it.x, y + 2, small ? 20 : 26, it.locked ? '#888' : '#fff', 'center', FT);
    txt(it.sub, it.x, y + (small ? 17 : 20), small ? 10 : 12, it.locked ? '#777' : '#f1dcc0', 'center', FB);
  });
  txt(isTouch ? 'TAP TO CHOOSE' : '▲▼ / MOUSE TO CHOOSE • ENTER / CLICK TO START • ESC BACK', W / 2, H - 20, 12, 'rgba(255,255,255,.5)', 'center', FB);
}

// ---------------------------------------------------------------------
//  HUD
// ---------------------------------------------------------------------
drawStreaks = function (small) {
  if (isTouch) { txt('KILLSTREAK ' + G.streak, 16, 132, 16, '#ffe08a', 'left', FT, 3); return; }
  const x = 16, y = H - 178;
  txt('KILLSTREAK  ' + G.streak, x, y - 6, 20, '#ffe08a', 'left', FT, 3);
  STREAKS.forEach((S, i) => {
    const yy = y + i * 28, ready = G.charges[S.key] > 0, got = G.cyc[S.key];
    ctx.fillStyle = ready ? `rgba(255,${180 + Math.sin(G.time * 8) * 40},60,.9)` : 'rgba(0,0,0,.55)'; rrect(x, yy, 236, 23, 5); ctx.fill();
    ctx.fillStyle = ready ? '#1b1206' : '#fff'; ctx.font = `14px ${FT}`; ctx.fillText((i + 1) + '  ' + S.name + (G.charges[S.key] > 1 ? '  x' + G.charges[S.key] : ''), x + 8, yy + 16);
    if (!ready) { bar(x + 166, yy + 8, 62, 6, got ? 1 : G.streak / S.need, got ? '#666' : '#ffb347'); txt(got ? 'USED' : S.need + '', x + 197, yy + 7, 9, '#ccc', 'center', FB); }
    else txt('READY', x + 228, yy + 16, 14, '#1b1206', 'right', FT);
  });
};
function drawHUDX() {
  const small = W < 640, playable = ['play', 'break', 'boss'].includes(G.state);
  if (G.state === 'menu') { drawMenu(); return true; }
  if (G.state === 'card') { drawCard(); return true; }
  if (playable && G.tip) {
    G.tip.t += 1 / 60; const a = clamp(Math.min(G.tip.t * 3, (5 - G.tip.t) * 2), 0, 1);
    if (a <= 0 && G.tip.t > 1) G.tip = null; else { ctx.globalAlpha = a; const y = small ? 250 : (G.state === 'boss' ? 104 : 78); ctx.fillStyle = 'rgba(0,0,0,.6)'; rrect(W / 2 - 210, y - 18, 420, 42, 8); ctx.fill(); txt(G.tip.title, W / 2, y, 18, '#ff9a6a', 'center', FT); txt(G.tip.sub, W / 2, y + 17, 12, '#eee', 'center', FB); ctx.globalAlpha = 1; }
  }
  if (playable && G.band) { const w = Math.min(320, W - 40); txt('BANDA — TUPANI & ÇIFTELIA', W / 2, H - (isTouch ? 330 : 112), 14, '#ffd98a', 'center', FT, 3); bar(W / 2 - w / 2, H - (isTouch ? 324 : 106), w, 10, G.band.hp / G.band.max, G.band.hp < G.band.max * .3 ? '#ff3b2f' : '#ffcf4a'); if (G.valle > 0) txt('VALLE E MADHE  ' + G.valle.toFixed(1), W / 2, H - (isTouch ? 300 : 82), 14, '#ffd98a', 'center', FT, 3); }
  if (playable && G.mode === 'endless') { const b = store('endless'); txt('VALA ' + (G.wave + 1) + (b ? '   •   BEST ' + b.wave : ''), W / 2, small ? 160 : 92, 16, '#ffcf4a', 'center', FT, 3); }
  if (G.state === 'bossDead') return false;
  if (G.state === 'chapterDone') { drawChapterDone(); return true; }
  return false;
}
function drawChapterDone() {
  const a = Math.min(1, G.stateT * .8), small = W < 640; ctx.fillStyle = `rgba(5,5,10,${a * .8})`; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = a;
  const ch = CHAPTERS[G.chapter] || { num: '', name: '' };
  txt(G.mode === 'endless' ? 'BOSS DOWN' : ch.num + ' — E KRYER', W / 2, H * .2, small ? 40 : 72, '#ffcf4a', 'center', FT, 6);
  txt(G.mode === 'story' ? ch.name + ' — CHAPTER COMPLETE' : '', W / 2, H * .2 + 32, small ? 15 : 20, '#f4efe4', 'center', FT, 3);
  const t = G.runT, stats = [['TIME', Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0')], ['ZOMBIES SLAIN', G.kills], ['BEST KILLSTREAK', G.bestStreak], ['MAX COMBO', 'x' + G.maxCombo], ['DEATHS', G.deaths], ['SCORE', G.score.toLocaleString()]];
  if (G.chapter === 0 && G.mode === 'story') stats.splice(4, 0, ['AIRSTRIKE RANK', G.qteRank]);
  const bw = Math.min(440, W - 40), bx = W / 2 - bw / 2, by = H * .32;
  ctx.fillStyle = 'rgba(0,0,0,.5)'; rrect(bx, by, bw, stats.length * 30 + 20, 10); ctx.fill();
  stats.forEach(([k, v], i) => { txt(k, bx + 20, by + 34 + i * 30, 20, '#bbb', 'left', FT); txt(String(v), bx + bw - 20, by + 34 + i * 30, 22, '#fff', 'right', FT); });
  if (G.stateT > 1.5) { ctx.globalAlpha = .5 + Math.sin(G.time * 4) * .5; txt((isTouch ? 'TAP' : 'CLICK') + (G.chapter < CHAPTERS.length - 1 ? ' — NEXT CHAPTER' : ' — THE ENDING'), W / 2, H - 40, 24, '#ffe08a', 'center', FT, 3); }
  ctx.globalAlpha = 1;
}
drawTitle = function () {
  const g2 = ctx.createLinearGradient(0, 0, 0, H); g2.addColorStop(0, 'rgba(5,5,10,.55)'); g2.addColorStop(.5, 'rgba(5,5,10,.25)'); g2.addColorStop(1, 'rgba(5,5,10,.85)');
  ctx.fillStyle = g2; ctx.fillRect(0, 0, W, H);
  const small = W < 640, big = small ? 64 : Math.min(150, W / 7);
  ctx.save(); ctx.translate(W / 2, H * .34);
  txt('MITROVICE', 0, 0, big, '#f4efe4', 'center', FT, 8); txt('MASSACRE', 0, big * .86, big, '#d7263d', 'center', FT, 8);
  ctx.restore();
  txt('MITROVICA • OBILIQ • BREGU I DIELLIT • PRISHTINA', W / 2, H * .34 + big * 1.3, small ? 13 : 20, '#ddd', 'center', FT, 3);
  const a = .5 + Math.sin(G.time * 4) * .5;
  ctx.globalAlpha = .4 + a * .6; txt(isTouch ? 'TAP TO START' : 'CLICK OR PRESS ANY KEY', W / 2, H * .72, small ? 24 : 32, '#ffe08a', 'center', FT, 4); ctx.globalAlpha = 1;
  const ctl = isTouch || small ? ['LEFT STICK move • SLASH combo • HEAVY hold to charge', 'ROLL dodge • 1–5 killstreaks'] : ['WASD move   •   MOUSE aim   •   LMB slash combo (fire with a gun)   •   RMB hold heavy attack   •   SPACE / SHIFT roll', '1 Kalashnikov  •  2 FMJ  •  3 Diaspora Strike  •  4 Carpet bomb  •  5 Legjenda  •  Q swap  •  P pause  •  M mute  •  − / + music volume  •  N music on/off  •  V voices'];
  ctl.forEach((l, i) => txt(l, W / 2, H * .82 + i * 22, small ? 12 : 14, '#bbb', 'center', FB, 3));
  txt('Music: original arrangements of traditional valle. Maps © OpenStreetMap contributors.', W / 2, H - 16, 11, '#777', 'center', FB);
};
const _drawVictory = drawVictory;
drawVictory = function () {
  if (G.mode === 'story' && !G.finalWin) return _drawVictory();
  const a = Math.min(1, G.stateT * .8), small = W < 640; ctx.fillStyle = `rgba(5,5,10,${a * .8})`; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = a;
  if (G.weddingWin) { txt('DASMA U KRY!', W / 2, H * .25, small ? 52 : 96, '#ffcf4a', 'center', FT, 7); txt('THE BAND NEVER STOPPED. THE COUPLE IS MARRIED. EVERYONE IS SWEATY.', W / 2, H * .25 + 36, small ? 13 : 18, '#f4efe4', 'center', FT, 3); }
  else { txt('FUNDI', W / 2, H * .25, small ? 64 : 120, '#ffcf4a', 'center', FT, 7); txt('THE END — MITROVICA, OBILIQ, BREGU I DIELLIT AND PRISHTINA ARE SAFE', W / 2, H * .25 + 36, small ? 13 : 18, '#f4efe4', 'center', FT, 3); }
  txt('SCORE ' + G.score.toLocaleString() + '   •   ZOMBIES ' + G.kills + '   •   BEST STREAK ' + G.bestStreak, W / 2, H * .5, small ? 15 : 20, '#fff', 'center', FT, 3);
  const credits = ['STARRING  FLAMUR BEQIRI XHOJHJ IBN DIAN', 'WITH  THE BODYBUILDER • BABAROKKA • TRIBI • GJERGJ KASTRIOTI SKËNDERBEU', 'AND  ADEM JASHARI, WITH RESPECT', 'AIR SUPPORT  EAGLE FLIGHT • SOMALILAND AIR WING • THE DIASPORA', 'MUSIC  ORIGINAL VALLE ARRANGEMENTS (TRADITIONAL FORMS, PUBLIC DOMAIN)', 'MAPS  © OPENSTREETMAP CONTRIBUTORS', 'CATERING  LAGOM • BUREKTORE 24H'];
  credits.forEach((c, i) => txt(c, W / 2, H * .6 + i * 22, small ? 11 : 14, '#aaa', 'center', FB));
  if (G.stateT > 2) { ctx.globalAlpha = .5 + Math.sin(G.time * 4) * .5; txt(isTouch ? 'TAP FOR THE MENU' : 'CLICK FOR THE MENU', W / 2, H - 36, 24, '#ffe08a', 'center', FT, 3); }
  ctx.globalAlpha = 1;
};

// test shortcut: ?mode=story&ch=2 | wedding | endless
if (QS.get('mode')) setTimeout(() => startMode(QS.get('mode'), +(QS.get('ch') || 0)), 30);

// ---------------------------------------------------------------------
//  EXPLORATION: Lek, real shops, discoveries, supply drops
// ---------------------------------------------------------------------
const LORE = [
  [/Ura e Ibrit/, 'The main bridge over the Ibër, joining the south and the north of Mitrovica.'],
  [/Isa Boletini/, 'Isa Boletini (1864–1916), a leader of the Albanian national movement, born in Boletin near Mitrovica.'],
  [/Minator/, 'The Trepça miners\' and partisans\' monument on the hill, designed by Bogdan Bogdanović (1973).'],
  [/Isa Beg|Bajram Pasha/, 'One of the old mosques in the centre of Mitrovica.'],
  [/Aqua Park/, 'The water park on the banks of the Ibër.'],
  [/Adem Jashari/, 'Mitrovica\'s main stadium, home of KF Trepça and KF Trepça \'89.'],
  [/Lumi Ibër/, 'The Ibër rises in Montenegro and flows on through Mitrovica.'],
  [/Sitnic/, 'The Sitnica joins the Ibër at Mitrovica.'],
  [/Muzeu i Mitrovic/, 'The Mitrovica city museum.'],
  [/Kosova A/, 'A lignite power plant built from the 1960s, often called one of Europe\'s dirtiest.'],
  [/Xhavit Haziri/, 'The central square of Obiliq.'],
  [/Banesat e Bardha/, 'The white apartment blocks of Kodra e Diellit.'],
  [/Pallati i Rinis/, 'Prishtina\'s Palace of Youth and Sports, opened in 1977.'],
  [/NEWBORN/, 'Unveiled on 17 February 2008, the day Kosovo declared independence. Repainted every year.'],
  [/Heroinat/, 'A memorial to the women who lived through the war, made of 20,000 pins.'],
  [/Skënderbe/, 'Gjergj Kastrioti Skënderbeu (1405–1468), the national hero of the Albanians.'],
  [/Nëna Terez|Nëna Terezë/, 'Named after Mother Teresa (1910–1997), born to an Albanian family in Skopje.'],
  [/Katedralja/, 'The Cathedral of Saint Mother Teresa, consecrated in 2017.'],
  [/Ibrahim Rugova/, 'Ibrahim Rugova (1944–2006), the first President of Kosovo.'],
  [/Ismail Qemali/, 'Ismail Qemali (1844–1919), who declared Albania\'s independence in 1912.'],
  [/Hasan Prishtina/, 'Hasan Prishtina (1873–1933), a leader of the Albanian independence movement.']
];
const KIND_EN = { museum: 'Museum', attraction: 'Sight', artwork: 'Public art', theatre: 'Theatre', library: 'Library', townhall: 'Town hall', station: 'Railway station', stadium: 'Stadium', park: 'Park', square: 'Square', arts_centre: 'Arts centre', gallery: 'Gallery', water_park: 'Water park', place_of_worship: 'Place of worship', historic: 'Statue', label: 'Landmark', statue: 'Statue', miners: 'Monument', skanderbeg: 'Statue', newborn: 'Monument', bridge: 'Bridge' };
function loreFor(name) { for (const [re, t] of LORE) if (re.test(name)) return t; return null; }

const SHOP_STOCK = {
  food: ['qebapa', 'burek', 'flija'], bakery: ['burek', 'pite', 'bakllava'], cafe: ['makiato', 'caj'], pharmacy: ['medkit', 'vitamina'],
  clothes: ['xhakete', 'patika'], shoes: ['patika', 'xhakete'], jewelry: ['zinxhir'], phone: ['kusherinjte', 'rimbushje'], market: ['kalash', 'fmj', 'burek'],
  hair: ['fade'], fuel: ['radio', 'makiato'], shop: ['burek', 'makiato', 'patika']
};
const ITEMS = {
  burek: { n: 'Burek me mish', en: '+35 health', p: 15, use: () => heal(35) },
  pite: { n: 'Pite', en: '+50 health', p: 20, use: () => heal(50) },
  qebapa: { n: 'Qebapa', en: '+70 health', p: 30, use: () => heal(70) },
  flija: { n: 'Flija', en: '+15 max health and full heal', p: 60, use: () => { P.max += 15; P.hp = P.max; } },
  bakllava: { n: 'Bakllava', en: 'sugar rush: +30% damage for 40 s', p: 25, use: () => { G.buffs.dmg = 40; heal(20); } },
  makiato: { n: 'Makiato', en: '+30% speed for 40 s', p: 10, use: () => { G.buffs.spd = 40; } },
  caj: { n: 'Çaj rusi', en: '+3 health per second for 30 s', p: 15, use: () => { G.buffs.regen = 30; } },
  medkit: { n: 'Kuti e ndihmës së parë', en: 'full heal', p: 50, use: () => { P.hp = P.max; } },
  vitamina: { n: 'Vitamina', en: '+10 max health', p: 40, use: () => { P.max += 10; heal(10); } },
  patika: { n: 'Patika të reja', en: 'permanent +8% speed (max 3)', p: 60, max: 3, key: 'spd', use: () => { G.up.spd++; } },
  xhakete: { n: 'Xhaketë lëkure', en: 'permanent -12% damage taken (max 3)', p: 90, max: 3, key: 'arm', use: () => { G.up.arm++; } },
  zinxhir: { n: 'Zinxhir ari', en: '+25% Lek from everything (max 2)', p: 80, max: 2, key: 'lek', use: () => { G.up.lek++; } },
  kusherinjte: { n: 'Thirr kushërinjtë', en: 'a Diaspora Strike', p: 140, use: () => { G.charges.d = (G.charges.d || 0) + 1; } },
  rimbushje: { n: 'Rimbushje', en: 'refill your rifle', p: 40, use: () => { if (P.gun) P.ammo = P.maxAmmo; else G.charges.k++; } },
  kalash: { n: 'Kalashnikov (Tirona)', en: 'a Kalashnikov', p: 70, use: () => { G.charges.k++; } },
  fmj: { n: 'Fishekë FMJ', en: 'an FMJ Kalash', p: 120, use: () => { G.charges.f++; } },
  fade: { n: 'Fade i ri', en: 'confidence: +20 max health', p: 40, use: () => { P.max += 20; heal(20); } },
  radio: { n: 'Radio e pilotit', en: 'a carpet bomb', p: 220, use: () => { G.charges.b++; } }
};
function heal(n) { P.hp = Math.min(P.max, P.hp + n); }
function lekMul() { return 1 + .25 * (G.up ? G.up.lek : 0); }
function addLek(n, x, y) { n = Math.round(n * lekMul()); G.lek = (G.lek || 0) + n; if (x !== undefined) floater(x, y - 40, '+' + n + ' LEK', '#9dff7a', 14, .8); }
function initExplore(carry) {
  G.lek = carry ? carry.lek : 0; G.up = carry ? { ...carry.up } : { spd: 0, arm: 0, lek: 0 }; G.buffs = { dmg: 0, spd: 0, regen: 0 };
  if (carry) P.max = carry.max;
  P.hp = P.max;
  G.found = new Set(); G.crate = null; G.shopOpen = null;
  const n = landmarks.filter(L => L.kind !== 'square').length + sights.length; G.foundTotal = n;
}
// coins from kills
const _killEnemy2 = killEnemy;
killEnemy = function (e, src, a) {
  const was = e.dead; _killEnemy2(e, src, a);
  if (!was && e.dead && G.mode && (G.state === 'play' || G.state === 'boss') && Math.random() < (e.type === 'brute' || e.type === 'taxi' ? 1 : .3))
    G.pickups.push({ x: e.x + rnd(-8, 8), y: e.y + rnd(-8, 8), t: 0, kind: 'lek', v: e.type === 'brute' || e.type === 'taxi' ? 12 : rint(2, 5) });
};
function updateExplore(dt) {
  if (!G.up) return;
  // buffs
  for (const k in G.buffs) G.buffs[k] = Math.max(0, G.buffs[k] - dt);
  if (G.buffs.regen > 0) heal(3 * dt);
  // pickups: lek magnet
  for (const p of G.pickups) if (p.kind === 'lek' && !p.taken) { const d = Math.hypot(p.x - P.x, p.y - P.y); if (d < 90) { p.x += (P.x - p.x) * dt * 8; p.y += (P.y - p.y) * dt * 8; } if (d < 22) { p.taken = true; addLek(p.v, P.x, P.y); sfx('pickup'); } }
  // discoveries
  for (const L of landmarks) if (L.kind !== 'square' && !G.found.has(L.name) && Math.hypot(L.x - P.x, L.y - P.y) < 200) discover(L.name, KIND_EN[L.kind] || 'Landmark', 50);
  for (const s of sights) if (!G.found.has(s.name) && Math.hypot(s.x - P.x, s.y - P.y) < 150) discover(s.name, KIND_EN[s.kind] || 'Sight', 25);
  // banks and ATMs pay out once per wave
  for (const s of shops) if (s.cat === 'bank' && s.visitedWave !== G.wave && Math.hypot(s.door.x - P.x, s.door.y - P.y) < 40) { s.visitedWave = G.wave; addLek(rint(30, 60), P.x, P.y); sfx('qok'); floater(P.x, P.y - 70, s.name.toUpperCase(), '#9fd3ff', 13, 1.2); }
  // nearest shop door for the prompt
  G.nearShop = null; let bd = 46;
  for (const s of shops) { if (s.cat === 'bank') continue; const d = Math.hypot(s.door.x - P.x, s.door.y - P.y); if (d < bd) { bd = d; G.nearShop = s; } }
  if (G.nearShop && (kp.KeyE || tp.shop) && G.state !== 'bossIntro') openShop(G.nearShop);
  // supply drop
  if (G.state === 'play' && G.ws && !G.crate && G.ws.t > 12 && !G.ws.crateDone) spawnCrate();
  const c = G.crate;
  if (c) {
    c.t += dt;
    if (c.t > 2.2 && Math.hypot(c.x - P.x, c.y - P.y) < 34) {
      G.ws && (G.ws.crateDone = true); G.crate = null; sfx('ready'); addShake(.1);
      if (Math.random() < .55) { const v = rint(70, 140); addLek(v, P.x, P.y); banner('PAKO NGA DIASPORA', '+' + Math.round(v * lekMul()) + ' LEK', 1.8); }
      else { const k = pick(['k', 'k', 'f', 'd']); G.charges[k] = (G.charges[k] || 0) + 1; banner('PAKO NGA DIASPORA', { k: 'TIRANA KALASHNIKOV', f: 'FMJ KALASH', d: 'DIASPORA STRIKE' }[k], 1.8); }
    }
    if (G.state !== 'play') G.crate = null;
  }
}
function discover(name, kind, lek) {
  G.found.add(name); addLek(lek); G.score += 250; sfx('qperfect');
  G.disc = { name, kind, lore: loreFor(name), t: 0 };
}
function spawnCrate() {
  for (let i = 0; i < 80; i++) {
    const c = rint(0, GW * GH - 1); if (blocked[c] || flow[c] < 22 || flow[c] > 50) continue;
    G.crate = { x: (c % GW + .5) * CELL, y: ((c / GW | 0) + .5) * CELL, t: 0 }; G.ws.crateDone = true;
    say('KUSHËRIRI', 'Flamur! Ta lshuem nji pako me parashutë! Shiko hartën!', 2.6, 'Flamur! We dropped you a parcel by parachute! Check the map!'); return;
  }
}
function drawCrate() {
  const c = G.crate; if (!c) return;
  const fall = Math.max(0, 1 - c.t / 2.2), z = fall * 320;
  ctx.fillStyle = `rgba(0,0,0,${.25 + (1 - fall) * .2})`; ctx.beginPath(); ctx.ellipse(c.x, c.y, 16, 7, 0, 0, TAU); ctx.fill();
  ctx.save(); ctx.translate(c.x, c.y - z);
  if (fall > 0) { ctx.strokeStyle = '#ddd'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-12, -14); ctx.lineTo(0, -60); ctx.lineTo(12, -14); ctx.stroke(); ctx.fillStyle = '#c8102e'; ctx.beginPath(); ctx.arc(0, -60, 26, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(-4, -84, 8, 24); }
  ctx.fillStyle = '#7a5a2b'; ctx.fillRect(-14, -24, 28, 24); ctx.fillStyle = '#5a4020'; ctx.fillRect(-14, -14, 28, 3); ctx.fillRect(-2, -24, 4, 24);
  ctx.fillStyle = '#fff'; ctx.font = `8px ${FT}`; ctx.fillText('DIASPORA', -12, -3);
  ctx.restore();
  if (fall <= 0) { ctx.strokeStyle = `rgba(157,255,122,${.5 + Math.sin(G.time * 6) * .3})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(c.x, c.y, 30, 14, 0, 0, TAU); ctx.stroke(); }
}
// --- the shop screen (pauses the action)
function openShop(s) {
  G.shopOpen = { s, stock: (SHOP_STOCK[s.cat] || SHOP_STOCK.shop).map(k => ({ k, ...ITEMS[k] })), msg: '' };
  sfx('click'); if (VOICE.ok) speechSynthesis.cancel();
  speak(pick(['Mirë se vjen!', 'Urdhëro!', 'Çka t\'duhet, vlla?']), 'DAJA', true);
}
function shopCan(it) { return (G.lek || 0) >= it.p && !(it.max && G.up[it.key] >= it.max); }
function buyItem(it) {
  if (it.max && G.up[it.key] >= it.max) { G.shopOpen.msg = 'You already have the most of these.'; sfx('qbad'); return; }
  if ((G.lek || 0) < it.p) { G.shopOpen.msg = 'Not enough Lek. Kill zombies, find banks and supply drops.'; sfx('qbad'); return; }
  G.lek -= it.p; it.use(); sfx('pickup'); G.shopOpen.msg = 'Bought: ' + it.n + '.';
}
function shopLayout() {
  const so = G.shopOpen, w = Math.min(520, W - 30), h = 96 + so.stock.length * 54 + 40, x = W / 2 - w / 2, y = H / 2 - h / 2;
  return { x, y, w, h, rows: so.stock.map((it, i) => ({ it, x: x + 16, y: y + 84 + i * 54, w: w - 32, h: 46 })), close: { x: x + w - 40, y: y + 12, w: 28, h: 28 } };
}
function updateShop() {
  const so = G.shopOpen, L = shopLayout();
  const tap = mouse.lp ? { x: mouse.x, y: mouse.y } : tp.any && G.lastTap ? G.lastTap : null;
  for (let i = 0; i < so.stock.length; i++) if (kp['Digit' + (i + 1)]) buyItem(so.stock[i]);
  if (tap) {
    for (const r of L.rows) if (tap.x > r.x && tap.x < r.x + r.w && tap.y > r.y && tap.y < r.y + r.h) buyItem(r.it);
    const c = L.close; if (tap.x > c.x && tap.x < c.x + c.w && tap.y > c.y && tap.y < c.y + c.h) G.shopOpen = null;
    if (tap.x < L.x || tap.x > L.x + L.w || tap.y < L.y || tap.y > L.y + L.h) G.shopOpen = null;
  }
  if (kp.Escape || kp.KeyE && G.shopOpen && G.shopOpen.t > .2) G.shopOpen = null;
  if (G.shopOpen) G.shopOpen.t = (G.shopOpen.t || 0) + 1 / 60;
}
function drawShop() {
  const so = G.shopOpen; if (!so) return; const L = shopLayout(), col = SHOP_COL[so.s.cat] || '#333';
  ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#15171c'; rrect(L.x, L.y, L.w, L.h, 12); ctx.fill(); ctx.fillStyle = col; rrect(L.x, L.y, L.w, 64, 12); ctx.fill(); ctx.fillRect(L.x, L.y + 50, L.w, 14);
  txt(so.s.name.toUpperCase(), L.x + 18, L.y + 32, 26, '#fff', 'left', FT); txt(MAP.name + '  •  ' + { food: 'restaurant', cafe: 'café', bakery: 'bakery', pharmacy: 'pharmacy', clothes: 'clothes shop', shoes: 'shoe shop', jewelry: 'jeweller', phone: 'phone shop', market: 'market', hair: 'barber', fuel: 'petrol station', shop: 'shop' }[so.s.cat], L.x + 18, L.y + 52, 12, 'rgba(255,255,255,.8)', 'left', FB);
  txt('LEK ' + (G.lek || 0), L.x + L.w - 54, L.y + 38, 22, '#9dff7a', 'right', FT);
  txt('✕', L.close.x + 14, L.close.y + 21, 20, '#fff', 'center', FB);
  for (let i = 0; i < L.rows.length; i++) {
    const r = L.rows[i], it = r.it, ok = shopCan(it), maxed = it.max && G.up[it.key] >= it.max;
    ctx.fillStyle = ok ? 'rgba(255,255,255,.08)' : 'rgba(255,255,255,.03)'; rrect(r.x, r.y, r.w, r.h, 8); ctx.fill();
    txt((isTouch ? '' : (i + 1) + '  ') + it.n, r.x + 12, r.y + 20, 18, ok ? '#fff' : '#777', 'left', FT);
    txt(it.en + (it.max ? '  (' + G.up[it.key] + '/' + it.max + ')' : ''), r.x + 12, r.y + 37, 12, ok ? '#cfd6e0' : '#666', 'left', FB);
    txt(maxed ? 'MAX' : it.p + ' LEK', r.x + r.w - 12, r.y + 29, 18, ok ? '#9dff7a' : '#a55', 'right', FT);
  }
  txt(so.msg || (isTouch ? 'Tap an item to buy. Tap outside to leave.' : 'Press 1–' + L.rows.length + ' or click to buy. E or Esc to leave.'), W / 2, L.y + L.h - 16, 13, '#ffe08a', 'center', FB);
}
function drawExploreHUD() {
  if (!G.up) return; const small = W < 640;
  const y0 = isTouch ? 168 : 92;
  txt('LEK ' + (G.lek || 0), 16, y0, 18, '#9dff7a', 'left', FT, 3);
  const b = []; if (G.buffs.spd > 0) b.push('MAKIATO ' + Math.ceil(G.buffs.spd)); if (G.buffs.dmg > 0) b.push('SUGAR RUSH ' + Math.ceil(G.buffs.dmg)); if (G.buffs.regen > 0) b.push('ÇAJ ' + Math.ceil(G.buffs.regen));
  if (G.up.spd || G.up.arm || G.up.lek) b.push((G.up.spd ? 'PATIKA x' + G.up.spd + ' ' : '') + (G.up.arm ? 'XHAKETË x' + G.up.arm + ' ' : '') + (G.up.lek ? 'ZINXHIR x' + G.up.lek : ''));
  if (b.length) txt(b.join('  •  '), 16, y0 + 17, 12, '#ffe08a', 'left', FB, 3);
  if (!isTouch || !small) txt('ZBULIME ' + G.found.size + ' / ' + G.foundTotal, W - 16, small ? 150 : 214, 14, '#9fd3ff', 'right', FT, 3);
  if (G.nearShop && !G.shopOpen) { const s = G.nearShop; txt((isTouch ? 'TAP HYR' : 'E — HYR') + ':  ' + s.name.toUpperCase(), W / 2, H / 2 + 62, 18, '#fff', 'center', FT, 4); }
  if (G.disc) {
    const d = G.disc; d.t += 1 / 60; const a = clamp(Math.min(d.t * 3, (5.5 - d.t) * 2), 0, 1);
    if (a <= 0 && d.t > 1) G.disc = null;
    else { ctx.globalAlpha = a; const w = Math.min(520, W - 30), y = H * .2; ctx.fillStyle = 'rgba(10,14,20,.8)'; rrect(W / 2 - w / 2, y, w, d.lore ? 74 : 52, 10); ctx.fill(); ctx.strokeStyle = '#9fd3ff'; ctx.lineWidth = 1.5; ctx.stroke(); txt('ZBULUAR — ' + d.kind.toUpperCase(), W / 2, y + 18, 12, '#9fd3ff', 'center', FB); txt(d.name.toUpperCase(), W / 2, y + 40, 20, '#fff', 'center', FT); if (d.lore) wrapText(d.lore, W / 2, y + 60, w - 30, 12, '#cfd6e0', `italic 400 12px ${FB}`); ctx.globalAlpha = 1; }
  }
  // arrow to the supply drop when it is off screen
  if (G.crate) { const s = worldToScreen(G.crate.x, G.crate.y); if (s.x < 20 || s.x > W - 20 || s.y < 20 || s.y > H - 20) { const a = Math.atan2(s.y - H / 2, s.x - W / 2), r = Math.min(W, H) * .42; ctx.save(); ctx.translate(W / 2 + Math.cos(a) * r, H / 2 + Math.sin(a) * r); ctx.rotate(a); ctx.fillStyle = '#9dff7a'; ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-8, -9); ctx.lineTo(-8, 9); ctx.fill(); ctx.restore(); } }
}
function drawMinimapX(x, y, s) {
  if (!G.up) return;
  ctx.fillStyle = '#ffcf4a'; for (const sh of shops) if (sh.cat !== 'bank') ctx.fillRect(x + sh.x * s - .5, y + sh.y * s - .5, 1.5, 1.5);
  ctx.fillStyle = '#5ab0ff'; for (const sh of shops) if (sh.cat === 'bank') ctx.fillRect(x + sh.x * s - 1, y + sh.y * s - 1, 2, 2);
  for (const L of [...landmarks.filter(l => l.kind !== 'square'), ...sights]) { const f = G.found.has(L.name); ctx.fillStyle = f ? 'rgba(159,211,255,.5)' : '#fff'; ctx.font = `700 ${f ? 7 : 9}px ${FB}`; ctx.textAlign = 'center'; ctx.fillText(f ? '•' : '?', x + L.x * s, y + L.y * s + 3); ctx.textAlign = 'left'; }
  if (G.crate) { ctx.fillStyle = '#9dff7a'; circ(x + G.crate.x * s, y + G.crate.y * s, 3 + Math.sin(G.time * 6)); ctx.fill(); }
}
