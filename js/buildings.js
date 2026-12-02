'use strict';
/* =====================================================================
   BUILDINGS — every building gets its own look
   The look comes from the real OpenStreetMap tags where they exist
   (building type, levels, colour, roof shape, material, what's inside),
   and otherwise from its footprint and surroundings: small footprints are
   family houses, long slabs are apartment blocks, buildings on main roads
   get shops on the ground floor, industrial land gets sheds. Each building
   then picks its colours and details from its own seed, so no two match.
   ===================================================================== */

// Kosovo and Albania palettes
const PAL = {
  plaster: ['#eadfc8', '#efe1bd', '#f2d7b3', '#e8c69c', '#f3e9d9', '#ddd3c2', '#efcfc0', '#e4d9ae', '#d2dbc9', '#f3df9f', '#e9b88a', '#d9c6e0', '#f0e6c8', '#e7cfa6', '#cfe0dc', '#f2c9a0'],
  brick: ['#a9563a', '#b5633f', '#9c4c34', '#b8704a', '#a25a3e'],
  concrete: ['#b3afa6', '#a8a69f', '#bdb6a8', '#c6bdaa', '#aeb3b0', '#b9b2a2'],
  blockPaint: ['#d9c7a0', '#c99c7c', '#a9b8b3', '#d8cfbf', '#c8b48e', '#b7a99a', '#e2d5b8', '#c3c9c4'],
  modern: ['#ece7dc', '#f2f0ea', '#e1ddd3', '#d6d2c8', '#efe6d2'],
  accent: ['#c75b3a', '#3d6e8f', '#d9a441', '#6a8f4e', '#8e3b46', '#2f5d62', '#c8102e'],
  glass: [['#24414f', '#5f8ea3'], ['#1f3a3a', '#4f8a80'], ['#2b3550', '#6a7fa8'], ['#3a4a52', '#9ab3bd']],
  tile: ['#b5532f', '#a44a2c', '#c06a3d', '#8e3f28', '#b0472a', '#9c4a30', '#c2603a'],
  metalRoof: ['#8e3a2e', '#4f6b4a', '#7d8288', '#6b2f2a', '#3f5a6b'],
  metal: ['#8f969b', '#a9b3b8', '#5f7383', '#c7cbc6', '#7b6f62', '#9aa58f'],
  public: ['#e3d19c', '#efe3c2', '#e8d6b0', '#f0ece2', '#d8c59a'],
  hotel: ['#f4f1ea', '#efe9dc', '#f6efe0', '#e9eef0']
};
const pk = (arr, s) => arr[Math.floor(s * arr.length) % arr.length];
const sub = (s, k) => hash(s * 1000 + k * 17.31);

