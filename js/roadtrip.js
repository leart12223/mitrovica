'use strict';
/* =====================================================================
   ROAD TRIP — Mitrovica to Shëngjin with the family
   The road is the real one (maps/route.js, from OSRM and OpenStreetMap):
   N-2 out of Mitrovica, R-102 through Skënderaj and Drenas, the R7
   motorway past Suharekë and Prizren, the Vërmicë–Morinë border, the A1
   Rruga e Kombit past Kukës and Lake Fierza, the toll booth, the Thirrë
   tunnel at Kalimash, down through Rrëshen to Milot, Lezhë, and the SH32
   to the sea. Every curve is where it really is; the distance is sped up.
   ===================================================================== */
const RT = (() => {
  if (!window.ROUTE) return null;
  const K = .75;                                    // pixels per metre of real road
  const p = ROUTE.pts, n = p.length / 2, X = new Float32Array(n), Y = new Float32Array(n), S = new Float32Array(n);
  for (let i = 0; i < n; i++) { X[i] = p[i * 2] * K; Y[i] = p[i * 2 + 1] * K; if (i) S[i] = S[i - 1] + Math.hypot(X[i] - X[i - 1], Y[i] - Y[i - 1]); }
  const len = S[n - 1], kmPerPx = ROUTE.total / len;
  const sOfKm = km => km / kmPerPx;
  const water = (ROUTE.water || []).map(w => { const a = new Float32Array(w.length); for (let i = 0; i < w.length; i++) a[i] = w[i] * K; return a; });
  const coast = ROUTE.coast ? Float32Array.from(ROUTE.coast, v => v * K) : null;
  const waterBB = water.map(w => bboxOf(w));
  return { K, X, Y, S, n, len, kmPerPx, sOfKm, water, waterBB, coast };
})();
function rtInWater(x, y) { for (let i = 0; i < RT.water.length; i++) { const b = RT.waterBB[i]; if (x > b[0] && x < b[2] && y > b[1] && y < b[3] && pip(RT.water[i], x, y)) return true; } return false; }
function rtIndex(s) { let lo = 0, hi = RT.n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (RT.S[m] < s) lo = m; else hi = m; } return lo; }
function rtPoint(s) { s = clamp(s, 0, RT.len); const i = rtIndex(s), j = Math.min(RT.n - 1, i + 1), seg = (RT.S[j] - RT.S[i]) || 1, t = (s - RT.S[i]) / seg; return { x: RT.X[i] + (RT.X[j] - RT.X[i]) * t, y: RT.Y[i] + (RT.Y[j] - RT.Y[i]) * t }; }
// heading smoothed over the next and last few dozen metres, so lanes don't jump on tight corners
function rtDir(s) { const a = rtPoint(s - 45), b = rtPoint(s + 45), dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1; return { x: dx / L, y: dy / L }; }
function rtAt(s, u) { const c = rtPoint(s), d = rtDir(s); return { x: c.x - d.y * u, y: c.y + d.x * u, a: Math.atan2(d.y, d.x) }; }
const kmOf = s => s * RT.kmPerPx;
function rtRoadKind(km) { let k = 'town', label = ''; for (const r of ROUTE.roads) if (r[0] <= km) { k = r[1]; label = r[2] || label; } return { kind: k, label }; }
function rtRegion(km) { return km < 110 ? 'kosovo' : km < 200 ? 'mountains' : 'coast'; }
const LANE = 46;
function rtBand(km) { const k = rtRoadKind(km).kind; return k === 'motorway' ? { min: 8, max: LANE * 2 - 8, motorway: true } : { min: -LANE + 8, max: LANE - 8, motorway: false }; }
function nearTown(km) { let best = null, bd = 1e9; for (const t of ROUTE.towns) { const d = Math.abs(t[1] - km); if (d < bd) { bd = d; best = t; } } return { t: best, d: bd }; }

// ---------------------------------------------------------------------
//  who says what, and where
// ---------------------------------------------------------------------
const RT_TALK = [
  [.4, [['NANA', 'A i more peshqirat? Kremin e diellit? Byrekun?', 'Did you take the towels? The sun cream? The burek?'], ['FLAMUR', 'Po, nana. I mora krejt. Edhe drapnin.', 'Yes, mum. I took everything. Even the sickle.']]],
  [9, [['BABA', 'Mos e kalo tetëdhjetën. Policia rri mbas çdo shkurre.', "Don't go over eighty. The police hide behind every bush."]]],
  [22.6, [['MOTRA', 'Kur po mbërrijmë?', 'When are we there?'], ['FLAMUR', 'Edhe dyqind e tetëmbëdhjetë kilometra.', 'Two hundred and eighteen more kilometres.']]],
  [38, [['BABA', 'N\'kohën teme këtë rrugë e bajshim me Zastava për tetë orë.', 'In my day we did this road in a Zastava in eight hours.']]],
  [50.5, [['FLAMUR', 'Autostrada Ibrahim Rugova! Tash po fluturojmë.', 'The Ibrahim Rugova motorway! Now we fly.']]],
  [75.5, [['NANA', 'Ndalu n\'Prizren për nji qebap?', 'Stop in Prizren for a kebab?'], ['BABA', 'Jo! Hamë n\'Kukës. Asht ma lirë.', 'No! We eat in Kukës. It\'s cheaper.']]],
  [104, [['BABA', 'Kufiri. Nxirrni letërnjoftimet.', 'The border. Get your ID cards out.']]],
  [112, [['BABA', 'Mirë se vini n\'Shqipëri! Rruga e Kombit!', 'Welcome to Albania! The Road of the Nation!']]],
  [126, [['NANA', 'Shiko liqenin e Fierzës! Sa i bukur!', 'Look at Lake Fierza! How beautiful!'], ['MOTRA', 'A ka zombie n\'liqen?', 'Are there zombies in the lake?']]],
  [170, [['MOTRA', 'M\'u përzie... a ndalemi pak?', 'I feel sick... can we stop for a bit?'], ['BABA', 'Jo! Kemi orar.', 'No! We have a schedule.']]],
  [197.3, [['BABA', 'Mirdita. Këtu e bajnë rakinë ma t\'mirë.', 'Mirdita. They make the best raki here.']]],
  [222, [['FLAMUR', 'Milot! Edhe pak e jemi n\'det!', "Milot! We're nearly at the sea!"]]],
  [234.5, [['BABA', 'Lezhë. Këtu e ka varrin Skënderbeu.', "Lezhë. Skanderbeg's grave is here."], ['FLAMUR', 'E pashë javën e kaluar. Hante burek.', 'I saw him last week. He was eating burek.']]],
  [239.2, [['NANA', 'Deti! Po e shoh detin!', 'The sea! I can see the sea!'], ['MOTRA', 'DETIII!', 'THE SEAAA!']]]
];
const RT_VOICE = { NANA: 'KUSHËRIRI', BABA: 'DAJA', MOTRA: 'KUSHËRIRI', FLAMUR: 'FLAMUR', DOGANIERI: 'DAJA', 'ARKËTARI': 'DAJA' };
function rtSay(who, l, tr, dur) { say(who, l, dur || 2.8, tr); }

