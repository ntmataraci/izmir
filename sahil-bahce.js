// Karşıyaka sahil parkının öğeleri: altıgen gölgelikli çocuk parkı, basamaklı çim tepecikler, bitki adalı
// süs havuzu, kırmızı tuğla döşeli otopark, lavanta ve çiçek yatakları. Referans: belediyenin kıyı
// fotoğrafları; yerleri boş çim alanlara göre seçilir, gerçek konumları birebir değildir.
import * as T from './vendor/three.module.min.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';

const h01 = n => { const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
//             tür, hedef x, z, en, boy
const ISTEK = [['parkyeri', -430, 440, 22, 13.5], ['havuz', -215, 262, 21, 5], ['cocuk', -235, 300, 21, 17], ['tepe', -330, 372, 19, 17], ['tepe', -300, 345, 19, 17],
  ['cocuk', 330, -45, 21, 17], ['havuz', 400, -100, 21, 5], ['tepe', 470, -200, 19, 17]];
const kabart = d => { const s = (a, b) => { const t = Math.max(0, Math.min(1, (a - d) / (a - b))); return t * t * (3 - 2 * t); }; return .46 * (s(1, .87) + s(.7, .57) + s(.4, .27)); };

// Ağaç, bank ve lambalar dikilmeden önce çağrılır; seçilen alanlar boş bırakılır.
export function parkPlaces({ areas, coast, pip, segDist, roadPaths, nearCarRoad, nearRail, insideBuilding, blockedSpot }) {
  const yollar = roadPaths.filter(p => /footway|path|pedestrian|service|steps|cycleway/.test(p.k)), liste = [];
  const yolda = (x, z, d) => yollar.some(p => { for (let i = 1; i < p.pts.length; i++) { const a = p.pts[i - 1], b = p.pts[i]; if (segDist(x, z, a[0], a[1], b[0], b[1]) < p.w / 2 + d) return true; } return false; });
  const kiyi = (x, z) => { let e = { d: 1e9 }; for (let i = 0; i < coast.length - 1; i++) { const [a, b] = coast[i], [c, f] = coast[i + 1], d = segDist(x, z, a, b, c, f); if (d < e.d) { const L = Math.hypot(c - a, f - b) || 1; e = { d, ux: (c - a) / L, uz: (f - b) / L }; } } return e; };
  const polis = areas.map(p => { const X = p.map(q => q[0]), Z = p.map(q => q[1]); return { p, b: [Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)] }; });
  for (const [tur, X, Z, w, d] of ISTEK) {
    const aday = [];
    for (const { p, b } of polis) for (let x = b[0]; x <= b[2]; x += 5) for (let z = b[1]; z <= b[3]; z += 5) {
      const m = Math.hypot(x - X, z - Z); if (m < (tur === 'parkyeri' ? 900 : 130) && Math.hypot(x + 107, z - 121) > 34 && pip(x, z, p)) aday.push([m, x, z, p]);
    }
    aday.sort((a, b) => a[0] - b[0]);
    for (const [, x, z, p] of aday) {
      const k = kiyi(x, z); if (k.d < 9 + d / 2 || k.d > 95) continue;
      const yer = { tur, x, z, ux: k.ux, uz: k.uz, w, d };
      if (liste.some(o => Math.hypot(o.x - x, o.z - z) < (o.w + w) / 2 + 3)) continue;
      let tamam = true;
      for (let s = -w / 2; s <= w / 2 + .01 && tamam; s += w / 6) for (let o = -d / 2; o <= d / 2 + .01; o += d / 4) {
        const a = x + k.ux * s - k.uz * o, c = z + k.uz * s + k.ux * o;
        if (!pip(a, c, p) || nearCarRoad(a, c, 1.5) || nearRail(a, c, 2.5) || insideBuilding(a, c, 1) || blockedSpot(a, c) || yolda(a, c, .7)) { tamam = false; break; }
      }
      if (tamam) { liste.push(yer); break; }
    }
  }
  const yerel = (k, x, z) => { const a = x - k.x, b = z - k.z; return [a * k.ux + b * k.uz, -a * k.uz + b * k.ux]; };
  const kutu = [], daire = [];
  return {
    liste, yerel, yolda, kutu, daire,
    icinde: (x, z, pay = 1.2) => liste.some(k => { if (Math.abs(x - k.x) > 24 || Math.abs(z - k.z) > 24) return false; const [s, o] = yerel(k, x, z); return Math.abs(s) < k.w / 2 + pay && Math.abs(o) < k.d / 2 + pay; }),
    blocked(x, z) {
      for (const [a, b, r] of daire) if (Math.abs(a - x) < r && Math.abs(b - z) < r && Math.hypot(a - x, b - z) < r) return true;
      for (const [k, s, o, w, d] of kutu) { if (Math.abs(x - k.x) > 24 || Math.abs(z - k.z) > 24) continue; const [a, b] = yerel(k, x, z); if (Math.abs(a - s) < w / 2 + .25 && Math.abs(b - o) < d / 2 + .25) return true; }
      return false;
    },
    height(x, z) {
      for (const k of liste) { if (k.tur !== 'tepe' || Math.abs(x - k.x) > 14 || Math.abs(z - k.z) > 14) continue; const [s, o] = yerel(k, x, z), d = Math.hypot(s / (k.w / 2), o / (k.d / 2)); if (d < 1) return kabart(d) + .03; }
      return null;
    }
  };
}

