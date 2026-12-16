import * as T from './vendor/three.module.min.js';
import { wallet, tl } from './cuzdan.js';
import { sfx } from './ses.js';

export const STAKE = 200; // kazanırsan +200 ₺, kaybedersen −200 ₺

// Alaybey istasyonunun arkasındaki basket sahası (OSM pitch, 1671 Sk. yanı) ve
// serbest atış düellosu: sen ve rakip 5'er atış, çok atan kazanır; eşitlikte uzatma.
//  Boşluk (rakibin yanında): düelloyu başlat
//  Boşluk basılı: güç dolup boşalır; bırakınca atarsın. Üstteki nişan çubuğu sağa sola kayar,
//  bırakma anı hem gücü hem nişanı belirler.  Esc: düellodan çekil.

// Saha çerçevesi: OSM köşeleri (4.6,-525.8) (-7.9,-516.1) (0.9,-505) (12.6,-514.7).
const C0 = [2.55, -515.4];
const U = (() => { const x = 11.7, z = -9.7, n = Math.hypot(x, z); return [x / n, z / n]; })();
const N = [-U[1], U[0]];              // +v sokak tarafı
const HL = 7.7, HW = 6.95;            // yarı uzunluk (u), yarı genişlik (v)
const RIM_Y = 3.05, RIM_R = .23, BALL_R = .12, G = 9.81;
const GATE = [-5.6, -4.2];            // sokak tarafındaki kapı aralığı (u)

export const P = (u, v) => [C0[0] + U[0] * u + N[0] * v, C0[1] + U[1] * u + N[1] * v];
function local(x, z) { const dx = x - C0[0], dz = z - C0[1]; return [dx * U[0] + dz * U[1], dx * N[0] + dz * N[1]]; }
const YAW_U = Math.atan2(U[0], U[1]);  // yerel +z -> +u

function courtTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 924;
  const g = c.getContext('2d'), sx = 1024 / (2 * HL), sy = 924 / (2 * HW);
  g.fillStyle = '#7b837e'; g.fillRect(0, 0, 1024, 924);
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '40,45,42' : '200,205,198'},${Math.random() * .08})`; g.fillRect(Math.random() * 1024, Math.random() * 924, 3, 3); }
  // Islak lekeler (Street View'daki gibi).
  for (const [x, y, r] of [[300, 600, 90], [620, 380, 70], [780, 700, 60]]) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(50,58,56,.35)'); q.addColorStop(1, 'rgba(50,58,56,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  g.strokeStyle = 'rgba(240,240,232,.85)'; g.lineWidth = 6;
  const X = u => (u + HL) * sx, Y = v => (HW - v) * sy;
  g.strokeRect(X(-HL + .3), Y(HW - .3), (2 * HL - .6) * sx, (2 * HW - .6) * sy);
  g.beginPath(); g.moveTo(X(0), Y(HW - .3)); g.lineTo(X(0), Y(-HW + .3)); g.stroke();
  g.beginPath(); g.arc(X(0), Y(0), 1.8 * sx, 0, 7); g.stroke();
  for (const s of [-1, 1]) {
    const base = s * (HL - .3), ft = s * 1.6;
    g.fillStyle = 'rgba(160,60,48,.55)';
    g.fillRect(Math.min(X(base), X(ft)), Y(2.45), Math.abs(X(base) - X(ft)), 4.9 * sy);
    g.strokeRect(Math.min(X(base), X(ft)), Y(2.45), Math.abs(X(base) - X(ft)), 4.9 * sy);
    g.beginPath(); g.arc(X(ft), Y(0), 1.8 * sx, 0, 7); g.stroke();
    g.beginPath(); g.ellipse(X(s * 6.1), Y(0), 6.3 * sx, 6.3 * sy, 0, s > 0 ? Math.PI * .5 : -Math.PI * .5, s > 0 ? Math.PI * 1.5 : Math.PI * .5); g.stroke();
  }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
function fenceTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'); g.strokeStyle = '#2c6b4a'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(0, 0); g.lineTo(64, 64); g.moveTo(64, 0); g.lineTo(0, 64); g.stroke();
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; return t;
}
function ballTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const g = c.getContext('2d'); g.fillStyle = '#d0632a'; g.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(90,30,10,${Math.random() * .15})`; g.fillRect(Math.random() * 256, Math.random() * 128, 2, 2); }
  g.strokeStyle = '#1b1310'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(0, 64); g.lineTo(256, 64); g.moveTo(64, 0); g.lineTo(64, 128); g.moveTo(192, 0); g.lineTo(192, 128); g.stroke();
  g.beginPath(); g.ellipse(128, 64, 40, 64, 0, 0, 7); g.stroke();
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}