// ---------------------------------------------------------------------
//  start / update
// ---------------------------------------------------------------------
function startRoad(fromKm = 0) {
  G.state = 'road'; G.stateT = 0;
  const s0 = RT.sOfKm(fromKm);
  G.road = { s: s0, u: LANE / 2, v: 520, hp: 100, kills: 0, objs: [], spawnS: s0 + 400, talk: RT_TALK.findIndex(t => t[0] > fromKm + .2), stop: null, done: {}, checkpoint: fromKm, fines: 0, hitT: 0, shake: 0, flash: 0, t: 0, honkT: 0, ended: false };
  if (G.road.talk < 0) G.road.talk = RT_TALK.length;
  G.subs = []; G.sub = null; music('wedding');
  if (fromKm === 0) banner('MITROVICË → SHËNGJIN', 'rruga · 241 km', 3);
}
function rtSpawn(R) {
  const km = kmOf(R.spawnS), reg = rtRegion(km), band = rtBand(km), town = nearTown(km).d < 2.5, inTunnel = km > ROUTE.tunnel[0] && km < ROUTE.tunnel[1];
  const nearStop = Math.abs(km - ROUTE.border[0]) < 2 || (ROUTE.toll && Math.abs(km - ROUTE.toll[0]) < 1.5) || km > RT.len * RT.kmPerPx - 1;
  if (!nearStop) {
    const r = Math.random();
    if (r < (inTunnel ? .55 : town ? .35 : .22)) {                                          // zombies wander onto the road
      const k = rint(1, inTunnel ? 4 : 3); for (let i = 0; i < k; i++) { const side = Math.random() < .5 ? -1 : 1; R.objs.push({ t: 'zombie', s: R.spawnS + rnd(-40, 40), u: side * rnd(LANE * 1.4, LANE * 2.6) + (band.motorway ? LANE : 0), vu: -side * rnd(25, 55), vs: 0, w: 14, l: 14, skin: pick(['#8b9a74', '#7f8e6c', '#9aa384']), suit: pick(SUITS) }); }
    } else if (r < .5) {                                                                       // traffic going our way
      const truck = Math.random() < .3; R.objs.push({ t: truck ? 'truck' : 'car', s: R.spawnS, u: band.motorway ? pick([LANE * .5, LANE * 1.5]) : LANE / 2, vs: truck ? rnd(230, 300) : rnd(320, 430), w: 24, l: truck ? 74 : 44, col: truck ? pick(['#c9c2b2', '#5f7383', '#8e3a2e']) : pick(['#1b1b1d', '#e9e4d8', '#2a2f3a', '#8a8f98', '#b3261e', '#9a9da2', '#1f3a5a', '#6b1d1d']), plate: pick(['KS', 'D', 'CH', 'AL', 'KS', 'S']) });
    } else if (r < .72 && !band.motorway) {                                                    // oncoming traffic on two-lane roads
      R.objs.push({ t: 'oncoming', s: R.spawnS + 600, u: -LANE / 2, vs: -rnd(380, 520), w: 24, l: 44, col: pick(['#1b1b1d', '#e9e4d8', '#3a5f8a', '#9a9da2', '#7b6f62']) });
    } else if (r < .8 && reg === 'kosovo' && !band.motorway && !town) {                        // cows
      R.objs.push({ t: 'cow', s: R.spawnS, u: rnd(-LANE, LANE), vu: rnd(-12, 12), vs: 0, w: 22, l: 34, col: Math.random() < .5 ? '#3b2a20' : '#efe9de' });
    } else if (r < .9 && !band.motorway && reg !== 'mountains') {                              // potholes
      R.objs.push({ t: 'pothole', s: R.spawnS, u: rnd(band.min, band.max), vs: 0, w: 20, l: 14 });
    } else if (r < .95 && !inTunnel) {                                                         // speed camera
      R.objs.push({ t: 'radar', s: R.spawnS, u: band.motorway ? LANE * 2 + 30 : LANE + 30, vs: 0, w: 0, l: 0, limit: band.motorway ? (km < 110 ? 130 : 110) : 80 });
    }
    if (reg === 'coast' && km > 225 && Math.random() < .25) R.objs.push({ t: 'zombie', s: R.spawnS, u: rnd(-LANE, LANE), vu: rnd(-30, 30), vs: 0, w: 14, l: 14, skin: '#d98a6a', suit: ['#3d7fb0', '#f0e8d8'] });   // sunburnt tourists
  }
  R.spawnS += rnd(170, 300) * (inTunnel ? .7 : 1);
}
function rtHit(R, o, dmg, text) {
  if (R.hitT > 0 && o.t !== 'zombie') return;
  R.hp = Math.max(0, R.hp - (G.god ? 0 : dmg)); R.shake = Math.min(1, R.shake + dmg / 30); if (o.t !== 'zombie') { R.hitT = .6; R.v *= .55; sfx('crunch'); } else sfx('splat');
  if (text) floater(R.cx, R.cy - 40, text, '#ffcf4a', 16, .9);
}
function updateRoad(dt) {
  const R = G.road; R.t += dt; R.hitT -= dt; R.shake = Math.max(0, R.shake - dt * 2); R.honkT -= dt;
  const km = kmOf(R.s), band = rtBand(km);
  // talk
  if (R.talk < RT_TALK.length && km >= RT_TALK[R.talk][0]) { for (const [w, l, tr] of RT_TALK[R.talk][1]) { rtSay(w, l, tr); } speak(RT_TALK[R.talk][1][0][1], RT_VOICE[RT_TALK[R.talk][1][0][0]] || 'DAJA'); R.talk++; }
  // checkpoints at towns
  for (const t of ROUTE.towns) if (km > t[1] && R.checkpoint < t[1]) { R.checkpoint = t[1]; if (t[1] > 1) floater(R.cx, R.cy - 60, t[0].toUpperCase(), '#ffffff', 18, 1.6); }
  // stops: the border and the toll booth
  const borderS = RT.sOfKm(ROUTE.border[0]), tollS = ROUTE.toll ? RT.sOfKm(ROUTE.toll[0]) : -1;
  if (!R.done.border && R.s > borderS - 260 && !R.stop) { R.stop = { kind: 'border', t: 0, at: borderS - 40 }; R.objs = R.objs.filter(o => o.t === 'zombie'); for (let i = 0; i < 4; i++) R.objs.push({ t: 'car', s: borderS + 30 + i * 62, u: LANE / 2, vs: 0, w: 24, l: 44, col: pick(['#9a9da2', '#1b1b1d', '#e9e4d8', '#3a5f8a']), plate: pick(['D', 'CH', 'KS']), queue: true }); }
  if (tollS > 0 && !R.done.toll && R.s > tollS - 260 && !R.stop) R.stop = { kind: 'toll', t: 0, at: tollS - 40 };
  let want = 520 + inp.my * -300;                                  // W faster, S slower
  if (R.stop && R.s > R.stop.at + 150) { R.done[R.stop.kind] = true; R.stop = null; }   // jumped past it (dev mode)
  if (R.stop) {
    const S2 = R.stop; S2.t += dt; want = Math.max(0, (S2.at - R.s) * 2.2);
    if (S2.kind === 'border') {
      if (S2.t > .3 && !S2.said) { S2.said = true; rtSay('DOGANIERI', 'Mirëdita. Letërnjoftimet, ju lutem.', 'Good afternoon. ID cards, please.'); speak('Mirëdita. Letërnjoftimet, ju lutem.', 'DAJA'); }
      if (S2.t > 3 && !S2.s2) { S2.s2 = true; rtSay('DOGANIERI', 'Çka keni n\'bagazh?', "What's in the boot?"); rtSay('FLAMUR', 'Byrek, peshqira, nji drapën.', 'Burek, towels, a sickle.'); }
      if (S2.t > 7 && !S2.s3) { S2.s3 = true; rtSay('DOGANIERI', '...Kalo.', '...Go on.'); }
      // zombies come out of the queue while you wait
      if (S2.t > 1 && S2.t < 8 && Math.random() < dt * 1.6) { const side = Math.random() < .5 ? -1 : 1; R.objs.push({ t: 'zombie', s: R.s + rnd(-80, 160), u: side * LANE * 2.4, vu: -side * rnd(40, 70), vs: 0, w: 14, l: 14, skin: '#8b9a74', suit: pick(SUITS), biter: true }); }
      if (S2.t > 9) { R.done.border = true; R.stop = null; for (const o of R.objs) if (o.queue) o.vs = rnd(360, 430); sfx('ready'); banner('SHQIPËRIA', 'kufiri morinë · rruga e kombit', 2.4); }
    } else {
      if (S2.t > .4 && !S2.said) { S2.said = true; rtSay('ARKËTARI', 'Pesë euro, ju lutem.', 'Five euros, please.'); rtSay('BABA', 'Pesë euro?! N\'Kosovë rrugët janë falas!', 'Five euros?! In Kosovo the roads are free!'); rtSay('FLAMUR', 'Baba. Pagu.', 'Dad. Pay.'); speak('Pesë euro, ju lutem.', 'DAJA'); }
      if (S2.t > 5) { R.done.toll = true; R.stop = null; G.lek = Math.max(0, (G.lek || 0) - 5); floater(R.cx, R.cy - 50, '−5 € · A1', '#ffcf4a', 16, 1.2); sfx('pickup'); }
    }
  }
  if (!R.stop && R.done.border && Math.abs(km - ROUTE.border[1]) < .4) want = Math.min(want, 300);
  R.v += clamp(want - R.v, -900 * dt, 420 * dt);
  R.s += R.v * dt;
  // steering
  const steer = inp.mx; R.u = clamp(R.u + steer * 260 * dt, band.min - 6, band.max + 6);
  if (R.u < band.min - 2 || R.u > band.max + 2) { R.v *= 1 - dt * 1.5; if (Math.random() < .3) part({ k: 'smoke', x: R.cx, y: R.cy, vx: rnd(-20, 20), vy: rnd(-20, 20), life: .6, s: 8, c: '150,140,120' }); }
  // horn
  if ((kp.Space || kp.KeyE || tp.horn) && R.honkT <= 0) { R.honkT = .5; horn(); horn(.18); for (const o of R.objs) if ((o.t === 'zombie' || o.t === 'cow') && Math.abs(o.s - R.s) < 400) o.vu = (o.u > R.u ? 1 : -1) * 120; }
  // other things on the road
  for (let i = 0; i < 3 && R.spawnS < R.s + 2000; i++) rtSpawn(R);
  const me = rtAt(R.s, R.u); R.cx = me.x; R.cy = me.y; R.ca = me.a;
  for (const o of R.objs) {
    o.s += o.vs * dt; if (o.vu) o.u += o.vu * dt;
    if (o.t === 'car' || o.t === 'truck') { const ahead = R.objs.find(q => q !== o && (q.t === 'car' || q.t === 'truck') && Math.abs(q.u - o.u) < 20 && q.s > o.s && q.s - o.s < 90); if (ahead) o.s = Math.min(o.s, ahead.s - 90); }
    if (o.dead) continue;
    const ds = Math.abs(o.s - R.s), du = Math.abs(o.u - R.u);
    if (o.t === 'radar') { if (!o.done && o.s < R.s) { o.done = true; const kmh = Math.round(R.v / 520 * 90); if (kmh > o.limit) { const fine = 20; G.lek = Math.max(0, (G.lek || 0) - fine); R.fines++; floater(R.cx, R.cy - 50, 'RADAR · ' + kmh + ' km/h · −' + fine, '#ff8a6a', 15, 1.4); sfx('qbad'); if (R.fines === 1) rtSay('BABA', 'Ta thashë! Gjobë!', 'I told you! A fine!'); } } continue; }
    if (ds > (o.l + 44) / 2 || du > (o.w + 24) / 2) continue;
    const p2 = rtAt(o.s, o.u);
    if (o.t === 'zombie') { o.dead = true; R.kills++; G.kills++; G.score += 25; bloodBurst(p2.x, p2.y, R.ca, 10); rtHit(R, o, o.biter ? 6 : 2); addLek(2); }
    else if (o.t === 'cow') { o.dead = true; rtHit(R, o, 18, 'LOPË!'); o.fly = 1; sfx('thud'); if (!R.cowSaid) { R.cowSaid = true; rtSay('BABA', 'LOPA! Kujdes, bre!', 'THE COW! Watch out, man!'); } }
    else if (o.t === 'pothole') { o.dead = true; rtHit(R, o, 5, 'GROPË!'); }
    else if (o.t === 'oncoming') { o.dead = true; rtHit(R, o, 26, 'BAM!'); rtSay('NANA', 'Ngadalë! Ngadalë!', 'Slow down! Slow down!'); }
    else if (o.t === 'car' || o.t === 'truck') { if (o.s > R.s) { R.s = Math.min(R.s, o.s - (o.l + 44) / 2); rtHit(R, o, o.t === 'truck' ? 14 : 10, 'BAM!'); } }
  }
  R.objs = R.objs.filter(o => o.s > R.s - 700 && o.s < R.s + 2600 && !(o.dead && o.t !== 'cow') && !(o.t === 'cow' && o.dead && o.fly < 0));
  for (const o of R.objs) if (o.fly !== undefined) o.fly -= dt;
  updateParts(dt); updateFx(dt);
  // the car breaks down: back to the last town
  if (R.hp <= 0 && !R.ended) { R.ended = true; R.brokeT = 0; sfx('thud'); rtSay('BABA', 'E prishe veturën! Tash ec n\'kambë!', "You broke the car! Now we walk!"); }
  if (R.ended && R.hp <= 0) { R.brokeT += dt; R.v = Math.max(0, R.v - 900 * dt); if (R.brokeT > 3) { const ck = R.checkpoint; startRoad(Math.max(0, ck - .5)); G.road.checkpoint = ck; banner('PROVO PRAPË', 'nga ' + (nearTown(ck).t[0] || 'Mitrovicë').toLowerCase(), 2); } return; }
  // arrival
  if (R.s >= RT.len - 30) { R.s = RT.len - 30; if (!R.arrived) { R.arrived = true; R.arriveT = 0; sfx('qperfect'); banner('SHËNGJINI', 'mbërritët · ' + R.kills + ' zombie nën rrota', 3); } }
  if (R.arrived) { R.arriveT += dt; R.v = 0; if (R.arriveT > 3.2 || (R.arriveT > 1 && inp.skipP)) endRoad(); }
  // camera: behind the car, the road ahead at the top of the screen
  cam.x = lerp(cam.x, R.cx + Math.cos(R.ca) * 140, Math.min(1, dt * 6)); cam.y = lerp(cam.y, R.cy + Math.sin(R.ca) * 140, Math.min(1, dt * 6));
  R.camA = R.camA === undefined ? R.ca : R.camA + angDiff(R.camA, R.ca) * Math.min(1, dt * 3);
}
function endRoad() {
  G.road = null; G.state = 'card';
  showCard(STORY.arrive, () => beginMode());
}

