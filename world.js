import {streetLighting} from './sokak-isiklari.js';
import {IZGU,END} from './izgu.js';
import {buildAlsancak,alsRoute,AX,AZ,MARKET,quay} from './alsancak.js';
import {buildKordon} from './kordon.js';
import {buildStand,atStand} from './boyaci.js';
import {alaybeyMap,addAlaybey} from './alaybey.js';
import {ulviMap,streetName} from './ulvi-plan.js';
import {buildSchoolYard} from './okul-bahce.js';
import {addCarsiCamii} from './carsi-camii.js';
import {isFoodFront,addFoodStreet} from './sokak1690.js';
import {createSquare} from './meydan.js';
import { createCrowd } from './yayalar.js';
import { createTraffic } from './trafik.js';
import { createKids } from './cocuklar.js';
import { createCrossing, point as crossingPoint } from './gecit.js';
import { createBookstore, bookFront } from './kitabevi.js';
import { inBazaar, planShops } from './carsi.js';
import { createShopInteriors } from './dukkan-ici.js';
import { createAnimals } from './hayvanlar.js';
import { createFacadeDecor } from './cephe-dekor.js';
import { addNeighborhood, pavingTexture, neighborhoodStreet, foliage, leafMats } from './bahcelievler.js';
import { setSeason as setSeasonLooks } from './kiyafet.js';
import { addVendors, addPubStaff } from './npc.js';
import { addMusselCarts } from './midye.js';
import { createSeasonScene } from './mevsim.js';
import { addHorseMonument, addFoodStand } from './sokak-standi.js';
import { addFarShore } from './karsikiyi.js';
import { buildAsansor } from './asansor.js';
import { buildKonak } from './konak.js';
import { buildBostanli, AKSOY_COAST } from './bostanli.js';
import { addCourt, addCoastalCourts } from './basket.js';
import { addMonuments, amazonlar, anitIzi, anitMerkezi, insanHaklari } from './anitlar.js';
import { addSeasideTower } from './saat-kulesi.js';
import { createWaterfront } from './sahil.js';
import { createCoastalNightLife } from './sahil-canli.js';
import { cafeBlocked, cafeFootprint, cafeHeight, createCafe } from './bati-iskele.js';
import { addLandmarks, simgeIzi, elleSuslenen } from './simgeler.js';
import * as T from './vendor/three.module.min.js';
import rawMap from './data/karsiyaka_osm.js';
import {refineCamiArea} from './cami-plan.js';
import {hizala} from './hizala.js';
import {parkPlaces,buildPark} from './sahil-bahce.js';
import {shorePlaces,buildShorePlaces} from './sahil-parki.js';
import {dressSeafront,silhouette,graniteTexture,siluetSis,naturalGrass} from './sahil-dokusu.js';
import {bulvarla,paintBoulevard,layMedians,furnishMedians} from './bulvar.js';
import {layPavements,plantStreets,lantern,bunting} from './sokak-dokusu.js';
// Cepheler sokak çizgisine oturtulur (hizala.js); sonraki her şey düzeltilmiş haritayı kullanır.
const OSM=hizala(bulvarla(alaybeyMap(ulviMap(refineCamiArea(rawMap)))));

// Sahne birimi = metre. x doğu, z güney (kuzey -z), orijin Karşıyaka Vapur İskelesi girişi.
const BAY = 3.2, FLOOR = 3.0;

