'use strict';
/* =====================================================================
   WORLD — real places from OpenStreetMap (maps/*.js, ODbL)
   Ground is drawn into cached 512px tiles; buildings are extruded polygons
   drawn each frame in depth order; collision comes from a raster of
   buildings, water and tree trunks (bridges cut through the water).
   ===================================================================== */
let MAP = null, WW = 3200, WH = 2400;
const CELL = 32; let GW = 100, GH = 75;
let blocked = new Uint8Array(1), flow = new Int32Array(1), fq = new Int32Array(1);
const FG = 6; let FW = 1, FH = 1, fine = new Uint8Array(1);  // fine grid: 1 building, 2 water, 4 tree
let buildings = [], trees = [], lamps = [], flags = [], landmarks = [], places = [], chimneys = [], roadsF = [], landF = [], waterF = [], riversF = [], railF = [];
let BGRID = null; const BB = 256; let BGW = 1, BGH = 1;
let minimapCv = null, START = { x: 0, y: 0 };

// map theme per place
const THEMES = {
  mitrovica: { grass: '#3a4a2c', flags: true }, obiliq: { grass: '#47502f', flags: true, smog: .12 },
  bregu: { grass: '#3d4c2f', flags: true }, pallati: { grass: '#3b4a30', flags: true }
};
const LANDC = { 1: '#5f6a3a', 2: '#4b6a36', 3: '#41663a', 4: '#2c4a26', 5: '#4b5a32', 6: '#4f6c3a', 7: '#56604a', 8: '#525846', 9: '#68625a', 10: '#5e5a55', 11: '#6d5d44', 12: '#55565a', 13: '#3f7a32', 14: '#5d6c4c', 15: '#7a6a4c', 16: '#9fd3e6', 17: '#8b8273' };
const WALLS = ['#d9c9a8', '#e3b98f', '#cfd3c4', '#e8dcc0', '#c9a27a', '#efe3cc', '#d8a58a', '#bfc7b2', '#e6d6b8'];
const ROOFS = ['#a8432c', '#b5502f', '#9a3b28', '#8f4a35', '#a64b30', '#b04a2a'];

function polyArea(p) { let a = 0; for (let i = 0, n = p.length; i < n; i += 2) { const j = (i + 2) % n; a += p[i] * p[j + 1] - p[j] * p[i + 1]; } return a / 2; }
function pip(p, x, y) { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { const yi = p[i + 1], yj = p[j + 1]; if ((yi > y) !== (yj > y) && x < (p[j] - p[i]) * (y - yi) / (yj - yi) + p[i]) c = !c; } return c; }
function bboxOf(p) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < p.length; i += 2) { a = Math.min(a, p[i]); b = Math.min(b, p[i + 1]); c = Math.max(c, p[i]); d = Math.max(d, p[i + 1]); } return [a, b, c, d]; }
function polyPath(c, p, ox = 0, oy = 0) { c.beginPath(); c.moveTo(p[0] - ox, p[1] - oy); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i] - ox, p[i + 1] - oy); c.closePath(); }
function linePath(c, p, ox = 0, oy = 0) { c.beginPath(); c.moveTo(p[0] - ox, p[1] - oy); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i] - ox, p[i + 1] - oy); }
function hash(n) { n = Math.sin(n * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n); }

function loadMap(id) {
  const M = window.MAPS && window.MAPS[id]; if (!M) throw new Error('map not loaded: ' + id);
  MAP = M; MAP.theme = THEMES[id] || THEMES.mitrovica;
  WW = M.w; WH = M.h; GW = Math.ceil(WW / CELL); GH = Math.ceil(WH / CELL);
  const R = mulberry(id.length * 977 + 13);
  // ---- features
  landF = M.land.map(([c, p]) => ({ c, p, bb: bboxOf(p) }));
  waterF = M.water.map(([pool, p]) => ({ pool, p, bb: bboxOf(p) }));
  riversF = M.rivers.map(([w, p, name]) => { const b = bboxOf(p); return { w, p, name, bb: [b[0] - w, b[1] - w, b[2] + w, b[3] + w] }; });
  roadsF = M.roads.map(([c, w, br, p, name]) => { const b = bboxOf(p); return { c, w, br, p, name, bb: [b[0] - w, b[1] - w, b[2] + w, b[3] + w] }; });
  railF = M.rail.map(p => { const b = bboxOf(p); return { p, bb: [b[0] - 10, b[1] - 10, b[2] + 10, b[3] + 10] }; });
  // ---- buildings
  buildings = [];
  for (const [kind, lv, fl, p, name] of M.bld) {
    if (p.length < 6) continue;
    const pts = Float32Array.from(p), bb = bboxOf(pts), a = polyArea(pts), seed = hash(bb[0] * 3.1 + bb[1] * 7.7);
    const H = Math.round(16 + Math.min(lv, 16) * 12 * (kind === 3 ? .9 : 1));
    let wall = WALLS[(seed * 997 | 0) % WALLS.length], roof = ROOFS[(seed * 131 | 0) % ROOFS.length], style = 'pitched';
    if (kind === 0 && seed < .22) { style = 'brick'; wall = '#9c4a33'; roof = '#8b8b86'; }
    if (kind === 1) { style = 'flat'; wall = ['#b9b6ad', '#c7b9a3', '#a9b2ad', '#bdb2a0', '#d2c8b4'][(seed * 50 | 0) % 5]; roof = '#77756f'; }
    if (kind === 2) { style = 'flat'; wall = ['#dcdcd6', '#c9d2d8', '#e6e0d0'][(seed * 40 | 0) % 3]; roof = '#7d7f82'; }
    if (kind === 3) { style = 'flat'; wall = '#8e8a80'; roof = '#6f6c66'; }
    if (kind === 4) { style = 'mosque'; wall = '#efe9dc'; roof = '#c9c2b2'; }
    if (kind === 5) { style = 'church'; wall = '#e6dcc6'; roof = '#8a4a35'; }
    if (kind === 6) { style = 'flat'; wall = '#e2d3a6'; roof = '#80786a'; }
    if (kind === 7) { style = 'flat'; wall = '#9a9690'; roof = '#6a6864'; }
    if (kind === 9) { style = 'flat'; wall = '#a8a39a'; roof = '#8b8780'; }
    if (name && /Banesat e Bardha|Ndërtesat E Bardha/i.test(name)) { wall = '#f2f0ea'; roof = '#9d9b96'; }
    if (name && /Pallati i Rinis/i.test(name)) { wall = '#9aa0a3'; roof = '#5a6168'; style = 'pallati'; }
    const north = !(fl & 1);
    buildings.push({ kind, lv, pts, bb, ccw: a < 0, H, wall, roof, style, seed, name: name || '', flag: MAP.theme.flags && !north && (kind === 6 ? seed < .5 : seed < .08) && style !== 'mosque' && style !== 'church', banner: !north && kind === 1 && seed > .6, area: Math.abs(a) });
  }
  // spatial grid for building culling
  BGW = Math.ceil(WW / BB) + 1; BGH = Math.ceil(WH / BB) + 1; BGRID = Array.from({ length: BGW * BGH }, () => []);
  buildings.forEach((b, i) => { for (let y = Math.max(0, b.bb[1] / BB | 0); y <= Math.min(BGH - 1, (b.bb[3] / BB | 0)); y++) for (let x = Math.max(0, b.bb[0] / BB | 0); x <= Math.min(BGW - 1, (b.bb[2] / BB | 0)); x++) BGRID[y * BGW + x].push(i); });
  // ---- landmarks, chimneys, places
  landmarks = []; chimneys = []; flags = [];
  for (const [t, x, y, h, name] of M.pois) {
    if (t === 'chimney') chimneys.push({ x, y, h: Math.min(450, 140 + h * 1.6), cooling: false, name });
    else if (t === 'cooling') chimneys.push({ x, y, h: 230, cooling: true, name });
    else if (t.startsWith('landmark:')) landmarks.push({ kind: t.slice(9), x, y, name });
  }
  places = M.places.map(([name, x, y, kind]) => ({ name, x, y, kind }));
  for (const L of landmarks) if (L.kind === 'square' && MAP.theme.flags) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, fx = L.x + Math.cos(a) * 130, fy = L.y + Math.sin(a) * 90; flags.push({ x: fx, y: fy, h: 110, big: 1, ph: R() * 6 }); }
  // ---- trees: OSM trees + filled parks/forests
  trees = [];
  for (const [x, y] of M.trees) trees.push({ x, y, s: .8 + R() * .5, hue: R() });
  for (const L of landF) {
    const dens = { 3: 1 / 20000, 4: 1 / 5800, 5: 1 / 20000, 6: 1 / 11000, 7: 1 / 20000 }[L.c]; if (!dens) continue;
    const [a, b, c, d] = L.bb, n = Math.min(400, (c - a) * (d - b) * dens | 0);
    for (let i = 0; i < n; i++) { const x = a + R() * (c - a), y = b + R() * (d - b); if (pip(L.p, x, y)) trees.push({ x, y, s: .8 + R() * .5, hue: R() }); }
  }
  // ---- lamps along bigger roads and squares
  lamps = [];
  for (const r of roadsF) {
    if (!(r.c <= 3 || r.c === 6) || r.br) continue;
    const p = r.p; let acc = 60, side = 1;
    for (let i = 0; i < p.length - 2; i += 2) {
      const dx = p[i + 2] - p[i], dy = p[i + 3] - p[i + 1], L = Math.hypot(dx, dy) || 1;
      while (acc < L) { const t = acc / L, nx = -dy / L, ny = dx / L, off = r.w / 2 + 14; lamps.push({ x: p[i] + dx * t + nx * off * side, y: p[i + 1] + dy * t + ny * off * side }); side = -side; acc += 300; }
      acc -= L;
    }
  }
  buildRaster();
  // remove trees/lamps standing in water or buildings
  const okAt = (x, y, m) => { const c = fine[(clamp(y / FG | 0, 0, FH - 1)) * FW + clamp(x / FG | 0, 0, FW - 1)]; return !(c & m); };
  trees = trees.filter(t => okAt(t.x, t.y, 3) && !onRoadF(t.x, t.y, 10)).slice(0, 3500);
  lamps = lamps.filter(l => okAt(l.x, l.y, 3));
  for (const t of trees) stampFine(t.x, t.y, 9, 4);
  loadShops(M);
  START = freeNear(M.anchors.start ? M.anchors.start[0] : WW / 2, M.anchors.start ? M.anchors.start[1] : WH / 2, 20);
  buildFlowBlocked();
  tiles.clear(); decals.length = 0; resetSprites();
  buildMinimap();
}
function onRoadF(x, y, m = 0) {
  for (const r of roadsF) {
    if (r.c > 6 || x < r.bb[0] - m || x > r.bb[2] + m || y < r.bb[1] - m || y > r.bb[3] + m) continue;
    const p = r.p, hw = r.w / 2 + m;
    for (let i = 0; i < p.length - 2; i += 2) if (segDist(x, y, p[i], p[i + 1], p[i + 2], p[i + 3]) < hw) return true;
  }
  return false;
}
function segDist(px, py, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1, t = clamp(((px - ax) * dx + (py - ay) * dy) / l2, 0, 1); return Math.hypot(px - ax - dx * t, py - ay - dy * t); }

