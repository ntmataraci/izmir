"""Karşıyaka 3D tur için OpenStreetMap verisini indirir ve sahne verisine çevirir.

Kullanım (proje klasöründe):
    py tools/osm_hazirla.py            # indir + dönüştür
    py tools/osm_hazirla.py --yerel    # tools/osm_raw.json varsa tekrar indirmeden dönüştür

Çıktı: data/karsiyaka_osm.js  (tarayıcı internetsiz çalışsın diye modül olarak gömülür)
Veri © OpenStreetMap katkıcıları, ODbL lisansı.
"""
import json, math, os, sys, time, urllib.parse, urllib.request, zlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, 'tools', 'osm_raw.json')
OUT = os.path.join(ROOT, 'data', 'karsiyaka_osm.js')

# Kapsama alanı (güney, batı, kuzey, doğu) ve yerel orijin: Karşıyaka Vapur İskelesi
S, W, N, E = 38.4495, 27.1080, 38.4686, 27.1330
LAT0, LON0 = 38.4552409, 27.1201572
PHI = math.radians(LAT0)
M_LAT = 111132.954 - 559.822 * math.cos(2 * PHI) + 1.175 * math.cos(4 * PHI)
M_LON = 111412.84 * math.cos(PHI) - 93.5 * math.cos(3 * PHI)


def xy(lat, lon):
    """x = doğu, z = güney (sahnede kuzey -z yönündedir)."""
    return ((lon - LON0) * M_LON, -(lat - LAT0) * M_LAT)


def fetch():
    q = f'''[out:json][timeout:180][bbox:{S},{W},{N},{E}];
(
  way["building"]; relation["building"];
  way["highway"]; way["railway"];
  way["natural"]; way["leisure"]; way["landuse"]; way["man_made"]; way["amenity"];
  way["place"="square"];
  node["natural"="tree"]; node["shop"]; node["amenity"]; node["highway"="street_lamp"];
);
out geom;'''
    for attempt in range(6):
        for url in ['https://overpass-api.de/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter']:
            try:
                req = urllib.request.Request(url, data=urllib.parse.urlencode({'data': q}).encode(),
                                             headers={'User-Agent': 'karsiyaka-3d-tour/1.0', 'Accept': '*/*'})
                data = urllib.request.urlopen(req, timeout=300).read()
                json.loads(data)
                open(RAW, 'wb').write(data)
                print('İndirildi:', url, len(data), 'bayt')
                return
            except Exception as ex:
                print('Deneme başarısız:', url, ex)
        time.sleep(15)
    raise SystemExit('OSM verisi indirilemedi.')


def h32(s):
    return zlib.crc32(str(s).encode()) & 0xffffffff


def area(poly):
    a = 0
    for i in range(len(poly)):
        x1, z1 = poly[i]; x2, z2 = poly[(i + 1) % len(poly)]
        a += x1 * z2 - x2 * z1
    return a / 2


def centroid(poly):
    return (sum(p[0] for p in poly) / len(poly), sum(p[1] for p in poly) / len(poly))


def pip(x, z, poly):
    inside = False
    j = len(poly) - 1
    for i in range(len(poly)):
        xi, zi = poly[i]; xj, zj = poly[j]
        if (zi > z) != (zj > z) and x < (xj - xi) * (z - zi) / (zj - zi + 1e-12) + xi:
            inside = not inside
        j = i
    return inside


def seg_dist(px, pz, ax, az, bx, bz):
    dx, dz = bx - ax, bz - az
    L = dx * dx + dz * dz
    t = 0 if L == 0 else max(0, min(1, ((px - ax) * dx + (pz - az) * dz) / L))
    cx, cz = ax + t * dx, az + t * dz
    return math.hypot(px - cx, pz - cz), t, cx, cz


def ring(geom):
    pts = [xy(p['lat'], p['lon']) for p in geom if p]
    if len(pts) > 1 and pts[0] == pts[-1]:
        pts = pts[:-1]
    # ardışık çok yakın noktaları ayıkla
    out = []
    for p in pts:
        if not out or math.hypot(p[0] - out[-1][0], p[1] - out[-1][1]) > 0.15:
            out.append(p)
    return out


def line(geom):
    return [xy(p['lat'], p['lon']) for p in geom if p]


