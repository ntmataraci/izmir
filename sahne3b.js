import * as T from './vendor/three.module.min.js';
import { clone as cloneSkinned } from './vendor/SkeletonUtils.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';
import { dress } from './kiyafet.js';
import { makeRun } from './oyuncu-karakter.js';

// 3B olay sahnelerinin yapı taşları: iskeletli oyuncular (Actor), küçük eşyalar ve iki mekân
// (sahil yürüyüş yolu, çarşı sokağı). Eksen düzeni: +x yol boyunca, −z deniz, +z şehir.
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const clamp = T.MathUtils.clamp, lerp = T.MathUtils.lerp;
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const cache = new Map();
export const mat = (color, o = {}) => {
  const k = color + JSON.stringify(o);
  if (!cache.has(k)) cache.set(k, new T.MeshStandardMaterial({ color, roughness: .78, ...o }));
  return cache.get(k);
};
export const glow = (color, k = 2) => mat(color, { emissive: color, emissiveIntensity: k });
const GEO = {
  box: new T.BoxGeometry(), ball: new T.SphereGeometry(1, 20, 14), cyl: new T.CylinderGeometry(1, 1, 1, 20), cone: new T.ConeGeometry(1, 1, 16)
};
export function part(parent, geo, m, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) {
  const o = new T.Mesh(typeof geo === 'string' ? GEO[geo] : geo, typeof m === 'number' ? mat(m) : m);
  o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(rx, ry, rz);
  o.castShadow = o.receiveShadow = true; parent.add(o); return o;
}
export const torus = (r, t, seg = 26, arc = Math.PI * 2) => new T.TorusGeometry(r, t, 10, seg, arc);

