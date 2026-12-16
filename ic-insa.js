// Orijinal: karsiyaka_carsi_3d/insa.js (dükkân içleri için kopya)
// Yapı kurucu: binlerce kutuyu malzemeye göre tek ağa birleştirir, çarpışma kutularını ve yürünebilir zeminleri tutar.
// Koordinatlar metre: x caddenin boyunca (batı→doğu/deniz), y yukarı, z enine.
import * as T from './vendor/three.module.min.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';

const WHITE = new T.Color(1, 1, 1);

export class Builder {
  constructor(mats) {
    this.mats = mats;            // anahtar → {mat, tile (doku kaç metre), shadow}
    this.parts = {};             // anahtar → geometri listesi
    this.colliders = [];         // {x0,x1,y0,y1,z0,z1}
    this.floors = [];            // {x0,x1,z0,z1,y, ramp?:{axis,a0,a1,y0,y1}}
  }
  push(key, g, color) {
    if (!this.mats[key]) throw new Error('malzeme yok: ' + key);
    const n = g.attributes.position.count, c = new Float32Array(n * 3), col = color ? new T.Color(color) : WHITE;
    for (let i = 0; i < n; i++) { c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; }
    g.setAttribute('color', new T.BufferAttribute(c, 3));
    if (!g.attributes.uv) g.setAttribute('uv', new T.BufferAttribute(new Float32Array(n * 2), 2));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
    if (!g.index) indexify(g);
    (this.parts[key] ||= []).push(g);
    return g;
  }
  // Eksene hizalı kutu, merkez (x,y,z) değil: x0..x1, y0..y1, z0..z1. UV metre ölçekli.
  box(key, x0, x1, y0, y1, z0, z1, o = {}) {
    if (x1 < x0) [x0, x1] = [x1, x0]; if (z1 < z0) [z0, z1] = [z1, z0];
    const w = x1 - x0, h = y1 - y0, d = z1 - z0;
    if (w <= 1e-4 || h <= 1e-4 || d <= 1e-4) return;
    const g = new T.BoxGeometry(w, h, d), tile = this.mats[key]?.tile || 1;
    g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    // UV dünya konumundan: yan yana parçalarda doku kesintisiz sürer.
    const P = g.attributes.position, Nn = g.attributes.normal, uv = g.attributes.uv;
    for (let i = 0; i < P.count; i++) {
      const nx = Nn.getX(i), ny = Nn.getY(i), x = P.getX(i), y = P.getY(i), z = P.getZ(i);
      let u, v;
      if (Math.abs(nx) > .5) { u = nx > 0 ? -z : z; v = y; } else if (Math.abs(ny) > .5) { u = x; v = ny > 0 ? -z : z; } else { u = nz(Nn, i) > 0 ? x : -x; v = y; }
      uv.setXY(i, u / tile, v / tile);
    }
    this.push(key, g, o.color);
    if (o.collide) this.colliders.push({ x0, x1, y0, y1, z0, z1 });
    if (o.floor) this.floors.push({ x0, x1, z0, z1, y: y1 });
  }
  // Herhangi bir geometriyi dönüştürüp ekler (ürünler, lambalar, bitkiler…).
  geo(key, g, color, { pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1] } = {}) {
    g = g.clone();
    const m = new T.Matrix4().compose(new T.Vector3(...pos), new T.Quaternion().setFromEuler(new T.Euler(rot[0], rot[1], rot[2], 'YXZ')), new T.Vector3(...scale));
    g.applyMatrix4(m);
    return this.push(key, g, color);
  }
  collide(x0, x1, y0, y1, z0, z1) {
    if (x1 < x0) [x0, x1] = [x1, x0]; if (z1 < z0) [z0, z1] = [z1, z0];
    this.colliders.push({ x0, x1, y0, y1, z0, z1 });
  }
  floor(x0, x1, z0, z1, y, ramp) {
    if (x1 < x0) [x0, x1] = [x1, x0]; if (z1 < z0) [z0, z1] = [z1, z0];
    this.floors.push({ x0, x1, z0, z1, y, ramp });
  }
  // Delikli duvar. Duvar düzlemi: axis 'x' ise x boyunca uzanır (z = c sabit), 'z' ise z boyunca (x = c sabit).
  // a0..a1 boy, y0..y1 yükseklik, t kalınlık (c'den itibaren dir yönüne), holes: [{a0,a1,y0,y1}]
  wall(key, axis, c, t, a0, a1, y0, y1, holes = [], o = {}) {
    const B = (p0, p1, q0, q1) => axis === 'x' ? this.box(key, p0, p1, q0, q1, c, c + t, o) : this.box(key, c, c + t, q0, q1, p0, p1, o);
    const hs = holes.map(h => ({ ...h, a0: Math.max(a0, h.a0), a1: Math.min(a1, h.a1) })).filter(h => h.a1 > h.a0).sort((p, q) => p.a0 - q.a0);
    let a = a0;
    for (const h of hs) {
      B(a, h.a0, y0, y1);
      B(h.a0, h.a1, y0, Math.max(y0, h.y0));
      B(h.a0, h.a1, Math.min(y1, h.y1), y1);
      a = h.a1;
    }
    B(a, a1, y0, y1);
  }
  build(scene) {
    const meshes = [];
    for (const [key, list] of Object.entries(this.parts)) {
      const info = this.mats[key], g = mergeGeometries(list, false);
      if (!g) { console.warn('birleşmedi', key); continue; }
      g.computeBoundingSphere();
      const m = new T.Mesh(g, info.mat);
      m.castShadow = info.shadow !== false && !info.mat.transparent; m.receiveShadow = info.receive !== false;
      m.name = key; m.matrixAutoUpdate = false; m.updateMatrix();
      scene.add(m); meshes.push(m);
    }
    this.parts = {};
    return meshes;
  }
}
const nz = (N, i) => N.getZ(i);
function indexify(g) {
  const n = g.attributes.position.count, idx = new Uint32Array(n); for (let i = 0; i < n; i++) idx[i] = i; g.setIndex(new T.BufferAttribute(idx, 1)); return g;
}

