import * as T from './vendor/three.module.min.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';
import { agacMevsimi, mevsimYapragi, leafMats } from './bahcelievler.js';

// Mevsim sahnesi: ağaç değerlerinin yumuşak geçişi, yerdeki ve havadaki yapraklar, kışın sahildeki
// kardan adamlar, kar yığınları ve kar topu oynayanlar. Kar topu savaşı oyunu: kar-topu.js.
const HEDEF = {
  kis: { sik: .1, sari: .75, cicek: 0, yaprak: .22, tac: 0 },
  bahar: { sik: 1, sari: 0, cicek: 1, yaprak: 0, tac: .8 },
  yaz: { sik: 1, sari: 0, cicek: 0, yaprak: 0, tac: 0 },
  sonbahar: { sik: .62, sari: 1, cicek: 0, yaprak: 1, tac: 0 }
};
// Ağacın kendine özgü tonu; aynı formül yaprak gölgelendiricisinde de var (bahcelievler.js).
const ton = (x, z) => Math.min(1, Math.max(0, .5 + .4 * (Math.sin(x * .23 + z * .11) + Math.sin(z * .29 - x * .17))));
const rasgele = (a = 0, b = 1) => a + Math.random() * (b - a);

// Kar topu savaşı alanı: merkez, u (kıyı boyu) ve v yönleri.
const A = 2.5;
export const ALAN = { x: -107, z: 121, u: [Math.cos(A), Math.sin(A)], v: [-Math.sin(A), Math.cos(A)] };
export const alanda = (u, v) => [ALAN.x + ALAN.u[0] * u + ALAN.v[0] * v, ALAN.z + ALAN.u[1] * u + ALAN.v[1] * v];
export const yerel = (x, z) => { const a = x - ALAN.x, b = z - ALAN.z; return [a * ALAN.u[0] + b * ALAN.u[1], a * ALAN.v[0] + b * ALAN.v[1]]; };
// Kar duvarları: [u, v, genişlik (v boyunca), yükseklik]
export const DUVAR = [[8.5, -2.9, 3.2, 1.02], [8.5, 2.9, 3.2, 1.02], [-4, -5.1, 2.1, 1.08], [-4, -1.7, 2.1, 1.08], [-4, 1.7, 2.1, 1.08], [-4, 5.1, 2.1, 1.08]];

