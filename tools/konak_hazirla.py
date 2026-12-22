# -*- coding: utf-8 -*-
"""Konak: Konak İskelesi'nin arkası (Konak Meydanı, Saat Kulesi, Kemeraltı girişi) -> data/konak_osm.js

Girdi:  tools/konak_raw.json  (Overpass, bbox 38.4132,27.1231,38.4234,27.1368)
        data/kordon_osm.js    (oyundaki Kordon yolu)
Çıktı:  data/konak_osm.js     (Kordon ile aynı yerel çerçeve: dünya = (AX+u, AZ+v))

Projeksiyon asansor_hazirla.py ile aynıdır. Oyundaki Kordon yolu Konak'ta gerçek Mustafa Kemal
Sahil Bulvarı'ndan 35-55 m içeride olduğundan, yol kenarındaki yapılar oyun yoluna kaydırılır;
kayma içeri doğru 500 m'de söner (Kemeraltı yerinde kalır).
Bölge: u = -2785 (Karataş başlangıcı) ile u = -2134 (Pasaport blokları) arası, yolun kara tarafı.
"""
import json, math, os

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, 'konak_raw.json')
KOR = os.path.join(HERE, '..', 'data', 'kordon_osm.js')
OUT = os.path.join(HERE, '..', 'data', 'konak_osm.js')

LAT0, LON0 = 38.43898, 27.14071
KONAK = (38.41878, 27.12513)
PHI = math.radians(LAT0)
M_LAT = 111132.954 - 559.822 * math.cos(2 * PHI) + 1.175 * math.cos(4 * PHI)
M_LON = 111412.84 * math.cos(PHI) - 93.5 * math.cos(3 * PHI)
SHIFT = 65.9
WEST_U, EAST_U = -2785.0, -2134.0
FAR_V = 980.0            # bu derinliğe kadar yapı (Kordon zemininin ötesi konak.js'te kapatılır)
CLEAR = 4.5 + 6.0        # yol yarı genişliği + kaldırım


def raw_xy(lat, lon):
    return ((lon - LON0) * M_LON, -(lat - LAT0) * M_LAT)


kx, kz = raw_xy(*KONAK)
TH = math.pi - math.atan2(kz, kx)
C, S = math.cos(TH), math.sin(TH)


def P(lat, lon):
    x, z = raw_xy(lat, lon)
    return (x * C - z * S, x * S + z * C - SHIFT)