export function addCourt(scene) {
  const group = new T.Group(); group.name = 'Alaybey basket sahası'; scene.add(group);
  const std = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .8, ...o });
  const box = (mat, u, y, v, w, h, d, yaw = YAW_U) => {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat); const [x, z] = P(u, v);
    m.position.set(x, y, z); m.rotation.y = yaw; m.castShadow = m.receiveShadow = true; group.add(m); return m;
  };
  const cyl = (mat, u, y, v, r, h) => { const m = new T.Mesh(new T.CylinderGeometry(r, r, h, 10), mat); const [x, z] = P(u, v); m.position.set(x, y, z); m.castShadow = true; group.add(m); return m; };
  // Zemin.
  const floor = new T.Mesh(new T.PlaneGeometry(2 * HL, 2 * HW), new T.MeshStandardMaterial({ map: courtTexture(), roughness: .9 }));
  floor.rotation.set(-Math.PI / 2, 0, 0, 'YXZ'); floor.rotation.y = Math.atan2(-U[1], U[0]);
  floor.position.set(C0[0], .06, C0[1]); floor.receiveShadow = true; group.add(floor);
  // Tuğla duvar + yeşil tel örgü + direkler.
  const brick = std(0x8a3e2e, { roughness: .95 }), green = std(0x1f5a3c, { roughness: .6, metalness: .3 });
  const mesh = new T.MeshStandardMaterial({ map: fenceTexture(), transparent: true, alphaTest: .4, side: T.DoubleSide, roughness: .6 });
  const sides = [[[-HL, -HW], [HL, -HW]], [[HL, -HW], [HL, HW]], [[HL, HW], [-HL, HW]], [[-HL, HW], [-HL, -HW]]];
  for (const [[ua, va], [ub, vb]] of sides) {
    const along = ua !== ub;
    // Sokak tarafında kapı aralığı bırak.
    const segs = along ? (va === HW ? [[ua, GATE[1]], [GATE[0], ub]] : [[ua, ub]]) : [[va, vb]];
    for (const [a, b] of segs) {
      const len = Math.abs(b - a), mu = along ? (a + b) / 2 : ua, mv = along ? va : (a + b) / 2;
      const yaw = along ? YAW_U + Math.PI / 2 : YAW_U;
      box(brick, mu, .33, mv, len + .2, .6, .22, yaw);
      const panel = new T.Mesh(new T.PlaneGeometry(len, 3), mesh.clone());
      panel.material.map = mesh.map.clone(); panel.material.map.needsUpdate = true; panel.material.map.repeat.set(len / .09, 3 / .09);
      const [x, z] = P(mu, mv); panel.position.set(x, 2.1, z); panel.rotation.y = yaw; group.add(panel);
      box(green, mu, 3.62, mv, len, .05, .05, yaw); box(green, mu, .62, mv, len, .05, .05, yaw);
      for (let k = 0; k <= Math.ceil(len / 2.6); k++) {
        const t = a + (b - a) * k / Math.ceil(len / 2.6);
        cyl(green, along ? t : ua, 1.85, along ? va : t, .035, 3.7);
      }
    }
  }
  // Potalar: direk, kol, şeffaf panya, turuncu çember ve file.
  const white = std(0xf2f2ee), orange = std(0xe0571d, { roughness: .4, metalness: .4 });
  const board = new T.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .55, roughness: .2 });
  const nets = [];
  for (const s of [-1, 1]) {
    cyl(std(0xc9ccc9, { metalness: .5 }), s * (HL - .25), 1.7, 0, .075, 3.4);
    box(std(0xc9ccc9, { metalness: .5 }), s * (HL - .75), 3.35, 0, .1, .1, 1.05);
    const b = box(board, s * (HL - 1.2), 3.45, 0, 1.8, 1.05, .04); b.castShadow = false;
    box(white, s * (HL - 1.2 - s * .03), 3.3, 0, .62, .48, .02).material = new T.MeshBasicMaterial({ color: 0xffffff, wireframe: true });
    const ring = new T.Mesh(new T.TorusGeometry(RIM_R, .012, 8, 28), orange); ring.rotation.x = Math.PI / 2;
    const [rx, rz] = P(s * (HL - 1.6), 0); ring.position.set(rx, RIM_Y, rz); group.add(ring);
    const pts = [];
    for (let i = 0; i < 14; i++) for (let k = 0; k < 3; k++) {
      const a0 = (i + k * .5) / 14 * Math.PI * 2, a1 = (i + .5 + k * .5) / 14 * Math.PI * 2;
      const r0 = RIM_R - k * .03, r1 = RIM_R - (k + 1) * .03, y0 = -k * .14, y1 = -(k + 1) * .14;
      pts.push(Math.cos(a0) * r0, y0, Math.sin(a0) * r0, Math.cos(a1) * r1, y1, Math.sin(a1) * r1);
      pts.push(Math.cos(a0 + Math.PI / 14 * 2) * r0, y0, Math.sin(a0 + Math.PI / 14 * 2) * r0, Math.cos(a1) * r1, y1, Math.sin(a1) * r1);
    }
    const ng = new T.BufferGeometry(); ng.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
    const net = new T.LineSegments(ng, new T.LineBasicMaterial({ color: 0xf4f4f0 }));
    net.position.set(rx, RIM_Y, rz); group.add(net); nets.push(net);
  }
  // Projektör direği (sokak tarafı).
  cyl(std(0x9a9e9c, { metalness: .5 }), -1.5, 4.5, HW + .6, .08, 9);
  box(std(0x2b2e30), -1.5, 9, HW + .2, .7, .35, .25);
  const blocked = (x, z) => {
    const [u, v] = local(x, z);
    if (Math.abs(u) > HL + .45 || Math.abs(v) > HW + .45) return false;
    const onU = Math.abs(Math.abs(u) - HL) < .32 && Math.abs(v) < HW + .32;
    const onV = Math.abs(Math.abs(v) - HW) < .32 && Math.abs(u) < HL + .32 && !(v > 0 && u > GATE[0] && u < GATE[1]);
    const pole = Math.abs(Math.abs(u) - (HL - .25)) < .3 && Math.abs(v) < .3;
    return onU || onV || pole;
  };
  // Rakip: kırmızı formalı, uzun boylu. Kalabalık sistemi çizer.
  const [rx0, rz0] = P(1.2, -2.6);
  const rival = { x: rx0, y: .06, z: rz0, yaw: Math.atan2(U[0], U[1]), baseYaw: Math.atan2(U[0], U[1]), stationary: true, waiting: true,
    phase: 0, height: 1.06, build: 1.04, model: 2, outfit: { shirt: 0xc8202e, pants: 0x1e1f24, shoe: 0xf2f2ee, pattern: 5 } };
  return { blocked, rival, nets, ballTexture };
}

