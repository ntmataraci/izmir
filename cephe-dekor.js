import * as T from './vendor/three.module.min.js';
import { GLTFLoader } from './vendor/GLTFLoader.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';

// Blender'da üretilen cephe modülleri (tools/blender_moduller.py → models/moduller/*.glb).
// Yerleşimler şehir kurulurken toplanır; modeller gelince hücre başına InstancedMesh olur.
// İki ayrıntı düzeyi: yakında Blender modeli, uzakta birkaç kutuluk sürüm (<tür>-uzak.glb).
// Kameradan uzak hücreler hiç çizilmez.
const CELL = 110;
//            yakın   uzak   uzak model
const LOD = {
  klima: [45, 150, 'klima-uzak'],
  anten: [90, 0, null],
  tente: [200, 0, null],
  'balkon-cam': [230, 0, null],
  'balkon-ferforje': [55, 260, 'balkon-ferforje-uzak'],
  'balkon-beton': [55, 260, 'balkon-beton-uzak'],
};

export function createFacadeDecor({ scene, lowPower = false }) {
  const placed = new Map(); // tür -> Map(hücre -> [{m, tint}])
  const m4 = new T.Matrix4(), q = new T.Quaternion(), eu = new T.Euler(), pos = new T.Vector3(), sc = new T.Vector3();
  const cells = []; // {x,z,near:[mesh],far:[mesh],lod}
  let ready = false, total = 0, error = null;
  const tris = { near: 0, far: 0 };

  // ry: modelin +z ekseni (duvardan dışarı) dünyada (sin ry, cos ry) yönüne bakar.
  function add(kind, x, y, z, ry, sx = 1, sy = 1, sz = 1, tint = null) {
    m4.compose(pos.set(x, y, z), q.setFromEuler(eu.set(0, ry, 0)), sc.set(sx, sy, sz));
    if (!placed.has(kind)) placed.set(kind, new Map());
    const key = Math.floor(x / CELL) + ',' + Math.floor(z / CELL);
    const byCell = placed.get(kind);
    if (!byCell.has(key)) byCell.set(key, []);
    byCell.get(key).push({ m: m4.clone(), tint });
    total++;
  }
  // Duvar kenarına göre: (ax,az)->(bx,bz) kenarında t metre ileride, dışarı bakan yüze.
  function onWall(kind, ax, az, bx, bz, t, y, out = 0, sx = 1, tint = null) {
    const L = Math.hypot(bx - ax, bz - az); if (L < .01) return;
    const dx = (bx - ax) / L, dz = (bz - az) / L, nx = -dz, nz = dx;
    add(kind, ax + dx * t + nx * out, y, az + dz * t + nz * out, Math.atan2(nx, nz), sx, 1, 1, tint);
  }

  function partsOf(gltf) {
    // Çizim çağrısını azaltmak için malzemeler köşe rengine işlenir ve en fazla üç grupta
    // birleştirilir: mat yüzeyler, metal, cam (saydam). Renk alan tente kumaşı ayrı kalır.
    const groups = new Map();
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse(o => {
      if (!o.isMesh) return;
      let g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld);
      for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k);
      if (g.index) g = g.toNonIndexed();
      const m = o.material, tint = /kumas_b/.test(m.name);
      const key = m.transparent ? 'cam' : tint ? 'tint' : m.metalness > .5 ? 'metal' : 'mat';
      const c = tint ? new T.Color(1, 1, 1) : m.color, n = g.attributes.position.count, col = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
      g.setAttribute('color', new T.BufferAttribute(col, 3));
      if (!groups.has(key)) groups.set(key, { key, material: m, geos: [] });
      groups.get(key).geos.push(g);
    });
    return [...groups.values()].map(({ key, material, geos }) => {
      const geometry = geos.length > 1 ? mergeGeometries(geos, false) : geos[0];
      let mat;
      if (key === 'cam') { mat = material.clone(); mat.depthWrite = false; mat.side = T.DoubleSide; mat.vertexColors = false; }
      else if (key === 'tint') { mat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .9, side: T.DoubleSide, vertexColors: true }); }
      else if (key === 'metal') mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .4, metalness: .7 });
      else mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .7 }); // tente kumaşı Blender'da çift yüzlü üretildi
      return { geometry, material: mat, tintable: key === 'tint', base: material.color.getHex(), tris: geometry.attributes.position.count / 3 };
    });
  }
  function instances(parts, list, kind, level) {
    const tc = new T.Color(), out = [];
    for (const p of parts) {
      const mesh = new T.InstancedMesh(p.geometry, p.material, list.length);
      list.forEach((it, i) => {
        mesh.setMatrixAt(i, it.m);
        if (p.tintable) mesh.setColorAt(i, tc.setHex(it.tint != null ? it.tint : p.base));
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.castShadow = !p.material.transparent && kind !== 'anten' && !(level === 'far' && kind === 'klima');
      mesh.receiveShadow = true;
      mesh.computeBoundingSphere();
      mesh.visible = false;
      scene.add(mesh); out.push(mesh);
      tris[level] += p.tris * list.length;
    }
    return out;
  }

  async function finish() {
    try {
      if (!placed.size) return;
      const loader = new GLTFLoader();
      const files = new Set();
      for (const k of placed.keys()) { files.add(k); if (LOD[k]?.[2]) files.add(LOD[k][2]); }
      const models = new Map(await Promise.all([...files].map(f => loader.loadAsync('./models/moduller/' + f + '.glb')
        .then(g => [f, partsOf(g)], e => { console.warn('Cephe modülü yüklenemedi:', f, e?.message || e); return [f, null]; }))));
      for (const [kind, byCell] of placed) {
        const near = models.get(kind), [nearD, farD, farName] = LOD[kind] || [300, 0, null];
        const far = farName ? models.get(farName) : null;
        if (!near) continue;
        for (const [key, list] of byCell) {
          const [cx, cz] = key.split(',').map(Number);
          const cell = { x: (cx + .5) * CELL, z: (cz + .5) * CELL, nearD, farD: far ? farD : 0, near: instances(near, list, kind, 'near'), far: far ? instances(far, list, kind, 'far') : [], state: -1 };
          cells.push(cell);
        }
      }
      ready = true;
    } catch (e) { error = e?.message || String(e); console.warn('Cephe modülleri kurulamadı:', e); }
  }

  let last = -1, enabled = true;
  function setEnabled(on) { enabled = on; last = -1; for (const c of cells) { c.state = -1; if (!on) for (const m of [...c.near, ...c.far]) m.visible = false; } }
  const pad = CELL * .71;
  function update(camera, now = performance.now()) {
    if (!ready || !enabled || !camera || now - last < 250) return;
    last = now;
    const { x, z } = camera.position, k = lowPower ? .6 : 1;
    for (const c of cells) {
      const d = Math.hypot(c.x - x, c.z - z);
      // 0 gizli, 1 yakın modeli, 2 uzak modeli. Hücre içinde iki düzey birlikte olabilir:
      // hücrenin yakın kenarı yakın mesafede ise ayrıntılı, uzak kenarı da sınırı aşıyorsa ikisi.
      const nearOn = d - pad < c.nearD * k;
      const farOn = c.farD > 0 && d + pad > c.nearD * k && d - pad < c.farD * k;
      const state = (nearOn ? 1 : 0) | (farOn ? 2 : 0);
      if (state === c.state) continue;
      c.state = state;
      for (const m of c.near) m.visible = nearOn;
      // Ayrıntılı model görünürken uzak kutular aynı yerde çakışmasın.
      for (const m of c.far) m.visible = farOn && !nearOn;
    }
  }

  const api = { add, onWall, finish, update, setEnabled, get stats() { let vis = 0, meshes = 0; for (const c of cells) for (const m of [...c.near, ...c.far]) if (m.visible) { meshes++; vis += m.geometry.attributes.position.count / 3 * m.count; } return { visible: { tris: Math.round(vis), meshes }, placed: total, cells: cells.length, ready, error, tris: { near: Math.round(tris.near), far: Math.round(tris.far) }, kinds: Object.fromEntries([...placed].map(([k, v]) => [k, [...v.values()].reduce((n, l) => n + l.length, 0)])) }; } };
  globalThis.__cepheDekor = api; // test kancası
  return api;
}
