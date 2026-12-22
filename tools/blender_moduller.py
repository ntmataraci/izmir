# Karşıyaka cephe modülleri: Blender'da arayüzsüz üretilir, GLB olarak models/moduller/ içine yazılır.
# Çalıştırma (PowerShell):
#   & "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --factory-startup --python tools\blender_moduller.py
#
# Koordinatlar Three.js düzeninde yazılır: x sağa, y yukarı, z duvardan dışarı.
# Her modülün orijini duvar yüzeyinde, alt kenarın ortasındadır.
import bpy, bmesh, math, os
from mathutils import Matrix, Vector

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'models', 'moduller')
os.makedirs(OUT, exist_ok=True)

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

MATS = {}
def mat(name, color, rough=.6, metal=0.0, alpha=1.0):
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value = (*color, 1)
    p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metal
    if alpha < 1:
        p.inputs['Alpha'].default_value = alpha
        try: m.surface_render_method = 'BLENDED'
        except Exception: pass
    MATS[name] = m
    return m

def srgb(h):
    def c(v):
        v /= 255
        return v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4
    return (c((h >> 16) & 255), c((h >> 8) & 255), c(h & 255))

def to_b(x, y, z):  # three (x,y,z) -> blender (x,-z,y)
    return Vector((x, -z, y))

class Part:
    """Tek modülün tüm parçaları: malzeme başına bir bmesh."""
    def __init__(self, name):
        self.name = name; self.meshes = {}
    def bm(self, m):
        if m.name not in self.meshes: self.meshes[m.name] = (bmesh.new(), m)
        return self.meshes[m.name][0]
    def box(self, m, x, y, z, w, h, d, rx=0.0, ry=0.0):
        """Merkez (x,y,z) three düzeninde; w=x, h=y, d=z ölçüleri."""
        b = self.bm(m)
        res = bmesh.ops.create_cube(b, size=1.0)
        vs = res['verts']
        bmesh.ops.scale(b, vec=Vector((w, d, h)), verts=vs)
        if rx: bmesh.ops.rotate(b, cent=Vector(), matrix=Matrix.Rotation(-rx, 3, 'X'), verts=vs)
        if ry: bmesh.ops.rotate(b, cent=Vector(), matrix=Matrix.Rotation(ry, 3, 'Z'), verts=vs)
        bmesh.ops.translate(b, vec=to_b(x, y, z), verts=vs)
    def cyl(self, m, x, y, z, r, length, axis='z', seg=12, r2=None):
        b = self.bm(m)
        res = bmesh.ops.create_cone(b, cap_ends=True, cap_tris=False, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=length)
        vs = res['verts']
        # Blender'da koni Z (=three y) ekseninde. Eksen seçimi:
        if axis == 'z': bmesh.ops.rotate(b, cent=Vector(), matrix=Matrix.Rotation(math.pi / 2, 3, 'X'), verts=vs)
        elif axis == 'x': bmesh.ops.rotate(b, cent=Vector(), matrix=Matrix.Rotation(math.pi / 2, 3, 'Y'), verts=vs)
        bmesh.ops.translate(b, vec=to_b(x, y, z), verts=vs)
    def torus(self, m, x, y, z, R, r, seg=24, rseg=6):
        """Duvara paralel (xy düzleminde) halka; ızgara çerçevesi için."""
        b = self.bm(m); ring = []
        for i in range(seg):
            a = 2 * math.pi * i / seg; row = []
            for j in range(rseg):
                t = 2 * math.pi * j / rseg
                rr = R + r * math.cos(t)
                row.append(b.verts.new(to_b(x + rr * math.cos(a), y + rr * math.sin(a), z + r * math.sin(t))))
            ring.append(row)
        for i in range(seg):
            for j in range(rseg):
                a, c = ring[i][j], ring[(i + 1) % seg][j]
                d, e = ring[(i + 1) % seg][(j + 1) % rseg], ring[i][(j + 1) % rseg]
                b.faces.new((a, c, d, e))
    def sheet(self, m, pts_fn, nu, nv):
        """Parametrik yüzey (tente kumaşı). pts_fn(u,v)->three (x,y,z); çift yüzlü olsun diye kalınlık verilir."""
        b = self.bm(m); grid = []
        for i in range(nu + 1):
            row = []
            for j in range(nv + 1):
                row.append(b.verts.new(to_b(*pts_fn(i / nu, j / nv))))
            grid.append(row)
        for i in range(nu):
            for j in range(nv):
                b.faces.new((grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]))
    def build(self, bevel=0.0):
        objs = []
        for key, (b, m) in self.meshes.items():
            me = bpy.data.meshes.new(self.name + '_' + key)
            bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-5)
            b.normal_update(); b.to_mesh(me); b.free()
            me.materials.append(m)
            ob = bpy.data.objects.new(self.name + '_' + key, me)
            bpy.context.scene.collection.objects.link(ob)
            if bevel and key in ('plastik', 'beton'):
                mod = ob.modifiers.new('bevel', 'BEVEL'); mod.width = bevel; mod.segments = 1; mod.limit_method = 'ANGLE'
                mod.harden_normals = False
            for poly in me.polygons: poly.use_smooth = False
            objs.append(ob)
        return objs

