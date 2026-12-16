// Orijinal: karsiyaka_carsi_3d/dokular.js (dükkân içleri için kopya)
// Kodla üretilen dokular: renk + yükseklikten türetilen normal haritası + pürüzlülük haritası.
// Hiçbir dış resim kullanılmaz (lisans derdi yok); tümü döşenebilir (kenarları birbirine uyar).
import * as T from './vendor/three.module.min.js';

export function mulberry(a) {
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

// Döşenebilir değer gürültüsü (fbm). bx/by: ilk oktavdaki ızgara sayısı (yatay/dikey ayrı olabilir → uzamış desen).
function noise(N, bx, by, oct, seed) {
  const r = mulberry(seed), out = new Float32Array(N * N); let amp = 1, tot = 0;
  for (let o = 0; o < oct; o++) {
    const gx = bx << o, gy = by << o, grid = new Float32Array(gx * gy);
    for (let i = 0; i < grid.length; i++) grid[i] = r();
    const sx = gx / N, sy = gy / N;
    for (let y = 0; y < N; y++) {
      const fy = y * sy, y0 = Math.floor(fy), ty = fy - y0, ey = ty * ty * (3 - 2 * ty), ya = (y0 % gy) * gx, yb = ((y0 + 1) % gy) * gx;
      for (let x = 0; x < N; x++) {
        const fx = x * sx, x0 = Math.floor(fx), tx = fx - x0, ex = tx * tx * (3 - 2 * tx), xa = x0 % gx, xb = (x0 + 1) % gx;
        const a = grid[ya + xa] + (grid[ya + xb] - grid[ya + xa]) * ex, b = grid[yb + xa] + (grid[yb + xb] - grid[yb + xa]) * ex;
        out[y * N + x] += (a + (b - a) * ey) * amp;
      }
    }
    tot += amp; amp *= .5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= tot;
  return out;
}

function canvasTex(N, data, srgb) {
  const c = document.createElement('canvas'); c.width = c.height = N;
  c.getContext('2d').putImageData(new ImageData(data, N, N), 0, 0);
  const t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8;
  if (srgb) t.colorSpace = T.SRGBColorSpace;
  return t;
}
function normalTex(N, h, k) {
  const d = new Uint8ClampedArray(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = h[y * N + (x + 1) % N] - h[y * N + (x - 1 + N) % N];
    const dy = h[((y + 1) % N) * N + x] - h[((y - 1 + N) % N) * N + x];
    let nx = -dx * k, ny = dy * k, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    const i = (y * N + x) * 4; d[i] = (nx * .5 + .5) * 255; d[i + 1] = (ny * .5 + .5) * 255; d[i + 2] = (nz * .5 + .5) * 255; d[i + 3] = 255;
  }
  return canvasTex(N, d, false);
}
// fill(x, y, i) → [r, g, b, yükseklik 0..1, pürüzlülük 0..1]
function make(N, fill, normalK) {
  const col = new Uint8ClampedArray(N * N * 4), rough = new Uint8ClampedArray(N * N * 4), h = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, v = fill(x, y, i), j = i * 4;
    col[j] = v[0]; col[j + 1] = v[1]; col[j + 2] = v[2]; col[j + 3] = 255;
    h[i] = v[3]; const r = v[4] * 255; rough[j] = rough[j + 1] = rough[j + 2] = r; rough[j + 3] = 255;
  }
  return { map: canvasTex(N, col, true), normalMap: normalTex(N, h, normalK), roughnessMap: canvasTex(N, rough, false) };
}
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// Tuğla/döşeme ızgarası: piksel → hangi taş, taş içindeki konumu, kenara uzaklık.
function bond(x, y, w, h, N, offset = .5) {
  const row = Math.floor(y / h), sh = (row % 2) * w * offset, xx = (x + sh) % N, col = Math.floor(xx / w);
  const lx = xx - col * w, ly = y - row * h;
  return { row, col, id: row * 97 + col * 13, edge: Math.min(lx, w - lx, ly, h - ly) };
}

const cache = {};
export function textures(want = () => true) {
  if (cache.ok) return cache;
  const N = 1024;
  // ---- Cadde taşı: 60×30 granit plaklar, şaşırtmalı. Doku 2,4 m.
  if (want('tas')) {
    const n1 = noise(N, 8, 8, 5, 11), speck = mulberry(5);
    cache.tas = make(N, (x, y, i) => {
      const b = bond(x, y, 256, 128, N), r = mulberry(b.id * 7 + 3); r();
      const tone = .9 + r() * .16, warm = r() * 10, grout = sstep(1.5, 4.5, b.edge), bev = sstep(2, 10, b.edge);
      const s = speck(), dot = s > .93 ? -38 : s < .05 ? 26 : 0, cl = (n1[i] - .5) * 30;
      const base = (150 + cl + dot) * tone;
      const c = grout < .5 ? [70, 68, 64] : [base + warm, base + warm * .6 - 2, base - 6];
      return [c[0], c[1], c[2], bev * (.85 + n1[i] * .15) + speck() * .03, grout < .5 ? .95 : .72 + n1[i] * .2];
    }, 3);
  }
  // ---- Koyu bordür taşı (şerit desenler için). Doku 1,2 m.
  if (want('bordur')) {
    const n1 = noise(N, 6, 6, 5, 21), sp = mulberry(9);
    cache.bordur = make(N, (x, y, i) => {
      const b = bond(x, y, 512, 256, N, 0), g = sstep(2, 6, b.edge), s = sp();
      const v = 78 + (n1[i] - .5) * 30 + (s > .9 ? 25 : 0);
      return g < .5 ? [40, 40, 40, 0, 1] : [v, v + 2, v + 6, sstep(2, 14, b.edge), .6];
    }, 3);
  }
  // ---- Sıva: açık, hafif lekeli, ince taneli; renk köşe rengiyle çarpılır. Doku 3 m.
  if (want('siva')) {
    const N2 = 512, big = noise(N2, 4, 4, 4, 31), streak = noise(N2, 24, 2, 3, 32), grain = mulberry(33);
    cache.siva = make(N2, (x, y, i) => {
      const g = grain(), st = sstep(.55, .8, streak[i]) * .12, v = 236 - (big[i] - .5) * 26 - st * 120 + (g - .5) * 10;
      return [v, v - 2, v - 6, big[i] * .3 + g * .25, .9];
    }, 2.5);
  }
  // ---- Traverten kaplama (zemin kat paye ve söveleri). Doku 1,2 m.
  if (want('traverten')) {
    const vein = noise(N, 2, 24, 5, 41), n2 = noise(N, 8, 8, 4, 42), sp = mulberry(43);
    cache.traverten = make(N, (x, y, i) => {
      const b = bond(x, y, 512, 342, N, 0), r = mulberry(b.id + 5)(), g = sstep(1, 3.5, b.edge);
      const band = Math.abs(Math.sin(vein[i] * 30 + y * .02)), hole = sp() > .985 ? 1 : 0;
      const v = 214 + (r - .5) * 18 - band * 16 - hole * 60 + (n2[i] - .5) * 16;
      return g < .5 ? [170, 160, 145, 0, .9] : [v, v - 12, v - 32, sstep(1, 6, b.edge) - hole * .4, .55];
    }, 2.5);
  }
  // ---- Ahşap parke: 15 cm × 1 m tahtalar, damarlı. Doku 2 m.
  if (want('parke')) {
    const grainN = noise(N, 48, 2, 5, 51), knot = noise(N, 16, 16, 3, 52);
    cache.parke = make(N, (x, y, i) => {
      const b = bond(y, x, 512, 77, N, .37), r = mulberry(b.id * 3 + 1); r();
      const tone = .82 + r() * .3, gap = sstep(.8, 2.2, b.edge);
      const gr = Math.sin(grainN[i] * 60 + r() * 9) * .5 + .5, k = sstep(.72, .8, knot[i]) * .35;
      const v = tone * (1 - gr * .16 - k);
      return gap < .5 ? [40, 26, 16, 0, 1] : [156 * v, 104 * v, 64 * v, .7 + gr * .1, .5 + gr * .15];
    }, 2);
  }
  // ---- Seramik karo: 60×60 cilalı krem. Doku 1,2 m.
  if (want('karo')) {
    const n1 = noise(N, 6, 6, 4, 61);
    cache.karo = make(N, (x, y, i) => {
      const b = bond(x, y, 512, 512, N, 0), g = sstep(1.2, 3, b.edge), r = mulberry(b.id + 9)();
      const v = 222 + (n1[i] - .5) * 14 + (r - .5) * 8;
      return g < .5 ? [150, 146, 138, 0, .9] : [v, v - 4, v - 12, 1, .16 + n1[i] * .1];
    }, 2);
  }
  // ---- Mermer: beyaz, gri damarlı. Doku 2 m.
  if (want('mermer')) {
    const warp = noise(N, 4, 4, 6, 71), fine = noise(N, 16, 16, 3, 72);
    cache.mermer = make(N, (x, y, i) => {
      const b = bond(x, y, 512, 512, N, 0), g = sstep(.8, 2, b.edge);
      const v1 = Math.abs(Math.sin((x + y * .6) * .006 + warp[i] * 14)), vein = Math.pow(1 - v1, 18) * 120 + Math.pow(1 - v1, 4) * 18;
      const v = 240 - vein - (fine[i] - .5) * 10;
      return g < .5 ? [180, 178, 172, 0, .5] : [v, v, v + 3, 1, .1];
    }, 1.5);
  }
  // ---- Terrazzo (pastane). Doku 1,5 m.
  if (want('terrazzo')) {
    const sp = mulberry(81), n1 = noise(N, 8, 8, 3, 82), chips = new Float32Array(N * N);
    const pal = [[180, 70, 60], [60, 60, 64], [230, 220, 200], [200, 160, 90], [120, 140, 130]];
    const cc = new Uint8Array(N * N);
    for (let k = 0; k < 2600; k++) {
      const cx = sp() * N, cy = sp() * N, rr = 2 + sp() * 7, c = 1 + Math.floor(sp() * pal.length);
      for (let y = -rr; y <= rr; y++) for (let x = -rr; x <= rr; x++) if (x * x + y * y * (1 + sp() * .3) < rr * rr) {
        const xi = ((Math.round(cx + x) % N) + N) % N, yi = ((Math.round(cy + y) % N) + N) % N; cc[yi * N + xi] = c; chips[yi * N + xi] = 1;
      }
    }
    cache.terrazzo = make(N, (x, y, i) => {
      const c = cc[i] ? pal[cc[i] - 1] : [226 + (n1[i] - .5) * 10, 218, 204];
      return [c[0], c[1], c[2], chips[i] * .2, .22];
    }, 1);
  }
  // ---- Tuğla (kafe iç duvarı). Doku 2 m.
  if (want('tugla')) {
    const n1 = noise(N, 12, 12, 4, 91);
    cache.tugla = make(N, (x, y, i) => {
      const b = bond(x, y, 128, 34, N), r = mulberry(b.id + 77); r();
      const m = sstep(2, 4, b.edge), t = .8 + r() * .35, burn = r() > .85 ? .7 : 1;
      return m < .5 ? [176, 168, 154, .1, 1] : [158 * t * burn + (n1[i] - .5) * 30, 72 * t * burn, 50 * t * burn, .8 + n1[i] * .2, .85];
    }, 3);
  }
  // ---- Asfalt. Doku 4 m.
  if (want('asfalt')) {
    const n1 = noise(N, 16, 16, 4, 101), sp = mulberry(102);
    cache.asfalt = make(N, (x, y, i) => {
      const s = sp(), v = 58 + (n1[i] - .5) * 22 + (s > .9 ? 30 : s < .06 ? -18 : 0);
      return [v, v, v + 2, s * .4 + n1[i] * .3, .92];
    }, 2);
  }
  // ---- Kepenk sacı. Doku 1 m.
  if (want('kepenk')) {
    const n1 = noise(512, 2, 16, 3, 111);
    cache.kepenk = make(512, (x, y, i) => {
      const p = (y % 32) / 32, ridge = Math.sin(p * Math.PI * 2) * .5 + .5, v = 150 + ridge * 40 - (n1[i] - .5) * 30;
      return [v, v + 2, v + 6, ridge, .45];
    }, 4);
  }
  // ---- Deniz yüzeyi normali (kaydırılarak oynatılır).
  if (want('deniz')) {
    const a = noise(N, 8, 8, 5, 121);
    cache.deniz = make(N, (x, y, i) => [0, 0, 0, a[i], .1], 6).normalMap;
  }
  cache.ok = true;
  return cache;
}

// Yazılı tabela dokusu.
export function signTexture(text, sub, bg, fg = '#fff', accent = '#e8c46a') {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 192; const g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 0, 192); grd.addColorStop(0, bg); grd.addColorStop(1, shade(bg, -.25));
  g.fillStyle = grd; g.fillRect(0, 0, 1024, 192);
  g.strokeStyle = accent; g.lineWidth = 6; g.strokeRect(14, 14, 996, 164);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  let size = 92; g.font = `600 ${size}px Georgia, serif`;
  while (g.measureText(text).width > 900 && size > 40) { size -= 4; g.font = `600 ${size}px Georgia, serif`; }
  g.fillText(text, 512, sub ? 84 : 98);
  if (sub) { g.fillStyle = accent; g.font = '600 30px system-ui, sans-serif'; g.fillText(sub.toUpperCase().split('').join(' '), 512, 150); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
export function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16), f = v => Math.round(clamp(k < 0 ? v * (1 + k) : v + (255 - v) * k, 0, 255));
  return '#' + [n >> 16, n >> 8 & 255, n & 255].map(f).map(v => v.toString(16).padStart(2, '0')).join('');
}

// Tente: çizgili kumaş.
export function awningTexture(a, b) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect(i * 32, 0, 32, 64); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; return t;
}

// Palmiye yaprağı (alfa ile kesilen).
export function frondTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 512; const g = c.getContext('2d');
  g.strokeStyle = '#4c5f22'; g.lineWidth = 5; g.beginPath(); g.moveTo(64, 512); g.lineTo(64, 0); g.stroke();
  for (let y = 500; y > 10; y -= 9) {
    const w = 60 * Math.sin((1 - y / 512) * Math.PI * .9 + .15), sag = 26;
    g.strokeStyle = `rgb(${50 + (y % 27)},${95 + (y % 31)},${36})`; g.lineWidth = 6;
    g.beginPath(); g.moveTo(64, y); g.quadraticCurveTo(64 - w * .6, y - 8, 64 - w, y - sag); g.stroke();
    g.beginPath(); g.moveTo(64, y); g.quadraticCurveTo(64 + w * .6, y - 8, 64 + w, y - sag); g.stroke();
  }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}