// ------------------------------------------------------------------ yazı levhası
export function board(text, { w = 512, h = 160, bg = '#14523c', fg = '#fff6dc', font = 84 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(9, 9, w - 18, h - 18);
  g.fillStyle = fg; g.font = `800 ${font}px "Segoe UI",Arial,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 5);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  return new T.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: .3, roughness: .6 });
}

// ------------------------------------------------------------------ oyuncu
// Yürüme/koşma klipleri mikserden gelir; yumruk, tekme, kalp masajı gibi pozlar kemikleri
// istenen yöne çevirerek (aim) üstüne bindirilir. Yönler oyuncunun kendi ekseninde: +z ön, +x sol.
const runs = new WeakMap(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), q3 = new T.Quaternion(), dirV = V(), curV = V();
const eul = new T.Euler();
export class Actor {
  constructor(scene, asset, look, { scale = 1 } = {}) {
    this.root = cloneSkinned(asset.template); this.holder = new T.Group(); this.tilt = new T.Group();
    this.holder.add(this.tilt); this.tilt.add(this.root); this.holder.scale.setScalar(scale); scene.add(this.holder);
    if (this.root.getObjectByName('Outfit_original')) { const d = dress(this.root, asset.model ?? 3); if (look) d(look); }
    this.root.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } });
    if (!runs.has(asset.walk)) runs.set(asset.walk, makeRun(asset.walk));
    this.mixer = new T.AnimationMixer(this.root);
    this.acts = { idle: this.mixer.clipAction(asset.idle), walk: this.mixer.clipAction(asset.walk), run: this.mixer.clipAction(runs.get(asset.walk)) };
    this.w = { idle: 1, walk: 0, run: 0 }; this.natural = asset.stride / asset.walk.duration;
    for (const k in this.acts) { this.acts[k].play(); this.acts[k].setEffectiveWeight(this.w[k]); this.acts[k].time = Math.random() * this.acts[k].getClip().duration; }
    this.bones = {}; this.root.traverse(o => { if (o.isBone) this.bones[o.name.replace('mixamorig', '')] = o; });
    this.speed = 0; this.poses = {}; this.k = {}; this.yaw = 0; this.mixer.update(0);
    this.hipY = this.bones.Hips.position.y;
  }
  at(x, y, z, yaw) { this.holder.position.set(x, y, z); if (yaw != null) this.yaw = this.holder.rotation.y = yaw; return this; }
  // Eşyayı kemiğe tak: konum oyuncunun kendi ekseninde (ayak 0, boy ~1.75), kemiğe göre kaydırılmış.
  wear(bone, mesh, dx = 0, dy = 0, dz = 0) {
    const b = this.bones[bone]; if (!b) return mesh;
    this.holder.updateWorldMatrix(true, true);
    const p = this.holder.worldToLocal(b.getWorldPosition(V())).add(V(dx, dy, dz));
    this.holder.add(mesh); mesh.position.copy(p); this.holder.updateWorldMatrix(true, true); b.attach(mesh); return mesh;
  }
  aim(name, child, x, y, z, k = 1) {
    const j = this.bones[name], c = this.bones[child]; if (!j || !c || k <= .001) return;
    this.tilt.getWorldQuaternion(q1); j.parent.getWorldQuaternion(q2).invert();
    dirV.set(x, y, z).normalize().applyQuaternion(q1).applyQuaternion(q2);
    curV.copy(c.position).normalize().applyQuaternion(j.quaternion);
    q3.setFromUnitVectors(curV, dirV); if (k < 1) q3.slerp(q1.identity(), 1 - k);
    j.quaternion.premultiply(q3);
  }
  arm(side, ax, ay, az, fx, fy, fz, k = 1) { const s = side === 'Left' ? 1 : -1; this.aim(side + 'Arm', side + 'ForeArm', ax * s, ay, az, k); this.aim(side + 'ForeArm', side + 'Hand', fx * s, fy, fz, k); }
  leg(side, ax, ay, az, fx, fy, fz, k = 1) { const s = side === 'Left' ? 1 : -1; this.aim(side + 'UpLeg', side + 'Leg', ax * s, ay, az, k); this.aim(side + 'Leg', side + 'Foot', fx * s, fy, fz, k); }
  bend(name, x = 0, y = 0, z = 0) { // açılar karakterin ekseninde: +x öne eğilir, +y sola döner
    const b = this.bones[name]; if (!b) return;
    this.tilt.getWorldQuaternion(q1); b.parent.getWorldQuaternion(q2).invert().multiply(q1);
    b.quaternion.premultiply(q3.setFromEuler(eul.set(x, y, z)).premultiply(q2).multiply(q2.invert()));
  }
  // Koşu döngüsü: uyluk ve diz açıları adım evresinden, kollar çapraz ve dirsekten bükük.
  sprint(dt, sp, k) {
    this.ph = ((this.ph ?? Math.random() * 6) + dt * sp / 2.9 * Math.PI * 2) % (Math.PI * 2);
    drop(this, .06 + .045 * Math.cos(this.ph * 2 + .5), k); this.bend('Spine', .1 * k, .13 * Math.cos(this.ph) * k);
    for (const [side, f] of [['Left', this.ph], ['Right', this.ph + Math.PI]]) {
      const th = .24 + .72 * Math.cos(f), kn = .22 + 1.7 * Math.max(0, -Math.sin(f + .35)) ** 1.15, sh = th - kn, ar = -.22 - .78 * Math.cos(f), fo = ar + 1.65;
      this.leg(side, .04, -Math.cos(th), Math.sin(th), .02, -Math.cos(sh), Math.sin(sh), k); this.arm(side, .22, -Math.cos(ar), Math.sin(ar), -.18, -Math.cos(fo), Math.sin(fo), k);
    }
  }
  // want: {poz: 0..1}. Her poz yumuşak geçer; hız: saniyedeki yaklaşma katsayısı.
  update(dt, want = {}, rate = 14) {
    const sp = Math.abs(this.speed), run = sp > 3.4, walk = sp > .3 && !run;
    for (const [n, on] of [['idle', !run && !walk], ['walk', walk], ['run', run]]) { this.w[n] = damp(this.w[n], on ? 1 : 0, 9, dt); this.acts[n].setEffectiveWeight(this.w[n]); }
    this.acts.walk.timeScale = clamp(sp / this.natural, .5, 2.2) * (this.speed < 0 ? -1 : 1);
    this.acts.run.timeScale = clamp(sp / (this.natural * 1.9), .85, 2.6);
    this.mixer.update(dt);
    for (const n of new Set([...Object.keys(this.k), ...Object.keys(want)])) this.k[n] = damp(this.k[n] || 0, want[n] || 0, rate, dt);
    this.tilt.position.set(0, 0, 0); this.tilt.rotation.set(run ? .12 : 0, 0, 0);
    this.holder.updateWorldMatrix(true, true);
    if (this.w.run > .02) this.sprint(dt, sp, this.w.run);
    for (const n in this.k) if (this.k[n] > .004) POSES[n]?.(this, this.k[n]);
    this.holder.rotation.y += Math.atan2(Math.sin(this.yaw - this.holder.rotation.y), Math.cos(this.yaw - this.holder.rotation.y)) * (1 - Math.exp(-12 * dt));
  }
}
const drop = (a, d, k) => { a.bones.Hips.position.y -= d * k; a.bones.Hips.updateWorldMatrix(true, false); };
export const POSES = {
  guard(a, k) { a.bend('Spine', .12 * k); a.arm('Left', .3, -.72, .62, -.35, .75, .62, k); a.arm('Right', .3, -.78, .5, -.3, .82, .5, k); drop(a, .05, k); a.leg('Left', .12, -1, .38, .02, -1, -.2, k); a.leg('Right', .2, -1, -.22, .06, -1, -.42, k); },
  punch(a, k) { a.bend('Spine1', .06 * k, .5 * k); a.arm('Right', .05, .02, 1, -.08, .04, 1, k); },
  jab(a, k) { a.bend('Spine1', .06 * k, -.4 * k); a.arm('Left', .05, .03, 1, -.06, .05, 1, k); },
  kick(a, k) { a.tilt.rotation.x -= .24 * k; a.holder.updateWorldMatrix(true, true); a.leg('Right', .04, .12, 1, .02, .1, 1, k); a.leg('Left', .02, -1, -.02, .02, -1, -.12, k); a.arm('Left', .8, -.45, .1, .5, -.1, .7, k * .8); a.arm('Right', .8, -.5, -.3, .6, -.5, .3, k * .8); },
  wind(a, k) { a.bend('Spine1', -.05 * k, -.45 * k); a.arm('Right', .55, -.25, -.85, .1, .55, .8, k); },
  block(a, k) { a.bend('Spine', .2 * k); a.arm('Left', .12, -.35, .9, -.35, .92, .15, k); a.arm('Right', .12, -.3, .95, -.32, .93, .1, k); a.bend('Head', .25 * k); },
  hurt(a, k) { a.tilt.rotation.x -= .22 * k; a.bend('Spine1', -.3 * k, .2 * k); a.bend('Head', -.35 * k); a.arm('Left', .75, -.5, .3, .5, -.2, .8, k * .7); a.arm('Right', .75, -.5, .2, .5, -.2, .8, k * .7); },
  // Sırtüstü düşüş: ayak ucundan devrilir, sonunda yere serilir.
  ko(a, k) { const e = k * k * (3 - 2 * k); a.tilt.rotation.x = -Math.PI / 2 * e; a.tilt.position.set(0, .13 * e, .2 * e); a.holder.updateWorldMatrix(true, true); a.arm('Left', .95, -.3, .1, .7, .55, .1, k); a.arm('Right', .95, -.1, .1, .8, -.4, .15, k); a.leg('Left', .22, -1, .22, .1, -1, -.3, k); a.leg('Right', .16, -1, .02, .05, -1, 0, k); },
  crouch(a, k) { drop(a, .42, k); a.bend('Spine', .5 * k); a.bend('Spine1', .28 * k); a.leg('Left', .1, -.55, .85, .02, -.75, -.68, k); a.leg('Right', .1, -.6, .55, .02, -.45, -.9, k); a.bend('Head', -.45 * k); },
  jump(a, k) { a.leg('Left', .08, -.35, .95, .02, -.55, -.85, k); a.leg('Right', .08, -.8, .2, .02, -.25, -1, k); a.arm('Left', .5, -.1, .85, .1, .7, .6, k * .8); a.arm('Right', .5, -.3, -.75, .3, -.2, .5, k * .8); },
  kneel(a, k) { drop(a, .47, k); a.leg('Left', .16, -1, .14, .02, -.12, -1, k); a.leg('Right', .16, -1, .14, .02, -.12, -1, k); },
  press(a, k) { a.bend('Spine', .5 * k); a.bend('Spine1', .32 * k); a.arm('Left', -.2, -1, .2, -.34, -1, .16, k); a.arm('Right', -.2, -1, .2, -.34, -1, .16, k); },
  lean(a, k) { a.bend('Spine', .5 * k); a.bend('Spine1', .4 * k); a.bend('Neck', .2 * k); },
  phone(a, k) { a.arm('Right', .3, -.85, .35, -.15, .95, .25, k); },
  carry(a, k) { a.arm('Left', .28, -.86, .32, -.12, .1, 1, k); a.arm('Right', .28, -.86, .32, -.12, .1, 1, k); },
  cry(a, k) { a.bend('Head', .4 * k); a.bend('Spine1', .15 * k); a.arm('Left', .2, -.62, .7, -.42, .88, .12, k); a.arm('Right', .2, -.62, .7, -.42, .88, .12, k); },
  cheer(a, k) { a.arm('Left', .5, .85, .1, .1, 1, .1, k); a.arm('Right', .5, .85, .1, .1, 1, .1, k); },
  point(a, k) { a.arm('Right', .4, -.05, .9, .1, .1, 1, k); },
  map(a, k) { a.arm('Left', .2, -.85, .42, -.35, .32, .85, k); a.arm('Right', .2, -.85, .42, -.35, .32, .85, k); a.bend('Head', .22 * k); },
  guitar(a, k) { a.arm('Left', .6, -.75, .25, .25, .3, .8, k); a.arm('Right', .42, -.9, .02, -.72, -.05, .62, k); a.bend('Head', .16 * k, .22 * k); },
  chop(a, k) { a.arm('Right', .22, -.8, .5, -.1, -.35, .9, k); a.arm('Left', .3, -.85, .35, -.4, -.15, .9, k); a.bend('Head', .3 * k); a.bend('Spine1', .12 * k); },
  hips(a, k) { a.arm('Left', .75, -.75, -.15, -.75, -.35, .35, k); a.arm('Right', .75, -.75, -.15, -.75, -.35, .35, k); }
};
// Kıyafetler
export const KIT = {
  ksk: { shirt: 0xb8202a, stripe: 0x0f7a3d, pants: 0x20302a, shoe: 0xe8e4da, pattern: 4 },
  goz: { shirt: 0xf0be18, stripe: 0xb81f28, pants: 0x1d1f26, shoe: 0x2a2a2a, pattern: 4 },
  thug: { shirt: 0x23262c, pants: 0x30353f, shoe: 0x191919, pattern: 5 }, chef: { shirt: 0xf3f1ea, pants: 0x2b2c30, shoe: 0x262423, pattern: 5 }
};
export const PERSON = { emma: 0, carlos: 1, andre: 2, hannah: 3, leo: 4, priya: 5 };

// ------------------------------------------------------------------ giyilen / taşınan eşyalar
export const props = {
  hat(color, brim = .17) { const g = new T.Group(), m = mat(color, { roughness: .9 }); part(g, 'cyl', m, 0, 0, 0, brim, .012, brim); part(g, 'cyl', m, 0, .045, 0, .098, .09, .108); part(g, 'cyl', 0x2b2622, 0, .014, 0, .101, .022, .111); return g; },
  cap(color) { const g = new T.Group(), m = mat(color, { roughness: .9 }); part(g, new T.SphereGeometry(1, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), m, 0, 0, 0, .102, .088, .116); part(g, 'cyl', m, 0, .008, .1, .078, .01, .085); return g; },
  glasses() { const g = new T.Group(), m = mat(0x121212, { roughness: .3 }), l = mat(0x26333a, { roughness: .08, metalness: .4 }); for (const s of [-1, 1]) { part(g, torus(.024, .0035, 18), m, s * .032, 0, 0); part(g, 'cyl', l, s * .032, 0, 0, .023, .003, .023, Math.PI / 2); part(g, 'box', m, s * .064, 0, -.05, .004, .005, .1); } part(g, 'box', m, 0, .004, 0, .02, .004, .004); return g; },
  bag(color) { const g = new T.Group(), m = mat(color, { roughness: .5 }); part(g, 'box', m, 0, -.14, 0, .09, .2, .27); part(g, 'box', mat(0xd9b45a, { metalness: .8, roughness: .3 }), .048, -.1, 0, .006, .03, .05); part(g, torus(.075, .009, 18, Math.PI), m, 0, -.04, 0, 1, 1, 1, 0, Math.PI / 2); return g; },
  guitar() {
    const g = new T.Group(), wood = mat(0xb8722e, { roughness: .28 }), dark = mat(0x3a2015, { roughness: .4 });
    part(g, 'cyl', wood, -.17, 0, 0, .185, .09, .185, Math.PI / 2); part(g, 'cyl', wood, .07, 0, 0, .14, .09, .14, Math.PI / 2); part(g, 'cyl', dark, .04, 0, .047, .05, .004, .05, Math.PI / 2);
    part(g, 'box', dark, .45, 0, .04, .56, .048, .025); part(g, 'box', dark, .78, 0, .035, .13, .075, .02); part(g, 'box', dark, -.23, 0, .05, .03, .12, .015);
    for (let i = 0; i < 6; i++) part(g, 'box', mat(0xe8e2d0, { metalness: .8, roughness: .25 }), .27, -.017 + i * .007, .057, 1, .0015, .0015); return g;
  },
  simit() {
    const g = new T.Group(); part(g, torus(.12, .034, 26), mat(0xa8622a, { roughness: .5 }));
    const s = new T.InstancedMesh(new T.SphereGeometry(.0065, 5, 4), mat(0xf4e6b8), 90), m = new T.Matrix4();
    for (let i = 0; i < 90; i++) { const a = i * 2.4, b = (i * 1.7) % 3.1 + .02, r = .12 + .035 * Math.cos(b); s.setMatrixAt(i, m.makeTranslation(Math.cos(a) * r, Math.sin(a) * r, .035 * Math.sin(b) * (i % 2 ? 1 : -1))); }
    g.add(s); return g;
  },
  gull() { const g = new T.Group(), w = mat(0xf6f6f2), k = mat(0x9ba4aa); part(g, 'ball', w, 0, 0, 0, .11, .1, .27); part(g, 'ball', w, 0, .07, .26, .075, .072, .085); part(g, 'cone', 0xe8a51a, 0, .06, .37, .022, .1, .022, Math.PI / 2); part(g, 'box', w, 0, 0, -.32, .13, .015, .16); g.wings = [-1, 1].map(s => { const p = new T.Group(); p.position.set(s * .07, .05, .02); part(p, 'box', k, s * .24, 0, 0, .48, .016, .19); part(p, 'box', 0x2a2d30, s * .55, 0, -.03, .17, .014, .12); g.add(p); return p; }); g.flap = t => g.wings.forEach((p, i) => { p.rotation.z = Math.sin(t) * .6 * (i ? 1 : -1); }); return g; },
  dog() { const g = new T.Group(), m = mat(0xb98a54, { roughness: 1 }); part(g, 'ball', m, 0, .42, 0, .17, .17, .36); part(g, 'ball', m, 0, .6, .36, .12, .125, .15); part(g, 'ball', mat(0x3a2a1e), 0, .56, .5, .045, .04, .05); for (const s of [-1, 1]) { part(g, 'cone', mat(0x7a5530), s * .07, .73, .33, .04, .11, .03); for (const z of [-.22, .22]) part(g, 'cyl', m, s * .1, .17, z, .035, .36, .035); } part(g, 'cyl', m, 0, .6, -.38, .025, .3, .025, -.7); return g; },
  bench() { const g = new T.Group(), w = mat(0x9a6c40, { roughness: .7 }), i = mat(0x27302c, { metalness: .5, roughness: .5 }); for (let k = 0; k < 4; k++) part(g, 'box', w, -.2 + k * .13, .46, 0, .11, .04, 1.9); for (let k = 0; k < 3; k++) part(g, 'box', w, .27 + k * .025, .6 + k * .13, 0, .035, .1, 1.9); for (const s of [-1, 1]) { part(g, 'box', i, 0, .22, s * .75, .5, .06, .06); part(g, 'box', i, -.2, .22, s * .75, .06, .44, .06); part(g, 'box', i, .26, .45, s * .75, .06, .9, .06); } return g; },
  bin() { const g = new T.Group(); part(g, 'cyl', mat(0x2f6a4c, { metalness: .3, roughness: .5 }), 0, .36, 0, .24, .72, .24); part(g, 'cyl', 0x1d2622, 0, .74, 0, .26, .05, .26); part(g, torus(.245, .018), 0xd9d4c4, 0, .52, 0, 1, 1, 1, Math.PI / 2); return g; },
  crate(color = 0xb87c42) { const g = new T.Group(), m = mat(color, { roughness: .85 }); for (let y = 0; y < 3; y++) for (const s of [-1, 1]) { part(g, 'box', m, 0, .09 + y * .17, s * .29, .8, .13, .025); part(g, 'box', m, s * .39, .09 + y * .17, 0, .025, .13, .6); } part(g, 'box', 0x6d4a28, 0, .03, 0, .76, .03, .56); return g; },
  car(body, stripe) {
    const g = new T.Group(), b = mat(body, { roughness: .3, metalness: .15 }), k = mat(0x14191d, { roughness: .1, metalness: .4 });
    part(g, 'box', b, 0, .95, 0, 5.2, .9, 2); part(g, 'box', b, -.55, 1.85, 0, 4.1, 1.05, 1.92); part(g, 'box', k, 1.56, 1.8, 0, .12, .75, 1.7, 0, 0, .28); part(g, 'box', k, .9, 1.85, 0, 1, .6, 1.95);
    if (stripe) for (const s of [-1, 1]) { part(g, 'box', stripe, -.3, 1.15, s * 1.005, 4.5, .24, .01); part(g, 'box', 0xc8232b, -1.4, 1.85, s * .97, .16, .56, .01); part(g, 'box', 0xc8232b, -1.4, 1.85, s * .97, .56, .16, .01); }
    for (const x of [-1.6, 1.6]) for (const s of [-1, 1]) { part(g, 'cyl', 0x16181a, x, .4, s * .92, .4, .24, .4, Math.PI / 2); part(g, 'cyl', mat(0xb9bec2, { metalness: .8, roughness: .3 }), x, .4, s * 1.045, .22, .02, .22, Math.PI / 2); }
    for (const s of [-1, 1]) part(g, 'box', glow(0xfff2cc, 1.5), 2.61, .95, s * .68, .02, .18, .36); return g;
  },
};

// ------------------------------------------------------------------ mekânlar
let art = null;
function textures() {
  if (art) return art;
  const L = new T.TextureLoader(), load = (f, rep) => { const t = L.load(f); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; return t; };
  const atlas = load('./models/carsi-cepheler.png'), wall = load('./models/apartman-cephe.jpg', true);
  art = { shop: new T.MeshStandardMaterial({ map: atlas, emissiveMap: atlas, emissive: 0xffffff, emissiveIntensity: .22, roughness: .22 }),
    walls: [0xffffff, 0xdfe6ea, 0xf3dcc4, 0xe9e2d6].map(color => new T.MeshStandardMaterial({ map: wall, color, roughness: .9 })) };
  return art;
}
const plane = (w, h, u0, v0, u1, v1) => { const g = new T.PlaneGeometry(w, h), a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, lerp(u0, u1, a.getX(i)), lerp(v0, v1, a.getY(i))); return g; };
const flat = (m, o = {}) => { const c = m.clone(); c.vertexColors = false; c.onBeforeCompile = m.onBeforeCompile; Object.assign(c, o); return c; };
function floor(w, d, uvs = 4) { const g = new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2), p = g.attributes.position, a = g.attributes.uv; for (let i = 0; i < p.count; i++) a.setXY(i, p.getX(i) / uvs, -p.getZ(i) / uvs); return g; }

export function buildPlace(scene, kit, kind) {
  const g = new T.Group(); scene.add(g);
  const loops = []; // {o, base, period}: kamera ilerledikçe öne taşınan parçalar
  const loop = (o, x, period) => { o.position.x = x; g.add(o); loops.push({ o, x, period }); return o; };
  const A = textures(), slab = (w, d, m, y, z, uvs) => { const o = new T.Mesh(floor(w, d, uvs), m); o.position.set(0, y, z); o.receiveShadow = true; g.add(o); loops.push({ o, x: 0, period: uvs || 4 }); return o; };
  // Yapı: zemin katta vitrin, üstte sıvalı apartman cephesi.
  function house(i, z, face) {
    const b = new T.Group(), w = 9, fl = 3 + (i * 5) % 4, h = fl * 3.1, cell = [2, 4, 6, 8, 5, 9, 14, 7, 10, 3, 12, 15][i % 12];
    const wall = A.walls[i % 4];
    for (let k = 0; k < 2; k++) { const c = (cell + k * 3) % 16, cx = c % 4, cy = 3 - (c >> 2); part(b, plane(w / 2 - .25, 3.1, cx / 4 + .006, cy / 4 + .006, (cx + 1) / 4 - .006, (cy + 1) / 4 - .006), A.shop, (k - .5) * w / 2, 1.6, .02); }
    part(b, 'box', [0x16362b, 0x7a1f22, 0x1d2f4c, 0x2b2622][i % 4], 0, 3.45, .12, w - .1, .62, .28);
    part(b, plane(w, h, 0, 0, w / 11.5, fl / 4), wall, 0, 3.7 + h / 2, 0); part(b, 'box', 0xcfc4b0, 0, 3.7 + h / 2, -4.05, w - .02, h, 8); part(b, 'box', 0xb9ae9a, 0, 3.8 + h, .1, w, .25, .5);
    for (let f = 0; f < fl; f++) if ((i + f) % 3) { const y = 3.95 + f * 3.1, x = (i % 2 ? -1 : 1) * 2.2; part(b, 'box', 0xd8d0c0, x, y, .5, 3, .12, 1); part(b, 'box', mat(0x2c3431, { metalness: .5, roughness: .5 }), x, y + .95, .97, 3, .04, .04); for (let j = 0; j < 9; j++) part(b, 'box', mat(0x2c3431, { metalness: .5, roughness: .5 }), x - 1.45 + j * .3625, y + .5, .97, .018, .9, .018); }
    if (i % 2) part(b, 'box', [0xb8323a, 0xe0a030][(i >> 1) % 2], 0, 3.02, .85, w - .6, .05, 1.5, .24);
    b.position.z = z; b.rotation.y = face > 0 ? 0 : Math.PI; return b;
  }
  const lampM = mat(0x232b2a, { metalness: .5, roughness: .45 });
  const night = kit.sun.intensity < 1; const bulb = night ? glow(0xffd9a0, 4) : mat(0xf3ead6);
  const lamp = () => { const l = new T.Group(); part(l, 'cyl', lampM, 0, 2.3, 0, .055, 4.6, .055); part(l, 'cyl', lampM, 0, .2, 0, .11, .4, .11); part(l, 'cyl', lampM, 0, 4.66, 0, .3, .06, .3); part(l, 'ball', bulb, 0, 4.5, 0, .19, .16, .19); return l; };

  if (kind === 'sahil') {
    slab(240, 17, flat(kit.ground), 0, 3, 4);                     // yürüyüş yolu z −5.5…11.5
    slab(240, 6, flat(kit.grass), -.01, 14.5, 3); slab(240, 11, flat(kit.asphalt), -.02, 23, 6);
    slab(240, 8, flat(kit.ground), 0, 32.4, 4);
    const kerb = part(g, new T.BoxGeometry(240, .9, .55), 0xcfc6b4, 0, -.15, -5.6); loops.push({ o: kerb, x: 0, period: 4 });
    const water = new T.Mesh(new T.PlaneGeometry(7000, 6000).rotateX(-Math.PI / 2), kit.water); water.position.set(0, -.75, -3005.8); g.add(water); loops.push({ o: water, x: 0, period: 1 });
    for (let i = 0; i < 40; i++) { const r = new T.Mesh(kit.rock, mat([0x8b867b, 0x78746a, 0x999286][i % 3], { roughness: .95 })); r.scale.set(1 + (i % 3) * .3, .75, 1 + (i * 7 % 4) * .15); r.rotation.y = i * 2.1; r.position.set(0, -.62, -6.7 - (i % 2) * .8); r.castShadow = r.receiveShadow = true; loop(r, i * 2.2 - 44, 88); }
    // Karşı kıyı: iki kat dağ silueti
    for (const [z, h, c] of [[-2600, 330, 0x7f93a6], [-2200, 170, 0x6b8092]]) { const n = 90, s = new T.Shape(); s.moveTo(-5000, 0); for (let i = 0; i <= n; i++) { const x = -5000 + i * 10000 / n; s.lineTo(x, h * (.45 + .3 * Math.sin(i * .37 + z) + .18 * Math.sin(i * .9) + .07 * Math.sin(i * 2.3))); } s.lineTo(5000, 0); const m = new T.Mesh(new T.ShapeGeometry(s), new T.MeshLambertMaterial({ color: c })); m.position.set(0, -2, z); g.add(m); loops.push({ o: m, x: 0, period: 1 }); }
    // Karşı kıyıdaki şehir blokları
    const city = new T.InstancedMesh(GEO.box, new T.MeshLambertMaterial({ color: 0xc4c2bd }), 260), M = new T.Matrix4();
    for (let i = 0; i < 260; i++) { const h = 14 + (i * 37 % 40) + (i % 17 ? 0 : 70); M.makeScale(16 + i % 14, h, 20).setPosition(-2600 + i * 20 + (i * 13 % 11), h / 2 - 2, -1900 - (i * 53 % 160)); city.setMatrixAt(i, M); }
    city.frustumCulled = false; g.add(city); loops.push({ o: city, x: 0, period: 1 });
    const fronds = []; for (let r = 0; r < 3; r++) for (let j = 0; j < 9; j++) { const f = kit.frond.clone(); const len = 2.9 - r * .25 + (j * 7 % 5) * .1; f.scale(1.25, len, len); f.rotateX([-.55, -.12, .42][r]); f.rotateY(j / 9 * Math.PI * 2 + r * .35); fronds.push(f); }
    const crown = mergeGeometries(fronds);
    for (let i = 0; i < 12; i++) { const p = new T.Group(), h = 6.6 + (i * 3 % 4) * .5; part(p, new T.CylinderGeometry(.17, .27, h, 12, 6), kit.bark, 0, h / 2, 0); const c = part(p, crown, kit.palmLeaf, 0, h, 0); c.rotation.y = i; part(p, 'ball', 0x5f6b38, 0, h - .1, 0, .36, .45, .36); p.position.z = -4.3; loop(p, i * 9 - 50, 108); const q = p.clone(); q.position.z = 14.4; loop(q, i * 9 - 46, 108); }
    for (let i = 0; i < 8; i++) { const l = lamp(); l.position.z = -3.5; loop(l, i * 13.5 - 49, 108); const b = props.bench(); b.rotation.y = -Math.PI / 2; b.position.z = 10.6; loop(b, i * 13.5 - 45, 108); }
    for (let i = 0; i < 12; i++) { const h = house(i, 36.5, -1); loop(h, i * 9 - 50, 108); }
    for (let i = 0; i < 7; i++) { const c = props.car([0xe9e7e0, 0x2c3a4e, 0xe0a41e, 0x8a1f26, 0x9aa1a6, 0xf2f2ee, 0x33413a][i]); c.scale.set(.86, .82, .9); c.position.z = 26.6; loop(c, i * 15 - 50, 105); }
  } else {
    slab(120, 40, flat(kit.stone), 0, 6, 4);
    for (let i = 0; i < 8; i++) { loop(house(i, -4.6, 1), i * 9 - 31.5, 72); loop(house(i + 5, 15, -1), i * 9 - 31.5, 72); }
    for (let i = 0; i < 4; i++) { const l = lamp(); l.position.z = -3.6; loop(l, i * 18 - 27, 72); }
    // Sokağı aşan bayrak ve ampul ipleri
    for (let r = 0; r < 4; r++) for (let i = 0; i < 15; i++) { const t = i / 14, z = -4.4 + 19 * t, y = 5.6 - 1.3 * Math.sin(Math.PI * t); const m = r % 2 ? part(g, 'ball', night ? glow(0xffd08a, 5) : glow(0xffe6b8, .6), r * 9 - 14, y, z, .06, .07, .06) : part(g, 'box', [0xc8232b, 0x0f7a3d][i % 2], r * 9 - 14, y, z, .02, .42, .55); m.castShadow = false; }
  }
  return { group: g, night, follow(x) { for (const l of loops) l.o.position.x = l.x + Math.round((x - l.x) / l.period) * l.period; } };
}