// ---------------------------------------------------------------------
//  drawing
// ---------------------------------------------------------------------
const RT_GROUND = { kosovo: '#6f7a43', mountains: '#3f5a32', coast: '#7c7f52' };
function rtPolyLine(s0, s1, u, step = 30) { ctx.beginPath(); let first = true; for (let s = s0; s <= s1; s += step) { const q = rtAt(s, u); if (first) { ctx.moveTo(q.x, q.y); first = false; } else ctx.lineTo(q.x, q.y); } }
function rtCenterLine(s0, s1) { ctx.beginPath(); const i0 = Math.max(0, rtIndex(s0) - 1), i1 = Math.min(RT.n - 1, rtIndex(s1) + 2); ctx.moveTo(RT.X[i0], RT.Y[i0]); for (let i = i0 + 1; i <= i1; i++) ctx.lineTo(RT.X[i], RT.Y[i]); }
function drawRoadScene() {
  const R = G.road, z = W < 640 ? .85 : 1.05, km = kmOf(R.s), reg = rtRegion(km), inTunnel = km > ROUTE.tunnel[0] && km < ROUTE.tunnel[1];
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = RT_GROUND[reg]; ctx.fillRect(0, 0, cv.width, cv.height);
  const sh = R.shake * R.shake * 10;
  // rotate the world so the road ahead points up the screen
  ctx.setTransform(DPR * z, 0, 0, DPR * z, DPR * (W / 2 + rnd(-sh, sh)), DPR * (H * .62 + rnd(-sh, sh)));
  ctx.rotate(-R.camA - Math.PI / 2); ctx.translate(-R.cx, -R.cy);
  const s0 = R.s - 900, s1 = R.s + 1900;
  // ground patches: fields in Kosovo, forest and rock in the mountains, olive and sand by the sea
  for (let s = Math.floor(s0 / 120) * 120; s < s1; s += 120) for (const side of [-1, 1]) {
    const h = hash(s * .37 + side * 91), k = kmOf(s), rg = rtRegion(k), q = rtAt(s, side * (180 + h * 260));
    ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.a + h);
    if (rg === 'kosovo') { ctx.fillStyle = pick2(['#8a8f4a', '#9a9a52', '#5f7a3a', '#b0a45e', '#6f8a46'], h); ctx.fillRect(-90, -60, 180, 120); ctx.strokeStyle = 'rgba(0,0,0,.08)'; for (let y = -60; y < 60; y += 8) { ctx.beginPath(); ctx.moveTo(-90, y); ctx.lineTo(90, y); ctx.stroke(); } }
    else if (rg === 'mountains') { ctx.fillStyle = h < .35 ? '#6d6a5e' : '#2f4a2a'; ctx.beginPath(); ctx.ellipse(0, 0, 140, 90, 0, 0, TAU); ctx.fill(); }
    else { ctx.fillStyle = h < .5 ? '#8a8a55' : '#a09a6a'; ctx.fillRect(-80, -50, 160, 100); }
    ctx.restore();
  }
  // Lake Fierza and the Drin at Kukës; the Adriatic at the end
  ctx.fillStyle = '#3d7fa3'; for (const w of RT.water) { polyPath(ctx, w); ctx.fill(); }
  if (RT.coast && km > 225) { const c = RT.coast; ctx.beginPath(); ctx.moveTo(c[0], c[1]); for (let i = 2; i < c.length; i += 2) ctx.lineTo(c[i], c[i + 1]); ctx.lineTo(c[c.length - 2] - 20000, c[c.length - 1]); ctx.lineTo(c[0] - 20000, c[1]); ctx.closePath(); ctx.fillStyle = '#2b7fa3'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 6; ctx.stroke(); }
  // the road
  const kd = rtRoadKind(km), mw = kd.kind === 'motorway';
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  rtCenterLine(s0, s1);
  if (mw) {
    ctx.strokeStyle = '#4a4a46'; ctx.lineWidth = LANE * 4 + 60; ctx.stroke();
    ctx.strokeStyle = '#2f3134'; ctx.lineWidth = LANE * 4 + 34; ctx.stroke();
    ctx.strokeStyle = '#8a8a80'; ctx.lineWidth = 10; ctx.stroke();                  // the central reservation
    ctx.strokeStyle = '#c9ccc8'; ctx.lineWidth = 3; ctx.stroke();
    for (const u of [LANE, -LANE]) { ctx.setLineDash([22, 26]); ctx.strokeStyle = 'rgba(240,240,230,.8)'; ctx.lineWidth = 3; rtPolyLine(s0, s1, u); ctx.stroke(); ctx.setLineDash([]); }
    for (const u of [LANE * 2 + 4, -LANE * 2 - 4]) { ctx.strokeStyle = 'rgba(240,240,230,.85)'; ctx.lineWidth = 3; rtPolyLine(s0, s1, u); ctx.stroke(); }
  } else {
    ctx.strokeStyle = kd.kind === 'town' ? '#9a958a' : '#5c5a50'; ctx.lineWidth = LANE * 2 + 30; ctx.stroke();
    ctx.strokeStyle = '#333539'; ctx.lineWidth = LANE * 2 + 8; ctx.stroke();
    ctx.setLineDash(kmOf(R.s) > 160 ? [] : [22, 22]); ctx.strokeStyle = kmOf(R.s) < 110 ? 'rgba(240,240,230,.85)' : 'rgba(240,210,90,.9)'; ctx.lineWidth = 3; ctx.stroke(); ctx.setLineDash([]);
    for (const u of [LANE + 2, -LANE - 2]) { ctx.strokeStyle = 'rgba(240,240,230,.6)'; ctx.lineWidth = 2; rtPolyLine(s0, s1, u); ctx.stroke(); }
  }
  // bridges: railings
  for (const b of ROUTE.bridges || []) { const a = RT.sOfKm(b[0]), e = RT.sOfKm(b[1]); if (e < s0 || a > s1) continue; for (const u of [LANE * 2 + 18, -LANE * 2 - 18]) { ctx.strokeStyle = '#d8d8d0'; ctx.lineWidth = 5; rtPolyLine(Math.max(a, s0), Math.min(e, s1), u, 15); ctx.stroke(); } }
  // things beside the road: houses near towns, trees and poplars, rocks in the mountains, minarets and churches
  for (let s = Math.floor(s0 / 70) * 70; s < s1; s += 70) for (const side of [-1, 1]) {
    const h = hash(s * 1.31 + side * 17), k = kmOf(s), rg = rtRegion(k), town = nearTown(k).d, off = (mw && rtRoadKind(k).kind === 'motorway' ? LANE * 2 + 70 : LANE + 70) + h * 140;
    const q = rtAt(s, side * off);
    if (k > ROUTE.tunnel[0] - .05 && k < ROUTE.tunnel[1] + .05) continue;
    if (k > 115 && k < 145 && rtInWater(q.x, q.y)) continue;
    if (town < (rg === 'kosovo' ? 2.5 : 1.8) && h < .7) rtHouse(q, h, rg);
    else if (rg === 'mountains' ? h < .75 : h < .35) rtTree(q, h, rg);
    if (rg === 'kosovo' && town < 2 && h > .985) rtMinaret(q);
    if (rg !== 'kosovo' && town < 2 && h > .985) rtChurch(q);
    if (h > .96 && h < .97 && rg !== 'mountains') rtSign(rtAt(s, side * (LANE * (mw ? 2 : 1) + 34)), pick2(['LAVAZH', 'LAVAZH 24H', 'AUTO PJESË', 'BYREK', 'QEBAPTORE', 'MOTEL'], h * 7), R.camA);
  }
  // town signs, the border and the toll booth, the tunnel portals
  for (const t of ROUTE.towns) { const s = RT.sOfKm(t[1]) - 80; if (s > s0 && s < s1) rtTownSign(rtAt(s, LANE * (mw ? 2 : 1) + 40), t[0], t[2], R.camA); }
  rtGate(RT.sOfKm(ROUTE.border[0]), 'VËRMICË', 'XK', s0, s1, mw); rtGate(RT.sOfKm(ROUTE.border[1]), 'MORINË', 'AL', s0, s1, true);
  if (ROUTE.toll) rtGate(RT.sOfKm(ROUTE.toll[0]), 'PIKA E PAGESËS', 'TOLL', s0, s1, true);
  for (const k2 of [ROUTE.tunnel[0], ROUTE.tunnel[1]]) { const s = RT.sOfKm(k2); if (s > s0 && s < s1) rtPortal(s, k2 === ROUTE.tunnel[0]); }
  // traffic, cows, zombies, potholes, speed cameras
  for (const o of R.objs) {
    const q = rtAt(o.s, o.u);
    if (o.t === 'zombie') { if (o.dead) continue; ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(R.camA + Math.PI / 2); drawZombieBodyMini(o); ctx.restore(); }
    else if (o.t === 'cow') { ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.a + (o.fly > 0 ? (1 - o.fly) * 12 : 0)); rtCow(o); ctx.restore(); }
    else if (o.t === 'pothole') { if (o.dead) continue; ctx.fillStyle = '#1e1f21'; ctx.beginPath(); ctx.ellipse(q.x, q.y, 10, 7, q.a, 0, TAU); ctx.fill(); ctx.strokeStyle = '#4a4a48'; ctx.stroke(); }
    else if (o.t === 'radar') { ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(R.camA + Math.PI / 2); ctx.fillStyle = '#2a2a2a'; ctx.fillRect(-2, -30, 4, 30); ctx.fillStyle = '#e9e4d8'; ctx.fillRect(-9, -44, 18, 16); ctx.fillStyle = '#c8102e'; ctx.beginPath(); ctx.arc(0, -36, 6, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `700 7px ${FB}`; ctx.textAlign = 'center'; ctx.fillText(o.limit, 0, -33.5); ctx.textAlign = 'left'; ctx.restore(); }
    else if (o.t !== 'zombie') { ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.a + (o.t === 'oncoming' ? Math.PI : 0)); rtCar(o.l, o.w, o.col, o.t === 'truck', o.plate); ctx.restore(); }
  }
  // our car
  ctx.save(); ctx.translate(R.cx, R.cy); ctx.rotate(R.ca + (R.hitT > 0 ? Math.sin(R.t * 40) * .06 : 0)); rtFamilyCar(R); ctx.restore();
  drawParts('ground'); drawParts('air');
  ctx.textAlign = 'center'; for (const f of G.floaters) { ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(R.camA + Math.PI / 2); ctx.globalAlpha = clamp(f.life / f.max * 2, 0, 1); ctx.font = `${f.size}px ${FT}`; ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillText(f.text, 1.5, 1.5); ctx.fillStyle = f.col; ctx.fillText(f.text, 0, 0); ctx.restore(); } ctx.globalAlpha = 1; ctx.textAlign = 'left';
  // the tunnel: dark, with lamps rushing past and the headlights ahead
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (inTunnel) {
    ctx.fillStyle = 'rgba(4,5,8,.86)'; ctx.fillRect(0, 0, cv.width, cv.height);
    const cx = W / 2 * DPR, cy = H * .62 * DPR;
    const g = ctx.createRadialGradient(cx, cy - 160 * DPR, 10, cx, cy - 160 * DPR, 260 * DPR); g.addColorStop(0, 'rgba(255,240,190,.32)'); g.addColorStop(1, 'rgba(255,240,190,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = 'rgba(255,190,90,.7)'; const ph = (R.s * z) % 120; for (let y = -ph; y < H; y += 120) { ctx.fillRect((W / 2 - LANE * 2.4 * z) * DPR, y * DPR, 6 * DPR, 14 * DPR); ctx.fillRect((W / 2 + LANE * 2.4 * z) * DPR, y * DPR, 6 * DPR, 14 * DPR); }
  }
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
}
function pick2(arr, h) { return arr[Math.floor(h * arr.length * 13) % arr.length]; }
function rtHouse(q, h, rg) {
  const w = 34 + h * 30, d = 30 + h * 22, H = 18 + Math.floor(h * 3) * 14;
  ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.a + (h - .5) * .3);
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(-w / 2 + 6, -d / 2 + 6, w, d);
  const brick = h * 13 % 1 < .3, wall = brick ? pick2(PAL.brick, h * 3) : pick2(PAL.plaster, h * 5);
  ctx.fillStyle = wall; ctx.fillRect(-w / 2 - 3, -d / 2 - 3, w + 6, d + 6);
  ctx.fillStyle = (h * 7) % 1 < .2 ? '#8d8a83' : pick2(PAL.tile, h * 11); ctx.fillRect(-w / 2, -d / 2, w, d);
  ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-w / 2, -d / 2); ctx.lineTo(-w / 2 + d / 2, 0); ctx.lineTo(w / 2 - d / 2, 0); ctx.lineTo(w / 2, -d / 2); ctx.moveTo(-w / 2, d / 2); ctx.lineTo(-w / 2 + d / 2, 0); ctx.moveTo(w / 2, d / 2); ctx.lineTo(w / 2 - d / 2, 0); ctx.stroke();
  if ((h * 17) % 1 < .25) { ctx.fillStyle = '#c8102e'; ctx.fillRect(w / 2 - 6, -d / 2 - 16, 12, 8); ctx.fillStyle = '#111'; ctx.fillRect(w / 2 - 1, -d / 2 - 14, 2, 4); }
  ctx.restore();
}
function rtTree(q, h, rg) {
  ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.arc(q.x + 5, q.y + 5, rg === 'mountains' ? 22 : 14, 0, TAU); ctx.fill();
  if (rg === 'kosovo' && h < .15) { ctx.fillStyle = '#4a6a2a'; ctx.beginPath(); ctx.ellipse(q.x, q.y, 7, 16, q.a, 0, TAU); ctx.fill(); return; }   // poplar
  ctx.fillStyle = rg === 'mountains' ? (h < .4 ? '#1f3a22' : '#2c4a28') : rg === 'coast' ? '#6a7a3a' : '#3f6a2e'; ctx.beginPath(); ctx.arc(q.x, q.y, rg === 'mountains' ? 20 + h * 10 : 12 + h * 8, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.beginPath(); ctx.arc(q.x - 4, q.y - 4, 7, 0, TAU); ctx.fill();
}
function rtMinaret(q) { ctx.fillStyle = '#efe9dc'; ctx.beginPath(); ctx.arc(q.x, q.y, 8, 0, TAU); ctx.fill(); ctx.fillStyle = '#6f7c86'; ctx.beginPath(); ctx.arc(q.x, q.y, 4, 0, TAU); ctx.fill(); ctx.fillStyle = '#d4af37'; ctx.fillRect(q.x - 1, q.y - 1, 2, 2); }
function rtChurch(q) { ctx.fillStyle = '#e6dcc6'; ctx.fillRect(q.x - 12, q.y - 20, 24, 40); ctx.fillStyle = '#8a4a35'; ctx.fillRect(q.x - 12, q.y - 20, 24, 10); ctx.fillStyle = '#444'; ctx.fillRect(q.x - 1, q.y - 30, 2, 12); ctx.fillRect(q.x - 5, q.y - 26, 10, 2); }
function rtUpright(q, ang, f) { ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(ang + Math.PI / 2); f(); ctx.restore(); }
function rtSign(q, text, ang) { rtUpright(q, ang, () => { ctx.fillStyle = '#333'; ctx.fillRect(-1.5, -24, 3, 24); ctx.font = `700 9px ${FB}`; const w = ctx.measureText(text).width + 12; ctx.fillStyle = text.startsWith('LAVAZH') ? '#1f6fb0' : '#c8102e'; ctx.fillRect(-w / 2, -40, w, 16); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(text, 0, -28.5); ctx.textAlign = 'left'; }); }
function rtTownSign(q, name, c, ang) { rtUpright(q, ang, () => { ctx.fillStyle = '#555'; ctx.fillRect(-12, -30, 2.5, 30); ctx.fillRect(10, -30, 2.5, 30); ctx.font = `700 12px ${FB}`; const w = Math.max(70, ctx.measureText(name).width + 18); ctx.fillStyle = c === 'AL' ? '#f2f2ee' : '#f6f4ee'; ctx.fillRect(-w / 2, -54, w, 26); ctx.strokeStyle = c === 'AL' ? '#1f4fa0' : '#111'; ctx.lineWidth = 2; ctx.strokeRect(-w / 2 + 2, -52, w - 4, 22); ctx.fillStyle = '#111'; ctx.textAlign = 'center'; ctx.fillText(name.toUpperCase(), 0, -36.5); ctx.textAlign = 'left'; }); }
function rtGate(s, label, kind, s0, s1, mw) {
  if (s < s0 || s > s1) return;
  const half = (mw ? LANE * 2 : LANE) + 26, L = rtAt(s, -half), Rr = rtAt(s, half), c = rtAt(s, 0);
  ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 34; ctx.beginPath(); ctx.moveTo(L.x + 6, L.y + 6); ctx.lineTo(Rr.x + 6, Rr.y + 6); ctx.stroke();
  ctx.strokeStyle = kind === 'TOLL' ? '#e7e3d8' : kind === 'AL' ? '#d8d8d0' : '#cfd6e0'; ctx.lineWidth = 30; ctx.beginPath(); ctx.moveTo(L.x, L.y); ctx.lineTo(Rr.x, Rr.y); ctx.stroke();
  ctx.strokeStyle = kind === 'TOLL' ? '#1f6fb0' : kind === 'AL' ? '#c8102e' : '#244aa5'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(L.x, L.y); ctx.lineTo(Rr.x, Rr.y); ctx.stroke();
  for (let k = -2; k <= 2; k++) { const b = rtAt(s + 10, k * half / 2.4); ctx.fillStyle = '#eceae4'; ctx.fillRect(b.x - 6, b.y - 6, 12, 12); ctx.fillStyle = '#2a3a44'; ctx.fillRect(b.x - 4, b.y - 4, 8, 4); }
  rtUpright(c, G.road.camA, () => { ctx.font = `700 11px ${FB}`; ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(label, 0, -18); ctx.textAlign = 'left'; });
}
function rtPortal(s, entry) {
  const half = LANE * 2 + 40;
  for (const sg of [-1, 1]) { const a = rtAt(s, sg * half), b = rtAt(s + (entry ? 160 : -160), sg * (half + 30)); ctx.strokeStyle = '#5d6a5a'; ctx.lineWidth = 60; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  const L = rtAt(s, -half), Rr = rtAt(s, half); ctx.strokeStyle = '#b9b5aa'; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(L.x, L.y); ctx.lineTo(Rr.x, Rr.y); ctx.stroke();
  rtUpright(rtAt(s, 0), G.road.camA, () => { ctx.font = `700 10px ${FB}`; ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(ROUTE.tunnel[2].toUpperCase() + ' · 5.5 km', 0, -12); ctx.textAlign = 'left'; });
}
function rtCar(l, w, col, truck, plate) {
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(-l / 2 + 4, -w / 2 + 4, l, w);
  ctx.fillStyle = shade(col, .75); rrect(-l / 2, -w / 2, l, w, 5); ctx.fill(); ctx.fillStyle = col; rrect(-l / 2 + 2, -w / 2 + 2, l - 4, w - 4, 4); ctx.fill();
  if (truck) { ctx.fillStyle = '#2a2a2a'; ctx.fillRect(l / 2 - 18, -w / 2 + 2, 2, w - 4); ctx.fillStyle = shade(col, 1.1); ctx.fillRect(-l / 2 + 2, -w / 2 + 2, l - 22, w - 4); }
  else { ctx.fillStyle = '#1e2630'; rrect(-4, -w / 2 + 3, 14, w - 6, 3); ctx.fill(); ctx.fillStyle = 'rgba(30,38,48,.8)'; ctx.fillRect(-l / 2 + 5, -w / 2 + 4, 6, w - 8); }
  ctx.fillStyle = '#ffe9a8'; ctx.fillRect(l / 2 - 2, -w / 2 + 2, 2, 5); ctx.fillRect(l / 2 - 2, w / 2 - 7, 2, 5);
  if (plate) { ctx.fillStyle = '#fff'; ctx.fillRect(-l / 2 - 1, -4, 2, 8); }
}
function rtCow(o) { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(3, 3, 18, 10, 0, 0, TAU); ctx.fill(); ctx.fillStyle = o.col; ctx.beginPath(); ctx.ellipse(0, 0, 17, 10, 0, 0, TAU); ctx.fill(); ctx.fillStyle = o.col === '#efe9de' ? '#3b2a20' : '#efe9de'; ctx.beginPath(); ctx.ellipse(-4, -3, 5, 4, .3, 0, TAU); ctx.fill(); ctx.fillStyle = o.col; ctx.beginPath(); ctx.ellipse(17, 0, 7, 6, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#e8b8a8'; ctx.fillRect(22, -3, 3, 6); ctx.strokeStyle = '#ddd'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(16, -5); ctx.lineTo(14, -10); ctx.moveTo(16, 5); ctx.lineTo(14, 10); ctx.stroke(); }
function drawZombieBodyMini(o) { ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(2, 2, 8, 4, 0, 0, TAU); ctx.fill(); const sw = Math.sin(G.time * 8 + o.s) * 2; ctx.fillStyle = '#2a2a2a'; ctx.fillRect(-4 + sw, -6, 3, 7); ctx.fillRect(1 - sw, -6, 3, 7); ctx.fillStyle = o.suit[0]; ctx.fillRect(-6, -18, 12, 13); ctx.fillStyle = o.skin; ctx.fillRect(-9, -16, 4, 3); ctx.fillRect(5, -16, 4, 3); ctx.beginPath(); ctx.arc(0, -22, 5, 0, TAU); ctx.fill(); ctx.fillStyle = '#c33'; ctx.fillRect(-2, -23, 1.5, 1.5); ctx.fillRect(1, -23, 1.5, 1.5); }
// the family Golf: roof box, luggage, a flag on the mirror
function rtFamilyCar(R) {
  const l = 50, w = 26;
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(-l / 2 + 5, -w / 2 + 5, l, w);
  ctx.fillStyle = '#5e646b'; rrect(-l / 2, -w / 2, l, w, 6); ctx.fill(); ctx.fillStyle = '#8f969d'; rrect(-l / 2 + 2, -w / 2 + 2, l - 4, w - 4, 5); ctx.fill();
  ctx.fillStyle = '#1e2630'; rrect(4, -w / 2 + 3, 12, w - 6, 3); ctx.fill(); ctx.fillStyle = 'rgba(30,38,48,.85)'; ctx.fillRect(-l / 2 + 4, -w / 2 + 4, 7, w - 8);
  ctx.fillStyle = '#e9e7e1'; rrect(-14, -8, 22, 16, 5); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 1; ctx.stroke();       // roof box
  ctx.fillStyle = '#c8102e'; ctx.fillRect(-18, -11, 6, 4); ctx.fillStyle = '#1f6fb0'; ctx.fillRect(-18, 7, 6, 4);                                   // towels hanging out of it
  ctx.fillStyle = '#ffe9a8'; ctx.fillRect(l / 2 - 2, -w / 2 + 3, 2, 5); ctx.fillRect(l / 2 - 2, w / 2 - 8, 2, 5);
  ctx.fillStyle = '#c8102e'; ctx.fillRect(10, -w / 2 - 6, 7, 5); ctx.fillStyle = '#111'; ctx.fillRect(12.5, -w / 2 - 5, 2, 3); ctx.fillStyle = '#777'; ctx.fillRect(9, -w / 2 - 6, 1, 7);
  if (R.honkT > .3) { ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 2; for (let i = 1; i <= 2; i++) { ctx.beginPath(); ctx.arc(l / 2 + 4, 0, 8 * i, -.6, .6); ctx.stroke(); } }
}
// HUD: kilometres left, speed, the car, and the real route as a little map
function drawRoadHUD() {
  const R = G.road, small = W < 640, km = kmOf(R.s), left = Math.max(0, ROUTE.total - km), rk = rtRoadKind(km);
  uiText('SHËNGJIN', W / 2, small ? 30 : 34, small ? 11 : 12, UI.dim, 'center', FD, 600, 4);
  uiText(Math.ceil(left) + ' km', W / 2, small ? 58 : 66, small ? 22 : 28, UI.bone, 'center', FD, 700, 2, 6);
  uiText((rk.label || '').toLowerCase(), W / 2, small ? 76 : 88, 14, UI.faint, 'center', FS, 500);
  // speed and the car's health
  const kmh = Math.round(R.v / 520 * 90);
  uiText(kmh + ' km/h', 22, H - (isTouch ? 210 : 28), small ? 18 : 22, kmh > (rk.kind === 'motorway' ? 130 : 80) ? '#ff8a6a' : UI.bone, 'left', FD, 700, 1, 6);
  const bw2 = small ? 90 : 150;
  uiText('VETURA', 22, 34, 11, UI.dim, 'left', FD, 600, 3);
  ctx.fillStyle = 'rgba(6,7,10,.7)'; ctx.fillRect(22, 42, bw2, 7); ctx.fillStyle = R.hp < 30 ? UI.red : UI.bone; ctx.fillRect(23, 43, (bw2 - 2) * R.hp / 100, 5);
  coin(28, 66, 6); uiText(String(G.lek || 0), 40, 71, 14, UI.bone, 'left', FD, 700);
  if (R.kills) uiText(R.kills + ' nën rrota', 22, 92, 14, UI.faint, 'left', FS, 500);
  // the real route, small
  if (!(small && isTouch)) {
    const bw = small ? 90 : 130, bh = small ? 110 : 150, x0 = W - bw - 22, y0 = 22;
    let minx = 1e9, miny = 1e9, maxx = -1e9, maxy = -1e9; for (let i = 0; i < RT.n; i += 4) { minx = Math.min(minx, RT.X[i]); maxx = Math.max(maxx, RT.X[i]); miny = Math.min(miny, RT.Y[i]); maxy = Math.max(maxy, RT.Y[i]); }
    const sc = Math.min(bw / (maxx - minx), bh / (maxy - miny)), ox = x0 + (bw - (maxx - minx) * sc) / 2, oy = y0 + (bh - (maxy - miny) * sc) / 2;
    ctx.fillStyle = 'rgba(6,7,10,.55)'; ctx.fillRect(x0 - 6, y0 - 6, bw + 12, bh + 12); ctx.strokeStyle = 'rgba(236,230,218,.4)'; ctx.lineWidth = 1; ctx.strokeRect(x0 - 6.5, y0 - 6.5, bw + 13, bh + 13);
    ctx.strokeStyle = 'rgba(236,230,218,.35)'; ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i < RT.n; i += 3) { const x = ox + (RT.X[i] - minx) * sc, y = oy + (RT.Y[i] - miny) * sc; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
    ctx.strokeStyle = UI.red; ctx.lineWidth = 2.5; ctx.beginPath(); const ie = rtIndex(R.s); for (let i = 0; i <= ie; i += 3) { const x = ox + (RT.X[i] - minx) * sc, y = oy + (RT.Y[i] - miny) * sc; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
    ctx.fillStyle = '#fff'; diamond(ox + (R.cx - minx) * sc, oy + (R.cy - miny) * sc, 4, true);
    for (const t of [ROUTE.towns[0], ROUTE.towns[6], ROUTE.towns[8], ROUTE.towns[ROUTE.towns.length - 1]]) { const q = rtPoint(RT.sOfKm(t[1])); uiText(t[0].toLowerCase(), ox + (q.x - minx) * sc + 6, oy + (q.y - miny) * sc + 4, 11, UI.dim, 'left', FS, 700); }
  }
  if (R.stop) uiText(R.stop.kind === 'border' ? 'kufiri · prit radhën' : 'pika e pagesës', W / 2, H * .3, 18, UI.gold, 'center', FS, 700, 0, 6);
  if (R.t < 6 && !R.stop) uiText(isTouch ? 'shkopi · drejto   ·   bori · zhurmë' : 'A D  drejto   ·   W S  shpejt / ngadalë   ·   space  bori', W / 2, H - 24, 15, UI.dim, 'center', FS, 500);
}

// ---------------------------------------------------------------------
//  hooks
// ---------------------------------------------------------------------
const _updateRT = update;
update = function (rdt) {
  if (G.state !== 'road') return _updateRT(rdt);
  musicUpdate(rdt); updateSubs(rdt); G.stateT += rdt;
  if (G.banner) { G.banner.t += rdt; if (G.banner.t > G.banner.dur) G.banner = null; }
  if (inp.pauseP) { G.paused = !G.paused; sfx('click'); }
  if (G.paused) { if (inp.attackP || tp.any) G.paused = false; return; }
  updateRoad(rdt);
};
const _renderRT = render;
render = function () {
  if (G.state !== 'road' || !G.road) return _renderRT();
  drawRoadScene();
  drawRoadHUD();
  // subtitles and banners use the normal HUD pieces
  const small = W < 640; hudBanner(small); hudSub(small);
  if (G.paused) { ctx.fillStyle = 'rgba(4,5,8,.75)'; ctx.fillRect(0, 0, W, H); uiText('PAUZË', W / 2, H / 2, 56, UI.bone, 'center', FD, 700, 10); }
  if (isTouch) drawTouch();
  drawDev();
};
const _touchButtonsRT = touchButtons;
touchButtons = function () {
  if (G.state === 'road') return [{ id: 'horn', x: W - 86, y: H - 110, r: 50, label: 'BORI' }, { id: 'pause', x: W - 30, y: 30, r: 20, label: 'II' }];
  return _touchButtonsRT();
};
