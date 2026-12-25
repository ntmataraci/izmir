// Karşıyaka sahilinde kıyıya eklenen yapılar: denize inen beton basamaklar, ahşap-çelik seyir iskelesi,
// Yalı Bulvarı boyunca palmiye sırası, dip çizgisindeki yosun. Referans: İzmir Büyükşehir Belediyesi'nin
// 1. Etap kıyı düzenlemesi fotoğrafları. Yerler ve ölçüler göz kararıdır, saha ölçümü değildir.
import * as T from './vendor/three.module.min.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';

// Kıyı doğrultusu üzerinde: [yaklaşık x, z, tür, genişlik]
const YERLER = [[-425, 467, 'basamak', 26], [-300, 379, 'basamak', 30], [-176, 262, 'iskele', 5], [92, -21, 'basamak', 28], [236, -23, 'iskele', 5]];
const BASAMAK = [[1.5, -.12], [3.0, -.3], [4.9, -.5]]; // [denize doğru bitiş, üst yüz yüksekliği]
const BOY = 23, GUVERTE = .42;

export function shorePlaces(coast) {
  const liste = [];
  for (const [X, Z, tur, w] of YERLER) {
    let en = null;
    for (let i = 0; i < coast.length - 1; i++) {
      const [ax, az] = coast[i], [bx, bz] = coast[i + 1], L = Math.hypot(bx - ax, bz - az); if (L < w + 3) continue;
      const ux = (bx - ax) / L, uz = (bz - az) / L, s = Math.max(w / 2 + 1, Math.min(L - w / 2 - 1, (X - ax) * ux + (Z - az) * uz)), x = ax + ux * s, z = az + uz * s, d = Math.hypot(x - X, z - Z);
      if (d < 25 && (!en || d < en.d)) en = { d, x, z, ux, uz, tur, w };
    }
    if (en) liste.push(en);
  }
  const yerel = (k, x, z) => { const a = x - k.x, b = z - k.z; return [a * k.ux + b * k.uz, -a * k.uz + b * k.ux]; }; // [kıyı boyu, denize doğru]
  const bul = (x, z) => { for (const k of liste) { if (Math.abs(x - k.x) > 40 || Math.abs(z - k.z) > 40) continue; const [s, o] = yerel(k, x, z); if (o > -1.3 && Math.abs(s) < k.w / 2 + .3) return [k, s, o]; } return null; };
  return {
    liste, yerel,
    // Kıyı duvarı bu açıklıklarda örülmez.
    acik: (x, z, pay = .8) => liste.some(k => { const [s, o] = yerel(k, x, z); return Math.abs(s) < k.w / 2 + pay && Math.abs(o) < 3; }),
    canWalk(x, z) {
      const b = bul(x, z); if (!b) return null; const [k, s, o] = b; if (o < -.2) return null;
      return Math.abs(s) < k.w / 2 - .35 && o < (k.tur === 'iskele' ? BOY - .45 : BASAMAK[1][0] - .25);
    },
    height(x, z) {
      const b = bul(x, z); if (!b) return null; const [k, s, o] = b; if (Math.abs(s) > k.w / 2) return null;
      if (k.tur === 'iskele') return o < -1.2 || o > BOY ? null : Math.max(.06, Math.min(GUVERTE, .06 + (o + 1.2) / 2.4 * (GUVERTE - .06)));
      return o < 0 || o > 3 ? null : o < BASAMAK[0][0] ? BASAMAK[0][1] : BASAMAK[1][1];
    }
  };
}

function betonDokusu() { // kalıp izi, su lekesi ve dökülme
  const n = 512, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); let t = 71; const r = () => (t = (t * 16807) % 2147483647) / 2147483647;
  g.fillStyle = '#c9c6be'; g.fillRect(0, 0, n, n);
  for (let i = 0; i < 90; i++) { const x = r() * n, y = r() * n, w = 20 + r() * 110, f = g.createRadialGradient(x, y, 0, x, y, w), k = r() < .55 ? '70,66,56' : '240,238,230'; f.addColorStop(0, `rgba(${k},${.05 + r() * .1})`); f.addColorStop(1, `rgba(${k},0)`); g.fillStyle = f; g.fillRect(x - w, y - w, w * 2, w * 2); }
  for (let i = 0; i < 46; i++) { g.fillStyle = `rgba(62,56,44,${.04 + r() * .09})`; g.fillRect(r() * n, r() * n * .5, 2 + r() * 7, 60 + r() * 240); }
  for (let i = 0; i < 2600; i++) { g.fillStyle = r() < .5 ? 'rgba(50,48,42,.16)' : 'rgba(255,255,250,.16)'; g.fillRect(r() * n, r() * n, 1 + r() * 2, 1 + r() * 2); }
  g.fillStyle = 'rgba(60,57,50,.35)'; g.fillRect(0, 0, 2, n); g.fillRect(0, n - 2, n, 2);
  const x = new T.CanvasTexture(c); x.wrapS = x.wrapT = T.RepeatWrapping; x.colorSpace = T.SRGBColorSpace; x.anisotropy = 8; return x;
}

