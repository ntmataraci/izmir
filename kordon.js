import { buildKonakPier } from './konak-pier.js';
import { buildPasaportBlocks } from './pasaport-bloklar.js';
import { buildPasaport } from './pasaport.js';
import * as T from './vendor/three.module.min.js';
import { KORDON } from './data/kordon_osm.js';
import { AX, AZ } from './alsancak.js';

// Birinci Kordon: Alsancak Vapur İskelesi'nden Pasaport'a ve Konak İskelesi'ne sahil ve sahil yolu.
// Geometri OpenStreetMap'ten (tools/kordon_hazirla.py). Yerel u Kordon boyunca (Konak -u), v içeri.
// İçerideki bloklar şimdilik yok; yolun ötesi düz zemin.
//  - Rıhtım: granit kıyı taşı ve deniz duvarı
//  - Deniz kenarı yürüyüş yolu, bisiklet yolu, çim parterler (gerçek çim alanları + aradakiler), palmiyeler
//  - Atatürk Caddesi (Kordon yolu), kaldırımlar, yaya geçitleri, park etmiş arabalar
//  - Gündoğdu ve Cumhuriyet meydanları, Atatürk Anıtı ve dikilitaş
//  - Pasaport İskelesi, Konak Pier, Konak Vapur İskelesi, Bergama Vapuru, İzmir Dalgakıranı

const START_U = KORDON.base[0][0];
const END_U = KORDON.base.at(-1)[0];
const STEP = KORDON.base[0][0] - KORDON.base[1][0];

function pip(x, z, p) {
  let ins = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const xi = p[i][0], zi = p[i][1], xj = p[j][0], zj = p[j][1];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) ins = !ins;
  }
  return ins;
}
function area(p) { let a = 0; for (let i = 0; i < p.length; i++) { const [x1, z1] = p[i], [x2, z2] = p[(i + 1) % p.length]; a += x1 * z2 - x2 * z1; } return a / 2; }
const W = ([u, v]) => [AX + u, AZ + v];
// Çokgeni v <= vmax yarı düzlemine kırp (Sutherland-Hodgman).
function clipBelow(poly, vmax) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], ina = a[1] <= vmax, inb = b[1] <= vmax;
    if (ina) out.push(a);
    if (ina !== inb) { const t = (vmax - a[1]) / (b[1] - a[1]); out.push([a[0] + (b[0] - a[0]) * t, vmax]); }
  }
  return out;
}

// Taban çizgisi ve yol ekseni, u'ya göre ara değer.
function sample(arr, u) {
  const f = (START_U - u) / STEP, i = Math.max(0, Math.min(arr.length - 2, Math.floor(f))), t = Math.max(0, Math.min(1, f - i));
  const a = arr[i], b = arr[i + 1];
  return typeof a === 'number' ? a + (b - a) * t : a[1] + (b[1] - a[1]) * t;
}
export const baseV = u => sample(KORDON.base, u);
export const roadV = u => sample(KORDON.road, u);

// İskele/yapı ayak izini uzun kenarına hizalı dikdörtgene çevirir (güverte ve tabela için).
function oriented(poly, pad = 0) {
  let best = 0, ang = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L > best) { best = L; ang = Math.atan2(b[1] - a[1], b[0] - a[0]); }
  }
  const c = Math.cos(ang), s = Math.sin(ang);
  let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
  for (const [x, z] of poly) { const a = x * c + z * s, b = -x * s + z * c; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); }
  a0 -= pad; a1 += pad; b0 -= pad; b1 += pad;
  const P = (a, b) => [a * c - b * s, a * s + b * c];
  return { corners: [P(a0, b0), P(a1, b0), P(a1, b1), P(a0, b1)], c, s, len: a1 - a0, wid: b1 - b0, mid: P((a0 + a1) / 2, (b0 + b1) / 2), ang };
}

