#!/usr/bin/env python3
"""Convert OpenStreetMap extracts (.osm from the OSM API) into game maps (maps/<id>.js).

Coordinates are projected to game pixels at SCALE px per metre: x grows east, y grows south.
Map data (c) OpenStreetMap contributors, ODbL.

usage: tools/osm2map.py <osm-dir>
"""
import re, math, json, sys, os, xml.etree.ElementTree as ET

SCALE = 6.0  # pixels per metre — real layout, scaled up so streets and shops fit the (oversized) characters
ROAD_BOOST = 1.25  # roads drawn wider than life so they read clearly at game scale

MAPS = {
    'mitrovica': dict(osm='mitro.osm', name='Mitrovica', bbox=(42.8825, 20.8505, 42.8995, 20.8780),
        anchors={'start': (42.8897, 20.8665), 'boss': (42.8902, 20.8676), 'bridge': (42.8913, 20.8660), 'wedding': (42.8884, 20.8692)},
        noflag_north_of=42.8916,
        landmarks=[('Ura e Ibrit', 42.8913, 20.8660, 'bridge'), ('Isa Boletini', 42.88994, 20.86693, 'statue'), ('Sheshi', 42.8897, 20.8670, 'square'),
                   ('Monumenti i Minatorëve', 42.89584, 20.86014, 'miners'), ('Xhamia Bajram Pasha / Isa Beg', 42.88667, 20.86738, 'label'),
                   ('Aqua Park Mitrovica', 42.88459, 20.85307, 'label'), ('Stadiumi Olimpik Adem Jashari', 42.88852, 20.86154, 'label'),
                   ('Lumi Ibër', 42.8920, 20.8720, 'label'), ('Lumi Sitnicë', 42.8870, 20.8770, 'label'), ('Parku i Qytetit', 42.88929, 20.86369, 'label')]),
    'obiliq': dict(osm='obiliq.osm', name='Obiliq', bbox=(42.6730, 21.0620, 42.6930, 21.0920),
        anchors={'start': (42.6865, 21.0688), 'boss': (42.6770, 21.0835)},
        landmarks=[('Sheshi Xhavit Haziri', 42.68671, 21.06855, 'square'), ('Termocentrali Kosova A', 42.67563, 21.08594, 'label'),
                   ('Stadiumi Agron Rama', 42.69052, 21.07534, 'label'), ('Komuna e Obiliqit', 42.68752, 21.07091, 'label')]),
    'bregu': dict(osm='bregu.osm', name='Bregu i Diellit', bbox=(42.6470, 21.1640, 42.6620, 21.1850),
        anchors={'start': (42.6508, 21.1682), 'boss': (42.6572, 21.1785), 'tribi': (42.65753, 21.17817)},
        landmarks=[('Banesat e Bardha', 42.65753, 21.17817, 'label'), ('Parku Bregu i Diellit', 42.65083, 21.16818, 'label'),
                   ('Qendra Tregtare Bregu i Diellit', 42.65089, 21.16754, 'label'), ('Varrezat e Dëshmorëve', 42.6586, 21.17524, 'label')]),
    'pallati': dict(osm='pallati.osm', name='Prishtina — Pallati i Rinisë', bbox=(42.6575, 21.1525, 42.6650, 21.1650),
        anchors={'start': (42.6603, 21.1585), 'boss': (42.6632, 21.1628), 'statue': (42.66378, 21.16370)},
        landmarks=[('Pallati i Rinisë dhe Sporteve', 42.66104, 21.15724, 'label'), ('NEWBORN', 42.66075, 21.15841, 'newborn'),
                   ('Heroinat', 42.66036, 21.15884, 'label'), ('Skënderbeu', 42.66378, 21.16370, 'skanderbeg'),
                   ('Sheshi Nëna Terezë', 42.66238, 21.16316, 'square'), ('Katedralja Shën Nënë Tereza', 42.65628, 21.15933, 'label')]),
    'shengjin': dict(osm='shengjin.osm', name='Shëngjin', bbox=(41.7960, 19.5800, 41.8170, 19.6135), coast=True,
        anchors={'start': (41.81010, 19.59600), 'boss': (41.80300, 19.59980), 'family': (41.80620, 19.59780)},
        landmarks=[('Shëtitorja Wilson', 41.80847, 19.59697, 'label'), ('Plazhi i Shëngjinit', 41.80250, 19.59950, 'label'),
                   ('Porti i Shëngjinit', 41.81344, 19.58681, 'label'), ('Kisha Katolike', 41.80996, 19.59929, 'label'),
                   ('Liqeni i Kënallës', 41.80233, 19.61183, 'label'), ('Fari', 41.81053, 19.58304, 'label')]),
}

