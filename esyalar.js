// Ev eşyaları: katalogdan satın al, evine yerleştir, taşı, depoya kaldır ya da geri sat (%60).
// Modeller kodla kurulur (ek dosya yok). Yerleştirilen eşyalar tarayıcıda saklanır ve katıdır (içinden geçilmez).
import * as T from './vendor/three.module.min.js';
import { wallet, tl } from './cuzdan.js';
import { fame } from './olaylar.js';
import { discountedPrice } from './profil.js';
import { sfx } from './ses.js';

const SAVE = 'karsiyaka-ev-esyalar-v1', AQUA_SAVE = 'karsiyaka-akvaryum-v1', SELL = .6;
const CATS = ['Salon', 'Yatak odası', 'Mutfak', 'Banyo', 'Dekor'];

// ------------------------------------------------------------------ malzemeler ve yardımcılar
const BOX = new T.BoxGeometry(1, 1, 1), CYL = new T.CylinderGeometry(1, 1, 1, 18), SPH = new T.SphereGeometry(1, 18, 12);
const matCache = new Map();
function mat(color, o = {}) {
  const k = color + JSON.stringify(o);
  if (!matCache.has(k)) matCache.set(k, new T.MeshStandardMaterial({ color, roughness: .7, ...o }));
  return matCache.get(k);
}
const WOOD = 0x9b6b43, WOOD_D = 0x5e3e26, WOOD_L = 0xc9a173, WHITE = 0xf2f0ea, STEEL = 0xb9bec2, BLACK = 0x1e2124;
const glossy = c => mat(c, { roughness: .25, metalness: .15 });
const metal = c => mat(c, { roughness: .35, metalness: .7 });
const glow = c => mat(c, { emissive: c, emissiveIntensity: 1.1, roughness: .6 });
const glass = () => mat(0xcfe6ee, { transparent: true, opacity: .25, roughness: .05, metalness: .1, depthWrite: false });
function box(g, m, w, h, d, x, y, z, ry = 0) { const o = new T.Mesh(BOX, m); o.scale.set(w, h, d); o.position.set(x, y + h / 2, z); o.rotation.y = ry; g.add(o); return o; }
function cyl(g, m, r, h, x, y, z, r2 = r) {
  const o = new T.Mesh(r2 === r ? CYL : new T.CylinderGeometry(r2, r, 1, 18), m); if (r2 === r) o.scale.set(r, h, r); else o.scale.set(1, h, 1);
  o.position.set(x, y + h / 2, z); g.add(o); return o;
}
function ball(g, m, r, x, y, z, sy = 1) { const o = new T.Mesh(SPH, m); o.scale.set(r, r * sy, r); o.position.set(x, y, z); g.add(o); return o; }
function legs(g, m, w, d, h, inset = .05, r = .025) { for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(g, m, r, h, sx * (w / 2 - inset), 0, sz * (d / 2 - inset)); }
function chair(g, x, z, ry, seat = 0x8b5a36) {
  const c = new T.Group(); c.position.set(x, 0, z); c.rotation.y = ry; g.add(c);
  legs(c, mat(WOOD_D), .42, .42, .45, .03, .018); box(c, mat(seat), .44, .05, .44, 0, .45, 0);
  box(c, mat(WOOD_D), .44, .48, .04, 0, .5, -.2); return c;
}
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }
let kilimTex = null, flagTex = null, bookTex = null;
function kilim() {
  return kilimTex ||= canvasTex(256, 180, (g, w, h) => {
    g.fillStyle = '#8e2b2b'; g.fillRect(0, 0, w, h); g.fillStyle = '#e9d8b4'; g.fillRect(10, 10, w - 20, h - 20); g.fillStyle = '#a33a32'; g.fillRect(18, 18, w - 36, h - 36);
    g.fillStyle = '#1f3c5a'; for (let i = 0; i < 3; i++) { const cx = 64 + i * 64, cy = 90; g.beginPath(); g.moveTo(cx, cy - 46); g.lineTo(cx + 26, cy); g.lineTo(cx, cy + 46); g.lineTo(cx - 26, cy); g.closePath(); g.fill(); }
    g.fillStyle = '#e9c46a'; for (let i = 0; i < 3; i++) { const cx = 64 + i * 64, cy = 90; g.beginPath(); g.moveTo(cx, cy - 22); g.lineTo(cx + 12, cy); g.lineTo(cx, cy + 22); g.lineTo(cx - 12, cy); g.closePath(); g.fill(); }
  });
}
function kskFlag() {
  return flagTex ||= canvasTex(256, 170, (g, w, h) => {
    g.fillStyle = '#0f7a3d'; g.fillRect(0, 0, w / 2, h); g.fillStyle = '#d0202e'; g.fillRect(w / 2, 0, w / 2, h);
    g.fillStyle = '#fff'; g.font = '900 46px Georgia'; g.textAlign = 'center'; g.fillText('KSK', w / 2, h / 2 + 4); g.font = '700 22px Arial'; g.fillText('1912', w / 2, h / 2 + 40);
  });
}
function books() {
  return bookTex ||= canvasTex(256, 64, (g, w, h) => {
    let x = 0; const cols = ['#8e2b2b', '#1f3c5a', '#2f6a4f', '#c49a3a', '#5a3b6e', '#d9d2c4', '#3a3a3a', '#b4532a'];
    while (x < w) { const bw = 8 + Math.random() * 14; g.fillStyle = cols[Math.floor(Math.random() * cols.length)]; g.fillRect(x, 6 + Math.random() * 12, bw - 1, h); x += bw; }
  });
}