def export(name):
    path = os.path.join(OUT, name + '.glb')
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=True,
                              export_yup=True, export_materials='EXPORT', export_normals=True, export_texcoords=False)
    print('YAZILDI', path, os.path.getsize(path))

# ---------------------------------------------------------------- malzemeler
def mats():
    MATS.clear()
    return dict(
        plastik=mat('plastik', srgb(0xeeeeea), .45),
        koyu=mat('koyu', srgb(0x2a2d30), .5, .2),
        metal=mat('metal', srgb(0x8f979c), .35, .85),
        ferforje=mat('ferforje', srgb(0x2f3336), .45, .6),
        beton=mat('beton', srgb(0xe9e4da), .85),
        cam=mat('cam', srgb(0x9fc0cc), .08, .1, .38),
        kumas_a=mat('kumas_a', srgb(0xf3efe3), .9),
        kumas_b=mat('kumas_b', srgb(0x2f6b58), .9),
        toprak=mat('toprak', srgb(0xb4643c), .8),
        yaprak=mat('yaprak', srgb(0x4f7d3c), .8),
    )

# ---------------------------------------------------------------- klima dış ünitesi (0.82 x 0.56 x 0.30)
def klima():
    reset(); M = mats(); p = Part('klima')
    W, H, D, Y0 = .82, .56, .28, .0
    p.box(M['plastik'], 0, Y0 + H / 2, .06 + D / 2, W, H, D)
    # ön ızgara: koyu disk + metal halkalar + ızgara çubukları
    cx, cy, fz = -.1, Y0 + H / 2, .06 + D + .004
    p.cyl(M['koyu'], cx, cy, fz, .2, .008, 'z', 28)
    for R in (.07, .13, .19): p.torus(M['metal'], cx, cy, fz + .006, R, .006, 20, 3)
    p.box(M['metal'], cx, cy, fz + .008, .4, .01, .01)  # yatay
    p.box(M['metal'], cx, cy, fz + .008, .01, .4, .01)  # dikey
    # sağ panel: servis kapağı ve boru çıkışı
    p.box(M['plastik'], .3, Y0 + .17, .06 + D + .01, .14, .16, .02)
    p.cyl(M['metal'], .3, Y0 + .16, .06 + D / 2, .012, .5, 'x', 8)
    p.cyl(M['plastik'], .34, Y0 + .08, .03, .018, .12, 'z', 8)
    # yan havalandırma çizgileri
    for k in range(6): p.box(M['koyu'], -W / 2 - .002, Y0 + .1 + k * .065, .06 + D / 2, .006, .02, D * .8)
    # duvar konsolu
    for sx in (-.3, .3):
        p.box(M['metal'], sx, Y0 - .02, .2, .035, .035, .4)
        p.box(M['metal'], sx, Y0 + .12, .01, .035, .3, .035)
        p.box(M['metal'], sx, Y0 + .05, .12, .025, .025, .3, rx=-.75)
    # yoğuşma suyu borusu aşağı
    p.cyl(M['plastik'], .36, Y0 - .3, .1, .01, .6, 'y', 6)
    p.build(bevel=.012); export('klima')