// context: which buildings sit on main roads or on industrial / commercial land
let BCTX = null;
function bldContext() {
  if (BCTX && BCTX.map === MAP.id) return BCTX;
  const C = 40, gw = Math.ceil(WW / C) + 1, gh = Math.ceil(WH / C) + 1, near = new Uint8Array(gw * gh);
  for (const r of roadsF) {
    if (r.c > 3) continue;
    const p = r.p, rad = r.w / 2 + 70;
    for (let i = 0; i < p.length - 2; i += 2) {
      const ax = p[i], ay = p[i + 1], bx = p[i + 2], by = p[i + 3], L = Math.hypot(bx - ax, by - ay), steps = Math.max(1, Math.ceil(L / 20));
      for (let s = 0; s <= steps; s++) {
        const x = ax + (bx - ax) * s / steps, y = ay + (by - ay) * s / steps;
        for (let yy = Math.max(0, (y - rad) / C | 0); yy <= Math.min(gh - 1, (y + rad) / C | 0); yy++) for (let xx = Math.max(0, (x - rad) / C | 0); xx <= Math.min(gw - 1, (x + rad) / C | 0); xx++) near[yy * gw + xx] = 1;
      }
    }
  }
  BCTX = { map: MAP.id, C, gw, gh, near };
  return BCTX;
}
function onMainRoad(x, y) { const c = bldContext(), i = (y / c.C | 0) * c.gw + (x / c.C | 0); return !!c.near[i]; }
function landAt(x, y) {
  for (const l of landF) {
    if (x < l.bb[0] || x > l.bb[2] || y < l.bb[1] || y > l.bb[3]) continue;
    if (l.c !== 9 && l.c !== 10 && l.c !== 16) continue;
    const p = l.p; let inside = false;
    for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { if ((p[i + 1] > y) !== (p[j + 1] > y) && x < (p[j] - p[i]) * (y - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) inside = !inside; }
    if (inside) return l.c;
  }
  return 0;
}
function parseExt(ext) { const o = {}; if (ext) for (const kv of ext.split(';')) { const i = kv.indexOf('='); if (i > 0) o[kv.slice(0, i)] = kv.slice(i + 1); } return o; }
function cssColour(v) { if (!v) return null; if (/^#[0-9a-f]{3,6}$/i.test(v)) return v; const n = { white: '#f1eee6', red: '#a8432c', grey: '#9a9a96', gray: '#9a9a96', yellow: '#e8cf7a', brown: '#7a5a40', beige: '#e2d3b0', orange: '#d9894a', blue: '#5f82a3', green: '#7a9a6a', black: '#333336', pink: '#e8b8b8', cream: '#efe6cc', silver: '#c0c4c8', maroon: '#7a2e2a', darkred: '#7a2a24' }[v.toLowerCase()]; return n || null; }

function bldLook(b, extStr) {
  const e = parseExt(extStr), s = b.seed, aM = b.area / 36;  // footprint in m²
  const p = b.pts, n = p.length / 2;
  let longest = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; longest = Math.max(longest, Math.hypot(p[j * 2] - p[i * 2], p[j * 2 + 1] - p[i * 2 + 1])); }
  const elong = (longest / 6) ** 2 / Math.max(1, aM);   // 1 = square, >2.5 = long slab
  const cx = (b.bb[0] + b.bb[2]) / 2, cy = (b.bb[1] + b.bb[3]) / 2;
  const main = onMainRoad(cx, cy), land = landAt(cx, cy), realLv = !!e.L;
  const bt = e.b || '', use = e.u || '';
  if (b.style === 'mosque' || b.style === 'church' || b.style === 'pallati') { b.arch = b.style; return; }

  // ---- archetype
  let arch;
  if (bt === 'construction' || bt === 'roof' && !realLv) arch = 'unfinished';
  else if (bt === 'ruins') arch = 'ruin';
  else if (bt === 'greenhouse') arch = 'greenhouse';
  else if (bt === 'hotel' || /hotel|motel|hostel|guest_house/.test(use)) arch = 'hotel';
  else if (['industrial', 'warehouse', 'manufacture', 'hangar'].includes(bt) || b.kind === 3) arch = 'industrial';
  else if (['garage', 'garages', 'shed', 'kiosk', 'carport', 'service'].includes(bt) || b.kind === 7) arch = 'shed';
  else if (['school', 'university', 'college', 'hospital', 'public', 'government', 'civic', 'train_station', 'kindergarten', 'sports_centre', 'grandstand'].includes(bt) || /school|hospital|townhall|police|post_office|courthouse|public_building|government|library|university|college|clinic/.test(use)) arch = 'public';
  else if (['commercial', 'retail', 'office', 'supermarket'].includes(bt) || /shopping_centre|mall|supermarket|bank|office/.test(use)) arch = aM > 500 || b.lv >= 5 ? 'glass' : 'mixed';
  else if (['apartments', 'residential', 'dormitory'].includes(bt) || b.kind === 1) arch = aM < 120 && bt === 'residential' ? 'house' : 'block';
  else if (['house', 'detached', 'semidetached_house', 'terrace', 'bungalow', 'villa', 'farm'].includes(bt)) arch = 'house';
  else if (aM < 22) arch = 'shed';
  else if (land === 10) arch = aM > 150 ? 'industrial' : 'shed';
  else if (land === 9 && aM > 300) arch = 'glass';
  else if (aM < 190) arch = main && aM > 80 && s < .5 ? 'mixed' : 'house';
  else if (aM < 700) arch = elong > 2.3 || main || s < .35 ? (main && s < .55 ? 'mixed' : 'block') : 'house';
  else arch = elong > 2.2 ? 'block' : main ? 'glass' : 'industrial';
  if (MAP.theme && MAP.theme.coast && (arch === 'block' || arch === 'mixed') && sub(s, 1) < .6) arch = 'hotel';

  // ---- levels: keep real ones, otherwise what that kind of building usually has here
  let lv = b.lv;
  if (!realLv) {
    if (arch === 'house') lv = aM < 70 ? 1 + (sub(s, 2) < .5) : sub(s, 2) < .2 ? 1 : sub(s, 2) < .75 ? 2 : 3;
    else if (arch === 'mixed') lv = 3 + Math.floor(sub(s, 2) * 3);
    else if (arch === 'block') lv = aM > 450 ? 5 + Math.floor(sub(s, 2) * 4) : 4 + Math.floor(sub(s, 2) * 3);
    else if (arch === 'hotel') lv = 4 + Math.floor(sub(s, 2) * 5);
    else if (arch === 'glass') lv = 2 + Math.floor(sub(s, 2) * 5);
    else if (arch === 'industrial') lv = 1 + (sub(s, 2) < .3);
    else if (arch === 'public') lv = 2 + Math.floor(sub(s, 2) * 3);
    else if (arch === 'shed' || arch === 'greenhouse') lv = 1;
    else if (arch === 'unfinished') lv = 2 + Math.floor(sub(s, 2) * 3);
    else if (arch === 'ruin') lv = 1 + (sub(s, 2) < .5);
  }
  b.lv = lv;
  const fh = arch === 'industrial' ? 22 : arch === 'shed' ? 17 : arch === 'greenhouse' ? 14 : arch === 'glass' ? 17 : 15;
  b.H = Math.round(10 + Math.min(lv, 40) * fh + (arch === 'mixed' || arch === 'glass' ? 6 : 0));
  b.arch = arch; b.style = 'v2';

  // ---- colours and details
  const c = cssColour(e.c), rc = cssColour(e.rc), rs = e.rs || '', mat = e.m || '';
  b.rebar = false; b.balc = 0; b.brick = false; b.shopGF = false; b.roofProps = [];
  switch (arch) {
    case 'house': {
      const brickHouse = mat === 'brick' || (!c && mat !== 'plaster' && sub(s, 3) < .3);   // the unplastered red-brick house
      b.brick = brickHouse; b.halfPlaster = brickHouse && sub(s, 4) < .45;
      b.wall = c || (brickHouse ? pk(PAL.brick, sub(s, 5)) : pk(PAL.plaster, sub(s, 5)));
      b.plaster = pk(PAL.plaster, sub(s, 6));
      b.roofType = rs === 'flat' ? 'flat' : rs === 'gabled' ? 'gable' : rs === 'hipped' || rs === 'pyramidal' ? 'hip' : sub(s, 7) < .12 ? 'flat' : sub(s, 7) < .62 ? 'hip' : 'gable';
      b.roof = rc || (b.roofType === 'flat' ? '#8d8a83' : sub(s, 8) < .2 ? pk(PAL.metalRoof, sub(s, 9)) : pk(PAL.tile, sub(s, 9)));
      b.metalRoof = !rc && b.roofType !== 'flat' && sub(s, 8) < .2;
      b.rebar = b.roofType === 'flat' && sub(s, 10) < .7;                 // waiting for the next floor
      b.balc = lv >= 2 ? (sub(s, 11) < .7 ? 1 : 0) : 0;
      b.trim = sub(s, 12) < .5 ? '#f4f0e6' : '#7a5a40';
      b.shutters = !brickHouse && sub(s, 13) < .35;
      break;
    }
    case 'mixed': {
      b.wall = c || (sub(s, 3) < .5 ? pk(PAL.modern, sub(s, 5)) : pk(PAL.plaster, sub(s, 5)));
      b.accent = pk(PAL.accent, sub(s, 6)); b.shopGF = true; b.balc = sub(s, 7) < .75 ? 2 : 0;
      b.roofType = rs === 'hipped' ? 'hip' : rs === 'gabled' ? 'gable' : sub(s, 8) < .3 ? 'hip' : 'flat';
      b.roof = rc || (b.roofType === 'flat' ? '#7f7d78' : pk(PAL.tile, sub(s, 9)));
      b.rebar = b.roofType === 'flat' && sub(s, 10) < .25;
      break;
    }
    case 'block': {
      const newer = sub(s, 3) < .35;   // post-2000 blocks are brighter and have bigger windows
      b.newer = newer;
      b.wall = c || (newer ? pk(PAL.modern, sub(s, 5)) : sub(s, 4) < .5 ? pk(PAL.concrete, sub(s, 5)) : pk(PAL.blockPaint, sub(s, 5)));
      b.accent = newer ? pk(PAL.accent, sub(s, 6)) : null; b.balc = 3;
      b.roofType = rs === 'hipped' ? 'hip' : 'flat'; b.roof = rc || (b.roofType === 'hip' ? pk(PAL.tile, sub(s, 9)) : '#77756f');
      b.shopGF = main && sub(s, 7) < .7;
      break;
    }
    case 'hotel': b.wall = c || pk(PAL.hotel, sub(s, 5)); b.accent = pk(['#3d7fb0', '#2f8f9d', '#d9a441', '#c75b3a'], sub(s, 6)); b.balc = 4; b.roofType = 'flat'; b.roof = rc || '#8a8884'; break;
    case 'glass': { b.glass = pk(PAL.glass, sub(s, 5)); b.panel = sub(s, 3) < .4; b.wall = c || (b.panel ? pk(PAL.modern, sub(s, 6)) : b.glass[0]); b.accent = pk(PAL.accent, sub(s, 7)); b.roofType = 'flat'; b.roof = rc || '#6f7275'; b.shopGF = true; break; }
    case 'industrial': b.wall = c || pk(PAL.metal, sub(s, 5)); b.roofType = rs === 'gabled' || sub(s, 6) < .5 ? 'gable' : 'flat'; b.roof = rc || pk(['#7d8288', '#9aa0a4', '#8a6a5a', '#5f6e7a'], sub(s, 7)); b.metalRoof = true; break;
    case 'shed': b.wall = c || pk(['#9a9690', '#b0aaa0', '#8c8f93', '#a7836a', '#c9c2b2'], sub(s, 5)); b.roofType = sub(s, 6) < .5 ? 'flat' : 'gable'; b.roof = rc || pk(['#6a6864', '#8e3a2e', '#7d8288', '#5b6a52'], sub(s, 7)); b.metalRoof = true; break;
    case 'public': b.wall = c || pk(PAL.public, sub(s, 5)); b.roofType = rs === 'hipped' || sub(s, 6) < .3 ? 'hip' : 'flat'; b.roof = rc || (b.roofType === 'hip' ? pk(PAL.tile, sub(s, 7)) : '#7d7a72'); b.trim = '#f6f2e8'; break;
    case 'unfinished': b.wall = '#a9a59c'; b.roofType = 'flat'; b.roof = '#9d998f'; b.rebar = true; break;
    case 'ruin': b.wall = '#8d877c'; b.roofType = 'none'; b.roof = '#6e6a62'; break;
    case 'greenhouse': b.wall = 'rgba(225,235,230,.55)'; b.roofType = 'gable'; b.roof = 'rgba(235,242,238,.6)'; break;
  }
  if (b.name && /Banesat e Bardha|Ndërtesat E Bardha/i.test(b.name)) { b.wall = '#f2f0ea'; b.newer = false; b.accent = null; }
  // things on flat roofs: stair box, water tanks, solar heaters, dishes, AC units, antennas
  if (b.roofType === 'flat' && arch !== 'ruin' && arch !== 'unfinished') {
    const k = Math.min(6, 1 + Math.floor(b.area / 2500));
    for (let i = 0; i < k; i++) {
      const r = sub(s, 20 + i), t = r < .22 ? 'stair' : r < .42 ? 'tank' : r < .58 ? 'solar' : r < .74 ? 'dish' : r < .88 ? 'ac' : 'antenna';
      b.roofProps.push({ t, u: .2 + sub(s, 30 + i) * .6, v: .2 + sub(s, 40 + i) * .6 });
    }
  }
}

// ---------------------------------------------------------------------
//  drawing
// ---------------------------------------------------------------------
function faceQuad(ax, ay, ex, ey, t0, t1, h0, h1) { ctx.beginPath(); ctx.moveTo(ax + ex * t0, ay + ey * t0 - h0); ctx.lineTo(ax + ex * t1, ay + ey * t1 - h0); ctx.lineTo(ax + ex * t1, ay + ey * t1 - h1); ctx.lineTo(ax + ex * t0, ay + ey * t0 - h1); ctx.closePath(); }
function faceLine(ax, ay, ex, ey, t0, t1, h) { ctx.beginPath(); ctx.moveTo(ax + ex * t0, ay + ey * t0 - h); ctx.lineTo(ax + ex * t1, ay + ey * t1 - h); ctx.stroke(); }
function winCol(b, f, k) { const r = hash(b.seed * 100 + f * 13 + k * 7.1); return r < (b.arch === 'block' || b.arch === 'hotel' ? .3 : .2) ? (r < .05 ? '#cfe3ff' : '#f2c76a') : '#1d2630'; }

function drawFace(b, ax, ay, bx, by, nx, fi) {
  const ex = bx - ax, ey = by - ay, L = Math.hypot(ex, ey), H = b.H, s = b.seed, arch = b.arch;
  const floors = Math.max(1, Math.round(b.lv)), base = arch === 'mixed' || arch === 'glass' || b.shopGF ? 22 : 0;
  const fh = (H - 8 - base) / Math.max(1, floors - (base ? 1 : 0) || 1);
  ctx.fillStyle = arch === 'greenhouse' ? b.wall : wallShade(b.wall, nx);
  faceQuad(ax, ay, ex, ey, 0, 1, 0, H); ctx.fill();
  ctx.save(); faceQuad(ax, ay, ex, ey, 0, 1, 0, H); ctx.clip();
  const cols = Math.max(1, Math.floor(L / (arch === 'house' ? 17 : 14)));
  const front = fi === 0;   // the longest face that looks at us gets the door

  if (arch === 'house') {
    if (b.brick) {
      // bare clay blocks with grey mortar and concrete floor slabs; often only the ground floor is plastered
      if (b.halfPlaster) { ctx.fillStyle = wallShade(b.plaster, nx); faceQuad(ax, ay, ex, ey, 0, 1, 0, H / floors); ctx.fill(); }
      ctx.strokeStyle = 'rgba(70,40,30,.35)'; ctx.lineWidth = .7;
      for (let h = b.halfPlaster ? H / floors + 4 : 4; h < H; h += 5) faceLine(ax, ay, ex, ey, 0, 1, h);
      ctx.fillStyle = '#9b978f'; for (let f = 1; f <= floors; f++) { const h = (H - 4) * f / floors; faceQuad(ax, ay, ex, ey, 0, 1, h - 3, h); ctx.fill(); }
    }
    const fhH = (H - 4) / floors;
    for (let f = 0; f < floors; f++) for (let k = 0; k < cols; k++) {
      const t0 = (k + .32) / cols, t1 = (k + .68) / cols, h0 = f * fhH + fhH * .3, h1 = f * fhH + fhH * .8;
      if (front && f === 0 && k === Math.floor(cols / 2)) { ctx.fillStyle = shade(b.trim || '#7a5a40', .55); faceQuad(ax, ay, ex, ey, t0, t1, 1, fhH * .85); ctx.fill(); continue; }
      const open = b.brick && f > 0 && hash(s * 9 + f * 3 + k) < .3;   // some upper windows still have no glass
      if (!b.brick || !b.halfPlaster || f > 0) { ctx.fillStyle = b.brick ? '#efeae0' : (b.trim || '#f4f0e6'); faceQuad(ax, ay, ex, ey, t0 - .02, t1 + .02, h0 - 1.5, h1 + 1.5); ctx.fill(); }
      ctx.fillStyle = open ? '#2a1d18' : winCol(b, f, k); faceQuad(ax, ay, ex, ey, t0, t1, h0, h1); ctx.fill();
      if (b.shutters) { ctx.fillStyle = shade(pk(['#4f6b4a', '#7a5a40', '#3d5f7a'], s), 1); faceQuad(ax, ay, ex, ey, t0 - .07, t0 - .01, h0, h1); ctx.fill(); faceQuad(ax, ay, ex, ey, t1 + .01, t1 + .07, h0, h1); ctx.fill(); }
    }
    if (b.balc && floors >= 2 && L > 40 && front) {
      const h = fhH * 1.05, t0 = .25, t1 = .75;
      ctx.fillStyle = '#d8d3c8'; faceQuad(ax, ay, ex, ey, t0, t1, h - 2, h + 1); ctx.fill();
      ctx.strokeStyle = 'rgba(40,40,40,.75)'; ctx.lineWidth = 1; faceLine(ax, ay, ex, ey, t0, t1, h + 9);
      for (let t = t0; t <= t1 + .001; t += .05) { ctx.beginPath(); ctx.moveTo(ax + ex * t, ay + ey * t - h - 1); ctx.lineTo(ax + ex * t, ay + ey * t - h - 9); ctx.stroke(); }
    }
  } else if (arch === 'block' || arch === 'hotel' || arch === 'mixed') {
    if (!b.newer && arch === 'block') { ctx.strokeStyle = 'rgba(0,0,0,.08)'; ctx.lineWidth = 1; for (let k = 1; k < cols; k++) { const t = k / cols; ctx.beginPath(); ctx.moveTo(ax + ex * t, ay + ey * t - base); ctx.lineTo(ax + ex * t, ay + ey * t - H); ctx.stroke(); } }
    const up = floors - (base ? 1 : 0);
    for (let f = 0; f < up; f++) {
      const y0 = base + f * fh;
      if (b.newer && b.accent && f % 2 === 0) { ctx.fillStyle = shade(b.accent, .75 + .2 * nx); faceQuad(ax, ay, ex, ey, 0, .18, y0, y0 + fh); ctx.fill(); }
      for (let k = 0; k < cols; k++) {
        const t0 = (k + (b.newer ? .14 : .26)) / cols, t1 = (k + (b.newer ? .86 : .74)) / cols, h0 = y0 + fh * .25, h1 = y0 + fh * .82;
        const balcony = (arch === 'hotel') || (b.balc && (k + f) % (arch === 'block' ? 3 : 4) === 1);
        const enclosed = arch === 'block' && balcony && hash(s * 7 + f * 31 + k) < .45;   // glassed-in balconies, each owner's own colour
        if (enclosed) { ctx.fillStyle = pk(['#cfd8dc', '#e0c9a6', '#8fb0c0', '#d9d0b8', '#a9c3a0', '#e6d7c3', '#b9c4d0'], hash(s * 3 + f * 11 + k)); faceQuad(ax, ay, ex, ey, t0 - .06, t1 + .06, y0 + 2, y0 + fh - 1); ctx.fill(); ctx.fillStyle = winCol(b, f, k); faceQuad(ax, ay, ex, ey, t0, t1, h0, h1); ctx.fill(); continue; }
        ctx.fillStyle = winCol(b, f, k); faceQuad(ax, ay, ex, ey, t0, t1, h0, h1); ctx.fill();
        if (balcony) {
          ctx.fillStyle = arch === 'hotel' ? '#f8f6f0' : '#cfcac0'; faceQuad(ax, ay, ex, ey, t0 - .08, t1 + .08, y0, y0 + 2.5); ctx.fill();
          ctx.fillStyle = arch === 'hotel' ? 'rgba(160,210,235,.55)' : 'rgba(60,60,60,.35)'; faceQuad(ax, ay, ex, ey, t0 - .08, t1 + .08, y0 + 2.5, y0 + fh * .45); ctx.fill();
        }
        if (arch === 'block' && hash(s * 5 + f * 17 + k * 3) < .12) { ctx.fillStyle = '#f2f2ee'; faceQuad(ax, ay, ex, ey, t1 + .02, t1 + .02 + 5 / L, h0, h0 + 4); ctx.fill(); }     // AC unit
        if (arch !== 'hotel' && hash(s * 13 + f * 7 + k) < .06) { ctx.fillStyle = '#e8e8e4'; ctx.beginPath(); const x = ax + ex * t0, y = ay + ey * t0 - h1 - 1; ctx.ellipse(x, y, 3.2, 2.4, 0, 0, TAU); ctx.fill(); }   // dish
      }
    }
    if (arch === 'hotel' && b.accent) { ctx.fillStyle = b.accent; faceQuad(ax, ay, ex, ey, 0, 1, H - 5, H); ctx.fill(); }
  } else if (arch === 'glass') {
    if (!b.panel) {
      const g = ctx.createLinearGradient(ax, ay - H, ax, ay); g.addColorStop(0, b.glass[1]); g.addColorStop(1, b.glass[0]); ctx.fillStyle = g; faceQuad(ax, ay, ex, ey, 0, 1, base, H); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.12)'; faceQuad(ax, ay, ex, ey, .1, .22, base, H); ctx.fill();
      ctx.strokeStyle = 'rgba(20,25,30,.5)'; ctx.lineWidth = .8;
      for (let k = 1; k < cols * 2; k++) { const t = k / (cols * 2); ctx.beginPath(); ctx.moveTo(ax + ex * t, ay + ey * t - base); ctx.lineTo(ax + ex * t, ay + ey * t - H); ctx.stroke(); }
      for (let h = base + fh; h < H; h += fh) faceLine(ax, ay, ex, ey, 0, 1, h);
      for (let f = 0; f < floors; f++) for (let k = 0; k < cols * 2; k++) if (hash(s * 3 + f * 5 + k) < .12) { ctx.fillStyle = 'rgba(242,199,106,.55)'; faceQuad(ax, ay, ex, ey, k / (cols * 2), (k + 1) / (cols * 2), base + f * fh + 1, base + (f + 1) * fh - 1); ctx.fill(); }
    } else {
      for (let f = 0; f < floors - 1; f++) { const y0 = base + f * fh; ctx.fillStyle = b.glass[0]; faceQuad(ax, ay, ex, ey, .03, .97, y0 + fh * .3, y0 + fh * .75); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.1)'; faceQuad(ax, ay, ex, ey, .03, .97, y0 + fh * .6, y0 + fh * .75); ctx.fill(); }
      if (b.accent) { ctx.fillStyle = b.accent; faceQuad(ax, ay, ex, ey, .82, 1, base, H); ctx.fill(); }
    }
  } else if (arch === 'industrial' || arch === 'shed') {
    ctx.strokeStyle = 'rgba(0,0,0,.14)'; ctx.lineWidth = 1;
    for (let k = 0; k < L / 3.5; k++) { const t = k * 3.5 / L; ctx.beginPath(); ctx.moveTo(ax + ex * t, ay + ey * t); ctx.lineTo(ax + ex * t, ay + ey * t - H); ctx.stroke(); }
    if (L > 30) {
      const nd = arch === 'shed' ? 1 : Math.max(1, Math.floor(L / 70));
      for (let d = 0; d < nd; d++) { const t0 = (d + .3) / nd, t1 = (d + .3) / nd + Math.min(.4 / nd, 24 / L); ctx.fillStyle = '#5d6266'; faceQuad(ax, ay, ex, ey, t0, t1, 0, Math.min(H * .7, 20)); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.12)'; for (let h = 3; h < Math.min(H * .7, 20); h += 3) faceLine(ax, ay, ex, ey, t0, t1, h); }
      if (arch === 'industrial') { ctx.fillStyle = 'rgba(190,215,225,.5)'; faceQuad(ax, ay, ex, ey, .05, .95, H - 9, H - 4); ctx.fill(); }
    }
  } else if (arch === 'public') {
    const fhH = (H - 6) / floors;
    for (let f = 0; f < floors; f++) for (let k = 0; k < cols; k++) { const t0 = (k + .2) / cols, t1 = (k + .8) / cols; ctx.fillStyle = b.trim; faceQuad(ax, ay, ex, ey, t0 - .02, t1 + .02, f * fhH + fhH * .2, f * fhH + fhH * .85); ctx.fill(); ctx.fillStyle = winCol(b, f, k); faceQuad(ax, ay, ex, ey, t0, t1, f * fhH + fhH * .25, f * fhH + fhH * .8); ctx.fill(); }
    ctx.fillStyle = shade(b.wall, .8); faceQuad(ax, ay, ex, ey, 0, 1, H - 4, H); ctx.fill();
  } else if (arch === 'unfinished') {
    // the concrete frame: slabs and pillars, dark inside, no walls yet
    const fhH = (H - 4) / floors;
    ctx.fillStyle = '#26221f'; faceQuad(ax, ay, ex, ey, 0, 1, 0, H); ctx.fill();
    ctx.fillStyle = '#a9a59c'; for (let f = 0; f <= floors; f++) { const h = f * fhH; faceQuad(ax, ay, ex, ey, 0, 1, h, h + 3.5); ctx.fill(); }
    const pc = Math.max(2, Math.floor(L / 22)); for (let k = 0; k <= pc; k++) { const t = k / pc; faceQuad(ax, ay, ex, ey, Math.max(0, t - 3 / L), Math.min(1, t + 3 / L), 0, H); ctx.fill(); }
    if (hash(s * 3) < .6) { ctx.fillStyle = '#b2603f'; faceQuad(ax, ay, ex, ey, 0, .5, 0, fhH); ctx.fill(); }
  } else if (arch === 'ruin') {
    ctx.fillStyle = 'rgba(30,25,20,.35)'; for (let k = 0; k < 6; k++) { const t = hash(s * 5 + k), h = hash(s * 7 + k) * H; faceQuad(ax, ay, ex, ey, t, Math.min(1, t + .12), h, h + 6); ctx.fill(); }
    ctx.fillStyle = '#1b1714'; faceQuad(ax, ay, ex, ey, .3, .45, 4, H * .6); ctx.fill();
  } else if (arch === 'greenhouse') {
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = .8; for (let k = 0; k <= L / 8; k++) { const t = k * 8 / L; ctx.beginPath(); ctx.moveTo(ax + ex * t, ay + ey * t); ctx.lineTo(ax + ex * t, ay + ey * t - H); ctx.stroke(); }
  }
  // ground floor shops: glass fronts and a coloured fascia
  if (base && L > 24) {
    ctx.fillStyle = shade(b.accent || '#3d6e8f', .85); faceQuad(ax, ay, ex, ey, 0, 1, base - 5, base); ctx.fill();
    const units = Math.max(1, Math.floor(L / 34));
    for (let k = 0; k < units; k++) {
      const t0 = (k + .08) / units, t1 = (k + .92) / units, lit = hash(s * 11 + k) < .55;
      ctx.fillStyle = lit ? 'rgba(255,214,140,.85)' : '#2a3a44'; faceQuad(ax, ay, ex, ey, t0, t1, 1, base - 7); ctx.fill();
      ctx.strokeStyle = 'rgba(20,20,20,.6)'; ctx.lineWidth = 1; ctx.beginPath(); const mx = (t0 + t1) / 2; ctx.moveTo(ax + ex * mx, ay + ey * mx - 1); ctx.lineTo(ax + ex * mx, ay + ey * mx - base + 7); ctx.stroke();
    }
  }
  // grime at the bottom and a corner shadow
  const g2 = ctx.createLinearGradient(0, ay, 0, ay - 14); g2.addColorStop(0, 'rgba(0,0,0,.18)'); g2.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g2; faceQuad(ax, ay, ex, ey, 0, 1, 0, 14); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax, ay - H); ctx.stroke();
}