def rnd(v):
    return round(v, 1)


def flat(pts):
    return [rnd(c) for p in pts for c in p]


def clip_rect(chain, x0, z0, x1, z1):
    """Polyline'ı dikdörtgene kırp; içerideki parçaları döndür."""
    def inside(p):
        return x0 <= p[0] <= x1 and z0 <= p[1] <= z1

    pieces, cur = [], []
    for a, b in zip(chain, chain[1:]):
        # Liang-Barsky
        dx, dz = b[0] - a[0], b[1] - a[1]
        t0, t1 = 0.0, 1.0
        ok = True
        for p, q in ((-dx, a[0] - x0), (dx, x1 - a[0]), (-dz, a[1] - z0), (dz, z1 - a[1])):
            if p == 0:
                if q < 0: ok = False; break
            else:
                r = q / p
                if p < 0:
                    if r > t1: ok = False; break
                    t0 = max(t0, r)
                else:
                    if r < t0: ok = False; break
                    t1 = min(t1, r)
        if not ok:
            if cur: pieces.append(cur); cur = []
            continue
        pa = (a[0] + dx * t0, a[1] + dz * t0)
        pb = (a[0] + dx * t1, a[1] + dz * t1)
        if not cur: cur = [pa]
        cur.append(pb)
        if t1 < 1:
            pieces.append(cur); cur = []
    if cur: pieces.append(cur)
    return pieces