# ---------------------------------------------------------------- balkon: 2.4 m genişlik, 1.15 m derinlik
def balkon(name, rail):
    reset(); M = mats(); p = Part(name)
    W, D = 2.4, 1.15
    p.box(M['beton'], 0, .08, D / 2, W, .16, D)            # döşeme
    p.box(M['beton'], 0, .17, D - .03, W, .04, .1)          # su damlalığı
    if rail == 'ferforje':
        for z, y, w, d in ((D - .04, 1.02, W, .045), (D - .04, .3, W, .03)):
            p.box(M['ferforje'], 0, y, z, w, .045, d)
        n = int(W / .12)
        for i in range(n + 1):
            x = -W / 2 + .03 + i * (W - .06) / n
            p.box(M['ferforje'], x, .65, D - .04, .018, .72, .018)
        for s in (-1, 1):  # yan korkuluklar
            p.box(M['ferforje'], s * (W / 2 - .02), 1.02, D / 2, .045, .045, D)
            for k in range(1, 8):
                p.box(M['ferforje'], s * (W / 2 - .02), .65, k * D / 8, .018, .72, .018)

    elif rail == 'cam':
        p.box(M['cam'], 0, .62, D - .05, W - .08, .8, .02)
        p.box(M['metal'], 0, 1.04, D - .05, W, .05, .06)
        for s in (-1, 1):
            p.box(M['cam'], s * (W / 2 - .04), .62, D / 2, .02, .8, D - .1)
            p.box(M['metal'], s * (W / 2 - .04), 1.04, D / 2, .06, .05, D)
        for x in (-W / 2 + .04, -W / 6, W / 6, W / 2 - .04):
            p.box(M['metal'], x, .62, D - .05, .04, .84, .04)
    else:  # dolu beton parapet (60'lar-70'ler İzmir apartmanı)
        p.box(M['beton'], 0, .6, D - .06, W, .88, .12)
        p.box(M['beton'], 0, 1.06, D - .06, W + .04, .06, .18)
        for s in (-1, 1):
            p.box(M['beton'], s * (W / 2 - .06), .6, D / 2, .12, .88, D - .12)
        p.box(M['metal'], 0, 1.2, D - .06, W - .1, .025, .025)  # çamaşır teli için demir
    # Bazılarında saksı
    if rail != 'cam':
        for x in (-.8, .55):
            p.cyl(M['toprak'], x, .33, D - .3, .13, .3, 'y', 10, .1)
            p.cyl(M['yaprak'], x, .55, D - .3, .17, .22, 'y', 8, .06)
    p.build(bevel=.01 if rail == 'beton' else .0); export(name)

