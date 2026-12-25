import * as T from './vendor/three.module.min.js';
import { KONAK as K } from './data/konak_osm.js';
import { AX, AZ } from './alsancak.js';
import { konakGround } from './asansor.js';
import { konakOverpassHeight, konakOverpassWalk } from './konak-iskele.js';

// Konak: Konak İskelesi'nin arkası. Konak Meydanı, 1901 İzmir Saat Kulesi (canlı saat kadranlı),
// 1755 Konak Yalı Camii (sekizgen Kütahya çinili), İzmir Hükûmet Konağı (Valilik),
// Hasan Tahsin İlk Kurşun Anıtı ve Tarihi Kemeraltı Çarşısı girişi.

const W = ([u, v]) => [AX + u, AZ + v];
const smooth = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
const hash = n => { const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
function pip(x, z, p) {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const xi = p[i][0], zi = p[i][1], xj = p[j][0], zj = p[j][1];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
  }
  return c;
}
function area(p) {
  let a = 0;
  for (let i = 0; i < p.length; i++) {
    const [x1, z1] = p[i], [x2, z2] = p[(i + 1) % p.length];
    a += x1 * z2 - x2 * z1;
  }
  return a / 2;
}
function segDist(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz;
  let t = L ? ((px - ax) * dx + (pz - az) * dz) / L : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - ax - t * dx, pz - az - t * dz);
}

let region = K.region.map(W);
if (area(region) > 0) region = region.reverse();
let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
for (const [x, z] of region) { minX = Math.min(minX, x); minZ = Math.min(minZ, z); maxX = Math.max(maxX, x); maxZ = Math.max(maxZ, z); }
const inRegion = (x, z) => x > minX && x < maxX && z > minZ && z < maxZ && pip(x, z, region);

// Zemin ızgarası (8 m); yükseklik sorgusu ağla aynı üçgenleri kullanır.
const GS = 8, gx0 = Math.floor(minX / GS) * GS - GS, gz0 = Math.floor(minZ / GS) * GS - GS;
const gnx = Math.ceil((maxX - gx0) / GS) + 2, gnz = Math.ceil((maxZ - gz0) / GS) + 2;
const gh = new Float32Array(gnx * gnz);
for (let j = 0; j < gnz; j++) for (let i = 0; i < gnx; i++) gh[j * gnx + i] = konakGround(gx0 + i * GS, gz0 + j * GS);
export function konakHeight(x, z) {
  const fx = (x - gx0) / GS, fz = (z - gz0) / GS, i = Math.floor(fx), j = Math.floor(fz);
  if (i < 0 || j < 0 || i >= gnx - 1 || j >= gnz - 1) return konakGround(x, z);
  const u = fx - i, v = fz - j, a = gh[j * gnx + i], b = gh[j * gnx + i + 1], c = gh[(j + 1) * gnx + i + 1], d = gh[(j + 1) * gnx + i];
  return u >= v ? a + (b - a) * u + (c - b) * v : a + (d - a) * v + (c - d) * u;
}

// ------------------------------------------------ Prosedürel Mimari Dokular
function plazaMedallionMaterial() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 512;
  const g = cv.getContext('2d');
  const cx = 256, cy = 256;
  g.fillStyle = '#e5dccb';
  g.fillRect(0, 0, 512, 512);
  // Işınsal traverten ve Foça bazalt taş döşeme halkaları
  const rings = [
    [252, '#cfc4b0'], [244, '#7d776f'], [238, '#e8dfd0'], [196, '#d9ccb6'],
    [190, '#78726a'], [184, '#ece4d5'], [138, '#dfd2bc'], [132, '#78726a'],
    [126, '#efe8da'], [82, '#c89f7c'], [76, '#ebe3d3']
  ];
  for (const [r, col] of rings) {
    g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fillStyle = col; g.fill();
  }
  // 16 kollu ışınsal taş derzleri ve yıldız kakma
  g.strokeStyle = 'rgba(95,88,78,0.55)';
  for (let k = 0; k < 16; k++) {
    const a = k * Math.PI / 8;
    g.lineWidth = k % 2 === 0 ? 4 : 2;
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * 68, cy + Math.sin(a) * 68);
    g.lineTo(cx + Math.cos(a) * 246, cy + Math.sin(a) * 246);
    g.stroke();
  }
  // Eşmerkezli ince taş derzleri
  g.lineWidth = 1.4; g.strokeStyle = 'rgba(110,100,88,0.32)';
  for (let r = 86; r < 246; r += 16) {
    g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
  }
  const map = new T.CanvasTexture(cv);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.MeshStandardMaterial({ map, roughness: .82 });
}

function clockTowerMaterial() {
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 512;
  const g = cv.getContext('2d');
  // Şerit 0 (0..256): Mağribi at-nalı kemerli revak + mukarnas friz
  g.fillStyle = '#efe5d0'; g.fillRect(0, 0, 256, 512);
  for (let y = 0; y < 512; y += 28) {
    g.fillStyle = y % 56 ? 'rgba(165,142,110,0.16)' : 'rgba(255,250,240,0.22)';
    g.fillRect(0, y, 256, 2);
  }
  // Mukarnas üst kuşak
  g.fillStyle = '#cbb899'; g.fillRect(0, 0, 256, 44);
  for (let x = 4; x < 256; x += 24) {
    g.fillStyle = '#8d785c'; g.fillRect(x, 12, 14, 24);
    g.fillStyle = '#f5ecd9'; g.fillRect(x + 3, 15, 8, 16);
  }
  // At-nalı (kaş) kemer ve koyu niş
  g.fillStyle = '#2d373c';
  g.beginPath();
  g.moveTo(58, 500); g.lineTo(58, 210);
  g.arc(128, 185, 76, Math.PI * .88, Math.PI * .12, false);
  g.lineTo(198, 500); g.closePath(); g.fill();
  // Almaşık renkli kemer taşları (krem / gül kurusu mermer)
  for (let k = 0; k <= 14; k++) {
    const a = Math.PI * .92 + (Math.PI * 1.16) * (k / 14);
    g.strokeStyle = k % 2 ? '#c47b64' : '#f5ebd6';
    g.lineWidth = 14;
    g.beginPath();
    g.arc(128, 185, 82, a, a + .085);
    g.stroke();
  }
  // Kemer köşeliklerinde dairesel taş rozet
  for (const rx of [42, 214]) {
    g.beginPath(); g.arc(rx, 92, 18, 0, Math.PI * 2); g.fillStyle = '#c47b64'; g.fill();
    g.beginPath(); g.arc(rx, 92, 10, 0, Math.PI * 2); g.fillStyle = '#2d7a78'; g.fill();
  }

  // Şerit 1 (256..512): Baklava dilimi kabartmalı kesme taş gövde + yıldız madalyon + mazgal pencere
  g.save(); g.translate(256, 0);
  g.fillStyle = '#eee3cd'; g.fillRect(0, 0, 256, 512);
  // İnce kesme taş derzleri ve baklava kabartma ağı
  g.strokeStyle = 'rgba(138,118,88,0.34)'; g.lineWidth = 2;
  for (let y = 0; y < 512; y += 32) {
    g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke();
  }
  g.strokeStyle = 'rgba(150,126,92,0.42)'; g.lineWidth = 2.5;
  for (let y = -128; y < 512; y += 44) {
    g.beginPath(); g.moveTo(20, y); g.lineTo(236, y + 216); g.stroke();
    g.beginPath(); g.moveTo(236, y); g.lineTo(20, y + 216); g.stroke();
  }
  // Kenar taş silmeleri
  g.fillStyle = '#d7c6a7'; g.fillRect(0, 0, 22, 512); g.fillRect(234, 0, 22, 512);
  g.fillStyle = '#c9b592'; g.fillRect(0, 0, 256, 22); g.fillRect(0, 490, 256, 22);
  // Ortada Mağribi mazgal pencere
  g.fillStyle = '#2a353b';
  g.beginPath();
  g.moveTo(106, 360); g.lineTo(106, 220);
  g.arc(128, 212, 24, Math.PI, 0, false);
  g.lineTo(150, 360); g.closePath(); g.fill();
  g.strokeStyle = '#f8f0df'; g.lineWidth = 6; g.stroke();
  // Üstte turkuaz-kırmızı sekiz köşeli Osmanlı yıldız madalyonu
  g.beginPath(); g.arc(128, 108, 34, 0, Math.PI * 2); g.fillStyle = '#d8c5a3'; g.fill();
  g.beginPath(); g.arc(128, 108, 26, 0, Math.PI * 2); g.fillStyle = '#1f6f78'; g.fill();
  g.beginPath(); g.arc(128, 108, 13, 0, Math.PI * 2); g.fillStyle = '#b63b34'; g.fill();
  g.restore();

  const map = new T.CanvasTexture(cv);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.MeshStandardMaterial({ map, roughness: .72 });
}