function drawRoofV2(b) {
  const p = b.pts, n = p.length / 2, H = b.H, s = b.seed;
  const cx = (b.bb[0] + b.bb[2]) / 2, cy = (b.bb[1] + b.bb[3]) / 2 - H;
  if (b.roofType === 'none') {   // a ruin: just broken wall tops
    ctx.strokeStyle = shade(b.wall, .75); ctx.lineWidth = 3; polyPath(ctx, p, 0, H); ctx.stroke();
    ctx.fillStyle = 'rgba(40,36,30,.6)'; polyPath(ctx, p, 0, H - 3); ctx.fill(); return;
  }
  ctx.fillStyle = b.roof; polyPath(ctx, p, 0, H); ctx.fill();
  let best = 0, ux = 1, uy = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n, ex = p[j * 2] - p[i * 2], ey = p[j * 2 + 1] - p[i * 2 + 1], L = ex * ex + ey * ey; if (L > best) { best = L; ux = ex; uy = ey; } }
  const LL = Math.sqrt(best) || 1; ux /= LL; uy /= LL;
  if (b.roofType === 'hip' || b.roofType === 'gable') {
    const w = Math.min(b.bb[2] - b.bb[0], b.bb[3] - b.bb[1]);
    const half = b.roofType === 'hip' ? Math.max(0, LL / 2 - w * .45) : LL * .5;
    const r1 = { x: cx - ux * half, y: cy - uy * half }, r2 = { x: cx + ux * half, y: cy + uy * half };
    ctx.save(); polyPath(ctx, p, 0, H); ctx.clip();
    // the slope facing away is darker
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.moveTo(cx - ux * 600, cy - uy * 600); ctx.lineTo(cx + ux * 600, cy + uy * 600); ctx.lineTo(cx + ux * 600 + uy * 600 * Math.sign(-ux || 1), cy + uy * 600 - ux * 600 * Math.sign(-ux || 1)); ctx.lineTo(cx - ux * 600 + uy * 600 * Math.sign(-ux || 1), cy - uy * 600 - ux * 600 * Math.sign(-ux || 1)); ctx.fill();
    if (b.metalRoof) { ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 1; for (let k = -40; k <= 40; k++) { ctx.beginPath(); ctx.moveTo(cx + ux * k * 4 - uy * 300, cy + uy * k * 4 + ux * 300); ctx.lineTo(cx + ux * k * 4 + uy * 300, cy + uy * k * 4 - ux * 300); ctx.stroke(); } }
    else { ctx.strokeStyle = 'rgba(60,15,5,.22)'; ctx.lineWidth = 1; for (let k = -24; k <= 24; k++) { ctx.beginPath(); ctx.moveTo(cx - uy * k * 4 - ux * 300, cy + ux * k * 4 - uy * 300); ctx.lineTo(cx - uy * k * 4 + ux * 300, cy + ux * k * 4 + uy * 300); ctx.stroke(); } }
    ctx.restore();
    ctx.strokeStyle = shade(b.roof, .62); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(r1.x, r1.y); ctx.lineTo(r2.x, r2.y); ctx.stroke();
    if (b.roofType === 'hip') { ctx.lineWidth = 1.4; for (let i = 0; i < n; i++) { const x = p[i * 2], y = p[i * 2 + 1] - H, d1 = Math.hypot(x - r1.x, y - r1.y), d2 = Math.hypot(x - r2.x, y - r2.y); if (n > 8 && i % 2) continue; const r = d1 < d2 ? r1 : r2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(r.x, r.y); ctx.stroke(); } }
    if (b.arch === 'house' && hash(s * 21) < .55) { const t = hash(s * 23) - .5, x = cx + ux * LL * t * .6 + 4, y = cy + uy * LL * t * .6; ctx.fillStyle = '#8a7f74'; ctx.fillRect(x - 3, y - 12, 6, 12); ctx.fillStyle = '#5d554d'; ctx.fillRect(x - 4, y - 13, 8, 2); }  // chimney
    if (b.arch === 'house' && hash(s * 25) < .3) { ctx.fillStyle = '#ece9e4'; ctx.beginPath(); ctx.ellipse(cx - 6, cy - 6, 4, 3, -.4, 0, TAU); ctx.fill(); ctx.fillStyle = '#555'; ctx.fillRect(cx - 6.5, cy - 6, 1, 6); }
  } else {
    // flat roof with a parapet
    ctx.strokeStyle = shade(b.roof, 1.25); ctx.lineWidth = 2; polyPath(ctx, p, 0, H); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 1; polyPath(ctx, p, 0, H - 2); ctx.stroke();
    const bw = b.bb[2] - b.bb[0], bh = b.bb[3] - b.bb[1];
    for (const pr of b.roofProps) {
      const x = b.bb[0] + bw * pr.u, y = b.bb[1] + bh * pr.v - H;
      if (pr.t === 'stair') { ctx.fillStyle = shade(b.wall, .85); ctx.fillRect(x - 9, y - 12, 18, 12); ctx.fillStyle = shade(b.roof, .8); ctx.fillRect(x - 10, y - 14, 20, 3); }
      else if (pr.t === 'tank') { for (let i = 0; i < 2; i++) { ctx.fillStyle = pk(['#e9e7e1', '#4f7fae', '#e9e7e1', '#2f4f6f'], hash(s + i)); ctx.fillRect(x + i * 9 - 4, y - 9, 7, 9); ctx.beginPath(); ctx.ellipse(x + i * 9 - .5, y - 9, 3.5, 1.6, 0, 0, TAU); ctx.fill(); } }
      else if (pr.t === 'solar') { ctx.fillStyle = '#2a3a55'; ctx.fillRect(x - 8, y - 7, 16, 7); ctx.strokeStyle = 'rgba(160,190,230,.5)'; ctx.lineWidth = .6; for (let i = -6; i <= 6; i += 4) { ctx.beginPath(); ctx.moveTo(x + i, y - 7); ctx.lineTo(x + i, y); ctx.stroke(); } ctx.fillStyle = '#ddd'; ctx.fillRect(x - 6, y - 11, 12, 4); }
      else if (pr.t === 'dish') { ctx.fillStyle = '#efefeb'; ctx.beginPath(); ctx.ellipse(x, y - 5, 5, 4, -.5, 0, TAU); ctx.fill(); ctx.fillStyle = '#555'; ctx.fillRect(x - .5, y - 5, 1, 5); }
      else if (pr.t === 'ac') { ctx.fillStyle = '#d6d6d2'; ctx.fillRect(x - 5, y - 6, 10, 6); ctx.fillStyle = '#888'; ctx.beginPath(); ctx.arc(x, y - 3, 2, 0, TAU); ctx.fill(); }
      else if (pr.t === 'antenna') { ctx.strokeStyle = '#555'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 22); ctx.moveTo(x - 6, y - 18); ctx.lineTo(x + 6, y - 18); ctx.moveTo(x - 4, y - 13); ctx.lineTo(x + 4, y - 13); ctx.stroke(); }
    }
    if (b.arch === 'hotel' && b.name) { ctx.fillStyle = b.accent || '#3d7fb0'; ctx.font = `700 9px ${FB}`; ctx.textAlign = 'center'; ctx.fillText(b.name.toUpperCase().slice(0, 18), cx, cy - 2); ctx.textAlign = 'left'; }
  }
  // rebar sticking out of the roof, waiting for the next floor
  if (b.rebar) { ctx.strokeStyle = '#5b4a3a'; ctx.lineWidth = 1.3; for (let i = 0; i < n; i++) { const x = p[i * 2], y = p[i * 2 + 1] - H; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(x + k * 2 - 2, y); ctx.lineTo(x + k * 2 - 1.5, y - 10 - k * 2); ctx.stroke(); } } }
}

const _drawBldOld = drawBld;
drawBld = function (b) {
  if (b.style !== 'v2') return _drawBldOld(b);
  const p = b.pts, n = p.length / 2;
  // the longest face that looks at us gets the door
  let fiBest = -1, fiL = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n, ex = p[j * 2] - p[i * 2], ey = p[j * 2 + 1] - p[i * 2 + 1], L = Math.hypot(ex, ey); let ny = -ex / (L || 1); if (b.ccw) ny = -ny; if (ny > .3 && L > fiL) { fiL = L; fiBest = i; } }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, ax = p[i * 2], ay = p[i * 2 + 1], bx = p[j * 2], by = p[j * 2 + 1];
    const ex = bx - ax, ey = by - ay, L = Math.hypot(ex, ey) || 1;
    let nx = ey / L, ny = -ex / L; if (b.ccw) { nx = -nx; ny = -ny; }
    if (ny <= 0.02) continue;
    drawFace(b, ax, ay, bx, by, nx, i === fiBest ? 0 : 1);
  }
  drawRoofV2(b);
  ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 1; polyPath(ctx, p, 0, b.H); ctx.stroke();
};
