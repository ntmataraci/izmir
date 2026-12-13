import * as T from './vendor/three.module.min.js';

// Körfezin karşı kıyısının gece ışıkları: Konak-Alsancak sahil yolu, yamaçlara
// tırmanan mahalleler, Bayraklı kuleleri, liman vinçleri ve suya düşen
// titrek yansımalar. world.js'teki silüetle aynı koordinatları kullanır.

const SHORE_Z = 3165;
// world.js: güney dağ sırtı (addMountainRidge(-4600, 4600, 4150, 1600, ...)).
function ridgeHeight(x, z) {
  const ridge = Math.max(25, 140 + 95 * Math.sin(x * .0009 + .4) + 55 * Math.cos(x * .0021 - .7) + 28 * Math.sin(x * .0053 + z * .003));
  const edge = Math.sin(Math.max(0, Math.min(1, (z - 4150 + 800) / 1600)) * Math.PI);
  return Math.max(0, ridge * edge) - 2;
}
const TOWERS = [
  [1680, 2720, 42, 195, 42], [1765, 2740, 42, 195, 42], [1940, 2810, 48, 210, 44],
  [1480, 2860, 44, 155, 40], [2150, 2770, 52, 175, 42], [1280, 2940, 46, 130, 44]
];

export function addFarShore(scene, lowPower = false) {
  let seed = 4150;
  const rnd = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
  const pos = [], col = [];
  const warm = new T.Color(0xffb866), white = new T.Color(0xfff1d6), cool = new T.Color(0xd8e8ff), red = new T.Color(0xff3b2e);
  const c = new T.Color();
  function light(x, y, z, base, k = 1) {
    if (x < -2050 && z < 3420) return; // Konak'ın batısında gerçek Karataş binaları var
    pos.push(x, y, z);
    c.copy(base).multiplyScalar(k); col.push(c.r, c.g, c.b);
  }
  // Sahil yolu lambaları: kıyı boyunca iki sıra.
  for (let x = -3200; x < 2600; x += 16) {
    light(x + rnd() * 4, 7, SHORE_Z + rnd() * 6, warm, .7 + rnd() * .3);
    if (rnd() < .5) light(x + 8, 6, SHORE_Z + 28 + rnd() * 8, white, .7);
  }
  // Kıyı bloklarının pencereleri ve araç farları.
  const blocks = lowPower ? 700 : 1700;
  for (let i = 0; i < blocks; i++) {
    const x = -3000 + rnd() * 3900, z = 3195 + rnd() * 30;
    light(x, 3 + rnd() * rnd() * 46, z, rnd() < .7 ? warm : white, .3 + rnd() * .4);
  }
  // Yamaçlara tırmanan mahalleler: yükseldikçe seyrekleşir.
  const hills = lowPower ? 1200 : 3000;
  for (let i = 0; i < hills; i++) {
    const x = -4500 + rnd() * 9000, z = 3350 + rnd() * rnd() * 900;
    const y = ridgeHeight(x, z);
    if (y > 150 + rnd() * 90) continue;
    light(x, y + 5, z, rnd() < .78 ? warm : rnd() < .5 ? white : cool, .22 + rnd() * .4);
  }
  // Bayraklı kuleleri: kuzeye bakan cephelerde kat kat pencereler, tepede kırmızı ikaz ışığı.
  for (const [tx, tz, w, h, d] of TOWERS) {
    for (let y = 8; y < h - 4; y += 8) for (let u = -w / 2 + 4; u < w / 2 - 3; u += 7) {
      if (rnd() < .45) light(tx + u, y, tz - d / 2 - 1, rnd() < .6 ? cool : white, .3 + rnd() * .35);
    }
    light(tx, h + 5, tz, red, 1.4);
  }
  // Liman vinçleri.
  for (let i = 0; i < 6; i++) light(420 + i * 115, 54, 2960 + (i % 2) * 35 - 20, red, 1.3);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  const points = new T.Points(geo, new T.PointsMaterial({
    size: 1.8, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0,
    depthWrite: false, fog: false, blending: T.AdditiveBlending
  }));
  points.frustumCulled = false; points.visible = false; points.renderOrder = 2;
  scene.add(points);

  // Sudaki yansımalar: kıyıdan izleyiciye doğru uzanan, ışıldayan şeritler.
  const glow = document.createElement('canvas'); glow.width = 64; glow.height = 512;
  const g = glow.getContext('2d');
  for (let y = 0; y < 512; y++) {
    const fade = 1;
    for (let x = 0; x < 64; x += 4) {
      const across = 1 - Math.abs(x / 32 - 1);
      const ripple = Math.max(0, Math.sin(y * .55 + Math.sin(x * .7) * 3) * .5 + Math.random() * .6 - .2);
      const v = Math.round(255 * Math.min(1, fade * across * ripple * 1.4));
      g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, 4, 1);
    }
  }
  const alpha = new T.CanvasTexture(glow);
  alpha.wrapT = T.RepeatWrapping;
  // Her şerit bir kıyı ışığından kameraya doğru suyun üstüne serilir; her karede yeniden kurulur.
  const streaks = lowPower ? 60 : 140, sources = [];
  const sc = [], su = [], idx = [];
  for (let i = 0; i < streaks; i++) {
    const base = rnd() < .75 ? warm : white, k = .55 + rnd() * .5, v0 = rnd();
    sources.push([-2900 + rnd() * 5300, 10 + rnd() * 28]);
    for (let j = 0; j < 4; j++) { c.copy(base).multiplyScalar(j < 2 ? k : k * .18); sc.push(c.r, c.g, c.b); }
    su.push(0, v0, 1, v0, 0, v0 + .96, 1, v0 + .96);
    const n = i * 4;
    idx.push(n, n + 2, n + 1, n + 1, n + 2, n + 3);
  }
  const rgeo = new T.BufferGeometry();
  const rpos = new T.BufferAttribute(new Float32Array(streaks * 12), 3).setUsage(T.DynamicDrawUsage);
  rgeo.setAttribute('position', rpos);
  rgeo.setAttribute('color', new T.Float32BufferAttribute(sc, 3));
  rgeo.setAttribute('uv', new T.Float32BufferAttribute(su, 2));
  rgeo.setIndex(idx);
  function layStreaks(cam) {
    const a = rpos.array, cx = cam.position.x, cz = cam.position.z;
    sources.forEach(([sx, wFar], i) => {
      const sz = SHORE_Z - 12, dx = cx - sx, dz = cz - sz, len = Math.hypot(dx, dz) || 1;
      const ux = dx / len, uz = dz / len, px = -uz, pz = ux;
      const end = Math.max(0, len - 70), ex = sx + ux * end, ez = sz + uz * end, wNear = 1.2;
      a.set([sx - px * wFar / 2, -.45, sz - pz * wFar / 2, sx + px * wFar / 2, -.45, sz + pz * wFar / 2,
        ex - px * wNear / 2, -.45, ez - pz * wNear / 2, ex + px * wNear / 2, -.45, ez + pz * wNear / 2], i * 12);
    });
    rpos.needsUpdate = true;
  }
  const reflections = new T.Mesh(rgeo, new T.MeshBasicMaterial({
    vertexColors: true, alphaMap: alpha, transparent: true, opacity: 0, depthWrite: false,
    fog: false, blending: T.AdditiveBlending, side: T.DoubleSide
  }));
  reflections.frustumCulled = false; reflections.visible = false; reflections.renderOrder = 1;
  scene.add(reflections);

  let level = 0;
  return {
    // 0 gündüz, 1 tam gece. Bulut ve yağmur ışıkları kısar.
    set(v) {
      level = v;
      points.visible = reflections.visible = v > .01;
      points.material.opacity = v;
      reflections.material.opacity = v;
    },
    update(t, camera) {
      if (level <= .01) return;
      alpha.offset.y = (t * .035) % 1;
      if (camera) layStreaks(camera);
      points.material.size = 1.75 + .2 * Math.sin(t * 1.7);
    },
    count: pos.length / 3
  };
}
