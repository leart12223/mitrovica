'use strict';
/* =====================================================================
   UI — quiet, ornamental, bone-white on black.
   Hollow Knight's restraint, Albanian details: plis caps for health,
   the double-headed eagle in the killstreak vessel, kilim diamonds in
   every rule line, red and black accents.
   ===================================================================== */
const FD = '"Cinzel", "Trajan Pro", Georgia, serif';             // display
const FS = '"Cormorant Garamond", Georgia, serif';                // text
const UI = { bone: '#ece6da', dim: 'rgba(236,230,218,.55)', faint: 'rgba(236,230,218,.25)', red: '#c8102e', redGlow: 'rgba(200,16,46,.55)', gold: '#c9a65a', ink: 'rgba(6,7,10,.86)' };

// ---------- primitives ----------
function uiText(s, x, y, size, col = UI.bone, align = 'center', font = FD, weight = 600, spacing = 0, glow = 0) {
  ctx.font = `${weight} ${size}px ${font}`; ctx.textAlign = align; ctx.fillStyle = col;
  if ('letterSpacing' in ctx) ctx.letterSpacing = spacing + 'px';
  if (glow) { ctx.shadowColor = 'rgba(0,0,0,.95)'; ctx.shadowBlur = glow; }
  ctx.fillText(s, x, y);
  ctx.shadowBlur = 0; if ('letterSpacing' in ctx) ctx.letterSpacing = '0px'; ctx.textAlign = 'left';
}
function diamond(x, y, r, fill) { ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y); ctx.closePath(); if (fill) ctx.fill(); else ctx.stroke(); }
// a rule line with kilim diamonds in the middle and fading ends
function ornLine(cx, y, w, col = UI.bone, a = 1) {
  ctx.save(); ctx.globalAlpha *= a;
  const g = ctx.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0); g.addColorStop(0, 'rgba(236,230,218,0)'); g.addColorStop(.35, col); g.addColorStop(.65, col); g.addColorStop(1, 'rgba(236,230,218,0)');
  ctx.strokeStyle = g; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(cx - w / 2, y); ctx.lineTo(cx - 16, y); ctx.moveTo(cx + 16, y); ctx.lineTo(cx + w / 2, y); ctx.stroke();
  ctx.fillStyle = col; diamond(cx, y, 4.5, true); ctx.fillStyle = UI.red; diamond(cx, y, 2, true);
  ctx.fillStyle = col; diamond(cx - 11, y, 2, true); diamond(cx + 11, y, 2, true);
  ctx.strokeStyle = col; ctx.beginPath(); ctx.moveTo(cx - w * .32, y - 3); ctx.lineTo(cx - w * .32 + 3, y); ctx.lineTo(cx - w * .32, y + 3); ctx.moveTo(cx + w * .32, y - 3); ctx.lineTo(cx + w * .32 - 3, y); ctx.lineTo(cx + w * .32, y + 3); ctx.stroke();
  ctx.restore();
}
// thin framed panel with corner diamonds
function panel(x, y, w, h, a = .86) {
  ctx.fillStyle = `rgba(6,7,10,${a})`; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(236,230,218,.35)'; ctx.lineWidth = 1; ctx.strokeRect(x + .5, y + .5, w - 1, h - 1);
  ctx.strokeStyle = 'rgba(236,230,218,.12)'; ctx.strokeRect(x + 4.5, y + 4.5, w - 9, h - 9);
  ctx.fillStyle = UI.bone; for (const [cx, cy] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) diamond(cx, cy, 3.5, true);
}
// the plis (felt cap): one per 10 health
function plis(x, y, s, fill) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.beginPath(); ctx.moveTo(-9, 2); ctx.bezierCurveTo(-9, -9, 9, -9, 9, 2); ctx.closePath();
  if (fill > 0) {
    ctx.save(); ctx.clip(); ctx.fillStyle = 'rgba(236,230,218,.12)'; ctx.fillRect(-10, -10, 20, 14);
    ctx.fillStyle = '#f2ede2'; ctx.fillRect(-10, -10, 20 * fill, 14); ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(2, -10, 8, 14); ctx.restore();
  } else { ctx.fillStyle = 'rgba(236,230,218,.07)'; ctx.fill(); }
  ctx.strokeStyle = fill > 0 ? '#f8f4ea' : 'rgba(236,230,218,.35)'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.fillStyle = fill > 0 ? '#d9d2c2' : 'rgba(236,230,218,.25)'; ctx.fillRect(-10, 1.5, 20, 2);
  ctx.restore();
}
function coin(x, y, r) { ctx.fillStyle = UI.gold; circ(x, y, r); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 1; circ(x, y, r - 2); ctx.stroke(); ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.font = `700 ${r}px ${FD}`; ctx.textAlign = 'center'; ctx.fillText('L', x, y + r * .36); ctx.textAlign = 'left'; }
// the killstreak vessel: a round frame holding the eagle; fills red as the streak climbs
function vessel(x, y, r) {
  const lvl = clamp(G.streak / 40, 0, 1);
  ctx.fillStyle = 'rgba(6,7,10,.75)'; circ(x, y, r); ctx.fill();
  if (lvl > 0) {
    ctx.save(); circ(x, y, r - 3); ctx.clip();
    const top = y + r - (2 * r) * lvl;
    const g = ctx.createLinearGradient(0, top, 0, y + r); g.addColorStop(0, '#e2364f'); g.addColorStop(1, '#5a0613'); ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(x - r, y + r); for (let k = -r; k <= r; k += 4) ctx.lineTo(x + k, top + Math.sin(G.time * 3 + k * .2) * 2); ctx.lineTo(x + r, y + r); ctx.fill();
    ctx.restore();
  }
  ctx.save(); ctx.translate(x, y + 2); drawEagle(r * .55, lvl > .55 ? 'rgba(10,10,12,.85)' : 'rgba(236,230,218,.82)'); ctx.restore();
  ctx.strokeStyle = UI.bone; ctx.lineWidth = 2; circ(x, y, r); ctx.stroke();
  ctx.strokeStyle = 'rgba(236,230,218,.35)'; ctx.lineWidth = 1; circ(x, y, r + 4); ctx.stroke();
  ctx.fillStyle = UI.bone; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 - Math.PI / 4; diamond(x + Math.cos(a) * (r + 4), y + Math.sin(a) * (r + 4), 3, true); }
  uiText(String(G.streak), x, y + r + 20, 13, UI.dim, 'center', FD, 700);
}

