// 1705 Sokak No. 26: içine girilebilen apartman. Asansör yok, merdivenle çıkılır.
// En üst kat (4. kat), sağdaki daire (Daire 10) oyuncunun evi: hol, salon, mutfak, tuvalet/banyo ve iki yatak odası.
// Ev şimdilik boş; eşyalar sonra eklenecek.
//
// Yerel çerçeve (bahcelievler.js'teki ön cephe ile aynı): u cephe boyunca (+u kuzey, sokaktan bakınca sağ),
// v cepheden dışarı (+v sokak, -v binanın içi). Bina u -7.58..7.58, v -19.17..0. Yükseklikler mutlak (zemin ≈ 0).
import * as T from './vendor/three.module.min.js';
import { Builder, groundAt, resolve } from './ic-insa.js';
import { textures } from './ic-dokular.js';

const OX = 221.15, OZ = -1029.55, ANG = Math.atan2(15.1, 1.3), CO = Math.cos(ANG), SI = Math.sin(ANG);
const U0 = -7.58, U1 = 7.58, V0 = -19.17, TW = .25;          // dış duvar kalınlığı
const F = [.64, 3.84, 6.86, 9.88, 12.9];                       // kat döşeme üstleri (zemin kat girişte .64)
const TOP = 15.75, ROOF = 15.95;                               // son kat tavanı, çatı
const M = [0, 1, 2, 3].map(k => (F[k] + F[k + 1]) / 2);        // merdiven ara sahanlıkları
const HOME = F[4];
// Merdiven çekirdeği (arka orta)
const CU0 = -2.2, CU1 = 2.0, CW = 0, CA = -.2;                 // iç genişlik; orta duvar u -.2..0
const LAND0 = -12.6, LAND1 = -10.75, FL = -15.12, BACK = V0 + TW; // sahanlık, kol bitişi, arka iç yüz
const DOOR = { u0: .5, u1: 1.4 };                              // Daire 10 kapısı (çekirdek ön duvarında)
const ROOMS = [ // ad, u0,u1, v0,v1 (son katta)
  ['Salon', -.02, 7.33, -4.6, 1.3], ['Hol', -.02, 2.25, -10.75, -4.6], ['Hol', 2.25, 3.45, -14.2, -8.4],
  ['Mutfak', 2.25, 7.33, -8.4, -4.6], ['Tuvalet', 3.45, 7.33, -10.6, -8.4], ['Yatak odası', 3.45, 7.33, -14.2, -10.6],
  ['Büyük yatak odası', 2.25, 7.33, BACK, -14.2]
];

const CSS = `#home-room{position:fixed;left:50%;top:max(16px,env(safe-area-inset-top));transform:translateX(-50%);z-index:21;padding:6px 14px;border-radius:999px;
  background:rgba(24,30,28,.72);color:#f4f1e6;font:600 13px system-ui,sans-serif;letter-spacing:.3px;pointer-events:none;transition:opacity .3s}
#home-room[hidden]{display:none}
#quick-row{position:fixed;left:max(18px,env(safe-area-inset-left));bottom:max(250px,calc(env(safe-area-inset-bottom) + 250px));z-index:21;display:flex;gap:8px;align-items:center}
#quick-row>button{position:static!important;margin:0}
.quick-btn,#home-go{display:flex;align-items:center;gap:6px;padding:8px 12px;border:0;border-radius:12px;background:rgba(29,33,31,.86);color:#fff;font:600 13px/1.2 system-ui,sans-serif;cursor:pointer}
.quick-btn:hover{background:rgba(45,52,49,.92)}
#home-go{background:#2f6a4f}#home-go:hover{background:#3a7f60}
#home-go kbd{padding:2px 6px;border-radius:5px;background:rgba(255,255,255,.18);font:600 11px ui-monospace,monospace}
.quick-btn[hidden],#home-go[hidden]{display:none!important}
body.radar-on #quick-row{bottom:max(calc(250px + var(--radar-lift,118px)),calc(env(safe-area-inset-bottom) + 250px + var(--radar-lift,118px)))}
@media(max-height:700px){body.radar-on #quick-row{bottom:calc(212px + var(--radar-lift,84px))}}
@media(pointer:coarse){body.radar-on #quick-row,#quick-row{bottom:max(250px,calc(env(safe-area-inset-bottom) + 250px))}}`;

function plate(text, sub) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#c9a55a'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#f3e3b6'; g.fillRect(6, 6, 244, 116);
  g.fillStyle = '#3a2a12'; g.textAlign = 'center'; g.font = '800 58px Georgia'; g.fillText(text, 128, 66);
  g.font = '700 24px Arial'; g.fillText(sub, 128, 104);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}