// ------------------------------------------------------------------ katalog: w (genişlik, yerel x), d (derinlik, z), h (yükseklik); ön yüz +z
const ITEMS = [
  { id: 'kanepe', ad: 'Üçlü kanepe', cat: 'Salon', fiyat: 1450, w: 2.1, d: .9, h: .85, build(g) {
    const f = mat(0x6f7f8c, { roughness: .95 }), c = mat(0x7d8e9b, { roughness: .95 });
    legs(g, mat(WOOD_D), 2.0, .8, .1, .06, .025); box(g, f, 2.1, .3, .9, 0, .1, 0);
    for (let i = -1; i <= 1; i++) box(g, c, .64, .14, .62, i * .66, .4, .08);
    box(g, f, 2.1, .5, .22, 0, .35, -.34); for (const s of [-1, 1]) box(g, f, .16, .28, .9, s * .97, .38, 0);
    for (let i = -1; i <= 1; i++) box(g, c, .6, .4, .14, i * .66, .5, -.2);
  } },
  { id: 'berjer', ad: 'Berjer', cat: 'Salon', fiyat: 650, w: .85, d: .85, h: .95, build(g) {
    const f = mat(0xa0522d, { roughness: .95 });
    legs(g, mat(WOOD_D), .75, .75, .12, .05, .02); box(g, f, .85, .3, .85, 0, .12, 0); box(g, mat(0xb5653a, { roughness: .95 }), .6, .12, .6, 0, .42, .06);
    box(g, f, .85, .55, .18, 0, .4, -.33); for (const s of [-1, 1]) box(g, f, .14, .3, .8, s * .355, .42, .02);
  } },
  { id: 'sehpa', ad: 'Orta sehpa', cat: 'Salon', fiyat: 320, w: 1.1, d: .6, h: .42, build(g) {
    legs(g, mat(WOOD_D), 1.1, .6, .38, .06, .025); box(g, glossy(WOOD), 1.1, .04, .6, 0, .38, 0); box(g, mat(WOOD), 1.0, .02, .5, 0, .14, 0);
    cyl(g, glossy(0xe8e2d6), .08, .02, .2, .42, -.05); ball(g, mat(0xd94b3a), .035, .2, .46, -.05); ball(g, mat(0xf2b134), .035, .26, .46, -.02);
  } },
  { id: 'tv', ad: 'TV ünitesi + televizyon', cat: 'Salon', fiyat: 1900, w: 1.8, d: .45, h: 1.3, build(g) {
    box(g, glossy(0xf1ede5), 1.8, .45, .45, 0, .05, 0); box(g, mat(WOOD_D), 1.8, .05, .45, 0, 0, 0);
    for (const x of [-.6, 0, .6]) box(g, mat(0xd8d2c6), .56, .38, .01, x, .08, .226);
    box(g, metal(0x2a2d30), .3, .03, .2, 0, .5, -.03); box(g, metal(0x2a2d30), .05, .1, .05, 0, .52, -.03);
    box(g, glossy(BLACK), 1.25, .74, .05, 0, .6, -.03); box(g, mat(0x10161c, { roughness: .15, emissive: 0x0d2233, emissiveIntensity: .5 }), 1.19, .68, .01, 0, .63, .0);
  } },
  { id: 'kitaplik', ad: 'Kitaplık', cat: 'Salon', fiyat: 540, w: .9, d: .35, h: 1.9, build(g) {
    const w = mat(WOOD_L);
    box(g, w, .9, 1.9, .03, 0, 0, -.16); for (const s of [-1, 1]) box(g, w, .03, 1.9, .35, s * .435, 0, 0);
    const bm = new T.MeshStandardMaterial({ map: books(), roughness: .8 });
    for (let i = 0; i < 5; i++) { box(g, w, .87, .025, .33, 0, .05 + i * .44, 0); if (i < 4) box(g, bm, .84, .3, .22, 0, .075 + i * .44, -.03); }
    box(g, w, .9, .03, .35, 0, 1.87, 0);
  } },
  { id: 'hali', ad: 'Kilim halı', cat: 'Salon', fiyat: 480, w: 2.4, d: 1.7, h: .01, flat: true, build(g) {
    const m = new T.Mesh(new T.PlaneGeometry(2.4, 1.7), new T.MeshStandardMaterial({ map: kilim(), roughness: 1 }));
    m.rotation.x = -Math.PI / 2; m.position.y = .006; m.receiveShadow = true; g.add(m);
  } },
  { id: 'lambader', ad: 'Lambader', cat: 'Salon', fiyat: 260, w: .4, d: .4, h: 1.7, build(g) {
    cyl(g, metal(0x2a2b2d), .17, .03, 0, 0, 0); cyl(g, metal(0x2a2b2d), .015, 1.4, 0, .03, 0);
    cyl(g, glow(0xfff0c8), .19, .3, 0, 1.4, 0, .12);
  } },
  { id: 'yemek', ad: 'Yemek masası + 4 sandalye', cat: 'Salon', fiyat: 1600, w: 1.6, d: 1.7, h: .78, build(g) {
    legs(g, mat(WOOD_D), 1.5, .85, .74, .08, .035); box(g, glossy(WOOD), 1.6, .04, .9, 0, .74, 0);
    for (const x of [-.4, .4]) { chair(g, x, .62, Math.PI); chair(g, x, -.62, 0); }
    cyl(g, glossy(0xf4f1ea), .14, .02, 0, .78, 0); ball(g, mat(0xf2b134), .05, 0, .84, 0); ball(g, mat(0xd94b3a), .045, .07, .83, .04);
  } },
  { id: 'ciftyatak', ad: 'Çift kişilik yatak', cat: 'Yatak odası', fiyat: 1800, w: 1.7, d: 2.1, h: 1.05, build(g) {
    const fr = mat(WOOD), sheet = mat(0xf4f1ea, { roughness: .95 }), duvet = mat(0x5f7f9a, { roughness: .95 });
    box(g, fr, 1.7, .3, 2.1, 0, .05, 0); legs(g, mat(WOOD_D), 1.6, 2.0, .06, .05, .03);
    box(g, sheet, 1.6, .22, 2.0, 0, .35, .02); box(g, duvet, 1.64, .08, 1.4, 0, .55, .32); box(g, duvet, 1.64, .2, .05, 0, .4, 1.02);
    for (const x of [-.4, .4]) box(g, mat(0xffffff, { roughness: .95 }), .62, .14, .38, x, .57, -.72);
    box(g, glossy(WOOD_D), 1.7, 1.05, .08, 0, 0, -1.01);
  } },
  { id: 'tekyatak', ad: 'Tek kişilik yatak', cat: 'Yatak odası', fiyat: 900, w: 1.0, d: 2.0, h: .9, build(g) {
    box(g, mat(WOOD_L), 1.0, .3, 2.0, 0, .05, 0); box(g, mat(0xf4f1ea, { roughness: .95 }), .92, .2, 1.92, 0, .35, 0);
    box(g, mat(0xc8553d, { roughness: .95 }), .96, .07, 1.3, 0, .55, .3); box(g, mat(0xffffff), .6, .13, .34, 0, .56, -.7);
    box(g, mat(WOOD_L), 1.0, .9, .06, 0, 0, -.97);
  } },
  { id: 'gardirop', ad: 'Gardırop', cat: 'Yatak odası', fiyat: 1500, w: 1.8, d: .6, h: 2.2, build(g) {
    box(g, mat(0xe7e1d6), 1.8, 2.2, .58, 0, 0, -.01); box(g, mat(WOOD_D), 1.8, .06, .6, 0, 0, 0);
    for (let i = 0; i < 3; i++) { box(g, glossy(0xf1ece3), .58, 2.04, .02, -.6 + i * .6, .08, .29); box(g, metal(STEEL), .02, .3, .03, -.6 + i * .6 + (i === 1 ? -.24 : .24) * (i === 0 ? 1 : 1), .95, .31); }
    box(g, mat(0xb9c7cf, { roughness: .05, metalness: .5 }), .45, 1.5, .01, 0, .35, .302);
  } },
  { id: 'komodin', ad: 'Komodin + abajur', cat: 'Yatak odası', fiyat: 280, w: .5, d: .4, h: .95, build(g) {
    box(g, mat(WOOD), .5, .5, .4, 0, .02, 0); legs(g, mat(WOOD_D), .46, .36, .03, .03, .02);
    box(g, mat(WOOD_L), .44, .18, .01, 0, .28, .2); box(g, metal(STEEL), .1, .02, .02, 0, .36, .21);
    cyl(g, mat(0x3d5a6b), .06, .16, 0, .52, 0, .04); cyl(g, glow(0xfff0c8), .13, .18, 0, .68, 0, .08);
  } },
  { id: 'calisma', ad: 'Çalışma masası + sandalye', cat: 'Yatak odası', fiyat: 700, w: 1.2, d: 1.1, h: .76, build(g) {
    const t = new T.Group(); t.position.z = -.25; g.add(t);
    legs(t, metal(0x2a2b2d), 1.2, .6, .72, .04, .02); box(t, mat(WOOD_L), 1.2, .04, .6, 0, .72, 0);
    box(t, metal(0x9aa0a6), .34, .02, .24, -.1, .76, .02); const lid = box(t, glossy(0x2b2e33), .34, .22, .015, -.1, .78, -.1); lid.rotation.x = -.25;
    cyl(t, mat(0xd94b3a), .04, .1, .35, .76, 0);
    chair(g, 0, .2, Math.PI, 0x2f6a4f);
  } },
  { id: 'buzdolabi', ad: 'Buzdolabı', cat: 'Mutfak', fiyat: 1700, w: .7, d: .7, h: 1.85, build(g) {
    box(g, glossy(0xe9ebec), .7, 1.85, .68, 0, 0, -.01); box(g, mat(0xcfd3d5), .7, .01, .02, 0, 1.2, .335);
    for (const [y, h] of [[.15, .8], [1.3, .4]]) box(g, metal(STEEL), .025, h, .04, .28, y, .35);
  } },
  { id: 'ocak', ad: 'Fırınlı ocak', cat: 'Mutfak', fiyat: 1100, w: .6, d: .6, h: .92, build(g) {
    box(g, glossy(0xe6e8e9), .6, .85, .6, 0, 0, 0); box(g, glossy(BLACK), .6, .03, .6, 0, .85, 0);
    for (const [x, z, r] of [[-.14, -.13, .08], [.14, -.13, .06], [-.14, .13, .06], [.14, .13, .08]]) cyl(g, metal(0x3a3c3e), r, .015, x, .88, z);
    box(g, glossy(0x1d2124), .5, .36, .01, 0, .25, .301); box(g, metal(STEEL), .4, .025, .03, 0, .66, .31);
    for (let i = 0; i < 4; i++) cyl(g, mat(BLACK), .018, .03, -.2 + i * .133, .75, .3).rotation.x = Math.PI / 2;
  } },
  { id: 'tezgah', ad: 'Eviyeli tezgâh (dolaplı)', cat: 'Mutfak', fiyat: 900, w: 1.2, d: .6, h: .92, build(g) {
    box(g, mat(0xf0ebe1), 1.2, .82, .58, 0, .06, -.01); box(g, mat(WOOD_D), 1.2, .06, .55, 0, 0, -.02);
    box(g, mat(0x6b6259, { roughness: .4 }), 1.22, .04, .62, 0, .88, 0);
    box(g, metal(STEEL), .5, .02, .38, -.25, .905, .02); box(g, mat(0x9aa0a4, { metalness: .6, roughness: .3 }), .44, .01, .32, -.25, .91, .02);
    cyl(g, metal(STEEL), .015, .25, -.25, .92, -.22); box(g, metal(STEEL), .02, .02, .16, -.25, 1.15, -.15);
    for (const x of [-.3, .3]) { box(g, mat(0xe6e0d4), .56, .7, .01, x, .1, .29); box(g, metal(STEEL), .12, .015, .02, x, .72, .3); }
  } },
  { id: 'bulasik', ad: 'Bulaşık makinesi', cat: 'Mutfak', fiyat: 950, w: .6, d: .6, h: .85, build(g) {
    box(g, glossy(0xe6e8e9), .6, .85, .6, 0, 0, 0); box(g, metal(STEEL), .5, .03, .03, 0, .72, .31); box(g, mat(0x1d2124), .2, .04, .01, .12, .78, .301);
  } },
  { id: 'mutfakmasa', ad: 'Mutfak masası + 2 sandalye', cat: 'Mutfak', fiyat: 600, w: .9, d: 1.4, h: .76, build(g) {
    legs(g, metal(0x2a2b2d), .9, .7, .72, .05, .02); box(g, glossy(0xf4f1ea), .9, .04, .7, 0, .72, 0);
    chair(g, 0, .52, Math.PI, 0xd94b3a); chair(g, 0, -.52, 0, 0xd94b3a);
    cyl(g, glossy(0xc0392b), .06, .12, -.15, .76, 0); cyl(g, glossy(0xffffff), .05, .02, .15, .76, .05);
  } },
  { id: 'klozet', ad: 'Klozet', cat: 'Banyo', fiyat: 450, w: .42, d: .68, h: .8, build(g) {
    const p = glossy(0xfbfbfa);
    cyl(g, p, .17, .38, 0, 0, .05, .14); box(g, p, .38, .06, .5, 0, .38, .05); box(g, p, .4, .36, .18, 0, .42, -.24);
    box(g, metal(STEEL), .06, .015, .04, .1, .79, -.24);
  } },
  { id: 'lavabo', ad: 'Lavabo + ayna', cat: 'Banyo', fiyat: 380, w: .6, d: .48, h: 1.75, build(g) {
    box(g, mat(WOOD_L), .58, .6, .44, 0, .1, 0); box(g, glossy(0xfbfbfa), .6, .14, .48, 0, .7, 0);
    box(g, mat(0xdfe6e8, { roughness: .2 }), .42, .02, .3, 0, .83, .03); cyl(g, metal(STEEL), .015, .16, 0, .84, -.15);
    box(g, mat(0xc9d6dc, { roughness: .03, metalness: .6 }), .55, .7, .02, 0, 1.05, -.23);
  } },
  { id: 'dus', ad: 'Duş kabini', cat: 'Banyo', fiyat: 1100, w: .9, d: .9, h: 2.0, build(g) {
    box(g, glossy(0xfbfbfa), .9, .1, .9, 0, 0, 0); box(g, mat(0xdfe6e8), .8, .01, .8, 0, .1, 0);
    for (const [w, d, x, z] of [[.9, .01, 0, .445], [.01, .9, .445, 0], [.01, .9, -.445, 0], [.9, .01, 0, -.445]]) box(g, glass(), w, 1.9, d, x, .1, z);
    for (const [x, z] of [[.445, .445], [-.445, .445], [.445, -.445], [-.445, -.445]]) box(g, metal(STEEL), .025, 1.9, .025, x, .1, z);
    cyl(g, metal(STEEL), .012, .9, .3, 1.0, -.4); cyl(g, metal(STEEL), .07, .02, .3, 1.88, -.38);
  } },
  { id: 'camasir', ad: 'Çamaşır makinesi', cat: 'Banyo', fiyat: 1000, w: .6, d: .6, h: .85, build(g) {
    box(g, glossy(0xf2f3f3), .6, .85, .6, 0, 0, 0); box(g, mat(0xdadcdd), .6, .12, .01, 0, .72, .301);
    const d = cyl(g, mat(0x9fb4be, { roughness: .1, metalness: .3 }), .19, .03, 0, .38, .3); d.rotation.x = Math.PI / 2;
    const ring = cyl(g, metal(STEEL), .21, .02, 0, .38, .29); ring.rotation.x = Math.PI / 2;
  } },
  { id: 'bitki', ad: 'Saksıda bitki', cat: 'Dekor', fiyat: 120, w: .45, d: .45, h: 1.1, build(g) {
    cyl(g, mat(0xb4532a), .17, .36, 0, 0, 0, .21); cyl(g, mat(0x4a3424), .19, .02, 0, .34, 0);
    const leaf = mat(0x3f7d3a, { roughness: .8, flatShading: true });
    for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .08 + (i % 3) * .05; ball(g, leaf, .16, Math.cos(a) * r, .55 + (i % 4) * .14, Math.sin(a) * r, 1.4); }
  } },
  { id: 'akvaryum', ad: 'Akvaryum (sehpalı)', cat: 'Dekor', fiyat: 700, w: .8, d: .35, h: 1.25, build(g) {
    box(g, mat(WOOD_D), .8, .7, .35, 0, 0, 0); box(g, mat(0x2b6f8f, { emissive: 0x1d6a8a, emissiveIntensity: .6, transparent: true, opacity: .55, roughness: .1 }), .76, .45, .3, 0, .72, 0);
    box(g, glass(), .8, .5, .35, 0, .7, 0); box(g, mat(0xd8c9a0), .76, .04, .3, 0, .72, 0); box(g, mat(BLACK), .8, .05, .35, 0, 1.2, 0);
    for (const [x, y, c] of [[-.2, .9, 0xff8c1a], [.12, 1.0, 0xffd21a], [.25, .85, 0xff4d4d]]) ball(g, mat(c, { emissive: c, emissiveIntensity: .3 }), .025, x, y, 0, .6);
    for (const x of [-.3, -.05, .2]) box(g, mat(0x2f8f4a), .03, .2, .03, x, .74, -.05);
  } },
  { id: 'ksk', ad: 'Karşıyaka bayrağı (ayaklı)', cat: 'Dekor', fiyat: 150, w: .6, d: .4, h: 1.6, build(g) {
    for (const s of [-1, 1]) { const l = box(g, mat(WOOD_D), .03, 1.5, .03, s * .22, 0, 0); l.rotation.z = s * -.08; }
    const back = box(g, mat(WOOD_D), .03, 1.4, .03, 0, 0, -.18); back.rotation.x = .25;
    const f = new T.Mesh(new T.PlaneGeometry(.66, .44), new T.MeshStandardMaterial({ map: kskFlag(), roughness: .8, side: T.DoubleSide }));
    f.position.set(0, 1.25, .03); f.rotation.x = -.12; g.add(f); box(g, mat(WOOD_D), .7, .03, .04, 0, 1.0, .02);
  } },
  { id: 'tablo', ad: 'Körfez tablosu (şövale)', cat: 'Dekor', fiyat: 240, w: .7, d: .5, h: 1.7, build(g) {
    for (const s of [-1, 1]) { const l = box(g, mat(WOOD_L), .03, 1.6, .03, s * .25, 0, .05); l.rotation.z = s * -.1; }
    const back = box(g, mat(WOOD_L), .03, 1.5, .03, 0, 0, -.2); back.rotation.x = .3;
    const t = canvasTex(200, 140, (c, w, h) => {
      const sky = c.createLinearGradient(0, 0, 0, h * .6); sky.addColorStop(0, '#f4b860'); sky.addColorStop(1, '#f7dca0'); c.fillStyle = sky; c.fillRect(0, 0, w, h);
      c.fillStyle = '#7b8fa0'; c.beginPath(); c.moveTo(0, 70); for (let x = 0; x <= w; x += 20) c.lineTo(x, 60 + Math.sin(x * .05) * 8); c.lineTo(w, 84); c.lineTo(0, 84); c.fill();
      c.fillStyle = '#2f6c8c'; c.fillRect(0, 84, w, h - 84); c.fillStyle = '#fff'; c.fillRect(120, 92, 36, 7); c.fillRect(128, 86, 18, 6);
    });
    const pMat = new T.MeshStandardMaterial({ map: t, roughness: .8 });
    try {
      const savedUrl = localStorage.getItem('karsiyaka-ev-tablo-v1');
      if (savedUrl) {
        const img = new Image();
        img.onload = () => { const nt = new T.Texture(img); nt.colorSpace = T.SRGBColorSpace; nt.needsUpdate = true; pMat.map = nt; pMat.needsUpdate = true; };
        img.src = savedUrl;
      }
    } catch { }
    const p = new T.Mesh(new T.PlaneGeometry(.6, .42), pMat); p.name = 'tablo-canvas'; p.position.set(0, 1.28, .06); p.rotation.x = -.1; g.add(p);
    box(g, mat(0x8a6a3a), .66, .48, .02, 0, 1.04, .045).rotation.x = -.1; box(g, mat(WOOD_L), .66, .03, .06, 0, 1.03, .07);
  } },
  { id: 'plaket', ad: 'Kordon’un Abisi Plaketi', cat: 'Dekor', fiyat: 350, minFame: 700, w: .45, d: .45, h: 1.15, build(g) {
    cyl(g, mat(WOOD_D), .16, .04, 0, 0, 0); cyl(g, metal(STEEL), .03, .8, 0, .04, 0);
    box(g, mat(WOOD_D), .4, .34, .04, 0, .82, 0); box(g, glossy(0xd8b04a), .32, .26, .02, 0, .86, .02);
  } },
  { id: 'kupa', ad: 'Karşıyaka Efsanesi Kupası', cat: 'Dekor', fiyat: 600, minFame: 1500, w: .45, d: .45, h: 1.25, build(g) {
    box(g, mat(0x1f2a24), .36, .65, .36, 0, 0, 0); cyl(g, glossy(0xf2c14e), .13, .05, 0, .65, 0);
    cyl(g, glossy(0xf2c14e), .03, .22, 0, .7, 0); cyl(g, glossy(0xf2c14e), .16, .24, 0, .92, 0, .08);
    for (const s of [-1, 1]) box(g, glossy(0xf2c14e), .08, .16, .03, s * .17, .98, 0);
  } },
  { id: 'frp-zar', ad: 'FRP Zar Seti (Masaüstü)', cat: 'Dekor', fiyat: 220, w: .5, d: .4, h: .85, build(g) {
    box(g, mat(WOOD_D), .48, .55, .36, 0, 0, 0); box(g, mat(0x6e1f22), .42, .04, .3, 0, .55, 0);
    const d20 = new T.Mesh(new T.IcosahedronGeometry(.065, 0), glossy(0xc8232b)); d20.position.set(-.08, .64, 0); g.add(d20);
    const d10 = new T.Mesh(new T.OctahedronGeometry(.055, 0), glossy(0xf2c14e)); d10.position.set(.09, .63, .03); g.add(d10);
  } }
];
const BY = Object.fromEntries(ITEMS.map(i => [i.id, i]));
const sellPrice = it => Math.round(it.fiyat * SELL / 10) * 10;

