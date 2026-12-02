'use strict';
/* =====================================================================
   CHAPTER V — SHËNGJINI
   A day at the beach with the family, after the road trip. Sunburnt
   tourists, swimmers coming out of the sea, the corn seller, and the man
   who owns every sunbed on the beach.
   ===================================================================== */
Object.assign(ETYPES, {
  turist: { hp: 50, spd: 52, dmg: 10, r: 15, score: 15 },
  notari: { hp: 36, spd: 118, dmg: 9, r: 13, score: 20 },
  misri: { hp: 46, spd: 58, dmg: 9, r: 14, score: 25 }
});
Object.assign(ZNAMES, { turist: 'TURISTI I DJEGUR', notari: 'NOTARI', misri: 'SHITËSI I MISRIT' });
Object.assign(ZINTRO, { turist: 'SUNBURNT. SLOW. SMELLS OF SUN CREAM.', notari: 'COMES OUT OF THE SEA. FAST.', misri: 'THROWS HOT CORN ON THE COB' });

CHAPTERS.push({ map: 'shengjin', num: 'KAPITULLI V', name: 'SHËNGJINI', en: 'The Beach', boss: 'sezlong', place: 'Shëngjin', roadtrip: true,
  waves: [WV('WAVE I', 'LUNGOMARE', { walker: 14, turist: 12, runner: 6 }, { maxAlive: 16, rate: .8 }),
    WV('WAVE II', 'PLAZHI', { turist: 12, notari: 8, misri: 5, runner: 10, walker: 8 }, { maxAlive: 22, rate: .62, mus: 'wave2' }),
    WV('WAVE III', 'PORTI', { turist: 14, notari: 10, misri: 6, brute: 5, bloater: 6, cousin: 6, runner: 12, walker: 10 }, { maxAlive: 30, rate: .45, surge: 16, mus: 'w3' })] });
const TO_BEACH = [[NAR, 'A week later. Mitrovica. 06:00 AM.'], ['BABA', 'Flamur! Ngrihu! Po shkojmë n\'Shëngjin për nji ditë!', "Flamur! Get up! We're going to Shëngjin for the day!"],
  ['FLAMUR', 'Baba... sapo e munda Skënderbeun.', 'Dad... I just beat Skanderbeg.'], ['NANA', 'Edhe? Deti s\'pret. Merri peshqirat.', "So? The sea won't wait. Get the towels."]];
STORY[4] = TO_BEACH;
STORY.arrive = [[NAR, 'Shëngjin. 11:40 AM. 34°C.'], [NAR, 'The beach is full. Every sunbed costs ten euros. And the tourists are not moving like tourists.'],
  ['FLAMUR', 'Edhe këtu?! S\'po m\'lanë as me u la n\'det!', "Here too?! They won't even let me swim!"], ['NANA', 'Flamur, ruaje çadrën! Unë e ruj byrekun.', "Flamur, guard the umbrella! I'll guard the burek."]];
STORY.beachEnd = [[NAR, 'The sunbed man hands back every sunbed in Shëngjin. For free.'], ['BABA', 'Pa pare?! Kjo s\'ka ndodh kurrë n\'histori.', 'For free?! That has never happened in history.'],
  ['NANA', 'Hajde Flamur, hyp n\'det. Por jo menjëherë mbas bukës.', 'Come on, Flamur, get in the sea. But not straight after eating.'], [NAR, 'MITROVICE MASSACRE — THE END. See you next July.']];
BOSSNAMES.push('PRONARI');

// unlocking, the menu, and moving from chapter to chapter
unlocked = function () { return Math.max(1, store('unlocked') || 1, QS.has('all') ? CHAPTERS.length : 0); };
const _startModeB = startMode;
startMode = function (mode, ch = 0, carry = null) {
  _startModeB(mode, ch, carry);
  if (mode === 'story' && CHAPTERS[ch].roadtrip && !QS.get('start') && G.card) G.card.done = () => startRoad(QS.get('km') ? +QS.get('km') : 0);
};
const _afterChapterDoneB = afterChapterDone;
afterChapterDone = function () {
  if (G.mode === 'story' && G.chapter === 3) { G.state = 'card'; const carry = { lek: G.lek || 0, up: G.up, max: P.max }; showCard(STORY.end.slice(0, -1), () => startMode('story', 4, carry)); return; }
  if (G.mode === 'story' && G.chapter === 4) { G.chapterEnd = true; G.state = 'card'; showCard(STORY.beachEnd, () => { G.state = 'victory'; G.stateT = 0; G.finalWin = true; music('fest'); }); return; }
  _afterChapterDoneB();
};