export function buildShorePlaces({ scene, places, coast, Builder, colorOf, box, cyl }) {
  const beton = new T.MeshStandardMaterial({ map: betonDokusu(), roughness: .93 }), parca = [];
  // UV metre cinsinden: her yüz aynı doku ölçeğini kullanır.
  const blok = (k, s, y, o, w, h, d) => {
    const g = new T.BoxGeometry(w, h, d), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
    for (let i = 0; i < P.count; i++) { const a = P.getX(i) + s, b = P.getY(i) + y, c = P.getZ(i) + o; Math.abs(N.getY(i)) > .5 ? U.setXY(i, a / 4, c / 4) : Math.abs(N.getX(i)) > .5 ? U.setXY(i, c / 4, b / 4) : U.setXY(i, a / 4, b / 4); }
    g.rotateY(Math.atan2(-k.uz, k.ux)); g.translate(k.x + k.ux * s - k.uz * o, y, k.z + k.uz * s + k.ux * o); parca.push(g);
  };
  const ip = 0x3f4346, ahsap = [0x8b6f52, 0x7d6248, 0x957a5c, 0x86694c];
  for (const k of places.liste) {
    const ry = Math.atan2(-k.uz, k.ux), at = (s, o) => [k.x + k.ux * s - k.uz * o, k.z + k.uz * s + k.ux * o], b = (c, s, y, o, w, h, d) => { const [x, z] = at(s, o); box(c, x, y, z, w, h, d, ry); };
    if (k.tur === 'basamak') {
      let o0 = -.05;
      for (const [o1, y] of BASAMAK) { blok(k, 0, y - .7, (o0 + o1) / 2, k.w, 1.4, o1 - o0); o0 = o1; }
      b(0x4f5a37, 0, -.499, 4.2, k.w - .02, .012, 1.36); b(0x465131, 0, -.6, 4.91, k.w, .3, .03); // ıslak, yosunlu alt basamak
      for (const s of [-1, 1]) blok(k, s * (k.w / 2 + .2), -.35, 2.3, .4, 1.55, 5.3);
      for (const [s, w] of [[-k.w * .28, 5.5], [k.w * .3, 4]]) { blok(k, s, .03, .75, w, .34, .5); b(0x8a6a4a, s, .225, .75, w - .3, .05, .46); }
      continue;
    }
    // seyir iskelesi: çelik kazık ve kirişler üzerinde ahşap döşeme
    for (let o = -1.1, i = 0; o < BOY; o += .3, i++) b(ahsap[(i * 7 + (i >> 2)) % 4], 0, places.height(...at(0, o)) - .035, o + .14, k.w, .07, .27);
    for (const s of [-1.9, 1.9]) b(0x5a6266, s, .22, BOY / 2, .18, .3, BOY);
    for (let o = 1.5; o < BOY; o += 4.2) {
      b(0x5a6266, 0, .16, o, k.w - .1, .2, .2);
      for (const s of [-1.9, 1.9]) { const [x, z] = at(s, o); cyl(0x596064, x, -1.2, z, .17, 2.7); cyl(0x3d4630, x, -.62, z, .185, .5); }
    }
    const direk = (s, o) => b(ip, s, GUVERTE + .55, o, .06, 1.1, .06);
    for (const s of [-k.w / 2 + .06, k.w / 2 - .06]) {
      for (let o = 1.4; o <= BOY - .05; o += 1.8) direk(s, o);
      for (const y of [.25, .45, .65, .85]) b(0x747b7e, s, GUVERTE + y, BOY / 2 + .65, .022, .022, BOY - 1.4);
      b(0x7d6248, s, GUVERTE + 1.12, BOY / 2 + .65, .13, .05, BOY - 1.2);
    }
    for (let s = -k.w / 2 + .06; s <= k.w / 2; s += (k.w - .12) / 3) direk(s, BOY - .06);
    for (const y of [.25, .45, .65, .85]) b(0x747b7e, 0, GUVERTE + y, BOY - .06, k.w, .022, .022);
    b(0x7d6248, 0, GUVERTE + 1.12, BOY - .06, k.w, .05, .13);
  }
  if (parca.length) { const m = new T.Mesh(mergeGeometries(parca), beton); m.castShadow = m.receiveShadow = true; m.name = 'Kıyı basamakları'; scene.add(m); }
  return { basamak: places.liste.filter(k => k.tur === 'basamak').length, iskele: places.liste.filter(k => k.tur === 'iskele').length };
}
