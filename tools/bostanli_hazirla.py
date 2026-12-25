# -*- coding: utf-8 -*-
"""Karşıyaka sahilinin batısı: Aksoy -> Girne (Uçan Yunuslar) -> Bostanlı İskelesi ve Barınağı.

Girdi:  tools/bostanli_raw.json  (Overpass, bbox 38.4440,27.0790,38.4720,27.1110)
        tools/bostanli_raw2.json (aynı kutu: dükkânlar, raylar, duraklar, lambalar)
Çıktı:  tools/bostanli_ara.json → node tools/bostanli_duzenle.mjs → data/bostanli_osm.js

Karşıyaka verisiyle aynı yerel çerçeve (karsiyaka_osm.js): orijin Karşıyaka Vapur İskelesi,
x doğu, z güney, metre; çarpıtma yok. Mevcut Karşıyaka verisi x = -1061.2'de biter; bu dosya
onun batısını ve gerçek kıyı çizgisini (Aksoy'daki el yapımı uzatmanın yerine) verir.
"""
import json, math, os

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, 'bostanli_raw.json')
RAW2 = os.path.join(HERE, 'bostanli_raw2.json')
OUT = os.path.join(HERE, 'bostanli_ara.json')

LAT0, LON0 = 38.4552409, 27.1201572
PHI = math.radians(LAT0)
M_LAT = 111132.954 - 559.822 * math.cos(2 * PHI) + 1.175 * math.cos(4 * PHI)
M_LON = 111412.84 * math.cos(PHI) - 93.5 * math.cos(3 * PHI)
X0 = -1061.2            # Karşıyaka verisinin batı sınırı
FAR_W = -6000.0
NORTH = -1830.0          # veri kutusunun kuzeyi (z)


def xy(lat, lon):
    return ((lon - LON0) * M_LON, -(lat - LAT0) * M_LAT)


def r1(p):
    return [round(p[0], 1), round(p[1], 1)]


def area(p):
    return sum(p[i][0] * p[(i + 1) % len(p)][1] - p[(i + 1) % len(p)][0] * p[i][1] for i in range(len(p))) / 2


def pip(x, z, poly):
    c = False; j = len(poly) - 1
    for i in range(len(poly)):
        xi, zi = poly[i]; xj, zj = poly[j]
        if (zi > z) != (zj > z) and x < (xj - xi) * (z - zi) / (zj - zi + 1e-12) + xi: c = not c
        j = i
    return c


E = json.load(open(RAW, encoding='utf8'))['elements']
E2 = json.load(open(RAW2, encoding='utf8'))['elements']
ways = [e for e in E if e['type'] == 'way' and 'geometry' in e]
nodes = [e for e in E if e['type'] == 'node']
tags = lambda e: e.get('tags', {})
geom = lambda w: [xy(p['lat'], p['lon']) for p in w['geometry']]

# ---------------------------------------------------------------- kıyı zinciri (batıdan doğuya, kara solda)
segs = [geom(w) for w in ways if tags(w).get('natural') == 'coastline']
chain = segs.pop(0)
while segs:
    for k, s in enumerate(segs):
        if math.dist(s[0], chain[-1]) < .5: chain += s[1:]; segs.pop(k); break
        if math.dist(s[-1], chain[0]) < .5: chain = s[:-1] + chain; segs.pop(k); break
    else:
        break
clean = [chain[0]]
for p in chain[1:]:
    if math.dist(p, clean[-1]) > .4: clean.append(p)
chain = clean
assert chain[0][0] < chain[-1][0], 'kıyı batıdan doğuya olmalı'
# Batı ucu: son 300 m'nin yönünde FAR_W'ye uzat (Mavişehir/Çiğli kıyısı yaklaşık).
head = [p for p in chain if math.dist(p, chain[0]) < 300]
dx, dz = chain[0][0] - head[-1][0], chain[0][1] - head[-1][1]
L = math.hypot(dx, dz); dx /= L; dz /= L
k = (FAR_W - chain[0][0]) / dx if dx < -1e-6 else 1500
west = [(chain[0][0] + dx * t, chain[0][1] + dz * t) for t in (k, k * .6, k * .3)]
coast = west + chain
print('kıyı', len(chain), 'nokta; batı ucu', r1(coast[0]), 'doğu ucu', r1(coast[-1]))

# Kara çokgeni (yalnız süzme için): kıyı + kuzey.
land = coast + [(coast[-1][0], -6000.0), (FAR_W, -6000.0)]

