# -*- coding: utf-8 -*-
"""Karataş / Tarihi Asansör bölgesi: OSM + SRTM -> data/asansor_osm.js

Girdi:  tools/asansor_raw.json  (Overpass, bbox 38.4030,27.1060,38.4200,27.1290)
        tools/asansor_dem.json  (opentopodata srtm30m, 26x26 ızgara aynı bbox)
Çıktı:  data/asansor_osm.js     (Kordon ile aynı yerel çerçeve: dünya = (AX+u, AZ+v))

Projeksiyon kordon_hazirla.py ile aynıdır: Alsancak İskelesi orijin, Alsancak→Konak
kirişi -u yönüne döndürülür; u < -900'de v 65.9 m kaydırılır (kordon çarpıtması).
Bölge Kordon'un bittiği yerden (u = -2785) batıya, kıyı çizgisinin kara tarafıdır.
"""
import json, math, os

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, 'asansor_raw.json')
DEM = os.path.join(HERE, 'asansor_dem.json')
OUT = os.path.join(HERE, '..', 'data', 'asansor_osm.js')

LAT0, LON0 = 38.43898, 27.14071
KONAK = (38.41878, 27.12513)
PHI = math.radians(LAT0)
M_LAT = 111132.954 - 559.822 * math.cos(2 * PHI) + 1.175 * math.cos(4 * PHI)
M_LON = 111412.84 * math.cos(PHI) - 93.5 * math.cos(3 * PHI)
SHIFT = 65.9
EAST_U = -2785.0          # Kordon burada biter
BBOX = (38.4030, 27.1060, 38.4200, 27.1290)


def raw_xy(lat, lon):
    return ((lon - LON0) * M_LON, -(lat - LAT0) * M_LAT)


kx, kz = raw_xy(*KONAK)
TH = math.pi - math.atan2(kz, kx)
C, S = math.cos(TH), math.sin(TH)


def P(lat, lon):
    x, z = raw_xy(lat, lon)
    return (x * C - z * S, x * S + z * C - SHIFT)


def inv(u, v):
    v += SHIFT
    x, z = u * C + v * S, -u * S + v * C
    return (LAT0 - z / M_LAT, LON0 + x / M_LON)


def r1(p):
    return [round(p[0], 1), round(p[1], 1)]


# ---------------------------------------------------------------- DEM
D = json.load(open(DEM))
N = D['n']
H = [h if h is not None else 0 for h in D['h']]


def dem(lat, lon):
    la0, la1 = D['lat']; lo0, lo1 = D['lon']
    fi = (min(max(lat, la0), la1) - la0) / (la1 - la0) * (N - 1)
    fj = (min(max(lon, lo0), lo1) - lo0) / (lo1 - lo0) * (N - 1)
    i0, j0 = min(int(fi), N - 2), min(int(fj), N - 2)
    ti, tj = fi - i0, fj - j0
    g = lambda i, j: H[i * N + j]
    return (g(i0, j0) * (1 - ti) * (1 - tj) + g(i0 + 1, j0) * ti * (1 - tj) +
            g(i0, j0 + 1) * (1 - ti) * tj + g(i0 + 1, j0 + 1) * ti * tj)


# ---------------------------------------------------------------- OSM
E = json.load(open(RAW, encoding='utf8'))['elements']
ways = [e for e in E if e['type'] == 'way']
nodes = [e for e in E if e['type'] == 'node']


def tags(e):
    return e.get('tags', {})


# Kıyı: yolları uç uca ekle (kara solda kalır).
segs = [[(p['lat'], p['lon']) for p in w['geometry']] for w in ways if tags(w).get('natural') == 'coastline']
chain = segs.pop(0)
while segs:
    for k, s in enumerate(segs):
        if s[0] == chain[-1]: chain += s[1:]; segs.pop(k); break
        if s[-1] == chain[0]: chain = s[:-1] + chain; segs.pop(k); break
    else:
        break
coast_uv = [P(*p) for p in chain]

# Kıyı batıda veri sınırında biter: son ~300 m'nin yönünde Göztepe'ye doğru uzat.
WEST_U = -6200.0
tail = [p for p in coast_uv if math.hypot(p[0] - coast_uv[-1][0], p[1] - coast_uv[-1][1]) < 300]
dx, dz = coast_uv[-1][0] - tail[0][0], coast_uv[-1][1] - tail[0][1]
L = math.hypot(dx, dz)
ext = [(coast_uv[-1][0] + dx / L * k, coast_uv[-1][1] + dz / L * k) for k in (600, 1200, 1800, 2600)]
coast_full = coast_uv + ext
# Kara poligonu: kıyı zinciri + kara tarafında uzak noktalar (kara solda; zincir doğudan batıya).
a, b = coast_full[0], coast_full[-1]
land = coast_full + [(b[0] - 400, b[1] + 6000), (a[0] + 3000, a[1] + 6000)]


def area(p):
    return sum(p[i][0] * p[(i + 1) % len(p)][1] - p[(i + 1) % len(p)][0] * p[i][1] for i in range(len(p))) / 2


def clip(poly, inside, cut):
    out = []
    for i in range(len(poly)):
        A, B = poly[i - 1], poly[i]
        ia, ib = inside(A), inside(B)
        if ib:
            if not ia: out.append(cut(A, B))
            out.append(B)
        elif ia:
            out.append(cut(A, B))
    return out


def halfplane(poly, n, d):
    """n·p <= d tarafını tut."""
    f = lambda p: n[0] * p[0] + n[1] * p[1] - d
    def cut(A, B):
        t = f(A) / (f(A) - f(B))
        return (A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t)
    return clip(poly, lambda p: f(p) <= 0, cut)