function buildModel(it) {
  const g = new T.Group(); it.build(g);
  g.traverse(o => { if (o.isMesh) { o.castShadow = !it.flat && !o.material.transparent; o.receiveShadow = true; } });
  return g;
}

const CSS = `
#esya-btn{background:#7a5a2f!important}#esya-btn:hover{background:#8f6c3a!important}
#esya-dlg{width:min(860px,94vw);max-height:86vh;padding:0;border:0;border-radius:18px;background:#f7f4ec;color:#1f2a24;box-shadow:0 20px 60px rgba(0,0,0,.4);font:14px/1.4 system-ui,sans-serif}
#esya-dlg::backdrop{background:rgba(12,16,14,.45)}
#esya-dlg header{display:flex;align-items:center;gap:12px;padding:16px 20px 10px;border-bottom:1px solid #e4ddcc}
#esya-dlg h2{margin:0;font:700 20px Georgia,serif;flex:1}
#esya-dlg .ed-bal{padding:5px 10px;border-radius:10px;background:#1f2a24;color:#ffd34d;font-weight:700}
#esya-dlg .ed-x{border:0;background:#e9e3d4;border-radius:10px;padding:6px 11px;font-size:16px;cursor:pointer}
#esya-dlg nav{display:flex;gap:6px;padding:10px 20px 0;flex-wrap:wrap}
#esya-dlg nav button{border:0;border-radius:999px;padding:6px 12px;background:#e9e3d4;color:#3a3a30;font-weight:600;cursor:pointer}
#esya-dlg nav button.on{background:#2f6a4f;color:#fff}
#esya-dlg .ed-body{padding:12px 20px 20px;overflow:auto;max-height:calc(86vh - 120px)}
#esya-dlg .ed-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:12px}
#esya-dlg .ed-card{background:#fff;border-radius:14px;padding:10px;display:flex;flex-direction:column;gap:6px;box-shadow:0 1px 0 #e4ddcc}
#esya-dlg .ed-card img,#esya-dlg .ed-ph{width:100%;aspect-ratio:4/3;border-radius:10px;background:#e6ecee;object-fit:cover}
#esya-dlg .ed-card b{font-size:14px}#esya-dlg .ed-card small{color:#6b6b5e}
#esya-dlg .ed-row{display:flex;align-items:center;gap:8px;justify-content:space-between}
#esya-dlg .ed-price{font-weight:800;color:#7a1f2b}
#esya-dlg button.ed-buy,#esya-dlg button.ed-act{border:0;border-radius:10px;padding:7px 11px;background:#2f6a4f;color:#fff;font-weight:700;cursor:pointer}
#esya-dlg button.ed-act.sell{background:#7a1f2b}#esya-dlg button.ed-act.gray{background:#8b8778}
#esya-dlg button:disabled{opacity:.45;cursor:not-allowed}
#esya-dlg .ed-list{display:flex;flex-direction:column;gap:8px}
#esya-dlg .ed-item{display:flex;align-items:center;gap:10px;background:#fff;border-radius:12px;padding:8px 10px}
#esya-dlg .ed-item img{width:64px;height:48px;border-radius:8px;object-fit:cover;background:#e6ecee}
#esya-dlg .ed-item .grow{flex:1}
#esya-dlg .ed-empty{color:#6b6b5e;padding:20px;text-align:center}
#esya-hud{position:fixed;left:50%;bottom:max(24px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:22;display:flex;gap:8px;align-items:center;padding:10px 12px;border-radius:14px;
  background:rgba(20,26,24,.86);color:#f3f1e6;font:600 13px system-ui,sans-serif}
#esya-hud[hidden]{display:none}
#esya-hud button{border:0;border-radius:9px;padding:7px 11px;font-weight:700;cursor:pointer;background:#3a4440;color:#fff}
#esya-hud button.ok{background:#2f6a4f}#esya-hud button.no{background:#7a1f2b}
#esya-hud .st{min-width:140px}`;