// ---------------------------------------------------------------------
//  beach enemies
// ---------------------------------------------------------------------
const _spawnEnemyB = spawnEnemy;
spawnEnemy = function (type, x, y, rise) {
  const e = _spawnEnemyB(type, x, y, rise);
  if (type === 'turist') { e.skin = pick(['#e0866a', '#e89a7a', '#d9735a']); e.suit = [e.skin, pick(['#1f6fb0', '#e8c33a', '#c8102e', '#2f8f6a', '#f06aa8'])]; e.towel = pick(['#c8102e', '#1f6fb0', '#f2c94c', '#ffffff']); }
  if (type === 'notari') { e.skin = '#86a8a2'; e.suit = [e.skin, '#1f4fa0']; e.wet = 6; }
  if (type === 'misri') { e.suit = ['#f2f2ee', '#c8102e']; e.throwT = rnd(1.8, 3); }
  return e;
};
const _specialAIB = specialAI;
specialAI = function (e, dt, dx, dy, d) {
  if (e.type === 'misri') {
    e.throwT -= dt;
    if (e.throwT <= 0 && d < 440 && d > 110 && los(e, P)) {
      e.throwT = rnd(2.2, 3.2); const a = Math.atan2(dy, dx);
      (G.beachProj = G.beachProj || []).push({ k: 'corn', x: e.x, y: e.y, vx: Math.cos(a) * 420, vy: Math.sin(a) * 420, life: 1.4, spin: 0, dmg: 10 });
      sfx('whoosh'); if (Math.random() < .35) bubbleAt(e, pick(['Misër i zier!', 'Misër, misër!', 'Nji euro misri!', 'I nxehtë, i nxehtë!']));
    }
    if (d < 150) { const a = Math.atan2(-dy, -dx); e.vx = lerp(e.vx, Math.cos(a) * e.spd * .6, dt * 5); e.vy = lerp(e.vy, Math.sin(a) * e.spd * .6, dt * 5); return true; }
    return false;
  }
  if (e.type === 'turist' && Math.random() < .002) bubbleAt(e, pick(['Ku asht kremi?', 'Shezlongu im!', 'Ujë... ujë...', 'Ma jep peshqirin!']));
  if (e.type === 'notari' && e.wet > 0) { e.wet -= dt; if (Math.random() < .3) part({ k: 'blood', x: e.x + rnd(-6, 6), y: e.y, z: 20, vx: 0, vy: 0, vz: -20, life: .4, s: 2, c: '#9fd3e6' }); }
  return _specialAIB(e, dt, dx, dy, d);
};
const _drawZombieExtrasB = drawZombieExtras;
drawZombieExtras = function (e) {
  _drawZombieExtrasB(e);
  const fx = Math.cos(e.face) >= 0 ? 1 : -1, T = e.type;
  if (T === 'turist') {
    ctx.fillStyle = '#111'; ctx.fillRect(e.x - 5 + fx * 2, e.y - 41, 10, 2.5);                                        // sunglasses
    ctx.fillStyle = e.towel; ctx.fillRect(e.x - fx * 8 - 2, e.y - 33, 5, 16);                                       // towel on the shoulder
    ctx.fillStyle = '#f4f4f0'; ctx.beginPath(); ctx.ellipse(e.x, e.y - 30, 7, 2, 0, 0, TAU); ctx.globalAlpha = .35; ctx.fill(); ctx.globalAlpha = 1;   // sun cream
  }
  if (T === 'notari') { ctx.fillStyle = '#1f6fb0'; ctx.beginPath(); ctx.arc(e.x, e.y - 43, 6.5, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#9fe0ff'; ctx.fillRect(e.x - 5 + fx * 2, e.y - 41, 4, 3); ctx.fillRect(e.x + 1 + fx * 2, e.y - 41, 4, 3); }
  if (T === 'misri') {
    ctx.fillStyle = '#c8102e'; ctx.fillRect(e.x - 6, e.y - 47, 12, 4); ctx.fillRect(e.x + fx * 4, e.y - 45, fx * 6, 2);   // cap
    ctx.fillStyle = '#9a9da2'; ctx.fillRect(e.x + fx * 10 - 6, e.y - 26, 12, 11); ctx.fillStyle = '#f2c94c'; for (let i = 0; i < 3; i++) ctx.fillRect(e.x + fx * 10 - 5 + i * 4, e.y - 30, 3, 6);   // bucket of corn
  }
};
function isSea(x, y) { const i = (y / FG | 0) * FW + (x / FG | 0); return i >= 0 && i < fine.length && (fine[i] & 2) !== 0; }
// swimmers walk out of the sea
function updateSeaSpawns(dt) {
  if (MAP.id !== 'shengjin' || G.state !== 'play' || !G.ws) return;
  G.seaT = (G.seaT || 3) - dt; if (G.seaT > 0) return;
  G.seaT = rnd(3.5, 6) / (1 + G.wave * .4);
  for (let k = 0; k < 24; k++) {
    const a = rnd(TAU), r = rnd(220, 520), x = P.x + Math.cos(a) * r, y = P.y + Math.sin(a) * r;
    if (!isSea(x, y)) continue;
    const sp = freeNear(x, y, 14); if (Math.hypot(sp.x - x, sp.y - y) > 220) continue;
    const n = rint(1, 2 + G.wave); for (let i = 0; i < n; i++) { const e = spawnEnemy('notari', sp.x + rnd(-20, 20), sp.y + rnd(-20, 20), true); resolve(e); }
    for (let i = 0; i < 10; i++) part({ k: 'blood', x: sp.x + rnd(-14, 14), y: sp.y, z: 4, vx: rnd(-60, 60), vy: rnd(-60, 60), vz: rnd(60, 160), life: .6, s: 2.5, c: '#cfefff' });
    break;
  }
}
// hot corn and beach umbrellas in the air
function updateBeachProj(dt) {
  if (!G.beachProj) return;
  for (const p of G.beachProj) {
    p.life -= dt; p.spin += dt * 12;
    if (p.k === 'umbrella') {
      p.t += dt; const f = clamp(p.t / p.T, 0, 1); p.x = lerp(p.sx, p.tx, f); p.y = lerp(p.sy, p.ty, f); p.z = Math.sin(Math.PI * f) * 160;
      if (f >= 1 && !p.landed) { p.landed = true; p.life = 5; dustRing(p.x, p.y, 10, 30); sfx('thud'); if (Math.hypot(P.x - p.x, P.y - p.y) < 60) hurtPlayer(14, p.x, p.y, 380); for (const e of G.enemies) if (!e.dead && Math.hypot(e.x - p.x, e.y - p.y) < 50) damageEnemy(e, 40, rnd(TAU), 300, 'boom'); }
      if (p.landed && Math.hypot(P.x - p.x, P.y - p.y) < 22) { const a = Math.atan2(P.y - p.y, P.x - p.x); P.kx += Math.cos(a) * 80; P.ky += Math.sin(a) * 80; }
    } else {
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (solidAt(p.x, p.y)) p.life = 0;
      if (p.life > 0 && Math.hypot(p.x - P.x, p.y - P.y) < P.r + 8 && hurtPlayer(p.dmg, p.x - p.vx, p.y - p.vy, 240)) { p.life = 0; floater(P.x, P.y - 50, 'MISËR!', '#f2c94c', 14, .7); }
    }
  }
  G.beachProj = G.beachProj.filter(p => p.life > 0);
}
function drawBeachProj() {
  if (!G.beachProj) return;
  for (const p of G.beachProj) {
    if (p.k === 'umbrella') {
      const z = p.z || 0; shadow(p.x, p.y, 20, 7, .3);
      ctx.save(); ctx.translate(p.x, p.y - z); if (!p.landed) ctx.rotate(p.spin * .3);
      ctx.strokeStyle = '#ddd'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -46); ctx.stroke();
      for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? '#ffffff' : p.col; ctx.beginPath(); ctx.moveTo(0, -50); ctx.lineTo(-26 + i * 8.6, -40); ctx.lineTo(-26 + (i + 1) * 8.6, -40); ctx.fill(); }
      ctx.restore();
    } else { ctx.save(); ctx.translate(p.x, p.y - 18); ctx.rotate(p.spin); ctx.fillStyle = '#f2c94c'; ctx.beginPath(); ctx.ellipse(0, 0, 9, 4, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#d9a63a'; for (let i = -6; i <= 6; i += 3) ctx.fillRect(i, -3, 1.5, 6); ctx.fillStyle = '#7a9a3a'; ctx.fillRect(-12, -2, 4, 4); ctx.restore(); }
  }
}

// ---------------------------------------------------------------------
//  the family, under their umbrella
// ---------------------------------------------------------------------
const FAMILY_LINES = [
  ['NANA', 'Flamur! Hajde ha nji byrek, pastaj vrit zombie!', 'Flamur! Come eat a burek, then kill zombies!'],
  ['BABA', 'Mos hy n\'det menjëherë mbas bukës!', "Don't go in the sea straight after eating!"],
  ['MOTRA', 'Flamur, bëj nji foto me mua para se me vdekë.', 'Flamur, take a photo with me before we die.'],
  ['BABA', 'Dhjetë euro shezlongu! N\'kohën teme e kishim peshqirin.', 'Ten euros a sunbed! In my day we had a towel.'],
  ['NANA', 'Vere kremin! Je ba si turistat!', "Put sun cream on! You've gone red like the tourists!"],
  ['MOTRA', 'A po vjen ai i misrit? Due nji misër.', 'Is the corn guy coming? I want corn.']
];
function familyPos() { const a = MAP.anchors.family; if (!a) return null; if (!G.famPos) G.famPos = freeNear(a[0], a[1], 40); return G.famPos; }
function updateFamily(dt) {
  if (MAP.id !== 'shengjin' || !['play', 'break', 'boss'].includes(G.state)) return;
  const f = familyPos(); if (!f) return;
  G.famT = (G.famT === undefined ? 12 : G.famT) - dt;
  if (G.famT <= 0 && !G.sub && !G.subs.length) { G.famT = rnd(20, 32); const [w, l, tr] = FAMILY_LINES[(G.famI = ((G.famI || 0) + 1)) % FAMILY_LINES.length]; say(w, l, 2.8, tr); speak(l, w === 'BABA' ? 'DAJA' : 'KUSHËRIRI', false); }
  // Nana throws a burek when you walk past hurt
  if (P.hp < P.max * .5 && Math.hypot(P.x - f.x, P.y - f.y) < 160 && (G.famBurekT = (G.famBurekT || 0) - dt) <= 0) { G.famBurekT = 20; G.pickups.push({ x: f.x + 30, y: f.y + 30, t: 0, kind: 'burek' }); say('NANA', 'Merre, bir! Ha!', 1.6, 'Here, son! Eat!'); }
}
function drawFamily() {
  if (MAP.id !== 'shengjin') return; const f = familyPos(); if (!f) return;
  const x = f.x, y = f.y;
  ctx.fillStyle = '#c8102e'; ctx.fillRect(x - 40, y - 6, 34, 18); ctx.fillStyle = '#1f6fb0'; ctx.fillRect(x + 4, y - 4, 34, 18); ctx.fillStyle = '#f2c94c'; ctx.fillRect(x - 16, y + 16, 30, 14);   // towels
  const sit = (px, py, skin, top, hat) => { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(px, py + 2, 10, 4, 0, 0, TAU); ctx.fill(); ctx.fillStyle = top; rrect(px - 7, py - 20, 14, 18, 5); ctx.fill(); ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(px, py - 25, 6, 0, TAU); ctx.fill(); if (hat) { ctx.fillStyle = hat; ctx.beginPath(); ctx.ellipse(px, py - 30, 9, 3, 0, 0, TAU); ctx.fill(); } };
  sit(x - 24, y + 4, '#c9956c', '#f2f2ee', '#e8d9a8');                  // Baba, in his vest and straw hat
  sit(x + 20, y + 6, '#d9a07c', '#7a3b5a', '#f4f4f0');                  // Nana, headscarf
  sit(x + 2, y + 24, '#e0b090', '#f06aa8', null);                       // Motra, on her phone
  ctx.fillStyle = '#e8c88a'; ctx.beginPath(); ctx.arc(x + 32, y + 2, 8, 0, TAU); ctx.fill(); ctx.strokeStyle = '#b08a4a'; ctx.stroke();   // the burek tray
  ctx.fillStyle = '#111'; ctx.fillRect(x + 6, y + 6, 5, 8);
  // the umbrella
  ctx.strokeStyle = '#ddd'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x, y + 10); ctx.lineTo(x, y - 70); ctx.stroke();
  for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? '#ffffff' : '#c8102e'; ctx.beginPath(); ctx.moveTo(x, y - 78); ctx.lineTo(x - 52 + i * 13, y - 62); ctx.lineTo(x - 52 + (i + 1) * 13, y - 62); ctx.fill(); }
}

