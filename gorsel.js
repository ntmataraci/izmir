import * as T from './vendor/three.module.min.js';

// Görsel kalite katmanı:
//  1) PBR yüzey: mevcut renk dokularından normal ve pürüzlülük haritası türetir
//     (doku sonradan yüklenen bir JPG ile değişirse haritalar yeniden üretilir).
//  2) Gökyüzü ışığı (IBL): gökyüzü shader'ı PMREM ortam haritasına çizilir; cam, metal ve
//     ıslak zemin gökyüzünü yansıtır. Işık ayarı / hava değişince harita tazelenir.
export function createVisuals({ renderer, world, lowPower = false }) {
  const look = world.look || {};
  const surfaces = (look.surfaces || []).filter(s => s.material && s.material.map);
  const maxSize = lowPower ? 256 : 512;

  // ---------------------------------------------------------------- PBR yüzey haritaları
  function derive(s) {
    const { material: m } = s, src = m.map, img = src.image;
    if (!img || !(img.width || img.videoWidth)) return false;
    const w0 = img.width, h0 = img.height, k = Math.min(1, maxSize / Math.max(w0, h0));
    const w = Math.max(4, Math.round(w0 * k)), h = Math.max(4, Math.round(h0 * k));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0, w, h);
    const px = g.getImageData(0, 0, w, h).data;
    const lum = new Float32Array(w * h), glass = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) {
      const r = px[i * 4], gg = px[i * 4 + 1], b = px[i * 4 + 2];
      lum[i] = (r * .2126 + gg * .7152 + b * .0722) / 255;
      // Koyu, mavimsi/gri ve düşük doygunluklu pikseller cam sayılır (cephe dokularında).
      if (s.glass) { const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b); glass[i] = lum[i] < .5 && b >= r - 4 && mx - mn < 70 ? 1 : 0; }
    }
    // Yumuşatılmış yükseklik: tek piksellik grenin normalde kumlanmasını önler.
    const hgt = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let sum = 0;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) sum += lum[((y + j + h) % h) * w + ((x + i + w) % w)];
      hgt[y * w + x] = sum / 9;
    }
    const nc = document.createElement('canvas'); nc.width = w; nc.height = h;
    const rc = document.createElement('canvas'); rc.width = w; rc.height = h;
    const ng = nc.getContext('2d'), rg = rc.getContext('2d');
    const nImg = ng.createImageData(w, h), rImg = rg.createImageData(w, h), nd = nImg.data, rd = rImg.data;
    const str = s.bump ?? 2.2, base = m.roughness || 1, rv = s.roughVar ?? .25;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const at = (xx, yy) => hgt[((yy + h) % h) * w + ((xx + w) % w)];
      const dx = (at(x + 1, y) - at(x - 1, y)) * str, dy = (at(x, y + 1) - at(x, y - 1)) * str;
      const l = Math.hypot(dx, dy, 1), o = (y * w + x) * 4;
      // Canvas y aşağı; dokuda v yukarı (flipY) → y türevi ters çevrilir.
      nd[o] = (-dx / l * .5 + .5) * 255; nd[o + 1] = (dy / l * .5 + .5) * 255; nd[o + 2] = (1 / l * .5 + .5) * 255; nd[o + 3] = 255;
      // Pürüzlülük: derzler/çukurlar daha mat, çıkıntılar hafif parlak; camlar çok parlak.
      let r = 1 - rv * (lum[y * w + x] - .5) * 2;
      if (glass[y * w + x]) r = (s.glassRough ?? .1) / base;
      const v = Math.max(.02, Math.min(1, r)) * 255;
      rd[o] = rd[o + 1] = rd[o + 2] = v; rd[o + 3] = 255;
    }
    ng.putImageData(nImg, 0, 0); rg.putImageData(rImg, 0, 0);
    const mk = cv => {
      const t = new T.CanvasTexture(cv);
      t.colorSpace = T.NoColorSpace; t.wrapS = src.wrapS; t.wrapT = src.wrapT;
      t.repeat.copy(src.repeat); t.offset.copy(src.offset); t.anisotropy = src.anisotropy; t.flipY = src.flipY;
      return t;
    };
    m.normalMap?.dispose(); m.roughnessMap?.dispose();
    m.normalMap = mk(nc); m.normalScale.set(s.normal ?? .8, s.normal ?? .8);
    m.roughnessMap = mk(rc);
    m.needsUpdate = true;
    s.src = src;
    return true;
  }
  let surfaceTimer = 0;
  function refreshSurfaces(now) {
    if (now - surfaceTimer < 900) return;
    surfaceTimer = now;
    for (const s of surfaces) if (s.material.map && s.src !== s.material.map) derive(s);
  }

  // ---------------------------------------------------------------- gökyüzü ortam haritası
  const pmrem = new T.PMREMGenerator(renderer);
  const envScene = new T.Scene();
  let envRT = null, envSig = '', envTimer = -1e9;
  if (look.sky) {
    const skyCopy = new T.Mesh(look.sky.geometry, look.sky.material);
    skyCopy.scale.setScalar(.01); skyCopy.frustumCulled = false;
    envScene.add(skyCopy);
    // Ufkun altı: şehir ve deniz tonu (zemin yansıması gökyüzü kadar parlak olmasın).
    const floor = new T.Mesh(new T.CircleGeometry(40, 24).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x6f6a62 }));
    floor.position.y = -2; envScene.add(floor);
    look.envFloor = floor;
  }
  const scene = world.scene;
  scene.environmentIntensity = look.envIntensity ?? .55;
  function signature() {
    const u = look.sky.material.uniforms;
    return [u.zenith.value.getHexString(), u.horizon.value.getHexString(), u.sunCol.value.getHexString(),
      u.sunDir.value.x.toFixed(2), u.sunDir.value.y.toFixed(2), u.sunDir.value.z.toFixed(2), u.moon.value, u.overcast.value.toFixed(2)].join('|');
  }
  function refreshEnvironment(now) {
    if (!look.sky || now - envTimer < 500) return;
    envTimer = now;
    const sig = signature(); if (sig === envSig) return;
    envSig = sig;
    const u = look.sky.material.uniforms;
    look.envFloor.material.color.copy(u.horizon.value).multiplyScalar(u.moon.value > .5 ? .25 : .5);
    const old = envRT;
    envRT = pmrem.fromScene(envScene, 0, .1, 100);
    scene.environment = envRT.texture;
    // Gece gökyüzü ışığı zayıflar; hemisfer ışığı zaten ana dolguyu verir.
    scene.environmentIntensity = (look.envIntensity ?? .55) * (u.moon.value > .5 ? .5 : 1) * (1 - .3 * u.overcast.value);
    old?.dispose();
  }

  // Kare başına toplam çizim bilgisi (objektif.js iki geçiş yapar).
  renderer.info.autoReset = false;
  const frame = { tris: 0, calls: 0 };
  function update(now = performance.now()) {
    frame.tris = renderer.info.render.triangles; frame.calls = renderer.info.render.calls; renderer.info.reset();
    refreshSurfaces(now);
    refreshEnvironment(now);
  }
  update(performance.now());
  return { update, get stats() { return { surfaces: surfaces.length, derived: surfaces.filter(s => s.src).length, env: !!envRT, frame: { ...frame } }; } };
}