export function createFurniture({ home, renderer, toast, getPlayer, getYaw, canUse, onChange = () => {}, onSleep = () => {}, onWardrobe = () => {}, getFishing = () => null, getInter = () => null }) {
  const H = home.furniture;
  const style = document.createElement('style'); style.textContent = CSS; document.head.append(style);

  // ---------------------------------------------------------------- durum (kayıt)
  let state = { placed: [], depo: [] };
  try { const s = JSON.parse(localStorage.getItem(SAVE) || 'null'); if (s && Array.isArray(s.placed)) state = { placed: s.placed.filter(p => BY[p.id]), depo: (s.depo || []).filter(id => BY[id]) }; } catch { }
  let aquaFish = [];
  try { const a = JSON.parse(localStorage.getItem(AQUA_SAVE) || '[]'); if (Array.isArray(a)) aquaFish = a; } catch { }
  const saveAqua = () => { try { localStorage.setItem(AQUA_SAVE, JSON.stringify(aquaFish)); } catch { } };
  const save = () => { try { localStorage.setItem(SAVE, JSON.stringify({ placed: state.placed.map(({ id, u, v, r }) => ({ id, u, v, r })), depo: state.depo })); } catch { } };
  const placed = []; // {id,u,v,r,obj,block,extra}
  const extent = (it, r) => (r % 2 ? [it.d, it.w] : [it.w, it.d]);

  function populateAquarium(p) {
    if (p.extra?.fishGroup) { p.obj.remove(p.extra.fishGroup); }
    const fg = new T.Group();
    const list = aquaFish.length ? aquaFish : [];
    list.forEach((f, i) => {
      const col = f.kind === 'levrek' ? 0x9aa8b0 : f.kind === 'cipura' ? 0xd9a72c : 0x5ca4b8;
      const m = new T.Mesh(new T.SphereGeometry(.026, 8, 6), new T.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: .35 }));
      m.scale.set(1.6, .7, .55);
      m.userData = { phase: i * 1.9, y: .82 + (i % 4) * .07, r: .12 + (i % 3) * .08 };
      fg.add(m);
    });
    p.obj.add(fg);
    p.extra = { ...p.extra, fishGroup: fg };
  }

  function setupTV(p) {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 144;
    const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace;
    const scr = new T.Mesh(new T.PlaneGeometry(1.17, .66), new T.MeshBasicMaterial({ map: tex }));
    scr.position.set(0, .63, .012); scr.visible = false;
    p.obj.add(scr);
    p.extra = { ...p.extra, tvOn: false, tvCv: cv, tvTex: tex, tvScr: scr, tvT: 0 };
  }

  function setupLamp(p) {
    // Nokta ışığı eklenmez (her biri bütün şehrin çizimini yavaşlatır); abajur kendi malzemesiyle parlar.
    const shades = [];
    p.obj.traverse(o => { if (o.isMesh && o.material.emissiveIntensity >= 1) { o.material = o.material.clone(); o.material.emissiveIntensity = .25; shades.push(o.material); } });
    const lt = { set intensity(v) { for (const m of shades) m.emissiveIntensity = v > 0 ? 2.2 : .25; } };
    p.extra = { ...p.extra, lampOn: false, light: lt };
  }

  function spawn(id, u, v, r) {
    const it = BY[id], obj = buildModel(it);
    obj.position.set(u, H.HOME, v); obj.rotation.y = r * Math.PI / 2; H.root.add(obj);
    const [ew, ed] = extent(it, r);
    const block = it.flat ? null : H.addBlock({ x0: u - ew / 2, x1: u + ew / 2, y0: H.HOME, y1: H.HOME + Math.max(.4, it.h), z0: v - ed / 2, z1: v + ed / 2 });
    const p = { id, u, v, r, obj, block, extra: {} };
    if (id === 'akvaryum') populateAquarium(p);
    if (id === 'tv') setupTV(p);
    if (id === 'lambader' || id === 'komodin') setupLamp(p);
    placed.push(p); return p;
  }
  function despawn(p) {
    H.root.remove(p.obj); if (p.block) H.removeBlock(p.block);
    p.obj.traverse(o => { if (o.isMesh && o.geometry !== BOX && o.geometry !== CYL && o.geometry !== SPH && o.geometry.type !== 'CylinderGeometry') o.geometry.dispose?.(); });
    placed.splice(placed.indexOf(p), 1);
  }
  for (const p of state.placed) spawn(p.id, p.u, p.v, p.r || 0);
  const sync = () => { state.placed = placed.map(({ id, u, v, r }) => ({ id, u, v, r })); save(); };

  // ---------------------------------------------------------------- küçük resimler (bir kez çizilir)
  const thumbs = {};
  let thumbScene = null, thumbCam = null, rt = null;
  function thumb(id) {
    if (thumbs[id]) return thumbs[id];
    const W = 200, Hh = 150;
    if (!thumbScene) {
      thumbScene = new T.Scene(); thumbScene.background = new T.Color(0xe6ecee);
      thumbScene.add(new T.HemisphereLight(0xffffff, 0xb8b0a0, 2.4)); const sun = new T.DirectionalLight(0xfff1df, 2.2); sun.position.set(2, 4, 3); thumbScene.add(sun);
      thumbCam = new T.PerspectiveCamera(30, W / Hh, .05, 50);
      rt = new T.WebGLRenderTarget(W, Hh, { samples: 4 }); rt.texture.colorSpace = T.SRGBColorSpace;
    }
    const it = BY[id], m = buildModel(it); m.rotation.y = -.55; thumbScene.add(m);
    const size = Math.max(it.w, it.d, it.h, .5), dist = size * 2.1 + .3;
    thumbCam.position.set(dist * .55, it.h * .55 + size * .75, dist); thumbCam.lookAt(0, it.h * .42, 0);
    const prev = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(thumbScene, thumbCam); renderer.setRenderTarget(prev);
    const px = new Uint8Array(W * Hh * 4); renderer.readRenderTargetPixels(rt, 0, 0, W, Hh, px);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = Hh; const g = cv.getContext('2d'), img = g.createImageData(W, Hh);
    for (let y = 0; y < Hh; y++) img.data.set(px.subarray((Hh - 1 - y) * W * 4, (Hh - y) * W * 4), y * W * 4);
    g.putImageData(img, 0, 0); thumbScene.remove(m);
    return (thumbs[id] = cv.toDataURL('image/jpeg', .85));
  }

  // ---------------------------------------------------------------- katalog penceresi
  const dlg = document.createElement('dialog'); dlg.id = 'esya-dlg'; dlg.setAttribute('aria-label', 'Ev eşyası kataloğu');
  dlg.innerHTML = `<header><h2>🛋 Ev eşyası kataloğu</h2><span class="ed-bal"></span><button class="ed-x" type="button" aria-label="Kapat">✕</button></header><nav></nav><div class="ed-body"></div>`;
  document.body.append(dlg);
  const nav = dlg.querySelector('nav'), body = dlg.querySelector('.ed-body'), bal = dlg.querySelector('.ed-bal');
  dlg.querySelector('.ed-x').onclick = () => dlg.close();
  let tab = 'Salon';
  const TABS = [...CATS, 'Evimdekiler', 'Depo'];
  function render() {
    bal.textContent = tl(wallet.balance);
    nav.innerHTML = '';
    for (const t of TABS) {
      const b = document.createElement('button'); b.type = 'button'; b.className = t === tab ? 'on' : '';
      b.textContent = t === 'Evimdekiler' ? `🏠 Evimdekiler (${placed.length})` : t === 'Depo' ? `📦 Depo (${state.depo.length})` : t;
      b.onclick = () => { tab = t; render(); }; nav.append(b);
    }
    body.innerHTML = '';
    if (CATS.includes(tab)) {
      const grid = document.createElement('div'); grid.className = 'ed-grid';
      for (const it of ITEMS.filter(i => i.cat === tab)) {
        const price = discountedPrice(it.fiyat, fame.value);
        const locked = it.minFame && fame.value < it.minFame;
        const c = document.createElement('div'); c.className = 'ed-card';
        c.innerHTML = `<img alt=""><b>${it.ad}</b><small>${locked ? `🔒 ${it.minFame} Ün gerekir` : `${it.w.toFixed(1)} × ${it.d.toFixed(1)} m · geri satış ${tl(sellPrice(it))}`}</small><div class="ed-row"><span class="ed-price">${tl(price)}</span><button class="ed-buy" type="button">${locked ? 'Kilitli' : 'Satın al'}</button></div>`;
        const img = c.querySelector('img'); setTimeout(() => { img.src = thumb(it.id); }, 0);
        const btn = c.querySelector('button'); btn.disabled = locked || !wallet.can(price);
        if (locked) btn.title = `${it.minFame} Ün ile açılır`;
        else if (btn.disabled) btn.title = 'Cüzdanda yeterli para yok';
        btn.onclick = () => buy(it);
        grid.append(c);
      }
      body.append(grid);
    } else {
      const list = document.createElement('div'); list.className = 'ed-list';
      const rows = tab === 'Evimdekiler' ? placed.map(p => ({ it: BY[p.id], p, where: H.roomOf(p.u, p.v) })) : state.depo.map((id, i) => ({ it: BY[id], i }));
      if (!rows.length) list.innerHTML = `<div class="ed-empty">${tab === 'Depo' ? 'Depon boş. Evden uzaktayken aldığın ya da kaldırdığın eşyalar burada bekler.' : 'Evinde henüz eşya yok. Katalogdan bir şey seç!'}</div>`;
      for (const row of rows) {
        const el = document.createElement('div'); el.className = 'ed-item';
        el.innerHTML = `<img alt=""><div class="grow"><b>${row.it.ad}</b><br><small>${row.p ? row.where || 'Ev' : 'Depoda'}</small></div>`;
        setTimeout(() => { el.querySelector('img').src = thumb(row.it.id); }, 0);
        const act = (txt, cls, fn, dis = false) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'ed-act ' + cls; b.textContent = txt; b.disabled = dis; b.onclick = fn; el.append(b); };
        if (row.p) {
          act('Taşı', '', () => { dlg.close(); startPlace(row.it.id, row.p); }, !H.atHome);
          act('Depoya kaldır', 'gray', () => { despawn(row.p); state.depo.push(row.p.id); sync(); render(); toast(row.it.ad + ' depoya kaldırıldı.'); });
          act('Sat · +' + tl(sellPrice(row.it)), 'sell', () => { despawn(row.p); sync(); wallet.add(sellPrice(row.it), 'Eşya satışı: ' + row.it.ad); render(); toast(row.it.ad + ' satıldı: +' + tl(sellPrice(row.it))); });
        } else {
          act('Yerleştir', '', () => { if (!H.atHome) { toast('Yerleştirmek için evinde olmalısın (I ile eve ışınlan).'); return; } state.depo.splice(row.i, 1); save(); dlg.close(); startPlace(row.it.id); }, !H.atHome);
          act('Sat · +' + tl(sellPrice(row.it)), 'sell', () => { state.depo.splice(row.i, 1); save(); wallet.add(sellPrice(row.it), 'Eşya satışı: ' + row.it.ad); render(); toast(row.it.ad + ' satıldı: +' + tl(sellPrice(row.it))); });
        }
        list.append(el);
      }
      body.append(list);
    }
  }
  function open() { if (placing) return; render(); if (!dlg.open) dlg.showModal(); }
  function buy(it) {
    if (it.minFame && fame.value < it.minFame) { toast(`${it.minFame} Ün gerekiyor.`); return; }
    const price = discountedPrice(it.fiyat, fame.value);
    if (!wallet.spend(price, 'Ev eşyası: ' + it.ad)) { toast('Cüzdanda yeterli para yok.'); return; }
    if (H.atHome) { dlg.close(); startPlace(it.id); toast(it.ad + ' alındı. Yerini seç: R döndür, Enter yerleştir.'); }
    else { state.depo.push(it.id); save(); render(); toast(it.ad + ' alındı ve depoya kondu. Evine gidince (I) yerleştirebilirsin.'); }
  }

  // ---------------------------------------------------------------- yerleştirme
  const hud = document.createElement('div'); hud.id = 'esya-hud'; hud.hidden = true;
  hud.innerHTML = `<span class="st"></span><button type="button" data-k="rot">↻ Döndür (R)</button><button type="button" class="ok" data-k="ok">✓ Yerleştir (Enter)</button><button type="button" class="no" data-k="no">✕ Vazgeç (Esc)</button>`;
  document.body.append(hud);
  const stEl = hud.querySelector('.st');
  hud.addEventListener('click', e => { const k = e.target.closest('button')?.dataset.k; if (k === 'rot') rotate(); else if (k === 'ok') confirm(); else if (k === 'no') cancel(); });
  const okMat = new T.MeshBasicMaterial({ color: 0x3ad17a, transparent: true, opacity: .45, depthWrite: false });
  const badMat = new T.MeshBasicMaterial({ color: 0xe0443a, transparent: true, opacity: .45, depthWrite: false });
  let placing = null; // {id, r, ghost, from(placed p or null), u, v, ok}
  function startPlace(id, from = null) {
    const it = BY[id], ghost = buildModel(it);
    ghost.traverse(o => { if (o.isMesh) { o.castShadow = false; o.material = okMat; } });
    H.root.add(ghost);
    let r = 0;
    if (from) { r = from.r; from.obj.visible = false; if (from.block) H.removeBlock(from.block); }
    else { // önü oyuncuya baksın
      r = Math.round((getYaw() - H.angle) / (Math.PI / 2)) & 3;
    }
    placing = { id, it, r, ghost, from, u: 0, v: 0, ok: false };
    hud.hidden = false;
  }
  function rotate() { if (placing) placing.r = (placing.r + 1) & 3; }
  function confirm() {
    if (!placing) return;
    if (!placing.ok) { toast('Buraya sığmıyor: duvara, kapıya ya da başka eşyaya çarpıyor.'); return; }
    const { id, r, u, v, from, it } = placing;
    end();
    if (from) despawn(from);
    spawn(id, u, v, r); sync();
    onChange();
    toast(it.ad + ' yerleştirildi.');
  }
  function cancel() {
    if (!placing) return;
    const { from, id, it } = placing;
    end();
    if (from) { from.obj.visible = true; if (from.block) H.addBlock(from.block); }
    else { state.depo.push(id); save(); toast(it.ad + ' depoya kondu (🛋 Katalog → Depo).'); }
  }
  function end() { H.root.remove(placing.ghost); placing = null; hud.hidden = true; }
  addEventListener('keydown', e => {
    if (!placing) return;
    if (e.code === 'KeyR') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) rotate(); }
    else if (e.code === 'Enter' || e.code === 'NumpadEnter') { e.preventDefault(); e.stopImmediatePropagation(); confirm(); }
    else if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); cancel(); }
  }, true);
  let wheelT = 0;
  addEventListener('wheel', () => { const now = performance.now(); if (placing && !dlg.open && now - wheelT > 220) { wheelT = now; rotate(); } }, { passive: true });

  // ---------------------------------------------------------------- düğme ve her kare
  const btn = document.createElement('button'); btn.id = 'esya-btn'; btn.type = 'button'; btn.className = 'quick-btn'; btn.hidden = true;
  btn.textContent = '🛋 Katalog'; btn.title = 'Ev eşyası satın al, yerleştir, sat';
  btn.onclick = () => { btn.blur(); open(); };
  document.body.append(btn);

  // ---------------------------------------------------------------- ev içi eşya etkileşimi & konfor
  const promptEl = document.createElement('div');
  promptEl.className = 'npc-prompt';
  promptEl.style.bottom = '92px';
  promptEl.hidden = true;
  document.body.append(promptEl);

  const sleepFade = document.createElement('div');
  sleepFade.style.cssText = 'position:fixed;inset:0;background:#08100e;opacity:0;pointer-events:none;z-index:60;transition:opacity .45s ease';
  document.body.append(sleepFade);

  let nearItem = null, sitting = null;
  function comfortScore() {
    const cats = new Set(placed.map(p => BY[p.id]?.cat).filter(Boolean));
    let score = 0;
    for (const c of ['Salon', 'Yatak odası', 'Mutfak', 'Banyo']) if (cats.has(c)) score += 20;
    score += Math.min(20, placed.length * 2);
    return Math.min(100, score);
  }

  function labelOf(p) {
    if (!p) return '';
    if (p.id === 'ciftyatak' || p.id === 'tekyatak') return 'Boşluk: Uyu ve ertesi sabaha geç';
    if (p.id === 'tv') return p.extra.tvOn ? 'Boşluk: TV’yi kapat' : 'Boşluk: TV’yi aç (İzmir Haber)';
    if (p.id === 'lambader' || p.id === 'komodin') return p.extra.lampOn ? 'Boşluk: Işığı kapat' : 'Boşluk: Işığı aç';
    if (p.id === 'gardirop') return 'Boşluk: Gardırop / Kıyafetler';
    if (p.id === 'akvaryum') {
      const f = getFishing();
      return f?.bucket?.length ? `Boşluk: Akvaryuma balık ekle (${aquaFish.length} balık)` : `Akvaryum (${aquaFish.length} canlı balık) · Kovada balık yok`;
    }
    if (p.id === 'ocak' || p.id === 'tezgah') {
      const f = getFishing();
      return f?.bucket?.length ? 'Boşluk: Kovadan balık pişir' : 'Mutfak · Balık pişirmek için balık tut';
    }
    if (['kanepe', 'berjer', 'yemek', 'mutfakmasa'].includes(p.id)) return sitting === p ? 'Boşluk / Yürü: Kalk' : 'Boşluk: Otur ve dinlen';
    return '';
  }

  function interactItem(p) {
    if (!p) return;
    if (p.id === 'ciftyatak' || p.id === 'tekyatak') {
      sleepFade.style.opacity = '1';
      setTimeout(() => {
        onSleep();
        sleepFade.style.opacity = '0';
      }, 500);
      return;
    }
    if (p.id === 'tv') {
      p.extra.tvOn = !p.extra.tvOn;
      p.extra.tvScr.visible = p.extra.tvOn;
      sfx.snap?.(.3);
      toast(p.extra.tvOn ? '📺 İzmir Yerel TV açıldı.' : '📺 TV kapatıldı.');
      return;
    }
    if (p.id === 'lambader' || p.id === 'komodin') {
      p.extra.lampOn = !p.extra.lampOn;
      p.extra.light.intensity = p.extra.lampOn ? 5.5 : 0;
      sfx.snap?.(.25);
      return;
    }
    if (p.id === 'gardirop') {
      onWardrobe();
      return;
    }
    if (p.id === 'akvaryum') {
      const f = getFishing();
      if (!f?.bucket?.length) { toast('Önce sahilde balık tut (O), sonra akvaryuma ekleyebilirsin.'); return; }
      const caught = f.bucket.shift();
      f.renderBucket?.();
      aquaFish.push({ kind: caught.kind });
      saveAqua();
      for (const item of placed) if (item.id === 'akvaryum') populateAquarium(item);
      sfx.coin?.(.3);
      toast(`🐠 ${caught.kind} akvaryuma eklendi! (${aquaFish.length} balık yüzüyor)`);
      return;
    }
    if (p.id === 'ocak' || p.id === 'tezgah') {
      const f = getFishing(), inter = getInter();
      if (!f?.bucket?.length) { toast('Pişirmek için kovada balık olmalı.'); return; }
      if (!inter?.giveFood) return;
      const caught = f.bucket[0];
      if (!inter.giveFood('balik', 'Izgara ' + caught.kind, 4)) return;
      f.bucket.shift();
      f.renderBucket?.();
      sfx.shell?.(.4);
      toast(`🍳 Taze ızgara ${caught.kind} hazır! Yemek için Y’ye bas.`);
      return;
    }
    if (['kanepe', 'berjer', 'yemek', 'mutfakmasa'].includes(p.id)) {
      if (sitting === p) { sitting = null; toast('Kalktın.'); }
      else { sitting = p; toast(`${BY[p.id].ad} üzerine oturdun. Kalkmak için yürü veya Boşluk.`); }
    }
  }

  window.addEventListener('keydown', e => {
    if (placing || dlg.open || !canUse() || !H.atHome) return;
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
    if (e.code === 'Space' && !e.repeat && nearItem) {
      e.preventDefault(); e.stopImmediatePropagation();
      interactItem(nearItem);
    } else if (sitting && /^(Key[WASD]|Arrow)/.test(e.code)) {
      sitting = null;
    }
  }, true);
  promptEl.onclick = () => interactItem(nearItem);

  function updateTV(p, dt) {
    if (!p.extra.tvOn) return;
    p.extra.tvT += dt;
    if (p.extra.tvT < .12) return;
    p.extra.tvT = 0;
    const g = p.extra.tvCv.getContext('2d'), t = performance.now() / 1000;
    g.fillStyle = '#0e2230'; g.fillRect(0, 0, 256, 144);
    g.fillStyle = '#184c3c'; g.fillRect(0, 0, 256, 28);
    g.fillStyle = '#ffd34d'; g.font = 'bold 13px Arial'; g.fillText('İZMİR TV · CANLI', 10, 19);
    g.fillStyle = '#fff'; g.font = 'bold 16px Georgia'; g.fillText('KSK 2 - 0 Göztepe', 14, 62);
    g.fillStyle = '#9fe38a'; g.font = '12px Arial'; g.fillText('Karşıyaka sahilinde güneşli hava', 14, 88);
    g.fillStyle = '#c8232b'; g.fillRect(0, 114, 256, 30);
    const msg = '   SON DAKİKA: Bostanlı’da balık bereketi · Kemalpaşa’da taze boyoz kuyruğu · KSK tribünleri ayakta   ';
    const x = 256 - ((t * 48) % (msg.length * 6.5));
    g.fillStyle = '#fff'; g.font = 'bold 12px Arial'; g.fillText(msg, x, 133);
    p.extra.tvTex.needsUpdate = true;
  }

  function update(dt = .016) {
    btn.hidden = !canUse() || !!placing;
    const now = performance.now() / 1000;
    // Akvaryum ve TV animasyonları
    for (const p of placed) {
      if (p.id === 'akvaryum' && p.extra.fishGroup) {
        for (const m of p.extra.fishGroup.children) {
          const u = m.userData, ang = now * .9 + u.phase;
          m.position.set(Math.sin(ang) * u.r, u.y + Math.sin(now * 2 + u.phase) * .02, Math.cos(ang * .7) * .07);
          m.rotation.y = Math.cos(ang) >= 0 ? 0 : Math.PI;
        }
      }
      if (p.id === 'tv') updateTV(p, dt);
    }

    if (!placing) {
      if (H.atHome && canUse()) {
        const [pu, pv] = H.local(getPlayer().x, getPlayer().z);
        let best = 2.0, found = null;
        for (const p of placed) {
          const d = Math.hypot(p.u - pu, p.v - pv);
          if (d < best && labelOf(p)) { best = d; found = p; }
        }
        nearItem = found;
        const txt = labelOf(nearItem);
        promptEl.textContent = txt;
        promptEl.hidden = !txt;
      } else {
        nearItem = null; promptEl.hidden = true; sitting = null;
      }
      return;
    }
    promptEl.hidden = true;
    if (!H.atHome) { cancel(); return; }
    const p = getPlayer(), yaw = getYaw(), it = placing.it;
    const [ew, ed] = extent(it, placing.r), reach = 1.0 + Math.max(ew, ed) / 2;
    const [u0, v0] = H.local(p.x - Math.sin(yaw) * reach, p.z - Math.cos(yaw) * reach);
    const u = Math.round(u0 * 20) / 20, v = Math.round(v0 * 20) / 20;
    placing.u = u; placing.v = v;
    placing.ok = H.fits(u - ew / 2, u + ew / 2, v - ed / 2, v + ed / 2, null, !it.flat);
    placing.ghost.position.set(u, H.HOME + .01, v); placing.ghost.rotation.y = placing.r * Math.PI / 2;
    const m = placing.ok ? okMat : badMat;
    placing.ghost.traverse(o => { if (o.isMesh && o.material !== m) o.material = m; });
    stEl.textContent = (placing.ok ? '✓ ' : '✕ ') + it.ad + (placing.ok ? '' : ' · sığmıyor');
  }

  function refreshWallPhoto(url) {
    if (!url) return;
    const img = new Image();
    img.onload = () => {
      const nt = new T.Texture(img); nt.colorSpace = T.SRGBColorSpace; nt.needsUpdate = true;
      for (const p of placed) if (p.id === 'tablo') {
        const m = p.obj.getObjectByName('tablo-canvas');
        if (m) { m.material.map = nt; m.material.needsUpdate = true; }
      }
    };
    img.src = url;
  }

  return { update, open, comfortScore, refreshWallPhoto, addToDepo(id) { if (!BY[id]) return false; state.depo.push(id); save(); return true; }, get busy() { return !!placing || dlg.open; }, get placed() { return placed.map(({ id, u, v, r }) => ({ id, u, v, r })); },
    get depo() { return [...state.depo]; }, items: ITEMS.map(({ id, ad, cat, fiyat }) => ({ id, ad, cat, fiyat })),
    // test: kataloğu açmadan al ve verilen yerel noktaya koy
    testPlace(id, u, v, r = 0) { const it = BY[id]; const [ew, ed] = extent(it, r); if (!H.fits(u - ew / 2, u + ew / 2, v - ed / 2, v + ed / 2, null, !it.flat)) return false; spawn(id, u, v, r); sync(); return true; },
    testClear() { while (placed.length) despawn(placed[0]); state.depo = []; sync(); } };
}