// ---------- collision raster ----------
function buildRaster() {
  FW = Math.ceil(WW / FG); FH = Math.ceil(WH / FG); fine = new Uint8Array(FW * FH);
  const cw = document.createElement('canvas'); cw.width = FW; cw.height = FH; const c = cw.getContext('2d');
  const s = 1 / FG;
  // water: lakes/pools and river lines, then bridges cut through
  c.setTransform(s, 0, 0, s, 0, 0); c.fillStyle = '#fff'; c.strokeStyle = '#fff'; c.lineCap = 'round'; c.lineJoin = 'round';
  for (const w of waterF) { polyPath(c, w.p); c.fill(); }
  for (const r of riversF) if (r.w >= 12) { c.lineWidth = r.w; linePath(c, r.p); c.stroke(); }
  c.globalCompositeOperation = 'destination-out';
  for (const r of roadsF) if (r.br) { c.lineWidth = r.w + 18; linePath(c, r.p); c.stroke(); }
  c.globalCompositeOperation = 'source-over';
  let d = c.getImageData(0, 0, FW, FH).data;
  for (let i = 0; i < FW * FH; i++) if (d[i * 4 + 3] > 120) fine[i] |= 2;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, FW, FH); c.setTransform(s, 0, 0, s, 0, 0);
  c.fillStyle = '#fff';
  for (const b of buildings) { polyPath(c, b.pts); c.fill(); }
  for (const ch of chimneys) { c.beginPath(); c.arc(ch.x, ch.y, ch.cooling ? 70 : 22, 0, TAU); c.fill(); }
  for (const L of landmarks) if (['statue', 'miners', 'skanderbeg', 'newborn'].includes(L.kind)) { const r = L.kind === 'miners' ? 70 : L.kind === 'newborn' ? 0 : 26; if (r) { c.beginPath(); c.arc(L.x, L.y, r, 0, TAU); c.fill(); } }
  d = c.getImageData(0, 0, FW, FH).data;
  for (let i = 0; i < FW * FH; i++) if (d[i * 4 + 3] > 140) fine[i] |= 1;
  // keep the start point clear
}
function stampFine(x, y, r, bit) { for (let cy = Math.max(0, (y - r) / FG | 0); cy <= Math.min(FH - 1, (y + r) / FG | 0); cy++) for (let cx = Math.max(0, (x - r) / FG | 0); cx <= Math.min(FW - 1, (x + r) / FG | 0); cx++) if (Math.hypot((cx + .5) * FG - x, (cy + .5) * FG - y) < r) fine[cy * FW + cx] |= bit; }
function buildFlowBlocked() {
  blocked = new Uint8Array(GW * GH); flow = new Int32Array(GW * GH); fq = new Int32Array(GW * GH);
  const k = CELL / FG;
  for (let cy = 0; cy < GH; cy++) for (let cx = 0; cx < GW; cx++) {
    let n = 0, t = 0;
    for (let fy = Math.floor(cy * k); fy < Math.min(FH, Math.ceil((cy + 1) * k)); fy++) for (let fx = Math.floor(cx * k); fx < Math.min(FW, Math.ceil((cx + 1) * k)); fx++) { t++; if (fine[fy * FW + fx]) n++; }
    if (!t || n / t > .3) blocked[cy * GW + cx] = 1;
  }
}
function fineAt(x, y) { if (x < 0 || y < 0 || x >= WW || y >= WH) return 1; return fine[(y / FG | 0) * FW + (x / FG | 0)]; }
function freeNear(x, y, r = 20) {
  // spiral search for a spot where a circle of radius r fits
  const fits = (px, py) => { for (let a = 0; a < TAU; a += .8) if (fineAt(px + Math.cos(a) * r, py + Math.sin(a) * r)) return false; return !fineAt(px, py); };
  if (fits(x, y)) return { x, y };
  for (let d = 12; d < 900; d += 12) for (let a = 0; a < TAU; a += 12 / d) { const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d; if (px > 30 && py > 30 && px < WW - 30 && py < WH - 30 && fits(px, py)) return { x: px, y: py }; }
  return { x, y };
}
const KIND_OF = b => b & 1 ? 'bld' : b & 2 ? 'water' : 'tree';
function resolve(o) {
  let hit = null; const r = o.r;
  for (let it = 0; it < 2; it++) {
    const x0 = Math.max(0, (o.x - r) / FG | 0), x1 = Math.min(FW - 1, (o.x + r) / FG | 0), y0 = Math.max(0, (o.y - r) / FG | 0), y1 = Math.min(FH - 1, (o.y + r) / FG | 0);
    let pushx = 0, pushy = 0, any = false;
    for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
      const b = fine[cy * FW + cx]; if (!b) continue;
      const nx = clamp(o.x, cx * FG, cx * FG + FG), ny = clamp(o.y, cy * FG, cy * FG + FG), dx = o.x - nx, dy = o.y - ny, d2 = dx * dx + dy * dy;
      if (d2 < r * r) {
        any = true; hit = hit || KIND_OF(b);
        if (d2 > 1e-6) { const d = Math.sqrt(d2), k = (r - d) / d; pushx += dx * k; pushy += dy * k; }
        else { pushx += (o.x - (cx + .5) * FG) * .5 || .5; pushy += (o.y - (cy + .5) * FG) * .5; }
      }
    }
    if (!any) break;
    const pl = Math.hypot(pushx, pushy), lim = r * .6; if (pl > lim) { pushx *= lim / pl; pushy *= lim / pl; }
    o.x += pushx; o.y += pushy;
  }
  o.x = clamp(o.x, r, WW - r); o.y = clamp(o.y, r, WH - r);
  return hit;
}
function solidAt(x, y) { return (fineAt(x, y) & 1) !== 0; }
function los(a, b) { const d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.ceil(d / 18); for (let i = 1; i < n; i++) if (solidAt(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n)) return false; return true; }
function inWater(x, y) { return (fineAt(x, y) & 2) !== 0; }