function yaliCiniMaterial() {
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 512;
  const g = cv.getContext('2d');
  // Kesme küfeki/sarı taş cephe
  g.fillStyle = '#e7dcc6'; g.fillRect(0, 0, 256, 512);
  for (let y = 0; y < 512; y += 36) {
    g.fillStyle = '#cbbda3'; g.fillRect(0, y, 256, 2);
    const off = (y / 36 % 2) * 32;
    for (let x = off; x < 256; x += 64) g.fillRect(x, y, 2, 36);
  }
  // Üst Kütahya çinisi firuze kuşak
  g.fillStyle = '#145a78'; g.fillRect(10, 22, 236, 42);
  g.fillStyle = '#1e8ea8'; g.fillRect(16, 28, 224, 30);
  for (let x = 26; x < 232; x += 26) {
    g.beginPath(); g.arc(x, 43, 8, 0, Math.PI * 2); g.fillStyle = '#f5f2e8'; g.fill();
    g.beginPath(); g.arc(x, 43, 4, 0, Math.PI * 2); g.fillStyle = '#c83e32'; g.fill();
  }
  // Sivri kemerli pencere + Kütahya çinili kemer alınlığı (tympanum)
  g.fillStyle = '#f6efe0';
  g.beginPath();
  g.moveTo(52, 438); g.lineTo(52, 210);
  g.quadraticCurveTo(54, 122, 128, 98);
  g.quadraticCurveTo(202, 122, 204, 210);
  g.lineTo(204, 438); g.closePath(); g.fill();
  g.lineWidth = 8; g.strokeStyle = '#c2b193'; g.stroke();

  // Çini alınlık (kobalt & turkuaz lale/rumi motifli)
  g.save();
  g.beginPath();
  g.moveTo(62, 214);
  g.quadraticCurveTo(64, 134, 128, 110);
  g.quadraticCurveTo(192, 134, 194, 214);
  g.closePath(); g.clip();
  g.fillStyle = '#124e73'; g.fillRect(56, 104, 144, 116);
  g.fillStyle = '#1ca0b8';
  for (let x = 74; x <= 184; x += 27) {
    g.beginPath(); g.arc(x, 174, 15, 0, Math.PI * 2); g.fill();
  }
  g.fillStyle = '#f7f4ea';
  g.beginPath(); g.arc(128, 154, 20, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#c83a2e';
  g.beginPath(); g.arc(128, 154, 9, 0, Math.PI * 2); g.fill();
  g.restore();

  // Lokmalı demir şebekeli dikdörtgen pencere içi
  g.fillStyle = '#263842'; g.fillRect(64, 222, 128, 206);
  g.fillStyle = 'rgba(255,222,162,0.26)'; g.fillRect(70, 228, 116, 194);
  g.strokeStyle = '#dfd8c8'; g.lineWidth = 4;
  for (let x = 86; x < 190; x += 22) { g.beginPath(); g.moveTo(x, 222); g.lineTo(x, 428); g.stroke(); }
  for (let y = 254; y < 425; y += 30) { g.beginPath(); g.moveTo(64, y); g.lineTo(192, y); g.stroke(); }

  const map = new T.CanvasTexture(cv);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.MeshStandardMaterial({ map, roughness: .65 });
}

function hukumetFacadeMaterial() {
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 512;
  const g = cv.getContext('2d');
  // Neoklasik İzmir Hükûmet Konağı: beyaz rustik zemin kat + sarı-okre üst katlar + beyaz pilastr ve korniş
  g.fillStyle = '#e8c785'; g.fillRect(0, 0, 256, 350);
  g.fillStyle = '#ede6d8'; g.fillRect(0, 350, 256, 162);
  // Zemin kat yatay rustik taş derzleri
  for (let y = 356; y < 512; y += 18) { g.fillStyle = '#cfc5b2'; g.fillRect(0, y, 256, 3); }
  // Beyaz İyonik köşe/ara pilastrlar ve kat silmeleri
  g.fillStyle = '#f7f3ea';
  g.fillRect(0, 0, 24, 512); g.fillRect(232, 0, 24, 512);
  g.fillRect(0, 0, 256, 26); g.fillRect(0, 178, 256, 14); g.fillRect(0, 344, 256, 16);
  // Dişli korniş (dentil)
  g.fillStyle = '#cbbda4';
  for (let x = 6; x < 256; x += 16) g.fillRect(x, 26, 9, 8);
  // 3 kat kemerli neoklasik pencere (üst, orta, zemin)
  for (const [wy, wh, archCol] of [[54, 108, '#ffffff'], [212, 114, '#ffffff'], [378, 112, '#dcd3c0']]) {
    g.fillStyle = archCol;
    g.beginPath();
    g.moveTo(68, wy + wh); g.lineTo(68, wy + 34);
    g.arc(128, wy + 34, 60, Math.PI, 0, false);
    g.lineTo(188, wy + wh); g.closePath(); g.fill();
    // Kilit taşı
    g.fillStyle = '#f9f6ef'; g.fillRect(118, wy - 32, 20, 18);
    // Cam ve doğrama
    const wg = g.createLinearGradient(0, wy, 0, wy + wh);
    wg.addColorStop(0, '#273b47'); wg.addColorStop(.55, '#597a8c'); wg.addColorStop(1, '#362f28');
    g.fillStyle = wg;
    g.beginPath();
    g.moveTo(80, wy + wh - 8); g.lineTo(80, wy + 36);
    g.arc(128, wy + 36, 48, Math.PI, 0, false);
    g.lineTo(176, wy + wh - 8); g.closePath(); g.fill();
    g.fillStyle = '#f4efe4';
    g.fillRect(125, wy - 10, 6, wh + 2);
    g.fillRect(80, wy + 42, 96, 5);
    g.fillRect(80, wy + 78, 96, 4);
  }
  const map = new T.CanvasTexture(cv);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.MeshStandardMaterial({ map, roughness: .72, vertexColors: true });
}

export function buildKonak({ scene, Builder, colorOf, put, box, cyl, tree, palm, bench, textSign, lampHeadMat, flag, mats, lowPower = false }) {
  const { facade, plain, roof, tile, ground: paving, asphalt, stone, grass: grassMat } = mats;
  const white = colorOf(0xffffff);
  const putCyl = (col, x, y, z, r, h, mat) => {
    if (cyl) cyl(col, x, y, z, r, h, mat);
    else put('cyl', col, x, y, z, r, h, r, 0, 0, 0, mat);
  };

  // ------------------------------------------------ zemin
  {
    const pos = [], col = [], uv = [], idx = [], map = new Int32Array(gnx * gnz).fill(-1);
    const base = colorOf(0xc9c2b6), hill = colorOf(0xb7ab95), tmp = new T.Color();
    const vert = (i, j) => {
      const k = j * gnx + i; if (map[k] >= 0) return map[k];
      const x = gx0 + i * GS, z = gz0 + j * GS, h = gh[k];
      tmp.copy(base).lerp(hill, smooth(2, 30, h) * .7);
      pos.push(x, h, z); col.push(tmp.r, tmp.g, tmp.b); uv.push(x / 3, z / 3);
      return map[k] = pos.length / 3 - 1;
    };
    for (let j = 0; j < gnz - 1; j++) for (let i = 0; i < gnx - 1; i++) {
      const x = gx0 + (i + .5) * GS, z = gz0 + (j + .5) * GS;
      if (!inRegion(x, z)) continue;
      const a = vert(i, j), b = vert(i + 1, j), c = vert(i + 1, j + 1), d = vert(i, j + 1);
      idx.push(a, c, b, a, d, c);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx); geo.computeVertexNormals();
    const m = new T.Mesh(geo, stone); m.receiveShadow = true; scene.add(m);

    const skirt = new Builder(), sc = colorOf(0xa89c86);
    for (let i = 0; i < region.length; i++) {
      const [ax, az] = region[i], [bx, bz] = region[(i + 1) % region.length], len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(len / 10));
      for (let k = 0; k < n; k++) {
        const x0 = ax + (bx - ax) * k / n, z0 = az + (bz - az) * k / n, x1 = ax + (bx - ax) * (k + 1) / n, z1 = az + (bz - az) * (k + 1) / n;
        const top = Math.min(konakHeight(x0, z0), konakHeight(x1, z1));
        if (top > .4) skirt.wall(x0, z0, x1, z1, -3, top, 0, len / n / 4, 0, 1, sc);
      }
    }
    skirt.mesh(stone, { cast: false });
  }

  // ------------------------------------------------ meydanlar, büyük Konak traverten döşemesi ve çimler
  const sq = new Builder(), gr = new Builder();
  const flatOn = (b, p, lift, col, s) => {
    const w = p.map(W), cx = w.reduce((a, q) => a + q[0], 0) / w.length, cz = w.reduce((a, q) => a + q[1], 0) / w.length;
    b.flat(area(w) > 0 ? w : w.slice().reverse(), konakHeight(cx, cz) + lift, col, s);
  };
  for (const p of K.squares) flatOn(sq, p, .03, colorOf(0xe6dccb), 2.5);
  // Saat Kulesi, Yalı Camii, Hükûmet Konağı ve üst geçit inişini birleştiren geniş açık traverten meydan
  const grandPlaza = [
    [-2526, 174], [-2398, 172], [-2396, 272], [-2414, 304],
    [-2452, 308], [-2482, 290], [-2511, 286], [-2512, 255], [-2532, 246]
  ];
  flatOn(sq, grandPlaza, .034, colorOf(0xe8dfd0), 2.4);
  for (const p of K.grass) flatOn(gr, p, .05, white, 4);
  sq.mesh(paving, { cast: false }); gr.mesh(grassMat, { cast: false });

  // ------------------------------------------------ sokaklar
  const WIDTH = { primary: 13, primary_link: 7, secondary: 10, tertiary: 8, residential: 5.5, unclassified: 5.5, living_street: 4.5, pedestrian: 4.5, service: 3.5, footway: 2.2, steps: 2.6, path: 1.8, cycleway: 2 };
  const order = { footway: 0, path: 0, cycleway: 0, steps: 1, service: 2, pedestrian: 3, living_street: 3, residential: 4, unclassified: 4, tertiary: 5, secondary: 6, primary_link: 7, primary: 8 };
  const rb = { asphalt: new Builder(), paving: new Builder(), stone: new Builder() };
  function drape(bld, pts, w, lift, vLen) {
    const dense = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 4));
      for (let k = 0; k < n; k++) dense.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]);
    }
    dense.push(pts.at(-1));
    const base = bld.p.length / 3; let acc = 0;
    for (let i = 0; i < dense.length; i++) {
      const [x, z] = dense[i]; if (i) acc += Math.hypot(x - dense[i - 1][0], z - dense[i - 1][1]);
      const p = dense[Math.max(0, i - 1)], q = dense[Math.min(dense.length - 1, i + 1)];
      let tx = q[0] - p[0], tz = q[1] - p[1]; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
      const nx = -tz * w / 2, nz = tx * w / 2, hc = konakHeight(x, z);
      bld.vert(x + nx, Math.max(konakHeight(x + nx, z + nz), hc - .3) + lift, z + nz, 0, 1, 0, 0, acc / vLen, white);
      bld.vert(x - nx, Math.max(konakHeight(x - nx, z - nz), hc - .3) + lift, z - nz, 0, 1, 0, 1, acc / vLen, white);
    }
    for (let i = 0; i < dense.length - 1; i++) {
      const a = base + i * 2, b = a + 1, c = a + 3, d = a + 2, P = bld.p;
      const ny = (P[3 * b + 2] - P[3 * a + 2]) * (P[3 * c] - P[3 * a]) - (P[3 * b] - P[3 * a]) * (P[3 * c + 2] - P[3 * a + 2]);
      if (ny > 0) bld.i.push(a, b, c, a, c, d); else bld.i.push(a, c, b, a, d, c);
    }
  }
  for (const r of [...K.roads].sort((a, b) => (order[a.k] ?? 0) - (order[b.k] ?? 0))) {
    const kind = r.k === 'steps' ? 'stone' : ['footway', 'path', 'pedestrian', 'cycleway'].includes(r.k) ? 'paving' : 'asphalt';
    drape(rb[kind], r.p.map(W), WIDTH[r.k] || 4, .08 + (order[r.k] ?? 0) * .012, kind === 'asphalt' ? 8 : 4);
  }
  rb.asphalt.mesh(asphalt, { cast: false }); rb.paving.mesh(paving, { cast: false }); rb.stone.mesh(stone, { cast: false });

  // ------------------------------------------------ binalar
  const facB = facade.map(() => new Builder()), plainB = new Builder(), roofB = new Builder(), tileB = new Builder();
  const hukumetB = new Builder(), hukumetMat = hukumetFacadeMaterial();
  const PAL = [0xf1ece1, 0xe9dfcc, 0xf3e6c8, 0xdcd2c0, 0xeadbc0, 0xd9cbb4, 0xf0e8dc, 0xe4d2b0, 0xcfd6d6, 0xe8d6c8];
  const HAN = [0xd9b98f, 0xcfa77a, 0xe0c9a0, 0xc99a6e];
  const blocks = [], plazaObstacles = [], cell = new Map(), CELL = 24, key = (i, j) => i * 100003 + j;
  const registerPoly = poly => {
    const id = blocks.push(poly) - 1;
    let bx0 = Infinity, bz0 = Infinity, bx1 = -Infinity, bz1 = -Infinity;
    for (const [x, z] of poly) { bx0 = Math.min(bx0, x); bz0 = Math.min(bz0, z); bx1 = Math.max(bx1, x); bz1 = Math.max(bz1, z); }
    for (let i = Math.floor(bx0 / CELL); i <= Math.floor(bx1 / CELL); i++) {
      for (let j = Math.floor(bz0 / CELL); j <= Math.floor(bz1 / CELL); j++) {
        const k = key(i, j); if (!cell.has(k)) cell.set(k, []); cell.get(k).push(id);
      }
    }
  };

  const clock = K.clock ? W(K.clock) : null;
  let yaliCenter = null, hukumetPoly = null;

  for (const [bi, b] of K.buildings.entries()) {
    let poly = b.p.map(W);
    const cx = poly.reduce((s, p) => s + p[0], 0) / poly.length, cz = poly.reduce((s, p) => s + p[1], 0) / poly.length;
    if (clock && Math.hypot(cx - clock[0], cz - clock[1]) < 9) continue;
    if (area(poly) > 0) poly = poly.slice().reverse();
    const name = b.n || '', mosque = b.t === 'mosque', yali = name === 'Konak Camii', isHukumet = name === 'İzmir Hükûmet Konağı';

    // Konak Yalı Camii özel sekizgen Kütahya çinili mimari model olarak aşağıda inşa edilir
    if (yali) {
      yaliCenter = [cx, cz];
      registerPoly(poly);
      continue;
    }

    // İzmir Hükûmet Konağı (Valilik) özel neoklasik cephe ve alınlıklı revakla inşa edilir
    if (isHukumet) {
      hukumetPoly = poly;
      const gs = poly.map(([x, z]) => konakHeight(x, z)), gmin = Math.min(...gs), gmax = Math.max(...gs);
      const base = gmin - .8, top = gmax + 11.4;
      for (let i = 0; i < poly.length; i++) {
        const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % poly.length];
        const len = Math.hypot(bx - ax, bz - az), bays = Math.max(1, Math.round(len / 4.2));
        hukumetB.wall(ax, az, bx, bz, base, top, 0, bays, 0, 1, white);
        // Üst beyaz taş korkuluk (balлюstrad) ve korniş
        plainB.wall(ax, az, bx, bz, top, top + .85, 0, 1, 0, 1, colorOf(0xf6f1e6));
        plainB.wall(bx, bz, ax, az, top, top + .85, 0, 1, 0, 1, colorOf(0xded6c6));
      }
      // Kiremit kırma çatı kuşağı
      roofB.flat(poly, top + .12, colorOf(0xc86b4b));
      const inner = poly.map(([px, pz]) => [cx + (px - cx) * .72, cz + (pz - cz) * .72]);
      roofB.flat(inner, top + 1.85, colorOf(0xbe6244));
      for (let i = 0; i < poly.length; i++) {
        const j = (i + 1) % poly.length;
        tileB.tri3([poly[i][0], top + .15, poly[i][1]], [poly[j][0], top + .15, poly[j][1]], [inner[j][0], top + 1.85, inner[j][1]], colorOf(0xe48868), 3.2);
        tileB.tri3([poly[i][0], top + .15, poly[i][1]], [inner[j][0], top + 1.85, inner[j][1]], [inner[i][0], top + 1.85, inner[i][1]], colorOf(0xe48868), 3.2);
      }
      registerPoly(poly);
      continue;
    }

    const A = Math.abs(area(poly)), r1 = hash(bi * 1.7 + 3), r2 = hash(bi * 3.1 + 9), r3 = hash(bi * .37 + 17);
    const gs = poly.map(([x, z]) => konakHeight(x, z)), gmin = Math.min(...gs), gmax = Math.max(...gs);
    const han = /Han|Çarşı|Pasaj/.test(name);
    let levels = b.l ?? (A < 60 ? 2 : A < 150 ? 2 + Math.floor(r1 * 3) : A < 450 ? 3 + Math.floor(r1 * 3) : 4 + Math.floor(r1 * 4));
    if (mosque) levels = 2;
    if (b.t === 'civic') levels = 3;
    if (han && !b.l) levels = 2;
    const story = 3.1, top = gmax + levels * story, base = gmin - 1;
    const floors = Math.max(1, Math.round((top - base) / 3.05));
    const style = b.t === 'civic' ? 1 : han ? 3 : r3 < .45 ? 0 : r3 < .8 ? 2 : r3 < .93 ? 1 : 3;
    const hex = mosque ? 0xece6da : b.t === 'civic' ? 0xe8cdb0 : b.t === 'parking' ? 0xbdbab3 : han ? HAN[Math.floor(r2 * HAN.length)] : PAL[Math.floor(r2 * PAL.length)];
    const col = colorOf(hex);
    const rowOff = Math.floor(r1 * 4), colOff = Math.floor(r2 * 4);
    const pitched = !mosque && b.t !== 'parking' && (han || b.t === 'civic' || (levels <= 3 && A < 300 && r2 < .5));
    for (let i = 0; i < poly.length; i++) {
      const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % poly.length];
      const len = Math.hypot(bx - ax, bz - az), nb = len >= 2.4 ? Math.max(1, Math.round(len / 3.4)) : 0;
      if (mosque || b.t === 'parking') plainB.wall(ax, az, bx, bz, base, top, 0, 1, 0, 1, col);
      else facB[style].wall(ax, az, bx, bz, base, top, nb ? colOff / 4 : .01, nb ? (colOff + nb) / 4 : .05, rowOff / 4, (rowOff + floors) / 4, col);
      if (!pitched && !mosque && !lowPower) {
        plainB.wall(ax, az, bx, bz, top, top + .8, 0, 1, 0, 1, col);
        plainB.wall(bx, bz, ax, az, top, top + .8, 0, 1, 0, 1, colorOf(0xb9b3a8));
      }
    }
    if (pitched) {
      const apex = top + Math.min(.3 * Math.sqrt(A), 4), rc = colorOf([0xffffff, 0xf0e0d6, 0xe6cfc2][Math.floor(r3 * 3)]);
      for (let i = 0; i < poly.length; i++) { const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % poly.length]; tileB.tri3([ax, top, az], [bx, top, bz], [cx, apex, cz], rc, 4); }
    } else {
      roofB.flat(poly, top + (mosque ? 0 : .02), colorOf(0xd6d2ca));
      if (!mosque && !lowPower && b.t !== 'parking' && r1 < .5 && A > 60) put('cyl', 0xe8e6df, cx + (r2 - .5) * 3, top + .65, cz + (r3 - .5) * 3, .55, 1.3, .55);
    }
    if (mosque) {
      const r = Math.min(Math.sqrt(A) * .33, 7.5);
      put('sphere', 0x8c9aa0, cx, top, cz, r, r * .82, r);
      put('cyl', 0xd9b45a, cx, top + r * .82 + .5, cz, .07, 1, .07);
      const [mx, mz] = poly[0], mh = 22;
      put('cyl', 0xf2efe6, mx, (base + top + mh) / 2, mz, 1.05, top + mh - base, 1.05);
      put('cone', 0x8c9aa0, mx, top + mh + 2, mz, 1.15, 4, 1.15);
      put('cyl', 0xe9e4d7, mx, top + mh * .7, mz, 1.55, .5, 1.55);
    }
    registerPoly(poly);
  }
  facB.forEach((bl, i) => bl.mesh(facade[i]));
  hukumetB.mesh(hukumetMat);

  // ================================================================ 1. İZMİR HÜKÛMET KONAĞI ANITSAL GİRİŞ REVAĞI
  if (hukumetPoly) {
    // Meydana ve Saat Kulesi'ne bakan iki ana kanadın ortasına anıtsal neoklasik giriş revağı ve alınlık
    // Kanat 1: [-2447.2,315.9] -> [-2407.2,309.3] (Yalı Camii & Meydan cephesi, uzunluk 40.5 m)
    // Kanat 2: [-2423.2,374.2] -> [-2447.2,315.9] (Deniz / Saat Kulesi cephesi, uzunluk 63.0 m)
    const buildPortico = (u0, v0, u1, v1, title, withSteps) => {
      const ax = AX + u0, az = AZ + v0, bx = AX + u1, bz = AZ + v1;
      const mx = (ax + bx) / 2, mz = (az + bz) / 2, y0 = konakHeight(mx, mz);
      const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1;
      const tx = dx / L, tz = dz / L;
      // Meydana doğru dış normal (Saat Kulesi yönüne bakan tarafı seç)
      let nx = -tz, nz = tx;
      if (clock && ((clock[0] - mx) * nx + (clock[1] - mz) * nz) < 0) { nx = -nx; nz = -nz; }
      const yaw = Math.atan2(nx, nz);
      const P = (along, up, out) => [mx + tx * along + nx * out, y0 + up, mz + tz * along + nz * out];

      const outD = withSteps ? 2.8 : 1.1;
      // Mermer giriş sahanlığı ve basamaklar
      for (let s = 0; s < 3; s++) {
        const d = outD + (2 - s) * .55;
        box(0xeae3d4, ...P(0, .14 + s * .14, d / 2), 11.8 - s * .6, .16, d, yaw);
      }
      // 4 adet beyaz neoklasik sütun + protokol balkonu
      for (const al of [-4.4, -1.5, 1.5, 4.4]) {
        const [cx0, cy0, cz0] = P(al, 2.55, outD - .35);
        putCyl(0xf7f4ec, cx0, cy0, cz0, .34, 4.2);
        box(0xffffff, cx0, y0 + .55, cz0, .86, .24, .86, yaw);
        box(0xffffff, cx0, y0 + 4.72, cz0, .92, .28, .92, yaw);
        // Üst kat pilastrları
        const [ux, uy, uz] = P(al, 8.2, .45);
        putCyl(0xf7f4ec, ux, uy, uz, .28, 6.2);
      }
      // Çift kanatlı tarihi ahşap Valilik kapısı
      box(0x4b2e1e, ...P(0, 2.35, .18), 3.1, 3.7, .24, yaw);
      box(0xd4a94e, ...P(0, 4.35, .25), 3.4, .32, .28, yaw);
      // Protokol balkonu döşemesi ve taş korkuluğu
      box(0xf4efe4, ...P(0, 4.98, outD / 2), 11.2, .32, outD + .3, yaw);
      box(0xfaf7f0, ...P(0, 5.55, outD - .05), 11.0, .82, .22, yaw);
      // Üçgen neoklasik alınlık (pediment) + arma/saat madalyonu
      box(0xf7f3ea, ...P(0, 11.55, .55), 11.8, .48, 1.2, yaw);
      const pedL = P(-5.9, 11.78, .95), pedR = P(5.9, 11.78, .95), pedTop = P(0, 14.25, .95);
      const pedBack = P(0, 14.25, .05);
      plainB.tri3(pedL, pedR, pedTop, colorOf(0xf6f1e5), 2);
      plainB.tri3(pedR, pedL, pedTop, colorOf(0xebe3d3), 2);
      plainB.tri3(pedL, pedTop, pedBack, colorOf(0xe2d9c6), 2);
      plainB.tri3(pedTop, pedR, pedBack, colorOf(0xe2d9c6), 2);
      put('cyl', 0xd6ad52, ...P(0, 12.75, 1.02), .68, .16, .68, Math.PI / 2, yaw, 0);

      textSign(title, ...P(0, 5.56, outD + .12), 6.2, .62, yaw, '#7a1c1c', '#fff6df');

      // Balkonda çifte Türk bayrağı
      if (flag) {
        for (const side of [-1, 1]) {
          const [fx, fy, fz] = P(side * 2.4, 6.9, outD + .15);
          putCyl(0xd8dde2, fx, fy, fz, .045, 3.2);
          const fg = new T.PlaneGeometry(1.5, .96, 8, 2);
          const pos = fg.attributes.position;
          for (let i = 0; i < pos.count; i++) {
            const u = pos.getX(i) + .75;
            pos.setXYZ(i, u, pos.getY(i) - u * .08, .09 * Math.sin(u * 5));
          }
          fg.computeVertexNormals();
          const fm = new T.Mesh(fg, flag);
          fm.position.set(fx, fy + 1.1, fz);
          fm.rotation.y = yaw - .3;
          scene.add(fm);
        }
      }
      if (withSteps) plazaObstacles.push([mx + nx * 1.5, mz + nz * 1.5, 5.6]);
    };
    buildPortico(-2447.2, 315.9, -2407.2, 309.3, 'T.C. İZMİR VALİLİĞİ', true);
    buildPortico(-2423.2, 374.2, -2447.2, 315.9, 'İZMİR HÜKÛMET KONAĞI', false);
  }

  plainB.mesh(plain); roofB.mesh(roof, { cast: false }); tileB.mesh(tile);

  // ================================================================ 2. KONAK YALI CAMİİ (1755 · SEKİZGEN KÜTAHYA ÇİNİLİ)
  if (yaliCenter) {
    const [cx, cz] = yaliCenter, y0 = konakHeight(cx, cz);
    const g = new T.Group();
    const ciniMat = yaliCiniMaterial();
    const stoneM = new T.MeshStandardMaterial({ color: 0xe6dbc5, roughness: .78 });
    const leadM = new T.MeshStandardMaterial({ color: 0x6f7d87, roughness: .48, metalness: .28 });
    const tileBandM = new T.MeshStandardMaterial({ color: 0x177c96, roughness: .42 });
    const goldM = new T.MeshStandardMaterial({ color: 0xd9af4e, roughness: .32, metalness: .72 });

    // Sekizgen mermer subasman
    const baseMesh = new T.Mesh(new T.CylinderGeometry(6.55, 6.75, .55, 8), stoneM);
    baseMesh.position.set(cx, y0 + .27, cz); baseMesh.rotation.y = Math.PI / 8;
    baseMesh.castShadow = baseMesh.receiveShadow = true; g.add(baseMesh);

    // Sekizgen ana harim duvarları (her cephede Kütahya çinili kemer pencere + köşe taş pilastrlar)
    const R = 5.95, sideW = 2 * R * Math.sin(Math.PI / 8), wallH = 6.6;
    const faceGeo = new T.PlaneGeometry(sideW, wallH);
    const pilGeo = new T.CylinderGeometry(.24, .26, wallH + .3, 8);
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4;
      const inR = R * Math.cos(Math.PI / 8);
      const fm = new T.Mesh(faceGeo, ciniMat);
      fm.position.set(cx + Math.sin(a) * inR, y0 + .55 + wallH / 2, cz + Math.cos(a) * inR);
      fm.rotation.y = a;
      fm.castShadow = fm.receiveShadow = true;
      g.add(fm);

      const ca = a + Math.PI / 8;
      const pm = new T.Mesh(pilGeo, stoneM);
      pm.position.set(cx + Math.sin(ca) * (R + .04), y0 + .55 + wallH / 2, cz + Math.cos(ca) * (R + .04));
      pm.castShadow = true;
      g.add(pm);
    }
    // Saçak kornişi ve sekizgen kubbe kasnağı
    const cornice = new T.Mesh(new T.CylinderGeometry(6.38, 6.22, .38, 8), stoneM);
    cornice.position.set(cx, y0 + 7.28, cz); cornice.rotation.y = Math.PI / 8; g.add(cornice);
    const drum = new T.Mesh(new T.CylinderGeometry(4.85, 5.05, 1.55, 8), stoneM);
    drum.position.set(cx, y0 + 8.15, cz); drum.rotation.y = Math.PI / 8; drum.castShadow = true; g.add(drum);
    const ciniRing = new T.Mesh(new T.CylinderGeometry(4.96, 4.96, .34, 8), tileBandM);
    ciniRing.position.set(cx, y0 + 8.62, cz); ciniRing.rotation.y = Math.PI / 8; g.add(ciniRing);

    // Kurşun kaplı ana kubbe ve altın alem
    const dome = new T.Mesh(new T.SphereGeometry(4.82, 20, 12, 0, Math.PI * 2, 0, Math.PI * .52), leadM);
    dome.position.set(cx, y0 + 8.88, cz); dome.scale.set(1, .86, 1); dome.castShadow = true; g.add(dome);
    const alemShaft = new T.Mesh(new T.CylinderGeometry(.06, .08, 1.45, 8), goldM);
    alemShaft.position.set(cx, y0 + 13.55, cz); g.add(alemShaft);
    const alemCres = new T.Mesh(new T.TorusGeometry(.26, .045, 8, 16, Math.PI * 1.45), goldM);
    alemCres.position.set(cx, y0 + 14.35, cz); alemCres.rotation.z = Math.PI * .78; g.add(alemCres);

    // Meydana / Saat Kulesi yönüne bakan 3 kubbeli Son Cemaat Yeri (revak)
    const pAng = clock ? Math.atan2(clock[0] - cx, clock[1] - cz) : -2.3;
    const pSin = Math.sin(pAng), pCos = Math.cos(pAng), rSin = Math.cos(pAng), rCos = -Math.sin(pAng);
    const pDist = 6.95;
    const px = cx + pSin * pDist, pz = cz + pCos * pDist;
    const porchRoof = new T.Mesh(new T.BoxGeometry(7.6, .36, 3.2), stoneM);
    porchRoof.position.set(px, y0 + 4.95, pz); porchRoof.rotation.y = pAng; porchRoof.castShadow = true; g.add(porchRoof);
    const porchBase = new T.Mesh(new T.BoxGeometry(7.8, .48, 3.4), stoneM);
    porchBase.position.set(px, y0 + .24, pz); porchBase.rotation.y = pAng; g.add(porchBase);
    for (const off of [-3.3, -1.1, 1.1, 3.3]) {
      const colM = new T.Mesh(new T.CylinderGeometry(.18, .21, 4.35, 12), new T.MeshStandardMaterial({ color: 0xf5f0e4, roughness: .5 }));
      colM.position.set(cx + pSin * (pDist + 1.25) + rSin * off, y0 + 2.62, cz + pCos * (pDist + 1.25) + rCos * off);
      colM.castShadow = true; g.add(colM);
    }
    for (const off of [-2.2, 0, 2.2]) {
      const sd = new T.Mesh(new T.SphereGeometry(1.12, 14, 8, 0, Math.PI * 2, 0, Math.PI * .52), leadM);
      sd.position.set(cx + pSin * pDist + rSin * off, y0 + 5.12, cz + pCos * pDist + rCos * off);
      sd.scale.set(1, .82, 1); g.add(sd);
    }

    // Zarif tek kesme taş minare (sağ/kuzeybatı köşesinde)
    const mx = cx + pSin * 3.8 - rSin * 5.3, mz = cz + pCos * 3.8 - rCos * 5.3;
    const mBoot = new T.Mesh(new T.CylinderGeometry(1.05, 1.18, 5.6, 8), stoneM);
    mBoot.position.set(mx, y0 + 2.8, mz); mBoot.castShadow = true; g.add(mBoot);
    const mShaft = new T.Mesh(new T.CylinderGeometry(.74, .88, 13.6, 14), stoneM);
    mShaft.position.set(mx, y0 + 12.2, mz); mShaft.castShadow = true; g.add(mShaft);
    const mTile = new T.Mesh(new T.CylinderGeometry(.92, .76, .42, 14), tileBandM);
    mTile.position.set(mx, y0 + 16.55, mz); g.add(mTile);
    const serefe = new T.Mesh(new T.CylinderGeometry(1.24, 1.12, .52, 14), new T.MeshStandardMaterial({ color: 0xf4eee0, roughness: .65 }));
    serefe.position.set(mx, y0 + 17.0, mz); g.add(serefe);
    const petek = new T.Mesh(new T.CylinderGeometry(.64, .68, 3.6, 14), stoneM);
    petek.position.set(mx, y0 + 19.0, mz); petek.castShadow = true; g.add(petek);
    const kulah = new T.Mesh(new T.ConeGeometry(.72, 4.4, 14), leadM);
    kulah.position.set(mx, y0 + 23.0, mz); kulah.castShadow = true; g.add(kulah);
    const mAlem = new T.Mesh(new T.CylinderGeometry(.04, .05, 1.1, 8), goldM);
    mAlem.position.set(mx, y0 + 25.65, mz); g.add(mAlem);

    scene.add(g);
    textSign('KONAK YALI CAMİİ · 1755', cx + pSin * (pDist + 1.55), y0 + 4.96, cz + pCos * (pDist + 1.55), 3.6, .38, pAng, '#145a78', '#fff8e8');
    plazaObstacles.push([px, pz, 3.6], [mx, mz, 1.4]);
  }

  // ================================================================ 3. İZMİR SAAT KULESİ (1901 · CANLI KADRANLI & DÖRT SEBİLLİ)
  let drawClockHands = null, clockFaceMat = null;
  if (clock) {
    const [x, z] = clock, y = konakHeight(x, z);

    // Meydan ortası ışınsal mermer/bazalt madalyon zemin (r = 22 m)
    const medGeo = new T.CircleGeometry(22.5, 48);
    medGeo.rotateX(-Math.PI / 2);
    const mp = medGeo.attributes.position;
    for (let i = 0; i < mp.count; i++) {
      const wx = x + mp.getX(i), wz = z + mp.getZ(i);
      mp.setY(i, konakHeight(wx, wz) + .058);
    }
    medGeo.computeVertexNormals();
    const medMesh = new T.Mesh(medGeo, plazaMedallionMaterial());
    medMesh.receiveShadow = true;
    scene.add(medMesh);

    const tg = new T.Group();
    const ctMat = clockTowerMaterial();
    const marbleM = new T.MeshStandardMaterial({ color: 0xf4ede0, roughness: .58 });
    const travM = new T.MeshStandardMaterial({ color: 0xdfd1b8, roughness: .72 });
    const roseM = new T.MeshStandardMaterial({ color: 0xb97662, roughness: .52 });
    const greenM = new T.MeshStandardMaterial({ color: 0x3b6e68, roughness: .5 });
    const waterM = new T.MeshStandardMaterial({ color: 0x3d99ad, roughness: .18, metalness: .2 });
    const leadDomeM = new T.MeshStandardMaterial({ color: 0x9aa6ae, roughness: .35, metalness: .55 });
    const goldM = new T.MeshStandardMaterial({ color: 0xdcb24c, roughness: .28, metalness: .78 });
    const darkM = new T.MeshStandardMaterial({ color: 0x2c363c, roughness: .7 });

    // Üç basamaklı sekizgen beyaz mermer kaide
    for (const [sR, sH, sY] of [[6.85, .24, .12], [6.15, .24, .36], [5.45, .26, .61]]) {
      const st = new T.Mesh(new T.CylinderGeometry(sR, sR + .12, sH, 8), marbleM);
      st.position.set(x, y + sY, z); st.rotation.y = Math.PI / 8;
      st.receiveShadow = st.castShadow = true; tg.add(st);
    }

    // Dört köşede dairesel mermer Sebil çeşmeleri (kurnalı, 6 sütunlu, kubbeli)
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2 + Math.PI / 4;
      const fx = x + Math.sin(a) * 4.65, fz = z + Math.cos(a) * 4.65;
      const basin = new T.Mesh(new T.CylinderGeometry(1.18, 1.28, .68, 16), marbleM);
      basin.position.set(fx, y + 1.06, fz); basin.castShadow = true; tg.add(basin);
      const pool = new T.Mesh(new T.CylinderGeometry(1.02, 1.02, .06, 16), waterM);
      pool.position.set(fx, y + 1.41, fz); tg.add(pool);
      // Dışa taşan 3 küçük mermer kurna çanağı
      for (let c = -1; c <= 1; c++) {
        const ca = a + c * .78;
        const kurna = new T.Mesh(new T.CylinderGeometry(.26, .16, .22, 10), marbleM);
        kurna.position.set(fx + Math.sin(ca) * 1.26, y + 1.05, fz + Math.cos(ca) * 1.26); tg.add(kurna);
        const kw = new T.Mesh(new T.CylinderGeometry(.21, .21, .04, 10), waterM);
        kw.position.set(fx + Math.sin(ca) * 1.26, y + 1.16, fz + Math.cos(ca) * 1.26); tg.add(kw);
      }
      // Sebil orta fıskiye sütunu, 6 ince mermer sütun ve Mağribi kubbecik
      const centerP = new T.Mesh(new T.CylinderGeometry(.22, .28, 1.45, 10), travM);
      centerP.position.set(fx, y + 1.82, fz); tg.add(centerP);
      for (let c = 0; c < 6; c++) {
        const ca = c * Math.PI / 3;
        const sc = new T.Mesh(new T.CylinderGeometry(.065, .075, 1.38, 8), c % 2 ? roseM : greenM);
        sc.position.set(fx + Math.sin(ca) * .78, y + 2.08, fz + Math.cos(ca) * .78); tg.add(sc);
      }
      const fRing = new T.Mesh(new T.CylinderGeometry(.92, .88, .22, 12), travM);
      fRing.position.set(fx, y + 2.84, fz); tg.add(fRing);
      const fDome = new T.Mesh(new T.SphereGeometry(.82, 14, 10, 0, Math.PI * 2, 0, Math.PI * .55), leadDomeM);
      fDome.position.set(fx, y + 2.94, fz); tg.add(fDome);
      const fTip = new T.Mesh(new T.CylinderGeometry(.03, .04, .45, 6), goldM);
      fTip.position.set(fx, y + 3.92, fz); tg.add(fTip);
    }

    // Sekizgen kat yüzeyi örme yardımcısı (uBand: 0 = Mağribi kemer revağı, 1 = baklava taş gövde)
    const addOctStage = (radius, y0s, y1s, uBand, colMat) => {
      const h = y1s - y0s, side = 2 * radius * Math.sin(Math.PI / 8), inR = radius * Math.cos(Math.PI / 8);
      const fg = new T.PlaneGeometry(side, h);
      const uvA = fg.attributes.uv;
      const uMin = uBand * .5 + .008, uMax = uBand * .5 + .492;
      for (let i = 0; i < uvA.count; i++) uvA.setX(i, uMin + uvA.getX(i) * (uMax - uMin));
      for (let k = 0; k < 8; k++) {
        const a = k * Math.PI / 4;
        const m = new T.Mesh(fg, ctMat);
        m.position.set(x + Math.sin(a) * inR, y + y0s + h / 2, z + Math.cos(a) * inR);
        m.rotation.y = a; m.castShadow = m.receiveShadow = true; tg.add(m);
        // Köşe sütunçeleri
        const ca = a + Math.PI / 8;
        const cm = new T.Mesh(new T.CylinderGeometry(.13, .14, h, 8), colMat || travM);
        cm.position.set(x + Math.sin(ca) * radius, y + y0s + h / 2, z + Math.cos(ca) * radius);
        cm.castShadow = true; tg.add(cm);
      }
      // Üst mukarnas/taş korniş bileziği
      const band = new T.Mesh(new T.CylinderGeometry(radius + .28, radius + .12, .38, 8), travM);
      band.position.set(x, y + y1s + .18, z); band.rotation.y = Math.PI / 8;
      band.castShadow = true; tg.add(band);
    };

    // 1. Kat: At-nalı kemerli Mağribi revak kaidesi + dış mermer sütunlar
    addOctStage(3.05, .74, 6.25, 0, roseM);
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4 + Math.PI / 8;
      const col = new T.Mesh(new T.CylinderGeometry(.16, .18, 4.5, 10), k % 2 ? greenM : roseM);
      col.position.set(x + Math.sin(a) * 3.32, y + 3.05, z + Math.cos(a) * 3.32);
      col.castShadow = true; tg.add(col);
    }

    // 2. ve 3. Katlar: İncelen baklava kabartmalı kesme taş gövde
    addOctStage(2.42, 6.62, 12.6, 1, travM);
    addOctStage(2.14, 12.98, 18.1, 1, travM);

    // Konsollu şerefe balkonu ve oymalı mermer korkuluk (y + 18.45)
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4;
      const br = new T.Mesh(new T.BoxGeometry(.26, .48, .55), travM);
      br.position.set(x + Math.sin(a) * 2.15, y + 18.32, z + Math.cos(a) * 2.15);
      br.rotation.y = a; tg.add(br);
    }
    const balc = new T.Mesh(new T.CylinderGeometry(2.68, 2.38, .32, 8), marbleM);
    balc.position.set(x, y + 18.62, z); balc.rotation.y = Math.PI / 8; balc.castShadow = true; tg.add(balc);
    const rail = new T.Mesh(new T.CylinderGeometry(2.62, 2.62, .52, 8, 1, true), travM);
    rail.material = travM.clone(); rail.material.side = T.DoubleSide;
    rail.position.set(x, y + 19.02, z); rail.rotation.y = Math.PI / 8; tg.add(rail);

    // 4. Kat: Saat Odası (y + 18.8 .. 21.9)
    const clkRoom = new T.Mesh(new T.CylinderGeometry(1.94, 1.98, 3.1, 8), marbleM);
    clkRoom.position.set(x, y + 20.35, z); clkRoom.rotation.y = Math.PI / 8; clkRoom.castShadow = true; tg.add(clkRoom);
    const clkCornice = new T.Mesh(new T.CylinderGeometry(2.26, 2.02, .34, 8), travM);
    clkCornice.position.set(x, y + 22.05, z); clkCornice.rotation.y = Math.PI / 8; tg.add(clkCornice);

    // Canlı Oyun Saatine Bağlı 4 Saat Kadranı (256x256, gece arkadan aydınlatmalı)
    const cv = document.createElement('canvas'); cv.width = cv.height = 256;
    const cg = cv.getContext('2d');
    const faceTex = new T.CanvasTexture(cv); faceTex.colorSpace = T.SRGBColorSpace;
    clockFaceMat = new T.MeshStandardMaterial({
      map: faceTex, alphaTest: .5, roughness: .38,
      emissive: 0xfff0cc, emissiveMap: faceTex, emissiveIntensity: .15
    });
    const ROMAN = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    let drawnMin = -1;
    drawClockHands = (minutes = 17 * 60 + 30) => {
      const mInt = Math.floor(minutes);
      if (mInt === drawnMin) return;
      drawnMin = mInt;
      cg.clearRect(0, 0, 256, 256);
      // Dış bronz/taş çerçeve ve krem mine kadran
      cg.beginPath(); cg.arc(128, 128, 122, 0, Math.PI * 2); cg.fillStyle = '#5c4b37'; cg.fill();
      cg.beginPath(); cg.arc(128, 128, 112, 0, Math.PI * 2); cg.fillStyle = '#fbf6e8'; cg.fill();
      cg.lineWidth = 4; cg.strokeStyle = '#b99346'; cg.stroke();
      cg.beginPath(); cg.arc(128, 128, 72, 0, Math.PI * 2); cg.lineWidth = 2; cg.strokeStyle = '#cbb994'; cg.stroke();
      // Dakika çentikleri ve Romen rakamları
      for (let i = 0; i < 60; i++) {
        const a = i * Math.PI / 30;
        cg.lineWidth = i % 5 === 0 ? 3.5 : 1.4;
        cg.strokeStyle = '#263138';
        cg.beginPath();
        cg.moveTo(128 + Math.sin(a) * (i % 5 === 0 ? 98 : 103), 128 - Math.cos(a) * (i % 5 === 0 ? 98 : 103));
        cg.lineTo(128 + Math.sin(a) * 108, 128 - Math.cos(a) * 108);
        cg.stroke();
      }
      cg.fillStyle = '#1e282e';
      cg.font = 'bold 20px Georgia,serif';
      cg.textAlign = 'center'; cg.textBaseline = 'middle';
      for (let k = 0; k < 12; k++) {
        const a = k * Math.PI / 6;
        cg.fillText(ROMAN[k], 128 + Math.sin(a) * 84, 128 - Math.cos(a) * 84);
      }
      // Akrep ve yelkovan
      const hr = ((minutes / 60) % 12) * (Math.PI / 6);
      const mn = ((minutes % 60) / 60) * (Math.PI * 2);
      cg.lineCap = 'round';
      cg.strokeStyle = '#1a2228'; cg.lineWidth = 8;
      cg.beginPath(); cg.moveTo(128 - Math.sin(hr) * 14, 128 + Math.cos(hr) * 14);
      cg.lineTo(128 + Math.sin(hr) * 56, 128 - Math.cos(hr) * 56); cg.stroke();
      cg.lineWidth = 5;
      cg.beginPath(); cg.moveTo(128 - Math.sin(mn) * 18, 128 + Math.cos(mn) * 18);
      cg.lineTo(128 + Math.sin(mn) * 84, 128 - Math.cos(mn) * 84); cg.stroke();
      cg.beginPath(); cg.arc(128, 128, 8, 0, Math.PI * 2); cg.fillStyle = '#b99346'; cg.fill();
      faceTex.needsUpdate = true;
    };
    drawClockHands(17 * 60 + 30);

    const facePlane = new T.PlaneGeometry(1.92, 1.92);
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2;
      const fm = new T.Mesh(facePlane, clockFaceMat);
      fm.position.set(x + Math.sin(a) * 1.84, y + 20.42, z + Math.cos(a) * 1.84);
      fm.rotation.y = a;
      tg.add(fm);
    }

    // 5. Kat: 12 ince sütunlu açık Mağribi Çan Köşkü + içeride asılı tunç çan + dilimli gümüş-kurşun kubbe + altın alem
    for (let k = 0; k < 12; k++) {
      const a = k * Math.PI / 6;
      const pc = new T.Mesh(new T.CylinderGeometry(.085, .095, 2.15, 8), marbleM);
      pc.position.set(x + Math.sin(a) * 1.48, y + 23.28, z + Math.cos(a) * 1.48);
      pc.castShadow = true; tg.add(pc);
    }
    // Asılı tarihi tunç çan
    const bell = new T.Mesh(new T.ConeGeometry(.44, .68, 12), new T.MeshStandardMaterial({ color: 0x8f6b32, roughness: .35, metalness: .65 }));
    bell.position.set(x, y + 23.55, z); tg.add(bell);
    // Köşk saçak bileziği ve soğan/miğfer kubbe
    const topRing = new T.Mesh(new T.CylinderGeometry(1.72, 1.62, .28, 12), travM);
    topRing.position.set(x, y + 24.45, z); tg.add(topRing);
    const onion = new T.Mesh(new T.SphereGeometry(1.52, 16, 12), leadDomeM);
    onion.position.set(x, y + 25.35, z); onion.scale.set(1, 1.12, 1); onion.castShadow = true; tg.add(onion);
    const spireCone = new T.Mesh(new T.ConeGeometry(.62, 1.15, 12), leadDomeM);
    spireCone.position.set(x, y + 26.85, z); tg.add(spireCone);
    // Altın alem ve hilal
    const finial = new T.Mesh(new T.CylinderGeometry(.045, .06, 1.45, 8), goldM);
    finial.position.set(x, y + 27.85, z); tg.add(finial);
    for (const [by, br] of [[27.55, .18], [28.0, .13]]) {
      const ball = new T.Mesh(new T.SphereGeometry(br, 10, 8), goldM);
      ball.position.set(x, y + by, z); tg.add(ball);
    }
    const cres = new T.Mesh(new T.TorusGeometry(.22, .04, 8, 16, Math.PI * 1.45), goldM);
    cres.position.set(x, y + 28.62, z); cres.rotation.z = Math.PI * .78; tg.add(cres);

    // Gece kule aydınlatma projektörleri (4 köşede sıcak ışık noktası)
    if (lampHeadMat) {
      for (let k = 0; k < 4; k++) {
        const a = k * Math.PI / 2;
        box(0x2f383d, x + Math.sin(a) * 5.65, y + .82, z + Math.cos(a) * 5.65, .34, .18, .34, a);
        box(0xfff0c8, x + Math.sin(a) * 5.58, y + .92, z + Math.cos(a) * 5.58, .26, .06, .26, a, 0, lampHeadMat);
      }
    }

    scene.add(tg);
    textSign('İZMİR SAAT KULESİ · 1901', x, y + 1.18, z - 6.85, 3.4, .34, Math.PI, '#efe6d2', '#5a2f22');
    textSign('İZMİR SAAT KULESİ · 1901', x, y + 1.18, z + 6.85, 3.4, .34, 0, '#efe6d2', '#5a2f22');
  }

  // ================================================================ 4. HASAN TAHSİN İLK KURŞUN ANITI (1974)
  {
    const ax = AX - 2485, az = AZ + 214, ay = konakHeight(ax, az);
    const bronze = new T.MeshStandardMaterial({ color: 0x3f352a, roughness: .42, metalness: .62 });
    const granite = new T.MeshStandardMaterial({ color: 0x5c5852, roughness: .75 });
    const ag = new T.Group();

    // Basamaklı koyu granit kaide ve rölyefli mermer blok
    for (const [w, h, yy] of [[5.6, .26, .13], [4.5, .26, .39], [3.2, .32, .68]]) {
      const m = new T.Mesh(new T.BoxGeometry(w, h, w), granite);
      m.position.set(ax, ay + yy, az); m.receiveShadow = m.castShadow = true; ag.add(m);
    }
    const ped = new T.Mesh(new T.BoxGeometry(1.75, 2.45, 1.85), new T.MeshStandardMaterial({ color: 0xd8cfc0, roughness: .68 }));
    ped.position.set(ax, ay + 2.05, az); ped.castShadow = true; ag.add(ped);
    // Yanlarda bronz kurtuluş rölyef levhaları
    const rel = new T.Mesh(new T.BoxGeometry(1.84, 1.25, 1.35), bronze);
    rel.position.set(ax, ay + 1.95, az); ag.add(rel);

    // Gazeteci Hasan Tahsin bronz figürü (denize doğru adım atan, sağ eliyle ilk kurşunu sıkan dinamik silüet)
    const fig = new T.Group();
    fig.position.set(ax, ay + 3.28, az);
    fig.rotation.y = Math.PI * .88; // körfeze/kıyıya dönük
    const torso = new T.Mesh(new T.BoxGeometry(.58, .96, .34), bronze); torso.position.set(0, 1.32, 0); torso.castShadow = true; fig.add(torso);
    const coat = new T.Mesh(new T.ConeGeometry(.46, .95, 8), bronze); coat.position.set(0, .82, -.06); fig.add(coat);
    const legL = new T.Mesh(new T.CylinderGeometry(.11, .09, .95, 8), bronze); legL.position.set(-.15, .46, .16); legL.rotation.x = -.22; fig.add(legL);
    const legR = new T.Mesh(new T.CylinderGeometry(.11, .09, .95, 8), bronze); legR.position.set(.15, .46, -.16); legR.rotation.x = .24; fig.add(legR);
    const head = new T.Mesh(new T.SphereGeometry(.18, 10, 8), bronze); head.position.set(0, 1.98, .04); fig.add(head);
    // Havaya kalkmış sağ kol ve tabanca
    const armR = new T.Mesh(new T.CylinderGeometry(.08, .07, .88, 8), bronze);
    armR.position.set(.34, 1.95, .28); armR.rotation.x = -.75; armR.rotation.z = -.18; fig.add(armR);
    const pistol = new T.Mesh(new T.BoxGeometry(.07, .12, .28), bronze);
    pistol.position.set(.42, 2.32, .58); fig.add(pistol);
    // Sol elde dalgalanan sancak/bayrak kıvrımı
    const armL = new T.Mesh(new T.CylinderGeometry(.08, .07, .78, 8), bronze);
    armL.position.set(-.34, 1.55, -.12); armL.rotation.z = .42; fig.add(armL);
    const banner = new T.Mesh(new T.BoxGeometry(.12, 1.45, .82), bronze);
    banner.position.set(-.52, 1.95, -.38); banner.rotation.z = .18; banner.castShadow = true; fig.add(banner);

    ag.add(fig);
    scene.add(ag);
    textSign('İLK KURŞUN ANITI · HASAN TAHSİN (15 MAYIS 1919)', ax, ay + 1.05, az - 2.35, 3.8, .34, Math.PI, '#2f2923', '#f4e7cb');
    plazaObstacles.push([ax, az, 2.95]);
  }

  // ================================================================ 5. TARİHİ KEMERALTI ÇARŞISI GİRİŞ TAKI (ANAFARTALAR AĞZI)
  {
    // Yalı Camii ile Hükûmet Konağı'nın hemen yanındaki Kemeraltı yaya girişi (u≈-2402, v≈266)
    const kx = AX - 2402, kz = AZ + 266.5, ky = konakHeight(kx, kz);
    const archYaw = -.22;
    const cA = Math.cos(archYaw), sA = Math.sin(archYaw);
    for (const side of [-1, 1]) {
      const px = kx + cA * side * 3.8, pz = kz - sA * side * 3.8;
      box(0xd8cbb4, px, ky + .45, pz, .85, .9, .85, archYaw);
      putCyl(0x2a353b, px, ky + 3.0, pz, .16, 4.4);
      put('sphere', 0xd9af4e, px, ky + 5.35, pz, .22, .22, .22);
      plazaObstacles.push([px, pz, .65]);
    }
    // Üst ferforje kiriş, kemer tacı ve ışıklı çarşı fenerleri
    box(0x2a353b, kx, ky + 5.05, kz, 8.2, .26, .24, archYaw);
    box(0x8c1d1d, kx, ky + 5.65, kz, 7.6, .95, .22, archYaw);
    textSign('TARİHİ KEMERALTI ÇARŞISI', kx + sA * .14, ky + 5.65, kz + cA * .14, 7.2, .78, archYaw, '#8c1d1d', '#fff3cf');
    textSign('TARİHİ KEMERALTI ÇARŞISI', kx - sA * .14, ky + 5.65, kz - cA * .14, 7.2, .78, archYaw + Math.PI, '#8c1d1d', '#fff3cf');
    if (lampHeadMat) {
      for (const side of [-2.4, 0, 2.4]) {
        const lx = kx + cA * side, lz = kz - sA * side;
        put('sphere', 0xffe9b5, lx, ky + 4.58, lz, .18, .22, .18, 0, 0, 0, lampHeadMat);
      }
    }
  }

  // ================================================================ 6. MEYDAN MOBİLYALARI: ÇİFT KÜRELİ KONAK LAMBALARI, PARTERLER, GEVREK ARABASI
  // Klasik döküm çift küreli Konak meydan lambaları
  function konakLamp(u, v) {
    const lx = AX + u, lz = AZ + v;
    if (!inRegion(lx, lz) || insideBuilding(lx, lz, 1.5)) return;
    const ly = konakHeight(lx, lz);
    putCyl(0x223833, lx, ly + .35, lz, .24, .7);
    putCyl(0x223833, lx, ly + 2.65, lz, .1, 4.1);
    box(0x223833, lx, ly + 4.65, lz, 1.35, .1, .1);
    for (const dx of [-.62, .62]) {
      put('sphere', 0xfff3d4, lx + dx, ly + 4.92, lz, .24, .26, .24, 0, 0, 0, lampHeadMat);
    }
    plazaObstacles.push([lx, lz, .45]);
  }
  for (const [lu, lv] of [
    [-2510, 194], [-2494, 224], [-2474, 196], [-2434, 196], [-2420, 220],
    [-2422, 256], [-2442, 278], [-2472, 272], [-2492, 254], [-2412, 296]
  ]) konakLamp(lu, lv);

  // Yükseltilmiş sekizgen traverten palmiye saksıları ve çevre oturma bankları
  for (const [pu, pv] of [[-2430, 206], [-2476, 260], [-2502, 238], [-2434, 264]]) {
    const px = AX + pu, pz = AZ + pv;
    if (!inRegion(px, pz) || insideBuilding(px, pz, 3)) continue;
    const py = konakHeight(px, pz);
    put('cyl', 0xdcd2bf, px, py + .28, pz, 2.55, .48, 2.55);
    put('cyl', 0x5c7a49, px, py + .53, pz, 2.1, .06, 2.1);
    if (palm) palm(px, pz, 8.6 + hash(pu) * 1.8, py + .45);
    if (bench && clock) {
      const ang = Math.atan2(clock[0] - px, clock[1] - pz);
      bench(px + Math.sin(ang) * 3.05, pz + Math.cos(ang) * 3.05, ang, py + .05, false);
    }
    plazaObstacles.push([px, pz, 2.7]);
  }

  // Saat Kulesi güvercinlerinin yanında kırmızı tenteli klasik İzmir Gevrek & Kuş Yemi (Darı) Arabası + Yön Tabelası
  if (clock) {
    const gx = clock[0] - 13.5, gz = clock[1] + 7.5, gy = konakHeight(gx, gz);
    // Kırmızı tezgâh gövdesi, cam vitrin, tekerlekler ve kırmızı-beyaz şemsiye
    box(0xc42824, gx, gy + .68, gz, 1.65, .62, .92, .35);
    box(0xf5efe2, gx, gy + 1.02, gz, 1.68, .08, .96, .35);
    box(0x8bb0c2, gx, gy + 1.28, gz, 1.52, .46, .82, .35);
    // İçindeki gevrek dizileri
    for (const dx of [-.42, 0, .42]) putCyl(0xc57b30, gx + dx * .8, gy + 1.26, gz + dx * .3, .13, .34);
    for (const side of [-1, 1]) {
      put('cyl', 0x2a2d30, gx + side * .55, gy + .32, gz + .48, .32, .08, .32, Math.PI / 2, .35, 0);
    }
    putCyl(0xd8dde2, gx, gy + 1.85, gz, .04, 2.2);
    put('cone', 0xc42824, gx, gy + 3.05, gz, 1.55, .58, 1.55);
    textSign('TAZE GEVREK · KUŞ YEMİ', gx, gy + .7, gz - .49, 1.48, .26, Math.PI + .35, '#fff6e4', '#9e1c18');
    plazaObstacles.push([gx, gz, 1.35]);

    // Konak Meydanı çok yönlü kültür yönlendirme direği
    const sx = clock[0] + 14.5, sz = clock[1] - 13.5, sy = konakHeight(sx, sz);
    putCyl(0x28363b, sx, sy + 1.55, sz, .07, 3.1);
    put('sphere', 0xd9af4e, sx, sy + 3.15, sz, .11, .11, .11);
    textSign('← KEMERALTI · YALI CAMİİ', sx, sy + 2.75, sz, 2.35, .28, Math.PI, '#1d3c34', '#fff7e2');
    textSign('KONAK İSKELE · TRAMVAY →', sx, sy + 2.38, sz, 2.45, .28, Math.PI, '#164a78', '#ffffff');
    textSign('HÜKÛMET KONAĞI · ASANSÖR', sx, sy + 2.02, sz, 2.45, .28, Math.PI * .5, '#5a2f22', '#fff7e2');
    plazaObstacles.push([sx, sz, .45]);
  }

  function insideBuilding(x, z, pad = .35) {
    const ids = cell.get(key(Math.floor(x / CELL), Math.floor(z / CELL)));
    if (ids) {
      for (const id of ids) {
        const p = blocks[id];
        if (pip(x, z, p)) return true;
        for (let i = 0; i < p.length; i++) {
          const q = p[(i + 1) % p.length];
          if (segDist(x, z, p[i][0], p[i][1], q[0], q[1]) < pad) return true;
        }
      }
    }
    return false;
  }

  // ------------------------------------------------ ağaçlar: OSM ağaçları + meydan çevresi palmiyeleri
  for (const t of K.trees) {
    const [x, z] = W(t);
    if (clock && Math.hypot(x - clock[0], z - clock[1]) < 21) continue;
    if (!insideBuilding(x, z, 1.5)) tree(x, z, 5 + hash(x) * 3, konakHeight(x, z));
  }
  if (clock && palm) {
    for (let k = 0; k < 10; k++) {
      const a = k * Math.PI / 5 + .3, x = clock[0] + Math.sin(a) * 23.5, z = clock[1] + Math.cos(a) * 23.5;
      if (inRegion(x, z) && !insideBuilding(x, z, 2.5) && !plazaObstacles.some(([ox, oz, r]) => Math.hypot(x - ox, z - oz) < r + 1.8)) {
        palm(x, z, 7.8 + hash(k) * 2.2, konakHeight(x, z));
      }
    }
  }

  // ------------------------------------------------ yürüyüşçüler: meydan ve yaya sokakları
  const walkPaths = [];
  for (const r of K.roads) {
    if (!['pedestrian', 'living_street', 'residential'].includes(r.k) || r.p.length < 2) continue;
    const pts = r.p.map(W); let len = 0;
    for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (len > 40) walkPaths.push(pts);
  }
  // Saat Kulesi çevresinde gezinen meydan yaya halkası
  if (clock && !lowPower) {
    const ring = [];
    for (let k = 0; k <= 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      ring.push([clock[0] + Math.cos(a) * 14.5, clock[1] + Math.sin(a) * 14.5]);
    }
    walkPaths.unshift(ring);
  }
  walkPaths.sort((a, b) => Math.hypot(a[0][0] - (clock?.[0] ?? 0), a[0][1] - (clock?.[1] ?? 0)) - Math.hypot(b[0][0] - (clock?.[0] ?? 0), b[0][1] - (clock?.[1] ?? 0)));
  walkPaths.length = Math.min(walkPaths.length, lowPower ? 7 : 20);

  // ------------------------------------------------ sorgular ve saat güncellemesi
  return {
    walkPaths,
    update(clockMinutes, isNight) {
      if (drawClockHands) drawClockHands(clockMinutes);
      if (clockFaceMat) clockFaceMat.emissiveIntensity = isNight ? .78 : .12;
    },
    isLand: (x, z) => inRegion(x, z),
    height: (x, z) => {
      const oh = konakOverpassHeight(x, z);
      if (oh !== null && inRegion(x, z)) return oh;
      return inRegion(x, z) ? konakHeight(x, z) + .02 : null;
    },
    canWalk(x, z) {
      if (!inRegion(x, z)) return null;
      const ow = konakOverpassWalk(x, z);
      if (ow !== null) return ow;
      if (clock && Math.hypot(x - clock[0], z - clock[1]) < 5.4) return false;
      for (const [ox, oz, r] of plazaObstacles) {
        if (Math.abs(x - ox) < r && Math.hypot(x - ox, z - oz) < r) return false;
      }
      return !insideBuilding(x, z);
    },
    count: blocks.length
  };
}