def main():
    if '--yerel' not in sys.argv or not os.path.exists(RAW):
        fetch()
    E_ = json.load(open(RAW, encoding='utf-8'))['elements']
    X0, Z0 = xy(N, W)  # kuzey-batı köşe (z negatif)
    X1, Z1 = xy(S, E)

    # ---------- Kıyı çizgisi ve kara poligonu ----------
    segs = [line(e['geometry']) for e in E_ if e['type'] == 'way' and e.get('tags', {}).get('natural') == 'coastline']
    chains = []
    while segs:
        c = segs.pop(0)
        grown = True
        while grown:
            grown = False
            for s in segs:
                if math.dist(s[0], c[-1]) < 0.01:
                    c = c + s[1:]; segs.remove(s); grown = True; break
                if math.dist(s[-1], c[0]) < 0.01:
                    c = s[:-1] + c; segs.remove(s); grown = True; break
        chains.append(c)
    pieces = []
    for c in chains:
        pieces += clip_rect(c, X0, Z0, X1, Z1)
    pieces.sort(key=lambda p: -len(p))
    coast = pieces[0]
    if len(pieces) > 1:
        print('Uyarı: kıyı birden çok parçaya bölündü, en uzunu kullanılıyor', [len(p) for p in pieces])
    # OSM'de kara kıyı yönünün solundadır. Sahnede z güneydir; standart (x doğu, y kuzey) düzleme çevirip
    # sınır boyunca saat yönünün tersine dönerek kapatıyoruz.
    xmin, xmax, ymin, ymax = X0, X1, -Z1, -Z0
    P = 2 * (xmax - xmin) + 2 * (ymax - ymin)

    def tparam(x, y):
        if abs(y - ymin) < 1e-6: return x - xmin
        if abs(x - xmax) < 1e-6: return (xmax - xmin) + (y - ymin)
        if abs(y - ymax) < 1e-6: return (xmax - xmin) + (ymax - ymin) + (xmax - x)
        return 2 * (xmax - xmin) + (ymax - ymin) + (ymax - y)

    corners = [(0, (xmin, ymin)), (xmax - xmin, (xmax, ymin)), (xmax - xmin + ymax - ymin, (xmax, ymax)),
               (2 * (xmax - xmin) + ymax - ymin, (xmin, ymax))]
    c2 = [(p[0], -p[1]) for p in coast]
    te, ti = tparam(*c2[-1]), tparam(*c2[0])
    if ti < te: ti += P
    land2 = list(c2)
    for k in range(2):
        for t, pt in corners:
            tt = t + k * P
            if te < tt < ti:
                land2.append(pt)
    land = [(p[0], -p[1]) for p in land2]
    print('Kara poligonu nokta:', len(land), 'alan m2:', round(abs(area(land))))

    # ---------- Yollar ----------
    widths = {'primary': 15, 'primary_link': 8, 'secondary': 12, 'tertiary': 10, 'unclassified': 8, 'residential': 7.5,
              'living_street': 6, 'service': 4.5, 'pedestrian': 9, 'footway': 3, 'path': 2.2, 'cycleway': 2.5,
              'steps': 3, 'busway': 7, 'track': 3}
    roads, ped_areas = [], []
    for e in E_:
        t = e.get('tags', {})
        if e['type'] != 'way' or 'highway' not in t: continue
        k = t['highway']
        if k not in widths or t.get('tunnel') in ('yes', 'building_passage') or t.get('layer', '0').startswith('-'):
            continue
        g = e['geometry']
        closed = len(g) > 3 and g[0] == g[-1]
        if t.get('area') == 'yes' and closed:
            ped_areas.append({'p': flat(ring(g)), 'k': 'paving'})
            continue
        try:
            w = float(str(t.get('width', '')).replace(',', '.').split()[0])
        except Exception:
            w = widths[k]
        w = max(1.5, min(w, 26))
        if k == 'footway' and t.get('footway') == 'sidewalk':
            continue  # kaldırımları zemin zaten veriyor
        for piece in clip_rect(line(g), X0, Z0, X1, Z1):
            if len(piece) > 1:
                roads.append({'p': flat(piece), 'k': k, 'w': rnd(w), **({'n': t['name']} if 'name' in t else {})})

    # ---------- Alanlar ----------
    green = {'park', 'garden', 'grass', 'recreation_ground', 'cemetery', 'village_green', 'water_park', 'schoolyard'}
    areas = list(ped_areas)
    for e in E_:
        t = e.get('tags', {})
        if e['type'] != 'way' or 'building' in t: continue
        g = e.get('geometry', [])
        if len(g) < 4 or g[0] != g[-1]: continue
        kind = None
        lv, lu = t.get('leisure'), t.get('landuse')
        if lv in ('pitch', 'track'): kind = 'pitch'
        elif lv == 'playground': kind = 'play'
        elif lv in green or lu in green: kind = 'green'
        elif t.get('place') == 'square' or t.get('man_made') == 'pier' or t.get('amenity') in ('parking', 'marketplace'):
            kind = 'paving'
        elif t.get('railway') == 'platform': kind = 'platform'
        elif t.get('natural') == 'water': kind = 'water'
        if kind:
            areas.append({'p': flat(ring(g)), 'k': kind, **({'n': t['name']} if 'name' in t else {})})

    # ---------- Raylar ----------
    rails = []
    for e in E_:
        t = e.get('tags', {})
        if e['type'] == 'way' and t.get('railway') == 'tram' and t.get('tunnel') != 'yes':
            for piece in clip_rect(line(e['geometry']), X0, Z0, X1, Z1):
                if len(piece) > 1: rails.append(flat(piece))

    # ---------- Ağaçlar ve lambalar ----------
    trees = []
    lamps = []
    for e in E_:
        t = e.get('tags', {})
        if e['type'] == 'node' and t.get('natural') == 'tree':
            trees.append(xy(e['lat'], e['lon']))
        if e['type'] == 'node' and t.get('highway') == 'street_lamp':
            lamps.append(xy(e['lat'], e['lon']))
        if e['type'] == 'way' and t.get('natural') == 'tree_row':
            pts = line(e['geometry'])
            for a, b in zip(pts, pts[1:]):
                L = math.dist(a, b)
                for i in range(int(L // 7) + 1):
                    f = i * 7 / max(L, 1)
                    trees.append((a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f))

    # ---------- Binalar ----------
    commercial_roads = [r for r in roads if r['k'] == 'pedestrian' or r.get('n', '').startswith(('Kemal Paşa', 'Cemal Gürsel', 'Yalı', 'Atatürk Bulvar'))]
    shop_nodes = [(xy(e['lat'], e['lon']), e['tags']) for e in E_ if e['type'] == 'node' and ('shop' in e.get('tags', {}) or e.get('tags', {}).get('amenity') in (
        'cafe', 'restaurant', 'bank', 'pharmacy', 'fast_food', 'bar', 'pub', 'ice_cream', 'bakery', 'atm', 'post_office', 'clinic', 'dentist'))]
    retail = [ring(e['geometry']) for e in E_ if e['type'] == 'way' and e.get('tags', {}).get('landuse') in ('retail', 'commercial') and e.get('geometry')]

    def near_road(cx, cz, rs, d):
        for r in rs:
            p = r['p']
            for i in range(0, len(p) - 2, 2):
                if seg_dist(cx, cz, p[i], p[i + 1], p[i + 2], p[i + 3])[0] < d + r['w'] / 2:
                    return True
        return False

    buildings = []
    for e in E_:
        t = e.get('tags', {})
        if 'building' not in t: continue
        rings = []
        if e['type'] == 'way':
            rings = [ring(e['geometry'])]
        elif e['type'] == 'relation':
            rings = [ring(m['geometry']) for m in e.get('members', []) if m.get('role') == 'outer' and m.get('geometry') and m['geometry'][0] == m['geometry'][-1]]
        for poly in rings:
            if len(poly) < 3: continue
            a = area(poly)
            if a > 0:  # sahne düzleminde saat yönünün tersine (x doğu, z güney → işaret ters) tutarlı olsun
                poly = poly[::-1]
            A = abs(a)
            if A < 6: continue
            cx, cz = centroid(poly)
            r = h32(e['id']) / 0xffffffff
            bt = t['building']
            lv = t.get('building:levels')
            try:
                levels = max(1, int(float(lv)))
            except Exception:
                levels = None
            if levels is None:
                if bt in ('mosque', 'church', 'synagogue'): levels = 2
                elif bt in ('school',): levels = 3 + int(r * 2)
                elif bt in ('roof', 'construction', 'kiosk', 'hut', 'shed'): levels = 1
                elif A < 35: levels = 1 + int(r * 2)
                elif A < 90: levels = 2 + int(r * 3)
                elif A < 200: levels = 4 + int(r * 3)
                elif A < 600: levels = 5 + int(r * 4)
                else: levels = 4 + int(r * 4)
                # Sahil bandındaki apartmanlar daha yüksek
                if cz < 0 and cz > -140 and A > 120: levels += 1 + int(r * 2)
                # Bahçelievler'deki bahçeli apartmanların gözlenen kat aralığı.
                if 100 < cx < 365 and -1310 < cz < -875 and A > 75 and bt in ('yes','apartments','residential'):
                    levels = 4 + int(r*2)
            try:
                height = float(str(t.get('height', '')).replace('m', '').strip())
            except Exception:
                height = None
            shop = False
            if levels >= 2 and A > 40 and bt not in ('school', 'mosque', 'church', 'synagogue', 'government'):
                if any(pip(cx, cz, rp) for rp in retail) or near_road(cx, cz, commercial_roads, 14):
                    shop = True
                elif any(math.dist(p, (cx, cz)) < 18 for p, _ in shop_nodes):
                    shop = True
            gh = 4.2 if shop else 3.2
            if height is None:
                height = gh + (levels - 1) * 3.0 + 0.6
            b = {'p': flat(poly), 'h': rnd(height), 'l': levels, 's': int(r * 1000)}
            if e['id'] == 868440629:
                b.update(model='1705-26', h=15.8, l=5)
                shop = False
            if shop: b['shop'] = 1
            if bt in ('mosque', 'church', 'synagogue', 'school', 'roof', 'train_station', 'government', 'public'):
                b['t'] = bt
            if t.get('amenity') == 'place_of_worship' and t.get('religion') == 'muslim':
                b['t'] = 'mosque'
            if 'name' in t: b['n'] = t['name']
            if t.get('min_height'):
                try: b['mh'] = float(t['min_height'])
                except Exception: pass
            if bt == 'roof': b['mh'] = 3.0; b['h'] = 3.4
            if A > 8000: b['h'] = 13.0; b['l'] = 3; b.pop('shop', None)  # stadyum gibi büyük yapılar
            if t.get('name') == 'Karşıyaka Vapur İskelesi':
                b['t'] = 'pier'; b['h'] = 7.5; b.pop('shop', None)
            buildings.append(b)

    # İskele platformunun üstüne oturan terminal gövdesini ayıkla: iskele açık saçaklı, yürünebilir platform olarak çizilir
    pier = next((b for b in buildings if b.get('t') == 'pier'), None)
    if pier:
        pp = [(pier['p'][i], pier['p'][i + 1]) for i in range(0, len(pier['p']), 2)]
        before = len(buildings)
        buildings = [b for b in buildings if b is pier or not pip(*centroid([(b['p'][i], b['p'][i + 1]) for i in range(0, len(b['p']), 2)]), pp)]
        print('İskele üstünden ayıklanan bina:', before - len(buildings))

    # ---------- Dükkân tabelaları: en yakın bina cephesine as ----------
    signs = []
    grid = {}
    for bi, b in enumerate(buildings):
        p = b['p']
        for i in range(0, len(p), 2):
            grid.setdefault((int(p[i] // 30), int(p[i + 1] // 30)), set()).add(bi)
    for (px, pz), t in shop_nodes:
        name = t.get('name')
        if not name: continue
        if len(name) > 28: name = name[:27].rstrip() + '…'
        best = None
        gx, gz = int(px // 30), int(pz // 30)
        cand = set()
        for dx in (-1, 0, 1):
            for dz in (-1, 0, 1):
                cand |= grid.get((gx + dx, gz + dz), set())
        for bi in cand:
            b = buildings[bi]; p = b['p']; n = len(p) // 2
            if b.get('t') in ('pier', 'roof'): continue
            for i in range(n):
                ax, az, bx, bz = p[2 * i], p[2 * i + 1], p[2 * ((i + 1) % n)], p[2 * ((i + 1) % n) + 1]
                L = math.hypot(bx - ax, bz - az)
                if L < 3: continue
                d, tt, cx, cz = seg_dist(px, pz, ax, az, bx, bz)
                if d < 14 and (best is None or d < best[0]):
                    best = (d, bi, ax, az, bx, bz, cx, cz, L, tt)
        if not best: continue
        d, bi, ax, az, bx, bz, cx, cz, L, tt = best
        # dış normal (poligon x-doğu/z-güney düzleminde tutarlı yönde)
        nx, nz = (bz - az) / L, -(bx - ax) / L
        bc = centroid([(buildings[bi]['p'][k], buildings[bi]['p'][k + 1]) for k in range(0, len(buildings[bi]['p']), 2)])
        if (cx - bc[0]) * nx + (cz - bc[1]) * nz < 0:
            nx, nz = -nx, -nz
        w = min(L * 0.8, max(3.2, len(name) * 0.42), 9)
        # tabelayı kenar içinde tut
        half = w / 2 / L
        tt = max(half, min(1 - half, tt))
        sx, sz = ax + (bx - ax) * tt, az + (bz - az) * tt
        signs.append({'x': rnd(sx + nx * 0.12), 'z': rnd(sz + nz * 0.12), 'a': round(math.atan2(nx, nz), 3), 'w': rnd(w), 't': name,
                      'y': 3.6 if buildings[bi].get('shop') else 2.8})
        buildings[bi]['shop'] = 1

    # ---------- Kemal Paşa Caddesi rota noktaları ----------
    kp = [r for r in roads if r.get('n', '').startswith('Kemal Paşa')]
    data = {
        'source': 'OpenStreetMap katkıcıları (ODbL)',
        'origin': [LAT0, LON0],
        'bounds': [rnd(X0), rnd(Z0), rnd(X1), rnd(Z1)],
        'land': flat(land), 'coast': flat(coast),
        'buildings': buildings, 'roads': roads, 'areas': areas, 'rails': rails,
        'trees': flat(trees), 'lamps': flat(lamps), 'signs': signs,
    }
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, 'w', encoding='utf-8') as f:
        f.write('// Otomatik üretildi: tools/osm_hazirla.py — Harita verisi © OpenStreetMap katkıcıları, ODbL\n')
        f.write('export default ')
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
        f.write(';\n')
    print('Bina:', len(buildings), 'Yol:', len(roads), 'Alan:', len(areas), 'Ağaç:', len(trees), 'Lamba:', len(lamps), 'Tabela:', len(signs), 'Ray:', len(rails))
    print('Sınırlar:', data['bounds'], 'Dosya:', OUT, os.path.getsize(OUT), 'bayt')
    for r in kp:
        print('Kemal Paşa', r['k'], r['p'])
    print('Kıyı (iskele çevresi):', [(rnd(x), rnd(z)) for x, z in coast if math.hypot(x, z) < 600])
    print('Tramvay:', [r[:8] for r in rails])


if __name__ == '__main__':
    main()