// ---------- flow field (zombie pathing) ----------
function computeFlow(tx, ty) {
  flow.fill(-1);
  let s = clamp((ty / CELL) | 0, 0, GH - 1) * GW + clamp((tx / CELL) | 0, 0, GW - 1);
  let h = 0, t = 0; fq[t++] = s; flow[s] = 0;
  while (h < t) {
    const i = fq[h++], cx = i % GW, cy = (i / GW) | 0, d = flow[i] + 1;
    if (d > 140) continue;
    for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
      if (!ox && !oy) continue; const nx = cx + ox, ny = cy + oy;
      if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
      const n = ny * GW + nx; if (flow[n] >= 0 || blocked[n]) continue;
      if (ox && oy && (blocked[cy * GW + nx] || blocked[ny * GW + cx])) continue;
      flow[n] = d; fq[t++] = n;
    }
  }
}
function flowDir(x, y) {
  const cx = clamp((x / CELL) | 0, 0, GW - 1), cy = clamp((y / CELL) | 0, 0, GH - 1), i = cy * GW + cx;
  let best = flow[i] < 0 ? 1e9 : flow[i], bx = -1, by = -1;
  for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
    if (!ox && !oy) continue; const nx = cx + ox, ny = cy + oy;
    if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
    const f = flow[ny * GW + nx]; if (f >= 0 && f < best) { if (ox && oy && (blocked[cy * GW + nx] || blocked[ny * GW + cx])) continue; best = f; bx = nx; by = ny; }
  }
  if (bx < 0) return null;
  const dx = (bx + .5) * CELL - x, dy = (by + .5) * CELL - y, d = Math.hypot(dx, dy) || 1;
  return { x: dx / d, y: dy / d };
}