// Sahil parklarındaki basketbol sahaları (Bostanlı Sahil ve Alaybey Sahil OSM pitch alanları).
export function addCoastalCourts(scene) {
  const specs = [
    { name: 'Bostanlı Sahil Basket Sahası', c0: [-1121.3, 154.15], dir: [24.0, 5.3], hl: 11.8, hw: 7.4, gate: [-2.0, 2.0] },
    { name: 'Alaybey Sahil Basket Sahası', c0: [515.0, -332.0], dir: [8.4, -71.7], hl: 12.2, hw: 7.2, gate: [-2.0, 2.0] },
  ];
  const colliders = [];
  const std = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .8, ...o });
  const floorTex = courtTexture(), fenceTex = fenceTexture(), bTex = ballTexture();
  const brick = std(0x8a3e2e, { roughness: .95 }), green = std(0x1f5a3c, { roughness: .6, metalness: .3 });
  const poleMat = std(0xc9ccc9, { metalness: .5 }), white = std(0xf2f2ee), orange = std(0xe0571d, { roughness: .4, metalness: .4 });
  const boardMat = new T.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .55, roughness: .2 });
  const fenceMat = new T.MeshStandardMaterial({ map: fenceTex, transparent: true, alphaTest: .4, side: T.DoubleSide, roughness: .6 });
  const wireMat = new T.MeshBasicMaterial({ color: 0xffffff, wireframe: true });

  for (const sp of specs) {
    const group = new T.Group(); group.name = sp.name; scene.add(group);
    const L = Math.hypot(sp.dir[0], sp.dir[1]) || 1;
    const u = [sp.dir[0] / L, sp.dir[1] / L], n = [-u[1], u[0]];
    const yawU = Math.atan2(u[0], u[1]);
    const pt = (uu, vv) => [sp.c0[0] + u[0] * uu + n[0] * vv, sp.c0[1] + u[1] * uu + n[1] * vv];
    const box = (mat, uu, y, vv, w, h, d, yaw = yawU) => {
      const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat); const [x, z] = pt(uu, vv);
      m.position.set(x, y, z); m.rotation.y = yaw; m.castShadow = m.receiveShadow = true; group.add(m); return m;
    };
    const cyl = (mat, uu, y, vv, r, h) => {
      const m = new T.Mesh(new T.CylinderGeometry(r, r, h, 10), mat); const [x, z] = pt(uu, vv);
      m.position.set(x, y, z); m.castShadow = true; group.add(m); return m;
    };
    const floor = new T.Mesh(new T.PlaneGeometry(2 * sp.hl, 2 * sp.hw), new T.MeshStandardMaterial({ map: floorTex, roughness: .9 }));
    floor.rotation.set(-Math.PI / 2, 0, 0, 'YXZ'); floor.rotation.y = Math.atan2(-u[1], u[0]);
    floor.position.set(sp.c0[0], .06, sp.c0[1]); floor.receiveShadow = true; group.add(floor);

    const sides = [[[-sp.hl, -sp.hw], [sp.hl, -sp.hw]], [[sp.hl, -sp.hw], [sp.hl, sp.hw]], [[sp.hl, sp.hw], [-sp.hl, sp.hw]], [[-sp.hl, sp.hw], [-sp.hl, -sp.hw]]];
    for (const [[ua, va], [ub, vb]] of sides) {
      const along = ua !== ub;
      const segs = along ? (va === sp.hw ? [[ua, sp.gate[1]], [sp.gate[0], ub]] : [[ua, ub]]) : [[va, vb]];
      for (const [a, b] of segs) {
        const len = Math.abs(b - a), mu = along ? (a + b) / 2 : ua, mv = along ? va : (a + b) / 2;
        const yaw = along ? yawU + Math.PI / 2 : yawU;
        box(brick, mu, .33, mv, len + .2, .6, .22, yaw);
        const fMat = fenceMat.clone(); fMat.map = fenceTex.clone(); fMat.map.needsUpdate = true; fMat.map.repeat.set(len / .09, 3 / .09);
        const panel = new T.Mesh(new T.PlaneGeometry(len, 3), fMat);
        const [x, z] = pt(mu, mv); panel.position.set(x, 2.1, z); panel.rotation.y = yaw; group.add(panel);
        box(green, mu, 3.62, mv, len, .05, .05, yaw); box(green, mu, .62, mv, len, .05, .05, yaw);
        for (let k = 0; k <= Math.ceil(len / 2.8); k++) {
          const t = a + (b - a) * k / Math.ceil(len / 2.8);
          cyl(green, along ? t : ua, 1.85, along ? va : t, .035, 3.7);
        }
      }
    }
    for (const s of [-1, 1]) {
      cyl(poleMat, s * (sp.hl - .35), 1.7, 0, .075, 3.4);
      box(poleMat, s * (sp.hl - .85), 3.35, 0, .1, .1, 1.05);
      const b = box(boardMat, s * (sp.hl - 1.3), 3.45, 0, 1.8, 1.05, .04); b.castShadow = false;
      box(white, s * (sp.hl - 1.3 - s * .03), 3.3, 0, .62, .48, .02).material = wireMat;
      const ring = new T.Mesh(new T.TorusGeometry(RIM_R, .012, 8, 24), orange); ring.rotation.x = Math.PI / 2;
      const [rx, rz] = pt(s * (sp.hl - 1.7), 0); ring.position.set(rx, RIM_Y, rz); group.add(ring);
    }
    // Projektör direği ve saha içi basketbol topu
    cyl(std(0x9a9e9c, { metalness: .5 }), -1.5, 4.5, sp.hw + .6, .08, 9);
    box(std(0x2b2e30), -1.5, 9, sp.hw + .2, .7, .35, .25);
    const ball = new T.Mesh(new T.SphereGeometry(BALL_R, 16, 12), new T.MeshStandardMaterial({ map: bTex, roughness: .7 }));
    const [bx, bz] = pt(2.2, 1.4); ball.position.set(bx, .06 + BALL_R, bz); ball.castShadow = true; group.add(ball);

    colliders.push({ c0: sp.c0, u, n, hl: sp.hl, hw: sp.hw, gate: sp.gate });
  }

  return {
    blocked(x, z) {
      for (const c of colliders) {
        const dx = x - c.c0[0], dz = z - c.c0[1];
        const uu = dx * c.u[0] + dz * c.u[1], vv = dx * c.n[0] + dz * c.n[1];
        if (Math.abs(uu) > c.hl + .45 || Math.abs(vv) > c.hw + .45) continue;
        const onU = Math.abs(Math.abs(uu) - c.hl) < .32 && Math.abs(vv) < c.hw + .32;
        const onV = Math.abs(Math.abs(vv) - c.hw) < .32 && Math.abs(uu) < c.hl + .32 && !(vv > 0 && uu > c.gate[0] && uu < c.gate[1]);
        const pole = Math.abs(Math.abs(uu) - (c.hl - .35)) < .3 && Math.abs(vv) < .3;
        if (onU || onV || pole) return true;
      }
      return false;
    }
  };
}