def smooth(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def area(p):
    return sum(p[i][0] * p[(i + 1) % len(p)][1] - p[(i + 1) % len(p)][0] * p[i][1] for i in range(len(p))) / 2


def r1(p):
    return [round(p[0], 1), round(p[1], 1)]


# ---------------------------------------------------------------- oyun yolu ve gerçek yol
t = open(KOR, encoding='utf8').read()
K = json.loads(t[t.index('{'):t.rindex('}') + 1])
BU = [b[0] for b in K['base']]
RV = K['road']


def game_road(u):
    if u >= BU[0]: return RV[0]
    for i in range(len(BU) - 1):
        if BU[i] >= u >= BU[i + 1]:
            k = (BU[i] - u) / (BU[i] - BU[i + 1])
            return RV[i] + (RV[i + 1] - RV[i]) * k
    return RV[-1]


E = json.load(open(RAW, encoding='utf8'))['elements']
ways = [e for e in E if e['type'] == 'way' and 'geometry' in e]
nodes = [e for e in E if e['type'] == 'node']
tags = lambda e: e.get('tags', {})
geom = lambda w: [P(p['lat'], p['lon']) for p in w['geometry']]

sahil = [geom(w) for w in ways if tags(w).get('name') in ('Mustafa Kemal Sahil Bulvarı', 'Atatürk Caddesi')
         and tags(w).get('highway') in ('primary', 'secondary')]


def osm_road(u):
    cs = []
    for g in sahil:
        for a, b in zip(g, g[1:]):
            if (a[0] - u) * (b[0] - u) <= 0 and a[0] != b[0]:
                cs.append(a[1] + (u - a[0]) / (b[0] - a[0]) * (b[1] - a[1]))
    return sum(cs) / len(cs) if cs else None


US = [WEST_U - 60 + 5 * i for i in range(int((EAST_U - WEST_U + 120) / 5) + 1)]
OR = [osm_road(u) for u in US]
known = [i for i, v in enumerate(OR) if v is not None]
for i in range(len(OR)):
    if OR[i] is None:
        j = min(known, key=lambda k: abs(k - i)); OR[i] = OR[j]
for _ in range(4):
    OR = [sum(OR[max(0, i - 4):i + 5]) / len(OR[max(0, i - 4):i + 5]) for i in range(len(OR))]


def osm_at(u):
    f = (u - US[0]) / 5; i = max(0, min(len(US) - 2, int(f))); k = max(0.0, min(1.0, f - i))
    return OR[i] + (OR[i + 1] - OR[i]) * k


def warp(p):
    u, v = p
    o = osm_at(u)
    d = max(0.0, game_road(u) - o)
    return (u, v + d * (1 - smooth(o + 20, o + 500, v)))


def ok_point(p, margin=0.0):
    u, v = p
    return WEST_U <= u <= EAST_U and game_road(u) + CLEAR + margin <= v <= FAR_V


print('kayma: ' + ', '.join('%d:%.0f' % (u, game_road(u) - osm_at(u)) for u in (-2150, -2300, -2450, -2600, -2750)))

# ---------------------------------------------------------------- binalar
buildings = []
SKIP = ('roof', 'ship', 'train_station', 'toilets', 'kiosk')
for w in ways:
    tg = tags(w)
    if 'building' not in tg or tg.get('building') in SKIP: continue
    g = [warp(p) for p in geom(w)]
    if g[0] == g[-1]: g = g[:-1]
    if len(g) < 3 or not all(ok_point(p, 1.5) for p in g): continue
    if area(g) < 0: g = g[::-1]
    A = abs(area(g))
    if A < 12: continue
    b = {'p': [r1(p) for p in g]}
    lv = tg.get('building:levels')
    if lv:
        try: b['l'] = max(1, min(14, int(float(lv))))
        except ValueError: pass
    name = tg.get('name', '')
    k = tg.get('building')
    if tg.get('amenity') == 'place_of_worship' and k in ('mosque',) or 'Camii' in name or 'Mescidi' in name: b['t'] = 'mosque'
    elif k in ('school', 'university'): b['t'] = 'school'
    elif k in ('church', 'synagogue') or 'Sinagog' in name: b['t'] = 'worship'
    elif k == 'parking': b['t'] = 'parking'
    elif k == 'government' or 'Hükûmet' in name: b['t'] = 'civic'
    if name: b['n'] = name
    buildings.append(b)

# ---------------------------------------------------------------- alanlar ve yollar
squares, grass = [], []
clock = None
for w in ways:
    tg = tags(w)
    if tg.get('name') == 'İzmir Saat Kulesi':
        g = [warp(p) for p in geom(w)]
        clock = r1((sum(p[0] for p in g) / len(g), sum(p[1] for p in g) / len(g)))
        continue
    is_sq = tg.get('place') == 'square' or (tg.get('highway') == 'pedestrian' and tg.get('area') == 'yes')
    is_gr = tg.get('landuse') == 'grass' or tg.get('leisure') == 'park'
    if not (is_sq or is_gr): continue
    g = [warp(p) for p in geom(w)]
    if g[0] == g[-1]: g = g[:-1]
    if len(g) < 3: continue
    # Yol bölgesine taşan köşeler yol kenarına itilir.
    g = [(u, max(v, game_road(u) + CLEAR)) for u, v in g]
    if not any(WEST_U <= u <= EAST_U for u, v in g): continue
    if abs(area(g)) < 20: continue
    (squares if is_sq else grass).append([r1(p) for p in g])

WIDTH = {'primary': 13, 'primary_link': 7, 'secondary': 10, 'tertiary': 8, 'residential': 5.5, 'unclassified': 5.5,
         'living_street': 4.5, 'pedestrian': 4.5, 'service': 3.5, 'footway': 2.2, 'steps': 2.6, 'path': 1.8, 'cycleway': 2}
roads = []
for w in ways:
    tg = tags(w); k = tg.get('highway')
    if k not in WIDTH or tg.get('area') == 'yes': continue
    run = []
    def flush():
        if len(run) >= 2:
            r = {'k': k, 'p': [r1(p) for p in run]}
            if tg.get('name'): r['n'] = tg['name']
            roads.append(r)
    for p in (warp(q) for q in geom(w)):
        if ok_point(p, WIDTH[k] / 2 - 2): run.append(p)
        else: flush(); run = []
    flush()

trees = [r1(warp(P(n['lat'], n['lon']))) for n in nodes if tags(n).get('natural') == 'tree']
trees = [t for t in trees if ok_point(t)]

region = [(EAST_U, game_road(EAST_U) + CLEAR)]
u = EAST_U
while u > WEST_U:
    u = max(WEST_U, u - 10); region.append((u, game_road(u) + CLEAR))
region += [(WEST_U, FAR_V + 20), (EAST_U, FAR_V + 20)]

out = {'region': [r1(p) for p in region], 'buildings': buildings, 'roads': roads, 'squares': squares,
       'grass': grass, 'trees': trees, 'clock': clock}
with open(OUT, 'w', encoding='utf8') as f:
    f.write('// tools/konak_hazirla.py çıktısı. Veri © OpenStreetMap katkıcıları (ODbL).\n')
    f.write('export const KONAK=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('binalar', len(buildings), 'yollar', len(roads), 'meydan', len(squares), 'çim', len(grass), 'ağaç', len(trees),
      'saat kulesi', clock, 'boyut %.0f KB' % (os.path.getsize(OUT) / 1024))