def parse(path):
    root = ET.parse(path).getroot()
    nodes, ways, rels = {}, {}, []
    for e in root:
        t = {c.get('k'): c.get('v') for c in e if c.tag == 'tag'}
        if e.tag == 'node': nodes[e.get('id')] = (float(e.get('lat')), float(e.get('lon')), t)
        elif e.tag == 'way': ways[e.get('id')] = ([c.get('ref') for c in e if c.tag == 'nd'], t)
        elif e.tag == 'relation': rels.append(([(c.get('type'), c.get('ref'), c.get('role')) for c in e if c.tag == 'member'], t))
    return nodes, ways, rels

def simplify(pts, eps):
    if len(pts) < 3: return pts
    def rdp(a, b):
        (x1, y1), (x2, y2) = pts[a], pts[b]; dx, dy = x2 - x1, y2 - y1; L = math.hypot(dx, dy) or 1e-9
        best, bi = -1, -1
        for i in range(a + 1, b):
            d = abs(dy * pts[i][0] - dx * pts[i][1] + x2 * y1 - y2 * x1) / L
            if d > best: best, bi = d, i
        if best > eps: return rdp(a, bi)[:-1] + rdp(bi, b)
        return [pts[a], pts[b]]
    return rdp(0, len(pts) - 1)

def simplify_ring(ring, eps):
    """ring: closed list (first == last). Returns open list of vertices."""
    pts = ring[:-1]
    if len(pts) < 4: return pts
    k = max(range(len(pts)), key=lambda i: (pts[i][0] - pts[0][0]) ** 2 + (pts[i][1] - pts[0][1]) ** 2)
    a = simplify(pts[:k + 1], eps); b = simplify(pts[k:] + [pts[0]], eps)
    return a[:-1] + b[:-1]

def sea_polygon(ways, nodes, P, W, H):
    """OSM coastlines are lines with the sea on their right. Chain them, then close the
    polygon around the outside of the map on the sea side."""
    segs = [list(nd) for nd, t in ways.values() if t.get('natural') == 'coastline']
    chains = []
    while segs:
        c = segs.pop(0); changed = True
        while changed:
            changed = False
            for i, s in enumerate(segs):
                if s[0] == c[-1]: c += s[1:]
                elif s[-1] == c[0]: c = s[:-1] + c
                else: continue
                segs.pop(i); changed = True; break
        chains.append(c)
    c = max(chains, key=len)
    pts = [P(nodes[i][0], nodes[i][1]) for i in c if i in nodes]
    pts = simplify(pts, .5 * SCALE)
    m = 4000; box = [(-m, -m), (W + m, -m), (W + m, H + m), (-m, H + m)]   # clockwise on screen
    def per(p):   # position of a point projected onto the box outline, 0..4
        x, y = p; d = [abs(y + m), abs(x - W - m), abs(y - H - m), abs(x + m)]; k = d.index(min(d))
        return k + [ (x + m) / (W + 2 * m), (y + m) / (H + 2 * m), (W + m - x) / (W + 2 * m), (H + m - y) / (H + 2 * m)][k]
    def close(direction):
        a, b = per(pts[-1]), per(pts[0]); out = list(pts)
        if direction > 0:
            c = math.floor(a) + 1
            while (c - a) % 4 < (b - a) % 4: out.append(box[c % 4]); c += 1
        else:
            c = math.ceil(a) - 1
            while (a - c) % 4 < (a - b) % 4: out.append(box[c % 4]); c -= 1
        return out
    # extend both ends straight out past the map so the closure never cuts through land
    def ext(p, q):
        dx, dy = p[0] - q[0], p[1] - q[1]; L = math.hypot(dx, dy) or 1
        return (p[0] + dx / L * m * 1.5, p[1] + dy / L * m * 1.5)
    pts = [ext(pts[0], pts[1])] + pts + [ext(pts[-1], pts[-2])]
    mid = len(pts) // 2; (x1, y1), (x2, y2) = pts[mid], pts[mid + 1]; L = math.hypot(x2 - x1, y2 - y1) or 1
    test = ((x1 + x2) / 2 - (y2 - y1) / L * 30, (y1 + y2) / 2 + (x2 - x1) / L * 30)   # just to the right of the coast
    def inside(poly, x, y):
        c = False
        for i in range(len(poly)):
            (xi, yi), (xj, yj) = poly[i], poly[i - 1]
            if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi: c = not c
        return c
    for d in (1, -1):
        poly = close(d)
        if inside(poly, *test): return poly
    return close(1)