// ---------------------------------------------------------------- düello
function el(tag, cls, parent, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; parent?.appendChild(e); return e; }

export function createFreeThrow({ scene, camera, court, getPlayer, setPose, toast, isActive, onWin = () => {} }) {
  const ui = el('div', 'bb-ui', document.body);
  const prompt = el('div', 'bb-prompt', ui); prompt.hidden = true;
  const board = el('div', 'bb-board', ui); board.hidden = true;
  const aim = el('div', 'bb-aim', ui); aim.hidden = true;
  const aimBar = el('div', 'bb-aimbar', aim), aimMark = el('i', null, aimBar); el('b', null, aimBar);
  const powBar = el('div', 'bb-pow', aim), powFill = el('i', null, powBar); el('b', null, powBar);
  el('p', null, aim, 'İmleç ortadayken Boşluk’a bas (nişan) · güç yeşilde iken bırak (at)');
  const banner = el('div', 'bb-banner', ui); banner.hidden = true;

  const ball = new T.Mesh(new T.SphereGeometry(BALL_R, 20, 14), new T.MeshStandardMaterial({ map: court.ballTexture(), roughness: .7 }));
  ball.castShadow = true; ball.visible = false; scene.add(ball);
  const S = 1; // potası: +u ucundaki
  const rim = new T.Vector3(...(() => { const [x, z] = P(S * (HL - 1.6), 0); return [x, RIM_Y, z]; })());
  const fwd = new T.Vector3(U[0] * S, 0, U[1] * S), side = new T.Vector3(N[0], 0, N[1]);
  const ftSpot = P(S * (HL - 1.6) - S * 4.2, 0);
  const watchSpot = P(S * (HL - 1.6) - S * 4.6, 2.6), restSpot = P(1.2, -2.6);
  const yawTo = (x, z) => Math.atan2(-(rim.x - x), -(rim.z - z));

  let locked = 0, state = 'idle', t = 0, wait = 0, round = 0, turn = 'me', score = { me: [], rival: [] }, charge = 0, holding = false, sudden = false;
  const vel = new T.Vector3(), tmp = new T.Vector3();
  let flight = null;

  function renderBoard() {
    board.hidden = false; board.innerHTML = '';
    const row = (name, arr) => {
      const r = el('div', 'bb-row', board); el('span', 'bb-name', r, name);
      const dots = el('span', 'bb-dots', r);
      const n = Math.max(5, score.me.length, score.rival.length);
      for (let i = 0; i < n; i++) el('i', arr[i] == null ? '' : arr[i] ? 'in' : 'out', dots);
      el('strong', null, r, String(arr.filter(Boolean).length));
    };
    row('Sen', score.me); row('Rakip', score.rival);
    el('small', null, board, sudden ? 'Uzatma — ilk fark kazanır' : `Atış ${Math.min(5, round + 1)} / 5`);
  }
  function show(text, kind = '') { banner.textContent = text; banner.className = 'bb-banner ' + kind; banner.hidden = false; }
  function start() {
    if (!wallet.can(STAKE)) { toast(`Düello ${tl(STAKE)} üzerine oynanıyor; cüzdanında ${tl(wallet.balance)} var. Balık satarak para kazanabilirsin.`); return false; }
    state = 'intro'; wait = 1.6; round = 0; turn = 'me'; score = { me: [], rival: [] }; sudden = false;
    show(`Serbest atış düellosu! 5'er atış, ortada ${tl(STAKE)} — sen başla.`); renderBoard();
    court.rival.x = watchSpot[0]; court.rival.z = watchSpot[1]; court.rival.yaw = Math.atan2(rim.x - court.rival.x, rim.z - court.rival.z);
    stand('me');
    return true;
  }
  function stand(who) {
    if (who === 'me') {
      setPose(ftSpot[0], ftSpot[1], yawTo(ftSpot[0], ftSpot[1]), .27);
      court.rival.x = watchSpot[0]; court.rival.z = watchSpot[1];
    } else {
      court.rival.x = ftSpot[0]; court.rival.z = ftSpot[1];
      const [wx, wz] = P(S * (HL - 1.6) - S * 6.2, -2.2);
      setPose(wx, wz, yawTo(wx, wz) + .25, .16);
    }
    court.rival.yaw = Math.atan2(rim.x - court.rival.x, rim.z - court.rival.z);
  }
  function finish(text) {
    state = 'over'; wait = 4.5; aim.hidden = true; ball.visible = false;
    const a = score.me.filter(Boolean).length, b = score.rival.filter(Boolean).length;
    // Çekilmek de kayıp sayılır.
    const won = !text && a > b;
    if (won) { wallet.add(STAKE, 'basket'); sfx.coin(); onWin(); }
    else { wallet.add(-Math.min(STAKE, wallet.balance), 'basket'); sfx.lose(); }
    show((text || (won ? `Kazandın! ${a} – ${b}` : `Rakip kazandı. ${a} – ${b}`)) + (won ? `  +${tl(STAKE)}` : `  −${tl(STAKE)}`), won ? 'win' : 'lose');
  }
  // Atış sonucu: hatalar (m) çember düzleminde nereye düştüğünü belirler.
  function judge(lat, dist) {
    const d = Math.hypot(lat, dist);
    if (d < .1) return { made: true, kind: 'swish', text: 'Fileyi bile titretmedi!' };
    if (d < .22) return Math.random() < 1 - (d - .1) / .12 * .85 ? { made: true, kind: 'rimIn', text: 'Çemberde dans etti… girdi!' } : { made: false, kind: 'rimOut', text: 'Çemberden döndü!' };
    if (dist > .22 && dist < .7 && Math.abs(lat) < .32) return Math.random() < .3 ? { made: true, kind: 'board', text: 'Tahtadan girdi!' } : { made: false, kind: 'boardOut', text: 'Tahtaya çarpıp sekti.' };
    return { made: false, kind: 'miss', text: dist < -.5 ? 'Kısa kaldı!' : Math.abs(lat) > .5 ? 'Yandan geçti!' : 'Air ball!' };
  }
  function launch(from, lat, dist, who) {
    const res = judge(lat, dist);
    const target = rim.clone().addScaledVector(side, lat).addScaledVector(fwd, res.kind === 'board' || res.kind === 'boardOut' ? .42 : dist);
    if (res.kind === 'board' || res.kind === 'boardOut') target.y = RIM_Y + .35;
    const apex = RIM_Y + 1.15 + Math.random() * .2;
    const vy = Math.sqrt(2 * G * (apex - from.y));
    const tFall = Math.sqrt(2 * (apex - target.y) / G), tf = vy / G + tFall;
    vel.set((target.x - from.x) / tf, vy, (target.z - from.z) / tf);
    ball.position.copy(from); ball.visible = true;
    flight = { res, who, t: 0, tf, target, phase: 'air', done: 0 };
    state = 'flight';
  }
  function settle() {
    const f = flight; score[f.who].push(f.res.made);
    show((f.who === 'me' ? '' : 'Rakip: ') + (f.res.made ? 'Sayı! ' : '') + f.res.text, f.res.made ? 'ok' : 'no');
    renderBoard();
    state = 'between'; wait = 1.8;
  }
  function next() {
    const a = score.me.filter(Boolean).length, b = score.rival.filter(Boolean).length;
    if (turn === 'me') { turn = 'rival'; stand('rival'); state = 'rivalPrep'; wait = 1.3; banner.hidden = true; return; }
    round++; turn = 'me';
    // 5 atıştan sonra ya da kalan atışlar farkı kapatamazsa bitir.
    const left = 5 - round;
    let tied = false;
    if (!sudden && (round >= 5 || a > b + left || b > a + left)) {
      if (a === b) { sudden = tied = true; show('Berabere! Uzatma: ilk fark kazanır.'); }
      else return finish();
    } else if (sudden && a !== b) return finish();
    stand('me'); state = 'aim'; charge = 0; renderBoard(); aim.hidden = false;
    if (!tied) banner.hidden = true;
  }

  const ideal = .74;
  function release() {
    if (state !== 'aim' || !holding) return;
    holding = false; aim.hidden = true;
    const p = getPlayer();
    const lat = locked * .45 + (Math.random() - .5) * .04, dist = (charge - ideal) * 2.2 + (Math.random() - .5) * .04;
    tmp.set(p.x, p.y - .2, p.z).addScaledVector(fwd, .4);
    launch(tmp.clone(), lat, dist, 'me');
  }
  function rivalShoot() {
    const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) * .26;
    const from = new T.Vector3(court.rival.x, 2.15, court.rival.z).addScaledVector(fwd, .3);
    launch(from, gauss(), gauss(), 'rival');
  }

  window.addEventListener('keydown', e => {
    if (!isActive()) return;
    if (state !== 'idle' && e.code === 'Escape') { finish('Düellodan çekildin.'); e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (e.code !== 'Space') return;
    if (state === 'idle') {
      const p = getPlayer();
      if (Math.hypot(p.x - court.rival.x, p.z - court.rival.z) < 2.6 && !e.repeat) { start(); e.preventDefault(); e.stopImmediatePropagation(); }
      return;
    }
    e.preventDefault(); e.stopImmediatePropagation();
    if (state === 'aim' && !holding && !e.repeat) { holding = true; charge = 0; locked = Math.sin(t * 1.5 + round); aim.classList.add('charging'); }
  }, true);
  window.addEventListener('keyup', e => { if (e.code === 'Space' && holding) { aim.classList.remove('charging'); release(); } }, true);
  aim.addEventListener('pointerdown', e => { if (state === 'aim') { holding = true; charge = 0; locked = Math.sin(t * 1.5 + round); aim.classList.add('charging'); e.preventDefault(); } });
  window.addEventListener('pointerup', () => { if (holding) { aim.classList.remove('charging'); release(); } });

  let chargeT = 0;
  function update(dt) {
    t += dt;
    const active = isActive();
    ui.hidden = !active;
    if (!active) return;
    const p = getPlayer();
    // Başlatma ipucu.
    prompt.hidden = !(state === 'idle' && Math.hypot(p.x - court.rival.x, p.z - court.rival.z) < 2.6);
    prompt.textContent = `Boşluk: rakibe meydan oku — 5'er serbest atış, ${tl(STAKE)} ortada`;
    if (state === 'idle') { ball.visible = false; return; }
    if (state === 'intro' || state === 'between' || state === 'rivalPrep' || state === 'over') {
      wait -= dt;
      if (wait <= 0) {
        if (state === 'intro') { state = 'aim'; banner.hidden = true; aim.hidden = false; charge = 0; }
        else if (state === 'between') next();
        else if (state === 'rivalPrep') rivalShoot();
        else { state = 'idle'; banner.hidden = true; board.hidden = true; court.rival.x = restSpot[0]; court.rival.z = restSpot[1]; court.rival.yaw = court.rival.baseYaw; }
      }
    }
    if (state === 'aim') {
      // Elde top; nişan imleci sağa sola, güç basılıyken dolup boşalır.
      tmp.set(.12, -.34, -.8).applyQuaternion(camera.quaternion);
      ball.visible = true; ball.position.copy(camera.position).add(tmp);
      // Basınca nişan kilitlenir; basılı tutarken güç dolup boşalır.
      const mark = holding ? locked : Math.sin(t * 1.5 + round);
      aimMark.style.left = (50 + mark * 50) + '%';
      if (holding) { chargeT += dt; charge = 1 - Math.abs(((chargeT / 1.1) % 2) - 1); } else chargeT = 0;
      powFill.style.height = (charge * 100) + '%';
    }
    if (state === 'flight') {
      const f = flight;
      f.t += dt;
      vel.y -= G * dt; ball.position.addScaledVector(vel, dt);
      ball.rotation.x -= dt * 8;
      if (f.phase === 'air' && f.t >= f.tf) {
        ball.position.copy(f.target); f.phase = 'after'; f.done = 0;
        const out = tmp.copy(ball.position).sub(rim).setY(0);
        const len = out.length() || 1; out.divideScalar(len);
        const k = f.res.kind;
        if (k === 'swish') { sfx.swish(); f.net = true; }
        else if (k === 'rimIn' || k === 'rimOut') sfx.rim(k === 'rimOut' ? 1 : .7);
        else if (k === 'board' || k === 'boardOut') sfx.board();
        if (f.res.made) {
          // Çemberin içinden aşağı: file sallanır.
          if (f.res.kind === 'rimIn') { vel.set(-out.x * .6, 1.4, -out.z * .6); f.phase = 'hop'; }
          else if (f.res.kind === 'board') vel.set(-fwd.x * 1.6, .4, -fwd.z * 1.6);
          else vel.set(0, -2.5, 0);
        } else if (f.res.kind === 'rimOut') vel.set(out.x * 2.2 - fwd.x * .6, 2.2, out.z * 2.2 - fwd.z * .6);
        else if (f.res.kind === 'boardOut') vel.set(-fwd.x * 2.5, .5, -fwd.z * 2.5);
      }
      if (f.phase === 'hop' && vel.y < 0 && ball.position.y < RIM_Y + .05) {
        ball.position.set(rim.x, RIM_Y, rim.z); vel.set(0, -2.2, 0); f.phase = 'after';
        sfx.rim(.35);
      }
      if (f.phase === 'after') {
        f.done += dt;
        if (f.res.made && ball.position.y < RIM_Y && ball.position.y > RIM_Y - .5) {
          ball.position.x += (rim.x - ball.position.x) * Math.min(1, dt * 12); ball.position.z += (rim.z - ball.position.z) * Math.min(1, dt * 12);
          const net = court.nets[1]; net.scale.set(.85, 1.25, .85);
          if (!f.net) { sfx.swish(.8); f.net = true; }
        }
      }
      for (const net of court.nets) net.scale.lerp(tmp.set(1, 1, 1), Math.min(1, dt * 4));
      if (ball.position.y < BALL_R + .06) { if (vel.y < -.8) sfx.bounce(Math.min(1, -vel.y / 6)); ball.position.y = BALL_R + .06; vel.y = Math.abs(vel.y) * .58; vel.x *= .8; vel.z *= .8; }
      if (f.phase !== 'air' && f.done > 1.6) settle();
      if (f.t > 6) settle();
    }
    if (state === 'between' || state === 'rivalPrep') {
      vel.y -= G * dt; ball.position.addScaledVector(vel, dt);
      if (ball.position.y < BALL_R + .06) { if (vel.y < -.8) sfx.bounce(Math.min(1, -vel.y / 6)); ball.position.y = BALL_R + .06; vel.y = Math.abs(vel.y) * .55; vel.multiplyScalar(.9); }
    }
  }
  return {
    update,
    get busy() { return state !== 'idle'; },
    get state() { return state; },
    _test: { start, finish, get score() { return score; }, release: (m = 0) => { holding = true; locked = m; release(); }, set charge(v) { charge = v; } }
  };
}