export function buildKordon({ scene, facadeMats, displayMats, flag, box, cyl, put, palm, lamp, bench, textSign, Builder, colorOf, groundMat, grassMat, asphaltMat, stoneMat, roofMat, lampHeadMat, lowPower }) {
  const surfaces = new Map(), cars = [], solids = [], walkPaths = [];
  const batch = m => { if (!surfaces.has(m)) surfaces.set(m, new Builder()); return surfaces.get(m); };
  const coast = KORDON.coast;
  const land = [...coast, [END_U, 700], [START_U, 700]];
  const squares = KORDON.squares.map(s => s.p);
  const inSquare = (u, v) => squares.some(p => pip(u, v, p));
  // Yapılar yolun deniz tarafında kalsın (OSM'de Konak Pier'in ayak izi yolun ötesine taşıyor).
  const piers = KORDON.piers.map(p => {
    const us = p.p.map(q => q[0]), u0 = Math.min(...us), u1 = Math.max(...us);
    let vmax = Infinity;
    for (let u = u0; u <= u1; u += 3) vmax = Math.min(vmax, roadV(u) - 4.5 - 7);
    return { ...p, p: clipBelow(p.p, vmax) };
  });
  const decks = [];
  const pierPads = new Map();
  const nearPier = (u, v, r = 6) => piers.some(p => { const k = p.name + r; if (!pierPads.has(k)) pierPads.set(k, oriented(p.p, r).corners); return pip(u, v, pierPads.get(k)); });
  const solid = (u, v, r) => solids.push([u, v, r]);
  const onLand = (u, v) => pip(u, v, land);

  // ---------------------------------------------------------------- zemin ve rıhtım
  // Kıyıdan içeri, yolun ötesine kadar granit/kaldırım zemini (iç bloklar şimdilik düz).
  batch(stoneMat).flat(land.map(W), .062, colorOf(0xc9c2b6), 3);
  // Yolun arkasındaki yapıların tabanı.
  {
    const edge = KORDON.base.map(([u], i) => [u, KORDON.road[i] + 4.5 + 5.5]);
    batch(groundMat).flat([...edge, [END_U, 700], [START_U, 700]].map(W), .066, colorOf(0xd6d0c4), 6);
  }
  const plain = new T.MeshStandardMaterial({ vertexColors: true, roughness: .8 });
  const glass = new T.MeshStandardMaterial({ vertexColors: true, roughness: .12, metalness: .55 });
  for (let i = 0; i < coast.length - 1; i++) {
    const a = coast[i], b = coast[i + 1], du = b[0] - a[0], dv = b[1] - a[1], L = Math.hypot(du, dv);
    if (L < .05) continue;
    const ry = Math.atan2(-dv, du), nu = dv / L, nv = -du / L;     // içeri normali
    const mu = (a[0] + b[0]) / 2, mv = (a[1] + b[1]) / 2;
    box(0xa79c88, AX + mu - nu * .35, -1.05, AZ + mv - nv * .35, L + .3, 2.3, .9, ry);   // deniz duvarı
    box(0xd2c9b8, AX + mu + nu * .45, .1, AZ + mv + nv * .45, L + .2, .1, 1.1, ry);        // kıyı taşı
  }
  // Batı ucu: şimdilik burada biter, uçta da duvar olsun.
  { const v0 = coast.at(-1)[1]; box(0xa79c88, AX + END_U - .4, -1.05, AZ + (v0 + 700) / 2, .9, 2.3, 700 - v0); }

  // ---------------------------------------------------------------- yol
  const roadPts = KORDON.base.map((b, i) => [b[0], KORDON.road[i]]);
  const roadW = 9;
  batch(asphaltMat).ribbon(roadPts.map(W), roadW, .078, colorOf(0xffffff), 12);
  // Bordürler ve kaldırım çizgileri
  for (const off of [-1, 1]) batch(stoneMat).ribbon(roadPts.map(W), .3, .14, colorOf(0xcfc8bc), 3, 0, off * (roadW / 2 + .15));
  // Orta şerit kesik çizgisi ve yaya geçitleri
  for (let i = 0; i < roadPts.length - 1; i++) {
    const [u, v] = roadPts[i], [u2, v2] = roadPts[i + 1], ry = Math.atan2(-(v2 - v), u2 - u);
    if (i % 2 === 0) box(0xf1efe6, AX + (u + u2) / 2, .085, AZ + (v + v2) / 2, 3, .01, .14, ry);
    if (i % 42 === 20) for (let k = -3; k <= 3; k++) {
      const n = Math.hypot(u2 - u, v2 - v), tu = (u2 - u) / n, tv = (v2 - v) / n;
      box(0xf4f2ea, AX + u + tu * k * 1.1, .086, AZ + v + tv * k * 1.1, .55, .012, roadW - .6, ry);
    }
  }

  // ---------------------------------------------------------------- Kordon'un deniz tarafı
  const grassPolys = KORDON.grass;
  const inGrass = (u, v) => grassPolys.some(p => pip(u, v, p));
  for (const g of grassPolys) batch(grassMat).flat(g.map(W), .085, colorOf(0xffffff), 4);
  for (const s of KORDON.squares) batch(stoneMat).flat(s.p.map(W), .07, colorOf(s.name.startsWith('Gündoğdu') ? 0xd8cfbf : 0xd3c9b6), 2.5);
  for (const w of KORDON.walks) batch(stoneMat).ribbon(w.p.map(W), w.w, .081, colorOf(0xece6da), 3);
  // Çim parterler: gerçek çimlerin olmadığı yerlerde, bisiklet yolu ile yol arasında; 60 m'de bir yaya geçişi.
  const lawnSeg = [];
  for (let i = 0; i < KORDON.base.length - 1; i++) {
    const [u, b] = KORDON.base[i], r = KORDON.road[i];
    const a0 = b + 13, a1 = r - roadW / 2 - 4.2;
    const ok = a1 - a0 > 4 && i % 10 !== 9 && !inSquare(u, (a0 + a1) / 2) && !inGrass(u, (a0 + a1) / 2) && !nearPier(u, (a0 + a1) / 2, 4) && onLand(u, a0);
    lawnSeg.push(ok ? [a0, a1] : null);
  }
  for (let i = 0; i < lawnSeg.length - 1; i++) {
    if (!lawnSeg[i] || !lawnSeg[i + 1]) continue;
    const u = KORDON.base[i][0], u2 = KORDON.base[i + 1][0];
    batch(grassMat).flat([[u, lawnSeg[i][0]], [u2, lawnSeg[i + 1][0]], [u2, lawnSeg[i + 1][1]], [u, lawnSeg[i][1]]].map(W), .084, colorOf(0xffffff), 4);
    // Alçak çit taşı (parter kenarı)
    if (i % 2 === 0) box(0xcfc6b5, AX + (u + u2) / 2, .12, AZ + (lawnSeg[i][0] + lawnSeg[i + 1][0]) / 2, Math.abs(u2 - u) + .1, .12, .25, Math.atan2(-(lawnSeg[i + 1][0] - lawnSeg[i][0]), u2 - u));
  }
  // Bisiklet yolu: deniz yürüyüşünün hemen içinde.
  let run = [];
  const flushBike = () => { if (run.length > 2) batch(asphaltMat).ribbon(run.map(W), 2.5, .083, colorOf(0xb5584a), 6); run = []; };
  for (const [u, b] of KORDON.base) {
    const v = b + 10.2;
    if (onLand(u, v) && !inSquare(u, v) && !nearPier(u, v, 3) && v < roadV(u) - roadW / 2 - 3) run.push([u, v]); else flushBike();
  }
  flushBike();

  // Palmiyeler (gerçek ağaçlar + iki sıra), lambalar ve denize bakan banklar.
  const palms = KORDON.palms.map(p => [...p]);
  const free = (u, v, r) => onLand(u, v) && !inSquare(u, v) && !nearPier(u, v, 3) && !solids.some(([a, b, q]) => Math.hypot(a - u, b - v) < r + q);
  for (let i = 0; i < KORDON.base.length; i += 4) {
    const [u, b] = KORDON.base[i], r = KORDON.road[i];
    const rows = [b + 12.6, r - roadW / 2 - 3.2];
    rows.forEach((v, k) => {
      if (k === 1 && (i / 4) % 2) return;              // yol tarafı daha seyrek
      if (v > r - roadW / 2 - 2 || (k === 0 && v > r - roadW / 2 - 6)) return;
      if (!palms.some(([a, c]) => Math.hypot(a - u, c - v) < 7)) palms.push([u + (k ? 6 : 0), v]);
    });
  }
  for (const [u, v] of palms) {
    if (!free(u, v, .8)) continue;
    palm(AX + u, AZ + v, 8.5 + ((u * 7.3) % 3 + 3) % 3);
    solid(u, v, .45);
  }
  for (let i = 2; i < KORDON.base.length; i += 5) {
    const [u, b] = KORDON.base[i];
    if (free(u, b + 2.6, .5) && onLand(u, b + 1)) { lamp(AX + u, AZ + b + 2.6, 5.3); solid(u, b + 2.6, .25); }
    const bu = u - STEP * 2.5, bv = baseV(bu) + 4.6;
    if (i % 10 === 2 && free(bu, bv, 1.4) && onLand(bu, bv - 2)) { bench(AX + bu, AZ + bv, Math.PI, .07, false); solid(bu, bv, 1); }
  }
  // Yol kenarı lambaları (içeri kaldırım)
  for (let i = 0; i < roadPts.length; i += 6) {
    const [u, v] = roadPts[i], lv = v + roadW / 2 + 1;
    if (free(u, lv, .4)) { lamp(AX + u, AZ + lv, 7.5); solid(u, lv, .25); }
  }
  // Park etmiş arabalar: içeri kaldırım boyunca, yaya geçitlerinde boşluk.
  const colors = [0xf5f0de, 0x637683, 0x762b31, 0xc6c5be, 0x1f2a33, 0xa9b4b8];
  for (let i = 1; i < roadPts.length - 1; i += 2) {
    if (i % 42 > 16 && i % 42 < 24) continue;
    if ((i * 37) % 7 < 2) continue;
    const [u, v] = roadPts[i], [u2, v2] = roadPts[i + 1];
    const yaw = Math.atan2(-(v2 - v), u2 - u), n = Math.hypot(u2 - u, v2 - v), nu = (v2 - v) / n, nv = -(u2 - u) / n;
    const cu = u + nu * (roadW / 2 - 1.3), cv = v + nv * (roadW / 2 - 1.3);
    if (inSquare(cu, cv) || Math.abs(cu + 2035) < 6) continue;
    cars.push({ x: AX + cu, z: AZ + cv, yaw, color: colors[i % colors.length] });
    solid(cu, cv, 1.6);
  }

  // ---------------------------------------------------------------- anıtlar
  for (const m of KORDON.monuments) {
    const [u, v] = m.p, x = AX + u, z = AZ + v;
    if (m.kind === 'ataturk') {
      // Cumhuriyet Meydanı Atatürk Anıtı (1932): basamaklı kaide, yüksek gövde, atlı heykel denize bakar.
      box(0xcfc7b6, x, .3, z, 11, .6, 11); box(0xc4bba8, x, .75, z, 8, .3, 8);
      box(0xbdb39d, x, 4.1, z, 3.4, 6.4, 5.4); box(0xd2c9b6, x, 7.45, z, 3.9, .35, 5.9);
      const bronze = 0x3f3a2c, k = 1.6, Y = y => 7.62 + (y - 7.62) * k;
      const bz = (y, a, b, w, h, d, rx = 0) => box(bronze, x + a * k, Y(y), z + b * k, w * k, h * k, d * k, 0, rx);
      bz(8.9, 0, 0, 1.05, 1.15, 2.7);                    // at gövdesi
      bz(9.8, 0, -1.45, .55, 1.3, .6, -.55);             // boyun
      bz(10.3, 0, -1.95, .42, .45, .9, .25);             // baş
      for (const [a, b] of [[-.35, -1], [.35, -1], [-.35, 1], [.35, 1]]) bz(8.15, a, b, .2, 1.1, .2, b < 0 ? -.25 : .1);
      bz(9.95, 0, .15, .62, 1.15, .45);                  // binici
      put('sphere', bronze, x, Y(10.75), z + .1 * k, .2 * k, .24 * k, .2 * k);
      bz(9.2, 0, 1.6, .22, .9, .22, .7);                 // kuyruk      solid(u, v, 5.8);
    } else {
      box(0xd9d1c0, x, .5, z, 3, 1, 3);
      box(0xe2dbcc, x, 7, z, 1.3, 12, 1.3);
      put('cone', 0xe2dbcc, x, 13.7, z, .95, 1.5, .95, 0, Math.PI / 4);
      solid(u, v, 2);
    }
  }

  // ---------------------------------------------------------------- iskeleler
  function walls(poly, y0, y1, col, mat = plain) {
    // Builder.wall dış normali (-dz, dx): bu alan işaretinde saat yönünde dolaşmak gerekir.
    const p = area(poly) < 0 ? poly : [...poly].reverse();
    const b = batch(mat);
    for (let i = 0; i < p.length; i++) {
      const [ax, az] = W(p[i]), [bx, bz] = W(p[(i + 1) % p.length]);
      const L = Math.hypot(bx - ax, bz - az);
      b.wall(ax, az, bx, bz, y0, y1, 0, L / 4, 0, (y1 - y0) / 4, colorOf(col));
    }
  }
  function windows(poly, rows, col, every = 3.6, w = 1.5) {
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length], du = b[0] - a[0], dv = b[1] - a[1], L = Math.hypot(du, dv);
      if (L < 3) continue;
      const n = Math.floor(L / every), ry = Math.atan2(-dv, du);
      const sign = area(poly) > 0 ? 1 : -1, nu = sign * dv / L, nv = -sign * du / L;   // dış normal
      for (let k = 0; k < n; k++) {
        const t = (k + .5) / n, u = a[0] + du * t + nu * .06, v = a[1] + dv * t + nv * .06;
        for (const [y, h] of rows) box(col, AX + u, y, AZ + v, w, h, .08, ry);
      }
    }
  }
  // Tabela: yapının karaya bakan kenarının ortasında, karaya dönük.
  function sign(text, poly, y, w, h, bg, fg) {
    const o = oriented(poly, .2);
    let best = null;
    for (let i = 0; i < 4; i++) {
      const a = o.corners[i], b = o.corners[(i + 1) % 4], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (!best || m[1] > best[1]) best = m;
    }
    const nu = best[0] - o.mid[0], nv = best[1] - o.mid[1], L = Math.hypot(nu, nv) || 1;
    textSign(text, AX + best[0] + nu / L * .1, y, AZ + best[1] + nv / L * .1, w, h, Math.atan2(nu, nv), bg, fg);
  }
  for (const p of piers) {
    const poly = p.p;
    // Güverte: ayak izinin 4 m genişi ve karaya bağlanan rıhtım.
    const deck = oriented(poly, p.name === 'Konak Pier' ? 5 : 4);
    const c = deck.corners;
    const landward = [...c].sort((a, b) => b[1] - a[1]).slice(0, 2);
    const link = [landward[0], landward[1], [landward[1][0], baseV(landward[1][0]) + 3], [landward[0][0], baseV(landward[0][0]) + 3]];
    const linkPoly = area(link) > 0 ? link : [link[0], link[3], link[2], link[1]];
    for (const d of p.name === 'Konak Pier' ? [c] : [c, linkPoly]) {
      batch(stoneMat).flat(d.map(W), .1, colorOf(0xd9d0bf), 3);
      walls(d, -1.2, .1, 0xa79c88);
      decks.push(d);
    }
    if (p.name === 'Pasaport İskelesi') {
      buildPasaport({ scene, flag, o: oriented(poly), AX, AZ, box, put, textSign, batch, colorOf, roofMat, stoneMat, plain, solids, decks, walls });
    } else if (p.name === 'Konak Pier') {
      buildKonakPier({o: oriented(poly), AX, AZ, box, put, textSign, batch, colorOf, roofMat, plain, solids, flag, displayMats});
      continue; // Çarpışma sınırları giriş ve teraslarla birlikte kurulur.
    } else {
      // Konak Vapur İskelesi: beyaz, cam bantlı modern bina.
      walls(poly, .1, 1.2, 0xf1efe9);
      walls(poly, 1.2, 5.6, 0x6f93a3, glass);
      walls(poly, 5.6, 7.4, 0xf4f2ec);
      batch(plain).flat(poly.map(W), 7.4, colorOf(0xe9ebec), 6);
      sign('KONAK', poly, 6.5, 6, 1, '#ffffff', '#1b516b');
    }
    solids.push(['poly', poly]);
  }
  // Bergama Vapuru: Konak İskelesi'nin yanında kütüphaneye dönüştürülmüş eski şehir hattı vapuru.
  if (KORDON.ship) {
    const hull = KORDON.ship, o = oriented(hull);
    walls(hull, -.6, 1.6, 0x1d2328);
    walls(hull, 1.6, 2.5, 0xf2f2ee);
    batch(plain).flat(hull.map(W), 2.5, colorOf(0xb9a58a), 3);
    const shrink = (k) => hull.map(([u, v]) => [o.mid[0] + (u - o.mid[0]) * k, o.mid[1] + (v - o.mid[1]) * k]);
    const s1 = shrink(.74), s2 = shrink(.45);
    walls(s1, 2.5, 4.9, 0xf4f4f0); batch(plain).flat(s1.map(W), 4.9, colorOf(0xf0f0ec), 3);
    windows(s1, [[3.7, 1]], 0x253038, 2.2, 1.2);
    walls(s2, 4.9, 6.6, 0xf4f4f0); batch(plain).flat(s2.map(W), 6.6, colorOf(0xe8e8e4), 3);
    cyl(0xe6b422, AX + o.mid[0], 7.7, AZ + o.mid[1], .75, 2.2);
    cyl(0x1d2328, AX + o.mid[0], 9, AZ + o.mid[1], .78, .5);
    for (const k of [-1, 1]) {
      const nu = -o.s * k, nv = o.c * k;
      textSign('BERGAMA', AX + o.mid[0] + nu * (o.wid / 2 + .06), 2.05, AZ + o.mid[1] + nv * (o.wid / 2 + .06), 6, .8, Math.atan2(nu, nv), '#f2f2ee', '#1d2328');
    }
  }
  // İzmir Dalgakıranı (açıkta): taş blok seddi, uçlarda fener.
  for (const bw of KORDON.breakwaters) {
    for (let i = 0; i < bw.length - 1; i++) {
      const a = bw[i], b = bw[i + 1], du = b[0] - a[0], dv = b[1] - a[1], L = Math.hypot(du, dv);
      box(0x8f887b, AX + (a[0] + b[0]) / 2, .1, AZ + (a[1] + b[1]) / 2, L + 4, 3, 7, Math.atan2(-dv, du));
      box(0x9d9689, AX + (a[0] + b[0]) / 2, 1.75, AZ + (a[1] + b[1]) / 2, L + 3, .3, 4, Math.atan2(-dv, du));
    }
    for (const [end, col] of [[bw[0], 0xc8312b], [bw.at(-1), 0x2e8b47]]) {
      cyl(0xf2f0ea, AX + end[0], 3.8, AZ + end[1], .6, 3.8); cyl(col, AX + end[0], 6.1, AZ + end[1], .5, 1);
      put('sphere', 0xfff3d6, AX + end[0], 6.8, AZ + end[1], .35, .35, .35, 0, 0, 0, lampHeadMat);
    }
  }

  // ---------------------------------------------------------------- yürüyüş ve yükseklik
  buildPasaportBlocks({AX,AZ,box,textSign,roadV,batch,plain,facadeMats,displayMats,colorOf,solids});
  const walkLimit = u => roadV(u) + (u > -2140 && u < -1000 ? 17 : roadW / 2 + 9);
  const polySolids = solids.filter(s => s[0] === 'poly').map(s => s[1]);
  const circles = solids.filter(s => s[0] !== 'poly');
  function onDeck(u, v) { return decks.some(d => pip(u, v, d)); }
  function canWalk(x, z) {
    const u = x - AX, v = z - AZ;
    if (u > START_U + 1 || u < END_U || v < -420 || v > 400) return false;
    const ok = (onLand(u, v) && (v < walkLimit(u) || inSquare(u, v))) || onDeck(u, v);
    if (!ok) return false;
    if (polySolids.some(p => pip(u, v, p))) return false;
    for (const [a, b, r] of circles) if (Math.abs(a - u) < r + .3 && Math.hypot(a - u, b - v) < r + .3) return false;
    return true;
  }
  function isLand(x, z) {
    const u = x - AX, v = z - AZ;
    if (u > START_U + 1 || u < END_U || v < -420) return false;
    return onLand(u, v) || onDeck(u, v);
  }
  function height(x, z) {
    const u = x - AX, v = z - AZ;
    if (u > START_U + 1 || u < END_U || v < -420 || v > 700) return null;
    return onDeck(u, v) ? .12 : onLand(u, v) ? .08 : null;
  }
  // Kıyıya en yakın nokta (balık tutma ve midye tezgâhı için).
  function shore(x, z) {
    let best = { d: Infinity, x: 0, z: 0 };
    const u = x - AX, v = z - AZ;
    if (u > START_U + 60 || u < END_U - 60) return best;
    const edges = [coast, ...decks.map(d => [...d, d[0]])];
    for (const line of edges) for (let i = 0; i < line.length - 1; i++) {
      const [au, av] = line[i], [bu, bv] = line[i + 1], du = bu - au, dv = bv - av, L = du * du + dv * dv;
      if (Math.abs(au - u) > 80 && Math.abs(bu - u) > 80) continue;
      const t = L ? Math.max(0, Math.min(1, ((u - au) * du + (v - av) * dv) / L)) : 0;
      const pu = au + t * du, pv = av + t * dv, d = Math.hypot(u - pu, v - pv);
      if (d < best.d) best = { d, x: AX + pu, z: AZ + pv };
    }
    return best;
  }
  // Kalabalık için iki yürüyüş hattı: deniz kenarı ve yol tarafı kaldırımı (karada kalan parçalar).
  for (const off of [5.2, null]) {
    let path = [];
    const flush = () => { if (path.length > 8) walkPaths.push(path.map(W)); path = []; };
    for (const [u, b] of KORDON.base) {
      const v = off === null ? roadV(u) + roadW / 2 + 2.4 : b + off;
      if (onLand(u, v) && !nearPier(u, v, 2) && !inSquare(u, v)) path.push([u, v]); else flush();
    }
    flush();
  }

  for (const [m, b] of surfaces) b.mesh(m, { cast: false });
  return { cars, canWalk, isLand, height, shore, walkPaths, start: START_U, end: END_U };
}