// ---------- in-play HUD ----------
const WEAPON_NAME = { sickle: 'DRAPËRI', ak: 'KALLASHNIKOVI', fmj: 'KALLASHNIKOVI · FMJ' };
function hudPlayer(small) {
  const x0 = small ? 16 : 22, vy = small ? 46 : 56, vr = small ? 26 : 34;
  vessel(x0 + vr, vy, vr);
  // plis row
  const n = Math.ceil(P.max / 10), per = Math.min(10, n), sp = small ? 18 : 23, sc = small ? .78 : 1, hx = x0 + vr * 2 + 16, hy = vy - (small ? 10 : 12);
  for (let i = 0; i < n; i++) {
    const row = i / per | 0, col = i % per, f = clamp((P.hp - i * 10) / 10, 0, 1);
    const shake = P.hurtFlash > .5 && f < 1 && f > 0 ? rnd(-1, 1) : 0;
    plis(hx + col * sp + shake, hy + row * 16, sc, f);
  }
  if (P.hp < 30 && P.alive) { ctx.fillStyle = `rgba(200,16,46,${.25 + Math.sin(G.time * 6) * .15})`; ctx.fillRect(hx - 12, hy + 6, per * sp, 1.5); }
  // lek and weapon
  const ly = hy + (Math.ceil(n / per) - 1) * 16 + 26;
  coin(hx - 2, ly - 5, 7); uiText(String(G.lek || 0), hx + 10, ly, 15, UI.bone, 'left', FD, 700);
  const gun = P.weapon === 'gun' && P.gun;
  uiText(WEAPON_NAME[gun ? P.gun : 'sickle'] + (gun ? '  ' + P.ammo : ''), hx + 64, ly, 11, gun ? UI.gold : UI.dim, 'left', FD, 600, 1.5);
  if (P.gun && !gun) uiText((isTouch ? 'SWAP' : 'Q') + ' · ' + (P.gun === 'fmj' ? 'FMJ' : 'KALLASH') + ' ' + P.ammo, hx + 64, ly + 15, 10, UI.faint, 'left', FD, 600, 1);
  const b = []; if (G.buffs) { if (G.buffs.spd > 0) b.push('makiato ' + Math.ceil(G.buffs.spd)); if (G.buffs.dmg > 0) b.push('bakllava ' + Math.ceil(G.buffs.dmg)); if (G.buffs.regen > 0) b.push('çaj ' + Math.ceil(G.buffs.regen)); }
  if (b.length) uiText(b.join('  ·  '), hx, ly + 18, 13, UI.gold, 'left', FS, 500);
  // killstreak diamonds in a row under the lek line
  const sy = ly + (b.length ? 40 : 24);
  if (!(small && isTouch)) STREAKS.forEach((S, i) => {
    const dx = hx + 6 + i * 26, dy = sy;
    const ready = G.charges[S.key] > 0;
    ctx.fillStyle = ready ? (Math.sin(G.time * 6 + i) > 0 ? '#ff4a62' : UI.red) : 'rgba(6,7,10,.8)'; diamond(dx, dy, 9, true);
    ctx.strokeStyle = ready ? UI.bone : 'rgba(236,230,218,.4)'; ctx.lineWidth = 1; diamond(dx, dy, 9, false);
    if (!ready && !G.cyc[S.key]) { const p = clamp(G.streak / S.need, 0, 1); ctx.fillStyle = 'rgba(236,230,218,.3)'; ctx.save(); ctx.beginPath(); ctx.rect(dx - 9, dy + 9 - 18 * p, 18, 18 * p); ctx.clip(); diamond(dx, dy, 9, true); ctx.restore(); }
    uiText(String(i + 1), dx, dy + 3.5, 9, ready ? '#fff' : UI.dim, 'center', FD, 700);
  });
  // a quiet legend for ready streaks
  const rdy = STREAKS.filter(S => G.charges[S.key] > 0);
  if (rdy.length && !isTouch) uiText(rdy.map(S => (STREAKS.indexOf(S) + 1) + ' ' + S.name.toLowerCase()).join('   '), hx - 4, sy + 26, 14, '#ff6a7e', 'left', FS, 700, 0, 4);
}
function hudTop(small) {
  const cx = W / 2;
  if (G.state === 'boss' && G.boss) return;
  if (G.state === 'play' && G.ws) {
    const w = curWave(G.wave), left = Math.max(0, G.ws.dur - G.ws.t), mm = Math.floor(left / 60), ss = Math.floor(left % 60), urgent = left < 10;
    const y = small ? 118 : 34;
    uiText((w.name + '  ·  ' + w.sub).toUpperCase(), cx, y, small ? 12 : 14, UI.dim, 'center', FD, 600, 3);
    ornLine(cx, y + 10, small ? 220 : 320, UI.bone, .7);
    uiText(mm + ':' + String(ss).padStart(2, '0'), cx, y + 36, small ? 22 : 26, urgent && Math.floor(G.time * 4) % 2 ? '#ff4a62' : UI.bone, 'center', FD, 700, 2);
    ctx.fillStyle = 'rgba(236,230,218,.15)'; ctx.fillRect(cx - 60, y + 44, 120, 1.5); ctx.fillStyle = urgent ? UI.red : UI.bone; ctx.fillRect(cx - 60, y + 44, 120 * clamp(G.ws.t / G.ws.dur, 0, 1), 1.5);
  } else if (G.state === 'break') {
    uiText('PUSHIM', cx, small ? 118 : 36, small ? 12 : 14, UI.dim, 'center', FD, 600, 4); ornLine(cx, (small ? 118 : 36) + 10, 220, UI.bone, .7);
    uiText(String(Math.ceil(G.breakT)), cx, (small ? 118 : 36) + 40, 26, UI.bone, 'center', FD, 700);
  }
  if (G.mode === 'endless' && G.state !== 'boss') { const b = store('endless'); if (b) uiText('best · vala ' + b.wave, cx, small ? 182 : 100, 13, UI.faint, 'center', FS, 500); }
}
function hudBoss(small) {
  const B = G.boss; if (!B || G.state !== 'boss') return;
  const D = BOSS_DEFS[B.type], w = Math.min(560, W - 60), x = W / 2 - w / 2, y = H - (isTouch ? 360 : 92);
  uiText(D.name, W / 2, y - 12, small ? 16 : 20, UI.bone, 'center', FD, 700, 4, 6);
  ctx.fillStyle = 'rgba(6,7,10,.8)'; ctx.fillRect(x, y, w, 8);
  const p = B.hp / B.max, g = ctx.createLinearGradient(x, 0, x + w * p, 0); g.addColorStop(0, '#5a0613'); g.addColorStop(1, '#e2364f');
  ctx.fillStyle = g; ctx.fillRect(x + 1, y + 1, (w - 2) * p, 6);
  ctx.strokeStyle = 'rgba(236,230,218,.6)'; ctx.lineWidth = 1; ctx.strokeRect(x + .5, y + .5, w - 1, 7);
  ctx.fillStyle = UI.bone; for (const f of [.33, .66]) diamond(x + w * f, y + 4, 3, true);
  diamond(x - 8, y + 4, 4.5, true); diamond(x + w + 8, y + 4, 4.5, true);
  uiText(D.phases[B.phase - 1], W / 2, y + 24, 13, UI.dim, 'center', FS, 500, 1);
}
function hudCombo(small) {
  if (G.combo < 5) return;
  const x = W - (small ? 56 : 84), y = H / 2 - 40, a = clamp(G.comboT / 2.2, 0, 1);
  ctx.globalAlpha = .4 + a * .6;
  uiText(String(G.combo), x, y, small ? 30 : 42, G.combo >= 32 ? '#ff4a62' : UI.bone, 'center', FD, 900, 0, 8);
  uiText(['', 'mirë', 'brutal', 'egër', 'ballkanik', 'masakër'][Math.min(5, Math.floor(G.combo / 8) + 1)], x, y + 20, 15, UI.dim, 'center', FS, 700);
  ctx.globalAlpha = 1;
}
function hudArea() {
  // Hollow Knight-style area title whenever you walk into a new named place
  if (!G.zone || G.zoneT > 3.6 || G.shopOpen) return;
  const a = clamp(Math.min(G.zoneT * 2.5, (3.6 - G.zoneT) * 2), 0, 1), y = H * .3;
  ctx.globalAlpha = a;
  uiText(MAP.name.toUpperCase(), W / 2, y - 26, 13, UI.dim, 'center', FD, 600, 5, 6);
  uiText(G.zone.name, W / 2, y + 8, W < 640 ? 26 : 38, UI.bone, 'center', FD, 700, 3, 10);
  ornLine(W / 2, y + 26, Math.min(420, W - 60), UI.bone, 1);
  ctx.globalAlpha = 1;
}
function hudBanner(small) {
  const b = G.banner; if (!b) return;
  const a = clamp(Math.min(b.t * 4, (b.dur - b.t) * 3), 0, 1), y = H * .42; if (!b.title && !b.sub) return;
  ctx.globalAlpha = a;
  const g = ctx.createLinearGradient(0, y - 60, 0, y + 40); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.5, 'rgba(0,0,0,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, y - 60, W, 100);
  if (b.title) uiText(b.title.toUpperCase(), W / 2, y, small ? 30 : 48, UI.bone, 'center', FD, 700, 4, 12);
  ornLine(W / 2, y + 14, Math.min(460, W - 40), UI.bone, 1);
  if (b.sub) uiText(b.sub.toLowerCase(), W / 2, y + 40, small ? 16 : 20, UI.dim, 'center', FS, 500, 1);
  ctx.globalAlpha = 1;
}
function hudSub(small) {
  const s = G.sub; if (!s) return;
  const a = clamp(Math.min(s.t * 5, (s.dur - s.t) * 4), 0, 1), y = isTouch && G.state === 'qte' ? H * .2 : H - (G.letter > .5 ? H * .06 : (isTouch ? 300 : 56)) - (s.tr ? 22 : 0);
  ctx.globalAlpha = a;
  const g = ctx.createLinearGradient(0, y - 50, 0, y + 40); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.5, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, y - 50, W, 96);
  const who = s.who === 'BOSS' ? 'THE BODYBUILDER' : s.who;
  uiText(who, W / 2, y - 22, 11, s.who === 'FLAMUR' ? '#cfe3f2' : BOSSNAMES.includes(s.who) || s.who === 'BOSS' ? '#ff8a9a' : UI.gold, 'center', FD, 700, 4);
  uiText(s.text, W / 2, y + 2, small ? 18 : 22, UI.bone, 'center', FS, 700, 0, 6);
  if (s.tr) uiText(s.tr, W / 2, y + 24, small ? 14 : 16, UI.dim, 'center', FS, 500, 0, 4);
  ctx.globalAlpha = 1;
}
function hudTips(small) {
  if (G.tip) {
    G.tip.t += 1 / 60; const a = clamp(Math.min(G.tip.t * 3, (5 - G.tip.t) * 2), 0, 1);
    if (a <= 0 && G.tip.t > 1) G.tip = null;
    else { ctx.globalAlpha = a; const y = small ? 220 : 128; uiText(G.tip.title.replace('NEW: ', ''), W / 2, y, small ? 16 : 18, '#ff8a9a', 'center', FD, 700, 3, 6); uiText(G.tip.sub.toLowerCase(), W / 2, y + 20, small ? 14 : 16, UI.dim, 'center', FS, 500, 0, 4); ctx.globalAlpha = 1; }
  }
  if (G.disc) {
    const d = G.disc; d.t += 1 / 60; const a = clamp(Math.min(d.t * 3, (6 - d.t) * 2), 0, 1);
    if (a <= 0 && d.t > 1) G.disc = null;
    else { ctx.globalAlpha = a; const w = Math.min(520, W - 30), h = d.lore ? 96 : 70, x = W / 2 - w / 2, y = small ? 250 : H * .62; panel(x, y, w, h, .82); uiText('ZBULUAR · ' + d.kind.toUpperCase(), W / 2, y + 22, 10, UI.gold, 'center', FD, 700, 4); uiText(d.name, W / 2, y + 48, small ? 18 : 22, UI.bone, 'center', FD, 700, 1); if (d.lore) wrapText(d.lore, W / 2, y + 74, w - 40, 15, UI.dim, `italic 500 15px ${FS}`); ctx.globalAlpha = 1; }
  }
  if (G.nearShop && !G.shopOpen) uiText((isTouch ? 'hyr · ' : 'E  ·  hyr  ·  ') + G.nearShop.name, W / 2, H / 2 + 64, 18, UI.bone, 'center', FS, 700, 0, 6);
  if (playableState() && G.band) { const w = Math.min(320, W - 40), y = H - (isTouch ? 330 : 110); uiText('BANDA', W / 2, y - 8, 11, UI.gold, 'center', FD, 700, 4); ctx.fillStyle = 'rgba(6,7,10,.8)'; ctx.fillRect(W / 2 - w / 2, y, w, 6); ctx.fillStyle = G.band.hp < G.band.max * .3 ? UI.red : UI.gold; ctx.fillRect(W / 2 - w / 2 + 1, y + 1, (w - 2) * clamp(G.band.hp / G.band.max, 0, 1), 4); if (G.valle > 0) uiText('valle e madhe · ' + G.valle.toFixed(1), W / 2, y + 24, 15, UI.gold, 'center', FS, 700); }
}
function playableState() { return ['play', 'break', 'boss'].includes(G.state); }
function drawMinimap(small) {
  if (small && isTouch) return;
  const mw = small ? 110 : 160, mh = mw * WH / WW, x = W - mw - 22, y = 22, s = mw / WW;
  ctx.save(); ctx.beginPath(); ctx.arc(x + mw / 2, y + mh / 2, Math.max(mw, mh) * .56, 0, TAU); ctx.rect(x, y, mw, mh); ctx.restore();
  ctx.globalAlpha = .9; if (minimapCv) ctx.drawImage(minimapCv, x, y, mw, mh); ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(6,7,10,.25)'; ctx.fillRect(x, y, mw, mh);
  drawMinimapX(x, y, s);
  ctx.fillStyle = '#ff4a62'; for (const e of G.enemies) ctx.fillRect(x + e.x * s - 1, y + e.y * s - 1, 2, 2);
  if (G.boss && G.state === 'boss') { ctx.fillStyle = UI.gold; diamond(x + G.boss.x * s, y + G.boss.y * s, 4, true); }
  ctx.fillStyle = '#fff'; diamond(x + P.x * s, y + P.y * s, 3.5, true);
  ctx.strokeStyle = 'rgba(236,230,218,.6)'; ctx.lineWidth = 1; ctx.strokeRect(x - .5, y - .5, mw + 1, mh + 1);
  ctx.strokeStyle = 'rgba(236,230,218,.2)'; ctx.strokeRect(x - 4.5, y - 4.5, mw + 9, mh + 9);
  ctx.fillStyle = UI.bone; for (const [cx, cy] of [[x - 4, y - 4], [x + mw + 4, y - 4], [x - 4, y + mh + 4], [x + mw + 4, y + mh + 4]]) diamond(cx, cy, 3, true);
  uiText('V', x + mw / 2, y - 8, 10, UI.dim, 'center', FD, 700);
  if (G.up) uiText('zbulime ' + G.found.size + ' / ' + G.foundTotal, x + mw, y + mh + 20, 14, UI.dim, 'right', FS, 700);
  uiText(G.score.toLocaleString(), x + mw, y + mh + 38, 13, UI.faint, 'right', FD, 600, 1);
}
function drawTouch() {
  if (stick.id !== null) { ctx.strokeStyle = 'rgba(236,230,218,.3)'; ctx.lineWidth = 1.5; circ(stick.x0, stick.y0, 55); ctx.stroke(); ctx.fillStyle = 'rgba(236,230,218,.3)'; const dx = stick.x - stick.x0, dy = stick.y - stick.y0, d = Math.hypot(dx, dy), m = Math.min(d, 55); diamond(stick.x0 + (d ? dx / d * m : 0), stick.y0 + (d ? dy / d * m : 0), 18, true); }
  for (const b of touchButtons()) {
    let on = tstate[b.id], ready = false;
    if (b.streak !== undefined) ready = G.charges[['k', 'f', 'd', 'b', 'a'][b.streak]] > 0;
    ctx.fillStyle = on ? 'rgba(236,230,218,.25)' : ready ? 'rgba(200,16,46,.6)' : 'rgba(6,7,10,.45)'; circ(b.x, b.y, b.r); ctx.fill();
    ctx.strokeStyle = ready ? '#ff6a7e' : 'rgba(236,230,218,.55)'; ctx.lineWidth = 1.2; circ(b.x, b.y, b.r); ctx.stroke();
    uiText(b.label === 'SLASH' ? 'PRE' : b.label === 'HEAVY' ? 'FORTË' : b.label === 'ROLL' ? 'RROTULLO' : b.label, b.x, b.y + 5, b.r > 40 ? 14 : 11, UI.bone, 'center', FD, 700, 1);
  }
}