def join_rings(segs):
    """Join way segments (lists of node ids) into closed rings."""
    segs = [list(s) for s in segs if len(s) > 1]; rings = []
    while segs:
        ring = segs.pop(0)
        changed = True
        while ring[0] != ring[-1] and changed:
            changed = False
            for i, s in enumerate(segs):
                if s[0] == ring[-1]: ring += s[1:]
                elif s[-1] == ring[-1]: ring += s[::-1][1:]
                elif s[-1] == ring[0]: ring = s[:-1] + ring
                elif s[0] == ring[0]: ring = s[::-1][:-1] + ring
                else: continue
                segs.pop(i); changed = True; break
        if ring[0] == ring[-1] and len(ring) > 3: rings.append(ring)
    return rings

LAND = {  # landuse/leisure/natural -> code (drawn in this order)
    'farmland': 1, 'meadow': 1, 'grass': 2, 'village_green': 2, 'recreation_ground': 2, 'park': 3, 'garden': 3,
    'forest': 4, 'wood': 4, 'scrub': 5, 'heath': 5, 'orchard': 6, 'cemetery': 7, 'grave_yard': 7,
    'residential': 8, 'commercial': 9, 'retail': 9, 'industrial': 10, 'railway': 10, 'construction': 11, 'landfill': 11, 'brownfield': 11,
    'parking': 12, 'pitch': 13, 'stadium': 14, 'playground': 15, 'sports_centre': 14, 'military': 10, 'water_park': 16, 'square': 17,
    'beach': 18, 'sand': 18, 'wetland': 19, 'marina': 12,
}
ROADW = {  # highway class -> (code, width metres)
    'motorway': (1, 14), 'trunk': (1, 13), 'primary': (1, 12), 'secondary': (2, 10), 'tertiary': (3, 9),
    'primary_link': (2, 8), 'secondary_link': (2, 8), 'tertiary_link': (3, 7), 'unclassified': (4, 7), 'residential': (4, 7),
    'living_street': (4, 6), 'service': (5, 5), 'pedestrian': (6, 9), 'track': (7, 3.5), 'footway': (8, 3), 'path': (8, 2.5),
    'steps': (8, 3), 'cycleway': (8, 2.5),
}