# ---------------------------------------------------------------- tente: 1 m genişlik birimi (x ölçeklenir), 1.5 m açılım
def tente():
    reset(); M = mats(); p = Part('tente')
    W, A = 1.0, 1.45
    stripes = 8
    for s in range(stripes):
        x0, x1 = -W / 2 + s * W / stripes, -W / 2 + (s + 1) * W / stripes
        m = M['kumas_a'] if s % 2 == 0 else M['kumas_b']
        def f(u, v, x0=x0, x1=x1):
            # v: duvardan uca; hafif bombeli iniş
            z = .05 + v * A
            y = -v * .55 - math.sin(v * math.pi) * .06
            return (x0 + (x1 - x0) * u, y, z)
        p.sheet(m, f, 1, 6)
        # sarkan saçak (dalgalı alt kenar)
        def g(u, v, x0=x0, x1=x1):
            x = x0 + (x1 - x0) * u
            y = -.55 - v * (.2 + .05 * math.cos(u * math.pi * 2))
            return (x, y, .05 + A)
        p.sheet(m, g, 3, 1)
    # alt yüzler (çift taraflı görünsün)
    for s in range(stripes):
        x0, x1 = -W / 2 + s * W / stripes, -W / 2 + (s + 1) * W / stripes
        m = M['kumas_a'] if s % 2 == 0 else M['kumas_b']
        p.sheet(m, lambda u, v, x0=x0, x1=x1: (x0 + (x1 - x0) * (1 - u), -v * .55 - math.sin(v * math.pi) * .06 - .006, .05 + v * A), 1, 6)
        p.sheet(m, lambda u, v, x0=x0, x1=x1: (x0 + (x1 - x0) * (1 - u), -.55 - v * .22, .05 + A - .006), 1, 1)
    p.box(M['metal'], 0, -.57, .05 + A, W, .03, .03)  # ön boru
    p.box(M['metal'], 0, 0, .04, W, .08, .08)          # sarma kutusu
    p.build(); export('tente')

# ---------------------------------------------------------------- çanak anten (çatı/duvar)
def anten():
    reset(); M = mats(); p = Part('anten')
    b = p.bm(M['plastik'])
    seg, rings, R, depth = 24, 5, .32, .09
    verts = []
    for j in range(rings + 1):
        rr = R * j / rings; row = []
        for i in range(seg):
            a = 2 * math.pi * i / seg
            x, y = rr * math.cos(a), rr * math.sin(a)
            zz = depth * (rr / R) ** 2
            # çanak duvardan dışarı ve hafif yukarı bakar
            row.append(b.verts.new(to_b(x, .75 + y, .35 + zz)))
        verts.append(row)
    for j in range(rings):
        for i in range(seg):
            b.faces.new((verts[j][i], verts[j][(i + 1) % seg], verts[j + 1][(i + 1) % seg], verts[j + 1][i]))
    p.cyl(M['metal'], 0, .75, .25, .02, .2, 'z', 8)            # arka bağlantı
    p.box(M['metal'], 0, .4, .14, .04, .75, .04)              # direk
    p.box(M['metal'], 0, .75, .14, .12, .08, .2)
    p.cyl(M['metal'], 0, .58, .55, .008, .45, 'z', 6)          # LNB kolu
    p.box(M['koyu'], 0, .66, .78, .05, .07, .09)               # LNB
    p.box(M['metal'], 0, .03, .1, .3, .06, .3)                 # taban
    p.build(); export('anten')

# ---------------------------------------------------------------- uzak sürümler (LOD): 12-60 üçgen
def uzak():
    reset(); M = mats(); p = Part('klima-uzak')
    p.box(M['plastik'], 0, .28, .2, .82, .56, .28)
    p.box(M['koyu'], -.1, .28, .345, .38, .38, .01)
    p.build(); export('klima-uzak')
    W, D = 2.4, 1.15
    reset(); M = mats(); p = Part('balkon-ferforje-uzak')
    p.box(M['beton'], 0, .08, D / 2, W, .16, D)
    p.box(M['ferforje'], 0, .66, D - .04, W, .74, .02)
    p.box(M['ferforje'], 0, 1.02, D - .04, W, .05, .05)
    for s in (-1, 1): p.box(M['ferforje'], s * (W / 2 - .02), .66, D / 2, .02, .74, D)
    p.build(); export('balkon-ferforje-uzak')
    reset(); M = mats(); p = Part('balkon-beton-uzak')
    p.box(M['beton'], 0, .08, D / 2, W, .16, D)
    p.box(M['beton'], 0, .6, D - .06, W, .92, .14)
    for s in (-1, 1): p.box(M['beton'], s * (W / 2 - .06), .6, D / 2, .12, .92, D - .12)
    p.build(); export('balkon-beton-uzak')

klima()
uzak()
balkon('balkon-ferforje', 'ferforje')
balkon('balkon-cam', 'cam')
balkon('balkon-beton', 'beton')
tente()
anten()
print('TAMAM')