function drawHUD() {
  const small = W < 640, playable = playableState();
  if (G.letter > 0) { const h = H * .11 * easeOut(G.letter); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, h); ctx.fillRect(0, H - h, W, h); }
  if (G.redFlash > 0) { ctx.fillStyle = `rgba(150,0,20,${G.redFlash * .35})`; ctx.fillRect(0, 0, W, H); }
  if (G.state === 'title') return drawTitle();
  if (G.state === 'menu') return drawMenu();
  if (G.state === 'card') return drawCard();
  if (G.state === 'chapterDone') return drawChapterDone();
  // vignette always: a soft dark frame like an old lantern
  const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .42, W / 2, H / 2, Math.max(W, H) * .75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, P.hp < 30 && P.alive ? `rgba(90,0,12,${.55 + Math.sin(G.time * 6) * .1})` : 'rgba(0,0,0,.5)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  if (playable || G.state === 'dead') {
    hudPlayer(small); hudTop(small); hudBoss(small); hudCombo(small); drawMinimap(small); hudArea(); hudTips(small);
  }
  hudBanner(small); hudSub(small);
  if (G.state === 'bossIntro') uiText(isTouch ? 'prek për të vazhduar' : 'kliko · enter', W - 24, H - 18, 14, UI.faint, 'right', FS, 500);
  if (G.state === 'qte') drawQTEScreen();
  if (G.state === 'dead') {
    ctx.fillStyle = `rgba(4,0,2,${Math.min(.75, G.stateT * .6)})`; ctx.fillRect(0, 0, W, H);
    uiText(G.bandDead ? 'MUZIKA U NDAL' : 'FLAMURI RA', W / 2, H / 2 - 10, small ? 40 : 66, '#e2364f', 'center', FD, 700, 6, 14);
    ornLine(W / 2, H / 2 + 10, Math.min(460, W - 40), UI.bone, 1);
    uiText(G.bandDead ? 'the band went silent. the wedding is over.' : G.mode === 'endless' ? 'you reached wave ' + (G.wave + 1) + ' · best ' + ((store('endless') || {}).wave || 0) : G.checkpoint === 'boss' && G.boss ? BOSS_DEFS[G.boss.type].name.toLowerCase() + ' stands over your body.' : 'the undead feast on ' + MAP.name.toLowerCase() + '.', W / 2, H / 2 + 40, 20, UI.dim, 'center', FS, 500);
    if (G.stateT > 1.5) uiText((isTouch ? 'prek' : 'kliko') + ' · ' + (G.mode === 'endless' ? 'fillo sërish' : 'provo prapë') + (isTouch ? '' : '     esc · menyja'), W / 2, H / 2 + 86, 18, UI.bone, 'center', FS, 700);
  }
  if (G.state === 'victory') drawVictory();
  if (G.paused) { ctx.fillStyle = 'rgba(4,5,8,.75)'; ctx.fillRect(0, 0, W, H); uiText('PAUZË', W / 2, H / 2, 56, UI.bone, 'center', FD, 700, 10); ornLine(W / 2, H / 2 + 16, 300, UI.bone); uiText((isTouch ? 'prek' : 'kliko') + ' për të vazhduar  ·  M zëri  ·  − + muzika', W / 2, H / 2 + 44, 17, UI.dim, 'center', FS, 500); }
  if (G.volT && (G.volT.t -= 1 / 60) > 0) { uiText('muzika ' + Math.round(MUS.level * 100) + '%', W / 2, H / 2 + 8, 22, UI.bone, 'center', FS, 700, 0, 8); }
  drawShop();
  if (isTouch && (playable || G.state === 'qte') && !G.shopOpen) drawTouch();
  drawDev();
}