# bbox kenarları (u,v'de düz çizgiler değil ama yeterince yakın: köşeleri izdüşür)
corners = [P(BBOX[0], BBOX[1]), P(BBOX[0], BBOX[3]), P(BBOX[2], BBOX[3]), P(BBOX[2], BBOX[1])]
region = land
for i in range(4):
    A, B = corners[i], corners[(i + 1) % 4]
    n = (B[1] - A[1], -(B[0] - A[0]))          # içe bakan normalin tersi
    cx = sum(c[0] for c in corners) / 4; cz = sum(c[1] for c in corners) / 4
    if n[0] * (cx - A[0]) + n[1] * (cz - A[1]) > 0: n = (-n[0], -n[1])
    region = halfplane(region, n, n[0] * A[0] + n[1] * A[1])
region = halfplane(region, (1, 0), EAST_U)
if area(region) < 0: region = region[::-1]
# Arazi: bbox dışına da uzanır (çıplak yamaç ve uzak silüet), Kordon'un bittiği yerden batıya.
terrain = halfplane(land, (1, 0), EAST_U)
terrain = halfplane(terrain, (-1, 0), -WEST_U)
terrain = halfplane(terrain, (0, 1), 1300)
if area(terrain) < 0: terrain = terrain[::-1]
print('bölge alanı %.0f m², %d köşe' % (area(region), len(region)))


def pip(x, z, poly):
    c = False; j = len(poly) - 1
    for i in range(len(poly)):
        xi, zi = poly[i]; xj, zj = poly[j]
        if (zi > z) != (zj > z) and x < (xj - xi) * (z - zi) / (zj - zi + 1e-12) + xi: c = not c
        j = i
    return c


# ---------------------------------------------------------------- DEM ızgarası (u,v)
us = [p[0] for p in terrain]; vs = [p[1] for p in terrain]
STEP = 20
u0, v0 = math.floor(min(us) / STEP) * STEP - STEP, math.floor(min(vs) / STEP) * STEP - STEP
nu = int((max(us) - u0) / STEP) + 3; nv = int((max(vs) - v0) / STEP) + 3
grid = []
for j in range(nv):
    for i in range(nu):
        grid.append(int(round(dem(*inv(u0 + i * STEP, v0 + j * STEP)) * 10)))

# ---------------------------------------------------------------- binalar, yollar, ağaçlar
lift = mosque = None
buildings = []
for w in ways:
    t = tags(w)
    if 'building' not in t: continue
    g = [P(p['lat'], p['lon']) for p in w['geometry']]
    if g[0] == g[-1]: g = g[:-1]
    if len(g) < 3: continue
    cx = sum(p[0] for p in g) / len(g); cz = sum(p[1] for p in g) / len(g)
    name = t.get('name', '')
    if name == 'Asansör': lift = [r1(p) for p in g]; continue
    if not pip(cx, cz, region): continue
    if area(g) < 0: g = g[::-1]
    A = abs(area(g))
    if A < 12: continue
    b = {'p': [r1(p) for p in g]}
    lv = t.get('building:levels')
    if lv:
        try: b['l'] = max(1, min(14, int(float(lv))))
        except ValueError: pass
    k = t.get('building')
    if t.get('amenity') == 'place_of_worship' or 'Camii' in name: b['t'] = 'mosque'
    elif k in ('school', 'university'): b['t'] = 'school'
    elif k in ('church', 'synagogue'): b['t'] = 'worship'
    if name: b['n'] = name
    buildings.append(b)

WIDTH = {'primary': 13, 'primary_link': 7, 'secondary': 10, 'secondary_link': 6, 'tertiary': 8,
         'residential': 5.5, 'living_street': 4.5, 'pedestrian': 4.5, 'service': 3.5,
         'footway': 2.2, 'steps': 2.6, 'path': 1.8, 'cycleway': 2}
roads = []
for w in ways:
    t = tags(w); k = t.get('highway')
    if k not in WIDTH or t.get('area') == 'yes': continue
    pts = [P(p['lat'], p['lon']) for p in w['geometry']]
    run = []
    def flush():
        if len(run) >= 2:
            r = {'k': k, 'p': [r1(p) for p in run]}
            if t.get('name'): r['n'] = t['name']
            roads.append(r)
    for p in pts:
        if pip(p[0], p[1], region): run.append(p)
        else:
            flush(); run = []
    flush()

trees = [r1(P(n['lat'], n['lon'])) for n in nodes if tags(n).get('natural') == 'tree']
trees = [t for t in trees if pip(t[0], t[1], region)]
art = []
for n in nodes:
    t = tags(n)
    if t.get('tourism') == 'artwork' and t.get('name'):
        art.append({'n': t['name'], 'p': r1(P(n['lat'], n['lon']))})

coast_keep = [r1(p) for p in coast_full if WEST_U - 50 < p[0] < EAST_U + 60]
out = {
    'region': [r1(p) for p in region],
    'terrain': [r1(p) for p in terrain],
    'coast': coast_keep,
    'grid': {'u0': u0, 'v0': v0, 'step': STEP, 'nu': nu, 'nv': nv, 'h': grid},
    'lift': lift,
    'buildings': buildings,
    'roads': roads,
    'trees': trees,
    'art': art,
}
os.makedirs(os.path.dirname(OUT), exist_ok=True)
with open(OUT, 'w', encoding='utf8') as f:
    f.write('// tools/asansor_hazirla.py çıktısı. Veri © OpenStreetMap katkıcıları (ODbL); yükseklik SRTM 30 m.\n')
    f.write('export const KARATAS=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('binalar', len(buildings), 'yollar', len(roads), 'ağaç', len(trees), 'eser', len(art),
      'ızgara', nu, 'x', nv, 'kıyı', len(coast_keep), 'boyut %.0f KB' % (os.path.getsize(OUT) / 1024))
print('asansör', lift)
