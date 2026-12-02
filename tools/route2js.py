#!/usr/bin/env python3
"""Build maps/route.js: the real road from Mitrovica to Shëngjin for the road trip.

Inputs (in one folder):
  route.json    OSRM route, Mitrovica -> Shëngjin, geometries=geojson, steps=true
                https://router.project-osrm.org/route/v1/driving/20.8672,42.8880;19.5934,41.8154?overview=full&geometries=geojson&steps=true
  kukes.osm     OSM API extract around Kukës (rivers, Lake Fierza, A1 bridges)   bbox=20.36,42.04,20.48,42.12
  kal.osm       OSM API extract around Kalimash (Thirrë tunnel, A1 toll)          bbox=20.15,41.98,20.32,42.05
  shengjin.osm  OSM API extract of Shëngjin (coastline)                            bbox=19.578,41.796,19.612,41.826
Route data (c) OpenStreetMap contributors, ODbL; routing by OSRM.
"""
import json, math, os, sys, xml.etree.ElementTree as ET

def load_osm(path):
    r = ET.parse(path).getroot()
    N = {n.get('id'): (float(n.get('lat')), float(n.get('lon'))) for n in r.findall('node')}
    W = {}
    for w in r.findall('way'):
        W[w.get('id')] = ([n.get('ref') for n in w.findall('nd')], {k.get('k'): k.get('v') for k in w.findall('tag')})
    R = [([(m.get('type'), m.get('ref'), m.get('role')) for m in rel.findall('member')], {k.get('k'): k.get('v') for k in rel.findall('tag')}) for rel in r.findall('relation')]
    nodes = {n.get('id'): {k.get('k'): k.get('v') for k in n.findall('tag')} for n in r.findall('node') if n.find('tag') is not None}
    return N, W, R, nodes

def rdp(pts, eps):
    if len(pts) < 3: return pts
    keep = [False] * len(pts); keep[0] = keep[-1] = True; stack = [(0, len(pts) - 1)]
    while stack:
        a, b = stack.pop(); (x1, y1), (x2, y2) = pts[a], pts[b]; dx, dy = x2 - x1, y2 - y1; L = math.hypot(dx, dy) or 1e-9
        best, bi = -1, -1
        for i in range(a + 1, b):
            d = abs(dy * pts[i][0] - dx * pts[i][1] + x2 * y1 - y2 * x1) / L
            if d > best: best, bi = d, i
        if best > eps: keep[bi] = True; stack += [(a, bi), (bi, b)]
    return [p for p, k in zip(pts, keep) if k]