function doku(n, ciz, tekrar) { const c = document.createElement('canvas'); c.width = c.height = n; ciz(c.getContext('2d'), n); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; if (tekrar) t.wrapS = t.wrapT = T.RepeatWrapping; return t; }
// Çiçekli çalı: ince dallar, uçlarda renkli başaklar
const cicekDokusu = (tohum, renkler) => doku(256, (g, n) => {
  let i = tohum; const r = () => h01(i++);
  for (let k = 0; k < 150; k++) {
    const x0 = n * (.3 + r() * .4), a = (r() - .5) * 1.9, l = n * (.4 + r() * .52), x1 = Math.max(6, Math.min(n - 6, x0 + Math.sin(a) * l * .8)), y1 = n - Math.cos(a) * l;
    g.strokeStyle = `hsl(${80 + r() * 25},${22 + r() * 14}%,${22 + r() * 20}%)`; g.lineWidth = 1.5 + r() * 1.8; g.beginPath(); g.moveTo(x0, n); g.quadraticCurveTo(x0, n - l * .5, x1, y1); g.stroke();
    for (let j = 0; j < 5; j++) { g.beginPath(); g.ellipse(x0 + (x1 - x0) * r(), n - (n - y1) * (.15 + r() * .75), 2 + r() * 3, 6 + r() * 8, r() * 3, 0, 6.3); g.fillStyle = g.strokeStyle; g.fill(); }
    if (r() < .62) for (let j = 0; j < 7; j++) { g.fillStyle = renkler[Math.floor(r() * renkler.length)]; g.beginPath(); g.ellipse(x1 + (r() - .5) * 6, y1 + j * 3.6, 2.6, 2.4, 0, 0, 6.3); g.fill(); }
  }
});