# ---------------------------------------------------------------- binalar (Karşıyaka verisinin batısı)
# Sınır çizgisinin üstünde kalan binalar: Karşıyaka verisinde yoksa buraya alınır.
_k = open(os.path.join(HERE, '..', 'data', 'karsiyaka_osm.js'), encoding='utf8').read()
KM = []
for _b in json.JSONDecoder().raw_decode(_k[_k.index('{'):])[0]['buildings']:
    _p = _b['p']; KM.append((sum(_p[0::2]) * 2 / len(_p), sum(_p[1::2]) * 2 / len(_p)))
buildings = []
for w in ways:
    t = tags(w)
    if 'building' not in t or t.get('building') in ('roof', 'construction'): continue
    g = geom(w)
    if g[0] == g[-1]: g = g[:-1]
    if len(g) < 3: continue
    cx = sum(p[0] for p in g) / len(g); cz = sum(p[1] for p in g) / len(g)
    if max(p[0] for p in g) > X0 - 1 and (cx > X0 + 9 or min(p[0] for p in g) > X0 or any(math.dist((cx, cz), q) < 4 for q in KM)) or not pip(cx, cz, land): continue
    if area(g) < 0: g = g[::-1]
    A = abs(area(g))
    if A < 15: continue
    b = {'p': [r1(p) for p in g]}
    lv = t.get('building:levels')
    if lv:
        try: b['l'] = max(1, min(20, int(float(lv))))
        except ValueError: pass
    kind = t.get('building')
    name = t.get('name', '')
    if kind == 'mosque' or 'Camii' in name: b['t'] = 'mosque'
    elif kind in ('school', 'university', 'hospital'): b['t'] = 'school'
    elif t.get('amenity') == 'ferry_terminal': b['t'] = 'ferry'
    elif kind == 'kiosk': b['t'] = 'kiosk'
    if name: b['n'] = name
    buildings.append(b)

# ---------------------------------------------------------------- yollar, alanlar, su yolları
# Genişlikler Karşıyaka verisiyle (osm_hazirla.py) aynı.
WIDTH = {'motorway': 16, 'trunk': 15, 'primary': 15, 'primary_link': 8, 'secondary': 12, 'secondary_link': 7,
         'tertiary': 10, 'tertiary_link': 7, 'residential': 7.5, 'unclassified': 8, 'living_street': 6,
         'pedestrian': 9, 'service': 4.5, 'footway': 3, 'path': 2.2, 'cycleway': 2.5, 'steps': 3}


def cut(g):
    """Çizgiyi X0 sınırında keser; kesişim noktası eklenir ki yol Karşıyaka verisine tam değsin."""
    runs, run = [], []
    for a, b in zip(g, g[1:]):
        if a[0] <= X0 and not run: run = [a]
        if (a[0] <= X0) != (b[0] <= X0):
            t = (X0 - a[0]) / (b[0] - a[0]); m = (X0, a[1] + (b[1] - a[1]) * t)
            if a[0] <= X0: run.append(m); runs.append(run); run = []
            else: run = [m, b]
        elif b[0] <= X0: run.append(b)
    if len(run) > 1: runs.append(run)
    return [r for r in runs if len(r) > 1]


# Su üstünden geçen parçalar da korunur: köprüler kesilmez (yürünebilirlik bostanli.js'te).
roads = []
for w in ways:
    t = tags(w); k = t.get('highway')
    if k not in WIDTH or t.get('area') == 'yes': continue
    if k == 'service' and t.get('service') in ('parking_aisle', 'driveway'): continue
    for run in cut(geom(w)):
        if not any(pip(p[0], p[1], land) for p in run) and 'bridge' not in t: continue
        r = {'k': k, 'w': WIDTH[k], 'p': [r1(p) for p in run]}
        if t.get('name'): r['n'] = t['name']
        if t.get('oneway') == 'yes' or t.get('junction') == 'roundabout':
            r['o'] = 1
            if k in ('trunk', 'primary', 'secondary'): r['w'] = 8.4 if k != 'secondary' else 7.4
        if t.get('bridge'): r['b'] = 1
        roads.append(r)

rails = []
for w in E2:
    if w['type'] != 'way' or tags(w).get('railway') not in ('rail', 'tram') or tags(w).get('tunnel') == 'yes': continue
    for run in cut(geom(w)): rails.append({'k': tags(w)['railway'], 'n': tags(w).get('name', ''), 'p': [r1(p) for p in run]})
platforms = [[r1(p) for p in geom(w)] for w in E2 if w['type'] == 'way' and tags(w).get('railway') == 'platform']


def spots(pred, name=False):
    out = []
    for n in E2:
        if n['type'] != 'node' or not pred(tags(n)): continue
        x, z = xy(n['lat'], n['lon'])
        if x < X0 and z > NORTH and pip(x, z, land): out.append(r1((x, z)) + ([tags(n).get('name', '')] if name else []))
    return out


