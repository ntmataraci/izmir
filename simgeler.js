import { leafBall } from './sahil-bahce.js';
import {schoolOutline} from './ulvi-plan.js';
import * as T from './vendor/three.module.min.js';
import { GLTFLoader } from './vendor/GLTFLoader.js';

// Elle modellenen simge yapılar. Tabanlar OSM'den (tools/osm_hazirla.py ile aynı metrik projeksiyon),
// cephe ayrıntıları Google Street View referans görüntüleri ve kullanıcı fotoğraflarından.
//  - 1851/3 Sokak No. 12, Nevzatbey Apt. (OSM 868440707)
//  - Gülbahçe Camii (OSM 405754261)
//  - Karşıyaka Lisesi, 1851/4 Sk. No. 15 (OSM 1095946430)
//  - Ankara İlkokulu (OSM 866043855)

export const NEVZATBEY_ON = [216.6, -1242.8];

// Bu OSM tabanları genel bina üreticisi tarafından çizilmez (çarpışma için yine kullanılır).
export function simgeIzi(b) {
  if (b.n === 'Gülbahçe Camii' || b.n === 'Karşıyaka Lisesi' || b.n === 'Ankara İlkokulu') return true;
  const at = (x, z) => Math.abs(b.p[0] - x) < .2 && Math.abs(b.p[1] - z) < .2;
  return at(232.7, -1237.6)      // 1851/3 Sk. No. 12
    || at(145.4, -1148.0)        // 1851 Sk. No. 63: Kule Sakinleri (zemin kat içeri girilebilir)
    || at(143.9, -1139.6)        // Mızrak Ambalaj
    || at(146.8, -1156.9);       // Cevdet Bilsay köşesindeki beyaz apartman (Nergis Çiçek Evi)
}

// Genel balkon/cephe süslemesi eklenmeyecek tabanlar (simgeler + elle süslenen komşu No. 10).
export function elleSuslenen(b) {
  return simgeIzi(b) || (Math.abs(b.p[0] - 231.9) < .2 && Math.abs(b.p[1] + 1223.6) < .2);
}

// Park eden araçların, bahçe duvarlarının ve ağaçların konmayacağı alanlar.
export function simgeOnu(x, z) {
  return Math.hypot(x - NEVZATBEY_ON[0], z - NEVZATBEY_ON[1]) < 7.5 ||
    (x > 160 && x < 181 && z > -1160 && z < -1125); // 1851 Sk. dükkân önleri (sokak ekseni dahil)
}

function seq(seed) { return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296); }
function pip(x, z, p) { let ins = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, zi] = p[i], [xj, zj] = p[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) ins = !ins; } return ins; }
function centroid(p) { let x = 0, z = 0; for (const q of p) { x += q[0]; z += q[1]; } return [x / p.length, z / p.length]; }

function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(repeat, repeat); }
  return t;
}
function woodTexture() {
  const rnd = seq(912);
  return canvasTex(256, 256, (g, w, h) => {
    for (let x = 0; x < w; x += 32) {
      const l = 34 + rnd() * 8; g.fillStyle = `hsl(${20 + rnd() * 6},52%,${l}%)`; g.fillRect(x, 0, 32, h);
      for (let k = 0; k < 9; k++) { g.strokeStyle = `rgba(60,28,12,${.12 + rnd() * .18})`; g.lineWidth = 1 + rnd() * 1.5; g.beginPath(); const gx = x + 3 + rnd() * 26; g.moveTo(gx, 0); g.bezierCurveTo(gx + 4, h * .3, gx - 4, h * .6, gx + rnd() * 3, h); g.stroke(); }
      g.fillStyle = 'rgba(40,18,8,.55)'; g.fillRect(x, 0, 1.5, h);
    }
  });
}
// Kesme taş örgü: bir doku tekrarı 4 m.
function ashlarTexture(base = [236, 226, 204]) {
  const rnd = seq(77);
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, w, h);
    const rowH = 512 / 10;
    for (let r = 0; r < 10; r++) {
      let x = r % 2 ? -40 : 0;
      while (x < w) {
        const bw = 70 + rnd() * 70, d = (rnd() - .5) * 18;
        g.fillStyle = `rgb(${base[0] + d},${base[1] + d},${base[2] + d * .8})`;
        g.fillRect(x + 2, r * rowH + 2, bw - 4, rowH - 4);
        x += bw;
      }
    }
    for (let i = 0; i < 9000; i++) { g.fillStyle = rnd() < .5 ? 'rgba(60,50,30,.07)' : 'rgba(255,255,245,.08)'; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
  }, .25);
}
function tileTexture() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#b6583a'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) for (let x = (y / 16 % 2) * 10; x < w; x += 20) {
      const grd = g.createLinearGradient(x, 0, x + 20, 0); grd.addColorStop(0, '#9d4630'); grd.addColorStop(.5, '#c96b47'); grd.addColorStop(1, '#9d4630');
      g.fillStyle = grd; g.fillRect(x, y, 19, 14);
    }
  }, .5);
}
function plasterTexture(rgb) {
  const rnd = seq(5);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = `rgb(${rgb})`; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 12000; i++) { g.fillStyle = rnd() < .5 ? 'rgba(80,70,50,.05)' : 'rgba(255,255,250,.07)'; g.fillRect(rnd() * w, rnd() * h, 1.5, 1.5); }
  }, .3);
}