export function buildPark({ scene, park, put, box, cyl, branches, grassMat, parkedCars, lowPower, areas, coastDist, pip, planted, blockedSpot, nearCarRoad, nearRail, insideBuilding }) {
  const parca = [], c = new T.Color(), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler();
  const ekle = (k, geo, renk, s, y, o, ry = 0, rx = 0, rz = 0) => { // yerel koordinatlı, köşe renkli parça
    const g = geo.index ? geo.toNonIndexed() : geo.clone(), n = g.attributes.position.count, col = new Float32Array(n * 3); c.setHex(renk); for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new T.BufferAttribute(col, 3)); g.deleteAttribute('uv');
    g.applyMatrix4(M.compose(new T.Vector3(k.x + k.ux * s - k.uz * o, y, k.z + k.uz * s + k.ux * o), Q.setFromEuler(E.set(rx, Math.atan2(-k.uz, k.ux) + ry, rz, 'YXZ')), new T.Vector3(1, 1, 1))); parca.push(g);
  };
  const B = (w, h, d) => new T.BoxGeometry(w, h, d), C = (a, b, h, n = 10) => new T.CylinderGeometry(a, b, h, n);
  const cubuk = (k, renk, a, b, r) => { const p = new T.Vector3(...a), q = new T.Vector3(...b), l = p.distanceTo(q), g = C(r, r, l, 6); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), q.clone().sub(p).normalize())); ekle(k, g, renk, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); };
  const lavanta = [cicekDokusu(3, ['#8d78c4', '#7a63b5', '#a493d6']), cicekDokusu(41, ['#d7688f', '#c94f7c', '#e694ae']), cicekDokusu(97, ['#e5bf4c', '#f0d27a', '#d99b3a'])].map(map => new T.MeshStandardMaterial({ map, alphaTest: .4, side: T.DoubleSide, roughness: 1 }));
  const cali = (x, z, r, i) => { const m = i % 3 === 2 ? branches : lavanta[i % 3 + (i % 5 === 0 ? 1 : 0)], h = .62 + r * .35; for (let j = 0; j < 2; j++) put('branch', 0xffffff, x, .06 + h / 2, z, 1 + r * .5, h, 1, 0, r * 6 + j * 1.5, 0, m); };
  const tugla = doku(512, (g, n) => { g.fillStyle = '#8f7a70'; g.fillRect(0, 0, n, n); for (let y = 0; y < 16; y++) for (let x = -1; x < 8; x++) { const r = h01(x * 7 + y * 13); g.fillStyle = `hsl(${8 + r * 9},${24 + r * 12}%,${41 + h01(x + y * 31) * 11}%)`; g.fillRect((x + (y % 2) / 2) * 64 + 1.5, y * 32 + 1.5, 61, 29); } }, true);

  for (const k of park.liste) {
    const at = (s, o) => [k.x + k.ux * s - k.uz * o, k.z + k.uz * s + k.ux * o];
    const duz = (geo, mat, y) => { geo.rotateX(-Math.PI / 2); geo.rotateY(Math.atan2(-k.uz, k.ux)); geo.translate(k.x, y, k.z); const m = new T.Mesh(geo, mat); m.receiveShadow = true; scene.add(m); return m; };
    if (k.tur === 'tepe') {
      const g = new T.CircleGeometry(1, 56, 0, Math.PI * 2), R = lowPower ? 14 : 30, A = 56, P = [], U = [], K = [], I = [];
      g.dispose();
      for (let i = 0; i <= R; i++) for (let j = 0; j <= A; j++) { const d = i / R, a = j / A * Math.PI * 2, [x, z] = at(Math.cos(a) * d * k.w / 2, Math.sin(a) * d * k.d / 2); P.push(x, kabart(d) + .034, z); U.push(x / 4, -z / 4); K.push(1, 1, 1); if (i < R && j < A) { const n = i * (A + 1) + j; I.push(n, n + A + 1, n + 1, n + 1, n + A + 1, n + A + 2); } }
      const m = new T.BufferGeometry(); m.setAttribute('position', new T.Float32BufferAttribute(P, 3)); m.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); m.setAttribute('color', new T.Float32BufferAttribute(K, 3)); m.setIndex(I); m.computeVertexNormals();
      if (m.attributes.normal.getY(A * 9) < 0) { for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; m.setIndex(I); m.computeVertexNormals(); }
      const o = new T.Mesh(m, grassMat); o.castShadow = o.receiveShadow = true; o.name = 'Çim tepecik'; scene.add(o);
    } else if (k.tur === 'havuz') {
      const w = k.w - 1, d = k.d - .8, tas = 0xaeaaa0;
      for (const o of [-d / 2, d / 2]) ekle(k, B(w + .5, .46, .5), tas, 0, .23, o); for (const s of [-w / 2, w / 2]) ekle(k, B(.5, .46, d), tas, s, .23, 0);
      ekle(k, B(w, .05, d), 0x39443f, 0, .06, 0);
      const su = duz(new T.PlaneGeometry(w - .4, d - .4), new T.MeshStandardMaterial({ color: 0x2c4a4c, roughness: .07, metalness: .25, transparent: true, opacity: .88 }), .34); su.name = 'Süs havuzu';
      for (const s of [-w * .32, 0, w * .32]) { ekle(k, B(3.4, .42, 1.3), 0x8d897f, s, .24, 0); ekle(k, B(3.2, .05, 1.1), 0x54483a, s, .46, 0); for (let i = 0; i < 5; i++) { const [x, z] = at(s - 1.3 + i * .65, (i % 2 - .5) * .4); put('branch', 0xffffff, x, .78, z, .95, .75, 1, 0, i * 1.3, 0, i % 2 ? lavanta[0] : branches); put('branch', 0xffffff, x, .78, z, .95, .75, 1, 0, i * 1.3 + 1.5, 0, i % 2 ? lavanta[0] : branches); } }
      park.kutu.push([k, 0, 0, w + .5, d + .5]);
    } else if (k.tur === 'parkyeri') {
      const g = new T.PlaneGeometry(k.w, k.d), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * k.w / 2, u.getY(i) * k.d / 2); duz(g, new T.MeshStandardMaterial({ map: tugla, roughness: .95 }), .055);
      for (const o of [-k.d / 2, k.d / 2]) ekle(k, B(k.w + .3, .16, .18), 0xa7a399, 0, .08, o); for (const s of [-k.w / 2, k.w / 2]) ekle(k, B(.18, .16, k.d), 0xa7a399, s, .08, 0);
      const renk = [0xf4f4f2, 0x91979d, 0x2b333c, 0xc5cccf, 0x9c2b26, 0x163654];
      for (const y of [-1, 1]) for (let i = 0, n = Math.floor((k.w - 1) / 2.7); i <= n; i++) {
        const s = (i - n / 2) * 2.7; ekle(k, B(.1, .012, 4.6), 0xe4e1d8, s, .064, y * (k.d / 2 - 2.5));
        if (i < n && h01(i * 3 + y * 5 + k.x) < .6) { const [x, z] = at(s + 1.35, y * (k.d / 2 - 2.6)); parkedCars.push({ x, z, color: renk[(i * 5 + y + 7) % 6], yaw: Math.atan2(-k.uz, k.ux) + (y > 0 ? 0 : Math.PI) }); park.kutu.push([k, s + 1.35, y * (k.d / 2 - 2.6), 1.9, 4.4]); }
      }
    } else if (k.tur === 'cocuk') {
      const zemin = new T.CylinderGeometry(1, 1, .05, 48); zemin.scale(k.w / 2, 1, k.d / 2); ekle(k, zemin, 0xc3aa88, 0, .045, 0);
      const kenar = new T.TorusGeometry(1, .012, 6, 64); kenar.rotateX(Math.PI / 2); kenar.scale(k.w / 2, 6, k.d / 2); ekle(k, kenar, 0xa9a59b, 0, .05, 0);
      const celik = 0x4b5054, kule = [[-5.2, -1.2, 0x2e9e5b], [.4, 1.9, 0x2a78b8], [5.4, -1.4, 0x2e9e5b]];
      for (const [s, o, renk] of kule) {
        for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, u = s + Math.cos(a) * 1.35, v = o + Math.sin(a) * 1.35, a2 = a + Math.PI / 3, u2 = s + Math.cos(a2) * 1.35, v2 = o + Math.sin(a2) * 1.35; ekle(k, C(.055, .055, 3.1, 8), celik, u, 1.55, v); if (i !== 1 && i !== 4) for (const y of [1.55, 1.85, 2.1]) cubuk(k, renk, [u, y, v], [u2, y, v2], .024); }
        ekle(k, C(1.36, 1.36, .1, 6), 0x8a6a4a, s, 1.2, o, Math.PI / 6);
        ekle(k, C(.05, 1.95, .75, 6), renk, s, 3.4, o, Math.PI / 6); ekle(k, C(1.97, 1.97, .1, 6), 0xf0f0ea, s, 3.0, o, Math.PI / 6);
        const [x, z] = at(s, o); park.daire.push([x, z, 1.6]);
      }
      for (const [a, b] of [[0, 1], [1, 2]]) { const p = kule[a], q = kule[b], L = Math.hypot(q[0] - p[0], q[1] - p[1]), x = (q[0] - p[0]) / L, z = (q[1] - p[1]) / L; for (let j = -2; j <= 2; j++) cubuk(k, 0xb4453a, [p[0] + x * 1.35 - z * j * .22, 1.24, p[1] + z * 1.35 + x * j * .22], [q[0] - x * 1.35 - z * j * .22, 1.24, q[1] - z * 1.35 + x * j * .22], .022); for (let i = 1; i < 8; i++) { const t = 1.35 + (L - 2.7) * i / 8, X = p[0] + x * t, Z = p[1] + z * t; cubuk(k, 0xb4453a, [X - z * .45, 1.24, Z + x * .45], [X + z * .45, 1.24, Z - x * .45], .02); } }
      // kaydırak, salıncak
      { const kay = B(.62, .05, 3.0); ekle(k, kay, 0xc7ccd0, .4, .72, 4.45, 0, .37); for (const e of [-.33, .33]) ekle(k, B(.05, .2, 3.0), 0xd9a32c, .4 + e, .8, 4.45, 0, .37); }
      { const s = -4.6, o = 4.6; for (const e of [-1.7, 1.7]) for (const q of [-.7, .7]) cubuk(k, celik, [s + e, .05, o + q], [s + e, 2.3, o], .045); cubuk(k, celik, [s - 1.7, 2.3, o], [s + 1.7, 2.3, o], .05); for (const e of [-.75, .75]) { for (const q of [-.2, .2]) cubuk(k, 0x8d9296, [s + e + q, .55, o], [s + e + q, 2.3, o], .012); ekle(k, B(.5, .05, .24), 0x27292b, s + e, .53, o); } park.kutu.push([k, s, o, 3.4, .7]); }
    }
  }
  if (parca.length) { const m = new T.Mesh(mergeGeometries(parca), new T.MeshStandardMaterial({ vertexColors: true, roughness: .72 })); m.castShadow = m.receiveShadow = true; m.name = 'Sahil parkı öğeleri'; scene.add(m); }

  // ---- geniş çimlerde çiçekli, çalılı bitki adaları
  let ada = 0; const gorulen = [];
  for (const p of areas) {
    const X = p.map(q => q[0]), Z = p.map(q => q[1]);
    for (let gx = Math.min(...X); gx < Math.max(...X); gx += 6) for (let gz = Math.min(...Z); gz < Math.max(...Z); gz += 6) {
      const r = h01(gx * 1.7 + gz * .31), x = gx + r * 5, z = gz + h01(gz * 2.1 + gx) * 5, rx = 1.6 + r * 1.3, rz = 1 + h01(x) * .7;
      if (Math.hypot(x, z) > 1100 || !pip(x, z, p) || gorulen.some(([a, b]) => Math.hypot(a - x, b - z) < 17)) continue;
      const kd = coastDist(x, z); if (kd < 10 || kd > 85) continue;
      const yaw = r * 3.1, cs = Math.cos(yaw), sn = Math.sin(yaw);
      if ([0, 1, 2, 3, 4, 5].some(j => !pip(x + Math.cos(j * 1.05) * rx * 1.3, z + Math.sin(j * 1.05) * rx * 1.3, p)) || park.yolda(x, z, rx + .5) || park.icinde(x, z, rx + 1) || blockedSpot(x, z) || nearCarRoad(x, z, 4) || nearRail(x, z, 4.5) || insideBuilding(x, z, 3) || planted.some(([a, b]) => Math.hypot(a - x, b - z) < rx + .7) || Math.hypot(x + 107, z - 121) < 24) continue;
      gorulen.push([x, z]); ada++;
      put('disk', 0x5d4d3b, x, .055, z, rx, .05, rz, 0, yaw); put('disk', 0xaaa69c, x, .048, z, rx + .12, .05, rz + .12, 0, yaw);
      const n = lowPower ? 5 : 8; for (let i = 0; i < n; i++) { const a = i * 2.4, q = Math.sqrt((i + .4) / n) * .86, u = Math.cos(a) * q * rx, v = Math.sin(a) * q * rz; cali(x + u * cs + v * sn, z - u * sn + v * cs, h01(i + x), ada + (i % 4 === 0 ? 2 : 0)); }
    }
  }
  return { ada, yerler: park.liste.map(k => k.tur + ' ' + Math.round(k.x) + ',' + Math.round(k.z)), cicek: lavanta };
}