export function createHome({ scene, world, toast, canGo = () => false, goHome = () => { }, furnitureCount = () => 0, comfortScore = () => 0 }) {
  const style = document.createElement('style'); style.textContent = CSS; document.head.append(style);
  // Sol alttaki hızlı düğmeler satırı: Karakter, görünüm (3. şahıs/FPS) ve Eve git
  const row = document.createElement('div'); row.id = 'quick-row'; document.body.append(row);
  const goBtn = document.createElement('button'); goBtn.id = 'home-go'; goBtn.type = 'button'; goBtn.hidden = true;
  goBtn.innerHTML = '🏠 Eve git <kbd>I</kbd>'; goBtn.title = '1705 Sk. No. 26, Daire 10'; goBtn.onclick = () => { goBtn.blur(); goHome(); };
  addEventListener('keydown', e => {
    if (e.code !== 'KeyI' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName) || !canGo()) return;
    e.preventDefault(); goHome();
  });
  let rowT = 0;
  function arrangeRow() {
    for (const id of ['char-btn', 'view-btn', 'esya-btn']) { const el = document.getElementById(id); if (el && el.parentNode !== row) row.append(el); }
    if (goBtn.parentNode !== row) row.append(goBtn);
  }
  const roomEl = document.createElement('div'); roomEl.id = 'home-room'; roomEl.hidden = true; document.body.append(roomEl);

  const tex = textures(k => ['siva', 'traverten', 'parke', 'karo', 'mermer', 'terrazzo', 'tugla'].includes(k));
  const std = (o, tile, extra = {}) => ({ mat: new T.MeshStandardMaterial({ vertexColors: true, ...o }), tile, ...extra });
  const tx = (t, ns = 1) => t ? { map: t.map, normalMap: t.normalMap, roughnessMap: t.roughnessMap, normalScale: new T.Vector2(ns, ns) } : {};
  const mats = {
    siva: std(tx(tex.siva, .5), 3), dis: std(tx(tex.siva, .8), 2.4), parke: std(tx(tex.parke, .5), 2), karo: std(tx(tex.karo, .4), 1.2),
    mermer: std(tx(tex.mermer, .3), 1.5), terrazzo: std(tx(tex.terrazzo, .3), 1.5),
    boya: std({ roughness: .7 }), ahsap: std(tx(tex.parke, .3), .9), metal: std({ metalness: .5, roughness: .35 }),
    camKoyu: std({ roughness: .12, metalness: .3 }),
    cam: { mat: new T.MeshStandardMaterial({ color: '#cfe2e8', metalness: .1, roughness: .04, transparent: true, opacity: .14, depthWrite: false }), tile: 1, shadow: false, receive: false }
  };

  const group = new T.Group(); group.name = '1705 Sk. No. 26';
  group.position.set(OX, 0, OZ); group.rotation.y = ANG; scene.add(group);
  const b = new Builder(mats);
  const g0 = world.heightAt(...toWorld(0, 5));
  const C = { dis: '#e9dfc8', ic: '#f2ede4', merdiven: '#ebe4d4', cerceve: '#f5f3ee', koyu: '#3d4a50', tas: '#cbc2b3' };
  const solid = { collide: true };

  // ------------------------------------------------------------ dış kabuk (katlara bölünmüş bantlar)
  const bands = [0, F[1], F[2], F[3], F[4], ROOF];
  const SIDE_V = [[-2.4, 1.8], [-6.5, 1.5], [-9.5, .7], [-12.4, 1.5], [-16.6, 1.6]]; // yan cephe pencereleri (merkez v, genişlik)
  const BACK_U = [[-5.3, 1.8], [4.8, 1.8]];
  const sill = (k, w) => F[k] + (w < 1 ? 1.5 : .9), head = (k, w) => F[k] + 2.35;
  for (let k = 0; k <= 4; k++) {
    const y0 = bands[k], y1 = bands[k + 1];
    // Arka duvar: merdiven penceresi (ara sahanlık hizası) ve evin büyük yatak odası penceresi
    const backHoles = [];
    if (k < 4) backHoles.push({ a0: -1.6, a1: 1.4, y0: M[k] + .4, y1: M[k] + 1.4 });
    if (k === 4) backHoles.push({ a0: BACK_U[1][0] - .9, a1: BACK_U[1][0] + .9, y0: sill(k, 1.8), y1: head(k) });
    b.wall('dis', 'x', V0, TW, U0, U1, y0, y1, backHoles, { ...solid, color: C.dis });
    for (const h of backHoles) realWindow('x', V0, TW, h.a0, h.a1, h.y0, h.y1);
    for (const [u, w] of BACK_U) if (!(k === 4 && u > 0)) fakeWindow('back', u, w, sill(k, w), head(k, w));
    // Kuzey (sağ) yan duvar: son katta evin gerçek pencereleri
    const northHoles = k === 4 ? SIDE_V.map(([v, w]) => ({ a0: v - w / 2, a1: v + w / 2, y0: sill(k, w), y1: head(k, w) })) : [];
    b.wall('dis', 'z', U1 - TW, TW, V0, 0, y0, y1, northHoles, { ...solid, color: C.dis });
    for (const h of northHoles) realWindow('z', U1 - TW, TW, h.a0, h.a1, h.y0, h.y1);
    if (k < 4) for (const [v, w] of SIDE_V) fakeWindow('north', v, w, sill(k, w), head(k, w));
    // Güney (sol) yan duvar
    b.wall('dis', 'z', U0, TW, V0, 0, y0, y1, [], { ...solid, color: C.dis });
    for (const [v, w] of SIDE_V) fakeWindow('south', v, w, sill(k, w), head(k, w));
    // Ön duvar (bahcelievler.js'teki süslü cephenin arkasında): zemin katta giriş, son katta evin pencereleri
    const frontHoles = k === 0 ? [{ a0: -1.4, a1: .36, y0: -1, y1: 3.0 }]
      : k === 4 ? [{ a0: .02, a1: 2.33, y0: -1, y1: TOP }, { a0: 3.68, a1: 5.38, y0: 13.21, y1: 15.21 }] : [];
    b.wall('dis', 'x', -.27, .25, U0, U1, y0, y1, frontHoles, { ...solid, color: C.ic });
  }
  // Kaide, çatı döşemesi, korkuluk duvarı ve güneş enerjili su ısıtıcısı
  for (const [a, c, d, e] of [[U0 - .04, U1 + .04, V0 - .04, V0], [U0 - .04, U0, V0, 0], [U1, U1 + .04, V0, 0]]) b.box('dis', a, c, 0, .6, d, e, { color: C.tas });
  b.box('dis', U0, U1, TOP, ROOF, V0, 0, { color: '#c9c2b4' });
  b.box('boya', -.02, U1 - TW, TOP - .02, TOP, BACK, -.27, { color: '#f8f6f1' });           // evin tavanı
  b.box('boya', -.22, 2.51, TOP - .02, TOP, -.27, 1.5, { color: '#f8f6f1' });                  // cumba tavanı
  b.box('dis', -.3, 2.6, TOP, ROOF, -.27, 1.6, { color: '#c9c2b4' });                           // cumba çatısı
  for (const [a, c, d, e] of [[U0, U1, V0, V0 + .2], [U0, U0 + .2, V0, 0], [U1 - .2, U1, V0, 0], [U0, U1, -.2, 0]]) b.box('dis', a, c, ROOF, ROOF + .55, d, e, { color: C.dis });
  for (const u of [-4.5, -2.3]) {
    b.geo('metal', new T.CylinderGeometry(.28, .28, 1.6, 14), '#eef0ee', { pos: [u, ROOF + .75, -15.6], rot: [0, 0, Math.PI / 2] });
    b.geo('camKoyu', new T.BoxGeometry(1.9, .05, 1.0), '#203446', { pos: [u, ROOF + .75, -14.6], rot: [-.6, 0, 0] });
    b.box('metal', u - .9, u + .9, ROOF, ROOF + .4, -15.25, -15.15, { color: '#9aa0a2' });
  }

  // ------------------------------------------------------------ giriş, bahçe yolu, zemin kat holü
  b.floor(-7.75, 7.75, -19.35, 4.2, g0);                                                        // çevredeki zemin
  b.floor(-1.88, .84, .95, 3.5, 0, { axis: 'z', a0: 3.5, a1: .95, y0: g0, y1: F[0] });        // dış basamaklar (görseli bahcelievler.js çizer)
  b.box('terrazzo', -1.88, .84, 0, F[0], .1, .95, { floor: true, color: C.tas });               // kapı önü sahanlık
  b.collide(U0, -1.95, 0, 2.2, 0, 4.0); b.collide(.9, U1, 0, 2.2, 0, 4.0);                     // bahçe (çit ve çalılar)
  b.box('terrazzo', -1.6, .6, F[0] - .2, F[0], -11, .1, { floor: true, color: '#e3ddd0' });
  b.box('terrazzo', -1.85, .85, 0, F[0] - .2, -11, .1, { color: '#cfc7b8' });
  b.wall('siva', 'z', -1.85, .25, -10.75, -.27, 0, F[1], [], { ...solid, color: C.merdiven });
  b.wall('siva', 'z', .6, .25, -10.75, -.27, 0, F[1], [], { ...solid, color: C.merdiven });
  b.box('siva', -1.85, .85, F[1] - .22, F[1], -10.75, -.27, { color: '#f4f1ea' });             // hol tavanı
  for (const [a, c] of [[-1.6, -1.58], [.58, .6]]) b.box('boya', a, c, F[0], F[0] + 1, -10.75, -.27, { color: '#cdbf9f' }); // lambri
  // posta kutuları
  b.box('metal', -1.6, -1.48, F[0] + 1.15, F[0] + 1.85, -4.2, -2.6, { color: '#8f9a9d' });
  for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) b.box('boya', -1.48, -1.46, F[0] + 1.2 + j * .32, F[0] + 1.48 + j * .32, -4.15 + i * .31, -3.88 + i * .31, { color: '#5e6a6d' });
  // giriş kapısı kasası (dışta)
  for (const [a, c, y0, y1] of [[-1.48, -1.4, F[0], 3.0], [.36, .44, F[0], 3.0], [-1.48, .44, 2.92, 3.02]]) b.box('metal', a, c, y0, y1, .1, .16, { color: '#2f3336' });

  // ------------------------------------------------------------ merdiven çekirdeği
  b.wall('siva', 'z', CU0 - TW, TW, BACK, LAND1, 0, TOP, [], { ...solid, color: C.merdiven });
  b.wall('siva', 'z', CU1, TW, BACK, LAND1, 0, TOP, [], { ...solid, color: C.merdiven });
  b.wall('siva', 'z', CA, .2, FL, LAND0, 0, TOP, [], { ...solid, color: C.merdiven });           // kollar arası orta duvar
  for (let k = 0; k <= 4; k++) {
    const y0 = k ? F[k] : 0, y1 = k < 4 ? F[k + 1] : TOP;
    const holes = k === 0 ? [{ a0: -1.6, a1: .6, y0: -1, y1: F[0] + 2.6 }] : k === 4 ? [{ a0: DOOR.u0, a1: DOOR.u1, y0: -1, y1: F[4] + 2.12 }] : [];
    b.wall('siva', 'x', -11, .25, CU0 - TW, CU1 + TW, y0, y1, holes, { ...solid, color: C.merdiven });
    // sahanlık
    b.box('terrazzo', CU0, CU1, F[k] - .22, F[k], LAND0, LAND1, { floor: true, color: '#ddd5c4' });
    // diğer dairelerin kapıları (kapalı): sol her katta, sağ 1-3. katlarda
    if (k > 0) {
      daireKapisi(-1.7, -.8, F[k], k * 2 + 1 - 2);
      if (k < 4) daireKapisi(DOOR.u0, DOOR.u1, F[k], k * 2);
    }
    // süpürgelik
    b.box('boya', CU0, CU0 + .015, F[k], F[k] + .1, LAND0, -11, { color: '#8b7b60' });
    b.box('boya', CU1 - .015, CU1, F[k], F[k] + .1, LAND0, -11, { color: '#8b7b60' });
  }
  for (let k = 0; k < 4; k++) {
    // A kolu: sahanlıktan arka ara sahanlığa çıkar (sol), B kolu: ara sahanlıktan bir üst kata döner (sağ)
    flight(CU0, CA, LAND0, FL, F[k], M[k]);
    b.box('terrazzo', CU0, CU1, M[k] - .22, M[k], BACK, FL, { floor: true, color: '#ddd5c4' });
    flight(CW, CU1, FL, LAND0, M[k], F[k + 1]);
  }
  b.collide(CW, CU1, 0, 1.6, FL, LAND0); b.collide(CU0, CU1, 0, 1.6, BACK, FL);                  // zemin katta merdiven altı (dolap)
  b.box('ahsap', CW + .05, CU1 - .05, F[0], 1.55, LAND0 - .05, LAND0, { color: '#8a6a48' });
  // son katta yukarı kol yok: korkuluk
  b.collide(CU0, CA, F[4] - .3, F[4] + 1.0, LAND0 - .15, LAND0 + .02);
  b.box('metal', CU0, CA, F[4] + .95, F[4] + 1.0, LAND0 - .08, LAND0 - .02, { color: '#3b3f40' });
  for (let u = CU0 + .1; u < CA; u += .14) b.box('metal', u, u + .02, F[4], F[4] + .95, LAND0 - .06, LAND0 - .04, { color: '#3b3f40' });
  // korkuluk (orta duvarın üstüne tutamak)
  for (let k = 0; k < 4; k++) for (const s of [CA - .04, CW + .04]) handrail(s, k);

  function flight(u0, u1, va, vb, ya, yb) {
    const n = Math.max(8, Math.round(Math.abs(yb - ya) / .17));
    b.floor(u0, u1, Math.min(va, vb), Math.max(va, vb), 0, { axis: 'z', a0: va, a1: vb, y0: ya, y1: yb });
    for (let i = 0; i < n; i++) {
      const s0 = va + (vb - va) * i / n, s1 = va + (vb - va) * (i + 1) / n, top = ya + (yb - ya) * (i + 1) / n;
      b.box('mermer', u0, u1, top - .34, top, s0, s1, { color: '#e9e3d6' });
      const n0 = s0, n1 = s0 + Math.sign(vb - va) * .03;
      b.box('boya', u0, u1, top - .002, top + .006, Math.min(n0, n1), Math.max(n0, n1), { color: '#b7ab93' }); // basamak burnu
    }
  }
  function handrail(u, k) {
    // eğimli tutamak: A kolu (sol) F→M, B kolu (sağ) M→F+1
    const left = u < CA + .01, ya = left ? F[k] : M[k], yb = left ? M[k] : F[k + 1], va = left ? LAND0 : FL, vb = left ? FL : LAND0;
    const len = Math.hypot(vb - va, yb - ya), mid = [(u), (ya + yb) / 2 + .9, (va + vb) / 2];
    const g = new T.BoxGeometry(.05, .05, len);
    b.geo('ahsap', g, '#6b4a2c', { pos: mid, rot: [Math.atan(-(yb - ya) / (vb - va)), 0, 0] });
  }
  function daireKapisi(u0, u1, y, no) {
    b.box('ahsap', u0, u1, y, y + 2.08, -11.04, -11.0, { color: '#6e4e33' });
    for (const [a, c, y0, y1] of [[u0 - .06, u0, y, y + 2.14], [u1, u1 + .06, y, y + 2.14], [u0 - .06, u1 + .06, y + 2.08, y + 2.14]]) b.box('boya', a, c, y0, y1, -11.05, -11.0, { color: '#efe9dc' });
    b.box('metal', u1 - .14, u1 - .06, y + .98, y + 1.02, -11.08, -11.04, { color: '#c9b37a' });
  }

  // ------------------------------------------------------------ Daire 10 (ev)
  const homeFloor = (key, u0, u1, v0, v1, color) => b.box(key, u0, u1, HOME - .22, HOME, v0, v1, { floor: true, color });
  homeFloor('parke', -.02, U1 - TW, -4.6, -.27, '#d9b98f');                     // salon
  homeFloor('parke', -.02, 2.35, -.27, 1.3, '#d9b98f');                         // cumba
  homeFloor('mermer', -.02, 2.25, -10.75, -4.6, '#efeae0');                     // hol
  homeFloor('mermer', 2.25, 3.45, -14.2, -8.4, '#efeae0');
  homeFloor('karo', 2.25, U1 - TW, -8.4, -4.6, '#e7e3da');                      // mutfak
  homeFloor('karo', 3.45, U1 - TW, -10.6, -8.4, '#dfe7ea');                     // tuvalet / banyo
  homeFloor('parke', 3.45, U1 - TW, -14.2, -10.6, '#cfae84');                   // yatak odası
  homeFloor('parke', 2.25, U1 - TW, BACK, -14.2, '#cfae84');                    // büyük yatak odası
  const P = (axis, c, a0, a1, holes = [], color = C.ic) => b.wall('siva', axis, c - .06, .12, a0, a1, HOME, TOP, holes, { ...solid, color });
  const door = (a0, a1, h = 2.1) => ({ a0, a1, y0: HOME - 1, y1: HOME + h });
  b.wall('siva', 'z', -.25, .23, -10.75, -.27, HOME, TOP, [], { ...solid, color: C.ic });      // komşuyla ortak duvar
  b.wall('siva', 'z', -.22, .2, -.27, 1.36, HOME, TOP, [], { ...solid, color: C.ic });          // cumbada komşu ayırımı
  P('x', -4.6, -.02, 2.25, [door(.25, 2.0, 2.4)]);                               // hol → salon (geniş geçiş)
  P('x', -4.6, 2.25, U1 - TW);                                                  // salon | mutfak
  P('z', 2.25, -8.4, -4.6, [door(-6.1, -5.2)]);                                 // hol → mutfak
  P('z', 2.25, -10.75, -8.4, [door(-10.5, -8.65, 2.3)]);                        // hol → arka koridor
  P('x', -8.4, 2.25, U1 - TW);                                                  // mutfak arka duvarı
  P('z', 3.45, -14.2, -8.4, [door(-9.9, -9.12), door(-11.9, -11.1)]);           // koridor → tuvalet, yatak odası
  P('x', -10.6, 3.45, U1 - TW, [], '#e3edf0');                                  // tuvalet | yatak odası
  P('x', -14.2, 2.25, U1 - TW, [door(2.45, 3.25)]);                             // koridor → büyük yatak odası
  // kapı kasaları (iç kapılar şimdilik kanatsız)
  for (const [axis, c, a0, a1, h] of [['z', 2.25, -6.1, -5.2, 2.1], ['z', 3.45, -9.9, -9.12, 2.1], ['z', 3.45, -11.9, -11.1, 2.1], ['x', -14.2, 2.45, 3.25, 2.1], ['x', -4.6, .25, 2.0, 2.4], ['z', 2.25, -10.5, -8.65, 2.3]]) casing(axis, c, a0, a1, h);
  // cumba (kapalı balkon): ön camın arkasında korkuluk ve döşeme taşı
  b.collide(-.22, 2.4, HOME - .3, TOP, 1.27, 1.7); b.collide(2.33, 2.55, HOME - .3, TOP, -.02, 1.6);
  b.box('mermer', .02, 2.33, HOME, HOME + .06, 1.18, 1.32, { color: '#efe9dc' });
  // tuvalet/banyo duvar fayansı
  b.box('karo', 3.51, U1 - TW - .01, HOME, HOME + 1.6, -10.54, -10.52, { color: '#dfe9ed' });
  b.box('karo', 3.51, U1 - TW - .01, HOME, HOME + 1.6, -8.48, -8.46, { color: '#dfe9ed' });
  // mutfak tezgâh arası fayansı (eşyalar gelince tezgâh buraya)
  b.box('karo', 2.4, U1 - TW - .02, HOME + .9, HOME + 1.55, -8.34, -8.33, { color: '#f0ebe1' });
  // ön pencere (sağdaki) iç denizlik
  b.box('mermer', 3.68, 5.38, 13.17, 13.21, -.36, .02, { color: '#efe9dc' });
  // süpürgelik (salon, hol)
  for (const [a, c, d, e] of [[-.02, U1 - TW, -4.58, -4.56], [-.02, -.02 + .015, -10.75, -.27], [U1 - TW - .015, U1 - TW, -4.6, -.27]]) b.box('boya', a, c, HOME, HOME + .08, d, e, { color: '#d9d2c4' });

  function casing(axis, c, a0, a1, h) {
    const t = .16, w = .06, y = HOME;
    const B = (p0, p1, y0, y1) => axis === 'x' ? b.box('boya', p0, p1, y0, y1, c - t / 2, c + t / 2, { color: C.cerceve }) : b.box('boya', c - t / 2, c + t / 2, y0, y1, p0, p1, { color: C.cerceve });
    B(a0 - w, a0, y, y + h + w); B(a1, a1 + w, y, y + h + w); B(a0 - w, a1 + w, y + h, y + h + w);
  }
  function realWindow(axis, c, t, a0, a1, y0, y1) {
    const mid = c + t / 2, glass = (p0, p1, q0, q1) => axis === 'x' ? b.box('cam', p0, p1, q0, q1, mid - .01, mid + .01) : b.box('cam', mid - .01, mid + .01, q0, q1, p0, p1);
    const fr = (p0, p1, q0, q1) => axis === 'x' ? b.box('boya', p0, p1, q0, q1, mid - .04, mid + .04, { color: C.cerceve }) : b.box('boya', mid - .04, mid + .04, q0, q1, p0, p1, { color: C.cerceve });
    glass(a0, a1, y0, y1);
    fr(a0, a0 + .06, y0, y1); fr(a1 - .06, a1, y0, y1); fr(a0, a1, y0, y0 + .06); fr(a0, a1, y1 - .06, y1);
    if (a1 - a0 > 1.2) fr((a0 + a1) / 2 - .03, (a0 + a1) / 2 + .03, y0, y1);
    // çarpışma: pencere boşluğu dolu sayılır
    if (axis === 'x') b.collide(a0, a1, y0 - 2, y1, c, c + t); else b.collide(c, c + t, y0 - 2, y1, a0, a1);
  }
  function fakeWindow(side, a, w, y0, y1) {
    const a0 = a - w / 2, a1 = a + w / 2;
    if (side === 'back') {
      b.box('camKoyu', a0, a1, y0, y1, V0 - .02, V0, { color: C.koyu });
      for (const [p0, p1, q0, q1] of [[a0 - .07, a0, y0 - .07, y1 + .07], [a1, a1 + .07, y0 - .07, y1 + .07], [a0, a1, y1, y1 + .07], [(a0 + a1) / 2 - .03, (a0 + a1) / 2 + .03, y0, y1]]) b.box('boya', p0, p1, q0, q1, V0 - .06, V0, { color: C.cerceve });
      b.box('mermer', a0 - .1, a1 + .1, y0 - .07, y0, V0 - .12, V0, { color: '#e6e0d2' });
    } else {
      const s = side === 'north' ? 1 : -1, face = side === 'north' ? U1 : U0;
      const X = (d0, d1) => s > 0 ? [face + d0, face + d1] : [face - d1, face - d0];
      b.box('camKoyu', ...X(0, .02), y0, y1, a0, a1, { color: C.koyu });
      for (const [p0, p1, q0, q1] of [[a0 - .07, a0, y0 - .07, y1 + .07], [a1, a1 + .07, y0 - .07, y1 + .07], [a0, a1, y1, y1 + .07], [(a0 + a1) / 2 - .03, (a0 + a1) / 2 + .03, y0, y1]]) b.box('boya', ...X(0, .06), q0, q1, p0, p1, { color: C.cerceve });
      b.box('mermer', ...X(0, .12), y0 - .07, y0, a0 - .1, a1 + .1, { color: '#e6e0d2' });
    }
  }
  function toWorld(u, v) { return [OX + CO * u + SI * v, OZ - SI * u + CO * v]; }

  b.build(group);
  const colliders = b.colliders, floors = b.floors;

  // ------------------------------------------------------------ hareketli parçalar: giriş kapısı ve daire kapısı
  const glassMat = mats.cam.mat, frameMat = new T.MeshStandardMaterial({ color: 0x2f3336, metalness: .4, roughness: .4 });
  const leaves = [0, 1].map(i => {
    const m = new T.Mesh(new T.BoxGeometry(.86, 2.3, .03), glassMat); m.position.set(i ? -.08 : -.96, F[0] + 1.17, .04);
    for (const [w, h, x, y] of [[.86, .06, 0, 1.12], [.86, .06, 0, -1.12], [.06, 2.3, -.4, 0], [.06, 2.3, .4, 0], [.04, .5, i ? -.3 : .3, 0]]) {
      const f = new T.Mesh(new T.BoxGeometry(w, h, .05), frameMat); f.position.set(x, y, 0); m.add(f);
    }
    m.userData.base = m.position.x; group.add(m); return m;
  });
  const hinge = new T.Group(); hinge.position.set(DOOR.u0, HOME, -10.875); group.add(hinge);
  const leafMat = new T.MeshStandardMaterial({ color: 0x7a5636, roughness: .55 });
  const leaf = new T.Mesh(new T.BoxGeometry(DOOR.u1 - DOOR.u0 - .02, 2.08, .05), leafMat);
  leaf.position.set((DOOR.u1 - DOOR.u0) / 2, 1.05, 0); leaf.castShadow = true; hinge.add(leaf);
  const knob = new T.Mesh(new T.SphereGeometry(.035, 10, 8), new T.MeshStandardMaterial({ color: 0xd8bf7e, metalness: .7, roughness: .3 }));
  knob.position.set(.36, -.05, -.05); leaf.add(knob);
  const sign = new T.Mesh(new T.PlaneGeometry(.26, .13), new T.MeshStandardMaterial({ map: plate('10', 'EVİM'), roughness: .5 }));
  sign.position.set(0, .45, -.03); sign.rotation.y = Math.PI; leaf.add(sign);
  for (const [w, h, x, y] of [[.06, 2.14, DOOR.u0 - .03, HOME + 1.07], [.06, 2.14, DOOR.u1 + .03, HOME + 1.07], [DOOR.u1 - DOOR.u0 + .12, .06, (DOOR.u0 + DOOR.u1) / 2, HOME + 2.11]]) {
    const f = new T.Mesh(new T.BoxGeometry(w, h, .3), new T.MeshStandardMaterial({ color: 0xefe9dc, roughness: .6 })); f.position.set(x, y, -10.875); group.add(f);
  }

  const light = new T.PointLight(0xfff0da, 0, 10, 1.5); scene.add(light);

  // ------------------------------------------------------------ hareket
  const local = (x, z) => { const dx = x - OX, dz = z - OZ; return [dx * CO - dz * SI, dx * SI + dz * CO]; };
  const zone = (x, z) => { const [u, v] = local(x, z); return u > -7.75 && u < 7.75 && v > -19.35 && v < 4.2; };
  const inBuilding = (u, v) => u > U0 && u < U1 && v > V0 && v < .1;
  let feet = null, wasIn = false, wasHome = false, lastRoom = '';

  function roomAt(u, v) {
    if (Math.abs(feet - HOME) > .4) return '';
    for (const [n, a, c, d, e] of ROOMS) if (u >= a && u <= c && v >= d && v <= e) return n;
    return '';
  }
  // Oyuncuyu (dx,dz) kadar yürüt; duvar, merdiven ve katlar burada çözülür.
  function move(player, dx, dz, eye, dt) {
    if (feet === null) feet = Math.max(g0, player.y - eye);
    const nx = player.x + dx, nz = player.z + dz;
    if (!zone(nx, nz)) {
      if (world.canWalk(nx, nz)) { player.x = nx; player.z = nz; feet = null; }
      return;
    }
    const [u, v] = local(nx, nz), p = { x: u, z: v };
    resolve(colliders, p, feet, .3);
    const h = groundAt(floors, p.x, p.z, feet, .55);
    if (h < feet - .9) return;                                         // boşluğa düşme yok
    const [wx, wz] = toWorld(p.x, p.z);
    if (!zone(wx, wz) && !world.canWalk(wx, wz)) return;
    player.x = wx; player.z = wz; feet = h;
    player.y = T.MathUtils.lerp(player.y, feet + eye, Math.min(1, dt * 12));
  }
  // 3. şahıs kamerası için: bu nokta (oyuncunun katında) boş mu?
  function clear(x, z) {
    const [u, v] = local(x, z), y = feet ?? g0;
    for (const c of colliders) {
      if (y + 1.7 <= c.y0 || y + .35 >= c.y1) continue;
      if (u > c.x0 - .12 && u < c.x1 + .12 && v > c.z0 - .12 && v < c.z1 + .12) return false;
    }
    return true;
  }

  const ent = { u: -.52, v: .1 };
  let tEnt = 0, tDoor = 0, visT = 0;
  function update(dt, camera, player, eye) {
    // görünürlük
    if ((visT -= dt) <= 0) { visT = .5; group.visible = !camera || Math.hypot(camera.position.x - OX, camera.position.z - OZ) < 420; }
    if ((rowT -= dt) <= 0) { rowT = 1; arrangeRow(); }
    goBtn.hidden = !canGo();
    const [u, v] = local(player.x, player.z);
    if (!zone(player.x, player.z)) feet = null;
    else if (feet === null) feet = Math.max(g0, player.y - eye);
    const y = feet ?? -99;
    // giriş kapısı: yaklaşınca iki yana kayar
    const nearEnt = Math.abs(u - ent.u) < 1.9 && Math.abs(v - ent.v) < 2.4 && Math.abs(y - F[0]) < 1.2;
    tEnt += ((nearEnt ? 1 : 0) - tEnt) * Math.min(1, dt * 5);
    leaves[0].position.x = leaves[0].userData.base - tEnt * .8; leaves[1].position.x = leaves[1].userData.base + tEnt * .8;
    // daire kapısı: yaklaşınca içeri açılır
    const nearDoor = Math.abs(u - (DOOR.u0 + DOOR.u1) / 2) < 1.6 && Math.abs(v + 10.875) < 2.2 && Math.abs(y - HOME) < 1;
    tDoor += ((nearDoor ? 1 : 0) - tDoor) * Math.min(1, dt * 4);
    hinge.rotation.y = -tDoor * 1.45;
    // ışık ve mesajlar
    const inside = feet !== null && inBuilding(u, v) && v < -.2;
    light.intensity = inside ? 9 : 0;
    if (inside) light.position.set(player.x, feet + 2.35, player.z);
    if (inside && !wasIn) toast('1705 Sk. No. 26 · Asansör yok. Evin en üst katta, merdivenden çıkınca sağdaki daire (10).');
    wasIn = inside;
    const room = inside ? roomAt(u, v) : '';
    const atHome = !!room;
    if (atHome && !wasHome) {
      const n = furnitureCount();
      toast(n ? `Evine hoş geldin! Evinde ${n} eşya yerleştirilmiş.` : 'Evine hoş geldin! Hol, salon, mutfak, tuvalet ve iki yatak odası. Telefondan (Tab) Ev Kataloğu’nu açıp eşya dizebilirsin.');
    }
    wasHome = atHome;
    if (room !== lastRoom) { lastRoom = room; roomEl.hidden = !room; }
    if (room) roomEl.textContent = `🏠 ${room} · Konfor %${comfortScore()}`;
  }
  // Test ve kısayol: k. katın sahanlığına ya da eve ışınla
  function teleport(player, k, eye) {
    const [x, z] = k === 'ev' ? toWorld(1.1, -7.5) : toWorld(-.6, -11.8);
    feet = k === 'ev' ? HOME : F[k] ?? F[0];
    wasIn = true; wasHome = k === 'ev';
    player.x = x; player.z = z; player.y = feet + eye;
  }

  // Test: yerel (u,v) adımlarla yürüt
  function walkLocal(player, du, dv, n, eye) {
    for (let i = 0; i < n; i++) { const dx = CO * du + SI * dv, dz = -SI * du + CO * dv; move(player, dx, dz, eye, .1); }
    const [u, v] = local(player.x, player.z); return { u: +u.toFixed(2), v: +v.toFixed(2), feet: feet === null ? null : +feet.toFixed(2) };
  }
  // Eşyalar (esyalar.js) için: yerel çerçeve, evin odaları, çarpışma kutuları ve yer kontrolü
  const furnRoot = new T.Group(); furnRoot.name = 'Ev eşyaları'; group.add(furnRoot);
  function roomOf(u, v) { for (const [n, a, c, d, e] of ROOMS) if (u >= a && u <= c && v >= d && v <= e) return n; return ''; }
  function fits(u0, u1, v0, v1, ignore = null, solidOnly = true) {
    const pts = [];
    for (let i = 0; i <= 2; i++) for (let j = 0; j <= 2; j++) pts.push([u0 + (u1 - u0) * i / 2, v0 + (v1 - v0) * j / 2]);
    if (!pts.every(([u, v]) => roomOf(u, v))) return false;
    for (const c of colliders) {
      if (c === ignore || (c.furniture && !solidOnly)) continue;
      if (c.y1 <= HOME + .05 || c.y0 >= HOME + 1.6) continue;
      if (u1 - .02 > c.x0 && u0 + .02 < c.x1 && v1 - .02 > c.z0 && v0 + .02 < c.z1) return false;
    }
    return true;
  }
  const api = {
    root: furnRoot, HOME, roomOf, fits, toWorld, local: (x, z) => local(x, z), angle: ANG,
    addBlock(c) { c.furniture = true; colliders.push(c); return c; },
    removeBlock(c) { const i = colliders.indexOf(c); if (i >= 0) colliders.splice(i, 1); },
    get atHome() { return !!lastRoom; }
  };
  return { furniture: api, zone, move, clear, update, teleport, walkLocal, get feet() { return feet; }, get inside() { return wasIn; },
    get state() { return { feet, inside: wasIn, room: lastRoom, colliders: colliders.length, floors: floors.length, door: +tDoor.toFixed(2), entrance: +tEnt.toFixed(2) }; } };
}