def main(d):
    r = json.load(open(os.path.join(d, 'route.json')))['routes'][0]
    C = r['geometry']['coordinates']                       # [lon, lat]
    lat0 = sum(c[1] for c in C) / len(C); lon0, latS = C[0][0], C[0][1]
    mx = 111320 * math.cos(math.radians(lat0)); my = 111320
    P = lambda lat, lon: ((lon - lon0) * mx, (latS - lat) * my)     # metres east / south of Mitrovica
    full = [P(c[1], c[0]) for c in C]
    cum = [0.0]
    for i in range(1, len(full)): cum.append(cum[-1] + math.hypot(full[i][0] - full[i - 1][0], full[i][1] - full[i - 1][1]))
    def km_at(lat, lon):
        x, y = P(lat, lon); i = min(range(len(full)), key=lambda i: (full[i][0] - x) ** 2 + (full[i][1] - y) ** 2)
        return round(cum[i] / 1000, 2), math.hypot(full[i][0] - x, full[i][1] - y)
    pts = rdp(full, 4.0)
    out = {'total': round(cum[-1] / 1000, 2), 'pts': [round(v, 1) for p in pts for v in p]}

    # road class along the way, from the OSRM steps
    segs, d0 = [], 0.0
    for s in r['legs'][0]['steps']:
        ref = (s.get('ref') or '').split(';')[0].strip(); nm = s.get('name') or ''
        segs.append([round(d0 / 1000, 2), ref, nm]); d0 += s['distance']
    roads = []
    for km, ref, nm in segs:
        kind = 'motorway' if ref in ('R 7', 'A1') else 'town' if km < 7 or km > 236 else 'road'
        label = ref or nm
        if roads and roads[-1][1] == kind and roads[-1][2] == label: continue
        roads.append([km, kind, label])
    out['roads'] = roads

    towns = [('Mitrovicë', 42.8914, 20.8655, 'XK'), ('Skënderaj', 42.7466, 20.7886, 'XK'), ('Drenas', 42.6253, 20.8925, 'XK'), ('Malishevë', 42.4828, 20.7457, 'XK'),
             ('Suharekë', 42.3586, 20.8250, 'XK'), ('Prizren', 42.2139, 20.7397, 'XK'), ('Vërmicë', 42.1567, 20.5468, 'XK'), ('Morinë', 42.1530, 20.5440, 'AL'),
             ('Kukës', 42.0769, 20.4219, 'AL'), ('Kalimash', 42.0333, 20.2833, 'AL'), ('Rrëshen', 41.7667, 19.8833, 'AL'), ('Milot', 41.6836, 19.7158, 'AL'),
             ('Lezhë', 41.7836, 19.6436, 'AL'), ('Shëngjin', 41.8135, 19.5935, 'AL')]
    out['towns'] = [[n, km_at(la, lo)[0], c] for n, la, lo, c in towns]

    # Kalimash: the Thirrë tunnel and the A1 toll booth (from OSM)
    N, W, R, nodes = load_osm(os.path.join(d, 'kal.osm'))
    tun = [w for w in W.values() if w[1].get('tunnel') == 'yes' and w[1].get('highway') == 'motorway']
    a = [km_at(*N[w[0][0]])[0] for w in tun] + [km_at(*N[w[0][-1]])[0] for w in tun]
    out['tunnel'] = [min(a), max(a), tun[0][1].get('name', 'Tuneli')]
    tolls = [(i, t) for i, t in nodes.items() if t.get('barrier') == 'toll_booth']
    out['toll'] = [km_at(*N[tolls[0][0]])[0], 'Pika e pagesës · A1', 5] if tolls else None
    out['border'] = [km_at(42.1567, 20.5468)[0], km_at(42.1530, 20.5440)[0]]

    # Kukës: the Drin rivers, Lake Fierza and the A1 bridges
    N, W, R, nodes = load_osm(os.path.join(d, 'kukes.osm'))
    water = []
    def ring(ids):
        p = [P(*N[i]) for i in ids if i in N]
        if len(p) < 4: return None
        if p[0] == p[-1]: p = p[:-1]
        # a closed ring collapses under plain RDP: split it at the point farthest from the start
        k = max(range(len(p)), key=lambda i: (p[i][0] - p[0][0]) ** 2 + (p[i][1] - p[0][1]) ** 2)
        q = rdp(p[:k + 1], 12)[:-1] + rdp(p[k:] + [p[0]], 12)[:-1]
        return [round(v, 1) for pt in q for v in pt] if len(q) > 2 else None
    for ids, t in W.values():
        if t.get('natural') == 'water' and len(ids) > 3 and ids[0] == ids[-1]:
            g = ring(ids)
            if g: water.append(g)
    for mem, t in R:
        if t.get('natural') == 'water' or t.get('water') == 'reservoir':
            segs = [list(W[ref][0]) for ty, ref, role in mem if ty == 'way' and ref in W and role in ('outer', '')]
            # the lake's outline is split over many ways: chain them into closed rings
            while segs:
                c = segs.pop(0); changed = True
                while c[0] != c[-1] and changed:
                    changed = False
                    for i, s in enumerate(segs):
                        if s[0] == c[-1]: c += s[1:]
                        elif s[-1] == c[-1]: c += s[::-1][1:]
                        elif s[-1] == c[0]: c = s[:-1] + c
                        elif s[0] == c[0]: c = s[::-1][:-1] + c
                        else: continue
                        segs.pop(i); changed = True; break
                pts_in = [i for i in c if i in N]
                if len(pts_in) > 3:
                    g = ring(pts_in + [pts_in[0]])
                    if g: water.append(g)
    bridges = []
    for ids, t in W.values():
        if t.get('highway') == 'motorway' and t.get('bridge') in ('yes', 'viaduct') and len(ids) > 1 and ids[0] in N and ids[-1] in N:
            k1, e1 = km_at(*N[ids[0]]); k2, e2 = km_at(*N[ids[-1]])
            if e1 < 60 and e2 < 60 and abs(k2 - k1) > .03: bridges.append([min(k1, k2), max(k1, k2), t.get('name', '')])
    bridges.sort(); merged = []
    for b in bridges:
        if merged and b[0] <= merged[-1][1] + .02: merged[-1][1] = max(merged[-1][1], b[1]); merged[-1][2] = merged[-1][2] or b[2]
        else: merged.append(b)
    out['bridges'] = merged
    out['water'] = water

    # Shëngjin: the coast, with the sea on its right
    N, W, R, nodes = load_osm(os.path.join(d, 'shengjin.osm'))
    coast = [w for w in W.values() if w[1].get('natural') == 'coastline']
    chain = []
    for ids, t in sorted(coast, key=lambda w: -len(w[0])):
        if not chain: chain = list(ids)
        elif ids[0] == chain[-1]: chain += ids[1:]
        elif ids[-1] == chain[0]: chain = ids[:-1] + chain
    cp = rdp([P(*N[i]) for i in chain if i in N], 8)
    out['coast'] = [round(v, 1) for q in cp for v in q]
    js = '// Road data (c) OpenStreetMap contributors, ODbL; route by OSRM — generated by tools/route2js.py\nwindow.ROUTE=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n'
    open('maps/route.js', 'w', encoding='utf-8').write(js)
    print('route', out['total'], 'km', len(pts), 'points', len(water), 'water', len(merged), 'bridges', 'tunnel', out['tunnel'], 'toll', out['toll'], 'border', out['border'], f'{len(js) // 1024} KB')
    print('roads', roads)

if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else '.')