export function addLandmarks({ scene, textSign, flag, lowPower = false }) {
  const group = new T.Group(); group.name = 'Simge yapılar'; scene.add(group);
  const wood = woodTexture();
  const MATS = {
    std: new T.MeshStandardMaterial({ roughness: .82, userData: {plaster:true} }),
    glass: new T.MeshStandardMaterial({ roughness: .12, metalness: .35, emissive: 0x0e1a20, emissiveIntensity: 1 }),
    metal: new T.MeshStandardMaterial({ roughness: .38, metalness: .6 }),
    wood: new T.MeshStandardMaterial({ map: wood, roughness: .62 }),
    leaf: new T.MeshStandardMaterial({ roughness: .95, flatShading: true }),
    clear: new T.MeshStandardMaterial({ transparent: true, opacity: .2, roughness: .05, metalness: .1, depthWrite: false }),
    gold: new T.MeshStandardMaterial({ roughness: .3, metalness: .85 }),
  };
  const GEOS = {
    box: new T.BoxGeometry(), cyl: new T.CylinderGeometry(1, 1, 1, 18), cyl8: new T.CylinderGeometry(1, 1, 1, 8),
    sphere: new T.SphereGeometry(1, 14, 10), ico: new T.IcosahedronGeometry(1, 1), tac: leafBall(), cone: new T.ConeGeometry(1, 1, 16),
  };
  const batches = new Map(), o3 = new T.Object3D();
  function add(mk, gk, color, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0) {
    o3.position.set(x, y, z); o3.rotation.set(rx, ry, rz, 'YXZ'); o3.scale.set(sx, sy, sz); o3.updateMatrix();
    const k = mk + '|' + gk; if (!batches.has(k)) batches.set(k, []); batches.get(k).push([o3.matrix.clone(), color]);
  }
  function mesh(geometry, material, x, y, z, ry = 0) {
    const m = new T.Mesh(geometry, material); m.position.set(x, y, z); m.rotation.y = ry;
    m.castShadow = m.receiveShadow = true; group.add(m); return m;
  }
  // Yerel cephe çerçevesi: u kenar boyunca (a→b), v dışa doğru normal, y yukarı.
  function frame(ax, az, bx, bz) {
    const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, yaw = Math.atan2(-uz, ux);
    const at = (u, v) => [ax + ux * u - uz * v, az + uz * u + ux * v];
    return {
      L, yaw, at,
      box(mk, c, u, y, v, w, h, d, rx = 0) { const [x, z] = at(u, v); add(mk, 'box', c, x, y, z, w, h, d, yaw, rx); },
      cyl(mk, c, u, y, v, r, h, gk = 'cyl') { const [x, z] = at(u, v); add(mk, gk, c, x, y, z, r, h, r, yaw); },
      disc(mk, c, u, y, v, r, d, gk = 'cyl') { const [x, z] = at(u, v); add(mk, gk, c, x, y, z, r, d, r, yaw, Math.PI / 2); },
      ball(mk, c, u, y, v, r, gk = 'ico') { const [x, z] = at(u, v); add(mk, gk, c, x, y, z, r, r * .9, r, yaw); },
      local(x, z) { const dx = x - ax, dz = z - az; return [dx * ux + dz * uz, -dx * uz + dz * ux]; },
      sign(text, u, y, v, w, h, bg, fg) { const [x, z] = at(u, v); return textSign(text, x, y, z, w, h, yaw, bg, fg); },
      mesh(geometry, material, u, y, v) { const [x, z] = at(u, v); return mesh(geometry, material, x, y, z, yaw); },
    };
  }
  // Poligonun dışa bakan kenar çerçeveleri
  function edges(poly) {
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      let f = frame(a[0], a[1], b[0], b[1]);
      const [mx, mz] = f.at(f.L / 2, .4);
      if (pip(mx, mz, poly)) f = frame(b[0], b[1], a[0], a[1]);
      out.push(f);
    }
    return out;
  }
  function extrude(poly, h, material, y0 = 0) {
    const shape = new T.Shape(poly.map(([x, z]) => new T.Vector2(x, -z)));
    const g = new T.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    const m = new T.Mesh(g, material); m.position.y = y0; m.castShadow = m.receiveShadow = true; group.add(m); return m;
  }
  function win(f, u, y, w, h, o = {}) {
    const v = o.v ?? 0, fc = o.frame ?? 0xf4f1ea, gc = o.glass ?? 0x3b4d57;
    f.box('std', fc, u, y, v + .03, w + .18, h + .18, .1);
    f.box('glass', gc, u, y, v + .085, w, h, .04);
    if (o.arch) { f.disc('std', fc, u, y + h / 2, v + .03, w / 2 + .09, .1); f.disc('glass', gc, u, y + h / 2, v + .085, w / 2, .04); }
    if (o.mullion !== false) f.box('std', fc, u, y, v + .11, .055, h, .03);
    if (o.transom) f.box('std', fc, u, y + h * .22, v + .11, w, .055, .03);
    if (o.sill !== false) f.box('std', o.sillC ?? 0xdcd5c7, u, y - h / 2 - .1, v + .1, w + .3, .07, .26);
    if (o.keystone) f.box('std', o.keystone, u, y + h / 2 + (o.arch ? w / 2 : 0) + .12, v + .07, .26, .36, .14);
    if (o.lintel) f.box('std', o.lintel, u, y + h / 2 + .2, v + .06, w + .5, .22, .12);
    if (o.shutter) { // yarı inik panjur
      const s = o.shutter; f.box('std', o.shutterC ?? 0xe7e1d4, u, y + h / 2 - s / 2, v + .13, w, s, .04);
      for (let k = .1; k < s; k += .12) f.box('std', 0xbfb8a8, u, y + h / 2 - k, v + .155, w, .012, .01);
    }
  }
  function tree(x, z, h, r = h * .32) {
    add('std', 'cyl', 0x5f4a38, x, h * .32, z, .16, h * .64, .16);
    const rnd = seq(Math.floor(x * 31 + z * 7) >>> 0);
    for (let k = 0; k < 6; k++) {
      const a = k * 2.4, d = r * .45 * Math.sqrt(rnd() + .2);
      add('leaf', 'tac', [0x4f6b34, 0x5c7a3a, 0x46612f][k % 3], x + Math.cos(a) * d, h * .72 + rnd() * r * .5, z + Math.sin(a) * d, r * .75, r * .62, r * .75);
    }
  }
  function flagPole(x, z, h, w = 2.7) {
    add('metal', 'cyl', 0xdfe2e3, x, h / 2, z, .07, h, .07);
    add('gold', 'sphere', 0xd5b45a, x, h + .1, z, .14, .14, .14);
    const fl = new T.Mesh(new T.PlaneGeometry(w, w * .66), flag);
    fl.position.set(x + w / 2 + .05, h - w * .38, z); group.add(fl);
  }

  let kule = null;
  nevzatbey();
  neighbours();
  kuleSakinleri();
  cami();
  lise();
  ankara();

  for (const [k, parts] of batches) {
    const [mk, gk] = k.split('|');
    const im = new T.InstancedMesh(GEOS[gk], MATS[mk], parts.length);
    parts.forEach(([m, c], i) => { im.setMatrixAt(i, m); im.setColorAt(i, new T.Color(c)); });
    im.castShadow = im.receiveShadow = mk !== 'clear'; group.add(im);
  }
  return {
    leaf: MATS.leaf,
    walkable(x, z) { return kule ? kule.walkable(x, z) : null; },
    update(camera, dt = 0) {
      kule?.update(camera, dt);
      if (!camera) return;
      // Uzaktan bakışta da görünsünler; yalnızca ufka çok uzaktayken kapat.
      group.visible = camera.position.y > 120 || Math.min(
        Math.hypot(camera.position.x - 220, camera.position.z + 1150),
        Math.hypot(camera.position.x + 300, camera.position.z)) < 1400;
    }
  };

  // ------------------------------------------------------------------ 1851/3 Sokak No. 12
  // Ön cephe 9,1 m, sokağa (batıya) bakar. u=0 kuzey köşe (fotoğrafta sol), u=9,1 güney köşe (sağda No. 10).
  function nevzatbey() {
    const f = frame(219.0, -1247.4, 218.5, -1238.3);
    const W = f.L, D = 14.5, G = 3.6, FL = 3, H = G + 5 * FL;
    const lv = k => k === 0 ? 0 : G + (k - 1) * FL;
    const wall = 0xdbd3c8, trim = 0xcfc6ba, taupe = 0x9a8b7a, alu = 0xd8dbdc, pvc = 0xf2f1ec;
    // Gövde ve çatı
    f.box('std', wall, W / 2, H / 2, -D / 2, W, H, D);
    f.box('std', 0xb4a998, W / 2, .32, .025, W, .64, .05);
    for (const [u, v, w, d] of [[W / 2, -.12, W, .24], [W / 2, -D + .12, W, .24], [.12, -D / 2, .24, D], [W - .12, -D / 2, .24, D]])
      f.box('std', trim, u, H + .45, v, w, .9, d);
    f.box('std', 0xf0ede6, W / 2, H + .93, -.1, W + .08, .07, .34);
    f.box('std', 0xbdb6aa, W / 2, H + .02, -D / 2, W - .4, .04, D - .4);
    // çatıda güneş paneli + depo, asansör kulübesi
    f.box('std', 0xd2ccc1, 6.6, H + 1.3, -6.5, 2.6, 2.6, 2.4);
    for (const u of [1.8, 3.2]) {
      f.box('metal', 0x24364d, u, H + 1, -10.5, 1.1, .06, 2, .6);
      f.cyl('std', 0xf0efe9, u, H + 1.7, -11.6, .28, 1.3);
    }

    // --- Sol bölüm: üst üste balkonlar (cam balkon), u 0,15–3,95
    const bu = 2.05, bw = 3.8;
    for (let k = 1; k <= 5; k++) {
      const y = lv(k), hh = FL - .34, yc = y + .17 + hh / 2;
      f.box('std', 0xe6e0d6, bu, y - .06, .6, bw, .22, 1.2);
      f.box('std', taupe, bu, y - .02, 1.21, bw + .04, .44, .1);
      f.box('std', 0xd0c6b9, bu, y + FL - .19, .6, bw, .06, 1.18); // tavan
      // balkon içindeki kapı ve pencere
      win(f, .95, y + 1.18, .82, 2.2, { frame: pvc, glass: 0x2e3a40, sill: false, transom: true });
      win(f, 2.85, y + 1.55, 1.45, 1.35, { frame: pvc, glass: 0x34434b, shutter: [.5, 1.1, .2, .8, 0][k - 1] || 0 });
      if (k === 2) { // 3. kat: cam balkon açık, paneller sola katlanmış; anneanne korkuluktan sokağa bakıyor
        f.box('glass', 0xa3c0cb, bu, y + .58, 1.13, bw - .1, .8, .03);
        f.box('glass', 0xa3c0cb, .22, yc, .6, .03, hh, 1.08);
        for (let i = 0; i < 5; i++) f.box('glass', 0xa3c0cb, .3 + i * .07, yc + .1, 1.05 - i * .06, .03, hh - .45, .72);
        for (const u of [.2, bw - .1 + .2]) f.box('metal', alu, u, yc, 1.15, .045, hh, .06);
        for (const yy of [y + .2, y + FL - .2, y + 1.0]) f.box('metal', alu, bu, yy, 1.15, bw - .1, .05, .07);
        anneanne(f, 2.6, y + .97, 1.02);
      } else if (k <= 4) { // katlanır cam balkon
        f.box('glass', 0xa3c0cb, bu, yc, 1.13, bw - .1, hh, .03);
        for (const u of [.22, 3.88]) f.box('glass', 0xa3c0cb, u, yc, .6, .03, hh, 1.08);
        for (let i = 0; i <= 5; i++) f.box('metal', alu, .2 + i * (bw - .1) / 5, yc, 1.15, .045, hh, .06);
        for (const yy of [y + .2, y + FL - .2, y + 1.02]) f.box('metal', alu, bu, yy, 1.15, bw - .1, .05, .07);
      } else { // en üst kat: açık balkon, cam korkuluk
        f.box('glass', 0x9bb6c0, bu, y + .62, 1.13, bw - .1, .9, .03);
        f.box('metal', alu, bu, y + 1.09, 1.15, bw - .1, .05, .07);
      }
      // klima dış ünitesi balkonun yanında
      if (k === 1 || k === 2 || k === 4) {
        const ay = y + FL - .75;
        f.box('std', 0xf0f0ec, 4.27, ay, .85, .82, .56, .3);
        f.disc('metal', 0x575d60, 4.37, ay, 1.005, .18, .02);
        f.box('metal', 0x8a8e90, 4.27, ay - .32, .7, .7, .04, .5);
      }
    }
    // zemin kat: saksılı, cam korkuluklu teras
    f.box('std', 0xc8bfb3, bu, .95, .45, bw, .12, .9);
    f.box('glass', 0x8fb0bc, bu, 1.55, .9, bw - .1, 1, .03);
    f.box('metal', alu, bu, 2.07, .91, bw - .1, .05, .06);
    win(f, 1.0, 2.25, .9, 2.3, { frame: pvc, glass: 0x2b363c, sill: false });
    win(f, 2.85, 2.35, 1.4, 1.5, { frame: pvc, glass: 0x34434b });
    f.box('std', 0x7b6957, bu, 1.18, .55, bw - .5, .32, .28); // çiçeklik
    const prnd = seq(1212);
    for (let i = 0; i < 9; i++) {
      const u = .45 + i * .4, hgt = .3 + prnd() * .55;
      add('leaf', 'tac', [0x4c7a36, 0x6a8f3e, 0x3e6b34][i % 3], ...f.at(u, .55).flatMap((c, j) => j ? [1.35 + hgt / 2, c] : [c]), .22 + prnd() * .12, hgt / 2 + .1, .2);
    }
    for (const u of [.5, 3.6]) { f.cyl('std', 0x9a5a3c, u, 1.22, .3, .17, .35); add('leaf', 'tac', 0x557f39, ...f.at(u, .3).flatMap((c, j) => j ? [1.75, c] : [c]), .3, .45, .3); }
    f.box('std', 0x8a8174, 2.6, .35, .04, .9, .3, .05); // havalandırma menfezi
    for (let i = 0; i < 4; i++) f.box('std', 0x5f5a52, 2.6, .25 + i * .065, .07, .82, .02, .01);

    // --- Orta bölüm: ahşap çerçeveli cam cumba, u 3,95–6,85
    const cu = 5.4, cw = 2.9, y0 = 4.0, top = H + .35;
    for (const u of [cu - cw / 2 + .15, cu + cw / 2 - .15]) f.box('wood', 0xffffff, u, (y0 + top) / 2, .3, .3, top - y0, .6);
    f.box('wood', 0xffffff, cu, top - .15, .3, cw, .3, .6);
    f.box('wood', 0xffffff, cu, y0 + .15, .3, cw, .3, .6);
    for (let y = y0 + .5; y < top - .3; y += .5)
      for (const u of [cu - cw / 2 + .15, cu + cw / 2 - .15]) f.box('std', 0x4f2d1b, u, y, .605, .3, .02, .01);
    for (let k = 1; k <= 5; k++) {
      const ya = Math.max(y0 + .3, lv(k)), yb = k === 5 ? top - .3 : lv(k + 1), yc = (ya + yb) / 2;
      f.box('glass', 0x4d8e9b, cu, yc + .1, .42, cw - .6, yb - ya - .3, .05);
      if (k > 1) f.box('std', 0x4a4643, cu, lv(k), .44, cw - .6, .3, .08);
      f.box('metal', 0x5c6062, cu, yc + .1, .46, .05, yb - ya - .3, .05);
    }
    f.box('std', 0xf6f6f3, cu, y0 - .25, .2, .42, .26, .3); // cumba altı aydınlatma kutusu
    // zemin kat: ahşap görünümlü sürgülü kepenkli pencere
    win(f, 4.55, 2.25, 1.55, 1.55, { frame: 0xeae5dc, glass: 0x2d2a28, mullion: false });
    f.box('wood', 0xffffff, 4.55, 2.25, .12, 1.55, 1.55, .04);
    for (let y = 1.52; y < 3.0; y += .1) f.box('std', 0x5a3320, 4.55, y, .145, 1.55, .014, .01);
    f.box('wood', 0xffffff, 4.55, 3.12, .14, 1.7, .2, .2); // kepenk kutusu

    // --- Sağ bölüm: giriş, u 6,0–8,9
    const eu = 7.45;
    f.box('std', 0xbdb5aa, eu, .09, .65, 3.1, .18, 1.3);
    f.box('std', 0xc8c0b5, eu, .26, .32, 2.8, .16, .64);
    for (const u of [eu - 1.25, eu + 1.25]) {
      f.box('wood', 0xffffff, u, 1.85, .2, .48, 3.7, .4);
      for (let y = .4; y < 3.6; y += .42) f.box('std', 0x4f2d1b, u, y, .405, .48, .02, .01);
    }
    f.box('wood', 0xffffff, eu, 3.42, .24, 3.0, .56, .48);
    f.sign('NEVZATBEY APT. No:12', eu, 3.42, .485, 2.9, .44, '#4e2b1c', '#f4ead6');
    // alüminyum çerçeveli cam kapı
    f.box('metal', 0xc9ccce, eu, 1.6, .05, 2.02, 2.92, .08);
    for (const s of [-1, 1]) {
      f.box('glass', 0x33434a, eu + s * .49, 1.48, .1, .88, 2.5, .03);
      f.box('metal', 0xb9a46c, eu + s * .1, 1.35, .15, .035, .55, .035);
    }
    f.box('metal', 0xc9ccce, eu, 1.48, .11, .06, 2.55, .04);
    f.box('glass', 0x33434a, eu, 2.93, .1, 1.86, .3, .03);
    f.box('std', 0xf4f2ea, eu, 3.05, .55, .3, .1, .12); // giriş lambası
    // müteahhit levhası
    f.box('wood', 0xffffff, 7.85, 4.3, .06, 1.6, .74, .06);
    f.sign('İZMERKEZ İNŞ. LTD. ŞTİ.', 7.85, 4.43, .095, 1.5, .3, '#6b3a23', '#f3e8d5');
    f.sign('2015', 7.85, 4.12, .095, .7, .22, '#6b3a23', '#f3e8d5');
    // diafon / posta kutusu, yağmur iniş boruları
    f.box('std', 0xf4f4f1, 5.92, 1.38, .1, .34, .95, .14);
    f.box('metal', 0x2d3133, 5.92, 1.6, .175, .22, .3, .01);
    f.cyl('std', 0x8d8d8b, 5.62, 1.95, .1, .055, 3.9);
    f.cyl('std', 0xe9e9e6, 8.97, H / 2, .1, .055, H);
    // sağ üst bölüm: küçük banyo/merdiven pencereleri
    for (let k = 2; k <= 5; k++) win(f, 7.9, lv(k) + 1.85, .6, .75, { frame: pvc, glass: 0x51626b, mullion: false });
    // kaldırım önü: sokak numarası ve bitkiler
    f.box('metal', 0x1f4a7a, 6.1, 2.6, .07, .32, .22, .02);
    f.sign('12', 6.1, 2.6, .085, .28, .18, '#1f4a7a', '#ffffff');
  }

  // Balkondan bakan anneanne: fotoğraf, kenarları yumuşatılarak kırpılır; kollar korkuluğa yaslanır.
  function anneanne(f, u, bottom, v) {
    const w = .58, h = .86;
    const material = new T.MeshStandardMaterial({ transparent: true, alphaTest: .04, roughness: 1, side: T.DoubleSide, emissive: 0xffffff, emissiveIntensity: .32, visible: false });
    const plane = f.mesh(new T.PlaneGeometry(w, h), material, u, bottom + h / 2, v);
    plane.castShadow = false;
    const img = new Image();
    img.onload = () => {
      const sx = 100, sy = 40, sw = 485, sh = 720; // kırpma: baş, omuzlar ve masaya (korkuluğa) dayanan kollar
      const c = document.createElement('canvas'); c.width = sw; c.height = sh;
      const g = c.getContext('2d');
      g.filter = 'blur(16px)'; g.fillStyle = '#fff';
      g.beginPath(); g.ellipse(305, 300, 200, 290, 0, 0, Math.PI * 2); g.fill();
      g.fillRect(22, 300, 446, sh - 300);
      g.filter = 'none';
      g.globalCompositeOperation = 'source-in';
      g.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
      material.map = t; material.emissiveMap = t; material.visible = true; material.needsUpdate = true;
    };
    img.src = './models/assets/anneanne.jpg';
  }

  // ------------------------------------------------------------------ 1851 Sk. No. 63: Kule Sakinleri
  // Google Street View (Kasım 2023) referansı. 1851 Sokak'ın batı yakası, Cevdet Bilsay Caddesi'nin güneyi:
  // köşede beyaz apartman (Nergis Çiçek Evi), yanında Kule Sakinleri, onun güneyinde Mızrak Ambalaj.
  // Cepheler doğuya (1851 Sokak) bakar; u=0 güney uç (fotoğrafta sol). Kule Sakinleri'nin zemin katı içeri girilebilir.
  function kuleSakinleri() {
    const rnd = seq(63);
    const klinker = canvasTex(512, 512, (g, w, h) => {
      g.fillStyle = '#e6dfd1'; g.fillRect(0, 0, w, h);
      for (let r = 0; r < h / 16; r++) for (let c = -1; c < w / 32; c++) {
        const x = c * 32 + (r % 2) * 16, d = (rnd() - .5) * 26;
        g.fillStyle = `rgb(${200 + d},${168 + d},${124 + d * .8})`; g.fillRect(x + 1.5, r * 16 + 1.5, 29, 13);
      }
    }, .25);
    const klinkerMat = new T.MeshStandardMaterial({ map: klinker, roughness: .88 });
    const G = 3.6, FL = 3, H = G + 3 * FL, pvc = 0xf3f2ee;
    const parapet = (poly, h, c = 0xd9cfbd) => { for (const e of edges(poly)) { e.box('std', c, e.L / 2, h + .45, -.12, e.L, .9, .24); e.box('std', 0xf0ece3, e.L / 2, h + .92, -.05, e.L + .1, .07, .36); } };
    const ac = (f, u, y) => { f.box('std', 0xf0f0ec, u, y, .25, .8, .55, .3); f.disc('metal', 0x575d60, u + .1, y, .405, .18, .02); };

    // --- Mızrak Ambalaj (güney bina)
    const polyM = [[143.9, -1139.6], [142.7, -1131.5], [162.2, -1128.6], [163.4, -1136.7]];
    extrude(polyM, H, klinkerMat); parapet(polyM, H);
    const m = frame(162.2, -1128.6, 163.4, -1136.7), mL = m.L;
    m.box('std', 0xcfc3ad, mL / 2, G / 2, .03, mL, G, .06);
    m.box('std', 0x9c9182, mL / 2, .2, .07, mL, .4, .1);
    for (let k = 1; k <= 3; k++) {
      const y = G + (k - 1) * FL;
      m.box('std', 0xe8e1d3, mL / 2, y, .08, mL, .22, .16);
      win(m, 2.3, y + 1.55, 2.3, 1.45, { frame: pvc, glass: 0x3b4a52, shutter: [.4, .9, .2][k - 1], transom: true });
      win(m, 6.0, y + 1.6, 1.4, 1.3, { frame: pvc, glass: 0x46565e, shutter: .5 });
    }
    m.mesh(new T.PlaneGeometry(1.4, .95), flag, 2.3, G + FL + 1.35, .3);
    ac(m, 7.3, G + .6);
    m.box('std', 0x2a2c2e, 3.4, 1.55, .06, 6.2, 2.9, .08);
    win(m, 2.3, 1.6, 3.4, 2.3, { frame: 0x2a2c2e, glass: 0x4a565d, sill: false });
    for (let i = 0; i <= 16; i++) m.box('metal', 0x1d1f20, .65 + i * .21, 1.6, .17, .03, 2.4, .03);
    for (const y of [.65, 1.6, 2.55]) m.box('metal', 0x1d1f20, 2.3, y, .17, 3.5, .03, .03);
    m.box('metal', 0x2a2c2e, 5.2, 1.25, .1, 1.1, 2.45, .06);
    m.box('glass', 0x3a4a52, 5.2, 1.35, .14, .88, 2.05, .02);
    m.box('std', 0x1b1b1d, mL / 2 + .2, 3.55, .25, mL - .2, 1.25, .18);
    m.disc('std', 0xd99a2b, 1.0, 3.55, .35, .42, .04);
    m.sign('MIZRAK AMBALAJ', mL / 2 + .5, 3.8, .345, 5.6, .6, '#1b1b1d', '#e7c56a');
    m.sign('PLASTİK | TEMİZLİK', mL / 2 + .5, 3.25, .345, 4.0, .38, '#1b1b1d', '#f2ead8');

    // --- Kule Sakinleri binası (orta): üst katlar dolu, zemin kat kabuk + iç mekân
    const polyK = [[145.4, -1148.0], [144.3, -1141.2], [163.7, -1138.2], [164.7, -1145.0]];
    extrude(polyK, H - G, klinkerMat, G); parapet(polyK, H);
    const k = frame(163.7, -1138.2, 164.7, -1145.0), kL = k.L, inner = 0xe8dcc3;
    for (const e of edges(polyK)) {
      if (Math.abs(e.at(e.L / 2, 0)[0] - 164.2) < .6) continue; // sokak cephesi ayrıca
      e.box('std', inner, e.L / 2, G / 2, -.15, e.L, G, .3);
    }
    for (let k2 = 1; k2 <= 3; k2++) {
      const y = G + (k2 - 1) * FL;
      k.box('std', 0xe8e1d3, kL / 2, y, .08, kL, .22, .16);
      win(k, 1.0, y + 1.7, .95, 1.15, { frame: k2 === 1 ? 0x2f5aa8 : pvc, glass: 0x46565e });
      if (k2 === 1) continue;
      k.box('std', 0xe8e1d3, 4.4, y + .05, .55, 2.6, .16, 1.1);
      win(k, 4.4, y + 1.25, 1.0, 2.15, { frame: pvc, glass: 0x2f3b41, sill: false });
      k.box('metal', 0xd9dcdc, 4.4, y + 1.05, 1.08, 2.6, .05, .05);
      for (let i = 0; i <= 12; i++) k.box('metal', 0xd9dcdc, 3.1 + i * 2.6 / 12, y + .6, 1.08, .025, .9, .025);
      ac(k, 6.2, y + 2.1);
    }
    ac(k, 2.6, G + .55);
    // 1. kat: lacivert çerçeveli, yeşil zeminli müzik aletleri panosu
    k.box('std', 0x1f3d7a, 4.4, 4.95, .1, 2.1, 1.5, .14);
    const art = canvasTex(512, 360, (g, w, h) => {
      g.fillStyle = '#4f9a3c'; g.fillRect(0, 0, w, h);
      const guitar = (x, y, s, rot, col) => {
        g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.fillStyle = col;
        g.beginPath(); g.ellipse(0, 40, 36, 42, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(0, -12, 27, 30, 0, 0, 7); g.fill();
        g.fillRect(-6, -125, 12, 95); g.fillRect(-11, -148, 22, 26);
        g.fillStyle = '#1d1d1d'; g.beginPath(); g.arc(0, 12, 10, 0, 7); g.fill(); g.restore();
      };
      guitar(105, 205, 1.05, -.35, '#f1c232'); guitar(255, 195, 1.2, .08, '#232323'); guitar(405, 210, 1.0, .42, '#f1c232');
      g.fillStyle = '#fff6d0'; g.font = '700 54px Arial'; g.fillText('♪', 175, 80); g.fillText('♫', 330, 95); g.fillText('♪', 455, 60);
    });
    k.mesh(new T.PlaneGeometry(1.85, 1.25), new T.MeshStandardMaterial({ map: art, roughness: .8 }), 4.4, 4.95, .175);
    // zemin kat cephe: apartman holü (u 0–1,8) ve dükkân vitrini (u 1,8–kL), kapı aralığı u 3,85–4,95
    const D0 = 3.85, D1 = 4.95;
    k.box('std', 0xcfc3ad, .9, G / 2, -.15, 1.8, G, .3);
    k.box('std', 0xbdb3a3, .9, .12, .4, 1.5, .24, .8);
    k.box('metal', 0x1c1e1f, .9, 1.45, .03, 1.25, 2.7, .06);
    k.box('glass', 0x2b3439, .9, 1.45, .065, 1.08, 2.5, .02);
    for (let i = 0; i < 6; i++) k.box('metal', 0x1c1e1f, .4 + i * .2, 1.45, .09, .025, 2.5, .025);
    for (const y of [.6, 1.45, 2.3]) k.box('metal', 0x1c1e1f, .9, y, .09, 1.08, .025, .025);
    k.box('std', 0x141414, 1.95, 1.6, .2, .3, 2.8, .16);
    const vs = k.sign('AMBALAJ & TEMİZLİK', 1.95, 1.6, .285, 2.7, .26, '#141414', '#e7c56a'); vs.rotation.z = Math.PI / 2;
    k.box('std', 0xcfc3ad, (1.8 + kL) / 2, G - .3, -.1, kL - 1.8, .6, .3);
    k.box('std', 0xf7f7f5, (1.8 + kL) / 2 + .2, G - .32, .12, 2.9, .55, .12);
    k.sign('Kule Sakinleri', (1.8 + kL) / 2 + .2, G - .3, .185, 2.7, .46, '#f7f7f5', '#262626');
    for (const u of [1.84, 2.85, D0, D1, 5.9, kL - .04]) k.box('metal', 0x9fa4a6, u, (G - .6) / 2, -.05, .07, G - .6, .09);
    for (const y of [.08, 2.62, G - .62]) for (const [a, b] of [[1.84, D0], [D1, kL - .04]]) k.box('metal', 0x9fa4a6, (a + b) / 2, y, -.05, b - a, .07, .09);
    k.box('metal', 0x9fa4a6, (D0 + D1) / 2, 2.62, -.05, D1 - D0, .07, .09);
    for (const [a, b] of [[1.84, D0], [D1, kL - .04]]) {
      k.box('clear', 0xbcd2d8, (a + b) / 2, 1.35, -.05, b - a - .06, 2.5, .02);
      k.box('metal', 0xa9aeb0, (a + b) / 2, .2, -.04, b - a - .06, .3, .03);
    }
    k.box('clear', 0xbcd2d8, (D0 + D1) / 2, 2.9, -.05, D1 - D0 - .06, .5, .02);
    k.box('clear', 0xbcd2d8, D0 + .05, 1.3, -.56, .03, 2.45, 1.0); // içe açık cam kapı
    k.box('metal', 0x9fa4a6, D0 + .05, 1.3, -1.06, .05, 2.45, .05);
    k.box('metal', 0xc7c9ca, D0 + .09, 1.1, -.95, .03, .4, .03);
    k.box('std', 0x6b6158, (D0 + D1) / 2, .03, .25, D1 - D0 + .3, .06, .6); // paspas
    // kaldırımda bisiklet ve plastik masa
    const wheel = new T.TorusGeometry(.32, .025, 6, 20), dark = new T.MeshStandardMaterial({ color: 0x1d1f22, roughness: .6 });
    for (const du of [-.52, .52]) k.mesh(wheel, dark, 2.6 + du, .35, 1.25);
    k.box('metal', 0x8a1f1f, 2.6, .62, 1.25, .9, .04, .04);
    k.box('metal', 0x8a1f1f, 2.4, .5, 1.25, .04, .4, .04);
    k.box('metal', 0x8a1f1f, 3.05, .6, 1.25, .04, .52, .04);
    k.box('std', 0x111111, 2.4, .74, 1.25, .24, .05, .1);
    k.box('metal', 0x222222, 3.05, .88, 1.25, .06, .04, .5);
    k.cyl('std', 0xf2f2ef, 6.2, .72, 1.5, .42, .04);
    k.cyl('std', 0xf2f2ef, 6.2, .36, 1.5, .05, .7);

    // --- İç mekân: FRP kulübü
    const R0 = 1.8, RD = 9, wood = 0x6d4a31;
    k.box('wood', 0xb08a68, (R0 + kL) / 2, .05, -RD / 2, kL - R0, .06, RD);
    k.box('std', 0xf2efe8, (R0 + kL) / 2, G - .05, -RD / 2, kL - R0, .1, RD);
    k.box('std', inner, R0 + .1, G / 2, -RD / 2, .2, G, RD);
    k.box('std', 0x2f4a3e, (R0 + kL) / 2, G / 2, -RD - .1, kL - R0, G, .2);
    k.box('std', 0x5a3f2c, (R0 + kL) / 2, .06, -.4, kL - R0, .12, .06);
    // kitaplık ve oyun kutuları (kuzey duvarı)
    for (const v0 of [-2.2, -6.4]) {
      k.box('std', 0x3e2a1d, kL - .45, 1.1, v0, .4, 2.2, 2.6);
      for (let s = 0; s < 5; s++) {
        k.box('std', 0x553a27, kL - .42, .1 + s * .5, v0, .38, .04, 2.5);
        for (let i = 0; i < 7; i++) if (rnd() > .15) {
          const hgt = .18 + rnd() * .22;
          k.box('std', [0x9b2d2d, 0x2d5d9b, 0xd9a520, 0x3c7a3c, 0x6b3c8f, 0xe8e2d0, 0x1f1f1f][(i + s) % 7], kL - .45, .12 + s * .5 + hgt / 2, v0 - 1.1 + i * .34, .3, hgt, .28);
        }
      }
    }
    // afiş ve kulüp panosu (arka duvar)
    const poster = canvasTex(512, 720, (g, w, h) => {
      const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, '#2b1630'); grd.addColorStop(1, '#7a2318'); g.fillStyle = grd; g.fillRect(0, 0, w, h);
      g.fillStyle = '#1a0d10'; g.beginPath(); g.moveTo(256, 120); g.lineTo(120, 600); g.lineTo(392, 600); g.closePath(); g.fill(); // kule
      g.fillStyle = '#f2c14e'; for (let i = 0; i < 6; i++) g.fillRect(232 + (i % 2) * 20, 230 + i * 55, 14, 24);
      g.strokeStyle = '#f2c14e'; g.lineWidth = 6; g.beginPath();
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 - Math.PI / 2; g.lineTo(256 + Math.cos(a) * 70, 110 + Math.sin(a) * 70); } g.closePath(); g.stroke();
      g.fillStyle = '#f2c14e'; g.font = '700 54px Georgia'; g.textAlign = 'center'; g.fillText('20', 256, 128);
      g.fillStyle = '#f6ead0'; g.font = '700 58px Georgia'; g.fillText('KULE SAKİNLERİ', 256, 670);
    });
    k.mesh(new T.PlaneGeometry(1.3, 1.83), new T.MeshStandardMaterial({ map: poster, roughness: .7 }), 3.6, 1.85, -RD + .02);
    k.box('std', 0x6b4a2e, 5.6, 1.7, -RD + .03, 1.4, 1.0, .04);
    for (let i = 0; i < 6; i++) k.box('std', 0xf4f1e6, 5.15 + (i % 3) * .45, 1.95 - (i / 3 | 0) * .45, -RD + .07, .32, .38, .01, (rnd() - .5) * .2);
    // masa
    const TU = 4.3, TV = -5.0, TOP = .76;
    k.box('std', wood, TU, TOP - .025, TV, 1.3, .05, 2.6);
    for (const du of [-.55, .55]) for (const dv of [-1.15, 1.15]) k.box('std', 0x4b3222, TU + du, (TOP - .05) / 2, TV + dv, .07, TOP - .05, .07);
    const mat = canvasTex(512, 1024, (g, w, h) => {
      g.fillStyle = '#5d6b55'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#8f8a7c';
      for (const [x, y, ww, hh] of [[40, 80, 200, 300], [240, 200, 220, 120], [120, 380, 120, 360], [60, 740, 380, 220]]) g.fillRect(x, y, ww, hh);
      g.strokeStyle = 'rgba(30,30,30,.45)'; g.lineWidth = 2;
      for (let x = 0; x <= w; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
      for (let y = 0; y <= h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
      g.fillStyle = '#2d6ea8'; g.beginPath(); g.ellipse(330, 840, 70, 40, 0, 0, 7); g.fill();
      g.fillStyle = '#7a1f1f'; g.font = '700 40px Georgia'; g.fillText('☠', 150, 560);
    });
    const matMesh = k.mesh(new T.PlaneGeometry(1.15, 2.3), new T.MeshStandardMaterial({ map: mat, roughness: .95 }), TU, TOP + .002, TV);
    matMesh.rotation.x = -Math.PI / 2; matMesh.rotation.order = 'YXZ';
    // zindan ustası paravanı, karakter kâğıtları, minyatürler, zarlar, atıştırmalık
    for (const s of [-1, 0, 1]) k.box('std', 0x6e1f22, TU + s * .33, TOP + .16, TV - 1.05 + Math.abs(s) * .06, .32, .32, .015);
    k.sign('ZİNDAN USTASI', TU, TOP + .2, TV - 1.03, .3, .08, '#6e1f22', '#e8c45a');
    const seats = [[TU - .95, TV + .55], [TU - .95, TV - .55], [TU + .95, TV + .1], [TU, TV - 1.65]];
    for (const [su, sv] of seats) {
      const du = TU - su, dv = TV - sv, dl = Math.hypot(du, dv), nu = du / dl, nv = dv / dl;
      const pu = su + nu * .55, pv = sv + nv * .55;
      k.box('std', 0xf6f3ea, pu, TOP + .004, pv, .2, .004, .28, 0);
      k.box('std', 0x2a2a2a, pu + .13, TOP + .008, pv, .01, .01, .16);
      for (let i = 0; i < 3; i++) k.ball('std', [0xc0392b, 0x2980b9, 0x8e44ad, 0x27ae60, 0xf1c40f][(i + Math.round(su * 3)) % 5], pu - .14 + i * .06, TOP + .018, pv + .16, .016);
      const [cx, cz] = k.at(su - nu * .18, sv - nv * .18);
      add('std', 'box', 0x4b3222, cx, .45, cz, .44, .05, .44, k.yaw);
      for (const [a, b] of [[-.19, -.19], [.19, -.19], [-.19, .19], [.19, .19]]) { const [lx, lz] = k.at(su - nu * .18 + a, sv - nv * .18 + b); add('std', 'box', 0x3b2618, lx, .22, lz, .04, .44, .04); }
      const [bx, bz] = k.at(su - nu * .42, sv - nv * .42);
      add('std', 'box', 0x4b3222, bx, .75, bz, .44, .55, .05, Math.atan2(nv, nu) * 0 + k.yaw + (Math.abs(nu) > .5 ? Math.PI / 2 : 0));
    }
    for (let i = 0; i < 9; i++) { const u = TU - .35 + rnd() * .7, v = TV - .5 + rnd() * 1.2; k.cyl('std', 0x7c7f83, u, TOP + .006, v, .014, .006); k.cyl('std', [0xb03a2e, 0x2e6eb0, 0x3f8a46, 0xd6b03a, 0xdddddd][i % 5], u, TOP + .03, v, .008, .04); k.ball('std', 0xe0b48f, u, TOP + .055, v, .009); }
    add('std', 'ico', 0x2e8b57, ...k.at(TU + .35, TV + .2).flatMap((c, j) => j ? [TOP + .06, c] : [c]), .06, .06, .06); // ejderha figürü
    k.cyl('std', 0xd4a017, TU + .3, TOP + .04, TV - .4, .09, .07); k.ball('std', 0xe8b04a, TU + .3, TOP + .08, TV - .4, .05);
    for (const [du, dv] of [[-.5, .95], [.52, -.1], [-.5, -.2]]) k.cyl('std', 0xc0392b, TU + du, TOP + .06, TV + dv, .033, .12);
    // sarkıt lamba ve ışıklar
    k.cyl('metal', 0x2b2b2b, TU, G - .5, TV, .008, 1.0);
    k.cyl('std', 0x2c3e2f, TU, G - 1.05, TV, .32, .22, 'cyl');
    const bulb = k.mesh(new T.SphereGeometry(.07, 12, 8), new T.MeshStandardMaterial({ color: 0xfff1c9, emissive: 0xffd98a, emissiveIntensity: 2.5 }), TU, G - 1.18, TV);
    bulb.castShadow = false;
    const lamp = new T.PointLight(0xffd9a0, 0, 9, 1.4); lamp.position.set(...(() => { const [x, z] = k.at(TU, TV); return [x, G - 1.25, z]; })()); group.add(lamp);
    const fill = new T.PointLight(0xfff0d8, 0, 8, 1.6); fill.position.set(...(() => { const [x, z] = k.at(TU, -1.8); return [x, G - .4, z]; })()); group.add(fill);

    // oyuncular: yaya modelleri oturtulur (3 oyuncu + zindan ustası)
    const players = [];
    const loader = new GLTFLoader();
    ['carlos_casual', 'emma_casual', 'andre_casual', 'leo_smart'].forEach((name, i) => {
      loader.load('./models/yayalar/' + name + '.glb', gltf => {
        const root = gltf.scene, [su, sv] = seats[i];
        root.traverse(n => { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; n.frustumCulled = false; } });
        const [x, z] = k.at(su, sv), [tx, tz] = k.at(TU, TV);
        root.position.set(x, -.46, z); root.rotation.y = Math.atan2(tx - x, tz - z);
        group.add(root);
        const mixer = new T.AnimationMixer(root), idle = gltf.animations.find(a => a.name === 'Idle');
        if (idle) { const act = mixer.clipAction(idle); act.play(); act.time = i * 1.7; }
        const bone = b => root.getObjectByName('mixamorig' + b) || root.getObjectByName('mixamorig:' + b);
        // Oturma pozu: kemikler dünya uzayında hedef yönlere çevrilir (kemik eksenlerinden bağımsız).
        const fw = new T.Vector3(Math.sin(root.rotation.y), 0, Math.cos(root.rotation.y)), dn = new T.Vector3(0, -1, 0);
        const dir = (a, b) => new T.Vector3().addScaledVector(fw, a).addScaledVector(dn, b).normalize();
        const chain = [
          ['LeftUpLeg', 'LeftLeg', dir(1, .08)], ['RightUpLeg', 'RightLeg', dir(1, .08)],
          ['LeftLeg', 'LeftFoot', dir(.12, 1)], ['RightLeg', 'RightFoot', dir(.12, 1)],
          ['LeftArm', 'LeftForeArm', dir(.5, .86)], ['RightArm', 'RightForeArm', dir(.5, .86)],
          ['LeftForeArm', 'LeftHand', dir(1, .12)], ['RightForeArm', 'RightHand', dir(1, .12)],
        ].map(([a, b, d]) => [bone(a), bone(b), d]).filter(([a, b]) => a && b);
        root.position.y = -.33;
        players.push({ mixer, chain });      }, undefined, err => console.warn('FRP oyuncusu yüklenemedi', name, err));
    });

    // zarlar
    const dice = { d20: makeDie(20), d10: makeDie(10) };
    let roll = null;
    const hud = document.createElement('div');
    hud.className = 'zar-hud';
    hud.innerHTML = '<div class="zar-baslik">Kule Sakinleri · masaya hoş geldin</div><div class="zar-dugmeler"><button data-zar="d20">d20 at <span class="tus">R</span></button><button data-zar="d10">d10 at <span class="tus">F</span></button><button data-zar="quest" style="background:#1c5d47">⚔ Senaryo Oyna</button></div><div class="zar-story" hidden style="margin-top:8px;padding:8px 10px;background:rgba(0,0,0,.35);border-radius:10px;max-width:440px;font-size:13px;line-height:1.45"></div><div class="zar-sonuc" aria-live="polite">Zarını at, zindan ustası bekliyor.</div>';
    Object.assign(hud.style, { position: 'fixed', left: '50%', top: '84px', transform: 'translateX(-50%)', zIndex: 40, background: 'rgba(32,24,20,.88)', color: '#f6ead0', padding: '10px 14px', borderRadius: '14px', font: '14px/1.35 system-ui, sans-serif', textAlign: 'center', display: 'none', boxShadow: '0 6px 22px rgba(0,0,0,.35)', maxWidth: '92vw' });
    document.body.appendChild(hud);
    const style = document.createElement('style');
    style.textContent = '.zar-hud .zar-baslik{font-weight:700;letter-spacing:.04em;margin-bottom:6px;color:#f2c14e}.zar-hud .zar-dugmeler{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}.zar-hud button{background:#7a2318;color:#fff6e3;border:0;border-radius:9px;padding:7px 12px;font:700 13px system-ui,sans-serif;cursor:pointer}.zar-hud button:hover{background:#9b2f20}.zar-hud .tus{display:inline-block;background:rgba(255,255,255,.2);border-radius:4px;padding:0 5px;margin-left:5px;font-size:12px;line-height:18px}.zar-hud .zar-sonuc{margin-top:7px;min-height:1.3em}.zar-hud .zar-sonuc b{font-size:20px;color:#f2c14e}.zar-choices{display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin-top:8px}';
    document.head.appendChild(style);
    const sonuc = hud.querySelector('.zar-sonuc'), storyBox = hud.querySelector('.zar-story');
    const SCENES = [
      { title: '1/4 · Sisli Körfez İskelesi', text: 'Gece yarısı Karşıyaka İskelesi’nde yeşil bir fener yanıyor. Eski kayıkçı fısıldıyor: “Fenerin sırrı açıkta...”',
        opts: [{ label: 'Kayıkçıyı ikna et (d20 ≥ 10)', die: 'd20', dc: 10 }, { label: 'Gizlice sandala atla (d20 ≥ 12)', die: 'd20', dc: 12 }] },
      { title: '2/4 · Batık Fenerin Kapısı', text: 'Sislerin içinden taş bir deniz feneri yükseliyor. Demir kapı paslı bir zincirle mühürlenmiş.',
        opts: [{ label: 'Zinciri kır (d10 ≥ 5)', die: 'd10', dc: 5 }, { label: 'Rünleri çöz (d20 ≥ 11)', die: 'd20', dc: 11 }] },
      { title: '3/4 · Hayalet Kaptan', text: 'Fener odasında eski bir kaptanın gölgesi beliriyor: “Körfezin haritasını kimseye vermem!”',
        opts: [{ label: 'Kılıcını çek! (d10 ≥ 6)', die: 'd10', dc: 6 }, { label: 'Barışçıl pazarlık (d20 ≥ 12)', die: 'd20', dc: 12 }] },
      { title: '4/4 · Körfezin Hazinesi', text: 'Son mühür açılıyor! Parlayan bir deniz haritası ve antik zar kutusu masanın ortasında.',
        opts: [{ label: 'Hazineyi al ve dön! (d20)', die: 'd20', dc: 1 }] }
    ];
    let questIdx = -1, questScore = 0, rollCb = null;
    function renderStory() {
      if (questIdx < 0) { storyBox.hidden = true; return; }
      const sc = SCENES[questIdx];
      storyBox.hidden = false;
      storyBox.innerHTML = `<div style="color:#ffd34d;font-weight:700;margin-bottom:4px">${sc.title}</div><div>${sc.text}</div><div class="zar-choices"></div>`;
      const ch = storyBox.querySelector('.zar-choices');
      sc.opts.forEach(o => {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = o.label;
        b.onclick = e => {
          e.stopPropagation();
          if (roll && !roll.done) return;
          for (const x of ch.children) x.disabled = true;
          at(o.die, res => {
            const ok = res >= o.dc;
            if (ok) questScore++;
            if (questIdx >= SCENES.length - 1) {
              questIdx = -1; storyBox.hidden = true;
              window.dispatchEvent(new CustomEvent('ksk-frp-complete', { detail: { score: questScore } }));
              sonuc.innerHTML = `<b>Macera Bitti!</b> (${questScore}/4 başarı) · +120 Ün & FRP Zar Seti kazanıldı!`;
            } else {
              questIdx++;
              setTimeout(renderStory, 900);
            }
          });
        };
        ch.append(b);
      });
    }
    hud.querySelectorAll('button').forEach(b => b.addEventListener('click', e => {
      e.stopPropagation();
      if (b.dataset.zar === 'quest') { questIdx = 0; questScore = 0; renderStory(); sonuc.textContent = 'Zindan Ustası: “Seçimini yap!”'; }
      else at(b.dataset.zar);
      b.blur();
    }));
    let inside = false, lastCam = null;
    document.addEventListener('keydown', e => {
      if (!inside || e.repeat || ['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
      if (e.code === 'KeyR') at('d20'); else if (e.code === 'KeyF') at('d10');
    });
    const sozler = {
      d20: { 20: 'KRİTİK! Ejderhanın pulları çatladı, masa ayakta!', 1: 'Kritik başarısızlık… Kılıcın elinden kayıp kuyuya düştü.', hi: 'Güzel atış! Zindan ustası not alıyor.', lo: 'Hmm… goblin sırıtıyor.' },
      d10: { 10: 'Tam hasar! Maksimum.', 1: 'Sıyırdı geçti.', hi: 'Sağlam vuruş.', lo: 'Zayıf ama yeter.' },
    };
    function at(type, cb = null) {
      if (!lastCam) return;
      rollCb = cb;
      const die = dice[type], n = die.sides, result = 1 + Math.floor(Math.random() * n);
      const fwd = new T.Vector3(); lastCam.getWorldDirection(fwd);
      const p0 = lastCam.position.clone().addScaledVector(fwd, .55); p0.y -= .35;
      const [lx, lz] = k.at(TU + (Math.random() - .5) * .6, TV + .35 + (Math.random() - .5) * 1.0);
      const n0 = die.normals[result - 1];
      const qEnd = new T.Quaternion().setFromUnitVectors(n0, new T.Vector3(0, 1, 0));
      qEnd.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.random() * Math.PI * 2));
      for (const d of Object.values(dice)) if (d !== die && roll?.die === d) d.mesh.visible = true;
      die.mesh.visible = true; die.mesh.position.copy(p0);
      roll = { die, type, result, start: performance.now(), p0, p1: new T.Vector3(lx, TOP + die.rest[result - 1], lz), axis: new T.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize(), q0: new T.Quaternion().random(), qEnd, qMid: null, done: false };
      sonuc.textContent = type + ' yuvarlanıyor…';
    }
    function updateRoll(dt) {
      if (!roll || roll.done) return;
      const r = roll, s = Math.min(1, (performance.now() - r.start) / 1500); // gerçek saat: düşük FPS'te de 1,5 sn
      const e = 1 - (1 - s) ** 3, m = r.die.mesh;
      m.position.lerpVectors(r.p0, r.p1, e);
      if (s < .35) { const a = s / .35; m.position.y = T.MathUtils.lerp(r.p0.y, r.p1.y, a) + Math.sin(Math.PI * a) * .16; }
      else { const a = (s - .35) / .65; m.position.y = r.p1.y + Math.abs(Math.sin(a * Math.PI * 3)) * .07 * (1 - a) ** 2; }
      if (s < .8) m.quaternion.copy(r.q0).multiply(new T.Quaternion().setFromAxisAngle(r.axis, 16 * (1 - (1 - s / .8) ** 2)));
      else { if (!r.qMid) r.qMid = m.quaternion.clone(); m.quaternion.slerpQuaternions(r.qMid, r.qEnd, T.MathUtils.smoothstep((s - .8) / .2, 0, 1)); }
      if (s >= 1) {
        r.done = true; m.position.copy(r.p1); m.quaternion.copy(r.qEnd);
        const sz = sozler[r.type], line = sz[r.result] || (r.result > r.die.sides / 2 ? sz.hi : sz.lo);
        sonuc.innerHTML = r.type + ': <b>' + r.result + '</b> — ' + line;
        if (rollCb) { const fn = rollCb; rollCb = null; fn(r.result); }
      }
    }
    const _a = new T.Vector3(), _b = new T.Vector3(), _q = new T.Quaternion(), _p = new T.Quaternion(), _w = new T.Quaternion();
    function aimBone(b, child, target) {
      b.getWorldPosition(_a); child.getWorldPosition(_b);
      _q.setFromUnitVectors(_b.sub(_a).normalize(), target);
      b.getWorldQuaternion(_w); b.parent.getWorldQuaternion(_p);
      b.quaternion.copy(_p.invert().multiply(_q.multiply(_w)));
      b.updateMatrixWorld(true);
    }
    function walkable(x, z) {
      const [u, v] = k.local(x, z);
      if (u < R0 - .6 || u > kL + .6 || v < -RD - .6 || v > 1.4) return null;
      if (u > D0 + .2 && u < D1 - .2 && v > -.7) return true;   // kapıdan geçiş
      if (v > -.3) return null;                                   // dışarısı: olağan kurallar
      if (u < R0 + .45 || u > kL - .75 || v < -RD + .4) return false;
      if (Math.abs(u - TU) < 1.45 && v < TV + 1.55 && v > TV - 2.05) return false; // masa ve sandalyeler
      return true;
    }
    function update(camera, dt) {
      lastCam = camera;
      for (const p of players) { p.mixer.update(dt); for (const [b, c, d] of p.chain) aimBone(b, c, d); }
      updateRoll(dt);
      if (camera) {
        const [u, v] = k.local(camera.position.x, camera.position.z);
        const now = u > R0 && u < kL && v < -.1 && v > -RD && camera.position.y < G;
        if (now !== inside) { inside = now; hud.style.display = now ? 'block' : 'none'; }
        const near = Math.hypot(camera.position.x - 160, camera.position.z + 1143) < 60;
        lamp.intensity = near ? 6 : 0; fill.intensity = near ? 2.5 : 0;
      }
    }
    kule = { update, walkable };

    // --- Cevdet Bilsay köşesindeki beyaz apartman (Nergis Çiçek Evi)
    const poly2 = [[146.8, -1156.9], [145.6, -1149.1], [164.7, -1146.2], [165.9, -1154.0]];
    const G2 = 3.4, H2 = G2 + 4 * FL;
    extrude(poly2, H2, new T.MeshStandardMaterial({ map: plasterTexture([241, 240, 235]), roughness: .9 }));
    parapet(poly2, H2, 0xdedcd6);
    const e2 = frame(164.7, -1146.2, 165.9, -1154.0), n2 = frame(165.9, -1154.0, 146.8, -1156.9);
    for (const e of [e2, n2]) for (let f = 1; f <= 4; f++) {
      const y = G2 + (f - 1) * FL;
      e.box('std', 0x575c61, e.L / 2, y, .1, e.L, .32, .2);
      for (const [u, w] of e === e2 ? [[1.6, 1.5], [4.3, .9]] : [[4.6, 1.5], [8.2, 1.5], [11.8, 1.5], [15.6, 1.5]])
        win(e, u, y + 1.6, w, 1.4, { frame: pvc, glass: 0x3f4d55, shutter: (f + u | 0) % 3 ? .3 : 1.0 });
    }
    for (let f = 1; f <= 4; f++) {
      const y = G2 + (f - 1) * FL;
      for (const [e, u] of [[e2, e2.L - 1.3], [n2, 1.3]]) {
        e.box('std', 0xf3f3f0, u, y + .05, .6, 2.6, .18, 1.2);
        e.box('std', 0xf6f6f3, u, y + .65, 1.17, 2.6, 1.0, .06);
        e.box('std', 0x575c61, u, y + 1.17, 1.17, 2.66, .06, .1);
      }
      win(e2, e2.L - 1.3, y + 1.2, .9, 2.1, { frame: pvc, glass: 0x2f3b41, sill: false });
      if (f % 2) ac(n2, 3.0, y + 2.2);
      if (f === 2 || f === 3) n2.mesh(new T.PlaneGeometry(1.2, .8), flag, 1.3, y + .75, 1.22);
    }
    e2.box('std', 0xd8d4cc, e2.L / 2, G2 / 2, .03, e2.L, G2, .06);
    e2.box('glass', 0x3e4b52, 3.2, 1.45, .08, 5.2, 2.5, .03);
    e2.box('std', 0x8d4f30, 3.4, 2.85, .9, 6.0, .06, 1.8, .22);
    for (let u = .5; u < 6.4; u += .3) e2.box('std', 0x6f3a22, u, 2.86, .9, .03, .07, 1.82, .22);
    e2.box('std', 0xcbb48f, 3.6, 1.45, 1.6, 2.6, 2.5, .03);
    for (const u of [.6, 6.2]) e2.cyl('metal', 0x5a5f62, u, 1.4, 1.75, .04, 2.8);
    e2.box('std', 0xf7f7f5, .9, 4.8, .55, .08, 1.7, .9);
    for (const s of [-1, 1]) e2.box('std', 0xc8202a, .9 + s * .05, 4.85, .55, .01, .9, .45);
    e2.box('std', 0xf4f2ee, 3.4, 3.15, .2, 2.2, .36, .06);
    e2.sign('NERGİS ÇİÇEK EVİ', 3.4, 3.15, .24, 2.1, .3, '#f4f2ee', '#b3261e');
    n2.box('std', 0xd8d4cc, n2.L / 2, G2 / 2, .03, n2.L, G2, .06);
    n2.box('glass', 0x3e4b52, 10.5, 1.45, .08, 11, 2.5, .03);
    n2.box('metal', 0x9ea3a6, 10.5, 2.9, .1, 11.2, .5, .1);
  }
  // d20 (ikosahedron) ve d10 (beşgen yamuk yüzlü) — yüzler sayı atlasından dokulanır.
  function makeDie(sides) {
    const cols = 5, rows = sides === 20 ? 4 : 2, r = sides === 20 ? .05 : .046;
    const atlas = canvasTex(cols * 96, rows * 96, (g) => {
      for (let i = 0; i < sides; i++) {
        const cx = (i % cols) * 96, cy = (i / cols | 0) * 96;
        g.fillStyle = sides === 20 ? '#7a1f8f' : '#1f6f8f'; g.fillRect(cx, cy, 96, 96);
        g.fillStyle = '#fff4d6'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 ' + (i + 1 > 9 ? 30 : 36) + 'px Georgia';
        g.fillText(String(i + 1), cx + 48, cy + (sides === 20 ? 58 : 44));
        if (i + 1 === 6 || i + 1 === 9) g.fillRect(cx + 38, cy + (sides === 20 ? 76 : 62), 20, 3);
      }
    });
    const pos = [], uv = [], normals = [], rest = [];
    const cell = (i, a, b) => [((i % cols) + a) / cols, 1 - ((i / cols | 0) + 1 - b) / rows];
    if (sides === 20) {
      const g = new T.IcosahedronGeometry(r, 0), p = g.attributes.position;
      for (let f = 0; f < 20; f++) {
        const vs = [0, 1, 2].map(j => new T.Vector3().fromBufferAttribute(p, f * 3 + j));
        vs.forEach(v => pos.push(v.x, v.y, v.z));
        uv.push(...cell(f, .5, .92), ...cell(f, .06, .16), ...cell(f, .94, .16));
        const n = new T.Vector3().subVectors(vs[1], vs[0]).cross(new T.Vector3().subVectors(vs[2], vs[0])).normalize();
        normals.push(n); rest.push(n.dot(vs[0]));
      }
    } else {
      const a = .11 * r, Tp = new T.Vector3(0, r, 0), Bp = new T.Vector3(0, -r, 0);
      const U = i => new T.Vector3(Math.cos(i * 1.2566) * r, a, Math.sin(i * 1.2566) * r);
      const Lw = i => new T.Vector3(Math.cos(i * 1.2566 + .6283) * r, -a, Math.sin(i * 1.2566 + .6283) * r);
      const faces = [];
      for (let i = 0; i < 5; i++) { faces.push([Tp, U(i), Lw(i), U(i + 1)]); faces.push([Bp, Lw(i), U(i + 1), Lw(i + 1)]); }
      faces.forEach(([P, A0, F, C0], f) => {
        let A = A0, C = C0;
        const cen = new T.Vector3().add(P).add(A).add(F).add(C).multiplyScalar(.25);
        let n = new T.Vector3().subVectors(A, P).cross(new T.Vector3().subVectors(F, P));
        if (n.dot(cen) < 0) { A = C0; C = A0; n = new T.Vector3().subVectors(A, P).cross(new T.Vector3().subVectors(F, P)); }
        n = new T.Vector3().subVectors(F, P).cross(new T.Vector3().subVectors(C, A)).normalize();
        if (n.dot(cen) < 0) n.negate();
        for (const v of [P, A, F, P, F, C]) pos.push(v.x, v.y, v.z);
        const uP = cell(f, .5, .96), uA = cell(f, .08, .5), uF = cell(f, .5, .04), uC = cell(f, .92, .5);
        uv.push(...uP, ...uA, ...uF, ...uP, ...uF, ...uC);
        normals.push(n); rest.push(Math.max(...[P, A, F, C].map(v => n.dot(v))) * .92);
      });
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    geo.computeVertexNormals();
    const mesh = new T.Mesh(geo, new T.MeshStandardMaterial({ map: atlas, roughness: .35, metalness: .05, flatShading: true }));
    mesh.castShadow = true; mesh.visible = false; group.add(mesh);
    return { sides, mesh, normals, rest };
  }

  // Komşu cepheler (fotoğraftaki No. 10 Öztürk Apt. ve kuzeydeki apartman).
  function neighbours() {
    const s = frame(218.5, -1238.3, 217.7, -1224.3); // No. 10
    f10(s);
    function f10(f) {
      f.box('std', 0x2b2c2d, 8.5, 2.9, .65, 10.5, .08, 1.3, .18); // koyu tente
      f.box('std', 0x2b2c2d, 8.5, 2.62, 1.28, 10.5, .5, .04);
      f.box('std', 0x1f2224, 8.5, 1.4, .05, 9.5, 2.4, .06); // kepenk
      f.box('std', 0xf1efea, 1.1, 2.35, .04, .9, .5, .04);
      f.sign('ÖZTÜRK APT.', 1.1, 2.42, .065, .8, .18, '#f1efea', '#3b3b3b');
      f.sign('NO:10', 1.1, 2.22, .065, .5, .15, '#f1efea', '#3b3b3b');
      // ferforje parmaklıklı pencere
      for (const u of [3.4]) {
        win(f, u, 4.9, 2.4, 1.6, { frame: 0xf4f3ef, glass: 0x2f3a3f });
        for (let i = 0; i <= 8; i++) f.box('metal', 0x262829, u - 1.2 + i * .3, 4.9, .2, .03, 1.7, .03);
        for (const y of [4.1, 4.5, 5.3, 5.7]) f.box('metal', 0x262829, u, y, .2, 2.45, .03, .03);
        for (let i = 0; i < 4; i++) f.disc('metal', 0x262829, u - .9 + i * .6, 4.9, .2, .22, .02, 'cyl8');
      }
    }
    // sokak levhaları (iki uçta)
    for (const [x, z, yaw] of [[204.9, -1171.5, .1], [216.9, -1289, .1]]) {
      add('metal', 'cyl', 0x333c40, x, 1.31, z, .04, 2.6, .04);
      for (const d of [yaw, yaw + Math.PI]) textSign('1851/3 SOKAK', x + .05 * Math.sin(d), 2.46, z + .05 * Math.cos(d), 1.9, .43, d, '#1f4a7a', '#ffffff');
    }
  }

  // ------------------------------------------------------------------ Gülbahçe Camii
  function cami() {
    const poly = [[165.7, -998.6], [165.0, -994.0], [173.0, -986.1], [179.2, -986.1], [186.3, -990.5], [187.7, -996.7], [178.8, -1006.9]];
    const [cx, cz] = centroid(poly), H = 8.2;
    const stoneTex = ashlarTexture([236, 227, 207]);
    const stone = new T.MeshStandardMaterial({ map: stoneTex, roughness: .8 });
    const lead = new T.MeshStandardMaterial({ color: 0x7c868c, roughness: .42, metalness: .55 });
    extrude(poly, H, stone);
    const es = edges(poly);
    const mid = f => f.at(f.L / 2, 0);
    // kuzey (1852 Sokak) cephesi giriş; güneybatı cephesi dükkânlar
    const entry = es.reduce((a, f) => mid(f)[1] < mid(a)[1] ? f : a);
    const near = (f, x, z) => Math.hypot(mid(f)[0] - x, mid(f)[1] - z);
    const shops = es.reduce((a, f) => near(f, 169, -990) < near(a, 169, -990) ? f : a);
    for (const f of es) {
      f.box('std', 0xe1d7c2, f.L / 2, H + .18, .16, f.L + .3, .36, .36);
      f.box('std', 0xd8ccb3, f.L / 2, H - .35, .08, f.L, .12, .16);
      f.box('std', 0xcfc3a9, f.L / 2, .3, .03, f.L, .6, .06);
      const n = Math.max(1, Math.floor((f.L - 1.4) / 2.6));
      for (let i = 0; i < n; i++) {
        const u = f.L / 2 + (i - (n - 1) / 2) * 2.6;
        if (f === entry && Math.abs(u - f.L / 2) < 2.4) continue;
        win(f, u, 5.5, .95, 1.6, { arch: true, frame: 0xf3ecdc, glass: 0x3e5a61, keystone: 0xd8ccb3 });
        if (f === shops) {
          f.box('metal', 0x9aa0a2, u, 1.45, .06, 2.2, 2.5, .06);
          for (let y = .3; y < 2.7; y += .14) f.box('metal', 0x7f8587, u, y, .095, 2.2, .02, .01);
          f.box('std', 0x255c47, u, 3.1, .12, 2.3, .45, .08);
        } else win(f, u, 2.4, .95, 1.5, { frame: 0xf3ecdc, glass: 0x3a4f55, lintel: 0xd8ccb3 });
      }
    }
    // Son cemaat yeri: revaklı sundurma ve küçük kubbeler
    {
      const f = entry, depth = 3.4, n = 5, span = (f.L - 1) / n;
      f.box('std', 0xe5dcc8, f.L / 2, 4.95, depth / 2, f.L - .4, .45, depth);
      f.box('std', 0xd6cab0, f.L / 2, 4.62, depth - .1, f.L - .4, .22, .3);
      f.box('std', 0xb6ab98, f.L / 2, .1, depth / 2, f.L, .2, depth + .2);
      const arch = new T.TorusGeometry(span / 2 - .25, .2, 8, 18, Math.PI);
      const smallDome = new T.SphereGeometry(1.15, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2);
      for (let i = 0; i <= n; i++) {
        const u = .5 + i * span;
        f.cyl('std', 0xf1ebdd, u, 1.8, depth - .3, .2, 3.6);
        f.box('std', 0xd8ccb3, u, 3.65, depth - .3, .5, .2, .5);
        f.box('std', 0xd8ccb3, u, .15, depth - .3, .5, .3, .5);
        if (i < n) {
          f.mesh(arch, stone, u + span / 2, 3.65, depth - .3);
          if (i % 2 === 0) f.mesh(smallDome, lead, u + span / 2, 5.17, depth / 2);
        }
      }
      // taç kapı ve kitabe
      const u = f.L / 2;
      f.box('std', 0xdfd3ba, u, 3.8, .2, 3.6, 7.6, .4);
      f.box('wood', 0xffffff, u, 1.45, .42, 1.7, 2.9, .06);
      f.disc('wood', 0xffffff, u, 2.9, .42, .85, .06);
      for (let k = 0; k < 4; k++) f.box('std', 0x5c341f, u + (k - 1.5) * .42, 1.45, .46, .02, 2.7, .01);
      f.sign('GÜLBAHÇE CAMİİ', u, 4.4, .43, 2.9, .55, '#1e5a44', '#ecd58b');
      f.box('std', 0xcbbd9f, u, 7.55, .42, 3.8, .25, .5);
    }
    // Kasnak, ana kubbe, köşe kubbecikleri
    const drumR = 6.3;
    mesh(new T.CylinderGeometry(drumR, drumR, 2.6, 8), stone, cx, H + 1.3, cz, Math.PI / 8);
    mesh(new T.CylinderGeometry(drumR + .25, drumR + .25, .28, 8), new T.MeshStandardMaterial({ color: 0xe3d8c1, roughness: .8 }), cx, H + 2.7, cz, Math.PI / 8);
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, rf = drumR * Math.cos(Math.PI / 8), ux = Math.cos(a), uz = -Math.sin(a);
      const px = cx + Math.sin(a) * rf - ux * .5, pz = cz + Math.cos(a) * rf - uz * .5;
      const f = frame(px, pz, px + ux, pz + uz);
      win(f, .5, H + 1.15, .55, 1.0, { arch: true, frame: 0xf1e9d8, glass: 0x34474d, sill: false, mullion: false });
      // payanda
      const b = a + Math.PI / 8, rr = drumR * .98;
      add('std', 'box', 0xe0d5bd, cx + Math.sin(b) * rr, H + 1.1, cz + Math.cos(b) * rr, .45, 2.2, .7, b);
    }
    mesh(new T.SphereGeometry(drumR - .15, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2), lead, cx, H + 2.84, cz);
    for (let i = 0; i < 16; i++) { // kubbe kaburgaları
      const a = i * Math.PI / 8, rib = new T.TorusGeometry(drumR - .1, .045, 4, 24, Math.PI / 2);
      mesh(rib, lead, cx, H + 2.84, cz, a);
    }
    alem(cx, H + 2.84 + drumR - .15, cz, 1.2);
    const tur = new T.SphereGeometry(1.05, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + Math.PI / 4, x = cx + Math.sin(a) * 7.0, z = cz + Math.cos(a) * 7.0;
      if (!pip(x, z, poly)) continue;
      add('std', 'cyl8', 0xe8dfcb, x, H + .7, z, 1.1, 1.4, 1.1);
      mesh(tur, lead, x, H + 1.4, z);
      alem(x, H + 2.45, z, .45);
    }
    // Minare: kuzey köşede, kare kaide + on iki köşeli gövde + tek şerefe
    const corner = poly[6], dx = cx - corner[0], dz = cz - corner[1], dl = Math.hypot(dx, dz);
    const mx = corner[0] + dx / dl * 2.1, mz = corner[1] + dz / dl * 2.1;
    const yaw = entry.yaw;
    add('std', 'box', 0xe8dfca, mx, 5, mz, 2.7, 10, 2.7, yaw);
    add('std', 'box', 0xd8ccb3, mx, 10.1, mz, 2.95, .25, 2.95, yaw);
    mesh(new T.CylinderGeometry(1.12, 1.5, 1.4, 12), stone, mx, 10.9, mz);
    mesh(new T.CylinderGeometry(1.1, 1.1, 14.6, 12), stone, mx, 18.9, mz);
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; add('std', 'box', 0xdcd1ba, mx + Math.sin(a) * 1.08, 18.9, mz + Math.cos(a) * 1.08, .06, 14.6, .12, a); }
    for (const y of [14, 22]) mesh(new T.CylinderGeometry(1.18, 1.18, .25, 12), stone, mx, y, mz);
    mesh(new T.CylinderGeometry(1.8, 1.1, 1.3, 24), stone, mx, 26.85, mz); // mukarnas
    add('std', 'cyl', 0xe1d7c2, mx, 27.6, mz, 1.85, .22, 1.85);
    for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12; add('metal', 'box', 0x4a5054, mx + Math.sin(a) * 1.78, 28.1, mz + Math.cos(a) * 1.78, .04, .9, .04, a); }
    const ring = new T.TorusGeometry(1.78, .045, 6, 32); ring.rotateX(Math.PI / 2);
    mesh(ring, new T.MeshStandardMaterial({ color: 0x4a5054, roughness: .4, metalness: .6 }), mx, 28.55, mz);
    mesh(new T.CylinderGeometry(.95, .95, 4.4, 12), stone, mx, 29.9, mz);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + yaw; add('glass', 'box', 0x26343a, mx + Math.sin(a) * .93, 29.6, mz + Math.cos(a) * .93, .35, .9, .06, a); }
    add('std', 'cyl', 0xd8ccb3, mx, 32.2, mz, 1.08, .3, 1.08);
    mesh(new T.ConeGeometry(1.0, 6.4, 12), lead, mx, 35.55, mz);
    alem(mx, 38.75, mz, .9);
    // şadırvan muslukları (doğu cephesi) ve avlu
    const east = es.reduce((a, f) => mid(f)[0] > mid(a)[0] ? f : a);
    if (east !== entry && east !== shops) {
      east.box('std', 0xb9b1a3, east.L / 2, .22, .45, 5, .44, .5);
      for (let i = 0; i < 7; i++) { east.box('metal', 0xc0c4c6, east.L / 2 - 2.1 + i * .7, 1.0, .12, .05, .05, .2); east.box('std', 0xdad2c2, east.L / 2 - 2.1 + i * .7, .45, .85, .32, .32, .32); }
    }
    tree(164.1, -1004.2, 7.5); tree(190, -987, 6.5); tree(160.5, -989.5, 6.8);
    function alem(x, y, z, s) {
      add('gold', 'cyl', 0xd8b24c, x, y + .35 * s, z, .05 * s, .7 * s, .05 * s);
      for (const [yy, r] of [[.75, .16], [1.05, .12], [1.3, .09]]) add('gold', 'sphere', 0xd8b24c, x, y + yy * s, z, r * s, r * s, r * s);
      const hilal = new T.TorusGeometry(.3 * s, .045 * s, 6, 16, Math.PI * 1.45);
      const h = new T.Mesh(hilal, MATS.gold.clone()); h.material.color.set(0xd8b24c);
      h.position.set(x, y + 1.75 * s, z); h.rotation.set(0, entry.yaw, -Math.PI * .22 - Math.PI / 2); group.add(h);
    }
  }

  // ------------------------------------------------------------------ Karşıyaka Lisesi
  function lise() {
    const poly = [[298.5, -1303.4], [332.9, -1297.5], [333.4, -1317.4], [321.2, -1317.4], [322.6, -1340.9], [334.6, -1339.7], [335.3, -1360.0], [303.0, -1361.4]];
    const G = 4.0, FL = 3.8, H = G + 2 * FL;
    extrude(poly, H, new T.MeshStandardMaterial({ map: plasterTexture([240, 227, 192]), roughness: .9 }));
    const es = edges(poly), mid = f => f.at(f.L / 2, 0);
    const front = es.reduce((a, f) => mid(f)[1] > mid(a)[1] ? f : a);   // 1851/4 Sokak'a bakan güney cephe
    const west = es.reduce((a, f) => mid(f)[0] < mid(a)[0] ? f : a);    // 1851/7 Sokak
    for (const f of es) {
      f.box('std', 0x9e9a92, f.L / 2, .45, .04, f.L, .9, .08);
      for (const y of [G, G + FL]) f.box('std', 0xc3643c, f.L / 2, y, .05, f.L, .38, .1);
      f.box('std', 0xf4efe4, f.L / 2, H + .12, .12, f.L + .2, .32, .3);
      f.box('std', 0xe9dfc8, f.L / 2, H + .6, -.12, f.L, .9, .24);
      if (f.L < 5) continue;
      const n = Math.floor((f.L - 1.6) / 3.1);
      for (let fl = 0; fl < 3; fl++) for (let i = 0; i < n; i++) {
        const u = f.L / 2 + (i - (n - 1) / 2) * 3.1;
        if (f === front && fl === 0 && Math.abs(u - f.L / 2) < 3.6) continue;
        win(f, u, (fl === 0 ? 2.25 : G + (fl - 1) * FL + 2.1), 2.1, 1.85, { frame: 0xf7f6f2, glass: 0x3d5566, transom: true, sillC: 0xc9c2b4 });
      }
      for (const u of [.35, f.L - .35]) f.box('std', 0xc3643c, u, H / 2, .06, .55, H, .12);
    }
    // giriş saçağı, merdiven, kapı ve tabelalar
    {
      const f = front, u = f.L / 2;
      for (let s = 0; s < 3; s++) f.box('std', 0xbcb6aa, u, .08 + s * .16, 1.7 - s * .35, 6.4 - s * .4, .16, 1.0);
      f.box('std', 0xeceae4, u, 3.75, 1.75, 6.8, .32, 3.5);
      f.box('std', 0x1d3557, u, 3.75, 3.52, 6.8, .5, .06);
      f.sign('KARŞIYAKA LİSESİ', u, 3.75, 3.56, 6.4, .46, '#1d3557', '#ffffff');
      for (const s of [-1, 1]) f.cyl('std', 0xf2f0ea, u + s * 3.0, 1.85, 3.2, .16, 3.7);
      f.box('metal', 0x8f979c, u, 1.55, .05, 3.4, 2.9, .08);
      for (let i = 0; i < 4; i++) f.box('glass', 0x2d4150, u - 1.25 + i * .83, 1.5, .1, .74, 2.6, .03);
      f.sign('KARŞIYAKA LİSESİ', u, H + .72, .3, 10, .85, '#1d3557', '#ffffff');
      // bayrak direği
      const [px, pz] = f.at(u + 6.5, 2.8);
      flagPole(px, pz, 12, 3.2);
      add('std', 'cyl', 0xbab4a8, px, .25, pz, .7, .5, .7);
    }
    west.sign('NE MUTLU TÜRKÜM DİYENE', west.L / 2, H - .9, .09, 9, .8, '#f0e3c0', '#b3261e');
    // bahçe: zemin, basket sahası, duvar ve korkuluk
    const yard = [[302.5, -1366.3], [299.5, -1299], [346.5, -1292.6], [350.8, -1362.8]];
    const shape = new T.Shape(yard.map(([x, z]) => new T.Vector2(x, -z)));
    const yg = new T.ShapeGeometry(shape); yg.rotateX(-Math.PI / 2);
    const ym = new T.Mesh(yg, new T.MeshStandardMaterial({ color: 0xa7a398, roughness: .95 })); ym.position.y = .075; ym.receiveShadow = true; group.add(ym);
    // basket sahası C planlı binanın doğusunda, okul bahçesinde (u kuzeye, v doğuya)
    const court = frame(332.5, -1320, 332.5, -1337.5);
    court.box('std', 0x8a5646, court.L / 2, .09, 6.5, court.L, .02, 11);
    for (const [u, v, w, d] of [[0, 6.5, .08, 11], [court.L, 6.5, .08, 11], [court.L / 2, 1.05, court.L, .08], [court.L / 2, 11.95, court.L, .08], [court.L / 2, 6.5, .08, 11]])
      court.box('std', 0xf4f4f0, u, .105, v, w, .01, d);
    for (const u of [.6, court.L - .6]) {
      const s = u < 1 ? 1 : -1;
      court.cyl('metal', 0x3a4a5c, u - s * .4, 1.6, 6.5, .07, 3.2);
      court.box('std', 0xf6f6f2, u, 3.15, 6.5, .06, 1.05, 1.8);
      const rim = new T.TorusGeometry(.23, .02, 6, 16); rim.rotateX(Math.PI / 2);
      const [rx, rz] = court.at(u + s * .3, 6.5); mesh(rim, new T.MeshStandardMaterial({ color: 0xd2522b }), rx, 3.05, rz);
    }
    for (const [ax, az, bx, bz, gate] of [[296.7, -1299.3, 346.0, -1293.7, [311.5, 320.5]], [346.0, -1293.7, 350.2, -1362.3, null]]) {
      const f = frame(ax, az, bx, bz);
      for (let u = 0; u < f.L; u += 2.5) {
        const [x] = f.at(u + 1.25, 0);
        if (gate && x > gate[0] && x < gate[1]) continue;
        f.box('std', 0xd9d2c3, u + 1.25, .35, 0, 2.5, .7, .3);
        f.box('std', 0xc3643c, u, .9, 0, .4, 1.8, .4);
        f.box('metal', 0x2f4a3d, u + 1.25, 1.7, 0, 2.1, .05, .05);
        for (let k = .2; k < 2.4; k += .16) f.box('metal', 0x2f4a3d, u + k, 1.25, 0, .025, .9, .025);
      }
    }
    for (const [x, z, h] of [[341.5, -1305, 7.5], [343, -1350, 8.5], [309, -1365, 6.5], [326, -1307, 5.6]]) tree(x, z, h);
  }

  // ------------------------------------------------------------------ Ankara İlkokulu
  function ankara() {
    const poly=schoolOutline,H=8.6;
    extrude(poly,H,new T.MeshStandardMaterial({map:plasterTexture([232,225,209]),roughness:.91}));
    const es=edges(poly),white=0xf3f2eb;
    const trims=[0xb13c37,0x285d9d,0xe3ac39,0xb13c37];
    function windowBay(f,u,y,w,color,barred){
      f.box('std',color,u,y,.11,w+.33,2.74,.21);
      f.box('std',white,u,y,.225,w+.06,2.46,.05);
      f.box('glass',0x57656c,u,y,.265,w-.1,2.31,.024);
      for(const h of [.6,-.42])f.box('std',white,u,y+h,.29,w,.057,.05);
      for(const k of [-1,0,1])f.box('std',white,u+k*w/4,y,.292,.062,2.38,.059);
      f.box('std',0xc2bbaa,u,y-1.3,.178,w+.38,.09,.36);
      if(barred){
        for(let k=0;k<12;k++)f.box('metal',0xd6d6cd,u+(k/11-.5)*w,y,.378,.023,2.54,.028);
        for(const h of [-.78,.34])f.box('metal',white,u,y+h,.393,w,.035,.041);
      }
    }
    for(const [i,f] of es.entries()){
      f.box('std',0x92918e,f.L/2,.343,.061,f.L,.68,.14);
      f.box('std',white,f.L/2,H-.14,.21,f.L+.42,.28,.43);
      if(f.L<4)continue;
      const front=i===7;
      const n=i===1?4:Math.floor(f.L/3.54);
      const bay=(f.L-.86)/n;
      for(let k=0;k<n;k++){
        const u=.43+(k+.5)*bay;
        if(front&&k===1)continue;
        for(let j=0;j<2;j++)windowBay(f,u,2.37+j*3.89,i===1?1.53:Math.min(2.96,bay-.47),trims[k%4],j===0);
        if(i!==1&&k%4===0){
          f.box('std',white,u,4.51,.264,.81,.559,.39);
          f.disc('metal',0x999a97,u,4.51,.47,.222,.024);
        }
      }
      if(front){
        const u=.43+1.5*bay;
        f.box('std',white,u,4.32,.1,bay,8.25,.21);
        f.box('glass',0x283a41,u,1.88,.253,bay-.26,3.32,.07);
        f.box('metal',white,u,1.81,.302,.07,3.23,.064);
        f.box('std',0xf3f1e7,u,3.58,.77,bay+.13,.12,1.67);
        f.sign('ANKARA İLKOKULU',u,4.14,.257,bay+.05,.78,'#24343a','#edde99');
        windowBay(f,u,6.26,bay-.42,white,false);
        for(let j=0;j<3;j++)f.box('std',0xadaaa2,u,.125+j*.137,1.24-j*.36,bay+.4,.19,.426);
        const cloth=new T.PlaneGeometry(5.8,2.67,22,5),pos=cloth.attributes.position;
        for(let k=0;k<pos.count;k++)pos.setZ(k,.055*Math.cos(pos.getY(k)*8));
        cloth.rotateZ(-Math.PI/2);cloth.computeVertexNormals();
        f.mesh(cloth,flag,u-bay,5.35,.55);
      }
    }
    const roofMat=new T.MeshStandardMaterial({map:tileTexture(),roughness:.86,side:T.DoubleSide,flatShading:true});
    for(const [p,q,w] of [
      [[-259.9,-24.7],[-283.1,13.6],9.4],
      [[-279,10.9],[-320.7,-8.3],15.3],
      [[-327.6,-2.4],[-318.9,-21.1],7.7]
    ])hipRoof(p,q,w+1.2,H+.1,w<12?1.35:2.04,roofMat);
  }
  function hipRoof(p0, p1, W, y0, rise, material) {
    const dx = p1[0] - p0[0], dz = p1[1] - p0[1], L0 = Math.hypot(dx, dz), L = L0 + 1.2;
    const a = L / 2, b = W / 2, r = Math.max(0, a - b), yr = rise;
    const v = [];
    const quad = (p, q, s, t) => v.push(...p, ...q, ...s, ...p, ...s, ...t);
    const E = [[-a, 0, b], [a, 0, b], [a, 0, -b], [-a, 0, -b]], R = [[-r, yr, 0], [r, yr, 0]];
    quad(E[0], E[1], R[1], R[0]);
    quad(E[2], E[3], R[0], R[1]);
    v.push(...E[1], ...E[2], ...R[1]);
    v.push(...E[3], ...E[0], ...R[0]);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
    const uv = []; for (let i = 0; i < v.length; i += 3) uv.push(v[i] / 2, (v[i + 2] + v[i + 1]) / 2);
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    const m = mesh(g, material, (p0[0] + p1[0]) / 2, y0, (p0[1] + p1[1]) / 2, Math.atan2(-dz, dx));
    // saçak altı
    const eave = new T.Mesh(new T.BoxGeometry(L, .12, W), new T.MeshStandardMaterial({ color: 0xf1eadb, roughness: .85 }));
    eave.position.copy(m.position); eave.position.y -= .06; eave.rotation.y = m.rotation.y; group.add(eave);
  }
}
