// Dünyayı parçalara böler: görüş mesafesinin dışındaki parçalar çizilmez.
// • Küçük/orta nesneler (bina blokları, dükkânlar, süsler) tek tek uzaklığa göre gizlenir.
// • Bütün şehre yayılmış sabit örnekli kümeler (ağaçlar, direkler…) 200 m'lik karelere bölünür;
//   her kare kendi başına gizlenir ve kameranın görmediği kareler hiç çizilmez.
// • Uzağa ışınlanınca kısa bir "Yükleniyor…" perdesi açılır; yeni bölgenin parçaları hazırlanır.
// Gizleme 'layers' ile yapılır: başka kodların .visible açıp kapamasıyla çakışmaz.
import * as T from './vendor/three.module.min.js';

const CELL = 200;
const CSS = `#chunk-load{position:fixed;inset:0;z-index:60;display:grid;place-items:center;background:rgba(14,22,30,.72);
  color:#eef4f8;font:700 20px/1.3 system-ui,sans-serif;letter-spacing:.02em;opacity:0;pointer-events:none;transition:opacity .18s}
#chunk-load.on{opacity:1;pointer-events:auto}`;

export function createChunks({ scene, renderer, coarse = false }) {
  const style = document.createElement('style'); style.textContent = CSS; document.head.append(style);
  const veil = document.createElement('div'); veil.id = 'chunk-load'; veil.textContent = 'Yükleniyor…'; document.body.append(veil);

  const MAX = coarse ? 900 : 1500, MIN = coarse ? 300 : 400;
  let far = coarse ? 550 : 850;
  try { const saved = +sessionStorage.getItem('karsiyaka-gorus'); if (saved >= MIN && saved <= MAX) far = saved; } catch { }

  const items = [];          // {o, c: yerel merkez, r: yerel yarıçap, mask}
  const known = new WeakSet();
  const splits = [];         // {src, cells:[InstancedMesh], version, colorVersion}
  const v = new T.Vector3();
  let scanT = 2.5, cullT = 0, started = false, last = null, veilT = 0, fogRef = null, fogBase = 0;

  function radiusOf(o) {
    if (o.isInstancedMesh) { if (!o.boundingSphere) o.computeBoundingSphere(); return o.boundingSphere; }
    const g = o.geometry; if (!g?.attributes?.position) return null;
    if (!g.boundingSphere) g.computeBoundingSphere();
    return g.boundingSphere;
  }

  // Nesnenin ekranda seçilebildiği en uzak mesafe: küçük süsler yakında, binalar görüş sınırına kadar.
  // Dükkân ve ev içleri yalnız önlerinden geçerken çizilir.
  const mm = new T.Matrix4();
  function reach(o) {
    for (let p = o; p; p = p.parent) if (/^Dükkân/.test(p.name)) return 48;
    let size = o.geometry.boundingSphere?.radius ?? 1;
    if (!o.geometry.boundingSphere) { o.geometry.computeBoundingSphere(); size = o.geometry.boundingSphere.radius; }
    if (o.isInstancedMesh) {
      let k = 0; const step = Math.max(1, Math.floor(o.count / 40));
      for (let i = 0; i < o.count; i += step) { o.getMatrixAt(i, mm); k = Math.max(k, mm.getMaxScaleOnAxis()); }
      size *= k || 1;
    }
    size *= o.matrixWorld.getMaxScaleOnAxis();
    return Math.max(50, size * 170);
  }

  // Şehir çapındaki sabit örnek kümesini 200 m'lik karelere böl.
  function split(o) {
    o.updateWorldMatrix(true, false);
    const m = new T.Matrix4(), w = new T.Matrix4(), p = new T.Vector3(), buckets = new Map();
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m); w.multiplyMatrices(o.matrixWorld, m); p.setFromMatrixPosition(w);
      const k = Math.floor(p.x / CELL) + ',' + Math.floor(p.z / CELL);
      let b = buckets.get(k); if (!b) buckets.set(k, b = []); b.push(i);
    }
    if (buckets.size < 3) return false;
    const cells = [], c = new T.Color();
    for (const list of buckets.values()) {
      const cell = new T.InstancedMesh(o.geometry, o.material, list.length);
      cell.castShadow = o.castShadow; cell.receiveShadow = o.receiveShadow;
      cell.renderOrder = o.renderOrder; if (o.customDepthMaterial) cell.customDepthMaterial = o.customDepthMaterial; cell.name = (o.name || 'küme') + '-parça';
      list.forEach((i, j) => {
        o.getMatrixAt(i, m); cell.setMatrixAt(j, m);
        if (o.instanceColor) { o.getColorAt(i, c); cell.setColorAt(j, c); }
      });
      cell.computeBoundingSphere();
      cell.userData.chunkPart = true;
      o.add(cell); // kaynakla aynı yerde durur; kaynak gizlenirse parçaları da gizlenir
      cells.push(cell);
      known.add(cell); items.push({ o: cell, c: cell.boundingSphere.center.clone(), r: cell.boundingSphere.radius, mask: cell.layers.mask, max: reach(cell) });
    }
    const mask = o.layers.mask; o.layers.mask = 0;
    splits.push({ src: o, cells, mask, version: o.instanceMatrix.version, colorVersion: o.instanceColor?.version ?? -1 });
    return true;
  }

  // Kaynak kodu kümeyi sonradan değiştirirse bölmeyi bırak, aslını geri getir.
  function checkSplits() {
    for (let i = splits.length - 1; i >= 0; i--) {
      const s = splits[i];
      if (s.src.instanceMatrix.version === s.version && (s.src.instanceColor?.version ?? -1) === s.colorVersion && s.src.parent) continue;
      for (const cell of s.cells) { s.src.remove(cell); cell.layers.mask = 0; }
      s.src.layers.mask = s.mask;
      splits.splice(i, 1);
    }
  }

  function scan() {
    scene.updateMatrixWorld();
    scene.traverse(o => {
      if (known.has(o)) return;
      if (!(o.isMesh || o.isPoints || o.isLine) || o.isSkinnedMesh || o.userData.chunkPart) return;
      known.add(o);
      if (o.frustumCulled === false) return; // gökyüzü, kalabalık gibi her zaman çizilmesi gerekenler
      const bs = radiusOf(o); if (!bs || !isFinite(bs.radius)) return;
      const r = bs.radius * o.matrixWorld.getMaxScaleOnAxis();
      if (o.isInstancedMesh) {
        if (o.instanceMatrix.usage === T.DynamicDrawUsage) return; // hareketli kümeler
        if (r > 300) { if (o.count >= 48 && split(o)) return; return; }
      }
      if (r > 300) return; // zemin, deniz, uzun yollar: her zaman
      items.push({ o, c: bs.center.clone(), r: bs.radius, mask: o.layers.mask || 1, max: reach(o) });
    });
  }

  function cull(cam) {
    const cx = cam.x, cz = cam.z, zoom = cam.y > 60 ? 6 : 1; // kuş bakışında geniş tut
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i], o = it.o;
      if (!o.parent) { items.splice(i, 1); continue; } // sahneden çıkarılmış
      if (it.frozen) o.updateMatrix(); // gizliyken yerinden oynamışsa yakala
      v.copy(it.c).applyMatrix4(o.matrixWorld);
      const r = it.r * o.matrixWorld.getMaxScaleOnAxis();
      const d = Math.hypot(v.x - cx, v.z - cz) - r;
      const want = d < Math.min(far, it.max * zoom) ? it.mask : 0;
      if (o.layers.mask !== want) {
        if (o.layers.mask !== 0 && o.layers.mask !== it.mask) it.mask = o.layers.mask; // başka kod katman değiştirdiyse
        o.layers.mask = want;
        // Gizli nesnenin yerel matrisi her karede yeniden hesaplanmasın.
        if (!want && o.matrixAutoUpdate) { o.matrixAutoUpdate = false; it.frozen = true; }
        else if (want && it.frozen) { o.matrixAutoUpdate = true; it.frozen = false; }
      }
    }
  }

  // Uzaktaki parçalar sisle yumuşakça kaybolsun (pat diye belirmesinler).
  function fog() {
    const f = scene.fog; if (!f || f.density === undefined) return;
    if (f !== fogRef) { fogRef = f; fogBase = f.density; }
    f.density = Math.max(fogBase, 1.25 / far);
  }

  let clock = 0;
  function update(camera) {
    if (!camera) return;
    const now = performance.now(), dt = clock ? Math.min(3, (now - clock) / 1000) : .016; clock = now;
    const pos = camera.position;
    scanT -= dt; cullT -= dt;
    if (!started) { if (scanT > 0) return; started = true; scanT = 0; }
    if (scanT <= 0) { scanT = 4; scan(); checkSplits(); cullT = 0; }
    const jump = last && Math.hypot(pos.x - last.x, pos.z - last.z) > 150;
    if (jump) {
      // Başka bölgeye ışınlanma: perdeyi aç, yeni parçaları hazırla.
      cullT = 0; veil.classList.add('on'); veilT = .45;
      scan();
      cull(pos);
      try { renderer.compileAsync?.(scene, camera).catch(() => { }); } catch { }
    }
    if (cullT <= 0) { cullT = .2; cull(pos); }
    fog();
    if (veilT > 0 && (veilT -= dt) <= 0) veil.classList.remove('on');
    (last ??= new T.Vector3()).copy(pos);
  }

  function setFar(d) {
    d = Math.round(Math.min(MAX, Math.max(MIN, d)));
    if (d === far) return;
    far = d; cullT = 0;
    try { sessionStorage.setItem('karsiyaka-gorus', far); } catch { }
  }

  return {
    update, setFar,
    get far() { return far; }, get min() { return MIN; }, get max() { return MAX; },
    get stats() { return { items: items.length, hidden: items.filter(i => i.o.layers.mask === 0).length, splits: splits.length }; },
  };
}
