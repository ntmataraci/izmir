import { KORDON } from './data/kordon_osm.js';
import { AX, AZ } from './alsancak.js';

// Vapur iskeleleri. Pasaport ve Konak, OSM'deki iskele binalarından hesaplanır:
// binanın denize bakan kenarının 12 m açığı yanaşma yeri (vapur kenara paralel durur),
// karaya bakan kenarının 5 m gerisi yolcu kapısı (bilet ve iniş noktası).
//  dock: vapurun merkezi (dünya x, z)   yaw: yanaşınca vapurun dönüşü
//  gate: yolcu kapısı                   face: inen yolcunun bakış açısı (karaya)

function oriented(poly) {
  let best = 0, ang = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L > best) { best = L; ang = Math.atan2(b[1] - a[1], b[0] - a[0]); }
  }
  const c = Math.cos(ang), s = Math.sin(ang);
  let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
  for (const [x, z] of poly) { const a = x * c + z * s, b = -x * s + z * c; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); }
  const P = (a, b) => [a * c - b * s, a * s + b * c];
  return [P(a0, b0), P(a1, b0), P(a1, b1), P(a0, b1)];
}

function pierPort(name) {
  const pier = KORDON.piers.find(p => p.name === name);
  if (!pier) return null;
  const r = oriented(pier.p);
  const sides = r.map((a, i) => { const b = r[(i + 1) % 4]; return { a, b, m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }; });
  const sea = sides.reduce((x, y) => (y.m[1] < x.m[1] ? y : x));
  const land = sides.reduce((x, y) => (y.m[1] > x.m[1] ? y : x));
  let ou = sea.m[0] - land.m[0], ov = sea.m[1] - land.m[1];
  const L = Math.hypot(ou, ov) || 1; ou /= L; ov /= L;
  const tu = sea.b[0] - sea.a[0], tv = sea.b[1] - sea.a[1];
  return {
    dock: [AX + sea.m[0] + ou * 12, AZ + sea.m[1] + ov * 12],
    yaw: Math.atan2(-tv, tu),
    gate: [AX + land.m[0] - ou * 5, AZ + land.m[1] - ov * 5],
    face: Math.atan2(ou, ov)
  };
}

export const PORTS = {
  karsiyaka: { name: 'Karşıyaka', dock: [62, 92], yaw: -.65 },
  alsancak: { name: 'Alsancak', dock: [AX, AZ - 58], yaw: 0 },
  pasaport: { name: 'Pasaport', ...pierPort('Pasaport İskelesi') },
  konak: { name: 'Konak', ...pierPort('Konak Vapur İskelesi') }
};
// Karşıyaka'dan kalkan hatlar (İzdeniz'deki gibi hepsi Karşıyaka'ya bağlanır).
export const LINES = ['alsancak', 'pasaport', 'konak'];