function doku(n, draw) { const c = document.createElement('canvas'); c.width = c.height = n; draw(c.getContext('2d'), n); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
function yaprakCiz(g, x, y, r, a, renk) {
  g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = renk; g.beginPath(); g.moveTo(-r, 0);
  g.quadraticCurveTo(-r * .1, -r * .75, r, 0); g.quadraticCurveTo(-r * .1, r * .75, -r, 0); g.fill();
  g.strokeStyle = 'rgba(60,30,10,.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-r * 1.25, 0); g.lineTo(r * .8, 0); g.stroke(); g.restore();
}
const SARI = ['#d9962a', '#c9701f', '#a8481b', '#e2b23c', '#8a5a2a', '#b9852f', '#94321a'], PEMBE = ['#f6c6d6', '#fbe3ea', '#fff6f4', '#efaac4'];
const serpinti = renkler => doku(512, (g, n) => {
  for (let i = 0; i < 520; i++) {
    const r = Math.pow(Math.random(), .62) * n * .47, a = Math.random() * 6.283;
    yaprakCiz(g, n / 2 + Math.cos(a) * r, n / 2 + Math.sin(a) * r, renkler === PEMBE ? rasgele(3, 5) : rasgele(5, 9.5), Math.random() * 6.283, renkler[Math.floor(Math.random() * renkler.length)]);
  }
});
// Yer serpintisi kaldırım ve yol arasındaki birkaç santimlik farka gömülmesin diye derinlikte öne alınır.
function yerMalzemesi(map, extra = {}) {
  const m = new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 1, ...extra });
  m.customProgramCacheKey = () => 'yer-serpinti';
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 one=projectionMatrix*vec4(mvPosition.xyz*(1.-min(.5,.3/max(.6,length(mvPosition.xyz)))),1.);
      gl_Position.z=one.z/one.w*gl_Position.w;`);
  };
  return m;
}

// ---------------------------------------------------------------- kar topları (oyun ve sahildeki gruplar ortak kullanır)
export function createSnowballs(scene) {
  const beyaz = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .9, emissive: 0xaebccb, emissiveIntensity: .25 });
  const N = 48, M = 220, top = new T.InstancedMesh(new T.IcosahedronGeometry(.075, 1), beyaz, N), toz = new T.InstancedMesh(new T.IcosahedronGeometry(.03, 0), beyaz, M);
  for (const m of [top, toz]) { m.frustumCulled = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.count = 0; scene.add(m); }
  top.castShadow = true;
  const list = [], parca = [], mat = new T.Matrix4(), v = new T.Vector3(), q = new T.Quaternion(), s = new T.Vector3();
  function dagil(p, n = 14, guc = 1) {
    for (let i = 0; i < n && parca.length < M; i++) parca.push({ p: p.clone(), v: new T.Vector3(rasgele(-1, 1), rasgele(.2, 1.7), rasgele(-1, 1)).multiplyScalar(1.7 * guc), t: rasgele(.45, .8), k: rasgele(.5, 1.5) });
  }
  return {
    G: 5.4,
    // hit(p): true dönerse top orada dağılır.
    at(from, vel, hit) { if (list.length < N) list.push({ p: from.clone(), v: vel.clone(), hit, t: 0 }); },
    dagil,
    update(dt) {
      for (let i = list.length - 1; i >= 0; i--) {
        const b = list[i]; b.t += dt;
        // Hızlı top ince hedefi atlamasın: iki küçük adım.
        let bitti = b.t > 4;
        for (let k = 0; k < 2 && !bitti; k++) {
          b.v.y -= 5.4 * dt / 2; b.p.addScaledVector(b.v, dt / 2);
          if (b.p.y < .1 || b.hit?.(b.p, b)) { b.p.y = Math.max(.1, b.p.y); dagil(b.p); bitti = true; }
        }
        if (bitti) list.splice(i, 1);
      }
      for (let i = parca.length - 1; i >= 0; i--) { const f = parca[i]; f.t -= dt; f.v.y -= 6 * dt; f.p.addScaledVector(f.v, dt); if (f.t <= 0 || f.p.y < .05) parca.splice(i, 1); }
      top.count = list.length; toz.count = parca.length;
      list.forEach((b, i) => top.setMatrixAt(i, mat.makeTranslation(b.p.x, b.p.y, b.p.z)));
      parca.forEach((f, i) => toz.setMatrixAt(i, mat.compose(v.copy(f.p), q, s.setScalar(f.k * Math.min(1, f.t * 3)))));
      top.instanceMatrix.needsUpdate = toz.instanceMatrix.needsUpdate = true;
    }
  };
}

// Kalabalıktaki kişiye atış pozu: w.atis 0…1 (gerilme → bırakma), w.egil 0…1 (kar alma).
const a = new T.Vector3(), b = new T.Vector3(), d = new T.Vector3(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), YUKARI = new T.Vector3(0, 1, 0);
const EGILEN = ['Spine1', 'Spine2', 'LeftArm', 'LeftForeArm', 'RightArm', 'RightForeArm'];
// Animasyon değeri değişmeyen kemiği yeniden yazmaz; poz üst üste binmesin diye mikserden önce geri alınır.
export function karPozuGeri(root) {
  const e = root.userData.karEski; if (!e) return;
  for (const [o, q] of e) o.quaternion.copy(q);
  root.userData.karEski = null;
}
export function karPozu(root, w) {
  if (w.atis == null && !w.egil) return;
  const K = root.userData.karKemik ??= (() => { const o = {}; root.traverse(n => { if (n.isBone) o[n.name.replace(/^mixamorig:?/, '')] = n; }); return o; })();
  root.userData.karEski = EGILEN.filter(n => K[n]).map(n => [K[n], K[n].quaternion.clone()]);
  root.updateMatrixWorld(true);
  const don = (o, dunya) => { o.parent.getWorldQuaternion(q2); o.quaternion.premultiply(q2.clone().invert().multiply(dunya).multiply(q2)); o.updateWorldMatrix(false, true); };
  const nisan = (o, c, yon) => { o.getWorldPosition(a); c.getWorldPosition(b); don(o, q1.setFromUnitVectors(b.sub(a).normalize(), yon.normalize())); };
  const fx = Math.sin(w.yaw), fz = Math.cos(w.yaw), sag = new T.Vector3(-fz, 0, fx), yon = (ileri, yukari, yan) => d.set(fx * ileri + sag.x * yan, yukari, fz * ileri + sag.z * yan);
  if (w.egil) {
    don(K.Spine1, q1.setFromAxisAngle(sag, -.75 * w.egil)); don(K.Spine2 ?? K.Spine1, q1.setFromAxisAngle(sag, -.3 * w.egil));
    for (const s of ['Left', 'Right']) { nisan(K[s + 'Arm'], K[s + 'ForeArm'], yon(.45, -1, s === 'Left' ? -.15 : .15)); nisan(K[s + 'ForeArm'], K[s + 'Hand'], yon(.55, -1, 0)); }
    return;
  }
  const t = w.atis, k = T.MathUtils.smoothstep(t, .45, .8);
  don(K.Spine1, q1.setFromAxisAngle(YUKARI, (1 - k) * -.4 + k * .35));
  nisan(K.RightArm, K.RightForeArm, yon(-.55 + 1.5 * k, .55 - .35 * k, .55 - .35 * k));
  nisan(K.RightForeArm, K.RightHand, yon(-.45 + 1.7 * k, .95 - 1.25 * k, .1));
  nisan(K.LeftArm, K.LeftForeArm, yon(.8 - .9 * k, -.05 - .6 * k, -.3));
}

// ---------------------------------------------------------------- kardan adam
function boyali(geo, hex) { const c = new T.Color(hex), n = geo.attributes.position.count, col = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(col, i * 3); geo.setAttribute('color', new T.BufferAttribute(col, 3)); return geo.index ? geo.toNonIndexed() : geo; }
function kardanAdam(tur) {
  const p = [], kar = 0xf4f8fc, komur = 0x17191c, ekle = (g, c, x = 0, y = 0, z = 0) => p.push(boyali(g.translate(x, y, z), c));
  ekle(new T.SphereGeometry(.52, 20, 14).scale(1, .88, 1), kar, 0, .42); ekle(new T.SphereGeometry(.37, 18, 12).scale(1, .92, 1), kar, 0, 1.03); ekle(new T.SphereGeometry(.255, 18, 12), kar, 0, 1.5);
  for (const s of [-1, 1]) {
    ekle(new T.SphereGeometry(.03, 8, 6), komur, s * .085, 1.565, .235);
    ekle(new T.CylinderGeometry(.012, .02, .62, 6).rotateZ(s * -1.05), 0x5a4330, s * .56, 1.2, 0);
    ekle(new T.CylinderGeometry(.007, .011, .2, 5).rotateZ(s * -.35), 0x5a4330, s * .77, 1.4, 0);
  }
  ekle(new T.ConeGeometry(.036, .27, 8).rotateX(Math.PI / 2), 0xe07a24, 0, 1.5, .37);
  for (let i = 0; i < 5; i++) { const k = (i - 2) * .24; ekle(new T.SphereGeometry(.016, 6, 5), komur, Math.sin(k) * .15, 1.40 + Math.abs(k) * .06, .243 - Math.abs(k) * .03); }
  for (const y of [.88, 1.03, 1.18]) ekle(new T.SphereGeometry(.029, 8, 6), komur, 0, y, .365 - Math.abs(y - 1.03) * .16);
  // Atkı: yeşil-kırmızı, lacivert ya da hardal
  const [c1, c2] = [[0x0f7a3d, 0xc8232b], [0x27406f, 0xe9e2d2], [0xc99a2e, 0x7d2f2a]][tur % 3];
  for (let i = 0; i < 10; i++) ekle(new T.TorusGeometry(.235, .052, 7, 4, Math.PI / 5).rotateZ(i * Math.PI / 5).rotateX(Math.PI / 2), i % 2 ? c1 : c2, 0, 1.295);
  for (let i = 0; i < 4; i++) ekle(new T.BoxGeometry(.11, .1, .03), i % 2 ? c2 : c1, .13, 1.2 - i * .1, .31 + i * .021);
  if (tur % 3 === 1) { ekle(new T.CylinderGeometry(.33, .33, .025, 20), komur, 0, 1.69); ekle(new T.CylinderGeometry(.2, .21, .3, 20), komur, 0, 1.85); ekle(new T.CylinderGeometry(.214, .216, .06, 20), 0x9c2a2a, 0, 1.75); }
  else { ekle(new T.SphereGeometry(.262, 18, 8, 0, 6.2832, 0, 1.45), c1, 0, 1.55); ekle(new T.CylinderGeometry(.268, .268, .07, 18), c2, 0, 1.6); ekle(new T.SphereGeometry(.06, 8, 6), c2, 0, 1.85); }
  return mergeGeometries(p.map(g => { g.deleteAttribute('uv'); return g; }));
}

export function createSeasonScene({ scene, coast, canWalk, heightAt, havuz, rakipler, lowPower }) {
  // ---------------------------------------------------------------- ağaçların yeri
  const agaclar = new Map(), m4 = new T.Matrix4(), p = new T.Vector3();
  const derinlik = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: leafMats[0].map, alphaTest: .46, side: T.DoubleSide });
  mevsimYapragi(derinlik); derinlik.customProgramCacheKey = () => 'mevsim-yaprak-golge';
  scene.updateMatrixWorld(true);
  scene.traverse(o => {
    if (!o.isInstancedMesh || !leafMats.includes(o.material)) return;
    o.customDepthMaterial = derinlik;
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m4); p.setFromMatrixPosition(m4).applyMatrix4(o.matrixWorld);
      if (p.y < 2.2) continue;
      const k = Math.floor(p.x / 4) + ',' + Math.floor(p.z / 4), e = agaclar.get(k);
      if (e) { e.x += p.x; e.z += p.z; e.y = Math.max(e.y, p.y); e.n++; } else agaclar.set(k, { x: p.x, z: p.z, y: p.y, n: 1 });
    }
  });
  const agac = [...agaclar.values()].filter(e => e.n > 2).map(e => ({ x: e.x / e.n, z: e.z / e.n, y: e.y }));

  // ---------------------------------------------------------------- yerdeki yapraklar
  const duzlem = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  function serp(liste, map, boy) {
    const mat = yerMalzemesi(map), o = new T.InstancedMesh(duzlem, mat, Math.max(1, liste.length));
    liste.forEach((e, i) => { const s = boy * (.8 + ton(e.z, e.x) * .5); o.setMatrixAt(i, m4.makeRotationY(e.x * 3.1).scale(p.set(s, 1, s)).setPosition(e.x, Math.max(.125, (e.y > 14 ? heightAt(e.x, e.z) : 0) + .06), e.z)); });
    o.count = liste.length; o.receiveShadow = true; o.name = 'Yaprak serpintisi'; mat.visible = false; mat.opacity = 0; scene.add(o); return mat;
  }
  const yerSari = serp(agac, serpinti(SARI), 6.4), yerPembe = serp(agac.filter(e => ton(e.x, e.z) < .6), serpinti(PEMBE), 5);

  // ---------------------------------------------------------------- havada süzülen yapraklar
  const UC = lowPower ? 60 : 170;
  const yaprakTex = doku(64, g => yaprakCiz(g, 32, 32, 26, 0, '#ffffff'));
  const ucan = new T.InstancedMesh(new T.PlaneGeometry(.13, .13), new T.MeshStandardMaterial({ map: yaprakTex, alphaTest: .4, side: T.DoubleSide, roughness: 1 }), UC);
  ucan.frustumCulled = false; ucan.instanceMatrix.setUsage(T.DynamicDrawUsage); ucan.count = 0; scene.add(ucan);
  const renk = new T.Color(), yap = Array.from({ length: UC }, () => ({ t: -1 }));
  let yakin = [], yakinX = 1e9, yakinZ = 0, seciliRenk = SARI;
  const qe = new T.Quaternion(), eu = new T.Euler(), sc = new T.Vector3(1, 1, 1);
  function ucur(dt, tm, cam, oran) {
    if (Math.hypot(cam.x - yakinX, cam.z - yakinZ) > 9) { yakinX = cam.x; yakinZ = cam.z; yakin = agac.filter(e => Math.abs(e.x - cam.x) < 34 && Math.abs(e.z - cam.z) < 34); }
    const n = cam.y > 60 ? 0 : Math.min(UC, Math.round(oran * yakin.length * 9));
    let k = 0, boya = false;
    for (let i = 0; i < n; i++) {
      const f = yap[i];
      if (f.t < 0 && yakin.length) {
        const e = yakin[Math.floor(Math.random() * yakin.length)];
        Object.assign(f, { x: e.x + rasgele(-2, 2), z: e.z + rasgele(-2, 2), y: e.y - rasgele(0, 1.6), t: 0, h: rasgele(.55, 1.15), f: rasgele(0, 6.3), yer: 0 });
        ucan.setColorAt(i, renk.set(seciliRenk[Math.floor(Math.random() * seciliRenk.length)])); boya = true;
        if (!f.basladi) { f.basladi = 1; f.y -= rasgele(0, e.y - .3); }
      }
      if (f.y > .15) { f.t += dt; f.y -= f.h * dt; f.x += (Math.sin(f.t * 1.7 + f.f) * .7 + .35) * dt; f.z += Math.cos(f.t * 1.3 + f.f) * .6 * dt; }
      else { f.y = .15; f.yer += dt; if (f.yer > 4) f.t = -1; }
      const yatik = f.yer ? 0 : 1;
      m4.compose(p.set(f.x, f.y, f.z), qe.setFromEuler(eu.set(-Math.PI / 2 + yatik * Math.sin(f.t * 2.6 + f.f) * 1.1, yatik * Math.cos(f.t * 2.1) * .8, f.f + f.t * yatik)), sc); ucan.setMatrixAt(i, m4); k++;
    }
    ucan.count = k; ucan.visible = k > 0; ucan.instanceMatrix.needsUpdate = true; if (boya && ucan.instanceColor) ucan.instanceColor.needsUpdate = true;
  }

  // ---------------------------------------------------------------- kış sahili (ilk kışta kurulur)
  const toplar = createSnowballs(scene);
  let kis = null, grup = [];
  const engel = [];
  function kur() {
    kis = new T.Group(); kis.name = 'Kış sahili'; scene.add(kis);
    const karMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .85, emissive: 0x9fb2c6, emissiveIntensity: .12 });
    const yigMat = new T.MeshStandardMaterial({ color: 0xf6f9fd, roughness: .9, emissive: 0x9fb2c6, emissiveIntensity: .14 });
    const lekeMat = yerMalzemesi(doku(256, (g, n) => {
      const f = g.createRadialGradient(n / 2, n / 2, n * .2, n / 2, n / 2, n * .5); f.addColorStop(0, 'rgba(246,249,253,1)'); f.addColorStop(.62, 'rgba(244,248,252,.92)'); f.addColorStop(1, 'rgba(240,245,250,0)'); g.fillStyle = f; g.fillRect(0, 0, n, n);
      for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(150,170,195,${rasgele(.05, .16)})`; g.beginPath(); g.ellipse(rasgele(0, n), rasgele(0, n), rasgele(2, 5), rasgele(1.5, 3), rasgele(0, 3), 0, 6.3); g.fill(); }
    }), { emissive: 0x9fb2c6, emissiveIntensity: .12 });
    const leke = (x, z, sx, sz, ry = 0) => { const o = new T.Mesh(duzlem, lekeMat); o.position.set(x, .13, z); o.scale.set(sx, 1, sz); o.rotation.y = ry; o.receiveShadow = true; o.renderOrder = 1; kis.add(o); };
    // Kıyı boyunca yer ara: denizden 6–11 m içeride, çevresi yürünebilir.
    const bos = (x, z, r) => { for (let k = 0; k < 8; k++) if (!canWalk(x + Math.cos(k * .785) * r, z + Math.sin(k * .785) * r)) return false; return canWalk(x, z); };
    const govde = [0, 1, 2].map(kardanAdam), yerler = [], yig = [], lekeler = [];
    let kalan = 20, sira = 0;
    for (let i = 0; i < coast.length - 1 && yerler.length < 18; i++) {
      const [ax, az] = coast[i], [bx, bz] = coast[i + 1], L = Math.hypot(bx - ax, bz - az); if (L < .5) continue;
      const ux = (bx - ax) / L, uz = (bz - az) / L;
      for (let s = kalan; s < L; s += 9) {
        const r = rasgele(5.5, 11), x = ax + ux * s + uz * r, z = az + uz * s - ux * r;
        if (Math.hypot(x, z) > 900) continue;
        const [lu, lv] = yerel(x, z);
        if (Math.abs(lu) < 17 && Math.abs(lv) < 11 || Math.hypot(x + 88, z - 112) < 6) continue;
        const uzak = Math.min(...yerler.map(q => Math.hypot(q[0] - x, q[1] - z)), 1e9);
        if (uzak < 48) {
          if (yig.length < 260 && Math.random() < .5) yig.push([x, z, rasgele(.35, .9)]);
          // Kaldırıma yer yer tutmuş kar
          if (lekeler.length < 150) lekeler.push([ax + ux * s + uz * rasgele(3, 17), az + uz * s - ux * rasgele(3, 17), rasgele(6, 13), rasgele(4, 8), Math.atan2(-uz, ux) + rasgele(-.3, .3)]);
          continue;
        }
        if (!bos(x, z, 1.5)) continue;
        const yaw = Math.atan2(-uz, ux) + rasgele(-.7, .7) + (Math.random() < .5 ? Math.PI : 0), o = new T.Mesh(govde[sira++ % 3], karMat);
        o.position.set(x, heightAt(x, z) > .3 ? heightAt(x, z) : .07, z); o.rotation.y = yaw; o.scale.setScalar(rasgele(.82, 1.12)); o.castShadow = o.receiveShadow = true; kis.add(o);
        leke(x, z, 5.5, 4.6, yaw); engel.push([x, z, .55]); yerler.push([x, z, ux, uz]);
        for (let k = 0; k < 4; k++) { const t = rasgele(0, 6.3), q = rasgele(1.1, 2.3); yig.push([x + Math.cos(t) * q, z + Math.sin(t) * q, rasgele(.25, .7)]); }
      }
      kalan = 0;
    }
    // Kar topu oynayan gruplar: oyuncuya yakın kıyıdan başlayarak kardan adamların yanında.
    yerler.sort((q, r) => Math.hypot(q[0] + 60, q[1] - 80) - Math.hypot(r[0] + 60, r[1] - 80));
    for (const [x, z, ux, uz] of yerler) {
      if (grup.length >= Math.floor(havuz.length / 4)) break;
      if (grup.some(g => Math.hypot(g.x - x, g.z - z) < 70)) continue;
      for (const [f, g] of [[8, 1], [-8, 1], [9, 4], [-9, 4]]) {
        const X = x + ux * f + uz * g, Z = z + uz * f - ux * g;
        if (Math.hypot(...yerel(X, Z)) < 22 || !bos(X, Z, 4.2) || !bos(X, Z, 2)) continue;
        const uye = havuz.slice(grup.length * 4, grup.length * 4 + 4);
        uye.forEach((w, i) => { const t = i * 1.571 + .5; w.evX = X + Math.cos(t) * 3.6; w.evZ = Z + Math.sin(t) * 3.6; w.durum = 'bekle'; w.sure = rasgele(.3, 2.5); });
        grup.push({ x: X, z: Z, uye }); leke(X, Z, 11, 11); break;
      }
    }
    // Savaş alanı: karlı zemin, kar bloklarından siperler, kenarlarda iki kardan adam.
    leke(ALAN.x, ALAN.z, 31, 19, -A); leke(...alanda(7, 0), 15, 17, -A); leke(...alanda(-7, 0), 15, 17, -A);
    const blok = [];
    for (const [u, v, w, h] of DUVAR) for (let s = 0; s < 4; s++) {
      const n = Math.round(w / .52);
      for (let i = 0; i < n + (s % 2 ? 1 : 0); i++) {
        const g = new T.SphereGeometry(.5, 10, 7), P = g.attributes.position;
        for (let k = 0; k < P.count; k++) P.setXYZ(k, ...['X', 'Y', 'Z'].map(c => { const t = P['get' + c](k) * 2; return Math.sign(t) * Math.pow(Math.abs(t), .42) * .5; }));
        g.scale(.5, h / 4 * 1.12, .54 * (s % 2 && (i === 0 || i === n) ? .62 : 1)); g.rotateY(rasgele(-.05, .05)); g.computeVertexNormals();
        g.translate(rasgele(-.02, .02), (s + .5) * h / 4 + .04, (i + .5 - (s % 2 ? .5 : 0)) * w / n - w / 2); g.rotateY(-A);
        const [x, z] = alanda(u, v); g.translate(x, 0, z); blok.push(g);
      }
      for (let k = 0; k < 2; k++) { const [x, z] = alanda(u + rasgele(-.5, .5), v + rasgele(-w / 2, w / 2)); yig.push([x, z, rasgele(.25, .4)]); }
    }
    const duvar = new T.Mesh(mergeGeometries(blok), yigMat); duvar.castShadow = duvar.receiveShadow = true; kis.add(duvar);
    for (const [u, v, t, y] of [[0, -8, 1, 0], [0, 8, 0, Math.PI]]) { const [x, z] = alanda(u, v), o = new T.Mesh(govde[t], karMat); o.position.set(x, .07, z); o.rotation.y = -A + Math.PI + y; o.castShadow = true; kis.add(o); engel.push([x, z, .55]); }
    const L = new T.InstancedMesh(duzlem, lekeMat, lekeler.length);
    lekeler.forEach(([x, z, a, b, t], i) => L.setMatrixAt(i, m4.makeRotationY(t).scale(p.set(a, 1, b)).setPosition(x, .125, z))); L.receiveShadow = true; kis.add(L);
    const y = new T.InstancedMesh(new T.IcosahedronGeometry(1, 2), yigMat, yig.length);
    yig.forEach(([x, z, s], i) => y.setMatrixAt(i, m4.makeRotationY(x * 7).scale(p.set(s, s * .26, s * .78)).setPosition(x, .06, z)));
    y.receiveShadow = true; kis.add(y);
  }
  function blocked(x, z) {
    if (!kis?.visible) return false;
    for (const [a, b, r] of engel) if (Math.abs(a - x) < r && Math.abs(b - z) < r && Math.hypot(a - x, b - z) < r) return true;
    if (Math.abs(x - ALAN.x) > 14 || Math.abs(z - ALAN.z) > 14) return false;
    const [u, v] = yerel(x, z);
    return DUVAR.some(([a, b, w]) => Math.abs(u - a) < .5 && Math.abs(v - b) < w / 2 + .22);
  }

  // Grupların oyunu: kar al, at, isabet alınca silkelen, arada yer değiştir.
  const from = new T.Vector3(), vel = new T.Vector3();
  function oyna(dt, cam) {
    for (const g of grup) {
      const uzak = Math.hypot(cam.x - g.x, cam.z - g.z) > 120;
      for (const w of g.uye) {
        if (uzak) continue;
        w.sure -= dt;
        if (w.durum === 'kos') {
          const dx = w.gx - w.x, dz = w.gz - w.z, m = Math.hypot(dx, dz), k = Math.min(m, 2.2 * dt);
          if (m < .08 || w.sure < -2) { w.durum = 'bekle'; w.waiting = true; w.sure = rasgele(.2, .8); }
          else { w.x += dx / m * k; w.z += dz / m * k; w.yaw = Math.atan2(dx, dz); w.phase += k * 4.8 / w.height; }
        } else if (w.sure <= 0) {
          if (w.durum === 'bekle') {
            if (Math.random() < .28) { const t = rasgele(0, 6.3); w.gx = w.evX + Math.cos(t) * 1.1; w.gz = w.evZ + Math.sin(t) * 1.1; w.durum = 'kos'; w.waiting = false; w.sure = 1; }
            else { w.durum = 'egil'; w.sure = 1.1; }
          } else if (w.durum === 'egil') { w.durum = 'at'; w.sure = .75; w.egil = 0; w.atti = false; const o = g.uye.filter(q => q !== w); w.hedef = o[Math.floor(Math.random() * 3)]; }
          else { w.durum = 'bekle'; w.atis = null; w.sure = rasgele(.4, 2.2); }
        }
        if (w.durum === 'egil') w.egil = Math.sin(Math.PI * Math.min(1, 1 - w.sure / 1.1));
        if (w.durum === 'at') {
          const h = w.hedef; w.yaw = Math.atan2(h.x - w.x, h.z - w.z); w.atis = 1 - w.sure / .75;
          if (!w.atti && w.atis > .68) { w.atti = true; firlat(w, h.x + rasgele(-.35, .35), h.y + rasgele(.7, 1.6), h.z + rasgele(-.35, .35), 9, q => { if (Math.hypot(q.x - h.x, q.z - h.z) < .34 && q.y < h.y + 1.75) { if (h.durum === 'bekle') h.stun = .5; return true; } }); }
        }
      }
    }
  }
  function firlat(w, x, y, z, hiz, hit) {
    from.set(w.x + Math.sin(w.yaw) * .45 - Math.cos(w.yaw) * .2, w.y + 1.72, w.z + Math.cos(w.yaw) * .45 + Math.sin(w.yaw) * .2);
    const t = Math.max(.2, Math.hypot(x - from.x, z - from.z) / hiz);
    toplar.at(from, vel.set((x - from.x) / t, (y - from.y) / t + toplar.G * t / 2, (z - from.z) / t), hit);
  }

  // ---------------------------------------------------------------- geçiş
  let mevsim = null, hedef = HEDEF.bahar, karHedef = 0, ani = true, suan = { ...HEDEF.bahar, kar: 0 };
  function setSeason(key, hava) {
    hedef = HEDEF[key]; karHedef = hava === 'kar' ? 1 : key === 'kis' ? (hava === 'yagmur' ? .15 : .55) : 0;
    if (key === mevsim) return;
    mevsim = key;
    const k = key === 'kis';
    if (k && !kis) kur();
    if (kis) kis.visible = k;
    for (const g of grup) for (const w of g.uye) { w.x = w.evX; w.z = w.evZ; w.y = k ? .07 : -200; w.hidden = !k; w.egil = 0; w.atis = null; w.waiting = true; }
    if (!k) for (const w of rakipler) { w.y = -200; w.hidden = true; }
    if (key === 'bahar' || key === 'sonbahar') seciliRenk = key === 'bahar' ? PEMBE : SARI;
    for (const f of yap) { f.t = -1; f.basladi = 0; }
  }
  function update(dt, tm, camera, sakin) {
    if (!camera) return;
    // Yaklaşık üç saniyelik yumuşak geçiş; açılışta beklemeden yerleşir.
    const k = ani || sakin ? 1 : 1 - Math.exp(-dt * 1.3); ani = false;
    for (const n of ['sik', 'sari', 'cicek', 'yaprak', 'tac']) { suan[n] += (hedef[n] - suan[n]) * k; if (Math.abs(hedef[n] - suan[n]) < .002) suan[n] = hedef[n]; }
    suan.kar += (karHedef - suan.kar) * k;
    agacMevsimi.sik.value = suan.sik; agacMevsimi.sari.value = suan.sari; agacMevsimi.cicek.value = suan.cicek; agacMevsimi.kar.value = suan.kar;
    for (const [m, v] of [[yerSari, suan.yaprak], [yerPembe, suan.tac]]) { m.visible = v > .02; m.opacity = v; }
    const oran = mevsim === 'sonbahar' ? 1 : mevsim === 'bahar' ? .3 : 0;
    if (!sakin && (oran || ucan.count)) ucur(dt, tm, camera.position, oran);
    if (mevsim === 'kis' && !sakin) { oyna(dt, camera.position); }
    toplar.update(dt);
  }
  return { setSeason, update, blocked, toplar, firlat, rakipler, get mevsim() { return mevsim; }, get grup() { return grup; }, agac };
}
