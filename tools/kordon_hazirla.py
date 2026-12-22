"""Alsancak İskelesi - Pasaport - Konak arası Kordon (sahil ve sahil yolu) verisini hazırlar.

Kaynak: OpenStreetMap (tools/kordon_raw.json, tools/kordon_raw2.json; Overpass ile indirildi).
Çıktı : data/kordon_osm.js, oyunun Alsancak yerel çerçevesinde (u, v) metre:
        u = Kordon boyunca (Konak yönü -u), v = içeri (deniz -v). Dünya: (AX + u, AZ + v).
Çerçeve: Alsancak Vapur İskelesi = (0, 0); Alsancak→Konak iskelesi kirişi -u eksenine oturur.
Oyundaki Alsancak meydanı (|u| < 108) düz bir kıyıya sahip; birleşme yerinde kıyıyı v = 0'a
yumuşakça çekeriz (u = -108'den -900'e kadar sönen kaydırma).
Veri © OpenStreetMap katkıcıları, ODbL.

Kullanım:  py tools/kordon_hazirla.py
"""
import json, math, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = [os.path.join(ROOT, 'tools', f) for f in ('kordon_raw.json', 'kordon_raw2.json')]
OUT = os.path.join(ROOT, 'data', 'kordon_osm.js')

LAT0, LON0 = 38.43898, 27.14071          # Alsancak Vapur İskelesi
KONAK = (38.41878, 27.12513)             # Konak Vapur İskelesi
PHI = math.radians(LAT0)
M_LAT = 111132.954 - 559.822 * math.cos(2 * PHI) + 1.175 * math.cos(4 * PHI)
M_LON = 111412.84 * math.cos(PHI) - 93.5 * math.cos(3 * PHI)
START_U, END_U, BLEND_U = -107.0, -2780.0, -900.0


def raw_xy(lat, lon):
    return ((lon - LON0) * M_LON, -(lat - LAT0) * M_LAT)


kx, kz = raw_xy(*KONAK)
TH = math.pi - math.atan2(kz, kx)        # kiriş -> -u
C, S = math.cos(TH), math.sin(TH)


def rot(x, z):
    return (x * C - z * S, x * S + z * C)


elements = []
for f in RAW:
    elements += json.load(open(f, encoding='utf8'))['elements']
seen = set()
els = []
for e in elements:
    k = (e['type'], e['id'])
    if k not in seen:
        seen.add(k); els.append(e)


def geom(e):
    if 'geometry' in e:
        return [rot(*raw_xy(p['lat'], p['lon'])) for p in e['geometry']]
    return [rot(*raw_xy(e['lat'], e['lon']))]


# ---- kıyı zinciri (Alsancak'ın kuzeyinden Konak'ın güneyine)
segs = [geom(e) for e in els if e.get('tags', {}).get('natural') == 'coastline']
chain = segs.pop(0)
while segs:
    for i, s in enumerate(segs):
        if math.dist(s[0], chain[-1]) < 1: chain += s[1:]; segs.pop(i); break
        if math.dist(s[-1], chain[0]) < 1: chain = s[:-1] + chain; segs.pop(i); break
    else:
        break
# Yön: Konak'a doğru u azalır.
if chain[0][0] < chain[-1][0]:
    chain.reverse()


def at_u(poly, u):
    for a, b in zip(poly, poly[1:]):
        if (a[0] - u) * (b[0] - u) <= 0 and a[0] != b[0]:
            t = (u - a[0]) / (b[0] - a[0])
            return a[1] + t * (b[1] - a[1])
    return None


v0 = at_u(chain, START_U)


def smooth01(t):
    t = max(0.0, min(1.0, t)); return t * t * (3 - 2 * t)


def warp(p):
    u, v = p
    w = smooth01((u - BLEND_U) / (START_U - BLEND_U))
    return (round(u, 2), round(v - v0 * w, 2))


chain = [warp(p) for p in chain]