def build(osmdir, mid, cfg):
    nodes, ways, rels = parse(os.path.join(osmdir, cfg['osm']))
    la0, lo0, la1, lo1 = cfg['bbox']
    mlat = 111320.0; mlon = 111320.0 * math.cos(math.radians((la0 + la1) / 2))
    W = round((lo1 - lo0) * mlon * SCALE); H = round((la1 - la0) * mlat * SCALE)
    def P(lat, lon): return ((lon - lo0) * mlon * SCALE, (la1 - lat) * mlat * SCALE)
    def pts_of(ids): return [P(nodes[i][0], nodes[i][1]) for i in ids if i in nodes]
    def inside(pts, m=200): return any(-m <= x <= W + m and -m <= y <= H + m for x, y in pts)
    def flat(pts): return [round(v) for p in pts for v in p]
    def area(pts): return sum(pts[i][0] * pts[i - 1][1] - pts[i - 1][0] * pts[i][1] for i in range(len(pts))) / 2
    def cen(pts): return (sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts))
    out = dict(id=mid, name=cfg['name'], w=W, h=H, scale=SCALE, bld=[], land=[], water=[], rivers=[], roads=[], rail=[], trees=[], pois=[], places=[], anchors={})
    # multipolygons: buildings / water / landuse
    relpolys = []
    for mem, t in rels:
        if t.get('type') != 'multipolygon': continue
        outers = [ways[r][0] for (ty, r, role) in mem if ty == 'way' and role in ('outer', '') and r in ways]
        for ring in join_rings(outers): relpolys.append((ring, t))
    allpolys = [(nd, t) for nd, t in ways.values() if len(nd) > 3 and nd[0] == nd[-1]] + relpolys
    for nd, t in allpolys:
        pts = pts_of(nd)
        if len(pts) < 4 or not inside(pts): continue
        pts = simplify_ring(pts, .35 * SCALE)
        if len(pts) < 3: continue
        if 'building' in t or 'building:part' in t:
            if t.get('building') in ('roof', 'construction') and 'building:levels' not in t: kind = 9
            b = t.get('building', 'yes')
            kind = {'apartments': 1, 'residential': 1, 'dormitory': 1, 'hotel': 1, 'commercial': 2, 'retail': 2, 'office': 2, 'supermarket': 2,
                    'industrial': 3, 'warehouse': 3, 'mosque': 4, 'church': 5, 'cathedral': 5, 'school': 6, 'university': 6, 'public': 6,
                    'government': 6, 'hospital': 6, 'train_station': 6, 'sports_centre': 6, 'garage': 7, 'garages': 7, 'shed': 7, 'kiosk': 7,
                    'roof': 9, 'construction': 9, 'house': 0, 'detached': 0, 'semidetached_house': 0}.get(b, 0)
            if t.get('amenity') == 'place_of_worship': kind = 4 if t.get('religion') == 'muslim' else 5
            lv = t.get('building:levels')
            try: lv = float(lv.split(';')[0]) if lv else None
            except ValueError: lv = None
            hgt = t.get('height')
            try: hm = float(hgt.replace('m', '').strip()) if hgt else None
            except ValueError: hm = None
            a = abs(area(pts)) / SCALE / SCALE
            if lv is None: lv = {1: 5 if a > 250 else 4, 2: 3, 3: 2, 4: 2, 5: 2, 6: 3, 7: 1, 9: 1}.get(kind, 2 if a > 60 else 1)
            if hm and hm > 0: lv = hm / 3
            name = t.get('name', '')
            flags = 0
            if cfg.get('noflag_north_of') is None or cen(pts)[1] > P(cfg['noflag_north_of'], lo0)[1]: flags |= 1   # may fly an Albanian flag
            if name: flags |= 2
            # extra detail for how the building looks: OSM building type, colours, roof shape, material, use
            ext = []
            for k, key in (('b', 'building'), ('c', 'building:colour'), ('rc', 'roof:colour'), ('rs', 'roof:shape'), ('m', 'building:material'), ('rm', 'roof:material')):
                v = t.get(key)
                if v and v != 'yes': ext.append(k + '=' + v.split(';')[0].strip()[:20])
            use = t.get('tourism') or t.get('amenity') or t.get('shop') or t.get('office')
            if use: ext.append('u=' + use[:16])
            if 'building:part' in t: ext.append('part=1')
            if t.get('building:levels') or t.get('height'): ext.append('L=1')   # real level count, not a guess
            out['bld'].append([kind, round(lv, 1), flags, flat(pts), name[:32], ';'.join(ext)])
            continue
        if t.get('natural') == 'water' or t.get('leisure') == 'swimming_pool' or t.get('water') or t.get('landuse') in ('reservoir', 'basin'):
            out['water'].append([1 if t.get('leisure') == 'swimming_pool' else 0, flat(pts)]); continue
        code = None
        for k in ('leisure', 'landuse', 'natural', 'amenity', 'place'):
            v = t.get(k)
            if v in LAND: code = LAND[v]; break
        if t.get('highway') == 'pedestrian' and t.get('area') == 'yes': code = 17
        if code: out['land'].append([code, flat(pts)])
        if t.get('man_made') in ('cooling_tower',) or (t.get('man_made') == 'chimney'):
            c = cen(pts); out['pois'].append(['chimney' if t.get('man_made') == 'chimney' else 'cooling', round(c[0]), round(c[1]), float((t.get('height') or '120').split()[0]), ''])
    if cfg.get('coast'): out['water'].insert(0, [2, flat(sea_polygon(ways, nodes, P, W, H))])
    out['land'].sort(key=lambda l: l[0])
    # lines: roads, rivers, rail
    for nd, t in ways.values():
        if len(nd) < 2: continue
        pts = pts_of(nd)
        if len(pts) < 2 or not inside(pts): continue
        pts = simplify(pts, .3 * SCALE)
        hw = t.get('highway')
        if hw in ROADW and t.get('area') != 'yes':
            code, wm = ROADW[hw]
            br = 1 if t.get('bridge') in ('yes', 'viaduct') else 0
            out['roads'].append([code, round(wm * SCALE * (ROAD_BOOST if code <= 6 else 1.15)), br, flat(pts), t.get('name', '')])
        ww = t.get('waterway')
        if ww in ('river', 'stream', 'canal', 'ditch', 'drain'):
            wm = {'river': 30, 'canal': 6, 'stream': 4, 'ditch': 2.5, 'drain': 2}[ww]
            nm = t.get('name', '')
            if ww == 'river' and ('Sitn' in nm): wm = 26
            out['rivers'].append([round(wm * SCALE), flat(pts), nm])
        if t.get('railway') in ('rail', 'light_rail') and 'service' not in t: out['rail'].append(flat(pts))
    out['roads'].sort(key=lambda r: -r[0])   # small roads first, big on top
    for i, (la, lo, t) in nodes.items():
        x, y = P(la, lo)
        if not (0 <= x <= W and 0 <= y <= H): continue
        if t.get('natural') == 'tree': out['trees'].append([round(x), round(y)])
        if t.get('man_made') == 'chimney': out['pois'].append(['chimney', round(x), round(y), float((t.get('height') or '100').split()[0]), t.get('name', '')])
        if t.get('historic') in ('memorial', 'monument') and t.get('name'): out['pois'].append(['memorial', round(x), round(y), 0, t['name']])
        if t.get('place') in ('suburb', 'neighbourhood', 'quarter', 'square', 'town', 'village') and t.get('name'): out['places'].append([t['name'], round(x), round(y), t['place']])
    # named shops, restaurants, cafés, banks... (nodes and building outlines)
    SHOPCAT = {'restaurant': 'food', 'fast_food': 'food', 'food_court': 'food', 'cafe': 'cafe', 'bar': 'cafe', 'pub': 'cafe', 'ice_cream': 'cafe', 'bank': 'bank', 'atm': 'bank',
               'pharmacy': 'pharmacy', 'chemist': 'pharmacy', 'bakery': 'bakery', 'confectionery': 'bakery', 'pastry': 'bakery', 'clothes': 'clothes', 'boutique': 'clothes', 'shoes': 'shoes',
               'fashion': 'clothes', 'jewelry': 'jewelry', 'mobile_phone': 'phone', 'electronics': 'phone', 'computer': 'phone', 'supermarket': 'market', 'convenience': 'market',
               'marketplace': 'market', 'kiosk': 'market', 'greengrocer': 'market', 'butcher': 'market', 'hairdresser': 'hair', 'beauty': 'hair', 'fuel': 'fuel', 'mall': 'market', 'shopping_centre': 'market'}
    shops, seen = [], set()
    def addshop(t, x, y):
        nm = t.get('name', '').strip()
        cat = SHOPCAT.get(t.get('amenity')) or SHOPCAT.get(t.get('shop')) or ('shop' if 'shop' in t else None)
        if not nm or not cat or not (0 <= x <= W and 0 <= y <= H): return
        key = (nm.lower(), round(x / 60), round(y / 60))
        if key in seen: return
        seen.add(key); shops.append([cat, round(x), round(y), nm[:28]])
    for i, (la, lo, t) in nodes.items(): addshop(t, *P(la, lo))
    for nd, t in ways.values():
        if len(nd) > 2 and t.get('name'): pts = pts_of(nd); c = cen(pts) if pts else None; c and addshop(t, *c)
    out['shops'] = shops
    # named sights worth discovering
    sights = []
    def addsight(t, x, y):
        nm = t.get('name', '').strip()
        if not nm or not (0 <= x <= W and 0 <= y <= H): return
        kind = None
        if t.get('historic'): kind = 'historic'
        elif t.get('tourism') in ('museum', 'attraction', 'artwork', 'hotel', 'gallery'): kind = t['tourism']
        elif t.get('amenity') in ('townhall', 'library', 'place_of_worship', 'university', 'theatre', 'arts_centre', 'community_centre', 'hospital', 'college'): kind = t['amenity']
        elif t.get('railway') == 'station' or t.get('building') == 'train_station': kind = 'station'
        elif t.get('leisure') in ('stadium', 'park', 'water_park', 'sports_centre'): kind = t['leisure']
        elif t.get('place') == 'square': kind = 'square'
        elif t.get('shop') == 'mall' or t.get('building') in ('commercial', 'retail', 'office', 'public', 'civic') and len(nm) > 4: kind = 'building'
        if not kind: return
        if t.get('amenity') == 'prison' or re.search(r'prison|deportation|asylum', nm, re.I): return
        if any(abs(s[1] - x) < 90 and abs(s[2] - y) < 90 for s in sights): return
        sights.append([kind, round(x), round(y), nm[:40]])
    for i, (la, lo, t) in nodes.items(): addsight(t, *P(la, lo))
    for nd, t in ways.values():
        if len(nd) > 2 and t.get('name'): pts = pts_of(nd); c = cen(pts) if pts else None; c and addsight(t, *c)
    out['sights'] = sights
    for nm, la, lo, kind in cfg['landmarks']:
        x, y = P(la, lo); out['pois'].append(['landmark:' + kind, round(x), round(y), 0, nm])
    for k, (la, lo) in cfg['anchors'].items():
        x, y = P(la, lo); out['anchors'][k] = [round(x), round(y)]
    js = 'window.MAPS=window.MAPS||{};MAPS[%s]=%s;\n' % (json.dumps(mid), json.dumps(out, ensure_ascii=False, separators=(',', ':')))
    os.makedirs('maps', exist_ok=True)
    open(f'maps/{mid}.js', 'w', encoding='utf-8').write('// Map data (c) OpenStreetMap contributors, ODbL — generated by tools/osm2map.py\n' + js)
    print(mid, f'{W}x{H}px', {k: len(v) for k, v in out.items() if isinstance(v, list)}, f'{len(js) // 1024} KB')

if __name__ == '__main__':
    d = sys.argv[1] if len(sys.argv) > 1 else '.'
    for mid, cfg in MAPS.items(): build(d, mid, cfg)