// Kırık taş: ikosahedronun köşeleri yönlerine göre itilir; yüzleri düz bırakılır.
function rockGeometry(){
  const g=new T.IcosahedronGeometry(1,2),p=g.attributes.position,v=new T.Vector3();
  for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i).normalize();
    const n=Math.sin(v.x*3.1+v.y*2.3)*.5+Math.sin(v.z*4.7-v.x*2.9+1.3)*.32+Math.sin(v.y*7.1+v.z*5.3)*.18;
    v.multiplyScalar(.93+.17*n);
    // Birkaç düz kırık yüzey.
    for(const [x,y,z,d] of [[.6,.5,.62,.80],[-.7,.42,.57,.78],[.1,.93,-.35,.76],[-.4,.3,-.86,.82]]){const k=v.x*x+v.y*y+v.z*z;if(k>d){v.x-=x*(k-d);v.y-=y*(k-d);v.z-=z*(k-d)}}
    p.setXYZ(i,v.x,v.y,v.z);
  }
  g.computeVertexNormals();return g;
}
export function createWorld({ lowPower = false, maxAnisotropy = 4, keepClear = [] } = {}) {
  let parkYeri=null; const dikili=[]; // sahil parkı öğeleri (sahil-bahce.js) ve dikilen ağaçlar
  const blockedSpot = (x, z) => !!parkYeri?.icinde(x,z) || keepClear.some(([cx, cz]) => Math.hypot(x - cx, z - cz) < 5) ||
    Math.hypot(x-anitMerkezi[0],z-anitMerkezi[1]) < 18 ||
    Math.hypot(x-insanHaklari[0],z-insanHaklari[1]) < 15 ||
    amazonlar.some(([cx,cz])=>Math.hypot(x-cx,z-cz)<2);
  const scene = new T.Scene();
  const materialCache = new Map(), batches = new Map();
  const animated = { boats: [], birds: [], flags: [], tram: null, walkers: null };
  let seed = 4827;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const pick = a => a[Math.floor(rnd() * a.length)];
  const hash = n => { const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
  const geo = { box: new T.BoxGeometry(1, 1, 1), cyl: new T.CylinderGeometry(1, 1, 1, 10), disk: new T.CylinderGeometry(1, 1, 1, 30), cone: new T.ConeGeometry(1, 1, 9), ico: new T.IcosahedronGeometry(1, 1), rock: rockGeometry(), sphere: new T.SphereGeometry(1, 10, 8) };
  const q = new T.Quaternion(), v = new T.Vector3(), s3 = new T.Vector3(), m = new T.Matrix4(), e = new T.Euler(0, 0, 0, 'YXZ');

  function mat(color, opts = {}) {
    const key = String(color) + JSON.stringify(opts);
    if (!materialCache.has(key)) materialCache.set(key, new T.MeshStandardMaterial({ color, roughness: .86, metalness: 0, ...opts }));
    return materialCache.get(key);
  }
  function put(type, color, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0, material) {
    const key = type + '|' + color + (material ? '|' + material.uuid : '');
    if (!batches.has(key)) batches.set(key, { type, material: material || mat(color), matrices: [] });
    v.set(x, y, z); s3.set(sx, sy, sz); q.setFromEuler(e.set(rx, ry, rz)); m.compose(v, q, s3);
    batches.get(key).matrices.push(m.clone());
  }
  const box = (c, x, y, z, w, h, d, ry = 0, rx = 0, material) => put('box', c, x, y, z, w, h, d, rx, ry, 0, material);
  const cyl = (c, x, y, z, r, h, material) => put('cyl', c, x, y, z, r, h, r, 0, 0, 0, material);

  // ---------------------------------------------------------------- geometri yardımcıları
  const P = f => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i], f[i + 1]]); return o; };
  function signedArea(p) { let a = 0; for (let i = 0; i < p.length; i++) { const [x1, z1] = p[i], [x2, z2] = p[(i + 1) % p.length]; a += x1 * z2 - x2 * z1; } return a / 2; }
  function pip(x, z, p) { let ins = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const xi = p[i][0], zi = p[i][1], xj = p[j][0], zj = p[j][1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) ins = !ins; } return ins; }
  function segDist(px, pz, ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz; let t = L ? ((px - ax) * dx + (pz - az) * dz) / L : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(px - ax - t * dx, pz - az - t * dz); }
  function centroid(p) { let x = 0, z = 0; for (const q of p) { x += q[0]; z += q[1]; } return [x / p.length, z / p.length]; }
  function bboxOf(p) { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const [x, z] of p) { a = Math.min(a, x); b = Math.min(b, z); c = Math.max(c, x); d = Math.max(d, z); } return [a, b, c, d]; }
  function triangulate(p) { try { return T.ShapeUtils.triangulateShape(p.map(([x, z]) => new T.Vector2(x, z)), []); } catch { return []; } }
  const colorOf = hex => new T.Color(hex);
  // Kordon kurulana kadar (yükseklik/yürüme sorguları erken gelebilir) boş davranır.
  let kordon = { canWalk: () => false, isLand: () => false, height: () => null, shore: () => ({ d: Infinity, x: 0, z: 0 }), cars: [], walkPaths: [] };
  // Karataş / Tarihi Asansör (taksiyle gelinen bölge); kurulana kadar boş davranır.
  let bostanli = { canWalk: () => null, height: () => null, isLand: () => false, shore: () => ({ d: Infinity, x: 0, z: 0 }), walkPaths: [], marks: {} };
  let konak = { canWalk: () => null, height: () => null, isLand: () => false, walkPaths: [] };
  let asansor = { canWalk: () => null, height: () => null, isLand: () => false, walkPaths: [], diners: [], musicLevel: () => 0, haze: () => 1, setViewer() {} };

  class Builder {
    constructor() { this.p = []; this.n = []; this.uv = []; this.c = []; this.i = []; }
    vert(x, y, z, nx, ny, nz, u, vv, col) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.uv.push(u, vv); this.c.push(col.r, col.g, col.b); return this.p.length / 3 - 1; }
    // Dış normal (-dz, dx) olan düşey dörtgen. a→b yönü poligonun saat tersi (üstten bakış) sırasıdır.
    wall(ax, az, bx, bz, y0, y1, u0, u1, v0, v1, col) {
      const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1, nx = -dz / L, nz = dx / L;
      const a = this.vert(ax, y0, az, nx, 0, nz, u0, v0, col), b = this.vert(bx, y0, bz, nx, 0, nz, u1, v0, col);
      const c = this.vert(bx, y1, bz, nx, 0, nz, u1, v1, col), d = this.vert(ax, y1, az, nx, 0, nz, u0, v1, col);
      this.i.push(a, b, c, a, c, d);
    }
    flat(poly, y, col, uvs = 4, down = false, tris = null) {
      tris = tris || triangulate(poly);
      const base = this.p.length / 3;
      for (const [x, z] of poly) this.vert(x, y, z, 0, down ? -1 : 1, 0, x / uvs, -z / uvs, col);
      for (const [a, b, c] of tris) {
        const A = poly[a], B = poly[b], C = poly[c];
        const ny = (B[1] - A[1]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[1] - A[1]);
        if ((ny > 0) === !down) this.i.push(base + a, base + b, base + c); else this.i.push(base + a, base + c, base + b);
      }
    }
    tri3(A, B, C, col, uvs) {
      // Serbest üçgen, normali yukarı bakacak şekilde
      const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], wx = C[0] - A[0], wy = C[1] - A[1], wz = C[2] - A[2];
      let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
      let flip = ny < 0; if (flip) { nx = -nx; ny = -ny; nz = -nz; }
      const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      const ax = Math.abs(nx) > Math.abs(nz);
      const uvf = p => ax ? [p[2] / uvs, p[1] / uvs * 1.6] : [p[0] / uvs, p[1] / uvs * 1.6];
      const ia = this.vert(...A, nx, ny, nz, ...uvf(A), col), ib = this.vert(...B, nx, ny, nz, ...uvf(B), col), ic = this.vert(...C, nx, ny, nz, ...uvf(C), col);
      if (flip) this.i.push(ia, ic, ib); else this.i.push(ia, ib, ic);
    }
    ribbon(pts, w, y, col, vLen, uTile = 0, offset = 0) {
      const n = pts.length; if (n < 2) return;
      const half = w / 2, base = this.p.length / 3; let sAcc = 0;
      for (let i = 0; i < n; i++) {
        const [x, z] = pts[i];
        if (i > 0) sAcc += Math.hypot(x - pts[i - 1][0], z - pts[i - 1][1]);
        let tx = 0, tz = 0;
        if (i > 0) { const dx = x - pts[i - 1][0], dz = z - pts[i - 1][1], l = Math.hypot(dx, dz) || 1; tx += dx / l; tz += dz / l; }
        if (i < n - 1) { const dx = pts[i + 1][0] - x, dz = pts[i + 1][1] - z, l = Math.hypot(dx, dz) || 1; tx += dx / l; tz += dz / l; }
        const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
        let ml = 1;
        if (i > 0 && i < n - 1) { const dx = x - pts[i - 1][0], dz = z - pts[i - 1][1], l = Math.hypot(dx, dz) || 1; ml = 1 / Math.max(.4, (-dz / l) * (-tz) + (dx / l) * tx); }
        const nx = -tz * ml, nz = tx * ml;
        const ox = x + nx * offset, oz = z + nz * offset;
        const u1 = uTile ? w / uTile : 1;
        this.vert(ox + nx * half, y, oz + nz * half, 0, 1, 0, 0, sAcc / vLen, col);
        this.vert(ox - nx * half, y, oz - nz * half, 0, 1, 0, u1, sAcc / vLen, col);
      }
      for (let i = 0; i < n - 1; i++) {
        const a = base + i * 2, b = a + 1, c = a + 3, d = a + 2;
        const pa = 3 * a, pb = 3 * b, pc = 3 * c, p = this.p;
        const ny = (p[pb + 2] - p[pa + 2]) * (p[pc] - p[pa]) - (p[pb] - p[pa]) * (p[pc + 2] - p[pa + 2]);
        if (ny > 0) this.i.push(a, b, c, a, c, d); else this.i.push(a, c, b, a, d, c);
      }
    }
    disc(x, z, r, y, col, uTile = 4, seg = 12) {
      const c0 = this.vert(x, y, z, 0, 1, 0, x / uTile, -z / uTile, col);
      for (let k = 0; k <= seg; k++) { const a = k / seg * Math.PI * 2; const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; this.vert(px, y, pz, 0, 1, 0, px / uTile, -pz / uTile, col); }
      for (let k = 0; k < seg; k++) this.i.push(c0, c0 + k + 2, c0 + k + 1);
    }
    mesh(material, { cast = true, receive = true } = {}) {
      if (!this.i.length) return null;
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2));
      g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
      g.setIndex(this.i); g.computeBoundingSphere();
      const mesh = new T.Mesh(g, material); mesh.castShadow = cast; mesh.receiveShadow = receive; scene.add(mesh);
      this.p = this.n = this.uv = this.c = this.i = null;
      return mesh;
    }
  }

  // ---------------------------------------------------------------- dokular (tamamı yerel, çizimle üretilir)
  let ts = 9127; const tr = () => { ts = (ts * 1664525 + 1013904223) >>> 0; return ts / 4294967296; };
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  function toTex(c, { srgb = true, repeat = true } = {}) { const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = maxAnisotropy; return t; }
  function grain(g, w, h, amt) { const img = g.getImageData(0, 0, w, h), d = img.data; for (let i = 0; i < d.length; i += 4) { const n = (tr() - .5) * amt; d[i] += n; d[i + 1] += n; d[i + 2] += n; } g.putImageData(img, 0, 0); }
  function glass(g, x, y, w, h, dark = 0) {
    const gr = g.createLinearGradient(x, y, x + w * .5, y + h);
    gr.addColorStop(0, dark ? '#55636b' : '#8aa0ab'); gr.addColorStop(.5, dark ? '#2f3a41' : '#4d606b'); gr.addColorStop(1, dark ? '#1d252a' : '#2e3a42');
    g.fillStyle = gr; g.fillRect(x, y, w, h);
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    g.fillStyle = 'rgba(255,255,255,.09)'; g.beginPath(); g.moveTo(x + w * .2, y); g.lineTo(x + w * .55, y); g.lineTo(x + w * .15, y + h); g.lineTo(x - w * .2, y + h); g.fill();
    g.restore();
  }
  const WARM = ['#ffd39a', '#ffe2b8', '#ffc982', '#fff0cf', '#f7d7a8'];
  function facadeTexture(style) {
    const S = 512, C = 128, mx = C / BAY, my = C / FLOOR;
    const cc = canvas(S, S), g = cc.getContext('2d'), ec = canvas(S, S), eg = ec.getContext('2d');
    g.fillStyle = '#f3efe7'; g.fillRect(0, 0, S, S); eg.fillStyle = '#000'; eg.fillRect(0, 0, S, S);
    grain(g, S, S, 14);
    for (let r = 0; r < 4; r++) {
      const rowRail = tr() < .5;
      for (let c = 0; c < 4; c++) {
        const x0 = c * C, y0 = r * C, bottom = y0 + C;
        // kat silmesi ve hafif kir
        g.fillStyle = 'rgba(60,50,40,.07)'; g.fillRect(x0, bottom - 4, C, 4);
        g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x0, bottom - 6, C, 2);
        const lit = tr() < .3, warm = WARM[Math.floor(tr() * WARM.length)];
        if (style === 0 || style === 1) {
          const door = style === 0 && tr() < .3;
          const ww = (style === 0 ? (door ? .95 : 1.35) : 2.4) * mx, wh = (door ? 2.25 : 1.45) * my;
          const wx = x0 + (C - ww) / 2, wy = bottom - (door ? .1 : .95) * my - wh;
          g.fillStyle = '#ddd7cb'; g.fillRect(wx - 4, wy - 4, ww + 8, wh + 8);
          glass(g, wx, wy, ww, wh);
          if (tr() < .45) { g.fillStyle = 'rgba(236,226,205,.6)'; g.fillRect(wx + 2, wy + 2, ww * .22, wh - 4); g.fillRect(wx + ww * .78 - 2, wy + 2, ww * .22, wh - 4); }
          g.fillStyle = '#efebe3'; const panes = style === 1 ? 3 : 2;
          for (let k = 1; k < panes; k++) g.fillRect(wx + ww * k / panes - 1.5, wy, 3, wh);
          g.fillRect(wx, wy, ww, 2.5); g.fillRect(wx, wy + wh - 2.5, ww, 2.5);
          const sh = tr() < .55 ? tr() * .75 : 0;
          if (sh) { g.fillStyle = '#d9d0ba'; g.fillRect(wx, wy, ww, wh * sh); g.fillStyle = 'rgba(0,0,0,.08)'; for (let yy = wy + 3; yy < wy + wh * sh; yy += 3) g.fillRect(wx, yy, ww, 1); }
          g.fillStyle = '#e6e0d3'; g.fillRect(wx - 5, wy - 11, ww + 10, 7);
          g.fillStyle = '#cbc3b2'; g.fillRect(wx - 7, wy + wh + 3, ww + 14, 4);
          if (door) {
            g.strokeStyle = '#3d4246'; g.lineWidth = 2; const ry0 = wy + wh - 1.0 * my;
            g.beginPath(); g.moveTo(wx - 8, ry0); g.lineTo(wx + ww + 8, ry0); g.moveTo(wx - 8, ry0 + 10); g.lineTo(wx + ww + 8, ry0 + 10); g.stroke();
            for (let xx = wx - 8; xx <= wx + ww + 8; xx += 5) { g.beginPath(); g.moveTo(xx, ry0); g.lineTo(xx, wy + wh); g.stroke(); }
          }
          if (tr() < .22) { const ax = wx + ww + 7, aw = .78 * mx, ah = .52 * my, ay = wy + wh * .35; if (ax + aw < x0 + C - 2) { g.fillStyle = '#f4f3ef'; g.fillRect(ax, ay, aw, ah); g.strokeStyle = '#b9b9b2'; g.lineWidth = 1.5; g.beginPath(); g.arc(ax + aw * .62, ay + ah / 2, ah * .32, 0, Math.PI * 2); g.stroke(); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(ax, ay + ah, aw, 2); } }
          if (lit) { eg.fillStyle = warm; eg.fillRect(wx, wy + wh * sh, ww, wh * (1 - sh)); }
        } else if (style === 2) {
          g.fillStyle = 'rgba(40,35,30,.16)'; g.fillRect(x0, y0, C, .22 * my);
          const dw = .9 * mx, dh = 2.25 * my, dx = x0 + .35 * mx, dy = bottom - .08 * my - dh;
          const ww = 1.3 * mx, wh = 1.4 * my, wx = x0 + 1.6 * mx, wy = bottom - 1.0 * my - wh;
          for (const [x, y, w, h] of [[dx, dy, dw, dh], [wx, wy, ww, wh]]) {
            g.fillStyle = '#dcd6ca'; g.fillRect(x - 3, y - 3, w + 6, h + 6); glass(g, x, y, w, h);
            g.fillStyle = '#ece8df'; g.fillRect(x + w / 2 - 1.5, y, 3, h);
            if (lit) { eg.fillStyle = warm; eg.fillRect(x, y, w, h); }
          }
          const ry = bottom - 1.05 * my;
          if (rowRail) { g.fillStyle = 'rgba(160,184,194,.55)'; g.fillRect(x0, ry, C, 1.0 * my); g.fillStyle = '#7f8a8f'; g.fillRect(x0, ry - 2, C, 3); }
          else { g.fillStyle = '#e9e4da'; g.fillRect(x0, ry, C, 1.0 * my); g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(x0, ry, C, 2); }
          if (tr() < .45) { g.fillStyle = ['#6f8f55', '#59804a', '#8aa363'][Math.floor(tr() * 3)]; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(x0 + tr() * C, ry - 2 + tr() * 4, 3 + tr() * 5, 0, Math.PI * 2); g.fill(); } }
        } else {
          const gy = bottom - 2.75 * my, gh = 1.85 * my;
          g.fillStyle = '#d2cdc4'; g.fillRect(x0, gy + gh, C, bottom - gy - gh);
          glass(g, x0, gy, C, gh, 1);
          g.fillStyle = '#9ea3a5'; for (let k = 0; k <= 2; k++) g.fillRect(x0 + k * C / 2 - 1.5, gy, 3, gh);
          g.fillRect(x0, gy, C, 3); g.fillRect(x0, gy + gh * .62, C, 2);
          if (lit) { eg.fillStyle = warm; eg.fillRect(x0 + 2, gy + 2, C / 2 - 4, gh - 4); }
          if (tr() < .3) { eg.fillStyle = WARM[Math.floor(tr() * WARM.length)]; eg.fillRect(x0 + C / 2 + 2, gy + 2, C / 2 - 4, gh - 4); }
        }
      }
    }
    return { map: toTex(cc), emissiveMap: toTex(ec) };
  }
  function shopTexture() {
    const W = 512, H = 128, mx = 128 / BAY, my = H / 4.2;
    const cc = canvas(W, H), g = cc.getContext('2d'), ec = canvas(W, H), eg = ec.getContext('2d');
    g.fillStyle = '#e7e2d8'; g.fillRect(0, 0, W, H); grain(g, W, H, 12); eg.fillStyle = '#000'; eg.fillRect(0, 0, W, H);
    const bands = ['#2f5d50', '#7a2e2a', '#283c5a', '#d8ccb0', '#3a3a3a', '#a5502f', '#5b4a7a', '#c59a3d'];
    for (let c = 0; c < 4; c++) {
      const x0 = c * 128, gx = x0 + .12 * mx, gw = 128 - .24 * mx, gy = H - 3.05 * my, gh = 2.9 * my;
      g.fillStyle = bands[Math.floor(tr() * bands.length)]; g.fillRect(x0, H - 4.1 * my, 128, .8 * my);
      g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x0, H - 4.1 * my, 128, 2);
      g.fillStyle = '#8f9496'; g.fillRect(x0, gy - .22 * my, 128, .2 * my);
      g.fillStyle = '#3b4145'; g.fillRect(gx - 3, gy - 3, gw + 6, gh + 3);
      // Aydınlık dükkân içi: arka duvar, raflar, ürün siluetleri; üstüne cam yansıması
      const ig = g.createLinearGradient(0, gy, 0, gy + gh); ig.addColorStop(0, '#cfc6b6'); ig.addColorStop(.7, '#a89e8e'); ig.addColorStop(1, '#6f675c');
      g.fillStyle = ig; g.fillRect(gx, gy, gw, gh);
      eg.fillStyle = '#fff0d2'; eg.fillRect(gx, gy, gw, gh);
      for (let k = 1; k < 4; k++) { g.fillStyle = 'rgba(70,60,50,.35)'; g.fillRect(gx, gy + gh * k / 4.2, gw, 2); }
      for (let k = 0; k < 16; k++) {
        const col = `hsl(${Math.floor(tr() * 360)},${12 + tr() * 22}%,${35 + tr() * 35}%)`;
        const w = 3 + tr() * 9, h = 4 + tr() * 9, shelf = 1 + Math.floor(tr() * 3), x = gx + tr() * (gw - w), y = gy + gh * shelf / 4.2 - h;
        g.fillStyle = col; g.fillRect(x, y, w, h); eg.fillStyle = 'rgba(120,100,80,.6)'; eg.fillRect(x, y, w, h);
      }
      if (tr() < .5) { g.fillStyle = 'rgba(60,55,50,.55)'; const x = gx + gw * (.2 + tr() * .5); g.beginPath(); g.arc(x, gy + gh * .3, 4, 0, Math.PI * 2); g.fill(); g.fillRect(x - 6, gy + gh * .3 + 4, 12, gh * .45); }
      g.save(); g.beginPath(); g.rect(gx, gy, gw, gh); g.clip();
      const rg = g.createLinearGradient(gx, gy, gx + gw, gy + gh); rg.addColorStop(0, 'rgba(40,55,65,.55)'); rg.addColorStop(.5, 'rgba(40,55,65,.25)'); rg.addColorStop(1, 'rgba(20,28,34,.5)');
      g.fillStyle = rg; g.fillRect(gx, gy, gw, gh);
      g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.moveTo(gx + gw * .3, gy); g.lineTo(gx + gw * .6, gy); g.lineTo(gx + gw * .25, gy + gh); g.lineTo(gx - gw * .05, gy + gh); g.fill();
      g.restore();
      if (c === 1 || c === 3 && tr() < .5) { g.fillStyle = '#3b4145'; g.fillRect(gx + gw * .55, gy, 3, gh); g.fillStyle = '#c9c9c4'; g.fillRect(gx + gw * .55 + 6, gy + gh * .45, 3, 12); }
      g.fillStyle = '#4a4f52'; g.fillRect(x0, H - 4, 128, 4);
    }
    return { map: toTex(cc), emissiveMap: toTex(ec) };
  }
  function residentialGroundTexture() {
    const W = 512, H = 128, mx = 128 / BAY, my = H / 3.2;
    const cc = canvas(W, H), g = cc.getContext('2d'), ec = canvas(W, H), eg = ec.getContext('2d');
    g.fillStyle = '#efebe3'; g.fillRect(0, 0, W, H); grain(g, W, H, 12); eg.fillStyle = '#000'; eg.fillRect(0, 0, W, H);
    g.fillStyle = '#bdb6a8'; g.fillRect(0, H - .7 * my, W, .7 * my);
    g.fillStyle = 'rgba(0,0,0,.12)'; for (let x = 0; x < W; x += 22) g.fillRect(x, H - .7 * my, 1.5, .7 * my); g.fillRect(0, H - .35 * my, W, 1.5);
    for (let c = 0; c < 4; c++) {
      const x0 = c * 128;
      if (c === 2) {
        const dw = 1.4 * mx, dh = 2.45 * my, dx = x0 + (128 - dw) / 2, dy = H - dh;
        g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(dx - 10, dy - 10, dw + 20, 6);
        g.fillStyle = '#4b3f35'; g.fillRect(dx - 3, dy - 3, dw + 6, dh + 3); glass(g, dx + 6, dy + 6, dw - 12, dh * .7, 1);
        g.fillStyle = '#b8a27a'; g.fillRect(dx + dw - 14, dy + dh * .5, 4, 10);
        eg.fillStyle = '#ffe2a8'; eg.fillRect(dx + 6, dy + 6, dw - 12, dh * .7);
      } else {
        const ww = 1.2 * mx, wh = 1.1 * my, wx = x0 + (128 - ww) / 2, wy = H - 2.45 * my;
        g.fillStyle = '#d9d3c6'; g.fillRect(wx - 3, wy - 3, ww + 6, wh + 6); glass(g, wx, wy, ww, wh);
        g.fillStyle = '#3e4347'; for (let x = wx + 3; x < wx + ww; x += 6) g.fillRect(x, wy, 1.5, wh);
        g.fillRect(wx, wy + wh / 2, ww, 1.5);
        if (tr() < .2) { eg.fillStyle = WARM[0]; eg.fillRect(wx, wy, ww, wh); }
      }
    }
    return { map: toTex(cc), emissiveMap: toTex(ec) };
  }
  function simpleTexture(size, draw, srgb = true) { const c = canvas(size, size), g = c.getContext('2d'); draw(g, size); return toTex(c, { srgb }); }
  const tex = {
    roof: simpleTexture(256, (g, S) => { g.fillStyle = '#a9a69f'; g.fillRect(0, 0, S, S); for (let k = 0; k < 26; k++) { g.fillStyle = `rgba(${tr() < .5 ? '40,40,40' : '255,255,255'},${.04 + tr() * .07})`; g.beginPath(); g.arc(tr() * S, tr() * S, 8 + tr() * 40, 0, Math.PI * 2); g.fill(); } g.fillStyle = 'rgba(0,0,0,.12)'; for (let x = 0; x < S; x += 64) g.fillRect(x, 0, 2, S); grain(g, S, S, 30); }),
    tile: simpleTexture(256, (g, S) => { g.fillStyle = '#a8553a'; g.fillRect(0, 0, S, S); for (let y = 0; y < S; y += 16) for (let x = (y / 16 % 2) * 10; x < S + 20; x += 20) { const l = 42 + tr() * 14; g.fillStyle = `hsl(14,${48 + tr() * 14}%,${l}%)`; g.beginPath(); g.ellipse(x, y + 10, 10, 9, 0, 0, Math.PI); g.fill(); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x - 10, y + 15, 20, 1.5); } grain(g, S, S, 16); }),
    paving: simpleTexture(512, (g, S) => { const n = 10, t = S / n; g.fillStyle = '#b9b3a6'; g.fillRect(0, 0, S, S); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const l = 76 + tr() * 8; g.fillStyle = `hsl(40,${8 + tr() * 6}%,${l}%)`; g.fillRect(i * t + 1.5, j * t + 1.5, t - 3, t - 3); } grain(g, S, S, 18); }),
    stone: simpleTexture(512, (g, S) => { g.fillStyle = '#9c8f80'; g.fillRect(0, 0, S, S); const w = 25.6, h = 12.8; for (let j = 0; j < S / h; j++) for (let i = -1; i < S / w + 1; i++) { const x = i * w + (j % 2) * w / 2; const r = tr(); g.fillStyle = r < .45 ? `hsl(24,${25 + tr() * 15}%,${55 + tr() * 10}%)` : r < .8 ? `hsl(38,${15 + tr() * 10}%,${70 + tr() * 8}%)` : `hsl(30,6%,${55 + tr() * 10}%)`; g.fillRect(x + 1, j * h + 1, w - 2, h - 2); } grain(g, S, S, 16); }),
    cobble: simpleTexture(256, (g, S) => { g.fillStyle = '#6f6c66'; g.fillRect(0, 0, S, S); for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { g.fillStyle = `hsl(35,${5 + tr() * 6}%,${50 + tr() * 14}%)`; g.beginPath(); g.ellipse(i * 16 + 8 + (tr() - .5) * 3, j * 16 + 8 + (tr() - .5) * 3, 7, 6.5, tr() * 3, 0, Math.PI * 2); g.fill(); } grain(g, S, S, 14); }),
    asphalt: simpleTexture(256, (g, S) => { g.fillStyle = '#4c5053'; g.fillRect(0, 0, S, S); for (let k = 0; k < 22; k++) { g.fillStyle = `rgba(${tr() < .5 ? '0,0,0' : '255,255,255'},${.03 + tr() * .045})`; g.beginPath(); g.arc(tr() * S, tr() * S, 10 + tr() * 40, 0, Math.PI * 2); g.fill(); } grain(g, S, S, 36); }),
    asphaltLined: (() => { const c = canvas(256, 512), g = c.getContext('2d'); g.fillStyle = '#484c4f'; g.fillRect(0, 0, 256, 512); grain(g, 256, 512, 36); g.fillStyle = 'rgba(25,27,29,.18)'; g.fillRect(46, 0, 38, 512); g.fillRect(172, 0, 38, 512); g.fillStyle = '#eceae0'; g.fillRect(125, 0, 5, 200); g.fillStyle = 'rgba(236,234,224,.88)'; g.fillRect(6, 0, 3.5, 512); g.fillRect(246.5, 0, 3.5, 512); return toTex(c); })(),
    bikeLane: (() => { const c = canvas(128, 256), g = c.getContext('2d'); g.fillStyle = '#58a3c9'; g.fillRect(0, 0, 128, 256); grain(g, 128, 256, 22); g.fillStyle = 'rgba(245,242,234,.85)'; g.fillRect(4, 0, 4, 256); g.fillRect(120, 0, 4, 256); return toTex(c); })(),
    grass: simpleTexture(256, (g, S) => { g.fillStyle = '#6e7a4a'; g.fillRect(0, 0, S, S); for (let k = 0; k < 2600; k++) { g.fillStyle = `hsl(${62 + tr() * 26},${20 + tr() * 18}%,${29 + tr() * 21}%)`; g.fillRect(tr() * S, tr() * S, 2, 3 + tr() * 4); } grain(g, S, S, 18); }),
  };
  const facade = [0, 1, 2, 3].map(facadeTexture), shopTex = shopTexture(), resTex = residentialGroundTexture();
  const facadeMats = facade.map(t => new T.MeshStandardMaterial({ map: t.map, emissiveMap: t.emissiveMap, emissive: 0x000000, vertexColors: true, roughness: .88 }));
  // Yerel görsel gelmezse başlangıçtaki prosedürel yüzey korunur.
  const detailLoader=new T.TextureLoader();
  function surface(id,apply,srgb=true){
    detailLoader.load('./models/macera/'+id+'.jpg',map=>{
      map.wrapS=map.wrapT=T.RepeatWrapping;
      if(srgb)map.colorSpace=T.SRGBColorSpace;
      map.anisotropy=maxAnisotropy;
      apply(map);
    });
  }
  surface(102,map=>{
    const mask=canvas(512,512),g=mask.getContext('2d');
    g.fillStyle='#000'; g.fillRect(0,0,512,512);
    for(const [col,row] of [[0,0],[3,0],[2,1],[0,2],[2,2],[1,3]]){
      const x=col*128+24,y=row*128+33;
      g.fillStyle=row===2?'#b5a38a':'#bc915f';
      for(let k=0;k<3;k++)g.fillRect(x+k*27,y,24,65);
    }
    const mat=facadeMats[2];
    mat.map.dispose();mat.emissiveMap.dispose();
    mat.map=map;mat.emissiveMap=toTex(mask);mat.needsUpdate=true;
  });
  // Yerel doku yüklenirken çizim devam eder. Gece ışıkları açık camlarla hizalıdır.
  new T.TextureLoader().load('./models/apartman-cephe.jpg', map => {
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = maxAnisotropy;
    const mask = canvas(512, 512), g = mask.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512);
    for (const [x,y,w,h] of [[.045,.083,.076,.127],[.548,.083,.074,.127],[.299,.345,.073,.117],[.8,.345,.073,.117],[.634,.586,.066,.126],[.045,.84,.075,.124]]) {
      g.fillStyle = '#c39a68'; g.fillRect(x*512,y*512,w*512,h*512);
    }
    const material = facadeMats[0];
    material.map.dispose(); material.emissiveMap.dispose();
    material.map = map; material.emissiveMap = toTex(mask); material.needsUpdate = true;
  });
  const shopMat = new T.MeshStandardMaterial({ map: shopTex.map, emissiveMap: shopTex.emissiveMap, emissive: 0x000000, vertexColors: true, roughness: .55 });
  new T.TextureLoader().load('./models/carsi-vitrin.jpg', map => {
    map.wrapS = T.RepeatWrapping;
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = maxAnisotropy;
    const mask = canvas(512, 192), g = mask.getContext('2d');
    g.drawImage(map.image, 0, 0, 512, 192);
    g.fillStyle = '#000'; g.fillRect(0, 0, 512, 43);
    shopMat.map.dispose(); shopMat.emissiveMap.dispose();
    shopMat.map = map; shopMat.emissiveMap = toTex(mask); shopMat.needsUpdate = true;
  });
  const resMat = new T.MeshStandardMaterial({ map: resTex.map, emissiveMap: resTex.emissiveMap, emissive: 0x000000, vertexColors: true, roughness: .88 });
  const plainMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .9 });
  const roofMat = new T.MeshStandardMaterial({ map: tex.roof, vertexColors: true, roughness: .95 });
  const tileMat = new T.MeshStandardMaterial({ map: tex.tile, vertexColors: true, roughness: .8 });
  const groundMat = new T.MeshStandardMaterial({ map: tex.paving, vertexColors: true, roughness: .95 });
  const grassMat = naturalGrass(new T.MeshStandardMaterial({ map: tex.grass, vertexColors: true, roughness: 1 }));
  const stoneMat = new T.MeshStandardMaterial({ map: tex.stone, vertexColors: true, roughness: .9 });
  const cobbleMat = new T.MeshStandardMaterial({ map: tex.cobble, vertexColors: true, roughness: .95 });
  const asphaltMat = new T.MeshStandardMaterial({ map: tex.asphalt, vertexColors: true, roughness: .92 });
  const linedMat = new T.MeshStandardMaterial({ map: tex.asphaltLined, vertexColors: true, roughness: .9 });
  const bikeMat = new T.MeshStandardMaterial({ map: tex.bikeLane, vertexColors: true, roughness: .88 });
  const lampHeadMat = new T.MeshStandardMaterial({ color: 0xfff3d6, emissive: 0x000000, roughness: .4 });
  const railMat = new T.MeshStandardMaterial({ color: 0x9aa0a4, metalness: .7, roughness: .35 });
  const glassMat = new T.MeshStandardMaterial({ color: 0x9fb8c0, metalness: .1, roughness: .1, transparent: true, opacity: .45 });

  // ---------------------------------------------------------------- kara, kıyı ve zemin
  const [X0, Z0, X1, Z1] = OSM.bounds;
  // Aksoy kıyısı: veri sınırından (X0) itibaren gerçek OSM kıyısı (bostanli.js; Yelken Kulübü iskelesi dahil).
  // X0'ın batısı (Girne, Bostanlı) bostanli.js'te kurulur.
  const extension = [...AKSOY_COAST, [-735,676], [-685,655]];
  const land = [...extension, ...P(OSM.land).slice(0,-1)];
  const FAR = 6000;
  const coast = [...extension, ...P(OSM.coast)];
  const landExt = land.map(([x, z]) => [Math.abs(x - X0) < .5 ? X0 : Math.abs(x - X1) < .5 ? FAR : x, Math.abs(z - Z0) < .5 ? -FAR : z]);
  const white = colorOf(0xffffff);
  {
    const g = new Builder(); g.flat(landExt, 0, colorOf(0xdedad0), 4); g.mesh(groundMat, { cast: false });
    const q = new Builder(); const qc = colorOf(0x9b968a);
    for (let i = 0; i < landExt.length; i++) { const [ax, az] = landExt[i], [bx, bz] = landExt[(i + 1) % landExt.length]; if (Math.abs(ax - X0) < .5 && Math.abs(bx - X0) < .5) continue; q.wall(ax, az, bx, bz, -2.2, 0.08, 0, Math.hypot(bx - ax, bz - az) / 4, 0, .5, qc);
      // su hizasında yosunlu koyu bant
      const wl = Math.hypot(bx - ax, bz - az) || 1, ox = -(bz - az) / wl * .02, oz = (bx - ax) / wl * .02;
      if (Math.hypot(ax, az) < 2500) q.wall(ax + ox, az + oz, bx + ox, bz + oz, -.75, -.28, 0, wl / 4, 0, .1, colorOf(0x4a5138)); }
    q.ribbon(coast, 1.35, .11, colorOf(0xd6cfc0), 4, 4, -.35); q.mesh(new T.MeshStandardMaterial({map:graniteTexture(),vertexColors:true,roughness:.92}), { cast: false });
    // Sahil boyunca taş tahkimat kayaları (Google Street View kıyı duvarı önü)
    const rockColors = [0x7d7a72, 0x6d6a62, 0x8a857a, 0x5d5b55];
    for (let i = 0; i < coast.length - 1; i++) {
      const [ax, az] = coast[i], [bx, bz] = coast[i + 1], L = Math.hypot(bx - ax, bz - az);
      if (L < 4) continue;
      const ux = (bx - ax) / L, uz = (bz - az) / L, nx = -uz, nz = ux; // deniz yönü
      // Duvarlı kesimde kıyı dik betondur; kaya yalnız balıkçı rıhtımında ve Bostanlı yönündeki tahkimatta
      for (let row = 0; row < 2; row++) for (let s = 1 + row * .8; s < L - .6; s += 1.5 + hash(i * 19 + s + row) * .7) {
        const h1 = hash(s * 7 + i + row * 3), out = .75 + row * 1.15 + h1 * .5;
        const rx = ax + ux * s + nx * out, rz = az + uz * s + nz * out;
        if (Math.hypot(rx - 22, rz - 32) < 38) continue; // vapur iskelesi önünü açık bırak
        if (Math.hypot(rx + 88, rz - 136) > 26 && rx > -735) continue;
        const rSz = .55 + hash(i * 31 + s + row) * .55;
        put('rock', rockColors[Math.floor(hash(s + i * 11 + row) * rockColors.length)], rx, -.2 - row * .38, rz, rSz * 1.15, rSz * .85, rSz, hash(s) * .9, hash(i + s) * 6.2, hash(s * 3) * .5);
      }
    }
  }
  // Google Maps Uydu görüntüsü için kara poligonuna hizalanan opsiyonel kaplama katmanı
  let satMesh = null;
  function setSatelliteOverlay(res) {
    if (satMesh) { scene.remove(satMesh); satMesh.geometry.dispose(); satMesh.material.dispose(); satMesh = null; }
    if (!res || !res.texture) return;
    const [bx0, bz0, bx1, bz1] = res.bounds;
    const b = new Builder();
    const tris = triangulate(land);
    const base = 0;
    for (const [x, z] of land) {
      const u = (x - bx0) / (bx1 - bx0);
      const v = 1 - (z - bz0) / (bz1 - bz0);
      b.vert(x, .016, z, 0, 1, 0, u, v, white);
    }
    for (const [a, c0, c1] of tris) {
      const A = land[a], B = land[c0], C = land[c1];
      const ny = (B[1] - A[1]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[1] - A[1]);
      if (ny > 0) b.i.push(base + a, base + c0, base + c1); else b.i.push(base + a, base + c1, base + c0);
    }
    const matSat = new T.MeshStandardMaterial({ map: res.texture, roughness: .94, metalness: 0 });
    satMesh = b.mesh(matSat, { cast: false, receive: true });
  }
  const pierB = OSM.buildings.find(b => b.t === 'pier');
  const pierPoly = pierB ? P(pierB.p) : null;
  if (pierPoly && signedArea(pierPoly) > 0) pierPoly.reverse();
  let pierEntrance = null;
  if (pierPoly) {
    // OSM'de iskele kıyıdan birkaç metre açıkta; kıyıya en yakın kenarı karaya kadar uzatıp giriş platformu yap
    let best = -1, bd = Infinity;
    for (let i = 0; i < pierPoly.length; i++) { const a = pierPoly[i], b = pierPoly[(i + 1) % pierPoly.length]; if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 10) continue; const d = coastDistRaw((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); if (d < bd) { bd = d; best = i; } }
    if (best >= 0) {
      const a = pierPoly[best], b = pierPoly[(best + 1) % pierPoly.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L;
      let d = 1; while (d < 20 && !(pip(a[0] + nx * d, a[1] + nz * d, land) && pip(b[0] + nx * d, b[1] + nz * d, land) && pip((a[0] + b[0]) / 2 + nx * d, (a[1] + b[1]) / 2 + nz * d, land))) d++;
      d += 1.5;
      pierPoly.splice(best + 1, 0, [a[0] + nx * d, a[1] + nz * d], [b[0] + nx * d, b[1] + nz * d]);
      pierEntrance = [pierPoly[best + 1], pierPoly[best + 2]];
    }
  }
  function coastDistRaw(x, z) { let d = Infinity; for (let i = 0; i < coast.length - 1; i++) d = Math.min(d, segDist(x, z, coast[i][0], coast[i][1], coast[i + 1][0], coast[i + 1][1])); return d; }

  // Alanlar: park, saha, meydan, peron
  {
    const builders = { green: [new Builder(), grassMat, .03, 0xffffff], pitch: [new Builder(), grassMat, .035, 0xc4e0a0], play: [new Builder(), plainMat, .035, 0xc28a6c], paving: [new Builder(), stoneMat, .028, 0xf0ece4], platform: [new Builder(), groundMat, .3, 0xd8d4cc], water: [new Builder(), plainMat, .02, 0x5c97a0] };
    for (const a of OSM.areas) {
      const b = builders[a.k]; if (!b) continue; const poly = P(a.p); if (poly.length < 3) continue;
      b[0].flat(poly, b[2], colorOf(b[3]), a.k === 'paving' ? 4 : 4);
    }
    for (const k in builders) builders[k][0].mesh(builders[k][1], { cast: false });
  }

  // Yollar
  const roadPaths = [];
  let walkMat = null; // kaldırım taşı: Bostanlı da kullanır
  const pavers = new Builder(), walks = new Builder(),bazaarFloor=new Builder();
  const roadGrid = new Map(), RG = 30;
  {
    const lined = new Builder(), asph = new Builder(), curb = new Builder(), ped = new Builder(), cob = new Builder(), foot = new Builder(), cycle = new Builder();
    const car = { primary: 1, secondary: 1, tertiary: 1, unclassified: 1, residential: 1, service: 1, busway: 1, primary_link: 1, track: 1 };
    const kemal = colorOf(0xffffff), curbC = colorOf(0xd2cec4), footC = colorOf(0xf6f1e6), cycleC = colorOf(0xc98975), asphaltC = colorOf(0xffffff);
    for (const r of OSM.roads) {
      const pts = P(r.p); if (pts.length < 2) continue;
      const k = r.k, w = r.n==='Cevdet Bilsay Caddesi'?6.1:r.w;
      if (neighborhoodStreet(r,pts)) {
        const y=k==='living_street' ? .071 : .069;
        pavers.ribbon(pts,w,y,colorOf(0xb2b2b3),2,2);
        for (const side of [-1,1]) {
          walks.ribbon(pts,1.45,.058,colorOf(0xc3a896),2,2,side*(w/2+.77));
          curb.ribbon(pts,.19,.061,colorOf(0x8f8d83),2,2,side*(w/2+.09));
        }
      } else if(r.n===streetName){
        pavers.ribbon(pts,10.9,.077,colorOf(0xbfb6b2),2.5,2.5);
        for(const sign of [-1,1]){
          pavers.ribbon(pts,.18,.079,colorOf(0x74736e),2,2,2.2*sign);
          pavers.ribbon(pts,.105,.08,colorOf(0xd1c8b7),2,2,2.4*sign);
        }
      } else if(r.n==='1722. Sokak'){
        pavers.ribbon(pts,10.4,.075,colorOf(0xb7b6b0),2.6,2.6);
        for(const side of [-1,1])pavers.ribbon(pts,.14,.078,colorOf(0x908477),2,2,2.92*side);
        pavers.disc(...pts.at(-1),6.3,.073,colorOf(0xb7b6b0),2.6);
      } else if(r.n==='1690. Sokak'&&pts[0][0]===-120.8){
        bazaarFloor.ribbon(pts,7.7,.074,colorOf(0xb3b1ac),3,3);
        for(const side of [-1,1])bazaarFloor.ribbon(pts,.12,.077,colorOf(0x797a78),3,3,1.58*side);
      } else if (car[k]) {
        curb.ribbon(pts, w + .7, .052, curbC, 4, 4);
        if (r.bulvar) asph.ribbon(pts, w, .064, asphaltC, 4, 4);
        else if (k === 'primary' || k === 'secondary') lined.ribbon(pts, w, .064, asphaltC, 8);
        else asph.ribbon(pts, w, .064, asphaltC, 4, 4);
        for (const p of [pts[0], pts[pts.length - 1]]) { curb.disc(p[0], p[1], (w + .7) / 2, .051, curbC); asph.disc(p[0], p[1], w / 2, .063, asphaltC); }
      } else if (k === 'pedestrian') {
        if(r.n?.startsWith('Kemal Paşa')){
          bazaarFloor.ribbon(pts,w+2.4,.068,white,4,4);
          if(pts.length>7){
            for(const side of [-1,1]){
              for(const off of [2.84,3.07])bazaarFloor.ribbon(pts.slice(6),.09,.073,colorOf(0x989a9b),4,4,side*off);
            }
          }
        }else{
          ped.ribbon(pts,w,.068,kemal,4,4);
          for(const p of [pts[0],pts[pts.length-1]])ped.disc(p[0],p[1],w/2,.067,kemal);
        }
      }
      else if (k === 'living_street') { cob.ribbon(pts, w, .06, white, 2, 2); for (const p of [pts[0], pts[pts.length - 1]]) cob.disc(p[0], p[1], w / 2, .059, white, 2); }
      else if (k === 'cycleway') cycle.ribbon(pts, w, .048, white, 4, w);
      else foot.ribbon(pts, w, .045, footC, 4, 4);
      const path = makePath(pts); path.k = k; path.w = w; path.n = r.n || ''; path.bulvar = !!r.bulvar; roadPaths.push(path);
      if (car[k]) for (let i = 0; i < pts.length - 1; i++) {
        const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
        const minx = Math.floor((Math.min(ax, bx) - w) / RG), maxx = Math.floor((Math.max(ax, bx) + w) / RG), minz = Math.floor((Math.min(az, bz) - w) / RG), maxz = Math.floor((Math.max(az, bz) + w) / RG);
        for (let gx = minx; gx <= maxx; gx++) for (let gz = minz; gz <= maxz; gz++) { const key = gx + ',' + gz; if (!roadGrid.has(key)) roadGrid.set(key, []); roadGrid.get(key).push([ax, az, bx, bz, w, path]); }
      }
    }
    layPavements(OSM.kaldirim,{slab:walks,stone:curb,colorOf});
    // Bulvar: şerit boyası ve refüj
    const paint=new Builder(),lawn=new Builder();
    for(const p of roadPaths)if(p.bulvar)paintBoulevard(paint,p.pts,p.w,colorOf(0xe9e7df),(x,z,extra)=>
      !(roadGrid.get(Math.floor(x/RG)+','+Math.floor(z/RG))||[]).some(([ax,az,bx,bz,w,q])=>q!==p&&segDist(x,z,ax,az,bx,bz)<w/2+extra-.3));
    paint.mesh(plainMat,{cast:false});
    layMedians(OSM.refuj,{stone:curb,grass:lawn,colorOf});lawn.mesh(grassMat,{cast:false});
    curb.mesh(plainMat, { cast: false }); asph.mesh(asphaltMat, { cast: false }); lined.mesh(linedMat, { cast: false });
    // Alaybey meydanının kırmızı derzli taş döşemesi
    pavers.flat([[8,-552],[27,-565],[49,-568],[70,-582],[86,-566],[45,-526],[29,-537]],.086,colorOf(0xc8bdb1),2.6);
    pavers.flat([[34,-568],[40,-594],[50,-594],[44,-568]],.082,colorOf(0xbebbb6),2.6);
    for(let i=0;i<7;i++){
      pavers.ribbon([[24,-563+i*4],[57,-563+i*4]],.157,.089,colorOf(0xb67463),1,1);
      pavers.ribbon([[30+i*4,-565],[30+i*4,-538]],.157,.09,colorOf(0xb67463),1,1);
    }
    pavers.flat([[56.5,-572.2],[124.4,-623],[138.1,-605.3],[69,-553.7]],.092,colorOf(0xbdbbb3),2.6);
    const paving=walkMat=new T.MeshStandardMaterial({map:toTex(pavingTexture()),vertexColors:true,roughness:.94});
    surface(101,map=>{
      paving.map.dispose();
      paving.map=map;
      if(!lowPower){paving.bumpMap=map;paving.bumpScale=.022}
      paving.needsUpdate=true;
    });
    pavers.mesh(paving,{cast:false});
    walks.mesh(paving,{cast:false});
    const basalt=simpleTexture(512,(g,n)=>{
      g.fillStyle='#484b4a';g.fillRect(0,0,n,n);
      for(let j=0;j<20;j++)for(let i=-1;i<10;i++){
        const light=118+Math.floor(hash(127*j+i+23)*16);
        g.fillStyle='rgb('+light+','+(light+1)+','+(light+3)+')';
        const x=(i+.5*(j%2))*51.2;
        g.fillRect(x,j*25.6,50.25,24.65);
        g.fillStyle='#ffffff30';g.fillRect(x,j*25.6,50,.88);
      }
      grain(g,n,n,21);
    });
    bazaarFloor.mesh(new T.MeshStandardMaterial({map:basalt,bumpMap:lowPower?null:basalt,bumpScale:.016,roughness:.7,vertexColors:true}),{cast:false});
    ped.mesh(stoneMat, { cast: false }); cob.mesh(cobbleMat, { cast: false }); foot.mesh(groundMat, { cast: false }); cycle.mesh(bikeMat, { cast: false });
    // Ana arterlerde yaya geçitleri (İskele, Çarşı girişi ve Yalı Bulvarı çevresi)
    const zebra = new Builder();
    for (const [zx, zz, ang, width] of [
      [-11, -12, .78, 9.5], [14, -22, .72, 10],
      [-55, 22, -.68, 9], [160, -145, .74, 11], [-285, 225, -.65, 10]
    ]) {
      // Bulvarda her yönün taşıt yolu boyunca, yola dik çizilir
      const lanes=roadPaths.filter(p=>p.bulvar).map(p=>{let b=null;for(let i=1;i<p.pts.length;i++){const [ax,az]=p.pts[i-1],[bx,bz]=p.pts[i],d=segDist(zx,zz,ax,az,bx,bz);if(!b||d<b.d){const L=Math.hypot(bx-ax,bz-az)||1,t=Math.max(0,Math.min(L,((zx-ax)*(bx-ax)+(zz-az)*(bz-az))/L));b={d,w:p.w,ux:(bx-ax)/L,uz:(bz-az)/L,x:ax+(bx-ax)*t/L,z:az+(bz-az)*t/L}}}return b}).filter(b=>b.d<15);
      if(lanes.length){
        for(const b of lanes)for(let k=-b.w/2+.6;k<=b.w/2-.5;k+=1.05){const x=b.x-b.uz*k,z=b.z+b.ux*k;zebra.ribbon([[x-b.ux*1.7,z-b.uz*1.7],[x+b.ux*1.7,z+b.uz*1.7]],.48,.073,colorOf(0xf2efe6),4,0)}
        continue;
      }
      const ca = Math.cos(ang), sa = Math.sin(ang);
      for (let k = -width / 2 + .6; k <= width / 2 - .6; k += 1.05) {
        const sx = zx + ca * k, sz = zz + sa * k;
        zebra.ribbon([[sx - sa * 1.7, sz + ca * 1.7], [sx + sa * 1.7, sz - ca * 1.7]], .48, .072, colorOf(0xf2efe6), 4, 0);
      }
    }
    zebra.mesh(plainMat, { cast: false });
  }
  function nearCarRoad(x, z, extra = 1) {
    const list = roadGrid.get(Math.floor(x / RG) + ',' + Math.floor(z / RG)); if (!list) return false;
    for (const [ax, az, bx, bz, w] of list) if (segDist(x, z, ax, az, bx, bz) < w / 2 + extra) return true;
    return false;
  }
  function makePath(pts) { const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return { pts, cum, len: cum[cum.length - 1] }; }
  function samplePath(path, s, out) {
    const { pts, cum, len } = path; s = Math.max(0, Math.min(len, s));
    let i = 1, son = cum.length - 1; while (i < son) { const o = (i + son) >> 1; if (cum[o] < s) i = o + 1; else son = o; }
    const a = pts[i - 1], b = pts[i], seg = (cum[i] - cum[i - 1]) || 1, t = (s - cum[i - 1]) / seg;
    out.x = a[0] + (b[0] - a[0]) * t; out.z = a[1] + (b[1] - a[1]) * t; out.dx = (b[0] - a[0]) / seg; out.dz = (b[1] - a[1]) / seg;
    return out;
  }

  // ---------------------------------------------------------------- binalar
  const blockers = [], BG = 20, bgrid = new Map();
  function addToGrid(idx, bb) { for (let gx = Math.floor(bb[0] / BG); gx <= Math.floor(bb[2] / BG); gx++) for (let gz = Math.floor(bb[1] / BG); gz <= Math.floor(bb[3] / BG); gz++) { const k = gx + ',' + gz; if (!bgrid.has(k)) bgrid.set(k, []); bgrid.get(k).push(idx); } }
  function insideBuilding(x, z, margin = 0, except = -1) {
    const list = bgrid.get(Math.floor(x / BG) + ',' + Math.floor(z / BG)); if (!list) return false;
    for (const idx of list) {
      if (idx === except) continue; const b = blockers[idx], bb = b.bb;
      if (x < bb[0] - margin || x > bb[2] + margin || z < bb[1] - margin || z > bb[3] + margin) continue;
      if (pip(x, z, b.poly)) return true;
      if (margin > 0) { const p = b.poly; for (let i = 0; i < p.length; i++) { const a = p[i], c = p[(i + 1) % p.length]; if (segDist(x, z, a[0], a[1], c[0], c[1]) < margin) return true; } }
    }
    return false;
  }
  const PALETTE = [0xf2eee6, 0xf2eee6, 0xefe9dc, 0xebe0c9, 0xe6d6b8, 0xeed9a7, 0xe5b99c, 0xdedbd5, 0xccd6d8, 0xd3a284, 0xebcdc4, 0xd2dcbf, 0xf4f2ee, 0xe0d3bd];
  const prepared = [];
  for (const b of OSM.buildings) {
    if (b.t === 'pier' || anitIzi(b) || cafeFootprint(b)) continue;
    const poly = P(b.p); if (poly.length < 3) continue;
    if (signedArea(poly) > 0) poly.reverse();
    const bb = bboxOf(poly), idx = blockers.length;
    const area = Math.abs(signedArea(poly));
    const solid = !(b.t === 'roof' || (b.mh || 0) > 2);
    if (solid) { blockers.push({ poly, bb }); addToGrid(idx, bb); }
    if (elleSuslenen(b)) { b.model = b.model || 'simge'; b.simge = simgeIzi(b); }
    // 1705 Sk. No. 26: içine girilebilen apartman ev.js'te çizilir (engel kaydı yukarıda kalır).
    if (b.model === '1705-26') continue;
    prepared.push({ b, poly, bb, area, idx: solid ? idx : -1 });
  }
  const facB = [0, 1, 2, 3].map(() => new Builder()), shopB = new Builder(), resB = new Builder(), plainB = new Builder(), roofB = new Builder(), tileB = new Builder();
  const shops=planShops(OSM.signs,OSM);
  // Seçili mağazalar vitrin yerine girilebilir, döşenmiş dükkân olur (dukkan-ici.js).
  const interiors=createShopInteriors({scene,insideBuilding,lowPower});
  // Blender modülleri: balkon, klima, tente, çanak anten (cephe-dekor.js, models/moduller/*.glb)
  const decor=createFacadeDecor({scene,lowPower});
  const displays=[new Builder(),new Builder()];
  function shopWindow(ax,az,bx,bz){
    for(const {name,x,z,a,width,tile,bg} of shops.layout(ax,az,bx,bz)){
      if(interiors.claim({name,x,z,a,width,bg}))continue;
      const dx=Math.cos(a),dz=-Math.sin(a);
      function frame(color,u,y,v,w,h,d){
        box(color,x+dx*u-dz*v,y,z+dz*u+dx*v,w,h,d,a);
      }
      const trim=tile===1?0xbcb7ad:tile===13?0x827969:0x343334;
      const count=Math.max(1,Math.round(width/3.18)),pane=width/count;
      for(let j=0;j<count;j++){
        const door=count>1&&j===Math.floor(count/2);
        // Bir markanın vitrini boyunca ürün grubu aynı kalır.
        let cell=tile;
        if(door)cell=0;
        else if(tile===19&&name==='Siena Gold'&&j===0)cell=9;
        else if(tile===13&&j>0)cell=j%3===1?6:17;
        else if(tile===6&&j>0)cell=j%2?13:17;
        else if(tile===10&&j>0)cell=21;
        else if(tile===15&&j>0)cell=22;
        else if(tile===7&&j>0)cell=12;
        const grid=cell>=16?3:4,atlas=cell>=16?1:0;
        const index=cell-16*atlas;
        const u=index%grid/grid,v=1-(1+Math.floor(index/grid))/grid;
        const start=j*pane-width/2,end=start+pane;
        const mirror=j%2===1&&!door,lo=u+.005,hi=u+1/grid-.005;
        displays[atlas].wall(x+dx*start,z+dz*start,x+dx*end,z+dz*end,
          door ? .065 : .145,3.16,mirror?hi:lo,mirror?lo:hi,v+.005,v+1/grid-.005,white);
        frame(trim,start,1.64,.055,.085,3.15,.125);
        if(door){
          for(const k of [-1,1])frame(0x9c9c91,start+pane/2+k*.11,1.24,.08,.033,.61,.066);
          frame(0x383c3b,start+pane/2,.083,.25,pane*.83,.021,.53);
        }else frame(trim,start+pane/2,.097,.076,pane,.185,.16);
      }
      frame(trim,width/2,1.64,.055,.085,3.15,.125);
      frame(bg,0,3.66,.038,width,1.1,.155);
      frame(trim,0,3.14,.085,width,.088,.25);
      if(name==='Burger King'||name==='İpek'||name==='Ayla Tantuni'){
        const col=name==='Burger King'?0x213c72:0x842b23;
        frame(col,0,2.99,.61,width,.115,1.23);
        frame(col,0,2.855,1.19,width,.225,.085);
      }
      if(tile===19&&['Mira Diamond','Siena Gold','AKAY','Liz Kuyumculuk','mardeluz','EFES','Efes'].includes(name)){
        // Alt vitrin önündeki pirinç çerçeve, kadife teşhir standı ve kolye dizileri.
        const fabric=name==='AKAY'||name==='mardeluz'?0x291e20:0xf1e4c7;
        for(let j=0;j<count;j++){
          if(count>1&&j===Math.floor(count/2))continue;
          const center=(j+.5)*pane-width/2;
          frame(bg,center,.413,.19,pane-.12,.665,.401);
          frame(0xc19758,center,.77,.216,pane-.12,.053,.451);
          frame(0x2d2924,center,1.02,.118,pane-.12,.46,.153);
          frame(0xc19758,center,1.31,.193,pane-.12,.035,.396);
          for(let k=-2;k<=2;k++){
            const off=center+k*pane*.176;
            frame(fabric,off,.94,.288,pane*.124,.3,.136);
            frame(fabric,off,1.12,.25,pane*.084,.135,.093);
            for(let l=-3;l<=3;l++)frame(0xe8b75e,off+l*.031,.926+l*l*.018,.363,.037,.034,.014);
          }
        }
      }
      if(name==='Greyder'||name==='Koton'||name==='Burger King'){
        const dark=name==='Burger King'?0x363639:0x292d31;
        frame(dark,0,5.5,.067,width,2.63,.21);
        for(let h=4.35;h<6.81;h+=.32)frame(0x15191b,0,h,.18,width,.024,.028);
      }
    }
  }
  const roofCol = [colorOf(0xd6d3cc), colorOf(0xc9c6bf), colorOf(0xe0ddd6), colorOf(0xbfbab0)];
  let windowsLit = 0;
  // Yalı Bulvarı'nın denize bakan ilk sırası: beyaz-gri cepheler, cephe boyunca balkon (belediye fotoğrafları).
  const YALI = [0xf6f5f1, 0xf1f1ef, 0xe6e8e9, 0xf3efe6, 0xdcdfe1, 0xf7f6f3, 0xcdd2d5, 0xefe4d3];
  for (const { b, poly, area, idx } of prepared) {
    if (b.alaybey || b.carsiCami || b.simge) continue; // simgeler.js elle modelliyor
    const r1 = hash(b.s + 1), r2 = hash(b.s + 7), r3 = hash(b.s + 13);
    const [ycx, ycz] = centroid(poly), yali = !b.t && (b.l || 1) >= 4 && Math.hypot(ycx, ycz) < 1300 && coastDist(ycx, ycz) < 135;
    const h = b.t === 'mosque' ? Math.max(b.h, 9) : b.h, mh = b.mh || 0, levels = b.l || 1;
    const col = colorOf(b.t === 'mosque' ? 0xeae4d6 : b.t === 'school' ? pick([0xeed9a7, 0xe9c79a, 0xf0e1c0]) : yali ? YALI[Math.floor(r1 * YALI.length)] : PALETTE[Math.floor(r1 * PALETTE.length)]);
    if (b.t === 'roof') { // sundurma / kanopi
      plainB.flat(poly, h, col, 4); plainB.flat(poly, mh, col, 4, true);
      for (let i = 0; i < poly.length; i++) { const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % poly.length]; plainB.wall(ax, az, bx, bz, mh, h, 0, 1, 0, 1, col); }
      for (const [x, z] of poly) cyl(0x8c9194, x, mh / 2, z, .12, mh);
      continue;
    }
    const shop = !!b.shop && levels > 1;
    const gh = Math.min(h, shop ? 4.2 : 3.2);
    const [bcx, bcz] = centroid(poly);
    const inBahcelievler = bcx > 95 && bcx < 370 && bcz < -875 && bcz > -1320;
    const pitched = !shop && !inBahcelievler && levels <= 4 && area < 340 && !b.t && (levels <= 2 ? r2 < .72 : r2 < .38);
    const style = b.t === 'school' ? 1 : b.t === 'government' || area > 2500 ? 3 : r3 < .42 ? 0 : r3 < .81 ? 2 : r3 < .94 ? 1 : 3;
    const colOff = Math.floor(r2 * 4), rowOff = Math.floor(r1 * 4);
    const mosque = b.t === 'mosque';
    for (let i = 0; i < poly.length; i++) {
      const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % poly.length];
      const L = Math.hypot(bx - ax, bz - az);
      const nb = L >= 2.4 ? Math.max(1, Math.round(L / BAY)) : 0;
      if (mosque) { plainB.wall(ax, az, bx, bz, 0, h, 0, 1, 0, 1, col); continue; }
      const u0 = nb ? colOff / 4 : .01, u1 = nb ? (colOff + nb) / 4 : .05;
      if(isFoodFront(ax,az,bx,bz)){
        // Tezgâh, üst tabela ve tenteyi sokak1690.js kurar.
      }else if(bookFront(b,ax,az,bx,bz)){
        // Bu cephe kitabevinin gerçek açıklıklı doğramasıyla çizilir.
      }else if(shop&&inBazaar((ax+bx)/2,(az+bz)/2)&&nb&&gh===4.2&&!insideBuilding((ax+bx)/2-(bz-az)/L,(az+bz)/2+(bx-ax)/L,0,idx)){
        shopWindow(ax,az,bx,bz);
      }else if (shop && !nb) plainB.wall(ax, az, bx, bz, 0, gh, 0, 1, 0, 1, col); // dar köşe duvarı: düz sıva
      else if (shop) shopB.wall(ax, az, bx, bz, 0, gh, nb ? colOff / 4 : .003, nb ? (colOff + nb) / 4 : .008, 0, 1, white);
      else resB.wall(ax, az, bx, bz, 0, gh, nb ? (colOff % 2) / 4 : .01, nb ? (colOff % 2 + nb) / 4 : .05, 0, 1, col);
      if (h > gh + .3) facB[style].wall(ax, az, bx, bz, gh, h, u0, u1, rowOff / 4, (rowOff + Math.max(1, levels - 1)) / 4, col);
      // Klima dış üniteleri: pencere yanına (stil 0) ya da balkon korkuluğu önüne (stil 2)
      if (!lowPower && nb && levels >= 2 && h > gh + 2 && (style === 0 || style === 2) && !insideBuilding((ax + bx) / 2 - (bz - az) / L * 1.6, (az + bz) / 2 + (bx - ax) / L * 1.6, 0, idx)) {
        const fh = (h - gh) / (levels - 1), bl = L / nb;
        for (let k = 0; k < nb; k++) for (let f = 0; f < levels - 1; f++) {
          if (hash(b.s * 7.31 + i * 13.7 + k * 3.1 + f * 1.7) > .07) continue;
          const y = gh + f * fh; if (y + 1.2 > h) continue;
          if (style === 0) decor.onWall('klima', ax, az, bx, bz, (k + .15) * bl, y + .45, .02);
          else decor.onWall('klima', ax, az, bx, bz, (k + .7) * bl, y + .12, .03);
        }
      }
      if (!pitched) { // korkuluk duvarı (iç ve dış yüz)
        plainB.wall(ax, az, bx, bz, h, h + .8, 0, 1, 0, 1, col);
        plainB.wall(bx, bz, ax, az, h, h + .8, 0, 1, 0, 1, roofCol[0]);
      }
      if (h > 6) windowsLit += nb;
    }
    if (pitched) {
      const [cx, cz] = centroid(poly), apex = h + Math.min(.32 * Math.sqrt(area), 3.6), rc = colorOf(pick([0xffffff, 0xf0e4dc, 0xe6d0c6]));
      for (let i = 0; i < poly.length; i++) { const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % poly.length]; tileB.tri3([ax, h, az], [bx, h, bz], [cx, apex, cz], rc, 4); }
    } else {
      roofB.flat(poly, h + .03, roofCol[Math.floor(r3 * 4)], 8);
      // Çatı ekipmanı: güneş enerjili su ısıtıcıları, su depoları, asansör kulübeleri
      if (area > 45 && !lowPower) {
        const bb = bboxOf(poly), count = Math.min(7, 1 + Math.floor(area / 90));
        for (let k = 0; k < count; k++) {
          let x = 0, z = 0, ok = false;
          for (let tries = 0; tries < 8 && !ok; tries++) { x = bb[0] + 1.5 + hash(b.s * 31 + k * 7 + tries) * (bb[2] - bb[0] - 3); z = bb[1] + 1.5 + hash(b.s * 17 + k * 13 + tries * 3) * (bb[3] - bb[1] - 3); ok = pip(x, z, poly) && pip(x + 1.2, z + 1.2, poly) && pip(x - 1.2, z - 1.2, poly); }
          if (!ok) continue;
          const kind = hash(b.s + k * 3.7);
          if (kind < .5) { // güneş paneli + depo (güneye bakar)
            box(0x2c3d52, x, h + 1.0, z + .2, 1.1, .06, 2.0, 0, .6); box(0x8d9295, x, h + .55, z + .2, 1.1, .9, .06);
            put('cyl', 0xf1f0ec, x, h + 1.75, z - .7, .3, 1.4, .3, 0, 0, Math.PI / 2);
          } else if (kind < .75) { cyl(pick([0x2f2f2f, 0xf0efe9, 0x4f6c88]), x, h + .7, z, .6, 1.4); }
          else if (kind < .9 && k === 0) { box(roofCol[2].getHex(), x, h + 1.3, z, 3, 2.6, 2.6); }
          else if (kind < .95) decor.add('klima', x, h + .05, z, hash(b.s + k) * 6.28);
          else decor.add('anten', x, h, z, hash(b.s * 3 + k) * 6.28);
        }
      }
    }
    // Balkonlar
    if (!lowPower && !b.model && !(b.s===343&&b.p.includes(-46.8)) && levels >= 3 && !mosque && (yali || style === 2 || style === 0 && r1 < .6)) {
      const edges = [];
      for (let i = 0; i < poly.length; i++) { const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % poly.length]; const L = Math.hypot(bx - ax, bz - az); if (L >= 6) edges.push([L, ax, az, bx, bz]); }
      edges.sort((a, c) => c[0] - a[0]);
      // Yalı'da yalnız denize bakan yüz: cephe boyunca, daha geniş ve az parçayla.
      const yuzler = yali ? edges.filter(([L, ax, az, bx, bz]) => { const mx = (ax + bx) / 2, mz = (az + bz) / 2; return coastDist(mx - (bz - az) / L * 6, mz + (bx - ax) / L * 6) < coastDist(mx, mz) - 3.5; }) : edges;
      for (const [L, ax, az, bx, bz] of yuzler.slice(0, 2)) {
        const nx = -(bz - az) / L, nz = (bx - ax) / L, mx = (ax + bx) / 2, mz = (az + bz) / 2;
        if (insideBuilding(mx + nx * 3, mz + nz * 3, 0, idx)) continue;
        const ry = Math.atan2(-(bz - az), bx - ax), bw = yali ? Math.min(L * .86, 20) : Math.min(L * .55, 9), railC = style === 2 ? 0x8fa9b3 : 0x8d9599;
        for (let f = 0; f < levels - 1; f++) {
          const y = gh + f * (h - gh) / (levels - 1) + .02; if (y + 1 > h) break;
          const nseg = Math.max(1, Math.round(bw / (yali ? 3.6 : 2.4))), seg = bw / nseg, kind = (yali ? r2 < .16 : style === 2) ? 'balkon-cam' : r1 < .3 ? 'balkon-ferforje' : 'balkon-beton';
          for (let j = 0; j < nseg; j++) decor.onWall(kind, ax, az, bx, bz, (L - bw) / 2 + (j + .5) * seg, y - .08, 0, seg / 2.4);
        }
      }
    }
    // Dükkân tenteleri (Çarşı yönergesine yakın ekru/krem/koyu yeşil ağırlıklı palet)
    if (shop && !lowPower) {
      for (let i = 0; i < poly.length; i++) {
        const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % poly.length]; const L = Math.hypot(bx - ax, bz - az); if (L < 4) continue;
        const nx = -(bz - az) / L, nz = (bx - ax) / L, mx = (ax + bx) / 2, mz = (az + bz) / 2;
        if (insideBuilding(mx + nx * 2.5, mz + nz * 2.5, 0, idx) || hash(b.s + i) < .45) continue;
        if(bookFront(b,ax,az,bx,bz))continue;
        if(inBazaar(mx,mz))continue;
        const ry = Math.atan2(-(bz - az), bx - ax);
        const awningCol = pick([0xf0ead8, 0xe8e0cb, 0xf3efe2, 0x375d4f, 0x8a4337, 0xdfd5bd]);
        decor.onWall('tente', ax, az, bx, bz, L / 2, 3.55, 0, L * .78, awningCol);
      }
    }
    if (mosque) {
      const [cx, cz] = centroid(poly), r = Math.min(.3 * Math.sqrt(area), 9);
      const dome = new T.Mesh(new T.SphereGeometry(r, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x8e979c, { roughness: .45, metalness: .35 }));
      dome.position.set(cx, h + 1.2, cz); dome.castShadow = true; scene.add(dome);
      cyl(0xe4ddcc, cx, h + .6, cz, r * 1.02, 1.2);
      put('cone', 0xc8a64a, cx, h + 1.2 + r + .7, cz, .12, 1.4, .12);
      let far = poly[0], fd = 0; for (const p of poly) { const d = Math.hypot(p[0] - cx, p[1] - cz); if (d > fd) { fd = d; far = p; } }
      const mxp = far[0] + (cx - far[0]) / fd * 2.2, mzp = far[1] + (cz - far[1]) / fd * 2.2, mhgt = h + 24;
      put('cyl', 0xeee8da, mxp, mhgt / 2, mzp, 1.25, mhgt, 1.25);
      cyl(0xdcd4c2, mxp, mhgt * .78, mzp, 1.9, .5); cyl(0xdcd4c2, mxp, mhgt * .78 + 1.6, mzp, 1.35, 3.0);
      put('cone', 0x7f888d, mxp, mhgt + 3.2, mzp, 1.35, 6.4, 1.35);
    }
  }
  // Migros'un cam cephesinde dükkân dokusunu kullan.
  shopB.wall(-10.2,-655.824,-31.505,-658.717,.08,3.34,0,1,0,1,white);
  facB.forEach((bld, i) => bld.mesh(facadeMats[i])); shopB.mesh(shopMat); resB.mesh(resMat); plainB.mesh(plainMat); roofB.mesh(roofMat, { cast: false }); tileB.mesh(tileMat);

  // ---------------------------------------------------------------- iskele
  const PIER_Y = .5;
  function textSign(text, x, y, z, width, height, rotation = 0, bg = '#f5efd7', fg = '#3b6251') {
    const c = canvas(512, 96), g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, 512, 96); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '700 ' + (text.length > 19 ? '30' : text.length > 12 ? '36' : text.length<4?'67':'44') + 'px Arial';
    if(width/height<3) {g.translate(256,51);g.scale(512/96*height/width,1);g.fillText(text,0,0,90*width/height)}
    else g.fillText(text,256,51,480);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = maxAnisotropy;
    const mesh = new T.Mesh(new T.PlaneGeometry(width, height), new T.MeshStandardMaterial({ map: t, roughness: .8, side: T.DoubleSide, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0 }));
    mesh.position.set(x, y, z); mesh.rotation.y = rotation; scene.add(mesh); signMats.push(mesh.material); return mesh;
  }
  let pierBenches = [];
  const signMats = [];
  const displayMats=['carsi-cepheler','carsi-vitrinler'].map((file,i)=>{
    const map=detailLoader.load('./models/'+file+'.png');
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=maxAnisotropy;
    const material=new T.MeshStandardMaterial({map,roughness:.29,emissiveMap:map,emissive:0xfff7e8,emissiveIntensity:.25});
    displays[i].mesh(material,{cast:false});
    return material;
  });
  const signal=createCrossing(scene,box,cyl,textSign);
  const bookstore=createBookstore(scene);
  const {guests:cafeGuests,parkedCars,seats:cafeSeats,bar:cafeBar}=createCafe(scene,textSign);
  if (pierPoly) {
    const deck = new Builder(), dc = colorOf(0xe8e3d6);
    buildStand({floor:PIER_Y,box,cyl,textSign});
    deck.flat(pierPoly, PIER_Y, dc, 4);
    for (let i = 0; i < pierPoly.length; i++) { const [ax, az] = pierPoly[i], [bx, bz] = pierPoly[(i + 1) % pierPoly.length]; deck.wall(ax, az, bx, bz, -2, PIER_Y, 0, Math.hypot(bx - ax, bz - az) / 4, 0, .6, colorOf(0xb8b2a2)); }
    deck.mesh(groundMat);
    const roof = new Builder(), rc = colorOf(0xf3f1ea), y0 = 6.2, y1 = 6.75;
    const tris = triangulate(pierPoly);
    roof.flat(pierPoly, y1, rc, 4, false, tris);
    for (let i = 0; i < pierPoly.length; i++) { const [ax, az] = pierPoly[i], [bx, bz] = pierPoly[(i + 1) % pierPoly.length]; roof.wall(ax, az, bx, bz, y0, y1, 0, 1, 0, 1, colorOf(0x4f7f86)); }
    roof.mesh(plainMat);
    const under = new Builder(); under.flat(pierPoly, y0, colorOf(0xf4f2ec), 1.2, true, tris);
    under.mesh(new T.MeshStandardMaterial({ vertexColors: true, roughness: .9, emissive: 0x6b675e, emissiveIntensity: 1 }), { cast: false });
    // Saçak altında aydınlatma şeritleri
    for (let k = 0; k < 6; k++) { const t = k / 5; box(0xfff3d6, 8 + t * 34, y0 - .04, 14 + t * 44, 9, .05, .35, -.9, 0, lampHeadMat); }
    const [pcx, pcz] = centroid(pierPoly);
    for (const [x, z] of pierPoly) { const d = Math.hypot(pcx - x, pcz - z) || 1; cyl(0xe9e7e1, x + (pcx - x) / d * 1.4, (PIER_Y + y0) / 2, z + (pcz - z) / d * 1.4, .24, y0 - PIER_Y); }
    // korkuluklar (kara tarafı hariç)
    for (let i = 0; i < pierPoly.length; i++) {
      const [ax, az] = pierPoly[i], [bx, bz] = pierPoly[(i + 1) % pierPoly.length]; const L = Math.hypot(bx - ax, bz - az);
      const mx = (ax + bx) / 2, mz = (az + bz) / 2; if (i === 0 || pip(mx, mz, land) || coastDist(mx, mz) < 9) continue;
      const nx = -(bz - az) / L, nz = (bx - ax) / L, ry = Math.atan2(-(bz - az), bx - ax);
      box(0x58707a, mx - nx * .25, PIER_Y + 1.05, mz - nz * .25, L, .07, .07, ry); box(0x9fb8c0, mx - nx * .25, PIER_Y + .55, mz - nz * .25, L, .95, .03, ry, 0, glassMat);
    }
    // Giriş ve deniz tarafı tabelaları
    textSign('KARŞIYAKA', pcx + 14, 7.3, pcz + 18, 10, 1.2, Math.atan2(.6, .8), '#24505a', '#f4efe0');
    // Karakteristik kiremit kırma çatı + bekleme salonu yan kanatları + baba & can simidi detayları
    const pierYaw = Math.atan2(-(58.5 - 41.1), 54.3 - 22.9);
    const pierTile = new Builder(), pRc = colorOf(0xf2e4dc);
    const hallCx = 27.5, hallCz = 38.5, hw = 18.5, hd = 24.5, ridge = 10.35, eaveY = y1;
    const cp = Math.cos(pierYaw), sp = Math.sin(pierYaw);
    const pPt = (u, w, y) => [hallCx + cp * u + sp * w, y, hallCz - sp * u + cp * w];
    const cNW = pPt(-hw, -hd, eaveY), cNE = pPt(hw, -hd, eaveY), cSE = pPt(hw, hd, eaveY), cSW = pPt(-hw, hd, eaveY);
    const rN = pPt(0, -hd * .42, ridge), rS = pPt(0, hd * .42, ridge);
    pierTile.tri3(cNW, cNE, rN, pRc, 4);
    pierTile.tri3(cSW, cSE, rS, pRc, 4);
    pierTile.tri3(cNW, cSW, rS, pRc, 4); pierTile.tri3(cNW, rS, rN, pRc, 4);
    pierTile.tri3(cNE, cSE, rS, pRc, 4); pierTile.tri3(cNE, rS, rN, pRc, 4);
    pierTile.mesh(tileMat);
    // İskele yan bekleme / gişe kanatları (orta yürüyüş aksı [14,8]->[30,42] açık kalır)
    for (const [wu, wd, wLen] of [[-12.5, -3.5, 11], [11.5, -5.5, 10]]) {
      const [wx, , wz] = pPt(wu, wd, 0);
      box(0xf0e7d5, wx, PIER_Y + 2.1, wz, 4.2, 4.2, wLen, pierYaw);
      box(0x5b3f2b, wx, PIER_Y + 2.25, wz, 4.32, 2.2, wLen * .78, pierYaw);
      box(0x2a454d, wx, PIER_Y + 2.25, wz, 4.38, 1.9, wLen * .72, pierYaw);
      box(0x24505a, wx, PIER_Y + 4.05, wz, 4.4, .35, wLen + .2, pierYaw);
    }
    // İskele deniz kenarı dökme demir babaları ve can simitleri
    for (let i = 0; i < pierPoly.length; i++) {
      const [pax, paz] = pierPoly[i], [pbx, pbz] = pierPoly[(i + 1) % pierPoly.length];
      const segL = Math.hypot(pbx - pax, pbz - paz);
      const mx = (pax + pbx) / 2, mz = (paz + pbz) / 2;
      if (i === 0 || pip(mx, mz, land) || coastDist(mx, mz) < 9 || segL < 7) continue;
      const snx = -(pbz - paz) / segL, snz = (pbx - pax) / segL, sry = Math.atan2(-(pbz - paz), pbx - pax);
      for (const t of [.25, .75]) {
        const bx0 = pax + (pbx - pax) * t - snx * .65, bz0 = paz + (pbz - paz) * t - snz * .65;
        cyl(0x2b3033, bx0, PIER_Y + .3, bz0, .2, .6);
        cyl(0x2b3033, bx0, PIER_Y + .62, bz0, .27, .12);
      }
      box(0xd64538, mx - snx * .34, PIER_Y + .68, mz - snz * .34, .65, .65, .14, sry);
      box(0xf7f4ea, mx - snx * .36, PIER_Y + .68, mz - snz * .36, .35, .35, .15, sry);
    }
    // Saçak altı ahşap/demir banklar (benches dizisi tanımlandıktan sonra eklenir)
    pierBenches = [[-7.2, 6.5], [10.5, 4.5], [-6.5, -12.5]].map(([bu, bd]) => {
      const [bx0, , bz0] = pPt(bu, bd, 0);
      return [bx0, bz0, pierYaw + (bu < 0 ? Math.PI / 2 : -Math.PI / 2)];
    });
  }

  // ---------------------------------------------------------------- dükkân tabelaları (gerçek dükkân adları, OSM)
  function drawSigns(list) {
    const SW = 384, SH = 56, COLS = 5, ROWS = 36, PER = COLS * ROWS, AT = 2048;
    const palette = [['#24453b', '#f4efe0'], ['#7a2e2a', '#fff6e6'], ['#1f3556', '#f1f4f8'], ['#f3efe4', '#2a3b33'], ['#262626', '#e8c76a'], ['#a5502f', '#fff3e4'], ['#ffffff', '#b23a2e'], ['#2f6b4f', '#ffffff']];
    for (let a = 0; a * PER < list.length; a++) {
      const c = canvas(AT, AT), g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle';
      const bld = new Builder(), part = list.slice(a * PER, (a + 1) * PER);
      part.forEach((sg, k) => {
        const col = k % COLS, row = Math.floor(k / COLS);
        const [bg,fg]=sg.bg?[sg.bg,sg.fg]:inBazaar(sg.x,sg.z)?palette[4]:palette[Math.floor(hash(k + a * 1000 + sg.x) * palette.length)];
        const w=Math.min(sg.w,sg.bg?Math.max(4.2,sg.t.length*.43):5.5),hgt=sg.bg ? .87 : .8,used=Math.min(SW,Math.round(SH*w/hgt));
        const px = col * SW, py = row * SH;
        g.fillStyle = bg; g.fillRect(px, py, used, SH); g.fillStyle = fg; g.font = '700 34px Arial';
        if(sg.bg)g.font=(/Koton|Greyder/.test(sg.t)?'500 37px Georgia':'bold 34px Arial');
        g.fillText(/Watsons|Blackspade|Atasun Optik/.test(sg.t)?sg.t:sg.t.toLocaleUpperCase('tr-TR'), px + used / 2, py + SH / 2 + 2, used - 14);
        const u0 = px / AT, u1 = (px + used) / AT, v1 = 1 - py / AT, v0 = 1 - (py + SH) / AT;
        const th = sg.a, rx = Math.cos(th), rz = -Math.sin(th), nx = Math.sin(th), nz = Math.cos(th);
        const x = sg.x + nx * .07, z = sg.z + nz * .07, y = sg.y;
        const i0 = bld.vert(x - rx * w / 2, y - hgt / 2, z - rz * w / 2, nx, 0, nz, u0, v0, white), i1 = bld.vert(x + rx * w / 2, y - hgt / 2, z + rz * w / 2, nx, 0, nz, u1, v0, white);
        const i2 = bld.vert(x + rx * w / 2, y + hgt / 2, z + rz * w / 2, nx, 0, nz, u1, v1, white), i3 = bld.vert(x - rx * w / 2, y + hgt / 2, z - rz * w / 2, nx, 0, nz, u0, v1, white);
        bld.i.push(i0, i1, i2, i0, i2, i3);
        if(!sg.bg)box(0x2d3134, sg.x - nx * .02, y, sg.z - nz * .02, w + .16, hgt + .14, .12, th);
      });
      const t = toTex(c, { repeat: false }); t.anisotropy = maxAnisotropy;
      const sm = new T.MeshStandardMaterial({ map: t, roughness: .6, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0 });
      signMats.push(sm); bld.mesh(sm, { cast: false });
    }
  }
  drawSigns(shops.all());

  // ---------------------------------------------------------------- tramvay hattı + katener + durak sundurmaları
  const railPieces = OSM.rails.map(P);
  {
    const bed = new Builder(), rails = new Builder(), bc = colorOf(0xffffff), rc = colorOf(0xffffff);
    const wirePos = [];
    for (const pts of railPieces) {
      bed.ribbon(pts, 3.1, .075, bc, 2, 2);
      rails.ribbon(pts, .09, .13, rc, 4, 0, .72);
      rails.ribbon(pts, .09, .13, rc, 4, 0, -.72);
      for (let i = 0; i < pts.length - 1; i++) {
        wirePos.push(pts[i][0], 5.45, pts[i][1], pts[i + 1][0], 5.45, pts[i + 1][1]);
      }
      if (!lowPower) {
        const rp = makePath(pts), stp = { x: 0, z: 0, dx: 0, dz: 0 };
        for (let s = 14; s < rp.len - 8; s += 38) {
          samplePath(rp, s, stp);
          const nx = -stp.dz, nz = stp.dx, px = stp.x + nx * 2.1, pz = stp.z + nz * 2.1;
          if (!pip(px, pz, land) || insideBuilding(px, pz, .6) || nearCarRoad(px, pz, .2)) continue;
          const ry = Math.atan2(-stp.dz, stp.dx);
          cyl(0x3b4846, px, 2.95, pz, .11, 5.9);
          box(0x3b4846, stp.x + nx * 1.05, 5.65, stp.z + nz * 1.05, .08, .08, 2.25, ry);
          box(0x566462, stp.x, 5.48, stp.z, .12, .12, .25, ry);
        }
      }
    }
    bed.mesh(grassMat, { cast: false }); rails.mesh(railMat, { cast: false });
    if (wirePos.length) {
      const wg = new T.BufferGeometry();
      wg.setAttribute('position', new T.Float32BufferAttribute(wirePos, 3));
      scene.add(new T.LineSegments(wg, new T.LineBasicMaterial({ color: 0x3b4448, transparent: true, opacity: .65 })));
    }
    // Kısa tramvay durak peronlarına turkuaz-cam durak sundurmaları
    for (const a of OSM.areas) {
      if (a.k !== 'platform') continue;
      const poly = P(a.p); if (poly.length < 3) continue;
      let maxL = 0, bx0 = 0, bz0 = 0, bang = 0;
      for (let i = 0; i < poly.length; i++) {
        const [p1x, p1z] = poly[i], [p2x, p2z] = poly[(i + 1) % poly.length];
        const L = Math.hypot(p2x - p1x, p2z - p1z);
        if (L > maxL) { maxL = L; bang = Math.atan2(-(p2z - p1z), p2x - p1x); }
      }
      if (maxL < 12 || maxL > 65) continue;
      [bx0, bz0] = centroid(poly);
      const sw = Math.min(8.5, maxL * .35);
      box(0x23a3a0, bx0, 2.82, bz0, sw, .16, 2.1, bang);
      box(0xd7e1e3, bx0, 2.71, bz0, sw - .15, .05, 1.95, bang, 0, glassMat);
      for (const side of [-1, 1]) {
        const sx = bx0 + Math.cos(bang) * (sw * .44 * side), sz = bz0 - Math.sin(bang) * (sw * .44 * side);
        cyl(0x384549, sx, 1.55, sz, .06, 2.5);
      }
      box(0x9fb8c0, bx0 - Math.sin(bang) * .75, 1.5, bz0 - Math.cos(bang) * .75, sw - .2, 2.1, .05, bang, 0, glassMat);
      box(0x6d5d4b, bx0, .74, bz0, sw * .55, .06, .42, bang);
    }
  }
  function chainRails(list = railPieces) {
    const pieces = list.map(p => p.slice()); pieces.sort((a, b) => makePath(b).len - makePath(a).len);
    let chain = pieces.shift(); let grown = true;
    const near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 4;
    while (grown) {
      grown = false;
      for (let i = 0; i < pieces.length; i++) {
        const p = pieces[i], s0 = p[0], s1 = p[p.length - 1], c0 = chain[0], c1 = chain[chain.length - 1];
        if (near(s0, c1)) chain = chain.concat(p.slice(1)); else if (near(s1, c1)) chain = chain.concat(p.slice(0, -1).reverse());
        else if (near(s1, c0)) chain = p.slice(0, -1).concat(chain); else if (near(s0, c0)) chain = p.slice(1).reverse().concat(chain); else continue;
        pieces.splice(i, 1); grown = true; break;
      }
    }
    return makePath(chain);
  }

  // ---------------------------------------------------------------- ağaçlar, palmiyeler, lambalar, banklar
  const colors = { wood: 0x8c7653, iron: 0x47534c };
  const branches=foliage();
  geo.branch=new T.PlaneGeometry();
  // Ekseni boyunca eğilen, orta damardan yanlara sarkan palmiye yaprağı.
  geo.frond=new T.PlaneGeometry(1,1,2,8);
  const blades=geo.frond.attributes.position;
  for(let i=0;i<blades.count;i++){
    const t=.5-blades.getY(i),u=blades.getX(i);
    blades.setXYZ(i,u,.23*Math.sin(t*Math.PI)-.2*t*t-Math.abs(u)*.19,t);
  }
  geo.frond.computeVertexNormals();
  const palmLeaf=new T.MeshStandardMaterial({side:T.DoubleSide,alphaTest:.35,roughness:.85,
    map:simpleTexture(512,(g,n)=>{
      g.fillStyle='#8e8b51';g.fillRect(n/2-5,0,10,n);
      for(let i=0;i<62;i++)for(const sign of [-1,1]){
        const t=i/62,y=t*466+16;
        const w=sign*(205+Math.sin(i*11)*23)*Math.pow(Math.sin(t*Math.PI),.6);
        g.fillStyle='hsl('+(78+i%21)+',35%,'+(28+i*17%21)+'%)';
        g.beginPath();g.moveTo(256,y);
        g.quadraticCurveTo(256+w*.52,y+5,256+w,y+60);
        g.quadraticCurveTo(256+w*.58,y+19,256,y+10);g.fill();
      }
    })});
  const palmDry=palmLeaf.clone();palmDry.color.setHex(0xb08a58);
  const bark=new T.MeshStandardMaterial({map:simpleTexture(256,(g,n)=>{
    g.fillStyle='#75614a';g.fillRect(0,0,n,n);
    for(let y=-12;y<n;y+=8)for(let x=-8;x<n;x+=16){
      const cx=x+(y%16>0?8:0);
      g.fillStyle='hsl(32,14%,'+(35+5*Math.sin(x*57+y))+'%)';
      g.beginPath();g.moveTo(cx-8,y);g.lineTo(cx,y-6);g.lineTo(cx+8,y);g.lineTo(cx,y+7);g.fill();
      g.strokeStyle='#5a4f42';g.stroke();
    }
  }),roughness:1});
  bark.map.repeat.y=2;
  function palm(x, z, h = 10, y0 = 0, hafif = false) { // hafif: sık dizilen bulvar palmiyeleri
    dikili.push([x,z]);
    cyl(0x88775a, x, y0 + h / 2, z, .31, h,bark); put('cone',0x88775a,x,y0+.85,z,.43,1.7,.43,0,0,0,bark);
    put('ico', 0x54603c, x, y0 + h - .1, z, .5, .55, .5);
    const fronds = hafif ? 7 : lowPower ? 8 : 12;
    for (let j = 0; j < fronds; j++) {
      const a = j / fronds * Math.PI * 2 + rnd() * .25, len = 3.5 + rnd() * 1.4;
      put('frond',0xffffff,x,y0+h,z,1.6,len,len,.12+Math.sin(j)*.27,a,0,palmLeaf);
      put('frond',0xffffff,x,y0+h+.14,z,1.45,len*.83,len*.79,-.54+.3*Math.sin(j*7),a+.72,.12,palmLeaf);
    }
    // Sarkan alt yapraklar ve kurumuş etek (Washingtonia); rastgele sayı dizisine dokunmaz.
    if(!lowPower){const k=x*1.7+z*.9;
      for(let j=0,n=hafif?5:7;j<n;j++){const a=k+j*6.283/n;
        put('frond',0xffffff,x,y0+h-.12,z,1.55,3.3,3.3,.62+.16*Math.sin(j*5+k),a,0,palmLeaf);
        put('frond',0xffffff,x+Math.sin(a)*.2,y0+h-.3,z+Math.cos(a)*.2,1.25,1.9,1.9,1.22+.1*Math.sin(j*3),a,0,palmDry);
      }
    }
  }
  // Yerleşim için kullanılan rastgele sayı dizisini değiştirmeden kabuk üret.
  const trunkMat = new T.MeshStandardMaterial({roughness:1,map:simpleTexture(512,(g,n)=>{
    let seed=38;
    const rand=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
    g.fillStyle='#766454';g.fillRect(0,0,n,n);
    for(let i=0;i<3800;i++){
      const x=n*rand(),y=n*rand(),w=1+rand()**3*23,h=4+rand()*w*4;
      g.fillStyle=rand()<.55?'rgba(40,29,20,.33)':'rgba(198,182,146,.28)';
      for(const u of [x,x-n,x+n]){
        g.beginPath();g.moveTo(u,y);
        g.lineTo(u+w*.65,y+h*.35);g.lineTo(u+w*.45,y+h);
        g.lineTo(u-w*.35,y+h*.59);g.closePath();g.fill();
      }
    }
    const shade=g.createLinearGradient(0,0,0,n);
    shade.addColorStop(0,'#201a1677');shade.addColorStop(.55,'#201a1600');shade.addColorStop(1,'#19150ecc');
    g.fillStyle=shade;g.fillRect(0,0,n,n);
  })});
  geo.trunk=new T.CylinderGeometry(.53,1,1,12,6);
  const trunkPos=geo.trunk.attributes.position;
  for(let i=0;i<trunkPos.count;i++){
    const t=trunkPos.getY(i)+.5,x=trunkPos.getX(i),z=trunkPos.getZ(i);
    const r=1+.07*Math.sin(Math.atan2(x,z)*5+t*3)+.33*(1-t)**9;
    trunkPos.setXYZ(i,x*r+.24*Math.sin(t*6),t-.5,z*r+t*t*.4);
  }
  geo.trunk.computeVertexNormals();
  function tree(x, z, h = 7, y0 = 0) {
    dikili.push([x,z]);
    const angle=x*12.3+z*4.7, radius=.205+.032*Math.cos(angle);
    put('trunk',0xffffff,x,y0+h*.35,z,radius,h*.7,radius,0,angle,0,trunkMat);
    if(!lowPower)for(let j=0;j<3;j++){
      const a=angle+j*2.09, len=h*(.295+j*.019), tilt=.51+.08*j;
      const d=Math.sin(tilt)*len*.5-.064;
      put('trunk',0xffffff,x+Math.cos(a)*d,y0+h*(.39+.046*j)+Math.cos(tilt)*len*.5,
        z-Math.sin(a)*d,.099,len,.099,0,a,-tilt,trunkMat);
    }
    const palette = [0x6f8b4e, 0x7d985c, 0x5c7a46, 0x4d6c3d, 0x889e64];
    pick(palette);
    const cluster=(px,py,pz,r,angle)=>{
      for(let i=0;i<3;i++)put('branch',0xffffff,px,py,pz,r,r,1,.5*i-.35,angle+i*1.05,0,branches);
    };
    cluster(x,y0+h*.78,z,4.2,angle);
    cluster(x+.95,y0+h*.93,z-.55,4.8,rnd()*Math.PI);
    cluster(x-.85,y0+h*.87,z+.72,4.5,rnd()*Math.PI);
    if (!lowPower) {
      cluster(x+.35,y0+h*1.05,z+.45,4.1,rnd()*Math.PI);
      cluster(x-.65,y0+h*.73,z-.75,4.1,rnd()*Math.PI);
    }
  }
  const benches = [];
  function bench(x, z, rotation = 0, y = 0, seaside = false) {
    benches.push({x,z,rotation,y,seaside});
    const b = (xx, yy, zz, w, h, d, c) => box(c, x + Math.cos(rotation) * xx + Math.sin(rotation) * zz, y + yy, z - Math.sin(rotation) * xx + Math.cos(rotation) * zz, w, h, d, rotation);
    if (seaside) { // beton gövde, ahşap oturak ve sırt (belediye fotoğraflarındaki tip)
      b(0, .2, -.02, 2.15, .38, .56, 0xb9b5ab);
      for (let i = 0; i < 4; i++) b(0, .415, -.2 + i * .135, 1.9, .045, .11, 0x8a6a4a);
      b(0, .66, -.36, 2.15, .56, .13, 0xb9b5ab);
      return;
    }
    for (let i = 0; i < 4; i++) b(0, .412, -.25 + i * .17, 1.9, .06, .13, colors.wood);
    for (let i = 0; i < 2; i++) b(0, .75 + i * .17, -.36, 1.9, .1, .06, colors.wood);
    for (const k of [-.8, .8]) { b(k, .2, 0, .07, .4, .5, colors.iron); b(k, .67, -.36, .06, .94, .06, colors.iron); }
  }
  for (const [bx0, bz0, bry] of pierBenches) bench(bx0, bz0, bry, PIER_Y, false);
  const lampSources=[];
  function lamp(x, z, h = 6.5) {
    lampSources.push({pos:new T.Vector3(x,h-.08,z)});
    cyl(0x4c5753, x, h / 2, z, .09, h);
    box(0x47524e, x, h, z, 1.3, .12, .6);
    box(0xfff3d6, x, h - .08, z, 1.1, .05, .45, 0, 0, lampHeadMat);
  }
  function coastDist(x, z) { let d = Infinity; for (let i = 0; i < coast.length - 1; i++) d = Math.min(d, segDist(x, z, coast[i][0], coast[i][1], coast[i + 1][0], coast[i + 1][1])); return d; }
  function nearRail(x, z, d) { for (const p of railPieces) for (let i = 0; i < p.length - 1; i++) if (segDist(x, z, p[i][0], p[i][1], p[i + 1][0], p[i + 1][1]) < d) return true; return false; }
  const yesiller=OSM.areas.filter(a=>a.k==='green').map(a=>P(a.p)).filter(p=>p.length>2&&coastDist(...centroid(p))<140&&Math.hypot(...centroid(p))<1200);
  parkYeri=parkPlaces({areas:yesiller,coast,pip,segDist,roadPaths,nearCarRoad,nearRail,insideBuilding,blockedSpot});
  // OSM ağaçları
  const tr2 = OSM.trees;
  for (let i = 0; i < tr2.length; i += 2) { const x = tr2[i], z = tr2[i + 1]; if (blockedSpot(x, z) || insideBuilding(x, z, .5) || nearCarRoad(x, z, .15)) continue; if (coastDist(x, z) < 18) palm(x, z, 9 + rnd() * 3); else tree(x, z, 6 + rnd() * 3); }
  // Sahil çim alanlarına seyrek, doğal kıyı ağaçları (Street View referansına uygun açık çim dokusu)
  {
    const grassAvoid = [[-157, 178], [-187, 229], [-281, 299], [421, -128]];
    const lawnTrees = [];
    for (const a of OSM.areas) {
      if (a.k !== 'green') continue;
      const poly = P(a.p); if (poly.length < 3) continue;
      const [cx, cz] = centroid(poly);
      if (coastDist(cx, cz) > 80 || Math.hypot(cx, cz) > 1200) continue;
      const bb = bboxOf(poly), step = 13;
      for (let gx = bb[0] + 4; gx < bb[2] - 4; gx += step) {
        for (let gz = bb[1] + 4; gz < bb[3] - 4; gz += step) {
          const x = gx + (rnd() - .5) * 6, z = gz + (rnd() - .5) * 6;
          if (rnd() > .44) continue;
          if (!pip(x, z, poly) || blockedSpot(x, z) || insideBuilding(x, z, 2) || nearCarRoad(x, z, 3.2) || nearRail(x, z, 3.5)) continue;
          if (coastDist(x, z) < 7.5) continue;
          if (grassAvoid.some(([ax, az]) => Math.hypot(x - ax, z - az) < 5.2)) continue;
          if (lawnTrees.some(([tx, tz]) => Math.hypot(x - tx, z - tz) < 11)) continue;
          lawnTrees.push([x, z]);
          if (rnd() < .16 && coastDist(x, z) < 28) palm(x, z, 8.5 + rnd() * 2.5);
          else tree(x, z, 5.2 + rnd() * 3.2);
        }
      }
    }
  }
  // OSM sokak lambaları + ana caddelerde lamba dizisi
  for (let i = 0; i < OSM.lamps.length; i += 2) if (!insideBuilding(OSM.lamps[i], OSM.lamps[i + 1], .15) && !nearCarRoad(OSM.lamps[i], OSM.lamps[i + 1], .2)) lamp(OSM.lamps[i], OSM.lamps[i + 1], 7.5);
  const tmp = { x: 0, z: 0, dx: 0, dz: 0 };
  for (const p of roadPaths) {
    if (!(p.k === 'primary' || p.k === 'secondary' || p.k === 'pedestrian') || p.n.startsWith('Kemal Paşa')) continue;
    for (let s = 10; s < p.len; s += 34) {
      samplePath(p, s, tmp); const nx = -tmp.dz, nz = tmp.dx;
      for (const side of [-1, 1]) {
        if (p.bulvar && side < 0) continue; // sol yanda refüj var, direkleri bulvar.js koyar
        const off = p.w / 2 + (p.k === 'pedestrian' ? -1.2 : 1.1), x = tmp.x + nx * off * side, z = tmp.z + nz * off * side;
        if (!pip(x, z, land) || insideBuilding(x, z, .8) || blockedSpot(x, z)) continue;
        if (p.k !== 'pedestrian' && nearCarRoad(x, z, .2)) continue; // direk asla yolun üstüne düşmez
        if (p.k === 'pedestrian') { if (side > 0) lamp(x, z, 5); else if ((s / 34 | 0) % 2) bench(x, z, Math.atan2(nx, nz)); }
        else lamp(x, z, 8);
      }
    }
  }
  // Bayrak
  cyl(0xd2d9c6, -12, 9, 6, .12, 18);
  const flagCanvas = canvas(256, 160), fc = flagCanvas.getContext('2d'); fc.fillStyle = '#d0362f'; fc.fillRect(0, 0, 256, 160); fc.fillStyle = '#fffaf0'; fc.beginPath(); fc.arc(95, 80, 42, 0, Math.PI * 2); fc.fill(); fc.fillStyle = '#d0362f'; fc.beginPath(); fc.arc(105, 80, 33, 0, Math.PI * 2); fc.fill(); fc.fillStyle = '#fffaf0'; fc.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 9 : 22, xx = 155 + Math.cos(a) * r, yy = 80 + Math.sin(a) * r; i ? fc.lineTo(xx, yy) : fc.moveTo(xx, yy); } fc.closePath(); fc.fill();
  const flagTexture = new T.CanvasTexture(flagCanvas); flagTexture.colorSpace = T.SRGBColorSpace;
  const flag = new T.Mesh(new T.PlaneGeometry(5.6, 3.5, 12, 5), new T.MeshStandardMaterial({ map: flagTexture, side: T.DoubleSide, roughness: 1 })); flag.position.set(-9.2, 16, 6); scene.add(flag); animated.flags.push(flag);

  const streetFixtures=[];
  // Karşıyaka sahili: alçak kıyı duvarı (kara yüzü renkli boyalı panolar), mavi-beyaz çöp kutuları ve
  // sokak hayvanlarının dolaşacağı yerler. Vapur iskelesi önü ve balıkçıların rıhtımı açık kalır.
  const kiyiYerleri=shorePlaces(coast);
  const seaWall=new Map(), animalHomes=[];
  {
    const okWall=(x,z)=>Math.hypot(x,z)<1300&&!kiyiYerleri.acik(x,z)&&Math.hypot(x-22,z-32)>=40&&Math.hypot(x+88,z-136)>=17&&!(pierPoly&&pip(x,z,pierPoly))&&!blockedSpot(x,z)&&pip(x,z,land)&&!insideBuilding(x,z,.3);
    let k=0,binRun=18,homeRun=40;
    for(let i=0;i<coast.length-1;i++){
      const [ax,az]=coast[i],[bx,bz]=coast[i+1],L=Math.hypot(bx-ax,bz-az); if(L<1)continue;
      const ux=(bx-ax)/L,uz=(bz-az)/L,lx=uz,lz=-ux,ry=Math.atan2(-uz,ux);
      for(let s=0;s<L-.3;s+=1.6){
        const w=Math.min(1.6,L-s),c=s+w/2;
        const x=ax+ux*c+lx*.45,z=az+uz*c+lz*.45;
        if(!okWall(x,z))continue;
        // çıplak beton: hafif ton farkı, dipte kir bandı, geniş oturma başlığı
        const shadeOf=[0xb4b0a6,0xaca89f,0xbab6ac,0xa8a59c][Math.floor(hash((k++/3|0)*1.7+i)*4)];
        box(shadeOf,x,.31,z,w-.015,.6,.46,ry);
        box(0x8b877d,x+lx*.004,.1,z+lz*.004,w,.14,.462,ry);
        box(0xc2beb4,x,.655,z,w-.008,.1,.66,ry);
        const key=Math.floor(x/10)+','+Math.floor(z/10);
        if(!seaWall.has(key))seaWall.set(key,[]);
        seaWall.get(key).push([x,z,ux,uz,w/2]);
      }
      for(let s=2;s<L-2;s+=4){
        binRun-=4; homeRun-=4;
        const x=ax+ux*s+lx*4.6,z=az+uz*s+lz*4.6;
        if(Math.hypot(x,z)>1300||!pip(x,z,land)||insideBuilding(x,z,1)||nearCarRoad(x,z,1.5)||nearRail(x,z,2.4)||blockedSpot(x,z)||(pierPoly&&pip(x,z,pierPoly)))continue;
        if(binRun<=0){
          binRun=42;
          // Mavi-beyaz çizgili belediye çöp kutusu
          for(let j=0;j<4;j++)cyl(j%2?0xf3f3ef:0x2d62b0,x,.1+j*.17+.085,z,.21,.17);
          cyl(0x3b3f42,x,.8,z,.225,.06); cyl(0x3b3f42,x,.05,z,.2,.1);
          streetFixtures.push([x,z,.45]);
        }
        if(homeRun<=0){ homeRun=160; animalHomes.push([x+lx*3,z+lz*3,'sahil']); }
      }
    }
    // Çarşı (Kemal Paşa) yaya yolu: seyrek çöp kutusu ve birkaç hayvan.
    const tmpP={x:0,z:0,dx:0,dz:0};
    for(const p of roadPaths){
      if(!p.n||!p.n.startsWith('Kemal Pa')||p.k!=='pedestrian')continue;
      for(let s=20;s<p.len;s+=70){
        samplePath(p,s,tmpP);
        const side=(s/70|0)%2?1:-1,x=tmpP.x-tmpP.dz*2.6*side,z=tmpP.z+tmpP.dx*2.6*side;
        if(!pip(x,z,land)||insideBuilding(x,z,.6)||blockedSpot(x,z))continue;
        for(let j=0;j<4;j++)cyl(j%2?0xf3f3ef:0x2d62b0,x,.1+j*.17+.085,z,.21,.17);
        cyl(0x3b3f42,x,.8,z,.225,.06);
        streetFixtures.push([x,z,.45]);
        if((s/70|0)%2===0)animalHomes.push([tmpP.x,tmpP.z,'carsi']);
      }
    }
  }
  buildShorePlaces({scene,places:kiyiYerleri,coast,Builder,colorOf,box,cyl});
  const seafront=dressSeafront({kiyiYerleri,coast,land,pip,Builder,colorOf,plainMat,put,box,cyl,palm,branches,trunkMat,lampHeadMat,lampSources,bench,roadPaths,samplePath,
    insideBuilding,nearCarRoad,nearRail,blockedSpot,segDist,keepClear,trees:tr2,pierPoly,streetFixtures,coastDist,lowPower,areas:OSM.areas.filter(a=>a.k==='green').map(a=>P(a.p)).filter(p=>p.length>2)});
  const parkStat=buildPark({scene,park:parkYeri,put,box,cyl,branches,grassMat,parkedCars,lowPower,areas:yesiller,coastDist,pip,planted:dikili,blockedSpot,nearCarRoad,nearRail,insideBuilding});
  Object.assign(seafront,{ada:parkStat.ada,yerler:parkStat.yerler});
  function nearSeaWall(x,z){
    const gx=Math.floor(x/10),gz=Math.floor(z/10);
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const list=seaWall.get((gx+i)+','+(gz+j)); if(!list)continue;
      for(const [wx,wz,ux,uz,hw] of list){
        const dx=x-wx,dz=z-wz,along=dx*ux+dz*uz,across=dx*uz-dz*ux;
        if(Math.abs(along)<hw+.2&&Math.abs(across)<.5)return true;
      }
    }
    return false;
  }
  const camiGuests=addCarsiCamii({scene,box,cyl,put,textSign,flag:flag.material,lampHeadMat,streetFixtures,branches,tree});
  const school=buildSchoolYard({scene,put,branches,lowPower});
  const food=addFoodStreet({scene,box,cyl,textSign,streetFixtures,lampHeadMat,lowPower});
  const alaybey=addAlaybey({scene,box,cyl,put,textSign,tree,lampHeadMat,lowPower,storefront:food.storefront});
  parkedCars.push(...alaybey.cars);
  createSquare({scene,box,textSign,bench,benches,flag:flag.material,pierEntrance,streetFixtures,lampHeadMat});
  const kemalStreet=roadPaths.find(p=>p.n.startsWith('Kemal Paşa')&&p.len>250);
  if(kemalStreet){
    // Sokak ortasını, geçit çıkışını ve kitabevi girişini boş bırak.
    const furniture=Array.from({length:35},(_,i)=>[80+i*10.5,i%2?1:-1,i%7===3]);
    for(const nearX of [-109,-222,-245]){
      const j=kemalStreet.pts.findIndex(([x])=>x<=nearX);
      if(j<1)continue;
      const from=kemalStreet.pts[j-1][0],to=kemalStreet.pts[j][0];
      const distance=T.MathUtils.lerp(kemalStreet.cum[j-1],kemalStreet.cum[j],(nearX-from)/(to-from));
      furniture.unshift([distance,1,true]);
    }
    for(const [distance,side,planter] of furniture){
      const {x,z,dx,dz}=samplePath(kemalStreet,distance,{});
      const yaw=Math.atan2(-dz,dx);
      // Direk ve saksılar dükkân sırasının hemen önünde durur, yolun ortası boş kalır.
      let edge=3;while(edge<9&&!insideBuilding(x-dz*edge*side,z+dx*edge*side))edge+=.25;
      if(edge>=9)continue;
      const off=edge-(planter?1.95:1.25),a=x-dz*off*side,b=z+dx*off*side;
      if(insideBuilding(a,b,planter?1:.6)||nearCarRoad(a,b,.25)||Math.hypot(a+172,b+119)<11||
         streetFixtures.some(([u,v])=>Math.hypot(u-a,v-b)<6)||
         keepClear.some(([px,pz])=>Math.hypot(px-a,pz-b)<2.7))continue;
      streetFixtures.push([a,b,planter?1.13:.38]);
      if(planter){
        box(0xbfbab2,a,.26,b,2.65,.4,1.15,yaw);
        box(0x64533e,a,.473,b,2.28,.04,.84,yaw);
        for(const sign of [-1,1]){
          for(let j=-1;j<=1;j++){
            const u=sign*.98+j*.119;
            box(0x925e3d,a+dx*u,.52,b+dz*u,.108,.081,1.08,yaw);
          }
        }
        tree(a,b,streetFixtures.length%3===0?7.2:6.55);
        // Oturma çıtalarını boş bırak, alçak yaprakları toprak içine göm.
        for (const side of [-1,1]) for(let j=-1;j<=1;j++){
          const u=side*(.49+.037*Math.cos(a+j)), v=.22*j;
          const x=a+dx*u-dz*v,z=b+dz*u+dx*v;
          const size=.45+.085*Math.sin(b+j*7+side);
          for(let k=0;k<3;k++)
            put('branch',0xffffff,x,.545,z,size,.72*size,1,.34+k*.43,yaw+j*.7+k*1.05,0,branches);
        }
      }else{
        lantern({cyl,put,box,lampHeadMat,lampSources},a,b,yaw+Math.PI/2);
      }
    }
  }
  if(kemalStreet){
    // İki cephe arasına gerilen bayrak dizileri
    const lines=[];
    for(let s=92;s<kemalStreet.len-12;s+=19){
      const {x,z,dx,dz}=samplePath(kemalStreet,s,{}),end=side=>{for(let d=3;d<9.5;d+=.2)if(insideBuilding(x-dz*d*side,z+dx*d*side))return [x-dz*(d-.1)*side,z+dx*(d-.1)*side];return null};
      const a=end(1),b=end(-1);if(a&&b&&![[-61,-31],[-82,-47],[-112,-73],[-198,-137]].some(([u,v])=>Math.hypot(u-x,v-z)<8))lines.push({a,b,y:6.9});
    }
    bunting(scene,lines);
  }
  // Bulvar refüjü: palmiye/ağaç ve çift kollu direkler
  const medianPoles=furnishMedians(OSM.refuj,{tree,palm,cyl,box,lampHeadMat,lampSources,free:(x,z)=>{
    if(!pip(x,z,land)||blockedSpot(x,z)||nearRail(x,z,2)||nearCarRoad(x,z,.35)||insideBuilding(x,z,1))return false;
    for(let i=0;i<tr2.length;i+=2)if(Math.hypot(tr2[i]-x,tr2[i+1]-z)<4)return false;
    return true}});
  // Çarşı dışındaki sokakların kaldırım ağaçları
  const streetTrees=plantStreets(OSM.kaldirim,{put,box,trunkMat,branches,lowPower,free:(x,z)=>
    pip(x,z,land)&&!blockedSpot(x,z)&&!insideBuilding(x,z,.35)&&!nearCarRoad(x,z,.3)&&!nearRail(x,z,3)&&
    !streetFixtures.some(([a,b,r])=>Math.hypot(a-x,b-z)<r+1.5)&&!keepClear.some(([a,b])=>Math.hypot(a-x,b-z)<4)});
  addMonuments(scene,box,cyl,textSign,flag.material);
  const seasideTower=addSeasideTower({scene,cyl,textSign,streetFixtures});
  const neighborhood=addNeighborhood({scene,roadPaths,samplePath,insideBuilding,textSign,flag:flag.material,lowPower,buildings:prepared});
  parkedCars.push(...neighborhood.cars);
  const landmarks=addLandmarks({scene,textSign,flag:flag.material,lowPower});
  // Barmen, dönerciler, fırıncılar ve tezgâhları (npc.js).
  const vendors=addVendors({box,cyl,signs:shops.all(),streetFixtures,bar:cafeBar});
  // Sahilde rastgele seyyar midyeciler (her açılışta başka yerde) ve oyuncunun tezgâhına gelecek müşteriler.
  const stand=addFoodStand({scene,streetFixtures});
  const mussels=addMusselCarts({put,coast,streetFixtures,ok:(x,z)=>pip(x,z,land)&&!insideBuilding(x,z,1.2)&&!nearCarRoad(x,z,2)&&!nearRail(x,z,2.4)&&!(pierPoly&&pip(x,z,pierPoly))&&!blockedSpot(x,z)});
  // Alaybey istasyonu arkasındaki basket sahası ve serbest atış rakibi (basket.js).
  const court=addCourt(scene);
  const coastalCourts=addCoastalCourts(scene);
  // Sıva, parçalar arasında aynı metre ölçeğinde devam eder. Küçük doğramalar,
  // döşeme, metal ve cam için malzemenin özgün rengini koru.
  const plasterMats=new Set();
  scene.traverse(obj=>{
    const mat=obj.material;
    if(obj.isInstancedMesh && obj.geometry.type==='BoxGeometry' && mat.userData.plaster)plasterMats.add(mat);
  });
  surface(103,map=>{
    for(const mat of plasterMats){
      mat.onBeforeCompile=shader=>{
        shader.uniforms.uPlaster={value:map};
        shader.vertexShader='varying vec3 vSurface;\n'+shader.vertexShader.replace('#include <project_vertex>',`
          #include <project_vertex>
          vSurface=vec3(0.);
          #ifdef USE_INSTANCING
            mat4 wall=modelMatrix*instanceMatrix;
            vec3 wp=(wall*vec4(transformed,1.)).xyz;
            vec3 wn=normalize(mat3(wall)*normal);
            vec2 side=vec2(wn.z,-wn.x);
            float area=length(wall[1].xyz)*max(length(wall[0].xyz),length(wall[2].xyz));
            vSurface=vec3(dot(wp.xz,side),wp.y,abs(wn.y)<.2?smoothstep(.6,3.,area):0.);
          #endif`);
        shader.fragmentShader='uniform sampler2D uPlaster; varying vec3 vSurface;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          float grit=texture2D(uPlaster,vSurface.xy/3.3).g;
          diffuseColor.rgb*=mix(1.,clamp(1.+(grit-.76)*1.7,.55,1.14),vSurface.z);`);
      };
      mat.needsUpdate=true;
    }
  });
  // Veri alanının dışında kalan kent dokusu (uzak görünüm için sade bloklar)
  for (let gx = -2600; gx <= 2600; gx += 46) for (let gz = -2600; gz <= 400; gz += 46) {
    const x = gx + (rnd() - .5) * 14, z = gz + (rnd() - .5) * 14;
    if (x > X0 - 25 && x < X1 + 25 && z > Z0 - 25) continue;
    if (!pip(x, z, landExt) || rnd() < .12) continue;
    const hh = 9 + rnd() * 18; box(pick([0xe3ddd0, 0xd9d2c3, 0xe8e1d2, 0xcfc8ba]), x, hh / 2, z, 22 + rnd() * 14, hh, 20 + rnd() * 14);
  }
  // Körfezin karşı kıyısı (Alsancak, Konak, Bayraklı silüeti) ve Yamanlar / Balçova dağ sırtları
  function addMountainRidge(x0, x1, zCenter, depth, segX, segZ, heightFn, lowCol, highCol) {
    const geom = new T.PlaneGeometry(x1 - x0, depth, segX, segZ);
    geom.rotateX(-Math.PI / 2);
    const pos = geom.attributes.position;
    const cols = new Float32Array(pos.count * 3);
    const cLow = colorOf(lowCol), cHigh = colorOf(highCol), cTmp = new T.Color();
    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i) + (x0 + x1) / 2;
      const lz = pos.getZ(i) + zCenter;
      const edgeFade = Math.sin(Math.max(0, Math.min(1, (pos.getZ(i) + depth / 2) / depth)) * Math.PI);
      const h = Math.max(0, heightFn(lx, lz) * edgeFade);
      pos.setXYZ(i, lx, h - 2, lz);
      cTmp.copy(cLow).lerp(cHigh, Math.min(1, h / 260));
      cols[i * 3] = cTmp.r; cols[i * 3 + 1] = cTmp.g; cols[i * 3 + 2] = cTmp.b;
    }
    geom.setAttribute('color', new T.BufferAttribute(cols, 3));
    geom.computeVertexNormals();
    const msh = new T.Mesh(geom, silhouette(new T.MeshStandardMaterial({ vertexColors: true, roughness: .96, metalness: 0 })));
    msh.receiveShadow = false; msh.castShadow = false;
    scene.add(msh);
  }
  const alsancak=buildAlsancak({scene,box,cyl,put,textSign,bench,lamp,palm,tree,Builder,colorOf,facadeMats,shopMat,displayMats,
    groundMat,grassMat,asphaltMat,stoneMat,roofMat,flag:flag.material,lampHeadMat,lowPower});
  parkedCars.push(...alsancak.cars);
  // Birinci Kordon: Alsancak İskelesi'nden Pasaport ve Konak iskelelerine sahil ve sahil yolu (OSM).
  kordon=buildKordon({scene,facadeMats,displayMats,flag:flag.material,box,cyl,put,palm,lamp,bench,textSign,Builder,colorOf,groundMat,grassMat,asphaltMat,stoneMat,roofMat,lampHeadMat,lowPower});
  addHorseMonument(scene,kordon.atli);
  parkedCars.push(...kordon.cars);
  // Karataş: Konak'ın batısı, yarın dibinde Tarihi Asansör ve Dario Moreno Sokağı (OSM + SRTM).
  asansor=buildAsansor({scene,Builder,colorOf,put,box,cyl,palm,tree,textSign,lampHeadMat,lowPower,
    mats:{facade:facadeMats,plain:plainMat,roof:roofMat,tile:tileMat,ground:groundMat,cobble:cobbleMat,asphalt:asphaltMat,stone:stoneMat}});
  // Konak: iskelenin arkası, Konak Meydanı, Saat Kulesi ve Kemeraltı girişi (OSM).
  konak=buildKonak({scene,Builder,colorOf,put,box,cyl,tree,palm,bench,textSign,lampHeadMat,flag:flag.material,lowPower,
    mats:{facade:facadeMats,plain:plainMat,roof:roofMat,tile:tileMat,ground:groundMat,asphalt:asphaltMat,stone:stoneMat,grass:grassMat}});
  // Karşıyaka sahilinin batısı: Girne (Uçan Yunuslar), Yelken Kulübü, Bostanlı İskelesi ve Barınağı (OSM).
  // Tabelalar 300 m'lik karelere ayrılır ki uzaktakiler çizilmesin.
  const bolgeTabela=list=>{const m=new Map();for(const t of list){const k=Math.floor(t.x/420)+','+Math.floor(t.z/420);m.has(k)?m.get(k).push(t):m.set(k,[t])}for(const l of m.values())drawSigns(l)};
  bostanli=buildBostanli({scene,Builder,colorOf,put,box,cyl,palm,tree,bench,lamp,textSign,lowPower,decor,drawSigns:bolgeTabela,lampSources,
    mats:{shop:shopMat,res:resMat,lined:linedMat,cobble:cobbleMat,walk:walkMat,rail:railMat,glass:glassMat,trunk:trunkMat,branches,lampHead:lampHeadMat,
      water:new T.MeshStandardMaterial({vertexColors:true,roughness:.18,metalness:.25}),facade:facadeMats,plain:plainMat,roof:roofMat,tile:tileMat,ground:groundMat,paving:groundMat,asphalt:asphaltMat,stone:stoneMat,grass:grassMat,bike:bikeMat}});
  parkedCars.push(...bostanli.cars);
  decor.finish(); // bütün bölgelerin balkon ve klimaları toplandıktan sonra
  const pubs=addPubStaff(alsancak.bars.barmen);
  // Güney (Karşı kıyı: Balçova / Kadifekale / Nif silüeti)
  addMountainRidge(-4600, 4600, 4150, 1600, 72, 16, (x, z) => {
    const ridge = 140 + 95 * Math.sin(x * .0009 + .4) + 55 * Math.cos(x * .0021 - .7) + 28 * Math.sin(x * .0053 + z * .003);
    return Math.max(25, ridge);
  }, 0x5f7480, 0x6d8292);
  // Kuzey (Karşıyaka arkası: Yamanlar Dağı sırtları)
  addMountainRidge(-4200, 4200, -3450, 1500, 64, 14, (x, z) => {
    const ridge = 175 + 115 * Math.sin(x * .0008 - .8) + 65 * Math.cos(x * .0024 + 1.1) + 30 * Math.sin(x * .0047 - z * .002);
    return Math.max(30, ridge);
  }, 0x7d9282, 0x99a99d);
  { // Karşı yamaçlara yayılan yapılar: tek InstancedMesh, pusun içinde küçük açık renk kümeler
    const n=lowPower?700:1700,o=new T.InstancedMesh(new T.BoxGeometry(1,1,1),silhouette(new T.MeshStandardMaterial({roughness:.95})),n),c=new T.Color(),ren=[0xd9d4c9,0xcfcac0,0xc6c8c7,0xdcd0bd,0xb9bdbe,0xc9a893];
    let i=0;for(let t=0;t<n*6&&i<n;t++){
      const x=-1900+hash(t*3.1)*6300,z=3420+Math.pow(hash(t*5.7+2),1.5)*620;
      if(Math.sin(x*.0043+z*.006)+Math.sin(x*.0117)*.6<-.35+1.1*(z-3420)/620)continue;
      const top=140+95*Math.sin(x*.0009+.4)+55*Math.cos(x*.0021-.7)+28*Math.sin(x*.0053+z*.003),y=Math.max(25,top)*Math.sin((z-3350)/1600*Math.PI)-2,h=(z<3620?14:9)+hash(t*7.3)*(z<3620?24:12);
      o.setMatrixAt(i,m.compose(v.set(x,y+h/2-3,z),q.setFromEuler(e.set(0,hash(t)*1.5,0)),s3.set(13+hash(t*2.3)*22,h,12+hash(t*4.1)*12)));o.setColorAt(i++,c.setHex(ren[t%6]));
    }
    o.count=i;o.frustumCulled=o.castShadow=o.receiveShadow=false;o.name='Karşı kıyı yamaçları';scene.add(o);
  }
  // Alsancak & Konak kıyı blokları
  const farMats=new Map(),far=c=>{if(!farMats.has(c))farMats.set(c,silhouette(new T.MeshStandardMaterial({color:c,roughness:.9})));return farMats.get(c)};
  for (let i = 0; i < 85; i++) {
    const x = -2800 + i * 42 + (rnd() - .5) * 14, h = 14 + rnd() * 34;
    if (x < AX - 2134) continue; // Pasaport bloklarının batısı gerçek Konak ve Karataş
    const fc=pick([0xd6d3ca, 0xc4c8c4, 0xb6bec0]);
    box(fc, x, h / 2 - 1, 3220 + rnd() * 160, 26 + rnd() * 24, h, 26 + rnd() * 18, 0, 0, far(fc));
  }
  // Bayraklı yüksek yapılar silüeti (ikiz kuleler + kıyı kuleleri)
  for (const [tx, tz, w, h, d, col] of [
    [1680, 2720, 42, 195, 42, 0x6c808f], [1765, 2740, 42, 195, 42, 0x6c808f],
    [1940, 2810, 48, 210, 44, 0x7d919d], [1480, 2860, 44, 155, 40, 0x8a979e],
    [2150, 2770, 52, 175, 42, 0x758692], [1280, 2940, 46, 130, 44, 0x9aa4a6]
  ]) {
    box(col, tx, h / 2, tz, w, h, d, 0, 0, far(col));
    box(0xd9e1e6, tx, h + 1.5, tz, w * .82, 3, d * .82, 0, 0, far(0xd9e1e6));
  }
  const farShore=addFarShore(scene,lowPower); // gece ışıkları ve yansımalar
  // Alsancak Limanı vinç silüetleri
  const crane = far(0x9a6a58);
  for (let i = 0; i < 6; i++) {
    const cx = 420 + i * 115, cz = 2960 + (i % 2) * 35;
    box(0xb5684b, cx, 26, cz, 8, 52, 8, 0, 0, crane);
    box(0xc87857, cx, 49, cz - 14, 6, 4, 42, 0, 0, crane);
  }

  // Instancing ile toplu çizim
  let instanceCount = 0;
  for (const batch of batches.values()) {
    const mesh = new T.InstancedMesh(geo[batch.type], batch.material, batch.matrices.length);
    batch.matrices.forEach((matrix, index) => mesh.setMatrixAt(index, matrix)); mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = true; mesh.receiveShadow = true; mesh.computeBoundingSphere(); if (batch.material.userData.siluet) { mesh.frustumCulled = mesh.castShadow = false; } scene.add(mesh); instanceCount += batch.matrices.length;
  }

  // ---------------------------------------------------------------- ışık, gökyüzü, deniz
  const hemi = new T.HemisphereLight(0xe8f1ff, 0xcfc4a8, 1.6); scene.add(hemi);
  const sun = new T.DirectionalLight(0xffdeb0, 3.0); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -.0004; sun.shadow.normalBias = .6; scene.add(sun, sun.target);
  const sunOffset = new T.Vector3(-110, 170, 95);
  let shadowExtent = 0;
  function focus(x, z, extent = 140) {
    const localStreet=extent<=120;
    sun.shadow.normalBias=localStreet ? .11 : .6;
    sun.shadow.bias=localStreet ? -.000065 : -.0004;
    extent = Math.round(extent / 20) * 20;
    if (extent !== shadowExtent) { shadowExtent = extent; Object.assign(sun.shadow.camera, { left: -extent, right: extent, top: extent, bottom: -extent, near: 1, far: 900 }); sun.shadow.camera.updateProjectionMatrix(); }
    const snap = extent * 2 / 2048 * 4; x = Math.round(x / snap) * snap; z = Math.round(z / snap) * snap;
    sun.target.position.set(x, 0, z); sun.position.set(x + sunOffset.x, sunOffset.y, z + sunOffset.z);
  }
  focus(0, 0);

  const skyUniforms = { moon:{value:0}, overcast:{value:0}, zenith: { value: new T.Color(0x6f9fc8) }, horizon: { value: new T.Color(0xdfe6df) }, sunDir: { value: new T.Vector3() }, sunCol: { value: new T.Color(0xffe2b0) } };
  const sky = new T.Mesh(new T.SphereGeometry(5000, 32, 16), new T.ShaderMaterial({
    uniforms: skyUniforms, side: T.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww;
      #ifdef USE_REVERSEDEPTHBUF
        gl_Position.z = 0.;
      #endif
    }`,
    fragmentShader: `uniform float moon,overcast; uniform vec3 zenith; uniform vec3 horizon; uniform vec3 sunDir; uniform vec3 sunCol; varying vec3 vDir;
      float randSky(vec2 p){
        vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));
        a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);
      }
      float puff(vec2 p){
        vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(randSky(i),randSky(i+vec2(1.,0.)),f.x),
                   mix(randSky(i+vec2(0.,1.)),randSky(i+1.),f.x),f.y);
      }
      // Gökyüzünün yönüne sabit stereografik yıldız alanı.
      float stars(vec2 p,float threshold){
        vec2 cell=floor(p);
        float seed=randSky(cell);
        vec2 center=.12+.76*vec2(randSky(cell+17.8),randSky(cell+74.1));
        float size=mix(.63,1.28,smoothstep(.984,1.,seed))*.82;
        float radius=length(fract(p)-center)/max(.0001,length(fwidth(p))*.68*size);
        return smoothstep(threshold,1.,seed)*exp(-radius*radius*1.75);
      }
      vec3 nightSky(vec3 d,vec3 c,float clouds){
        float h=max(0.,d.y);
        vec2 p=d.xz/(1.+h);
        float s=.8*stars(p*64.,.984)+.2*stars(p*147.+23.,.986); // şehir ışığında az sayıda yıldız seçilir
        float cloud=smoothstep(.51,.8,clouds+.24*overcast);
        float visibility=(1.-.92*overcast)*(1.-cloud*.8);
        float dist=length(d-sunDir);
        c+=vec3(.72,.84,1.)*s*visibility*smoothstep(.035,.25,h)*smoothstep(.038,.15,dist);
        c+=vec3(.20,.145,.085)*exp(-h*8.)*(.55+.45*dot(normalize(d.xz+1e-4),vec2(.35,.94)))*(1.-.4*overcast); // körfezin çevresindeki şehir parıltısı
        c+=cloud*vec3(.009,.014,.025)*smoothstep(.01,.16,h);
        // Soğuk hale ve ay yüzeyindeki koyu düzlükler.
        c+=sunCol*(.065*exp(-dist*7.)+.24*exp(-dist*32.))*visibility;
        float edge=fwidth(dist);
        if(dist<.033+edge){
          vec3 right=normalize(cross(sunDir,vec3(0.,1.,0.)));
          vec2 q=vec2(dot(d,right),dot(d,cross(right,sunDir)))/.032;
          float rock=.62*puff(q*3.4+7.)+.26*puff(q*9.)+.12*puff(q*22.);
          float mask=1.-smoothstep(.032-edge,.032+edge,dist);
          vec3 disk=vec3(1.04,1.09,1.13)*(.65+1.7*smoothstep(.26,.66,rock))*(1.-.26*dot(q,q));
          c=mix(c,disk,mask*visibility);
        }
        return c;
      }
      void main(){ vec3 d = normalize(vDir); float h = max(d.y, 0.0); vec3 c = mix(horizon, zenith, pow(h, .55));
        float sd = max(dot(d, normalize(sunDir)), 0.0);
        vec2 uv=d.xz*vec2(1.55,2.3)/(h+.09);
        vec2 toSun=normalize(sunDir.xz+1e-4)*.34;
        float clouds=0.,lit=0.,a=.53;
        for(int i=0;i<5;i++){
          clouds+=a*puff(uv);
          if(i<3)lit+=a*puff(uv+toSun);
          uv=mat2(1.87,.8,-.8,1.87)*uv+11.53;toSun=mat2(1.87,.8,-.8,1.87)*toSun;a*=.5;
        }
        if(moon>.5)c=nightSky(d,c,clouds);
        else {
        float warm=clamp((sunCol.r-sunCol.b)*1.3,0.,1.)*(1.-overcast);
        // Güneşe yakın ufuk kızarır, karşı ufuk mora döner (alacakaranlık kuşağı).
        float low=exp(-h*5.5),side=dot(normalize(d.xz+1e-4),normalize(sunDir.xz+1e-4))*.5+.5;
        c=mix(c,mix(vec3(.60,.36,.55),vec3(1.12,.43,.17),side*side),warm*low*.72);
        c=mix(c,vec3(.86,.42,.42),warm*.34*exp(-pow((h-.2)*5.,2.)));
        // Hacimli bulut: güneşe bakan yüz aydınlık, arkası gölgeli, kenarı ışıklı.
        float cover=smoothstep(.50-.16*overcast,.80-.12*overcast,clouds);
        float shade=clamp(.62+(clouds-lit)*2.3,.0,1.);
        vec3 dark=mix(horizon*.70,vec3(.45,.30,.46),warm*.85)*(1.-.28*overcast);
        vec3 bright=mix(vec3(1.10),vec3(1.62,.80,.46),warm)*mix(vec3(1.),horizon,.35+.5*overcast);
        vec3 cloudCol=mix(dark,bright,shade)+sunCol*pow(sd,9.)*(1.-cover)*.9*(1.-overcast);
        c=mix(c,cloudCol,.90*cover*smoothstep(.012,.17,h));
        float veil=1.-cover*.82;
        c+=sunCol*(pow(sd,9000.)*26.*veil+pow(sd,420.)*1.1*veil+pow(sd,14.)*(.14+.30*warm))*(1.-.9*overcast);
        }
        if (d.y < 0.0) c = horizon; gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  sky.renderOrder = 900; /* en son: yalnız binaların örtmediği pikseller hesaplanır */ sky.frustumCulled = false; scene.add(sky);

  const waterUniforms = { moon:skyUniforms.moon, overcast:skyUniforms.overcast, time: { value: 0 }, deep: { value: new T.Color(0x2f6f7a) }, shallow: { value: new T.Color(0x5f9f9c) }, zenith: skyUniforms.zenith, horizon: skyUniforms.horizon, sunDir: skyUniforms.sunDir, sunCol: skyUniforms.sunCol, fogCol: { value: new T.Color() }, fogDensity: { value: .0005 } };
  const ripples=simpleTexture(256,(g,size)=>{
    const data=g.createImageData(size,size);
    for(let i=0;i<data.data.length;i+=4){
      data.data[i]=Math.random()*255;data.data[i+1]=Math.random()*255;data.data[i+3]=255;
    }
    g.putImageData(data,0,0);
  },false);
  ripples.anisotropy=2;
  waterUniforms.ripples={value:ripples};
  // Deniz dalgalılığı: 0 sakin, 1 rüzgârlı (beyaz köpüklü tepeler). Havaya göre ayarlanır.
  waterUniforms.rough={value:.4};
  const waterMaterial = new T.ShaderMaterial({
    uniforms: waterUniforms,
    vertexShader: `#include <common>
      #include <logdepthbuf_pars_vertex>
      varying vec3 vWorld;
      void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
        #include <logdepthbuf_vertex>
      }`,
    fragmentShader: `#include <common>
      #include <logdepthbuf_pars_fragment>
      uniform sampler2D ripples; uniform float moon,overcast,rough;
      uniform float time; uniform vec3 deep; uniform vec3 shallow; uniform vec3 zenith; uniform vec3 horizon; uniform vec3 sunDir; uniform vec3 sunCol; uniform vec3 fogCol; uniform float fogDensity;
      varying vec3 vWorld;
      float wave(vec2 p){ return sin(p.x*.09+time*.9)*.45 + sin(p.y*.12-time*.7)*.35 + sin((p.x+p.y)*.27+time*1.4)*.18 + sin((p.x-p.y*1.3)*.53-time*1.9)*.09 + sin((p.x*1.7+p.y)*1.1+time*2.6)*.04; }
      void main(){
        #include <logdepthbuf_fragment>
        vec2 p = vWorld.xz; float dist = length(cameraPosition - vWorld); float e = .25;
        float k = (.75 + 1.7 * rough) * 1.04 / (1.0 + dist * .009);
        // Ufukta piksel başına birden fazla dalga düştüğünde ince çizgileri sönümle.
        float near = 1.0-smoothstep(.6,5.2,length(fwidth(p)));
        k *= near;
        p += 3.8*sin(p.yx*.044+sin(p*.036)+time*.29)+1.4*sin(p.yx*.19-time*.21);
        k *= .62;
        vec3 n = normalize(vec3((wave(p - vec2(e,0.)) - wave(p + vec2(e,0.))) * k, 2.0 * e, (wave(p - vec2(0.,e)) - wave(p + vec2(0.,e))) * k));
        // Dört ölçekte ince çırpıntı: her katman uzakta kendi piksel boyuna gelince söner.
        vec2 q=vWorld.xz; float fw=length(fwidth(q));
        vec2 ripple=(texture2D(ripples,q*vec2(.0095,.015)+time*vec2(.0022,-.007)).rg-.5)*.62;
        ripple+=(texture2D(ripples,q.yx*vec2(.031,.019)+time*vec2(.011,.005)).rg-.5)*.9*exp(-fw*.35);
        ripple+=(texture2D(ripples,mat2(.8,.6,-.6,.8)*q*.071-time*vec2(.013,.019)).rg-.5)*1.05*exp(-fw*.9);
        ripple+=(texture2D(ripples,mat2(.6,-.8,.8,.6)*q*.19+time*vec2(.03,-.02)).rg-.5)*.85*exp(-fw*2.4);
        n=normalize(n+vec3(ripple.x,0.,ripple.y)*vec3(.145,0.,.17)*(.7+1.1*rough));
        // Rüzgârlı havada dalga tepelerinde kırılan beyaz köpük (rüzgâr yönünde uzamış lekeler).
        float crest = wave(p*1.6+vec2(time*1.3,time*.4))*.75 + wave(p*.7-vec2(0.,time*.8))*.5;
        float speck = texture2D(ripples,p*vec2(.018,.07)+time*vec2(.01,-.03)).r*.6 + texture2D(ripples,p*.11-time*vec2(.02,.05)).g*.4;
        float capT = 1.42-.28*rough;
        float cap = smoothstep(capT, capT+.1, crest*.55+speck*1.1) * smoothstep(.3,.75,rough) * near;
        vec3 v = normalize(cameraPosition - vWorld);
        float fres = .025 + .80 * pow(1.0 - max(dot(n, v), 0.0), 5.0);
        float warm=clamp((sunCol.r-sunCol.b)*1.3,0.,1.)*(1.-overcast)*(1.-moon);
        vec3 r = reflect(-v, n); r.y=abs(r.y); vec3 skyc = mix(horizon, zenith, pow(clamp(r.y, 0.0, 1.0), .42));
        skyc=mix(skyc,vec3(dot(skyc,vec3(.3,.5,.2)))*vec3(.84,1.,1.05),.42);
        float face=dot(normalize(r.xz+1e-4),normalize(sunDir.xz+1e-4))*.5+.5;
        skyc=mix(skyc,mix(vec3(.56,.36,.52),vec3(1.05,.46,.2),face*face),warm*exp(-r.y*4.5)*.7);
        vec3 base = mix(deep, shallow, .25 + .25 * sin(p.x * .004) * sin(p.y * .005));
        vec3 body=base*vec3(.50,.76,.88);
        // Dalga sırtından geçen ışık: güneşe karşı yeşilimsi parlama.
        body+=shallow*vec3(.35,.8,.7)*max(0.,wave(p)*.5+.15)*pow(max(0.,dot(-v,normalize(sunDir)))*.5+.5,3.)*.35*near*(1.-moon);
        vec3 c = mix(body, skyc, clamp(fres, 0.0, .80));
        float spec=max(dot(r,normalize(sunDir)),0.);
        if(moon>.5){
          float alignment=max(0.,dot(normalize(-v.xz),normalize(sunDir.xz)));
          float glint=pow(spec,650.)*3.2+pow(spec,100.)*.28;
          float path=pow(alignment,125.)*(.035+.36*smoothstep(.06,.28,r.y))*smoothstep(1.,9.,dist);
          c+=sunCol*(glint+path)*(1.-.96*overcast);
        }else c += sunCol * (pow(spec,90.)*.5+pow(spec,700.)*5.)*(1.-.93*overcast);
        vec3 foamCol = vec3(.9,.94,.95) * clamp(dot(horizon,vec3(.45)) + dot(sunCol,vec3(.12)), .12, 1.1);
        c = mix(c, foamCol, cap * .9);
        float f = 1.0 - exp(-fogDensity * fogDensity * dist * dist); c = mix(c, fogCol, f);
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const water = new T.Mesh(new T.PlaneGeometry(16000, 16000, 1, 1).rotateX(-Math.PI / 2), waterMaterial); water.position.set(0, -.6, 0); water.receiveShadow = false; scene.add(water);

  // ---------------------------------------------------------------- hareketli öğeler
  function dynamicBox(group, c, x, y, z, w, h, d) { const mesh = new T.Mesh(geo.box, mat(c)); mesh.position.set(x, y, z); mesh.scale.set(w, h, d); mesh.castShadow = true; group.add(mesh); return mesh; }
  const ferryWindowMat = new T.MeshStandardMaterial({ color: 0x263942, roughness: .22, metalness: .35, emissive: 0x000000 });
  function boat(x, z, scale = 1, ry = 0) {
    const g = new T.Group();
    // İnce uzun yolcu vapuru gövdesi (pruvada/pupada daralır)
    const hull = new T.Mesh(new T.CylinderGeometry(.92, .72, 1, 14), mat(0xebeef0, { roughness: .55 }));
    hull.rotation.z = Math.PI / 2; hull.scale.set(1.5, 22, 3.6); hull.position.y = .78; hull.castShadow = true; g.add(hull);
    const prow = new T.Mesh(new T.ConeGeometry(1.85, 5.4, 10), mat(0xebeef0, { roughness: .55 }));
    prow.rotation.z = -Math.PI / 2; prow.scale.set(1, 1, .68); prow.position.set(12.2, 1.0, 0); prow.castShadow = true; g.add(prow);
    const stern = new T.Mesh(new T.ConeGeometry(1.75, 4.6, 10), mat(0xebeef0, { roughness: .55 }));
    stern.rotation.z = Math.PI / 2; stern.scale.set(1, 1, .7); stern.position.set(-12.0, 1.0, 0); stern.castShadow = true; g.add(stern);
    // İzmir vapuru turkuaz/lacivert borda kuşağı ve alt güverte
    dynamicBox(g, 0x1d5b79, 0, 1.15, 0, 22.5, .45, 6.7);
    dynamicBox(g, 0xf4f4ef, 0, 2.15, 0, 20.5, 1.65, 6.3);
    const lowerWin = new T.Mesh(geo.box, ferryWindowMat); lowerWin.position.set(0, 2.25, 0); lowerWin.scale.set(17.5, .75, 6.4); g.add(lowerWin);
    for (let k = -8; k <= 8; k += 2.1) dynamicBox(g, 0xf2f2ec, k, 2.25, 0, .26, .82, 6.46);
    // Üst salon, köprüüstü ve açık güverte korkuluğu
    dynamicBox(g, 0xf6f6f1, -.6, 3.65, 0, 14.5, 1.25, 5.5);
    const upperWin = new T.Mesh(geo.box, ferryWindowMat); upperWin.position.set(-.4, 3.7, 0); upperWin.scale.set(13.2, .65, 5.62); g.add(upperWin);
    dynamicBox(g, 0xe8e4d4, 0, 4.35, 0, 17.5, .24, 6.1);
    for (const side of [-1, 1]) dynamicBox(g, 0xd4d9dc, 0, 4.78, side * 2.95, 17.2, .08, .08);
    // Kaptan köşkü, baca ve direk
    dynamicBox(g, 0xf6f6f1, 4.8, 4.9, 0, 3.4, 1.15, 4.2);
    const bridgeWin = new T.Mesh(geo.box, ferryWindowMat); bridgeWin.position.set(5.2, 5.0, 0); bridgeWin.scale.set(2.8, .55, 4.3); g.add(bridgeWin);
    dynamicBox(g, 0xd89f43, .8, 5.35, 0, 1.9, 1.65, 1.5);
    dynamicBox(g, 0x223843, .8, 6.08, 0, 1.96, .34, 1.56);
    dynamicBox(g, 0xcfd6d8, 2.8, 6.1, 0, .14, 2.6, .14);
    // Su yüzeyinde hafif köpük halkası
    const wake = new T.Mesh(new T.RingGeometry(3.7, 4.4, 24).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xe6f2f0, transparent: true, opacity: .28 }));
    wake.scale.set(3.4, 1, 1); wake.position.set(0, -.52, 0); g.add(wake);
    g.position.set(x, 0, z); g.rotation.y = ry; g.scale.setScalar(scale); scene.add(g); animated.boats.push({ group: g, baseX: x, baseZ: z, phase: rnd() * 10 }); return g;
  }
  const ferry=boat(62, 92, 1.15, -.65);
  const moored=ferry.clone();moored.position.set(AX,0,AZ-58);moored.rotation.y=0;scene.add(moored);
  boat(-420, 700, .9, .3); boat(520, 520, .8, -.2); boat(-900, 1200, .8, .1);

  // Tramvay: gerçek hat üzerinde gidip gelir
  // Hat Bostanlı ve Atakent boyunca sürer; harita verisinin bittiği yerde döner.
  const kes=p=>{const i=p.findIndex(([x,z])=>x<-3440||z<-1790),j=p.findLastIndex(([x,z])=>x<-3440||z<-1790);return i<0?p:i>p.length-1-j?p.slice(0,i):p.slice(j+1)};
  const batiRay=k=>(bostanli.rails||[]).filter(r=>r.k===k).map(r=>kes(r.p)).filter(p=>p.length>1);
  const tramPath = railPieces.length ? chainRails([...railPieces, ...batiRay('tram')]) : null;
  animated.trams = [];
  const tramSet = (path, at, dir, izban) => {
    const modules = [], n = izban ? 6 : 5, len = izban ? 17 : 6.2, gap = izban ? 17.4 : 6.5;
    for (let i = 0; i < n; i++) {
      const g = new T.Group();
      if (izban) {
        dynamicBox(g, 0xe9ecee, 0, 2.25, 0, len, 2.7, 2.8); dynamicBox(g, 0x22323c, 0, 2.6, 0, len - .5, .95, 2.84);
        dynamicBox(g, 0x1f6fb2, 0, 1.25, 0, len + .02, .4, 2.83); dynamicBox(g, 0x3a3f42, 0, .6, 0, len - 1, .6, 2.3); dynamicBox(g, 0xc9ced0, 0, 3.72, 0, len - 3, .3, 2);
        for (const d of [-5.2, 0, 5.2]) dynamicBox(g, 0x9fb0b8, d, 2.05, 0, 1.3, 2.1, 2.86);
      } else {
        dynamicBox(g, 0xf2f2ee, 0, 1.9, 0, 6.2, 2.6, 2.55); dynamicBox(g, 0x2a3a44, 0, 2.15, 0, 6.0, 1.1, 2.6);
        dynamicBox(g, 0x23a3a0, 0, 1.0, 0, 6.21, .35, 2.56); dynamicBox(g, 0xd7d9d5, 0, 3.3, 0, 5.6, .25, 2.2); dynamicBox(g, 0x3a3f42, 0, .5, 0, 5.6, .5, 2.2);
      }
      scene.add(g); modules.push(g);
    }
    const t = { modules, path, s: path.len * at, dir, wait: 0, gap, n, hiz: izban ? 15 : 8 };
    animated.trams.push(t); return t;
  };
  if (tramPath && tramPath.len > 60) {
    for (const [i, at] of (tramPath.len > 3500 ? [.12, .4, .62, .85] : [.3]).entries()) tramSet(tramPath, at, i % 2 ? -1 : 1);
    animated.tram = animated.trams[0];
  }
  { // İZBAN: iki paralel hat, her birinde bir dizi
    const hat = batiRay('rail').map(makePath).filter(p => p.len > 900);
    hat.slice(0, 2).forEach((p, i) => tramSet(p, i ? .7 : .25, i ? -1 : 1, true));
  }

  // Arabalar (instanced)
  const updateTraffic=createTraffic(scene,roadPaths,parkedCars,lowPower,rnd,samplePath,signal,
    (bostanli.roads||[]).map(r=>({...makePath(r.p),k:r.k,w:r.w,n:r.n||'',tek:!!r.o})));
  const karHavuz=[],karRakip=[]; // kışın sahilde kar topu oynayanlar (mevsim.js)
  let kids = null; // 1705 Sokak'taki top oynayan çocuklar (aşağıda kalabalıkla kurulur)
  // Yayalar (instanced)
  const walkRoads = roadPaths.filter(p => (p.k === 'pedestrian' || p.k === 'footway' || p.k === 'living_street' || p.k === 'path') && p.len > 25 && Math.hypot(p.pts[0][0], p.pts[0][1]) < 900);
  const kemalPaths = walkRoads.filter(p => p.n.startsWith('Kemal Paşa'));
  // Bulvardaki yaya akışını çarşı kalabalığından ayrı yönet.
  const bazaar=kemalPaths.find(p=>p.pts[0][0]===0);
  if(bazaar){
    const trimmed={...bazaar,...makePath(bazaar.pts.slice(6))};
    walkRoads[walkRoads.indexOf(bazaar)]=trimmed;
    kemalPaths[kemalPaths.indexOf(bazaar)]=trimmed;
  }
  if (walkRoads.length) {
    const N = lowPower ? 70 : 192;
    const people = [];
    for (let i = 0; i < N; i++) {
      const p = i < N * .45 && kemalPaths.length ? kemalPaths[i%6===5?kemalPaths.length-1:0] : walkRoads[Math.floor(rnd() * walkRoads.length)];
      people.push({ p, s: rnd() * p.len, dir: rnd() < .5 ? 1 : -1, speed: 1 + rnd() * .6, off: (rnd() - .5) * Math.max(0, p.w - 1.4), phase: rnd() * 6 });
      people[i].height = .92 + rnd() * .17;
      people[i].build = .88 + rnd() * .25;
    }
    // Çarşıdaki iki başlangıç noktasında kaldırımlara yakın, karşılıklı akış.
    const avenue = kemalPaths[0];
    if (avenue) {
      for(const walker of people)if(walker.p===avenue)walker.off*=.33;
      // Çarşı girişinde kısa mesafe yürüyenler ana akışa katılır.
      const entry={...avenue,...makePath(avenue.pts.slice(1,5))};
      for(let i=0;i<(lowPower?5:15);i++){
        people.push({p:entry,dir:i%2?1:-1,s:6+i*4.75,off:((i*7)%11-5)*.42,
          speed:1.04+.075*(i%6),height:.94+rnd()*.12,build:.91+rnd()*.18,phase:rnd()*6});
      }
      const pairs=lowPower?9:23;
      for(let i=0;i<pairs;i++)for(let j=0;j<2;j++){
        const dir=i%2===0?1:-1;
        people.push({p:avenue,dir,s:(i+.52)*avenue.len/pairs+j*.44,off:dir*(.89+j*.88),
          speed:1.13+.11*(i%4),height:.93+rnd()*.14,build:.89+rnd()*.19,phase:rnd()*6});
      }
      for (const [i, s, off, dir] of [[0, 50, 1.6, -1], [1, 55, -2.3, 1], [2, 282, -1.8, -1], [3, 288, 2.1, 1]]) {
        Object.assign(people[i], { p: avenue, s: Math.min(s, avenue.len - 1), off, dir });
      }
    }
    // 1690'ın ilk dar kesitinde müşteriler ile yayalar için ayrı şeritler.
    const ulviPath=walkRoads.find(p=>p.n===streetName);
    if(ulviPath){
      for(const w of people)if(w.p===ulviPath)w.off*=.24;
      for(let i=0;i<(lowPower?12:32);i++){
        const dir=i%2?-1:1;
        people.push({p:ulviPath,dir,s:(.37+i)*ulviPath.len/(lowPower?12:32),off:dir*(.64+.49*rnd()),speed:1.17+.18*rnd(),phase:6*rnd(),height:.93+rnd()*.15,build:.91+rnd()*.18});
      }
    }
    const camiLane=walkRoads.find(p=>p.n==='1722. Sokak');
    if(camiLane){
      for(const w of people)if(w.p===camiLane)w.off*=.21;
      for(let i=0;i<(lowPower?5:11);i++){
        const dir=i%2?1:-1;
        people.push({p:camiLane,dir,s:1.41+i*2.77,off:dir*(.62+rnd()*.72),speed:1.11+rnd()*.18,
          phase:rnd()*6,height:.93+rnd()*.134,build:.93+rnd()*.13});
      }
    }
    const lane=walkRoads.find(p=>p.n==='1690. Sokak'&&p.pts[0][0]===-120.8);
    if(lane){
      const footpath={...makePath([[-120.8,-80.5],[-120.2,-82],[-118.74,-86.3],[-116.54,-90.47],
        [-115.44,-95.92],[-112.62,-102.77],[-108.1,-115.9],[-102.2,-132.2]]),k:'living_street',food:true};
      for(const w of people)if(w.p===lane)w.off*=.18;
      const count=lowPower?14:32;
      for(let i=0;i<count;i++){
        const dir=i%2?-1:1;
        people.push({p:footpath,dir,s:(i+.45)*footpath.len/count,off:dir*(.365+.139*rnd()),
          speed:1.175+.034*Math.sin(i*3.4),phase:rnd()*6,height:.925+rnd()*.155,build:.9+rnd()*.2});
      }
    }
    for(const p of neighborhood.walks){
      for(let i=0;i<(lowPower?2:4);i++)people.push({p,s:p.len*(i+.36)/4,dir:i%2?1:-1,speed:1.16+rnd()*.39,off:(i%2?1:-1)*(p.w*.5+.78),height:.95+rnd()*.1,build:.96+rnd()*.1,phase:rnd()*6});
    }
    const crossing={...makePath([crossingPoint(0,10.9),crossingPoint(0,-10.9)]),k:'pedestrian'};
    for(const dir of [-1,1])for(let i=0;i<3;i++){
      people.push({p:crossing,s:dir===1?0:crossing.len,dir,speed:1.42+i*.085,off:dir*(.52+i*.78),
        phase:rnd()*6,height:.94+rnd()*.13,build:.92+rnd()*.15,waiting:true,crossing:true});
    }
    const transfer={...makePath([[43.6,-591],[42.1,-578],[41.7,-565],[41,-556],[42.5,-546],[46,-546.3],[52,-550],[56,-557.5],[73,-570.4],[79,-574.8]]),k:'pedestrian',w:3};
    const commuters=lowPower?8:21;
    for(let i=0;i<commuters;i++){
      const dir=i%2?1:-1;
      people.push({p:transfer,dir,s:(i+.37)*transfer.len/commuters,off:dir*(.51+.47*rnd()),speed:1.19+.34*rnd(),
        phase:6*rnd(),height:.92+rnd()*.17,build:.88+rnd()*.25});
    }
    for(const [points,count,spread] of [[alsRoute.slice(0,6),29,1.58],[alsRoute.slice(5),71,2.96],[[quay(-103,5),quay(103,5)],18,1.35]]){
      const p={...makePath(points),k:'pedestrian',w:5},n=lowPower?Math.ceil(count*.45):count;
      for(let i=0;i<n;i++){
        const dir=i%2?1:-1;
        people.push({p,dir,s:(i+.45)*p.len/n,off:dir*(.49+spread*rnd()),speed:1.06+.45*rnd(),
          phase:6*rnd(),height:.91+.17*rnd(),build:.86+.26*rnd()});
      }
    }
    const pubPath={...makePath([quay(IZGU,MARKET),quay(IZGU,MARKET+END-2)]),k:'pedestrian',w:2.3};
    const patrons=lowPower?7:15;
    for(let i=0;i<patrons;i++){
      const dir=i%2?1:-1;
      people.push({p:pubPath,dir,s:(i+.33)*pubPath.len/patrons,off:dir*(.36+.38*rnd()),speed:.89+.42*rnd(),
        phase:6*rnd(),height:.92+.15*rnd(),build:.88+.26*rnd()});
    }
    // Kordon'da yürüyenler: deniz kenarı ve yol tarafı kaldırımı.
    for(const pts of [...kordon.walkPaths,...asansor.walkPaths,...konak.walkPaths,...bostanli.walkPaths]){
      const kp={...makePath(pts),k:'pedestrian',w:3.2},n=Math.max(2,Math.round(kp.len/(lowPower?140:55)));
      for(let i=0;i<n;i++){const dir=i%2?1:-1;people.push({p:kp,dir,s:(i+.4)*kp.len/n,off:dir*(.5+.9*rnd()),speed:.95+.4*rnd(),phase:6*rnd(),height:.92+.15*rnd(),build:.88+.24*rnd()});}
    }
    // Bostanlı sokakları: mahalle çok büyük; aynı yayalar oyuncunun çevresinde yeniden doğar (güncellemede).
    const batiSokak=(bostanli.roads||[]).filter(r=>r.k!=='trunk').map(r=>({...makePath(r.p),k:'bostanli',w:r.w,o:r.o})).filter(p=>p.len>30);
    if(batiSokak.length)for(let i=0;i<(lowPower?22:70);i++){
      const p=batiSokak[i*37%batiSokak.length],yan=i%2?1:-1;
      people.push({p,gezgin:batiSokak,yan,dir:i%3?1:-1,s:rnd()*p.len,x:0,y:0,z:9e4,off:0,speed:1+.45*rnd(),phase:6*rnd(),height:.92+.16*rnd(),build:.88+.25*rnd()});
    }
    // 1705 Sokak'ta top oynayan çocuklar (cocuklar.js)
    kids=createKids({scene,roadPaths,samplePath,heightAt:(x,z)=>{try{return heightAt(x,z)}catch{return .06}},lowPower});
    for(let i=0;i<16;i++)(i<4?karRakip:karHavuz).push({x:0,y:-200,z:0,yaw:0,stationary:true,waiting:true,hidden:true,phase:i,height:.95+(i*7%5)*.025,build:.94+(i%4)*.05,model:[1,0,2,3,4,5][i%6]});
    people.push(...karHavuz,...karRakip,...interiors.people,...bookstore.people,...food.staff,...vendors.staff,...stand.staff,...mussels.staff,...mussels.pool,...pubs.staff,court.rival,...kids.people);
    animated.walkers = createCrowd(scene, people, pick, lowPower);
    animated.waterfront = createWaterfront(scene, animated.walkers.assets, benches, lowPower, cafeGuests,[...food.diners,...camiGuests,...school.diners,...alaybey.diners,...alsancak.diners,...asansor.diners],alsancak.bars.seats);
    animated.coastalNight = createCoastalNightLife({ scene, assets: animated.walkers.assets, paths: roadPaths, samplePath, coastDist, lowPower });
  }
  const wingGeo = new T.BufferGeometry().setFromPoints([new T.Vector3(-1.2, 0, 0), new T.Vector3(-.5, .2, 0), new T.Vector3(0, 0, 0), new T.Vector3(.5, .2, 0), new T.Vector3(1.2, 0, 0)]);
  const birdMat = new T.LineBasicMaterial({ color: 0xf2f2ea });
  for (let i = 0; i < 14; i++) { const bird = new T.Line(wingGeo, birdMat); scene.add(bird); animated.birds.push({ mesh: bird, phase: rnd() * Math.PI * 2, radius: 30 + rnd() * 90, height: 18 + rnd() * 18, speed: .09 + rnd() * .07 }); }

  // ---------------------------------------------------------------- ışık ayarları
  const lightPresets = [
    { name: 'Altın saat', minutes: 18 * 60 + 15, zenith: 0x4a6fb4, horizon: 0xf6bd94, fog: 0xe3b7a0, sun: 0xffa562, intensity: 4.6, ambient: 1.75, pos: [-190, 74, 128], deep: 0x23506a, shallow: 0x4f8790, night: false },
    { name: 'Gündüz', minutes: 13 * 60, zenith: 0x2368c2, horizon: 0xb2d5ee, fog: 0xbcd3e3, sun: 0xfff6e2, intensity: 3.6, ambient: 1.35, pos: [135, 190, 88], deep: 0x2c5162, shallow: 0x497486, night: false },
    { name: 'Mavi saat', minutes: 20 * 60, zenith: 0x14243d, horizon: 0x4b6077, fog: 0x3b4d60, sun: 0x9fb2d8, intensity: .8, ambient: .78, pos: [-70, 80, 50], deep: 0x14313f, shallow: 0x29505c, night: true },
    { name: 'Gece', minutes: 22 * 60 + 30, zenith: 0x040921, horizon: 0x233656, fog: 0x192b47, sun: 0xb7d9ff, intensity: .66, ambient: .5, pos: [105,48,185], deep: 0x05132a, shallow: 0x0c2940, night: true, moon: true }
  ];
  const streetLights=streetLighting(scene,lampSources,lowPower);
  const nightMats = [...facadeMats, shopMat, resMat];
  function setLighting(index) {
    const p = lightPresets[index];
    const fogD = p.night ? .00052 : .00038;
    scene.background = new T.Color(p.horizon); scene.fog = new T.FogExp2(p.fog, fogD);
    skyUniforms.zenith.value.set(p.zenith); skyUniforms.horizon.value.set(p.horizon); skyUniforms.sunCol.value.set(p.sun);
    sun.color.set(p.sun); sun.intensity = p.intensity; sunOffset.fromArray(p.pos); skyUniforms.sunDir.value.copy(sunOffset).normalize();
    hemi.intensity = p.ambient; waterUniforms.deep.value.set(p.deep); waterUniforms.shallow.value.set(p.shallow); waterUniforms.fogCol.value.set(p.fog); waterUniforms.fogDensity.value = fogD;
    for (const mm of nightMats) { mm.emissive.set(p.night ? 0xffffff : 0x000000); mm.emissiveIntensity = p.night ? (mm === shopMat ? .38 : .8) : 0; }
    streetLights.enable(p.night);
    lampHeadMat.emissive.set(p.night ? 0xffe2aa : 0x000000); lampHeadMat.emissiveIntensity = p.night ? 2.2 : 0;
    ferryWindowMat.emissive.set(p.night ? 0xffd28a : 0x000000); ferryWindowMat.emissiveIntensity = p.night ? .95 : 0;
    updateTraffic.setNight?.(p.night);
    for(const mat of displayMats)mat.emissiveIntensity=p.night ? .85 : .23;
    for (const sm of signMats) sm.emissiveIntensity = p.night ? .55 : 0;
    lightIndex = index;
    liveClock = false;
    if (typeof p.minutes === 'number') clockMin = p.minutes;
    applyAtmosphere();
    return p;
  }

  // ---------------------------------------------------------------- mevsim ve hava
  // Işık ayarının üstüne bulut, sis, yağış, yaprak ve çim rengi uygular.
  const seasons = {
    kis: { name: 'Kış', leaf: 0xbcb495, dal: 0xe6e2da, grass: 0xd3d6cb, sun: .82, lift: -.25 },
    bahar: { name: 'Bahar', leaf: 0xffffff, grass: 0xffffff, sun: 1, lift: 0 },
    yaz: { name: 'Yaz', leaf: 0xf6eec4, grass: 0xf2e2a8, sun: 1.1, lift: .15 },
    sonbahar: { name: 'Sonbahar', leaf: 0xffa452, dal: 0xffffff, grass: 0xe6d29a, sun: .9, lift: -.12 }
  };
  const weathers = {
    acik: { name: 'Açık', cloud: 0, fog: 1, sun: 1, amb: 1, rough: .4 },
    bulutlu: { name: 'Bulutlu', cloud: .62, fog: 1.8, sun: .38, amb: 1.08, rough: .55 },
    ruzgarli: { name: 'Rüzgârlı', cloud: .28, fog: .9, sun: .9, amb: 1.03, rough: 1 },
    yagmur: { name: 'Yağmurlu', cloud: .86, fog: 2.7, sun: .2, amb: .92, fall: 'rain', rough: .75 },
    kar: { name: 'Karlı', cloud: .78, fog: 3, sun: .3, amb: 1.12, fall: 'snow', rough: .5 }
  };
  let kisSahne=null;
  let lightIndex = 0, seasonKey = 'bahar', weatherKey = 'acik';
  let liveClock = false, dayCount = 1, clockMin = 17 * 60 + 30; // 1 oyun günü = 16 gerçek dakika (1.5 dk/sn)
  const CLOCK_SPEED = 1.5; // oyun dakikası / gerçek saniye
  function clockPeriod(m = clockMin) {
    const h = (m / 60) % 24;
    if (h >= 7 && h < 10.5) return 'sabah';
    if (h >= 10.5 && h < 17) return 'gunduz';
    if (h >= 17 && h < 20.5) return 'aksamustu';
    return 'gece';
  }
  function formatClock(m = clockMin) {
    const tot = ((Math.floor(m) % 1440) + 1440) % 1440;
    return String(Math.floor(tot / 60)).padStart(2, '0') + ':' + String(tot % 60).padStart(2, '0');
  }
  function setClock(minutes, day = dayCount, enableLive = liveClock) {
    clockMin = ((minutes % 1440) + 1440) % 1440;
    dayCount = Math.max(1, Math.floor(day));
    liveClock = !!enableLive;
    applyAtmosphere();
  }
  function sampleClockPreset(m) {
    // 24 saat anahtar noktaları (dakika -> preset indeksi)
    const keys = [
      [0, 3], [330, 3], [420, 0], [540, 1], [960, 1], [1110, 0], [1200, 2], [1320, 3], [1440, 3]
    ];
    let a = keys[0], b = keys[1];
    for (let i = 0; i < keys.length - 1; i++) {
      if (m >= keys[i][0] && m <= keys[i + 1][0]) { a = keys[i]; b = keys[i + 1]; break; }
    }
    const t = b[0] === a[0] ? 0 : (m - a[0]) / (b[0] - a[0]);
    const pa = lightPresets[a[1]], pb = lightPresets[b[1]];
    const lerpC = (ha, hb) => tmpC.setHex(ha).lerp(new T.Color(hb), t).getHex();
    const h = m / 60;
    const isDay = h >= 6.2 && h <= 19.5;
    const sunAngle = ((h - 6) / 13) * Math.PI;
    const pos = isDay
      ? [-Math.cos(sunAngle) * 180, Math.max(25, Math.sin(sunAngle) * 230), 85]
      : [105, 65, 185];
    return {
      name: formatClock(m),
      zenith: lerpC(pa.zenith, pb.zenith),
      horizon: lerpC(pa.horizon, pb.horizon),
      fog: lerpC(pa.fog, pb.fog),
      sun: lerpC(pa.sun, pb.sun),
      intensity: T.MathUtils.lerp(pa.intensity, pb.intensity, t),
      ambient: T.MathUtils.lerp(pa.ambient, pb.ambient, t),
      pos,
      deep: lerpC(pa.deep, pb.deep),
      shallow: lerpC(pa.shallow, pb.shallow),
      night: h >= 20 || h < 6,
      moon: h >= 20.5 || h < 5.5
    };
  }
  const leafMaterials = [...leafMats, landmarks.leaf];
  const dryMats = [groundMat, stoneMat, cobbleMat].filter(Boolean);
  const baseRough = dryMats.map(m => m.roughness);
  const grey = new T.Color(), tmpC = new T.Color();
  function cloudy(hex, k) { return tmpC.setHex(hex).lerp(grey, k).clone(); }
  let lastNightState = null;
  function applyNightProps(isNight) {
    if (lastNightState === isNight) return;
    lastNightState = isNight;
    for (const mm of nightMats) { mm.emissive.set(isNight ? 0xffffff : 0x000000); mm.emissiveIntensity = isNight ? (mm === shopMat ? .38 : .8) : 0; }
    streetLights.enable(isNight);
    seasideTower.setNight(isNight);
    lampHeadMat.emissive.set(isNight ? 0xffe2aa : 0x000000); lampHeadMat.emissiveIntensity = isNight ? 2.2 : 0;
    ferryWindowMat.emissive.set(isNight ? 0xffd28a : 0x000000); ferryWindowMat.emissiveIntensity = isNight ? .95 : 0;
    updateTraffic.setNight?.(isNight);
    for (const mat of displayMats) mat.emissiveIntensity = isNight ? .85 : .23;
    for (const sm of signMats) sm.emissiveIntensity = isNight ? .55 : 0;
  }
  function applyAtmosphere() {
    const p = liveClock ? sampleClockPreset(clockMin) : lightPresets[lightIndex];
    const s = seasons[seasonKey], w = weathers[weatherKey];
    applyNightProps(p.night);
    skyUniforms.moon.value=p.moon?1:0;
    skyUniforms.overcast.value=w.cloud;
    grey.setHex(p.night ? 0x2c3540 : w.fall === 'snow' ? 0xc3c8cc : 0x9da4a9);
    const fogD = (p.night ? .00052 : .00038) * w.fog;
    const fogCol = cloudy(p.fog, w.cloud);
    scene.background = cloudy(p.horizon, w.cloud); scene.fog = new T.FogExp2(fogCol, fogD);
    skyUniforms.zenith.value.copy(cloudy(p.zenith, w.cloud * .9)); skyUniforms.horizon.value.copy(cloudy(p.horizon, w.cloud));
    skyUniforms.sunCol.value.copy(cloudy(p.sun, w.cloud));
    sun.color.copy(cloudy(p.sun, w.cloud * .6)); sun.intensity = p.intensity * w.sun * s.sun;
    sunOffset.fromArray(p.pos); sunOffset.y *= 1 + s.lift; skyUniforms.sunDir.value.copy(sunOffset).normalize();
    hemi.intensity = p.ambient * w.amb;
    waterUniforms.deep.value.copy(cloudy(p.deep, w.cloud * .45)); waterUniforms.shallow.value.copy(cloudy(p.shallow, w.cloud * .5));
    waterUniforms.fogCol.value.copy(fogCol); waterUniforms.fogDensity.value = fogD; siluetSis.value = Math.min(.995, .5 + Math.max(0, w.fog - 1) * .3); waterUniforms.rough.value = w.rough ?? .4;
    for (const m of leafMaterials) { m.color.setHex(m === landmarks.leaf ? s.leaf : s.dal ?? s.leaf); if (w.fall === 'snow') m.color.lerp(tmpC.setHex(0xffffff), .25); }
    grassMat.color.setHex(s.grass); for(const c of parkStat.cicek)c.color.setHex({kis:0x9d9684,sonbahar:0xd2bd95}[seasonKey]??0xffffff);
    // Kar: çim ve kaldırımlar beyazlaşır. Yağmur: zemin ıslak parlar.
    const snow = w.fall === 'snow', ortu = snow ? 1 : seasonKey === 'kis' ? (w.fall === 'rain' ? .1 : .5) : 0, glow = (p.night ? .12 : .55) * ortu; // kışın hafif kar örtüsü kalır
    grassMat.emissive.setHex(ortu ? 0xdfe5ea : 0); grassMat.emissiveIntensity = glow;
    dryMats.forEach((m, i) => {
      m.roughness = w.fall === 'rain' ? baseRough[i] * .42 : baseRough[i];
      if (m.emissive) { m.emissive.setHex(ortu ? 0xe8edf2 : 0); m.emissiveIntensity = glow * .45; }
    });
    rain.visible = w.fall === 'rain'; snowfall.visible = snow;
    farShore.set(p.night ? 1 - w.cloud * .6 : 0);
  }

  // Kameranın çevresinde dolaşan yağış kutusu.
  const FALL_R = 26, FALL_TOP = 22, FALL_BOTTOM = -4;
  function fallBox(count) {
    const a = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      a[i * 3] = (Math.random() * 2 - 1) * FALL_R; a[i * 3 + 1] = FALL_BOTTOM + Math.random() * (FALL_TOP - FALL_BOTTOM); a[i * 3 + 2] = (Math.random() * 2 - 1) * FALL_R;
    }
    return a;
  }
  const rainDrops = fallBox(lowPower ? 1600 : 5200);
  const rainGeo = new T.BufferGeometry();
  rainGeo.setAttribute('position', new T.BufferAttribute(new Float32Array(rainDrops.length * 2), 3).setUsage(T.DynamicDrawUsage));
  const rain = new T.LineSegments(rainGeo, new T.LineBasicMaterial({ color: 0xb8c4cf, transparent: true, opacity: .42, depthWrite: false }));
  rain.frustumCulled = false; rain.visible = false; rain.renderOrder = 3; scene.add(rain);
  const flakes = fallBox(lowPower ? 1400 : 4200);
  const snowGeo = new T.BufferGeometry();
  snowGeo.setAttribute('position', new T.BufferAttribute(new Float32Array(flakes.length), 3).setUsage(T.DynamicDrawUsage));
  const flakeTex = simpleTexture(64, (g) => {
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 30); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.5, 'rgba(255,255,255,.7)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  });
  const snowfall = new T.Points(snowGeo, new T.PointsMaterial({ map: flakeTex, size: .11, transparent: true, depthWrite: false, color: 0xffffff }));
  snowfall.frustumCulled = false; snowfall.visible = false; snowfall.renderOrder = 3; scene.add(snowfall);
  const wrap = (v, r) => ((v + r) % (2 * r) + 2 * r) % (2 * r) - r;
  function updateFall(dt, camera, t) {
    if (!camera || !(rain.visible || snowfall.visible)) return;
    const { x: cx, y: cy, z: cz } = camera.position;
    if (rain.visible) {
      const out = rainGeo.attributes.position.array, n = rainDrops.length / 3;
      for (let i = 0; i < n; i++) {
        let y = rainDrops[i * 3 + 1] - 17 * dt;
        if (y < FALL_BOTTOM) y += FALL_TOP - FALL_BOTTOM;
        rainDrops[i * 3 + 1] = y;
        const x = cx + wrap(rainDrops[i * 3] - cx, FALL_R), z = cz + wrap(rainDrops[i * 3 + 2] - cz, FALL_R);
        const yy = Math.max(cy, 1.6) + y;
        out.set([x, yy, z, x + .05, yy - .55, z + .03], i * 6);
      }
      rainGeo.attributes.position.needsUpdate = true;
    }
    if (snowfall.visible) {
      const out = snowGeo.attributes.position.array, n = flakes.length / 3;
      for (let i = 0; i < n; i++) {
        let y = flakes[i * 3 + 1] - 1.1 * dt;
        if (y < FALL_BOTTOM) y += FALL_TOP - FALL_BOTTOM;
        flakes[i * 3 + 1] = y;
        const sway = Math.sin(t * .9 + i) * .35;
        out[i * 3] = cx + wrap(flakes[i * 3] + sway - cx, FALL_R);
        out[i * 3 + 1] = Math.max(cy, 1.6) + y;
        out[i * 3 + 2] = cz + wrap(flakes[i * 3 + 2] + Math.cos(t * .7 + i * 1.3) * .3 - cz, FALL_R);
      }
      snowGeo.attributes.position.needsUpdate = true;
    }
  }
  function setWeather(season = seasonKey, weather = weatherKey) {
    if (seasons[season]) seasonKey = season;
    if (weathers[weather]) weatherKey = weather;
    setSeasonLooks(seasonKey);
    animated.walkers?.setSeason(seasonKey);
    applyAtmosphere();
    kisSahne?.setSeason(seasonKey,weatherKey);
    return { season: seasonKey, weather: weatherKey, seasonName: seasons[seasonKey].name, weatherName: weathers[weatherKey].name, rough: weathers[weatherKey].rough ?? .4 };
  }
  setLighting(0);

  // ---------------------------------------------------------------- yürünebilirlik
  function canWalk(x, z) {
    if(kisSahne?.blocked(x,z))return false;
    const kw=asansor.canWalk(x,z); if(kw!==null)return kw;
    const kn=konak.canWalk(x,z); if(kn!==null)return kn;
    const bw=bostanli.canWalk(x,z); if(bw!==null)return bw;
    if(kordon.canWalk(x,z))return true;
    if(z>AZ-80)return alsancak.canWalk(x,z);
    if(atStand(x,z))return false;
    const kp=kiyiYerleri.canWalk(x,z); if(kp!==null)return kp;
    if(parkYeri.blocked(x,z))return false;
    if(streetFixtures.some(([a,b,r])=>(x-a)**2+(z-b)**2<r*r))return false;
    if(alaybey.blocked(x,z))return false;
    if(school.blocked(x,z))return false;
    if(court.blocked(x,z)||coastalCourts.blocked(x,z))return false;
    if(signal.blocked(x,z))return false;
    const shop=bookstore.walkable(x,z);
    if(shop!==null)return shop;
    const inShop=interiors.walkable(x,z);
    if(inShop!==null)return inShop;
    if (cafeBlocked(x,z) || neighborhood.blocked(x,z)) return false;
    if (x < X0 + 4 || x > X1 - 4 || z < Z0 + 4 || z > Z1 + 40) return false;
    if (amazonlar.some(([cx,cz])=>Math.hypot(x-cx,z-cz)<1.28)) return false;
    if (Math.hypot(x-anitMerkezi[0],z-anitMerkezi[1]) < 16.9) return false;
    if (Math.hypot(x-insanHaklari[0],z-insanHaklari[1]) < 8.3) return false;
    const onPier = pierPoly && pip(x, z, pierPoly);
    if (!onPier && !pip(x, z, land)) return false;
    if (!onPier && nearSeaWall(x, z)) return false;
    const inner = landmarks.walkable(x, z); // Kule Sakinleri iç mekânı
    if (inner !== null) return inner;
    return !insideBuilding(x, z, .35);
  }
  // Balık tutma: kıyıya en yakın nokta ve bir noktanın denizde olup olmadığı.
  function shore(x, z) {
    let best = { d: Infinity, x: 0, z: 0 };
    for (let i = 0; i < coast.length - 1; i++) {
      const [ax, az] = coast[i], [bx, bz] = coast[i + 1], dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz;
      const t = L ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)) : 0;
      const px = ax + t * dx, pz = az + t * dz, d = Math.hypot(x - px, z - pz);
      if (d < best.d) best = { d, x: px, z: pz };
    }
    const k = kordon.shore(x, z), b = bostanli.shore(x, z);
    if (b.d < best.d && b.d <= k.d) return b;
    return k.d < best.d ? k : best;
  }
  function isWater(x, z) { return !asansor.isLand(x, z) && !konak.isLand(x, z) && !bostanli.isLand(x, z) && !pip(x, z, land) && !(pierPoly && pip(x, z, pierPoly)) && !kordon.isLand(x, z) && !(z > AZ - 80 && alsancak.canWalk(x, z)); }
  function heightAt(x, z) { const kp=kiyiYerleri.height(x,z)??parkYeri.height(x,z); if(kp!==null)return kp; const ah=asansor.height(x,z); if(ah!==null)return ah; const nh=konak.height(x,z); if(nh!==null)return nh; const bh=bostanli.height(x,z); if(bh!==null)return bh; const kh=kordon.height(x,z); if(kh!==null)return kh; if(z>AZ-80)return .08; return pierPoly && pip(x, z, pierPoly) ? PIER_Y : cafeHeight(x,z); }

  // ---------------------------------------------------------------- güncelleme
  const st = { x: 0, z: 0, dx: 0, dz: 0 };
  // Bostanlı yayası uzakta kaldıysa oyuncunun 25-170 m çevresindeki bir sokağa geçer (ilk kez değilse gözünün önünde belirmez).
  const yakinYol=new Map();
  function gezdir(w,camera){
    if(!yakinYol.size)for(const p of w.gezgin)for(let s=4;s<p.len;s+=22){samplePath(p,s,st);const k=Math.floor(st.x/60)+','+Math.floor(st.z/60);yakinYol.has(k)?yakinYol.get(k).push([p,s,st.x,st.z]):yakinYol.set(k,[[p,s,st.x,st.z]])}
    const c=camera.position,ilk=w.z>8e4;
    for(let t=0;t<7;t++){
      const a=Math.random()*6.283,r=25+Math.random()*145,list=yakinYol.get(Math.floor((c.x+Math.cos(a)*r)/60)+','+Math.floor((c.z+Math.sin(a)*r)/60));
      if(!list)continue;
      const [p,s,x,z]=list[Math.floor(Math.random()*list.length)],d=Math.hypot(x-c.x,z-c.z);
      if(d<(ilk?12:95)||d>185)continue;
      w.p=p;w.s=s;w.yaw=undefined;return;
    }
  }
  let lastT = 0, playerAt = null;
  function update(t, reducedMotion = false, camera) {
    const tm = reducedMotion ? 0 : t, dt = Math.min(.05, Math.max(0, t - lastT)); lastT = t;
    if (liveClock && dt > 0) {
      clockMin += dt * CLOCK_SPEED;
      if (clockMin >= 1440) { clockMin -= 1440; dayCount++; }
      applyAtmosphere();
    }
    const activeNight = liveClock ? (clockMin / 60 >= 20 || clockMin / 60 < 6) : lightPresets[lightIndex].night;
    waterUniforms.time.value = tm;
    if (camera) sky.position.copy(camera.position);
    if (camera) {
      streetLights.update(camera.position,dt);
      asansor.setViewer(camera.position.y);
      // Asansör terasında pus incelir; sahne ve deniz sisi birlikte ölçeklenir.
      const f = scene.fog;
      if (f) { f.baseDensity ??= f.density; const k = asansor.haze(camera); f.density = f.baseDensity * k; waterUniforms.fogDensity.value = f.baseDensity * k; }
    }
    if(camera)alsancak.bars.update(camera,activeNight);
    konak.update?.(clockMin,activeNight);
    interiors.update(camera,activeNight,dt);
    animals?.update(dt,camera,reducedMotion); decor.update(camera);
    neighborhood.update(camera);
    landmarks.update(camera, dt);
    updateFall(dt, camera, tm);
    kisSahne?.update(dt,tm,camera,reducedMotion);
    farShore.update(tm, camera);
    animated.boats.forEach((b, i) => { b.group.position.y = Math.sin(tm * .7 + b.phase) * .08; b.group.rotation.z = Math.sin(tm * .5 + b.phase) * .004; if (i > 0 && !reducedMotion) b.group.position.x = b.baseX + Math.sin(tm * .02 + b.phase) * 160; });
    for (const tram of animated.trams || []) {
      const uc = tram.gap * tram.n / 2 + 4;
      if (!reducedMotion) {
        if (tram.wait > 0) tram.wait -= dt; else { tram.s += tram.dir * tram.hiz * dt; if (tram.s > tram.path.len - uc || tram.s < uc) { tram.dir *= -1; tram.wait = 6; tram.s = Math.max(uc, Math.min(tram.path.len - uc, tram.s)); } }
      }
      tram.modules.forEach((g, i) => { samplePath(tram.path, tram.s - (i - (tram.n - 1) / 2) * tram.gap, st); g.position.set(st.x, 0, st.z); g.rotation.y = Math.atan2(-st.dz, st.dx); });
    }
    signal.update(dt);
    updateTraffic(reducedMotion ? 0 : dt,camera);
    const W = animated.walkers;
    if (W) {
      kids?.update(reducedMotion ? 0 : dt, playerAt, kids.toast);
      W.people.forEach((w, i) => {
        if(w.stationary)return;
        if(w.gezgin){
          if(!camera||camera.position.x>-880)return;
          if((w.x-camera.position.x)**2+(w.z-camera.position.z)**2>36100)gezdir(w,camera);
          w.off=(w.p.o?1:w.yan)*(w.p.w/2+.85); // hep aynı kaldırımda; tek yönlü bulvarda refüj solda kaldığından sağda
        }
        // Çarpışma: çarpılan yaya kısa süre durur ve oyuncuya döner; önünde oyuncu varsa bekler.
        if(w.stun>0)w.stun-=dt;
        const blocked=w.stun>0||!!(playerAt&&w.x!=null&&(w.x-playerAt.x)**2+(w.z-playerAt.z)**2<1.2&&(playerAt.x-w.x)*Math.sin(w.yaw||0)+(playerAt.z-w.z)*Math.cos(w.yaw||0)>0);
        if(w.crossing){
          if(signal.left>w.p.len/w.speed)w.waiting=false;
          if(!w.waiting&&!reducedMotion&&!blocked){
            w.s+=w.dir*w.speed*dt;
            if(w.s<=0||w.s>=w.p.len){
              w.s=T.MathUtils.clamp(w.s,0,w.p.len);w.dir*=-1;w.waiting=true;
            }
          }
        }else if (!reducedMotion&&!blocked) { w.s += w.dir * w.speed * dt; if (w.s > w.p.len - .5) { w.s = w.p.len - .5; w.dir = -1; } if (w.s < .5) { w.s = .5; w.dir = 1; } }
        samplePath(w.p, w.s, st); const fx = st.dx * w.dir, fz = st.dz * w.dir;
        // Çarşı girişinde kaidelerin arasından geç, sonra tekrar şeridine dön.
        const approach = Math.hypot(st.x + 43, st.z + 7);
        const offset = w.crossing?w.off:w.off * (.53 + .47 * T.MathUtils.smootherstep(approach, 3, 13));
        w.x = st.x - st.dz * offset;
        w.z = st.z + st.dx * offset;
        const roadHeight = w.p.n===streetName ? .078 : w.p.food || w.p.n==='1722. Sokak' ? .075 : w.p.k === 'pedestrian' ? .068 : w.p.k === 'living_street' ? .06 : .045;
        w.y = Math.max(heightAt(w.x, w.z), roadHeight);
        const target = w.stun>0&&playerAt ? Math.atan2(playerAt.x - w.x, playerAt.z - w.z) : Math.atan2(fx, fz);
        w.yaw ??= target;
        const turn = Math.atan2(Math.sin(target - w.yaw), Math.cos(target - w.yaw));
        w.yaw += turn * (1 - Math.exp(-10 * dt));
        if (!reducedMotion&&!w.waiting&&!blocked) w.phase += dt * w.speed * 4.8 / w.height;
      });
      W.draw(camera, !reducedMotion);
      animated.waterfront(tm,camera,activeNight);
      animated.coastalNight?.update(reducedMotion?0:dt,tm,camera,activeNight);
    }
    animated.birds.forEach(b => { const a = tm * b.speed + b.phase; b.mesh.position.set(Math.cos(a) * b.radius + 20, b.height + Math.sin(a * 3) * 2, 60 + Math.sin(a) * b.radius * .6); b.mesh.rotation.set(0, -a, Math.sin(tm * 1.8 + b.phase) * .2); });
    animated.flags.forEach(f => { const pos = f.geometry.attributes.position; for (let i = 0; i < pos.count; i++) { const x = pos.getX(i); pos.setZ(i, Math.sin(tm * 3 + x * 2) * (x + 2.8) / 5.6 * .32); } pos.needsUpdate = true; f.geometry.computeVertexNormals(); });
  }

  // Ağaçların mevsimi, dökülen yapraklar ve kış sahili (mevsim.js)
  kisSahne=createSeasonScene({scene,coast,canWalk,heightAt,havuz:karHavuz,rakipler:karRakip,lowPower});

  // Sokak kedileri ve köpekleri (hayvanlar.js)
  const animals=createAnimals({scene,canWalk,heightAt,homes:interleave(animalHomes),lowPower});
  function interleave(h){const a=h.filter(q=>q[2]==='sahil').sort((p,q)=>Math.hypot(p[0]+40,p[1]-90)-Math.hypot(q[0]+40,q[1]-90)),b=h.filter(q=>q[2]==='carsi'),o=[];for(let i=0;i<Math.max(a.length,b.length);i++){if(a[i])o.push(a[i]);if(b[i])o.push(b[i]);}return o;}
  return {
    signal, kis: kisSahne,
    interactions: { spots: [...interiors.spots, ...vendors.spots, ...stand.spots, ...mussels.spots, ...pubs.spots], seats: [...cafeSeats, ...alsancak.bars.playerSeats, ...(animated.waterfront?.freeSeats || [])] },
    boats:bostanli.boats, shore, isWater, court, ferry, moored, mussel: mussels, karatas: asansor, animals,
    // carpisma.js: oyuncunun yeri (yayalar onu görünce durur), insanlar ve araçlar
    setPlayer: (x, z) => { playerAt ??= { x: 0, z: 0 }; playerAt.x = x; playerAt.z = z; }, crowd: () => animated.walkers?.people || [], traffic: updateTraffic, get kids() { return kids; },
    scene, update, setLighting, setWeather, seasons, weathers, setSatelliteOverlay, lightPresets, canWalk, heightAt, focus, osm: {...OSM,land:land.flat()}, paths: roadPaths, samplePath,
    setClock, getTimeInfo: () => ({ day: dayCount, minutes: clockMin, hour: Math.floor(clockMin / 60) % 24, minute: Math.floor(clockMin) % 60, text: formatClock(clockMin), liveClock, period: liveClock ? clockPeriod() : (lightPresets[lightIndex].night ? 'gece' : lightIndex === 0 ? 'aksamustu' : 'gunduz') }),
    colliders: blockers,
    stats: { seafront, streetTrees, medianPoles, hiza: OSM.hizaBilgi, instances: instanceCount, batches: batches.size, buildings: prepared.length, roads: OSM.roads.length, signs: shops.all().length, windows: windowsLit,
      walkers:animated.walkers?.people.length, foodWalkers:animated.walkers?.people.filter(w=>w.p?.food).length, diners:food.diners.length+camiGuests.length+school.diners.length+alaybey.diners.length+alsancak.diners.length,
      get decor(){return decor.stats},animals:animals.list.length,animalSpots:animals.list.map(a=>[a.kind,+a.x.toFixed(1),+a.z.toFixed(1)]),seaWall:[...seaWall.values()].reduce((n,l)=>n+l.length,0),shopFronts:shops.matched.size, bazaarSigns:shops.labels.length, streetFixtures:streetFixtures.length },
    materials: materialCache,
    // olay3b.js: 3B olay sahneleri aynı yüzeyleri, ışığı, denizi ve insan modellerini kullanır.
    kit: { ground: groundMat, stone: stoneMat, asphalt: asphaltMat, grass: grassMat, bark, palmLeaf, frond: geo.frond, rock: geo.rock, water: waterMaterial, sky, sun, hemi, get people() { return animated.walkers?.assets || []; } },
    // gorsel.js: PBR haritaları türetilecek yüzeyler ve ortam ışığı için gökyüzü
    look: { sky, envIntensity: .55, surfaces: [
      { material: trunkMat, bump: 3, normal: 1.1 },
      ...facadeMats.map(material => ({ material, glass: true, bump: 2.5, normal: .7, roughVar: .2 })),
      { material: shopMat, glass: true, normal: .4 }, { material: resMat, glass: true, normal: .6 },
      { material: roofMat, bump: 2, normal: .6 }, { material: tileMat, bump: 3.5, normal: 1.1, roughVar: .3 },
      { material: groundMat, bump: 3, normal: .9, roughVar: .3 }, { material: stoneMat, bump: 3, normal: 1 },
      { material: cobbleMat, bump: 4, normal: 1.2, roughVar: .35 }, { material: asphaltMat, bump: 1.5, normal: .5, roughVar: .15 },
      { material: linedMat, bump: 1.5, normal: .5 }, { material: bikeMat, bump: 1.5, normal: .5 }, { material: grassMat, bump: 2.5, normal: .8, roughVar: .1 }] }
  };
}