// Oyuncunun ayağının altındaki en yüksek zemin (adım yüksekliğini aşmayan).
export function groundAt(floors, x, z, y, step = .55) {
  let best = -Infinity;
  for (const f of floors) {
    if (x < f.x0 || x > f.x1 || z < f.z0 || z > f.z1) continue;
    let h = f.y;
    if (f.ramp) { const r = f.ramp, p = r.axis === 'x' ? x : z, t = Math.min(1, Math.max(0, (p - r.a0) / (r.a1 - r.a0))); h = r.y0 + (r.y1 - r.y0) * t; }
    if (h <= y + step && h > best) best = h;
  }
  return best === -Infinity ? 0 : best;
}
// Daire (oyuncu) – kutu çözümü, xz düzleminde. Gövde y..y+1.7.
export function resolve(colliders, p, y, r = .3) {
  for (let it = 0; it < 3; it++) {
    let moved = false;
    for (const c of colliders) {
      if (c.off || y + 1.7 <= c.y0 || y + .35 >= c.y1) continue;
      const cx = Math.max(c.x0, Math.min(p.x, c.x1)), cz = Math.max(c.z0, Math.min(p.z, c.z1));
      let dx = p.x - cx, dz = p.z - cz; const d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue;
      if (d2 < 1e-9) { // merkez kutunun içinde: en kısa kenardan dışarı it
        const e = [p.x - c.x0, c.x1 - p.x, p.z - c.z0, c.z1 - p.z], m = Math.min(...e), k = e.indexOf(m);
        if (k === 0) p.x = c.x0 - r; else if (k === 1) p.x = c.x1 + r; else if (k === 2) p.z = c.z0 - r; else p.z = c.z1 + r;
      } else { const d = Math.sqrt(d2); p.x = cx + dx / d * r; p.z = cz + dz / d * r; }
      moved = true;
    }
    if (!moved) break;
  }
}