def resample(poly, step):
    out = [poly[0]]
    acc = 0.0
    for a, b in zip(poly, poly[1:]):
        L = math.dist(a, b)
        while acc + L >= step:
            t = (step - acc) / L
            a = (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
            out.append(a); L = math.dist(a, b); acc = 0.0
        acc += L
    out.append(poly[-1])
    return out


# Kordon parçasını kes: START_U'dan END_U'ya.
cut = []
for a, b in zip(chain, chain[1:]):
    if a[0] > START_U >= b[0]:
        t = (START_U - a[0]) / (b[0] - a[0]); cut.append((START_U, a[1] + t * (b[1] - a[1])))
    if START_U >= b[0] >= END_U and cut:
        cut.append(b)
    if b[0] < END_U <= a[0] and cut:
        t = (END_U - a[0]) / (b[0] - a[0]); cut.append((END_U, a[1] + t * (b[1] - a[1]))); break
coast = resample(cut, 6.0)
# Hafif yumuşatma (OSM kıyısındaki 1-2 m'lik kırıkları al).
sm = [coast[0]]
for i in range(1, len(coast) - 1):
    sm.append(tuple((coast[i - 1][k] + 2 * coast[i][k] + coast[i + 1][k]) / 4 for k in (0, 1)))
sm.append(coast[-1])
coast = sm


# ---- Kordon taban çizgisi: iskele çıkıntılarını yok sayan, yumuşatılmış ana kıyı.
# Her u için kıyının en içteki (en büyük v) kesişimi alınır; çıkıntıların dış kenarları elenir.
STEP = 6.0
base_u = [START_U - STEP * k for k in range(int((START_U - END_U) / STEP) + 1)]


def crossings(u):
    out = []
    for a, b in zip(coast, coast[1:]):
        if (a[0] - u) * (b[0] - u) <= 0 and a[0] != b[0]:
            out.append(a[1] + (u - a[0]) / (b[0] - a[0]) * (b[1] - a[1]))
    return out


base_v = []
for u in base_u:
    cs = crossings(u)
    base_v.append(max(cs) if cs else (base_v[-1] if base_v else 0.0))


def smooth(arr, r, n=3):
    for _ in range(n):
        arr = [sum(arr[max(0, i - r):i + r + 1]) / len(arr[max(0, i - r):i + r + 1]) for i in range(len(arr))]
    return arr


base_v = smooth(base_v, 5)
base_v[0] = 0.0
base = list(zip(base_u, base_v))


def bnormal(i):
    a = base[max(0, i - 1)]; b = base[min(len(base) - 1, i + 1)]
    tx, tz = b[0] - a[0], b[1] - a[1]; L = math.hypot(tx, tz) or 1
    return (tz / L, -tx / L)               # içeri (+v)


def seg_hit(p, n, a, b, maxd=160):
    ex, ez = b[0] - a[0], b[1] - a[1]
    den = n[0] * ez - n[1] * ex
    if abs(den) < 1e-9: return None
    wx, wz = a[0] - p[0], a[1] - p[1]
    t = (wx * ez - wz * ex) / den
    s = (wx * n[1] - wz * n[0]) / den
    if 0 <= s <= 1 and -40 < t < maxd: return t
    return None


ROADS = []
for e in els:
    t = e.get('tags', {})
    if t.get('highway') in ('primary', 'secondary', 'tertiary', 'residential') and t.get('name') in ('Atatürk Caddesi', 'Mustafa Kemal Sahil Bulvarı'):
        ROADS.append([warp(p) for p in geom(e)])

road = []
for i, p in enumerate(base):
    n = (0.0, 1.0); best = None   # doğrudan içeri: kıyı kırıklarında yol katlanmasın
    for poly in ROADS:
        for a, b in zip(poly, poly[1:]):
            h = seg_hit(p, n, a, b)
            if h is not None and h > 14 and (best is None or h < best): best = h
    road.append(best)
known = [i for i, d in enumerate(road) if d is not None]
for i in range(len(road)):
    if road[i] is None:
        lo = max([k for k in known if k < i], default=None); hi = min([k for k in known if k > i], default=None)
        road[i] = road[hi] if lo is None else road[lo] if hi is None else road[lo] + (road[hi] - road[lo]) * (i - lo) / (hi - lo)
road = smooth(road, 6)
road = [max(24.0, min(90.0, d)) for d in road]
# Yol ekseninin v'si: taban + mesafe, ayrıca yumuşatılır (çıkıntı köklerinde basamak kalmasın).
roadv = smooth([b[1] + d for b, d in zip(base, road)], 8)
for i, p in enumerate(base):   # başta oyundaki Alsancak yoluna (v = 46) bağla
    w = smooth01((p[0] - (START_U - 150)) / 150)
    roadv[i] = roadv[i] * (1 - w) + 46.0 * w
road = [rv - b[1] for rv, b in zip(roadv, base)]

# Kıyı, yolun deniz kenarına GAP metreden fazla yaklaşmasın: Konak Pier'in doğusundaki dar
# koy yolun bordürüne değiyordu (yol ile deniz birleşiyordu). Koy doldurulur, taban yeniden hesaplanır.
GAP = 10.0


def roadv_at(u):
    i = min(len(base_u) - 2, max(0, int((START_U - u) / STEP)))
    t = (START_U - u) / STEP - i
    return roadv[i] + (roadv[i + 1] - roadv[i]) * max(0.0, min(1.0, t))


coast = [(u, min(v, roadv_at(u) - 4.5 - GAP)) for u, v in coast]
base_v = []
for u in base_u:
    cs = crossings(u)
    base_v.append(max(cs) if cs else (base_v[-1] if base_v else 0.0))
base_v = smooth(base_v, 5)
base_v[0] = 0.0
base = list(zip(base_u, base_v))
road = [rv - b[1] for rv, b in zip(roadv, base)]

LAND = coast + [(END_U, 700.0), (START_U, 700.0)]


def pip(x, z, poly):
    ins = False; j = len(poly) - 1
    for i in range(len(poly)):
        xi, zi = poly[i]; xj, zj = poly[j]
        if (zi > z) != (zj > z) and x < (xj - xi) * (z - zi) / (zj - zi + 1e-12) + xi: ins = not ins
        j = i
    return ins


def in_strip(p, margin=4.0):
    if not (END_U + 5 < p[0] < START_U - 3) or not pip(p[0], p[1], LAND): return False
    i = max(0, min(len(base) - 1, round((START_U - p[0]) / STEP)))
    return p[1] - base[i][1] < road[i] - margin

def tags(e): return e.get('tags', {})


grass, walks, cycles, squares, palms = [], [], [], [], []
piers, breakwaters, monuments, ship = [], [], [], None
for e in els:
    t = tags(e)
    if e['type'] == 'way':
        g = [warp(p) for p in geom(e)]
        if t.get('landuse') == 'grass' and len(g) > 3 and all(in_strip(p, 2) for p in g):
            grass.append(g[:-1] if g[0] == g[-1] else g)
        elif t.get('highway') in ('pedestrian', 'footway', 'cycleway'):
            inside = [p for p in g if in_strip(p, 3)]
            if len(inside) >= 2 and len(inside) >= len(g) * .8:
                (cycles if t['highway'] == 'cycleway' else walks).append({'w': 5.0 if t['highway'] == 'pedestrian' else 2.6, 'p': [p for p in g if in_strip(p, 3)]})
        elif t.get('place') == 'square' and t.get('name') in ('Cumhuriyet Meydanı', 'Gündoğdu Meydanı'):
            squares.append({'name': t['name'], 'p': g[:-1]})
        elif t.get('man_made') == 'breakwater':
            breakwaters.append(g)
        elif t.get('name') == 'Konak Vapur İskelesi' or t.get('building') == 'transportation' or t.get('name') == 'Konak Pier':
            name = {'transportation': 'Pasaport İskelesi'}.get(t.get('building'), t.get('name'))
            piers.append({'name': name, 'p': g[:-1]})
        elif t.get('name') == 'Bergama Vapuru':
            ship = g[:-1]
    elif e['type'] == 'node':
        p = warp(geom(e)[0])
        if t.get('natural') == 'tree' and in_strip(p, 3):
            palms.append(p)
        elif t.get('name') == 'Atatürk Anıtı' or (t.get('man_made') == 'obelisk'):
            monuments.append({'name': t.get('name', 'Dikilitaş'), 'kind': 'obelisk' if t.get('man_made') == 'obelisk' else 'ataturk', 'p': p})

R = lambda p: [round(p[0], 1), round(p[1], 1)]
data = {
    'coast': [R(p) for p in coast],
    'base': [R(p) for p in base],
    'road': [round(d, 1) for d in roadv],
    'grass': [[R(p) for p in g] for g in grass],
    'walks': [{'w': w['w'], 'p': [R(p) for p in w['p']]} for w in walks],
    'cycles': [{'w': w['w'], 'p': [R(p) for p in w['p']]} for w in cycles],
    'squares': [{'name': s['name'], 'p': [R(p) for p in s['p']]} for s in squares],
    'palms': [R(p) for p in palms],
    'piers': [{'name': s['name'], 'p': [R(p) for p in s['p']]} for s in piers],
    'ship': [R(p) for p in ship] if ship else None,
    'breakwaters': [[R(p) for p in b] for b in breakwaters],
    'monuments': [{'name': m['name'], 'kind': m['kind'], 'p': R(m['p'])} for m in monuments],
}
with open(OUT, 'w', encoding='utf8') as f:
    f.write('// tools/kordon_hazirla.py üretir. Veri © OpenStreetMap katkıcıları (ODbL).\n')
    f.write('// Alsancak yerel çerçevesi: u Kordon boyunca (Konak -u), v içeri (deniz -v).\n')
    f.write('export const KORDON = ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('kıyı', len(coast), 'yol', min(road), max(road), 'çim', len(grass), 'yürüyüş', len(walks), 'bisiklet', len(cycles),
      'meydan', len(squares), 'palmiye', len(palms), 'iskele', [p['name'] for p in piers], 'gemi', bool(ship),
      'dalgakıran', len(breakwaters), 'anıt', [m['name'] for m in monuments], 'v0', round(v0, 1), 'teta', round(math.degrees(TH), 1))