pois = []
for n in E2:
    t = tags(n)
    if n['type'] != 'node' or not t.get('name') or not (t.get('shop') or t.get('office') or t.get('amenity') in (
            'cafe', 'restaurant', 'fast_food', 'pharmacy', 'bank', 'bar', 'pub', 'ice_cream', 'dentist', 'post_office', 'clinic')): continue
    x, z = xy(n['lat'], n['lon'])
    if x < X0 and pip(x, z, land): pois.append({'x': round(x, 1), 'z': round(z, 1), 't': t['name'], 'c': t.get('shop') or t.get('amenity') or 'office'})
points = {'lamps': spots(lambda t: t.get('highway') == 'street_lamp'), 'stops': spots(lambda t: t.get('highway') == 'bus_stop', True),
          'signals': spots(lambda t: t.get('highway') == 'traffic_signals'), 'crossings': spots(lambda t: t.get('highway') == 'crossing'),
          'tramStops': spots(lambda t: t.get('railway') == 'tram_stop', True), 'stations': spots(lambda t: t.get('railway') == 'station', True),
          'taxis': spots(lambda t: t.get('amenity') == 'taxi', True), 'bikes': spots(lambda t: t.get('amenity') == 'bicycle_rental', True)}

areas = []
for w in ways:
    t = tags(w)
    kind = None
    if t.get('leisure') in ('park', 'garden', 'playground') or t.get('landuse') in ('grass', 'recreation_ground', 'village_green') or t.get('natural') in ('scrub', 'grassland'):
        kind = 'green'
    elif t.get('leisure') in ('pitch', 'track', 'sports_centre'):
        kind = 'pitch'
    elif t.get('place') == 'square' or (t.get('highway') == 'pedestrian' and t.get('area') == 'yes') or t.get('amenity') == 'parking':
        kind = 'square'
    if not kind: continue
    g = geom(w)
    if g[0] == g[-1]: g = g[:-1]
    if len(g) < 3: continue
    cx = sum(p[0] for p in g) / len(g); cz = sum(p[1] for p in g) / len(g)
    if cx > X0 + 2 or not pip(cx, cz, land) or abs(area(g)) < 30: continue
    areas.append({'k': kind, 'p': [r1(p) for p in g]})

water = []
for w in ways:
    t = tags(w)
    if t.get('waterway') in ('stream', 'river', 'canal', 'drain'):
        g = [p for p in geom(w) if p[0] < X0 and pip(p[0], p[1], land)]
        if len(g) >= 2: water.append({'w': 14 if t.get('waterway') in ('river', 'canal') else 9, 'p': [r1(p) for p in g]})

# ---------------------------------------------------------------- önemli yerler
def way_named(pred):
    for w in ways:
        if pred(tags(w)): return [r1(p) for p in geom(w)]
    return None


def node_named(pred):
    for n in nodes:
        if pred(tags(n)): return r1(xy(n['lat'], n['lon']))
    return None


marks = {
    'club': way_named(lambda t: t.get('sport') == 'sailing'),
    'ferry': way_named(lambda t: t.get('name') == 'Bostanlı Vapur İskelesi'),
    'marina': way_named(lambda t: t.get('leisure') == 'marina'),
    'bridge': way_named(lambda t: t.get('name') == 'Bostanlı Yaya Köprüsü'),
    'dolphins': node_named(lambda t: t.get('name') == 'Uçan Yunuslar Heykeli'),
    'ataturk': node_named(lambda t: t.get('name') == 'Atatürk Anıtı' and t.get('artwork_type') == 'statue'),
    'fountain': node_named(lambda t: t.get('name') == 'Tarihi Bostanlı Çeşmesi'),
    'terminals': [r1(xy(n['lat'], n['lon'])) for n in nodes if tags(n).get('amenity') == 'ferry_terminal'],
}
for k, v in marks.items(): print(k, 'yok' if not v else 'var')

trees = [r1(xy(n['lat'], n['lon'])) for n in nodes if tags(n).get('natural') == 'tree']
trees = [t for t in trees if t[0] < X0 and pip(t[0], t[1], land)]

out = {'x0': X0, 'north': NORTH, 'coast': [r1(p) for p in coast], 'buildings': buildings, 'roads': roads,
       'areas': areas, 'water': water, 'trees': trees, 'marks': marks, 'rails': rails, 'platforms': platforms, 'pois': pois, 'points': points}
with open(OUT, 'w', encoding='utf8') as f:
    json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
print('ray', len(rails), 'dükkân', len(pois), {k: len(v) for k, v in points.items()})
print('binalar', len(buildings), 'yollar', len(roads), 'alanlar', len(areas), 'su', len(water), 'ağaç', len(trees),
      'boyut %.0f KB' % (os.path.getsize(OUT) / 1024))