// Küre taçların yerine: aynı ölçülerle çizilen, yaprak kümelerinden oluşan top.
export function leafBall() {
  const g = [], ic = new T.IcosahedronGeometry(.78, 1); ic.deleteAttribute('uv'); g.push(ic.index ? ic.toNonIndexed() : ic);
  const n = 96, up = new T.Vector3(0, 0, 1), v = new T.Vector3(), P = [], N = [];
  for (let i = 0; i < n; i++) {
    const y = 1 - 2 * (i + .5) / n, r = Math.sqrt(1 - y * y), a = i * 2.39996; v.set(Math.cos(a) * r, y, Math.sin(a) * r);
    const q = new T.Quaternion().setFromUnitVectors(up, v.clone().add(new T.Vector3(h01(i) - .5, h01(i + 7) - .5, h01(i + 13) - .5).multiplyScalar(1.5)).normalize()).multiply(new T.Quaternion().setFromAxisAngle(up, h01(i + 3) * 6.3)), s = .2 + h01(i + 5) * .11, R = .84 + h01(i + 9) * .2;
    const k = [[-s * .55, 0], [0, -s], [s * .55, 0], [0, s]].map(([x, z]) => new T.Vector3(x, z, 0).applyQuaternion(q).addScaledVector(v, R));
    for (const t of [[0, 1, 2], [0, 2, 3], [0, 2, 1], [0, 3, 2]]) for (const j of t) { P.push(k[j].x, k[j].y, k[j].z); N.push(v.x, v.y, v.z); }
  }
  const y = new T.BufferGeometry(); y.setAttribute('position', new T.Float32BufferAttribute(P, 3)); y.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.push(y);
  const o = mergeGeometries(g); o.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(o.attributes.position.count * 2), 2)); return o;
}