// ---------- ground tiles ----------
const TILE = 512, TILE_CAP = 56; const tiles = new Map(); const decals = [];
let noisePat = null;
function getNoise() {
  if (noisePat) return noisePat;
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), R = mulberry(5);
  for (let i = 0; i < 1400; i++) { x.fillStyle = R() < .5 ? `rgba(255,255,255,${R() * .08})` : `rgba(0,0,0,${R() * .12})`; x.beginPath(); x.arc(R() * 256, R() * 256, 1 + R() * 9, 0, TAU); x.fill(); }
  noisePat = c; return c;
}
function getTile(tx, ty) {
  const key = tx + ',' + ty; let t = tiles.get(key);
  if (t) { tiles.delete(key); tiles.set(key, t); return t; }
  t = document.createElement('canvas'); t.width = t.height = TILE; renderTile(t.getContext('2d'), tx * TILE, ty * TILE);
  tiles.set(key, t);
  if (tiles.size > TILE_CAP) tiles.delete(tiles.keys().next().value);
  return t;
}
function ov(bb, ox, oy, m = 0) { return bb[2] + m > ox && bb[0] - m < ox + TILE && bb[3] + m > oy && bb[1] - m < oy + TILE; }
function renderTile(c, ox, oy) {
  c.fillStyle = MAP.theme.grass; c.fillRect(0, 0, TILE, TILE);
  c.lineCap = 'round'; c.lineJoin = 'round';
  for (const L of landF) if (ov(L.bb, ox, oy)) { c.fillStyle = LANDC[L.c] || '#555'; polyPath(c, L.p, ox, oy); c.fill(); if (L.c === 13) { c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; c.stroke(); } if (L.c === 7) { c.save(); c.clip(); c.fillStyle = 'rgba(200,200,190,.5)'; for (let y = Math.floor(L.bb[1] / 18) * 18; y < L.bb[3]; y += 18) for (let x = Math.floor(L.bb[0] / 14) * 14; x < L.bb[2]; x += 14) if (x > ox - 20 && x < ox + TILE + 20 && y > oy - 20 && y < oy + TILE + 20) c.fillRect(x - ox, y - oy, 4, 7); c.restore(); } }
  // river banks then water
  for (const r of riversF) if (ov(r.bb, ox, oy, 30) && r.w >= 12) { c.strokeStyle = '#5c513b'; c.lineWidth = r.w + 26; linePath(c, r.p, ox, oy); c.stroke(); }
  for (const w of waterF) if (ov(w.bb, ox, oy, 20) && !w.pool) { c.strokeStyle = '#5c513b'; c.lineWidth = 18; polyPath(c, w.p, ox, oy); c.stroke(); }
  for (const r of riversF) if (ov(r.bb, ox, oy, 10)) { c.strokeStyle = r.w >= 12 ? '#2a566e' : '#33627a'; c.lineWidth = r.w; linePath(c, r.p, ox, oy); c.stroke(); }
  for (const w of waterF) if (ov(w.bb, ox, oy)) { c.fillStyle = w.pool ? '#43bfe3' : '#2a566e'; polyPath(c, w.p, ox, oy); c.fill(); if (w.pool) { c.strokeStyle = '#eef2f2'; c.lineWidth = 6; c.stroke(); } }
  // railways
  for (const r of railF) if (ov(r.bb, ox, oy)) { c.strokeStyle = '#5b5148'; c.lineWidth = 12; linePath(c, r.p, ox, oy); c.stroke(); c.strokeStyle = '#8f8a85'; c.lineWidth = 2; c.setLineDash([3, 7]); c.lineWidth = 10; c.stroke(); c.setLineDash([]); c.strokeStyle = '#3b3b3e'; c.lineWidth = 2; c.stroke(); }
  // roads: sidewalks, asphalt, markings (bridges after water so they sit on top)
  const RC = { 1: '#36373b', 2: '#38393d', 3: '#3a3b3f', 4: '#3d3e42', 5: '#45464a', 6: '#8f8678', 7: '#7a6a4f', 8: '#8a8172' };
  for (const pass of [0, 1, 2]) for (const r of roadsF) {
    if (!ov(r.bb, ox, oy)) continue;
    if (pass === 0 && r.c <= 5) { c.strokeStyle = '#7f7a70'; c.lineWidth = r.w + 14; linePath(c, r.p, ox, oy); c.stroke(); }
    if (pass === 1) { if (r.br) { c.strokeStyle = '#3e3b36'; c.lineWidth = r.w + 16; linePath(c, r.p, ox, oy); c.stroke(); } c.strokeStyle = r.br && r.c >= 6 ? '#8a847a' : RC[r.c]; c.lineWidth = r.w; linePath(c, r.p, ox, oy); c.stroke(); }
    if (pass === 2 && r.c <= 3 && !r.br) { c.strokeStyle = '#d8c560'; c.lineWidth = 3; c.setLineDash([22, 26]); linePath(c, r.p, ox, oy); c.stroke(); c.setLineDash([]); }
    if (pass === 2 && r.c === 6) { c.strokeStyle = 'rgba(0,0,0,.08)'; c.lineWidth = r.w - 4; c.setLineDash([2, 14]); linePath(c, r.p, ox, oy); c.stroke(); c.setLineDash([]); }
  }
  // texture + building footprint shadows
  c.globalAlpha = .9; c.fillStyle = c.createPattern(getNoise(), 'repeat'); c.save(); c.translate(-ox % 256, -oy % 256); c.fillRect(0, 0, TILE + 256, TILE + 256); c.restore(); c.globalAlpha = 1;
  c.fillStyle = 'rgba(0,0,0,.25)';
  const gx0 = Math.max(0, ox / BB | 0), gx1 = Math.min(BGW - 1, (ox + TILE) / BB | 0), gy0 = Math.max(0, oy / BB | 0), gy1 = Math.min(BGH - 1, (oy + TILE) / BB | 0), seen = new Set();
  for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) for (const i of BGRID[gy * BGW + gx]) { if (seen.has(i)) continue; seen.add(i); const b = buildings[i]; polyPath(c, b.pts, ox - 7, oy - 9); c.fill(); }
  for (const d of decals) if (d.x > ox - 300 && d.x < ox + TILE + 300 && d.y > oy - 300 && d.y < oy + TILE + 300) paintDecal(c, d, ox, oy);
}
function paintDecal(c, d, ox, oy) {
  const x = d.x - ox, y = d.y - oy;
  if (d.k === 'blood') { c.fillStyle = d.col; const R = mulberry(d.seed); for (let i = 0; i < 5 + d.s * 4; i++) { c.beginPath(); c.arc(x + (R() * 28 - 14) * d.s, y + (R() * 18 - 9) * d.s, (2 + R() * 5) * d.s, 0, TAU); c.fill(); } }
  else if (d.k === 'dot') { c.fillStyle = d.col; c.beginPath(); c.arc(x, y, d.s, 0, TAU); c.fill(); }
  else if (d.k === 'scorch') { const gr = c.createRadialGradient(x, y, 0, x, y, d.s); gr.addColorStop(0, 'rgba(10,8,6,.85)'); gr.addColorStop(.6, 'rgba(25,20,15,.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.beginPath(); c.arc(x, y, d.s, 0, TAU); c.fill(); }
  else if (d.k === 'crack') { c.strokeStyle = 'rgba(20,16,12,.6)'; c.lineWidth = 2; const R = mulberry(d.seed); for (let i = 0; i < 9; i++) { let a = R() * TAU, px = x, py = y; c.beginPath(); c.moveTo(px, py); for (let k = 0; k < 4; k++) { a += R() - .5; px += Math.cos(a) * d.s / 4; py += Math.sin(a) * d.s / 4; c.lineTo(px, py); } c.stroke(); } }
}
function addDecal(d) {
  d.seed = d.seed || (Math.random() * 1e6 | 0); decals.push(d); if (decals.length > 900) decals.splice(0, 100);
  const m = 300;
  for (let ty = Math.max(0, (d.y - m) / TILE | 0); ty <= (d.y + m) / TILE; ty++) for (let tx = Math.max(0, (d.x - m) / TILE | 0); tx <= (d.x + m) / TILE; tx++) { const t = tiles.get(tx + ',' + ty); if (t) paintDecal(t.getContext('2d'), d, tx * TILE, ty * TILE); }
}
function decalBlood(x, y, s = 1, col) { addDecal({ k: 'blood', x, y, s, col: col || `rgba(${rint(70, 100)},${rint(8, 20)},${rint(8, 18)},${rnd(.45, .7).toFixed(2)})` }); }
function decalScorch(x, y, r) { addDecal({ k: 'scorch', x, y, s: r }); }
function decalCrack(x, y, r) { addDecal({ k: 'crack', x, y, s: r }); }
function decalDot(x, y, r, col) { addDecal({ k: 'dot', x, y, s: r, col }); }
function drawGround(vx0, vy0, vx1, vy1) {
  for (let ty = Math.max(0, vy0 / TILE | 0); ty <= Math.min(Math.ceil(WH / TILE) - 1, vy1 / TILE | 0); ty++)
    for (let tx = Math.max(0, vx0 / TILE | 0); tx <= Math.min(Math.ceil(WW / TILE) - 1, vx1 / TILE | 0); tx++)
      ctx.drawImage(getTile(tx, ty), tx * TILE, ty * TILE);
}
function riverShimmer(vx0, vy0, vx1, vy1) {
  ctx.strokeStyle = 'rgba(170,210,235,.16)'; ctx.lineWidth = 2;
  for (const r of riversF) {
    if (r.w < 40 || r.bb[2] < vx0 || r.bb[0] > vx1 || r.bb[3] < vy0 || r.bb[1] > vy1) continue;
    const p = r.p; let acc = (G.time * 40) % 70;
    for (let i = 0; i < p.length - 2; i += 2) {
      const dx = p[i + 2] - p[i], dy = p[i + 3] - p[i + 1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
      while (acc < L) { const x = p[i] + ux * acc, y = p[i + 1] + uy * acc; if (x > vx0 && x < vx1 && y > vy0 && y < vy1) for (const o of [-.3, 0, .3]) { const k = Math.sin(acc * .13 + o * 9) * .5 + o; if (inWater(x - uy * r.w * k, y + ux * r.w * k)) { ctx.beginPath(); ctx.moveTo(x - uy * r.w * k, y + ux * r.w * k); ctx.lineTo(x - uy * r.w * k + ux * 22, y + ux * r.w * k + uy * 22); ctx.stroke(); } } acc += 70; }
      acc -= L;
    }
  }
}

// ---------- buildings ----------
function visibleBuildings(vx0, vy0, vx1, vy1) {
  const out = new Set();
  for (let gy = Math.max(0, vy0 / BB | 0); gy <= Math.min(BGH - 1, (vy1 + 300) / BB | 0); gy++) for (let gx = Math.max(0, vx0 / BB | 0); gx <= Math.min(BGW - 1, vx1 / BB | 0); gx++) for (const i of BGRID[gy * BGW + gx]) out.add(i);
  return [...out].map(i => buildings[i]).filter(b => b.bb[2] > vx0 && b.bb[0] < vx1 && b.bb[3] > vy0 && b.bb[1] - b.H < vy1);
}
function wallShade(hex, nx) { return shade(hex, .62 + .28 * (nx * .5 + .5)); }
function drawBld(b) {
  const p = b.pts, n = p.length / 2, H = b.H;
  // walls facing the viewer (south)
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, ax = p[i * 2], ay = p[i * 2 + 1], bx = p[j * 2], by = p[j * 2 + 1];
    const ex = bx - ax, ey = by - ay, L = Math.hypot(ex, ey) || 1;
    let nx = ey / L, ny = -ex / L; if (b.ccw) { nx = -nx; ny = -ny; }
    if (ny <= 0.02) continue;
    ctx.fillStyle = wallShade(b.wall, nx);
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.lineTo(bx, by - H); ctx.lineTo(ax, ay - H); ctx.closePath(); ctx.fill();
    if (b.style === 'brick') { ctx.strokeStyle = 'rgba(60,25,15,.35)'; ctx.lineWidth = .8; for (let h = 5; h < H; h += 6) { ctx.beginPath(); ctx.moveTo(ax, ay - h); ctx.lineTo(bx, by - h); ctx.stroke(); } ctx.fillStyle = '#8d8a83'; const fl = Math.max(1, Math.round(b.lv)); for (let f = 1; f < fl + 1; f++) { const h = H * f / (fl + .3); ctx.beginPath(); ctx.moveTo(ax, ay - h); ctx.lineTo(bx, by - h); ctx.lineTo(bx, by - h - 3); ctx.lineTo(ax, ay - h - 3); ctx.fill(); } }
    // windows
    if (L > 16 && b.kind !== 3 && b.kind !== 7 && b.kind !== 9) {
      const floors = Math.max(1, Math.min(14, Math.round(b.lv))), fh = (H - 6) / floors, cols = Math.max(1, Math.floor(L / 15));
      for (let f = 0; f < floors; f++) for (let k = 0; k < cols; k++) {
        const t0 = (k + .3) / cols, t1 = (k + .7) / cols, h0 = 4 + f * fh + fh * .3, h1 = 4 + f * fh + fh * .78;
        const lit = hash(b.seed * 100 + f * 13 + k) < (b.kind === 1 ? .3 : .2);
        ctx.fillStyle = b.style === 'brick' ? '#1a1512' : lit ? '#f2c76a' : '#1d2630';
        ctx.beginPath(); ctx.moveTo(ax + ex * t0, ay + ey * t0 - h0); ctx.lineTo(ax + ex * t1, ay + ey * t1 - h0); ctx.lineTo(ax + ex * t1, ay + ey * t1 - h1); ctx.lineTo(ax + ex * t0, ay + ey * t0 - h1); ctx.fill();
      }
    }
  }
  // roof
  ctx.fillStyle = b.roof; polyPath(ctx, p, 0, H); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 1; ctx.stroke();
  const cx = (b.bb[0] + b.bb[2]) / 2, cy = (b.bb[1] + b.bb[3]) / 2 - H;
  if (b.style === 'pitched') {
    // ridge along the longest edge direction
    let best = 0, ux = 1, uy = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n, ex = p[j * 2] - p[i * 2], ey = p[j * 2 + 1] - p[i * 2 + 1], L = ex * ex + ey * ey; if (L > best) { best = L; ux = ex; uy = ey; } }
    const L = Math.sqrt(best) || 1; ux /= L; uy /= L; const half = Math.min(L * .38, 60);
    ctx.save(); polyPath(ctx, p, 0, H); ctx.clip();
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.moveTo(cx - ux * 400, cy - uy * 400); ctx.lineTo(cx + ux * 400, cy + uy * 400); ctx.lineTo(cx + ux * 400 - uy * 400, cy + uy * 400 + ux * 400); ctx.lineTo(cx - ux * 400 - uy * 400, cy - uy * 400 + ux * 400); ctx.fill();
    ctx.strokeStyle = 'rgba(40,10,5,.22)'; ctx.lineWidth = 1; for (let k = -10; k <= 10; k++) { ctx.beginPath(); ctx.moveTo(cx - uy * k * 7 - ux * 200, cy + ux * k * 7 - uy * 200); ctx.lineTo(cx - uy * k * 7 + ux * 200, cy + ux * k * 7 + uy * 200); ctx.stroke(); }
    ctx.restore();
    ctx.strokeStyle = shade(b.roof, .6); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(cx - ux * half, cy - uy * half); ctx.lineTo(cx + ux * half, cy + uy * half); ctx.stroke();
  } else if (b.style === 'brick') {
    ctx.strokeStyle = '#5b4a3a'; ctx.lineWidth = 1.5; for (let i = 0; i < Math.min(n, 6); i++) { const x = p[i * 2], y = p[i * 2 + 1] - H; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 1, y - 11); ctx.stroke(); }
  } else if (b.style === 'flat') {
    if (b.area > 2500) { ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(cx - 8, cy - 6, 16, 12); ctx.strokeStyle = '#3a3a3a'; ctx.beginPath(); ctx.moveTo(cx + 14, cy); ctx.lineTo(cx + 14, cy - 16); ctx.moveTo(cx + 8, cy - 10); ctx.lineTo(cx + 20, cy - 10); ctx.stroke(); }
  } else if (b.style === 'pallati') {
    ctx.save(); polyPath(ctx, p, 0, H); ctx.clip(); ctx.strokeStyle = 'rgba(210,220,230,.45)'; ctx.lineWidth = 2; for (let k = -40; k < 40; k++) { ctx.beginPath(); ctx.moveTo(b.bb[0] + k * 26, b.bb[1] - H); ctx.lineTo(b.bb[0] + k * 26 + 260, b.bb[3] - H); ctx.stroke(); } ctx.restore();
  } else if (b.style === 'mosque') {
    const r = Math.min(b.bb[2] - b.bb[0], b.bb[3] - b.bb[1]) * .34;
    const dg = ctx.createLinearGradient(cx - r, 0, cx + r, 0); dg.addColorStop(0, '#9aa7b0'); dg.addColorStop(.55, '#6f7c86'); dg.addColorStop(1, '#4e5962');
    ctx.fillStyle = '#e2dccd'; ctx.fillRect(cx - r, cy - 10, r * 2, 12); ctx.fillStyle = dg; ctx.beginPath(); ctx.ellipse(cx, cy - 10, r, r * 1.05, 0, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = '#d4af37'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx, cy - 10 - r); ctx.lineTo(cx, cy - 24 - r); ctx.stroke(); ctx.beginPath(); ctx.arc(cx, cy - 30 - r, 4, Math.PI * .35, Math.PI * 1.65); ctx.stroke();
    // minaret at the east end of the footprint
    const mx = b.bb[2] + 10, my = b.bb[3] - 6, mh = 120 + H * 1.4;
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(mx + 6, my + 2, 12, 4, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#eae4d6'; ctx.beginPath(); ctx.moveTo(mx - 9, my); ctx.lineTo(mx + 9, my); ctx.lineTo(mx + 6, my - mh); ctx.lineTo(mx - 6, my - mh); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(mx + 1, my - mh, 5, mh);
    ctx.fillStyle = '#bdb5a3'; ctx.beginPath(); ctx.ellipse(mx, my - mh * .72, 12, 4, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#2f6b5a'; ctx.fillRect(mx - 11, my - mh * .72 - 1, 22, 2);
    ctx.fillStyle = '#5b6670'; ctx.beginPath(); ctx.moveTo(mx - 7, my - mh); ctx.lineTo(mx + 7, my - mh); ctx.lineTo(mx, my - mh - 40); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#d4af37'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(mx, my - mh - 40); ctx.lineTo(mx, my - mh - 50); ctx.stroke(); ctx.beginPath(); ctx.arc(mx, my - mh - 54, 3.2, Math.PI * .35, Math.PI * 1.65); ctx.stroke();
  } else if (b.style === 'church') {
    const tx = b.bb[0] + 14, ty = b.bb[3] - 10, th = H + 60;
    ctx.fillStyle = shade(b.wall, .85); ctx.fillRect(tx - 10, ty - th, 20, th); ctx.fillStyle = b.roof; ctx.beginPath(); ctx.moveTo(tx - 12, ty - th); ctx.lineTo(tx + 12, ty - th); ctx.lineTo(tx, ty - th - 26); ctx.fill();
    ctx.fillStyle = '#1d2630'; ctx.fillRect(tx - 3, ty - th + 10, 6, 10);
  }
  if (b.flag) { const fx = cx + 4, fy = cy - 2; ctx.fillStyle = '#ccc'; ctx.fillRect(fx, fy - 30, 1.5, 32); drawFlagAL(fx + 1.5, fy - 30, 20, 14, G.time + b.seed * 6); }
  if (b.banner) { const i = 0, j = 1, ax = p[i * 2], ay = p[i * 2 + 1]; drawFlagAL(ax + 6, ay - H + 10, 18, 13, G.time + b.seed * 4, .3); }
}

// ---------- props ----------
function drawTree(t) {
  const s = t.s, x = t.x, y = t.y;
  ctx.fillStyle = '#4a3423'; ctx.fillRect(x - 3, y - 26 * s, 6, 26 * s);
  const c1 = t.hue < .5 ? '#2c4a22' : '#33502a', c2 = t.hue < .5 ? '#3d6430' : '#466a34';
  ctx.fillStyle = c1; circ(x, y - 40 * s, 24 * s); ctx.fill(); circ(x - 14 * s, y - 32 * s, 15 * s); ctx.fill(); circ(x + 14 * s, y - 33 * s, 16 * s); ctx.fill();
  ctx.fillStyle = c2; circ(x - 6 * s, y - 46 * s, 14 * s); ctx.fill(); circ(x + 8 * s, y - 42 * s, 10 * s); ctx.fill();
}
function drawLamp(l) { ctx.fillStyle = '#2b2b2e'; ctx.fillRect(l.x - 1.5, l.y - 70, 3, 70); ctx.fillRect(l.x - 1.5, l.y - 70, 14, 3); ctx.fillStyle = '#ffe3a0'; ctx.fillRect(l.x + 8, l.y - 68, 7, 3); }
function drawCar(x, y, w, h, col, hz, H = 16) {
  ctx.fillStyle = shade(col, .7); ctx.fillRect(x, y + h - H, w, H);
  ctx.fillStyle = col; rrect(x, y - H, w, h, 5); ctx.fill();
  ctx.fillStyle = '#1e2630';
  if (hz) { rrect(x + w * .28, y - H + 3, w * .44, h - 6, 3); ctx.fill(); } else { rrect(x + 3, y - H + h * .28, w - 6, h * .44, 3); ctx.fill(); }
  ctx.fillStyle = '#111'; if (hz) { ctx.fillRect(x + 8, y + h - 4, 12, 4); ctx.fillRect(x + w - 20, y + h - 4, 12, 4); }
}
function drawChimneyTower(ch) {
  const x = ch.x, y = ch.y, H = ch.h;
  if (ch.cooling) {
    const r0 = 70, r1 = 48, r2 = 58;
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(x + 30, y + 10, r0 + 20, 26, 0, 0, TAU); ctx.fill();
    const gr = ctx.createLinearGradient(x - r0, 0, x + r0, 0); gr.addColorStop(0, '#c9c5bc'); gr.addColorStop(.6, '#9e9a92'); gr.addColorStop(1, '#77736c');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(x - r0, y); ctx.quadraticCurveTo(x - r1 + 4, y - H * .55, x - r2, y - H); ctx.lineTo(x + r2, y - H); ctx.quadraticCurveTo(x + r1 - 4, y - H * .55, x + r0, y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#5d5a55'; ctx.beginPath(); ctx.ellipse(x, y - H, r2, 14, 0, 0, TAU); ctx.fill();
    if (Math.random() < .5) part({ k: 'smoke', x: x + rnd(-30, 30), y: y - H + 10, vx: rnd(10, 30), vy: rnd(-30, -15), life: rnd(2.5, 4), s: rnd(22, 34), c: '205,205,200' });
    return;
  }
  const w0 = 22, w1 = 14;
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(x + 10, y + 3, 26, 9, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#9a968d'; ctx.beginPath(); ctx.moveTo(x - w0, y); ctx.lineTo(x + w0, y); ctx.lineTo(x + w1, y - H); ctx.lineTo(x - w1, y - H); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.moveTo(x + 4, y); ctx.lineTo(x + w0, y); ctx.lineTo(x + w1, y - H); ctx.lineTo(x + 3, y - H); ctx.fill();
  for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? '#e8e2d8' : '#b0281e'; ctx.fillRect(x - w1 - 1, y - H + i * 12, (w1 + 1) * 2, 12); }
  ctx.fillStyle = '#2b2b2b'; ctx.fillRect(x - w1 - 2, y - H - 4, (w1 + 2) * 2, 5);
  if (Math.random() < .35) part({ k: 'smoke', x: x + rnd(-6, 6), y: y - H + 10, vx: rnd(10, 40), vy: rnd(-25, -10), life: rnd(2.5, 4), s: rnd(12, 20), c: '95,92,88' });
}
function drawLandmark(L) {
  const x = L.x, y = L.y;
  if (L.kind === 'statue' || L.kind === 'skanderbeg') {
    const big = L.kind === 'skanderbeg';
    if (big && G.boss && G.boss.type === 'skanderbeg' && G.boss.fromStatue) { ctx.fillStyle = '#77726a'; ctx.fillRect(x - 30, y - 10, 60, 18); ctx.fillStyle = '#9a958b'; ctx.fillRect(x - 30, y - 40, 60, 32); txt('GJERGJ KASTRIOTI SKËNDERBEU', x, y - 18, 7, '#c9a24a', 'center', FT); return; }
    ctx.fillStyle = '#77726a'; ctx.fillRect(x - 30, y - 10, 60, 18); ctx.fillStyle = '#9a958b'; ctx.fillRect(x - 30, y - 40, 60, 32); ctx.fillStyle = '#a6a196'; ctx.fillRect(x - 30, y - 46, 60, 8);
    txt(big ? 'GJERGJ KASTRIOTI SKËNDERBEU' : 'ISA BOLETINI', x, y - 26, big ? 7 : 9, '#c9a24a', 'center', FT); if (!big) txt('1864 – 1916', x, y - 16, 8, '#c9a24a', 'center', FT);
    const fy = y - 46, br = '#4f5d4c', brl = '#6d7d68';
    if (big) { // equestrian
      ctx.fillStyle = br; ctx.beginPath(); ctx.ellipse(x, fy - 26, 26, 12, 0, 0, TAU); ctx.fill(); ctx.fillRect(x - 20, fy - 22, 5, 22); ctx.fillRect(x + 14, fy - 22, 5, 22); ctx.fillRect(x - 10, fy - 18, 5, 18);
      ctx.beginPath(); ctx.moveTo(x + 20, fy - 32); ctx.lineTo(x + 34, fy - 52); ctx.lineTo(x + 40, fy - 46); ctx.lineTo(x + 26, fy - 24); ctx.fill();
      ctx.fillStyle = brl; ctx.fillRect(x - 6, fy - 58, 12, 26); ctx.fillStyle = br; circ(x, fy - 64, 7); ctx.fill();
      ctx.strokeStyle = '#d8d0b0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 5, fy - 54); ctx.lineTo(x + 16, fy - 84); ctx.stroke();
      ctx.fillStyle = brl; ctx.beginPath(); ctx.moveTo(x - 7, fy - 70); ctx.lineTo(x, fy - 82); ctx.lineTo(x + 7, fy - 70); ctx.fill(); // goat helmet hint
    } else {
      ctx.fillStyle = br; ctx.fillRect(x - 7, fy - 22, 5, 22); ctx.fillRect(x + 2, fy - 22, 5, 22);
      ctx.beginPath(); ctx.moveTo(x - 11, fy - 20); ctx.lineTo(x + 11, fy - 20); ctx.lineTo(x + 9, fy - 50); ctx.lineTo(x - 9, fy - 50); ctx.closePath(); ctx.fill();
      ctx.fillStyle = brl; ctx.fillRect(x - 9, fy - 50, 4, 28); ctx.fillStyle = br; circ(x, fy - 58, 7); ctx.fill(); ctx.fillStyle = brl; ctx.beginPath(); ctx.ellipse(x, fy - 64, 7, 4.5, 0, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = '#3a4538'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x + 9, fy - 30); ctx.lineTo(x + 22, fy - 78); ctx.stroke();
    }
  } else if (L.kind === 'miners') {
    const w = 170, ax = x, ay = y - 260, base = y - 16;
    ctx.fillStyle = '#7d786e'; ctx.fillRect(x - w / 2, base, w, 26); ctx.fillStyle = '#a19c91'; ctx.fillRect(x - w / 2, base - 30, w, 30);
    for (const [bx, sh] of [[x - w / 2 + 24, '#c2bcae'], [x + w / 2 - 24, '#9e988b']]) { ctx.fillStyle = sh; ctx.beginPath(); ctx.moveTo(bx - 20, base - 20); ctx.lineTo(bx + 20, base - 20); ctx.lineTo(ax + (bx < ax ? 4 : 12), ay + 14); ctx.lineTo(ax + (bx < ax ? -12 : -4), ay + 14); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = '#4a3528'; ctx.beginPath(); ctx.moveTo(ax - 28, ay - 26); ctx.lineTo(ax + 28, ay - 26); ctx.lineTo(ax + 22, ay + 4); ctx.lineTo(ax - 22, ay + 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2b201a'; circ(ax - 13, ay + 7, 6); ctx.fill(); circ(ax + 13, ay + 7, 6); ctx.fill();
    txt('MONUMENTI I MINATORËVE', x, base + 18, 12, '#2b2b2b', 'center', FT);
  } else if (L.kind === 'newborn') {
    const letters = 'NEWBORN', cols = ['#f2c200', '#f2c200', '#f2c200', '#f2c200', '#f2c200', '#f2c200', '#f2c200'];
    for (let i = 0; i < 7; i++) { const lx = x - 105 + i * 30; ctx.fillStyle = shade(cols[i], .65); ctx.fillRect(lx, y - 46, 26, 46); ctx.fillStyle = cols[i]; ctx.fillRect(lx, y - 52, 26, 8); ctx.font = `44px ${FT}`; ctx.fillStyle = '#1b1b1b'; ctx.textAlign = 'center'; ctx.fillText(letters[i], lx + 13, y - 6); ctx.textAlign = 'left'; }
  }
}
function lightsFor(L) {
  for (const l of lamps) L(l.x + 10, l.y - 10, 190, .85);
  for (const lm of landmarks) if (lm.kind !== 'label') L(lm.x, lm.y, 320, .6);
}

// ---------- names on the HUD ----------
function zoneAt(x, y) {
  let best = null, bd = 380;
  for (const L of landmarks) { const d = Math.hypot(L.x - x, L.y - y); if (d < bd) { bd = d; best = L; } }
  if (best) return { name: best.name.toUpperCase(), en: MAP.name };
  bd = 1e9; for (const p of places) { const d = Math.hypot(p.x - x, p.y - y); if (d < bd && p.kind !== 'town' && p.kind !== 'city') { bd = d; best = p; } }
  if (inWater(x, y)) return { name: 'LUMI', en: MAP.name };
  return best && bd < 1400 ? { name: best.name.toUpperCase(), en: MAP.name } : { name: MAP.name.toUpperCase(), en: '' };
}

// ---------- minimap ----------
function buildMinimap() {
  const mw = 220, k = mw / WW, mh = Math.round(WH * k);
  minimapCv = document.createElement('canvas'); minimapCv.width = mw; minimapCv.height = mh; const c = minimapCv.getContext('2d');
  c.fillStyle = '#26301f'; c.fillRect(0, 0, mw, mh); c.setTransform(k, 0, 0, k, 0, 0);
  for (const L of landF) { c.fillStyle = LANDC[L.c]; polyPath(c, L.p); c.fill(); }
  c.lineCap = 'round';
  for (const r of riversF) { c.strokeStyle = '#3d7ea3'; c.lineWidth = Math.max(r.w, 30); linePath(c, r.p); c.stroke(); }
  for (const w of waterF) { c.fillStyle = '#3d7ea3'; polyPath(c, w.p); c.fill(); }
  for (const r of roadsF) if (r.c <= 6) { c.strokeStyle = r.br ? '#d01c1f' : '#6a6a70'; c.lineWidth = Math.max(r.w, 16); linePath(c, r.p); c.stroke(); }
  c.fillStyle = '#8a5a4a'; for (const b of buildings) { polyPath(c, b.pts); c.fill(); }
}

// ---------- sprite caches (buildings, trees, light) ----------
const SPR = new Map(); let sprScale = 1;
function sprKey(b) { return b; }
function drawBldCached(b) {
  const sc = sprScale;
  let s = SPR.get(b);
  if (!s || s.sc !== sc) {
    const padX = b.style === 'mosque' ? 40 : 16, top = b.style === 'mosque' ? 140 + b.H * 1.4 + 70 : b.style === 'church' ? b.H + 110 : b.H + 24;
    const w = Math.ceil(b.bb[2] - b.bb[0] + padX * 2), h = Math.ceil(b.bb[3] - b.bb[1] + top + 8);
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w * sc)); c.height = Math.max(1, Math.ceil(h * sc));
    const prev = ctx; const x = c.getContext('2d'); x.scale(sc, sc); x.translate(-b.bb[0] + padX, -b.bb[1] + top);
    const f = b.flag, bn = b.banner; b.flag = false; b.banner = false;
    ctx = x; try { drawBld(b); } finally { ctx = prev; b.flag = f; b.banner = bn; }
    s = { c, sc, ox: b.bb[0] - padX, oy: b.bb[1] - top, w, h };
    SPR.set(b, s); if (SPR.size > 700) SPR.delete(SPR.keys().next().value);
  }
  ctx.drawImage(s.c, s.ox, s.oy, s.w, s.h);
  if (b.flag || b.banner) drawBldFlags(b);
  if (b.shops) for (const sh of b.shops) drawShopFront(sh);
}
function drawBldFlags(b) {
  const p = b.pts, H = b.H, cx = (b.bb[0] + b.bb[2]) / 2, cy = (b.bb[1] + b.bb[3]) / 2 - H;
  if (b.flag) { const fx = cx + 4, fy = cy - 2; ctx.fillStyle = '#ccc'; ctx.fillRect(fx, fy - 30, 1.5, 32); drawFlagAL(fx + 1.5, fy - 30, 20, 14, G.time + b.seed * 6); }
  if (b.banner) drawFlagAL(p[0] + 6, p[1] - H + 10, 18, 13, G.time + b.seed * 4, .3);
}
const TREE_SPR = new Map();
function drawTreeCached(t) {
  const sc = sprScale, k = (t.hue < .5 ? 0 : 1) + '_' + Math.round(t.s * 10) + '_' + sc;
  let s = TREE_SPR.get(k);
  if (!s) {
    const c = document.createElement('canvas'), w = 70 * t.s, h = 80 * t.s; c.width = Math.ceil(w * sc); c.height = Math.ceil(h * sc);
    const prev = ctx, x = c.getContext('2d'); x.scale(sc, sc); ctx = x;
    try { drawTree({ x: w / 2, y: h - 2, s: Math.round(t.s * 10) / 10, hue: t.hue < .5 ? .2 : .8 }); } finally { ctx = prev; }
    s = { c, w, h }; TREE_SPR.set(k, s);
  }
  ctx.drawImage(s.c, t.x - s.w / 2, t.y - s.h + 2, s.w, s.h);
}
let LIGHT_BLOB = null;
function lightBlob() {
  if (LIGHT_BLOB) return LIGHT_BLOB;
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(.6, 'rgba(0,0,0,.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 128, 128); LIGHT_BLOB = c; return c;
}
function resetSprites() { SPR.clear(); TREE_SPR.clear(); }

// ---------- shops & sights from OSM ----------
let shops = [], sights = [];
const SIGHT_KINDS = new Set(['museum', 'attraction', 'artwork', 'theatre', 'library', 'townhall', 'station', 'stadium', 'park', 'square', 'arts_centre', 'gallery', 'water_park', 'place_of_worship']);
const STATUES = /Rugova|Ismail Qemali|Nëna Terezë|Hasan Prishtina|Skënderbe|Isa Boletini|Zahir Pajaziti/i;
const SKIP_SIGHT = /Përkujtimore|Pagjetur|Vrasj|Dëshmor|poginul|Varrez|1998|1999|Luft|KFOR|September|Demonstrat|Ushtar|Spomenik/i;
const SHOP_COL = { food: '#b3261e', cafe: '#6b3e1f', bakery: '#c98a2b', bank: '#1f4f8a', pharmacy: '#1a8a4a', clothes: '#5a2a7a', shoes: '#5a2a7a', jewelry: '#a8842a', phone: '#d24a1a', market: '#2a6b3a', hair: '#b0467a', fuel: '#333', shop: '#3d4f6a' };
function southEdgeAt(b, x) {
  const p = b.pts, n = p.length / 2; let best = null;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, ax = p[i * 2], ay = p[i * 2 + 1], bx = p[j * 2], by = p[j * 2 + 1];
    const ex = bx - ax, ey = by - ay, L = Math.hypot(ex, ey) || 1; let ny = -ex / L; if (b.ccw) ny = -ny;
    if (ny <= .3 || x < Math.min(ax, bx) + 6 || x > Math.max(ax, bx) - 6) continue;
    const y = ay + (x - ax) / (ex || 1e-6) * ey; if (!best || y > best.y) best = { y, len: L };
  }
  return best;
}
function loadShops(M) {
  shops = []; sights = [];
  const taken = [];
  for (const [cat, x, y, name] of (M.shops || [])) {
    if (taken.some(t => Math.abs(t.x - x) < 46 && Math.abs(t.y - y) < 46)) continue;
    // nearest building whose outline is close
    let bb = null, bd = 70;
    const gx = clamp(x / BB | 0, 0, BGW - 1), gy = clamp(y / BB | 0, 0, BGH - 1);
    for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) { const c = BGRID[clamp(gy + oy, 0, BGH - 1) * BGW + clamp(gx + ox, 0, BGW - 1)]; for (const i of c) { const b = buildings[i]; const d = Math.max(b.bb[0] - x, 0, x - b.bb[2]) + Math.max(b.bb[1] - y, 0, y - b.bb[3]); if (d < bd) { bd = d; bb = b; } } }
    let sx = x, sy = y, wall = null;
    if (bb) { sx = clamp(x, bb.bb[0] + 14, bb.bb[2] - 14); wall = southEdgeAt(bb, sx); if (wall) sy = wall.y; else sy = bb.bb[3]; }
    const door = freeNear(sx, sy + 22, 12);
    if (Math.hypot(door.x - sx, door.y - sy) > 90) continue;
    const s = { cat, name, x: sx, y: sy, door, b: bb, seed: hash(x * 1.7 + y), visitedWave: -1 };
    shops.push(s); taken.push(s); if (bb) (bb.shops = bb.shops || []).push(s);
  }
  for (const [kind, x, y, name] of (M.sights || [])) {
    if (kind === 'historic' ? !STATUES.test(name) : !SIGHT_KINDS.has(kind)) continue;
    if (SKIP_SIGHT.test(name)) continue;
    if (landmarks.some(L => Math.hypot(L.x - x, L.y - y) < 160)) continue;
    if (sights.some(s => Math.hypot(s.x - x, s.y - y) < 160)) continue;
    sights.push({ kind, name, x, y });
  }
}
function drawShopFront(s) {
  const b = s.b, col = SHOP_COL[s.cat] || '#3d4f6a';
  ctx.font = `700 9px ${FB}`; const tw = Math.min(118, ctx.measureText(s.name).width + 10), y = s.y - 24;
  // lit shop window under the sign
  ctx.fillStyle = 'rgba(255,214,140,.85)'; ctx.fillRect(s.x - tw / 2 + 3, s.y - 13, tw - 6, 11);
  ctx.fillStyle = 'rgba(0,0,0,.35)'; for (let k = s.x - tw / 2 + 10; k < s.x + tw / 2 - 4; k += 12) ctx.fillRect(k, s.y - 13, 1, 11);
  if (['food', 'cafe', 'bakery'].includes(s.cat)) { for (let k = 0; k < tw; k += 8) { ctx.fillStyle = (k / 8) % 2 ? '#f1ece0' : col; ctx.beginPath(); ctx.moveTo(s.x - tw / 2 + k, y + 11); ctx.lineTo(s.x - tw / 2 + k + 8, y + 11); ctx.lineTo(s.x - tw / 2 + k + 9, y + 17); ctx.lineTo(s.x - tw / 2 + k - 1, y + 17); ctx.fill(); } }
  ctx.fillStyle = col; ctx.fillRect(s.x - tw / 2, y, tw, 11); ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.lineWidth = 1; ctx.strokeRect(s.x - tw / 2, y, tw, 11);
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(s.name, s.x, y + 8.5, tw - 6); ctx.textAlign = 'left';
}
function drawTerrace(s) {
  if (!['food', 'cafe', 'bakery'].includes(s.cat)) return;
  for (let i = 0; i < 2; i++) { const x = s.door.x + (i ? 24 : -24), y = s.door.y + 10; ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(x + 3, y + 2, 12, 5, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#555'; ctx.fillRect(x - 1, y - 22, 2, 22); ctx.fillStyle = s.seed > .5 ? '#c8102e' : '#efe9dc'; ctx.beginPath(); ctx.ellipse(x, y - 24, 14, 7, 0, 0, TAU); ctx.fill(); }
}