// ---------- title, menu, story, results ----------
function backdrop(a) { const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, `rgba(4,5,8,${a})`); g.addColorStop(.5, `rgba(4,5,8,${a * .6})`); g.addColorStop(1, `rgba(4,5,8,${Math.min(1, a * 1.2)})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
function logo(y, s) {
  ctx.save(); ctx.translate(W / 2, y - s * 1.1); drawEagle(s * .55, UI.red); ctx.restore();
  uiText('MITROVICE', W / 2, y, s, UI.bone, 'center', FD, 700, s * .12, 14);
  ornLine(W / 2, y + s * .3, Math.min(W - 40, s * 6.5), UI.bone, 1);
  uiText('MASSACRE', W / 2, y + s * .95, s * .62, UI.red, 'center', FD, 900, s * .3, 14);
}
function drawTitle() {
  backdrop(.55); const small = W < 640, s = small ? 40 : Math.min(84, W / 11);
  logo(H * .36, s);
  uiText('mitrovica · obiliq · bregu i diellit · prishtina', W / 2, H * .36 + s * 1.5, small ? 15 : 19, UI.dim, 'center', FS, 500, 1);
  const a = .5 + Math.sin(G.time * 2.5) * .5; ctx.globalAlpha = .35 + a * .65;
  uiText(isTouch ? 'PREK PËR TË FILLUAR' : 'SHTYP ÇDO TAST', W / 2, H * .72, small ? 15 : 18, UI.bone, 'center', FD, 600, 6); ctx.globalAlpha = 1;
  const ctl = isTouch || small ? ['shkopi · lëviz     pre · kombinim     fortë · mbaje', 'rrotullo · shmang     1–5 · seritë e vrasjeve'] : ['WASD lëviz   ·   miu shënjon   ·   klik i majtë pre   ·   klik i djathtë mbaje për goditje të fortë   ·   space rrotullohu', '1–5 seritë   ·   Q armët   ·   E hyr   ·   P pauzë   ·   M zëri   ·   − + muzika   ·   V zërat   ·   ` dev'];
  ctl.forEach((l, i) => uiText(l, W / 2, H * .83 + i * 22, small ? 13 : 15, UI.faint, 'center', FS, 500));
}
function drawMenu() {
  backdrop(.78); const small = W < 640, m = G.menu, s = small ? 30 : 52;
  logo(H * .16 + s, s);
  if (m.list === 'credits') {
    const lines = ['muzika · aranzhime origjinale në stilin e valleve tradicionale', 'harta · © OpenStreetMap contributors (ODbL)', 'mitrovica · obiliq · bregu i diellit · prishtina', 'personazhet janë të trilluar · adem jashari shfaqet me respekt'];
    lines.forEach((l, i) => uiText(l, W / 2, H * .46 + i * 30, small ? 15 : 19, UI.dim, 'center', FS, 500));
  }
  if (DEV.on) uiText('DEV MODE ON' + (isTouch ? ' · open it with the DEV button in game' : ' · ` in game'), 12, H - 12, 12, '#9dff7a', 'left', 'monospace', 700);
  const L = menuLayout();
  L.forEach((it, i) => {
    const sel = i === m.i, y = it.y;
    if (sel) { ctx.font = `700 ${small ? 18 : 24}px ${FD}`; const hw = ctx.measureText(it.label).width / 2 + it.label.length * 1.5 + 22; ctx.fillStyle = UI.red; diamond(it.x - hw, y - 8, 5, true); diamond(it.x + hw, y - 8, 5, true); ctx.strokeStyle = 'rgba(236,230,218,.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(it.x - hw - 40, y - 8); ctx.lineTo(it.x - hw - 9, y - 8); ctx.moveTo(it.x + hw + 9, y - 8); ctx.lineTo(it.x + hw + 40, y - 8); ctx.stroke(); }
    uiText(it.label, it.x, y, small ? 18 : 24, it.locked ? 'rgba(236,230,218,.25)' : sel ? '#fff' : UI.dim, 'center', FD, 700, 3, sel ? 10 : 0);
    if (sel || small) uiText(it.sub.toLowerCase(), it.x, y + (small ? 17 : 16), small ? 12 : 14, it.locked ? 'rgba(236,230,218,.25)' : UI.gold, 'center', FS, 500);
  });
  uiText(isTouch ? 'prek për të zgjedhur' : '▲ ▼ · enter · esc', W / 2, H - 22, 14, UI.faint, 'center', FS, 500);
}
function drawCard() {
  const c = G.card; if (!c) return; const small = W < 640;
  backdrop(.9);
  if (G.mode === 'story') { const ch = CHAPTERS[G.chapter]; if (G.chapterEnd) uiText('FUNDI', W / 2, H * .2, small ? 36 : 54, UI.red, 'center', FD, 700, 10, 10); else { uiText(ch.num, W / 2, H * .15, 13, UI.dim, 'center', FD, 700, 6); uiText(ch.name, W / 2, H * .15 + 40, small ? 32 : 50, UI.bone, 'center', FD, 700, 6, 10); uiText(ch.en.toLowerCase() + ' · ' + ch.place.toLowerCase(), W / 2, H * .15 + 66, 16, UI.dim, 'center', FS, 500, 1); } }
  else uiText(G.mode === 'wedding' ? 'DASMA' : 'PALLATI I RINISË', W / 2, H * .18, small ? 32 : 50, UI.bone, 'center', FD, 700, 6, 10);
  ornLine(W / 2, H * .15 + 84, Math.min(460, W - 40), UI.bone, 1);
  const maxW = Math.min(720, W - 50);
  for (let k = Math.max(0, c.i - 1); k <= c.i; k++) {
    const L = c.lines[k], y = H * .55 + (k - c.i) * (small ? 100 : 120), a = k === c.i ? clamp(c.t * 3, 0, 1) : .25;
    ctx.globalAlpha = a;
    if (L[0] !== NAR) uiText(L[0] === 'FLAMUR' ? 'FLAMURI' : L[0], W / 2, y - 30, 11, L[0] === 'FLAMUR' ? '#cfe3f2' : UI.gold, 'center', FD, 700, 5);
    wrapText(L[1], W / 2, y, maxW, small ? 20 : 26, UI.bone, `${L[0] === NAR ? 'italic 500' : '700'} ${small ? 20 : 26}px ${FS}`);
    if (L[2]) wrapText(L[2], W / 2, y + (small ? 28 : 34), maxW, small ? 15 : 18, UI.dim, `italic 500 ${small ? 15 : 18}px ${FS}`);
  }
  ctx.globalAlpha = 1;
  uiText(isTouch ? 'prek' : 'kliko · enter', W - 24, H - 20, 14, UI.faint, 'right', FS, 500);
}
function resultsPanel(title, sub, stats, cta) {
  const a = Math.min(1, G.stateT * .8), small = W < 640; backdrop(a * .85); ctx.globalAlpha = a;
  uiText(title, W / 2, H * .2, small ? 34 : 56, UI.bone, 'center', FD, 700, 6, 12); ornLine(W / 2, H * .2 + 16, Math.min(480, W - 40), UI.bone, 1);
  if (sub) uiText(sub, W / 2, H * .2 + 46, small ? 16 : 20, UI.dim, 'center', FS, 500);
  const bw = Math.min(420, W - 40), bx = W / 2 - bw / 2, by = H * .34, bh = stats.length * 30 + 24; panel(bx, by, bw, bh, .7);
  stats.forEach(([k, v], i) => { uiText(k, bx + 24, by + 34 + i * 30, 13, UI.dim, 'left', FD, 600, 2); uiText(String(v), bx + bw - 24, by + 34 + i * 30, 18, UI.bone, 'right', FD, 700); });
  if (cta && G.stateT > 1.5) { ctx.globalAlpha = a * (.5 + Math.sin(G.time * 3) * .5); uiText(cta, W / 2, H - 40, 18, UI.bone, 'center', FD, 600, 5); }
  ctx.globalAlpha = 1;
}
function runStats() { const t = G.runT; return [['koha', Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0')], ['zombie', G.kills], ['seria', G.bestStreak], ['kombinimi', 'x' + G.maxCombo], ['zbulime', G.found ? G.found.size + '/' + G.foundTotal : '-'], ['pikët', G.score.toLocaleString()]]; }
function drawChapterDone() {
  const ch = CHAPTERS[G.chapter] || { num: '', name: '' };
  resultsPanel(G.mode === 'endless' ? 'BOSI RA' : ch.name, G.mode === 'story' ? ch.num.toLowerCase() + ' · e kryer' : '', runStats(), (isTouch ? 'PREK' : 'KLIKO') + (G.chapter < CHAPTERS.length - 1 ? ' · KAPITULLI TJETËR' : ' · FUNDI'));
}
function drawVictory() {
  if (G.weddingWin) return resultsPanel('DASMA U KRY', 'the band never stopped. the couple is married.', runStats(), (isTouch ? 'PREK' : 'KLIKO') + ' · MENYJA');
  if (G.finalWin) return resultsPanel('FUNDI', 'mitrovica, obiliq, bregu i diellit and prishtina are safe — for now.', runStats(), (isTouch ? 'PREK' : 'KLIKO') + ' · MENYJA');
  resultsPanel('FITORE', 'mitrovica is safe — for now.', runStats(), (isTouch ? 'PREK' : 'KLIKO') + ' · MENYJA');
}
function drawShop() {
  const so = G.shopOpen; if (!so) return; const L = shopLayout(), small = W < 640;
  ctx.fillStyle = 'rgba(4,5,8,.6)'; ctx.fillRect(0, 0, W, H);
  panel(L.x, L.y, L.w, L.h, .94);
  uiText(so.s.name.toUpperCase(), L.x + L.w / 2, L.y + 36, small ? 18 : 24, UI.bone, 'center', FD, 700, 3);
  ornLine(L.x + L.w / 2, L.y + 50, L.w - 60, UI.bone, .8);
  uiText({ food: 'restorant', cafe: 'kafene', bakery: 'furrë', pharmacy: 'barnatore', clothes: 'rroba', shoes: 'këpucë', jewelry: 'argjendari', phone: 'telefona', market: 'market', hair: 'berber', fuel: 'pompë benzine', shop: 'dyqan' }[so.s.cat] + ' · ' + MAP.name.toLowerCase(), L.x + L.w / 2, L.y + 70, 15, UI.dim, 'center', FS, 500);
  coin(L.x + 26, L.y + 26, 7); uiText(String(G.lek || 0), L.x + 38, L.y + 31, 15, UI.bone, 'left', FD, 700);
  uiText('✕', L.close.x + 14, L.close.y + 20, 16, UI.dim, 'center', FS, 700);
  for (let i = 0; i < L.rows.length; i++) {
    const r = L.rows[i], it = r.it, ok = shopCan(it), maxed = it.max && G.up[it.key] >= it.max;
    ctx.strokeStyle = ok ? 'rgba(236,230,218,.25)' : 'rgba(236,230,218,.08)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(r.x + 10, r.y + r.h); ctx.lineTo(r.x + r.w - 10, r.y + r.h); ctx.stroke();
    ctx.fillStyle = ok ? UI.red : 'rgba(236,230,218,.2)'; diamond(r.x + 10, r.y + 18, 4, true);
    uiText((isTouch ? '' : (i + 1) + '  ') + it.n, r.x + 24, r.y + 22, 17, ok ? UI.bone : 'rgba(236,230,218,.35)', 'left', FD, 700, 1);
    uiText(it.en + (it.max ? '  (' + G.up[it.key] + '/' + it.max + ')' : ''), r.x + 24, r.y + 40, 14, ok ? UI.dim : 'rgba(236,230,218,.25)', 'left', FS, 500);
    if (!maxed) coin(r.x + r.w - 58, r.y + 22, 6);
    uiText(maxed ? 'max' : String(it.p), r.x + r.w - 14, r.y + 28, 16, ok ? UI.bone : '#a55', 'right', FD, 700);
  }
  uiText(so.msg || (isTouch ? 'prek për të blerë · prek jashtë për të dalë' : '1–' + L.rows.length + ' bli  ·  E / esc dil'), W / 2, L.y + L.h - 16, 15, UI.gold, 'center', FS, 500);
}

// =====================================================================
//  DEV MODE  (` to open, or ?dev; on a phone tap the eagle on the menu 5 times)
// =====================================================================
const DEV = { on: QS.has('dev') || !!store('dev'), open: QS.has('dev'), stats: QS.has('dev'), speed: 1, spawnI: 0, overlay: false, fpsT: 0, fps: 60, frames: 0, taps: 0, tapT: 0, btn: null };
const DEV_TYPES = Object.keys(ETYPES);
// where "at cursor" actions land: the mouse on desktop, just ahead of Flamur on touch
function devPoint() { if (!isTouch) return screenToWorld(mouse.x, mouse.y); return { x: P.x + Math.cos(P.face) * 160, y: P.y + Math.sin(P.face) * 160 }; }
function devActions() {
  const st = G.state, at = isTouch ? 'ahead' : 'at cursor';
  const rows = [
    ['N', 'skip wave', () => { if (st === 'play' && G.ws) G.ws.t = G.ws.dur; else if (st === 'break') G.breakT = 0; }],
    ['B', 'go to boss', () => { if (G.mode && G.mode !== 'endless') { G.enemies.forEach(e => e.dead = true); G.wave = waveTotal() - 1; startBossIntro(); } else if (G.mode === 'endless') { G.wave = Math.ceil((G.wave + 1) / 5) * 5 - 1; startBossIntro(); } }],
    ['O', 'boss to 1 hp', () => { if (G.boss && st === 'boss') { G.boss.inv = false; G.boss.hidden = false; G.boss.hp = 1; } }],
    ['C', 'finish chapter', () => { if (G.mode) chapterComplete(); }],
    ['K', 'kill all zombies', () => { for (const e of G.enemies) killEnemy(e, 'boom'); }],
    ['Y', 'spawn 3 ' + DEV_TYPES[DEV.spawnI] + ' ' + at, () => { const w = devPoint(); for (let i = 0; i < 3; i++) resolve(spawnEnemy(DEV_TYPES[DEV.spawnI], w.x + rnd(-30, 30), w.y + rnd(-30, 30))); }],
    ['U', 'next spawn type', () => { DEV.spawnI = (DEV.spawnI + 1) % DEV_TYPES.length; }],
    ['G', 'god mode: ' + (G.god ? 'on' : 'off'), () => { G.god = !G.god; }],
    ['H', 'full health', () => { P.hp = P.max; P.alive = true; }],
    ['L', '+500 lek', () => { G.lek = (G.lek || 0) + 500; }],
    ['J', 'all killstreaks', () => { G.charges = { k: 2, f: 2, d: 2, b: 2, a: 1 }; }],
    ['T', 'teleport ' + (isTouch ? 'ahead' : 'to cursor'), () => { const w = devPoint(), sp = freeNear(w.x, w.y, P.r); P.x = sp.x; P.y = sp.y; }],
    ['R', 'reveal all discoveries', () => { if (G.found) { for (const L of landmarks) G.found.add(L.name); for (const s of sights) G.found.add(s.name); } }],
    ['[ ]', 'game speed ' + DEV.speed + 'x' + (isTouch ? '  (tap to change)' : ''), () => { DEV.speed = DEV.speed >= 4 ? .25 : DEV.speed * 2; }],
    ['I', 'stats overlay: ' + (DEV.stats ? 'on' : 'off'), () => { DEV.stats = !DEV.stats; }],
    ['F', 'collision / pathing view: ' + (DEV.overlay ? 'on' : 'off'), () => { DEV.overlay = !DEV.overlay; }],
    ['X', 'unlock all chapters', () => { store('unlocked', CHAPTERS.length); }]
  ];
  // jump row: six buttons side by side
  rows.push(['1–6', null, null, [['I', () => startMode('story', 0)], ['II', () => startMode('story', 1)], ['III', () => startMode('story', 2)], ['IV', () => startMode('story', 3)], ['DASMA', () => startMode('wedding')], ['ENDL', () => startMode('endless')]]]);
  if (isTouch) rows.push(['', 'turn dev mode off', () => { DEV.on = false; DEV.open = false; store('dev', false); }]);
  return rows;
}
function devKey(code) { return { N: 'KeyN', B: 'KeyB', O: 'KeyO', C: 'KeyC', K: 'KeyK', Y: 'KeyY', U: 'KeyU', G: 'KeyG', H: 'KeyH', L: 'KeyL', J: 'KeyJ', T: 'KeyT', R: 'KeyR', I: 'KeyI', F: 'KeyF', X: 'KeyX' }[code]; }
const inBox = (p, r) => p && p.x > r.x && p.x < r.x + r.w && p.y > r.y && p.y < r.y + r.h;
// the eagle on the menu: tap or click it five times in a row to unlock dev mode
function devLogoBox() { const small = W < 640, s = small ? 30 : 52, y = H * .16 + s; return { x: W / 2 - s * 3, y: y - s * 1.9, w: s * 6, h: s * 2.4 }; }
// runs before the game sees input: while the panel is open, its keys and taps belong to dev mode
function devInput() {
  if (kp.Backquote) { DEV.on = true; DEV.open = !DEV.open; delete kp.Backquote; }
  const tap = tp.any && G.lastTap ? G.lastTap : mouse.lp ? { x: mouse.x, y: mouse.y } : null;
  DEV.tapT -= 1 / 60;
  if (G.state === 'menu' && tap && inBox(tap, devLogoBox())) {
    DEV.taps = DEV.tapT > 0 ? DEV.taps + 1 : 1; DEV.tapT = 1.2;
    if (DEV.taps >= 5) { DEV.taps = 0; DEV.on = !DEV.on; DEV.open = false; store('dev', DEV.on); sfx(DEV.on ? 'ready' : 'click'); }
    tp.any = false; mouse.lp = false; return;
  }
  // the DEV button (touch) opens and closes the panel
  if (DEV.on && DEV.btn && tap && inBox(tap, DEV.btn)) { DEV.open = !DEV.open; sfx('click'); swallowTouch(); return; }
  if (!DEV.open) return;
  const shift = keys.ShiftLeft || keys.ShiftRight;
  delete kp.ShiftLeft; delete kp.ShiftRight; // shift is the dev modifier while the panel is open, not a dodge
  for (const [k, , fn] of devActions()) { const code = devKey(k); if (code && fn && kp[code] && shift) { fn(); delete kp[code]; sfx('click'); } }
  if (shift) for (let i = 1; i <= 6; i++) if (kp['Digit' + i]) { delete kp['Digit' + i]; i <= 4 ? startMode('story', i - 1) : startMode(i === 5 ? 'wedding' : 'endless'); }
  if (kp.BracketLeft) DEV.speed = Math.max(.25, DEV.speed / 2); if (kp.BracketRight) DEV.speed = Math.min(4, DEV.speed * 2);
  // clicks and taps on the panel
  if (tap && DEV.rows) for (const r of DEV.rows) if (inBox(tap, r)) { r.fn(); sfx('click'); tp.any = false; mouse.lp = false; break; }
  // on a phone the open panel takes every touch, so you can't swing or walk by accident
  if (isTouch) swallowTouch();
}
function swallowTouch() { for (const k in tp) delete tp[k]; for (const k in tstate) tstate[k] = false; stick.id = null; }
function drawDev() {
  DEV.frames++; const now = performance.now(); if (now - DEV.fpsT > 500) { DEV.fps = Math.round(DEV.frames * 1000 / (now - DEV.fpsT)); DEV.fpsT = now; DEV.frames = 0; }
  if (DEV.stats) { const s = `${DEV.fps} fps · ${G.enemies.length} zombies · ${G.parts.length} parts · ${tiles.size} tiles · ${decals.length} decals · ${Math.round(P.x)},${Math.round(P.y)} · ${G.state}${G.ws ? ' · ' + G.ws.t.toFixed(0) + '/' + G.ws.dur + 's' : ''} · x${DEV.speed}`; ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, H - 18, W, 18); uiText(s, 8, H - 5, isTouch ? 10 : 12, '#9dff7a', 'left', 'monospace', 400); }
  DEV.btn = null;
  if (DEV.on && isTouch) { const b = DEV.btn = { x: W - 128, y: 12, w: 58, h: 36 }; ctx.fillStyle = DEV.open ? 'rgba(61,255,122,.3)' : 'rgba(0,0,0,.55)'; ctx.fillRect(b.x, b.y, b.w, b.h); ctx.strokeStyle = '#3dff7a'; ctx.strokeRect(b.x + .5, b.y + .5, b.w - 1, b.h - 1); uiText('DEV', b.x + b.w / 2, b.y + 23, 13, '#9dff7a', 'center', 'monospace', 700); }
  if (!DEV.open) { DEV.rows = null; return; }
  const acts = devActions(), w = Math.min(320, W - 16), rh = isTouch ? Math.max(22, Math.min(31, (H - 110) / acts.length)) : 20, fs = isTouch ? (rh < 27 ? 12 : 14) : 12, x = W - w - 8, y = isTouch ? 56 : 70, h = acts.length * rh + 40;
  ctx.fillStyle = 'rgba(4,8,6,.93)'; ctx.fillRect(x, y, w, h); ctx.strokeStyle = '#3dff7a'; ctx.lineWidth = 1; ctx.strokeRect(x + .5, y + .5, w - 1, h - 1);
  uiText(isTouch ? 'DEV MODE  ·  tap a row  ·  DEV closes' : 'DEV MODE  ·  click or shift + key  ·  ` close', x + 10, y + 18, isTouch ? 12 : 12, '#9dff7a', 'left', 'monospace', 700);
  DEV.rows = [];
  acts.forEach(([k, label, fn, multi], i) => {
    const ry = y + 28 + i * rh;
    ctx.strokeStyle = 'rgba(61,255,122,.12)'; ctx.beginPath(); ctx.moveTo(x + 6, ry + rh); ctx.lineTo(x + w - 6, ry + rh); ctx.stroke();
    if (!isTouch) uiText(k, x + 12, ry + rh * .7, fs, '#ffe08a', 'left', 'monospace', 700);
    const lx = x + (isTouch ? 12 : 58);
    if (multi) {
      const bw = (x + w - 8 - lx) / multi.length;
      multi.forEach(([lab, f], j) => { const bx = lx + j * bw; DEV.rows.push({ x: bx, y: ry, w: bw - 4, h: rh - 2, fn: f }); ctx.strokeStyle = 'rgba(61,255,122,.5)'; ctx.strokeRect(bx + .5, ry + 3.5, bw - 5, rh - 7); uiText(lab, bx + bw / 2 - 2, ry + rh * .68, fs - 2, '#d9ffe0', 'center', 'monospace', 700); });
      return;
    }
    DEV.rows.push({ x, y: ry, w, h: rh, fn });
    if (!isTouch && mouse.y > ry && mouse.y < ry + rh && mouse.x > x) { ctx.fillStyle = 'rgba(61,255,122,.12)'; ctx.fillRect(x + 1, ry, w - 2, rh); }
    uiText(label, lx, ry + rh * .68, fs, '#d9ffe0', 'left', 'monospace', 400);
  });
}
function drawDevWorld() {
  if (!DEV.overlay) return;
  const x0 = Math.max(0, (cam.x - W / 2 / cam.z) / CELL | 0), x1 = Math.min(GW - 1, (cam.x + W / 2 / cam.z) / CELL | 0), y0 = Math.max(0, (cam.y - H / 2 / cam.z) / CELL | 0), y1 = Math.min(GH - 1, (cam.y + H / 2 / cam.z) / CELL | 0);
  for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) { const i = cy * GW + cx; if (blocked[i]) { ctx.fillStyle = 'rgba(255,40,40,.25)'; ctx.fillRect(cx * CELL, cy * CELL, CELL, CELL); } else if (flow[i] >= 0) { ctx.fillStyle = `rgba(60,255,120,${.05 + Math.max(0, .25 - flow[i] / 200)})`; ctx.fillRect(cx * CELL, cy * CELL, CELL - 1, CELL - 1); } }
  for (const s of shops) { ctx.strokeStyle = '#ffcf4a'; ctx.strokeRect(s.door.x - 6, s.door.y - 6, 12, 12); }
}
// hook dev input ahead of the game's own input, and game speed into update
const _buildInput0 = buildInput;
buildInput = function () { devInput(); _buildInput0(); };
const _update0 = update;
update = function (rdt) { _update0(rdt * DEV.speed); };