// ---------------------------------------------------------------------
//  BOSS: Pronari i Shezlongave, the man who owns every sunbed
// ---------------------------------------------------------------------
BOSS_DEFS.sezlong = { name: 'PRONARI I SHEZLONGAVE', hp: 3600, r: 26, music: 'boss', phases: ['I — 10 EURO SHEZLONGU', 'II — ÇADRAT', 'III — STAFI I PLAZHIT'], voice: 'BOSS_SQ',
  intro: [['PRONARI', 'Hej! Ti! Ku po rri?! Kjo rërë asht e imja!', "Hey! You! Where do you think you're standing?! This sand is mine!"], ['FLAMUR', 'Plazhi asht publik, bre.', 'The beach is public, man.'],
    ['PRONARI', 'Publik? Shezlongu dhjetë euro. Çadra pesë. Rëra... tre euro metri katror.', 'Public? Sunbed ten euros. Umbrella five. The sand... three euros a square metre.'],
    ['NANA', 'Flamur! Mos u grind me njerëz! ...Mirë, rrihe.', "Flamur! Don't argue with people! ...Fine, hit him."]] };
BOSS_LINES_X.sezlong = { taunt: ['Shezlongu dhjetë euro!', 'S\'ka plazh falas, vlla!', 'Faturë? Jo, s\'kemi faturë.', 'Erdh diaspora, çmimet dyfish!', 'Çadra e kaltër asht VIP!', 'Rezervuar! Rezervuar!'], hit: ['Au! Zinxhiri!', 'Jo n\'syze! Janë origjinale!'] };
function updateSezlong(B, dt) {
  const f = B.phase === 3 ? 1.3 : B.phase === 2 ? 1.15 : 1, dx = P.x - B.x, dy = P.y - B.y, d = Math.hypot(dx, dy) || 1;
  if (B.lastPhase !== B.phase) { B.lastPhase = B.phase; if (B.phase === 2) say('PRONARI', 'Mirë pra. Tash i paguan edhe çadrat!', 2.4, 'Fine. Now you pay for the umbrellas too!'); if (B.phase === 3) say('PRONARI', 'STAFI! Kush s\'paguan, jashtë!', 2.4, "STAFF! Anyone who doesn't pay, out!"); }
  switch (B.st) {
    case 'walk':
      bossChase(B, dt, d > 70 ? 150 * f : 0); B.cool -= dt * f;
      if (B.cool <= 0) {
        const o = [['bill', 2.4], ['umbrella', 2], ['slam', 1.4]]; if (B.phase >= 3 && G.enemies.length < 8) o.push(['staff', 1.4]);
        const ch = pickW(o, B.last); B.last = ch; B.cool = (B.phase === 1 ? 1.9 : B.phase === 2 ? 1.5 : 1.15) * rnd(.8, 1.2);
        setSt(B, ch === 'bill' ? 'billWind' : ch); if (ch === 'slam') { B.sx = B.x; B.sy = B.y; B.tx = P.x; B.ty = P.y; }
      }
      return true;
    case 'billWind': B.vx = B.vy = 0; B.aimA = Math.atan2(dy, dx); B.face = B.aimA; if (B.t > .45) { setSt(B, 'bill'); B.hitP = false; bossLine(B, 'taunt'); } return true;
    case 'bill':
      B.vx = Math.cos(B.aimA) * 640; B.vy = Math.sin(B.aimA) * 640;
      if (!B.hitP && d < B.r + P.r + 10 && P.dodgeT <= 0) {
        B.hitP = true; hurtPlayer(16, B.x, B.y, 420);
        const bill = Math.min(G.lek || 0, Math.max(10, Math.round((G.lek || 0) * .15))); G.lek = (G.lek || 0) - bill;
        floater(P.x, P.y - 70, 'FATURË · −' + bill + ' LEK', '#ffcf4a', 17, 1.4); say('PRONARI', pick(['Dhjetë euro, faleminderit!', 'Shezlongu nr. 4, paguar!', 'Edhe çadra, pesë!']), 1.6);
      }
      if (B.t > .45) setSt(B, 'walk'); return true;
    case 'umbrella':
      B.vx = B.vy = 0; B.face = Math.atan2(dy, dx);
      if (B.t > .4 && !B.did) { B.did = true; const n = B.phase === 1 ? 3 : 5; for (let i = 0; i < n; i++) (G.beachProj = G.beachProj || []).push({ k: 'umbrella', sx: B.x, sy: B.y, tx: P.x + rnd(-150, 150), ty: P.y + rnd(-150, 150), t: -i * .1, T: .9, life: 10, z: 0, spin: 0, col: pick(['#c8102e', '#1f6fb0', '#f2c94c', '#2f8f6a']) }); sfx('whoosh'); }
      if (B.t > 1) setSt(B, 'walk'); return true;
    case 'slam': {
      // picks up a sunbed and jumps on you with it
      const T = .9, p = clamp(B.t / T, 0, 1); B.vx = B.vy = 0;
      B.x = lerp(B.sx, B.tx, p); B.y = lerp(B.sy, B.ty, p); B.z = Math.sin(Math.PI * p) * 180;
      if (p >= 1 && !B.did) { B.did = true; B.z = 0; resolve(B); addShake(.6); sfx('thud'); dustRing(B.x, B.y, 22, 60); G.fx.push({ t: 'ring', x: B.x, y: B.y, r: 10, R: 130, spd: 500, col: '240,220,160', w: 10 }); if (Math.hypot(P.x - B.x, P.y - B.y) < 120) hurtPlayer(22, B.x, B.y, 600); for (const e of G.enemies) if (!e.dead && Math.hypot(e.x - B.x, e.y - B.y) < 120) damageEnemy(e, 90, rnd(TAU), 500, 'boom'); }
      if (B.t > T + .5) { B.z = 0; setSt(B, 'walk'); }
      return false;
    }
    case 'staff':
      B.vx = B.vy = 0;
      if (B.t > .5 && !B.did) { B.did = true; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; resolve(spawnEnemy(i < 2 ? 'misri' : i < 4 ? 'turist' : 'waiter', B.x + Math.cos(a) * 220, B.y + Math.sin(a) * 220, true)); } sfx('roar'); }
      if (B.t > 1) setSt(B, 'walk'); return true;
    case 'stunned': B.vx = B.vy = 0; if (B.t > 1.2) setSt(B, 'walk'); return true;
    case 'recover': B.vx = B.vy = 0; if (B.t > .5) setSt(B, 'walk'); return true;
  }
  return true;
}
function drawSezlong(B) {
  const fl = B.flash > 0, fx = Math.cos(B.face) >= 0 ? 1 : -1, z = B.z || 0, sw = Math.hypot(B.vx, B.vy) > 20 ? Math.sin(B.walk) : 0;
  shadow(B.x, B.y, 26 * (1 - z / 400), 10 * (1 - z / 400), .4);
  ctx.save(); ctx.translate(B.x, B.y - z); ctx.scale(fx * 1.45, 1.45);
  const skin = fl ? '#fff' : '#b5764a';
  ctx.fillStyle = skin; ctx.fillRect(-7 + sw * 3, -18, 6, 16); ctx.fillRect(1 - sw * 3, -18, 6, 16);                      // legs
  ctx.fillStyle = '#f4f4f0'; ctx.fillRect(-8 + sw * 3, -3, 8, 3); ctx.fillRect(0 - sw * 3, -3, 8, 3); ctx.fillStyle = '#1f6fb0'; ctx.fillRect(-7 + sw * 3, -3, 6, 1); ctx.fillRect(1 - sw * 3, -3, 6, 1);   // flip-flops
  ctx.fillStyle = fl ? '#fff' : '#c8102e'; ctx.fillRect(-9, -24, 18, 8);                                                   // swim shorts
  ctx.fillStyle = skin; rrect(-10, -44, 20, 22, 7); ctx.fill();                                                              // tanned belly
  ctx.fillStyle = fl ? '#fff' : '#f6f3ea'; ctx.fillRect(-11, -45, 6, 22); ctx.fillRect(5, -45, 6, 22);                      // open linen shirt
  ctx.strokeStyle = '#e8c33a'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, -42, 6, .2, Math.PI - .2); ctx.stroke();   // gold chain
  ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(1, -52, 7.5, 0, TAU); ctx.fill();
  ctx.fillStyle = '#1b1b1b'; ctx.fillRect(-3, -55, 11, 3.5);                                                                // sunglasses
  ctx.fillStyle = '#2a1d14'; ctx.beginPath(); ctx.arc(1, -56, 7.5, Math.PI, 0); ctx.fill();                                   // slicked hair
  if (B.st === 'slam') { ctx.fillStyle = '#f4f4f0'; ctx.fillRect(-26, -78, 52, 8); ctx.fillStyle = '#1f6fb0'; for (let i = -24; i < 24; i += 6) ctx.fillRect(i, -78, 3, 8); ctx.fillStyle = skin; ctx.fillRect(-14, -72, 4, 20); ctx.fillRect(10, -72, 4, 20); }
  else { ctx.fillStyle = skin; ctx.fillRect(9, -42, 4, 16); ctx.fillStyle = '#fff7d6'; ctx.fillRect(10, -30, 9, 12); ctx.fillStyle = '#c8102e'; ctx.fillRect(10, -30, 9, 2); }   // receipt book
  ctx.restore();
  if (B.st === 'billWind') { ctx.fillStyle = '#ffcf4a'; ctx.font = `700 16px ${FB}`; ctx.textAlign = 'center'; ctx.fillText('€', B.x, B.y - 100 - Math.sin(B.t * 20) * 4); ctx.textAlign = 'left'; }
  if (B.bubble) drawBubble(B.x, B.y - 104 - z, B.bubble.text);
}
const _updateBossXB = updateBossX;
updateBossX = function (B, dt) {
  if (B.type !== 'sezlong') return _updateBossXB(B, dt);
  B.flash -= dt; B.t += dt;
  if (B.bubble) { B.bubble.t -= dt; if (B.bubble.t <= 0) B.bubble = null; }
  B.tauntT -= dt; if (B.tauntT <= 0 && B.st === 'walk') { B.tauntT = rnd(6, 10); bossLine(B, 'taunt'); }
  let move = true;
  if (B.st === 'roar') bossRoarX(B, dt); else move = updateSezlong(B, dt);
  if (move) { const hit = bossMoveX(B, dt); if (B.st === 'bill' && hit && hit !== 'tree') { setSt(B, 'stunned'); addShake(.5); sfx('thud'); sparks(B.x, B.y - 20, 14, '#ddd'); } }
};
const _drawBossXB = drawBossX;
drawBossX = function (B) { if (B.type !== 'sezlong') return _drawBossXB(B); if (B.dying) { ctx.save(); ctx.globalAlpha = Math.max(.2, 1 - B.t / 3); drawSezlong(Object.assign({}, B, { st: 'walk', vx: 0, vy: 0, bubble: null, z: 0 })); ctx.restore(); return; } drawSezlong(B); };
const _bossDefeatB = bossDefeat;
bossDefeat = function (B) {
  _bossDefeatB(B);
  if (B.type === 'sezlong') { say('PRONARI', 'Mirë, mirë! Shezlongat falas! Sot vetëm!', 3, 'OK, OK! Free sunbeds! Today only!'); say('BABA', 'Falas?! Shpejt, Flamur, zaje dy!', 3, 'Free?! Quick, Flamur, grab two!'); }
};

// ---------------------------------------------------------------------
//  hooks
// ---------------------------------------------------------------------
const _updateB = update;
update = function (rdt) {
  _updateB(rdt);
  if (!['play', 'break', 'boss'].includes(G.state) || G.paused || G.shopOpen) return;
  const dt = rdt * (G.hitstop > 0 ? .08 : 1);
  updateSeaSpawns(dt); updateBeachProj(dt); updateFamily(dt);
};
const _drawConvoysB = drawConvoys;
drawConvoys = function () { drawFamily(); _drawConvoysB(); drawBeachProj(); };
const _devActionsB = devActions;
devActions = function () {
  const rows = _devActionsB(), at = rows.findIndex(r => r[0] === '1–6');
  if (G.state === 'road') rows.splice(0, 0, ['N', 'skip to shëngjin', () => { endRoad(); }], ['', 'jump 30 km ahead', () => { G.road.s = Math.min(RT.len - 40, G.road.s + RT.sOfKm(30)); }]);
  if (at >= 0) rows[at + (G.state === 'road' ? 2 : 0)][3].push(['V', () => startMode('story', 4)]);
  return rows;
};
