import * as T from './vendor/three.module.min.js';
import { Actor, KIT, PERSON, V, board, buildPlace, clamp, damp, glow, lerp, mat, part, props, torus } from './sahne3b.js';

// Şehir olaylarının 3B sahneleri. Kurallar ve puanlama olaylar.js'tedir; buradaki her görünüm oyunun
// durumunu (game.s) okuyup aynı anı gerçek karakterler, deniz, gökyüzü ve gölgeyle gösterir.
// Görünüm: { place:'sahil'|'sokak', build(c), frame(c, s, dt), map?(x,y) → V, pick?(c,x,y) }
const HALF = Math.PI / 2;

const VIEWS = {
  // ---------------------------------------------------------------- taraftar kavgası
  kavga: {
    place: 'sahil', fov: 36,
    build(c) {
      c.me = c.actor(c.player, KIT.ksk); c.foes = c.s.E.map((e, i) => c.actor([PERSON.carlos, PERSON.leo, PERSON.andre][i], KIT.goz));
      // Kenarda telefonla çeken ve tezahürat yapan seyirciler
      c.crowd = [[-5.6, -2.6, .7], [-4.3, -3.1, .4], [4.9, -2.9, -.5], [6.1, -2.4, -.8], [.6, -3.6, 0]].map(([x, z, yaw], i) => c.actor([PERSON.emma, PERSON.priya, PERSON.hannah, PERSON.carlos, PERSON.emma][i], null).at(x, 0, z, yaw));
      c.seen = 0; c.x = (px) => (px - 480) / 78;
    },
    map: (x, y, s) => V((x - 480) / 78, (s.ground - y) / 92, 0),
    frame(c, s, dt) {
      const { P, E, pops } = s, dir = f => f > 0 ? HALF : -HALF, X = c.x;
      const drive = (a, e, want, x) => { a.speed = dt ? damp(a.speed, (x - a.holder.position.x) / dt * Math.sign(e.face || 1), 14, dt) : 0; a.at(x, 0, 0); a.yaw = dir(e.face); a.update(dt, want, e.ko ? 7 : 20); };
      const alive = E.some(e => !e.ko);
      const kicks = P.act === 'kick', hit = P.act === 'punch'; if (hit && !c.was) c.left = !c.left; c.was = hit;
      drive(c.me, P, { guard: alive ? 1 : 0, punch: hit && !c.left, jab: hit && c.left, kick: kicks, block: s.block, hurt: P.hurt > 0 && !s.block, ko: P.hp <= 0, cheer: !alive }, X(P.x));
      E.forEach((e, i) => { const a = c.foes[i]; a.holder.position.z = 0; drive(a, e, { guard: !e.ko, wind: e.wind > 0, punch: e.t > 0 && !e.ko, hurt: e.hurt > 0 && !e.ko, ko: e.ko }, X(e.x)); a.holder.position.z = (i - (E.length - 1) / 2) * .22; });
      c.crowd.forEach((a, i) => a.update(dt, i % 2 ? { phone: 1 } : { cheer: Math.sin(c.t * 2 + i * 2) > .2 }));
      const last = pops.at(-1); if (last && last !== c.lastPop) { c.lastPop = last; c.shake = last.s === 'SAVUNDU' ? .25 : last.s === 'GÜM!' || last.s === 'NAKAVT' ? 1 : .6; c.sparks(V(X(last.x), 1.35, .12), last.s === 'SAVUNDU' ? 0x9fe38a : 0xffd27a, 14); }
      const near = E.filter(e => !e.ko).reduce((m, e) => !m || Math.abs(e.x - P.x) < Math.abs(m.x - P.x) ? e : m, null), px = X(P.x), nx = near ? clamp(X(near.x), px - 4, px + 4) : px;
      const mid = (px + nx) / 2, gap = Math.abs(px - nx);
      c.cam(V(mid - .5 + Math.sin(c.t * .35) * .5, 1.5, 4.5 + gap * .52), V(mid, 1.12, 0), 4, dt); c.focus = 4.6 + gap * .5;
    }
  },

  // ---------------------------------------------------------------- kapkaç kovalamacası (omuz arkası)
  kapkac: {
    place: 'sahil', fov: 58,
    build(c) {
      c.game.deep = true; c.me = c.actor(c.player, KIT.ksk); c.thief = c.actor(PERSON.leo, KIT.thug);
      c.thief.wear('Head', props.cap(0x17191c), 0, .115, .015); c.thief.wear('RightHand', props.bag(0xb8323a), 0, -.03, .02);
      c.obs = new Map(); c.tx = 18; c.walkers = [0, 1, 2, 3, 4, 5].map(i => { const a = c.actor([0, 1, 3, 4, 5, 2][i], null); a.base = 14 + i * 13; a.z = i % 2 ? 4.6 + i * .5 : 5.8; a.dir = i % 3 ? -1 : 1; return a; });
    },
    map: (x, y, s) => V(s.dist + (x - 225) / 60, (s.ground - y) / 88, 0),
    make(o) {
      const g = new T.Group();
      if (o.k === 'bank') { const b = props.bench(); g.add(b); }
      else if (o.k === 'köpek') { const d = props.dog(); d.rotation.y = -HALF * .6; g.add(d); g.dog = d; }
      else if (o.k === 'çöp kutusu') { for (const z of [-.6, 0, .6]) { const b = props.bin(); b.position.z = z; g.add(b); } }
      else if (o.k === 'tabela') { for (const z of [-1.5, 1.5]) part(g, 'cyl', mat(0x3a4442, { metalness: .5 }), 0, 1.2, z, .05, 2.4, .05); part(g, 'box', mat(0xd8a42a), 0, 1.85, 0, .1, .75, 3.1); const t = part(g, new T.PlaneGeometry(2.9, .6), board('◀ ÇALIŞMA VAR ▶', { bg: '#e0a822', fg: '#1c1c1c', font: 50 }), -.06, 1.85, 0); t.rotation.y = -HALF; }
      else { part(g, 'cyl', 0x5d4a35, 0, 1.6, -2.1, .2, 3.4, .2); part(g, 'cyl', 0x5d4a35, 0, 1.72, -.2, .09, 3.9, .09, HALF, 0, 0); for (let i = 0; i < 9; i++) part(g, 'ball', [0x4b7a33, 0x5d8a3f, 0x3f6a2c][i % 3], (i % 3 - 1) * .22, 1.9 + (i % 2) * .22, -1.9 + i * .42, .38, .3, .36); }
      return g;
    },
    frame(c, s, dt) {
      const X = s.dist; c.place.follow(X); c.sunAt(X + 6, 0);
      const v = dt ? (X - (c.px ?? X)) / dt : 0; if (dt) c.px = X;
      c.me.at(X, s.jy / 85, 0, HALF); c.me.speed = c.ended ? 0 : Math.max(v, .01); c.me.update(dt, { jump: s.jy > 4, crouch: s.duck, hurt: s.stun > .35 }, 16);
      c.tx = damp(c.tx, s.gap, 8, dt); const zig = Math.sin(X * .11) * .9;
      c.thief.at(X + c.tx + 1, 0, 1.15 + zig * .5, HALF - Math.cos(X * .11) * .16); c.thief.speed = c.ended ? 0 : 8; c.thief.update(dt, { ko: c.ended && s.gap < 5 });
      for (const o of s.obs) {
        let g = c.obs.get(o); if (!g) { g = this.make(o); c.scene.add(g); c.obs.set(o, g); }
        if (!o.at) o.at = X + (o.x + o.w / 2 - 225) / 60; g.position.x = o.at;
        if (g.dog) g.dog.position.y = Math.abs(Math.sin(c.t * 7)) * .05;
        if (o.hit && !g.fell) { g.fell = .01; c.shake = 1; c.sparks(V(X + .4, .6, 0), 0xd8c8a0, 16); }
        if (g.fell && o.low) { g.fell = Math.min(1, g.fell + dt * 3); g.rotation.z = -g.fell * 1.2; g.position.x += g.fell * .6; }
      }
      for (const [o, g] of c.obs) if (!s.obs.includes(o)) { c.scene.remove(g); c.obs.delete(o); }
      for (const a of c.walkers) { a.x = (a.x ?? a.base) + a.dir * 1.3 * dt; if (a.x < X - 9) a.x = X + 62 + a.base * .3; a.at(a.x, 0, a.z, a.dir * HALF); a.speed = 1.3; a.update(dt); }
      const fast = clamp((v - 7) / 4, 0, 1); c.fov = damp(c.fov, 56 + 13 * fast, 3, dt);
      c.cam(V(X - 4.3 + fast * .35, 2.15 + s.jy / 260 - (s.duck ? .35 : 0), .75), V(X + 6, 1.05, .25), 14, dt); c.focus = 0;
    }
  },

  // ---------------------------------------------------------------- midye mafyası (üç şeritli kaçış)
  mafya: {
    place: 'sahil', fov: 60,
    build(c) {
      c.me = c.actor(c.player, KIT.ksk); c.gang = [PERSON.leo, PERSON.carlos, PERSON.andre].map((p, i) => { const a = c.actor(p, { ...KIT.thug, shirt: [0x23262c, 0x5a1d20, 0x1f2a3a][i] }); a.wear('Head', props.glasses(), 0, .078, .124); if (i !== 1) a.wear('Head', props.hat([0x1b1b1d, 0, 0x2c2a26][i], .15), 0, .145, .01); return a; });
      c.gates = c.s.gates.map(q => {
        const g = new T.Group(); for (let i = 0; i < 3; i++) {
          const z = this.z(i);
          if (i === q.safe) { const m = glow(0x2fd08a, 1.4); for (const k of [-.85, .85]) part(g, 'cyl', m, 0, 1.25, z + k, .05, 2.5, .05); const t = part(g, new T.PlaneGeometry(1.8, .56), board('GEÇ', { bg: '#0f7a52', font: 112 }), -.02, 2.5, z); t.rotation.y = -HALF; const a = part(g, 'box', m, 0, .012, z, .9, .01, 1.6); a.castShadow = false; }
          else for (let k = 0; k < 5; k++) { const b = props.crate(k % 2 ? 0xb87c42 : 0xa56a36); b.position.set((k % 2) * .1, [0, 0, .53, .53, 1.06][k], z + [-.42, .42, -.38, .42, .02][k]); b.rotation.y = HALF + (k * 7 % 5 - 2) * .04; g.add(b); }
        }
        g.position.x = this.x(q.x - c.s.runnerX); c.scene.add(g); return g;
      });
    },
    z: i => (i - 1) * 2, x: px => px / 45,
    pick(c, x) { return { y: 287 + 99 * clamp(Math.floor(x / 320), 0, 2) }; },
    frame(c, s, dt) {
      const X = this.x(s.scroll), z = this.z(s.lane), v = dt ? (X - (c.px ?? X)) / dt : 0; if (dt) c.px = X; c.place.follow(X); c.sunAt(X + 6, 0);
      const side = dt ? (z - (c.pz ?? z)) / dt : 0; if (dt) c.pz = z;
      c.me.at(X, 0, z, HALF - clamp(side * .07, -.5, .5)); c.me.speed = c.ended ? 0 : s.ready > 0 ? .5 : v; c.me.update(dt, { hurt: s.flash > .2 });
      const d = 1.5 + Math.max(0, s.lead) * .33;
      c.gang.forEach((a, i) => { const gz = this.z(i) * .62 + z * .45; a.at(X - d - (i === 1 ? .1 : .6), 0, damp(a.holder.position.z, gz, 3, dt), HALF); a.speed = c.ended ? 0 : s.ready > 0 ? 0 : v; a.update(dt, { point: s.ready > 0 && i === 1, wind: s.lead < 3 && i !== 1 && s.ready <= 0 }); });
      if (s.flash > .4 && !c.hit) { c.hit = true; c.shake = 1.2; c.sparks(V(X + .4, .8, z), 0xc99058, 26); const g = c.gates[s.passed - 1]; if (g) c.broken = { g, t: 0 }; } if (s.flash <= 0) c.hit = false;
      if (c.broken) { c.broken.t += dt; c.broken.g.children.forEach((o, i) => { if (o.isGroup) { o.position.y = Math.max(0, o.position.y - dt * 1.6); o.rotation.z += dt * (i % 2 ? 2 : -2) * Math.max(0, .6 - c.broken.t); } }); }
      c.cam(V(X - 8.2, 3.9, z * .35), V(X + 6, .8, z * .3), 8, dt); c.focus = 0;
    }
  },

  // ---------------------------------------------------------------- kalp masajı
  kalp: {
    place: 'sokak', fov: 34,
    build(c) {
      c.man = c.actor(PERSON.carlos, { shirt: 0x5a6f92, pants: 0x3a3d44, shoe: 0x2a2220, pattern: 5 }); c.man.k.ko = 1; c.me = c.actor(c.player, KIT.ksk);
      c.crowd = [[-2.7, -1.9, .7], [-1.5, -2.4, .3], [1.9, -2.2, -.5], [3, -1.6, -.8], [.5, -2.8, 0]].map(([x, z, yaw], i) => c.actor([0, 5, 3, 4, 2][i], null).at(x, 0, z, yaw));
      c.van = props.car(0xf6f6f3, 0xd8262c); part(c.van, new T.PlaneGeometry(1.7, .42), board('112 AMBULANS', { bg: '#f6f6f3', fg: '#c8232b', font: 62 }), .6, 1.5, .99); c.lights = [0x2a6bff, 0xff2a2a].map((h, i) => part(c.van, 'box', new T.MeshStandardMaterial({ color: h, emissive: h, emissiveIntensity: 1 }), -.2 + i * .5, 2.48, 0, .4, .18, 1.2)); c.van.position.set(18, 0, -2.6); c.van.rotation.y = Math.PI; c.scene.add(c.van); c.van.visible = false;
    },
    frame(c, s, dt) {
      // Hasta x ekseni boyunca sırtüstü: baş −x yönünde. Kurtarıcı göğsün yanında diz çöker.
      c.man.at(.75, 0, 0, HALF); c.man.holder.rotation.y = HALF; c.man.update(dt, { ko: 1 }); const chest = c.man.bones.Spine2; chest.scale.z = 1 - s.press * .16;
      const st = s.step, push = st === 'bası'; c.me.at(st === 'solunum' || st === 'nefes' ? -.62 : -.2, 0, push ? -.5 : -.6, 0);
      const down = push ? .55 + s.press * .45 : 0; c.me.update(dt, { kneel: 1, press: push ? .8 + .2 * s.press : 0, phone: st === '112', lean: st === 'solunum' || st === 'nefes' ? 1 : 0, point: st === 'bilinç' ? .6 : 0 }, push ? 30 : 9);
      c.me.holder.position.y = -.05 * down;
      c.crowd.forEach((a, i) => a.update(dt, i % 2 ? { cry: .8 } : i ? { phone: 1 } : { hips: 1 }));
      const come = st === 'ambulans'; c.van.visible = come; if (come) { c.van.position.x = damp(c.van.position.x, 4.4, 1.9, dt); c.lights.forEach((l, i) => l.material.emissiveIntensity = Math.sin(c.t * 14 + i * Math.PI) > 0 ? 9 : .3); }
      c.cam(come ? V(-.8, 1.9, 5.4) : V(-.75 + Math.sin(c.t * .3) * .18, 1.62 - s.press * .03, 3.35), come ? V(1.6, .75, -.6) : V(.62, .42, -.1), 2.4, dt); c.focus = come ? 0 : 3.6;
    }
  },

  // ---------------------------------------------------------------- söğüşçü tezgâhı
  sogus: {
    place: 'sokak', fov: 38,
    build(c) {
      c.chef = c.actor(PERSON.andre, KIT.chef).at(-.1, 0, -1.02, 0); c.chef.wear('Head', props.cap(0xf4f2ea), 0, .12, .01); this.stand(c, 'TANDIR · KELLE · SÖĞÜŞ');
      const wood = mat(0xb98250, { roughness: .6 }); part(c.scene, 'box', wood, -.12, 1.0, 0, 1.25, .05, .62); for (let i = 0; i < 6; i++) part(c.scene, 'box', 0x9a6a3c, -.12, 1.026, -.25 + i * .1, 1.24, .002, .006);
      // Kelle: haşlanmış koyun başı (biçim sade tutuldu)
      const h = c.head = new T.Group(), m = mat(0xc08a62, { roughness: .42 }), d = mat(0xa66f4c, { roughness: .45 }); h.position.set(-.12, 1.03, 0); c.scene.add(h);
      part(h, 'ball', m, -.12, .13, 0, .19, .135, .145); part(h, 'ball', m, .1, .11, 0, .17, .1, .1); part(h, 'ball', d, .25, .09, 0, .07, .07, .078); for (const s of [-1, 1]) { part(h, 'ball', d, -.17, .15, s * .16, .035, .022, .1, .3 * s); part(h, 'ball', mat(0xf0e6d2, { roughness: .2 }), .03, .185, s * .075, .024, .024, .02); part(h, 'ball', 0x2a1a14, .035, .19, s * .09, .013, .013, .008); part(h, 'ball', 0x5a2c22, .305, .1, s * .03, .012, .014, .012); }
      c.marks = [[0, .13, .15], [0, .13, -.15], [.3, .06, .03], [.03, .22, .06], [-.2, .27, 0]].map(([x, y, z]) => { const r = part(h, torus(.045, .008, 24), glow(0xffd84a, 3), x, y, z); r.castShadow = false; return r; });
      c.zone = part(c.scene, 'box', glow(0x3fe08a, 1.6), 0, 1.03, .27, .1, .006, .06); c.zone.castShadow = false;
      const k = c.knife = new T.Group(); part(k, 'box', mat(0xe6ecef, { metalness: .4, roughness: .16 }), 0, .1, 0, .004, .075, .3); part(k, 'box', 0x3a2418, 0, .115, .22, .024, .034, .14); c.scene.add(k);
      c.bits = Array.from({ length: 40 }, (_, i) => { const b = part(c.scene, 'box', i % 3 ? mat(0xa5643e, { roughness: .5 }) : mat(0xf0eadb), -.42 + (i * .37 % 1) * .6, 1.035 + (i % 4) * .012, -.2 + (i * .61 % 1) * .38, .035, .018, .028, 0, i, 0); b.visible = false; return b; });
      c.wrap = part(c.scene, 'cyl', mat(0xf0dfb8, { roughness: .9 }), -.12, 1.032, 0, .3, .008, .27); c.tops = {}; const T0 = { et: [0x96542f, .034, .02], sogan: [0xf2ece0, .04, .008], domates: [0xd8402c, .036, .012], kimyon: [0x86652c, .006, .005], pul: [0xb8261a, .007, .005] };
      for (const n in T0) { const [col, sz, hh] = T0[n], g = new T.Group(); for (let i = 0; i < (sz < .01 ? 70 : 20); i++) { const a = i * 2.4, r = Math.sqrt(i / (sz < .01 ? 70 : 20)); part(g, n === 'domates' ? 'cyl' : 'box', col, Math.cos(a) * r * .2, hh / 2 + (i % 3) * .008, Math.sin(a) * r * .1, sz, hh, sz * .8, 0, a, 0); } c.scene.add(g); c.tops[n] = g; }
      c.roll = part(c.scene, 'cyl', mat(0xe8cf9a, { roughness: .8 }), -.12, 1.09, .02, .06, .5, .06, 0, 0, HALF); c.rollT = 0;
    },
    stand(c, title) {
      const steel = mat(0xc9ced0, { metalness: .3, roughness: .32 }), red = mat(0x9c2a22, { roughness: .5 }); part(c.scene, 'box', red, 0, .47, .05, 3.6, .94, .8); part(c.scene, 'box', steel, 0, .96, .05, 3.7, .045, .9);
      for (let i = 0; i < 8; i++) part(c.scene, 'box', i % 2 ? 0xf3efe2 : 0xa52d25, -1.66 + i * .474, 2.62, .15, .474, .04, 1.5, .2); part(c.scene, new T.PlaneGeometry(3.4, .44), board(title, { w: 1024, h: 132, bg: '#7d1f1a', font: 78 }), 0, 2.32, -.42); for (const x of [-1.78, 1.78]) part(c.scene, 'cyl', steel, x, 1.7, .5, .025, 1.6, .025);
      // Tezgâh üstü: domates, limon, soğan kâseleri
      for (const [x, col, r] of [[.86, 0xd23a28, .05], [1.22, 0xf0d040, .042], [1.56, 0xe9e2d2, .046]]) { part(c.scene, 'cyl', steel, x, 1.02, -.12, .16, .08, .16); for (let i = 0; i < 9; i++) part(c.scene, 'ball', mat(col, { roughness: .3 }), x + Math.cos(i * 2.4) * .085 * (i > 0), 1.08 + (i > 5 ? .06 : 0), -.12 + Math.sin(i * 2.4) * .085 * (i > 0), r, r, r); }
      for (let i = 0; i < 3; i++) part(c.scene, 'cyl', mat([0x8a6a30, 0xb0281c, 0xf4f4f0][i], { roughness: .4 }), -1.5 + i * .14, 1.05, -.1, .04, .14, .04);
      const p = c.scene; const light = new T.PointLight(0xffe0b8, 2.4, 6, 1.6); light.position.set(0, 2.2, .7); p.add(light);
    },
    frame(c, s, dt) {
      const cut = s.phase === 'cut', chop = s.phase === 'chop', wrap = s.phase === 'wrap', span = x => -.12 + (x - .5) * 1.05;
      c.head.visible = cut; c.zone.visible = cut; c.knife.visible = !wrap; c.marks.forEach((m, i) => { m.visible = i >= s.ci; m.material = i === s.ci ? glow(0xffd84a, 3) : glow(0xffffff, .35); m.scale.setScalar(i === s.ci ? 1.15 + .15 * Math.sin(c.t * 8) : .7); m.lookAt(c.camera.position); });
      if (cut) { c.zone.position.x = span(s.zone); c.zone.scale.x = s.width * 1.05; c.knife.position.set(span(s.pos), 1.06 + (s.flash > 0 ? .02 : .2), .16); c.knife.rotation.set(s.flash > 0 ? .05 : -.18, .5, 0); if (s.flash > .27) c.sparks(V(c.knife.position.x, 1.2, .05), 0xe8c79a, 6); }
      if (chop) { const up = s.last === 'KeyA'; c.kn = damp(c.kn ?? 1, up ? 1 : 0, 30, dt); c.knife.position.set(-.42 + s.chop / 100 * .6, 1.0 + c.kn * .16, .08); c.knife.rotation.set(-.35 * c.kn, .15, 0); }
      const n = chop ? Math.floor(s.chop / 2.5) : 0; c.bits.forEach((b, i) => b.visible = i < n);
      const b = wrap ? s.built : [], done = wrap && !b.length && c.had; if (wrap && b.length) c.had = true; if (done) { c.rollT = 1.2; c.had = false; c.sparks(V(-.12, 1.2, 0), 0xffe08a, 16); } c.rollT = Math.max(0, c.rollT - dt); c.roll.visible = c.rollT > 0;
      c.wrap.visible = wrap && b.includes('lavas') && !c.roll.visible; let y = 1.037; for (const k in c.tops) c.tops[k].visible = false; if (!c.roll.visible) for (const k of b) if (c.tops[k]) { c.tops[k].visible = true; c.tops[k].position.set(-.12, y, 0); y += .014; }
      c.chef.update(dt, { hips: cut || wrap ? 1 : 0, chop: chop ? 1 : 0, cheer: c.rollT > .3 }, 8);
      c.cam(V(.1 + Math.sin(c.t * .4) * .04, 1.92, 1.72), V(.16, 1.17, -.3), 5, dt); c.focus = 1.8;
    }
  },

  // ---------------------------------------------------------------- kayıp çocuk
  kayip: {
    place: 'sahil', fov: 40,
    build(c) {
      const hex = h => parseInt(h.slice(1), 16);
      c.ppl = c.s.people.map((p, i) => {
        const a = c.actor([PERSON.emma, PERSON.hannah, PERSON.priya][(i * 2 + (i >> 2)) % 3], { shirt: hex(p.shirt), pants: [0x3a3a48, 0x4a4038, 0x2c3a52][i % 3], shoe: 0xd8d0c4, pattern: 5 });
        a.at((i % 6 - 2.5) * 1.28 + (i < 6 ? .62 : 0), 0, i < 6 ? -2.1 : 0, ((i * 5) % 7 - 3) * .11); if (p.hat) a.wear('Head', props.hat(hex(p.hat), .19), 0, .14, .0); if (p.glasses) a.wear('Head', props.glasses(), 0, .075, .118); if (p.bag) a.wear('RightHand', props.bag(hex(p.bag)), 0, -.03, .01); return a;
      });
      c.kid = c.actor(PERSON.carlos, { shirt: 0x2f8fd0, pants: 0x34507a, shoe: 0xf2f2f2, pattern: 0 }, { scale: .62 }).at(-3.0, 0, 1.75, 2.35); c.me = c.actor(c.player, KIT.ksk).at(-3.75, 0, 1.35, 2.2);
      c.ring = part(c.scene, torus(.46, .035, 40), glow(0xffd23a, 3), 0, .03, 0, 1, 1, 1, HALF); c.ring.castShadow = false; c.pin = part(c.scene, 'cone', glow(0xffc21a, 1.6), 0, 2.2, 0, .13, .26, .13, Math.PI); c.pin.castShadow = false;
    },
    pick(c, x, y) { let best = 0, bd = 1e9; c.ppl.forEach((a, i) => { const [u, v] = c.project(a.holder.position.clone().setY(1)); const d = Math.hypot(u - x, (v - y) * .6); if (d < bd) { bd = d; best = i; } }); return bd < 90 ? { x: 60 + (best % 6) * 140 + 70, y: best < 6 ? 220 : 420 } : { y: 0 }; },
    frame(c, s, dt) {
      const won = c.ended && s.sel === s.target; c.ppl.forEach((a, i) => { if (won && i === s.target) a.yaw = -.35; a.update(dt, { cheer: won && i === s.target, hips: i % 5 === 3 && !s.people[i].bag }, 6); });
      const p = c.ppl[s.sel].holder.position; c.ring.position.x = damp(c.ring.position.x, p.x, 18, dt); c.ring.position.z = damp(c.ring.position.z, p.z, 18, dt); c.pin.position.set(c.ring.position.x, 2.2 + Math.sin(c.t * 5) * .05, c.ring.position.z); c.pin.rotation.y = c.t * 2;
      if (won) { const k = c.kid.holder.position; c.kid.speed = 3; k.x = damp(k.x, p.x, 1.6, dt); k.z = damp(k.z, p.z + .5, 1.6, dt); c.kid.yaw = Math.atan2(p.x - k.x, p.z - k.z); } c.kid.update(dt, { cry: !won, cheer: won }); c.me.update(dt, { hips: 1 });
      c.cam(V(Math.sin(c.t * .2) * .2, 2.35, 6.9), V(0, .98, -.4), 5, dt); c.focus = 0;
    }
  },

  // ---------------------------------------------------------------- turist
  turist: {
    place: 'sahil', fov: 32,
    build(c) {
      const a = c.tour = c.actor(PERSON.leo, { shirt: 0xe8743a, pants: 0xc8b48e, shoe: 0x7a5a3a, pattern: 3 }).at(-1.05, 0, 0, .26); a.wear('Head', props.hat(0xf0e0a8, .19), 0, .155, .005); a.wear('Head', props.glasses(), 0, .078, .124);
      const cam = new T.Group(); part(cam, 'box', 0x1b1d20, 0, 0, 0, .13, .085, .055); part(cam, 'cyl', mat(0x101214, { roughness: .2 }), 0, 0, .05, .036, .06, .036, HALF); a.wear('Spine2', cam, 0, -.06, .17);
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 340; const g = cv.getContext('2d'); g.fillStyle = '#efe6cf'; g.fillRect(0, 0, 512, 340); g.fillStyle = '#8fc4d8'; g.beginPath(); g.moveTo(0, 130); g.bezierCurveTo(140, 60, 330, 210, 512, 110); g.lineTo(512, 210); g.bezierCurveTo(340, 290, 150, 170, 0, 230); g.fill(); g.strokeStyle = '#d8b98a'; g.lineWidth = 5; for (let i = 0; i < 14; i++) { g.beginPath(); g.moveTo(i * 40, i % 2 ? 0 : 240); g.lineTo(i * 40 + 26, i % 2 ? 100 : 340); g.stroke(); } g.fillStyle = '#b8322a'; g.font = '800 34px Arial'; g.fillText('İZMİR', 28, 48); for (const [x, y] of [[120, 80], [330, 290], [410, 80]]) { g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); }
      const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; const paper = new T.PlaneGeometry(.52, .35, 8, 1), p = paper.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.abs((i % 9) % 2 - .5) * .03); paper.computeVertexNormals();
      c.paper = part(a.holder, paper, new T.MeshStandardMaterial({ map: t, side: T.DoubleSide, roughness: .9 }), 0, 1.16, .44, 1, 1, 1, -.62, 0, 0); c.pass = [0, 1, 2].map(i => { const w = c.actor([0, 5, 1][i], null); w.x = -9 + i * 7; w.d = i % 2 ? -1 : 1; return w; });
    },
    frame(c, s, dt) {
      const ok = s.fbT > 0 && s.fb === 'Doğru!', bad = s.fbT > 0 && !ok; c.tour.update(dt, { map: !ok, cheer: ok, hurt: bad ? .35 : 0 }, 8); c.paper.visible = !ok; c.tour.bend('Head', Math.sin(c.t * 1.7) * .05, Math.sin(c.t * .9) * .14);
      c.pass.forEach((w, i) => { w.x += w.d * 1.2 * dt; if (Math.abs(w.x) > 11) w.d *= -1; w.at(w.x, 0, -2.4 - i * .5, w.d * HALF); w.speed = 1.2; w.update(dt); });
      c.cam(V(.15 + Math.sin(c.t * .3) * .06, 1.5, 3.7), V(-.02, 1.22, 0), 4, dt); c.focus = 3.8;
    }
  },

  // ---------------------------------------------------------------- simitçinin tablası
  simit: {
    place: 'sahil', fov: 42,
    build(c) {
      c.me = c.actor(c.player, KIT.ksk); const b = c.basket = new T.Group(), m = mat(0xb98248, { roughness: .95 }); part(b, new T.CylinderGeometry(.46, .34, .26, 22, 1, true), new T.MeshStandardMaterial({ color: 0xb98248, side: T.DoubleSide, roughness: .95 })); part(b, 'cyl', m, 0, -.12, 0, .34, .02, .34); for (const y of [-.06, .05, .13]) part(b, torus(.4 + y * .5, .018), 0x8a5a2a, 0, y, 0, 1, 1, 1, HALF); c.scene.add(b);
      c.inside = Array.from({ length: 14 }, (_, i) => { const s = props.simit(); s.position.set(Math.cos(i * 2.4) * .17, -.07 + Math.floor(i / 4) * .05, Math.sin(i * 2.4) * .17); s.rotation.x = HALF + .3 * Math.sin(i); s.visible = false; b.add(s); return s; });
      const cart = new T.Group(); part(cart, 'box', 0xb8272c, 0, .75, 0, 1.3, .5, .7); part(cart, 'box', 0xf3e6c4, 0, 1.03, 0, 1.4, .05, .8); for (const s of [-1, 1]) part(cart, torus(.27, .035), 0x20201e, s * .45, .3, .38); const t = part(cart, new T.PlaneGeometry(1.2, .32), board('GEVREK', { bg: '#b8272c', font: 96 }), 0, .77, .36); for (let i = 0; i < 6; i++) { const s = props.simit(); s.position.set(-.5 + i * .2, 1.09, (i % 2) * .2 - .1); s.rotation.x = HALF; cart.add(s); } cart.position.set(-4.35, 0, -.9); cart.rotation.y = .35; c.scene.add(cart);
      c.seller = c.actor(PERSON.andre, KIT.chef).at(-3.3, 0, -1.3, .5); c.seller.wear('Head', props.cap(0xf4f2ea), 0, .12, .01); c.items = new Map(); c.gulls = new Map(); c.X = x => (x - 480) / 98; c.Y = y => 1.02 + (455 - y) / 98;
    },
    map: (x, y) => V((x - 480) / 98, 1.02 + (455 - y) / 98, 0),
    pool(c, m, list, make) { for (const o of list) if (!o.done && !m.has(o)) { const g = make(); c.scene.add(g); m.set(o, g); } },
    frame(c, s, dt) {
      const x = c.X(s.x), v = dt ? (x - (c.px ?? x)) / dt : 0; if (dt) c.px = x; c.me.at(x, 0, -.12, Math.abs(v) > .6 ? Math.sign(v) * 1.05 : 0); c.me.speed = Math.abs(v) > .6 ? Math.min(6, Math.abs(v)) : 0; c.me.update(dt, { carry: 1, cheer: c.ended && s.caught >= 14 }); c.basket.position.set(x, 1.0, .32); c.basket.rotation.z = damp(c.basket.rotation.z, -clamp(v * .03, -.25, .25), 10, dt); c.inside.forEach((o, i) => o.visible = i < s.caught);
      if (s.caught > (c.n || 0)) { c.n = s.caught; c.sparks(V(x, 1.25, .32), 0xffd98a, 8); }
      this.pool(c, c.items, s.items, () => props.simit()); for (const [o, g] of c.items) { if (o.done && !(o.gull && s.gulls.includes(o.gull) && Math.abs(o.gull.x) < 1100)) { c.scene.remove(g); c.items.delete(o); continue; } if (o.gull) g.position.set(c.X(o.gull.x), c.Y(o.gull.y) - .25, .3); else g.position.set(c.X(o.x), c.Y(o.y), .3); g.scale.setScalar(1.35); g.rotation.set(o.r * .7, o.r, 0); }
      this.pool(c, c.gulls, s.gulls, () => props.gull()); for (const [o, g] of c.gulls) { if (Math.abs(o.x - 480) > 900) { c.scene.remove(g); c.gulls.delete(o); continue; } g.position.set(c.X(o.x), c.Y(o.y) + Math.sin(c.t * 2 + o.y) * .08, .3); g.rotation.y = o.vx > 0 ? HALF : -HALF; g.flap(c.t * 11 + o.y); }
      c.seller.update(dt, { cry: c.ended ? 0 : .5 + .5 * Math.sin(c.t), cheer: c.ended && s.caught >= 14 }, 6); c.cam(V(x * .06, 1.9, 8.6), V(0, 2.75, 0), 4, dt); c.focus = 0;
    }
  },

  // ---------------------------------------------------------------- sokak müzisyeni
  ezgi: {
    place: 'sokak', fov: 36,
    build(c) {
      const a = c.star = c.actor(PERSON.carlos, { shirt: 0x2f7d70, pants: 0x25303c, shoe: 0x5a3a28, pattern: 1 }).at(-1.35, 0, -.3, .3); a.wear('Head', props.hat(0x2a2320, .15), 0, .15, .005); const g = props.guitar(); g.position.set(.0, 1.02, .19); g.rotation.set(0, 0, .3); a.holder.add(g); c.guitar = g;
      c.me = c.actor(c.player, KIT.ksk).at(1.75, 0, -.75, -.45); c.crowd = [[-3.3, -1.6, .8], [.3, -2.2, -.15], [3.2, -1.3, -.8], [1.1, -2.5, -.2]].map(([x, z, y], i) => c.actor([0, 5, 3, 4][i], null).at(x, 0, z, y));
      const cs = new T.Group(); part(cs, 'box', 0x1d1a18, 0, .06, 0, 1.15, .1, .42); part(cs, 'box', 0x7a1f2c, 0, .115, 0, 1.05, .01, .34); for (let i = 0; i < 16; i++) part(cs, 'cyl', mat(i % 2 ? 0xd9b04a : 0xc9ced2, { metalness: .9, roughness: .3 }), Math.cos(i * 2.4) * .35, .125, Math.sin(i * 1.9) * .12, .022, .006, .022); cs.position.set(-1.3, 0, .75); cs.rotation.y = .15; c.scene.add(cs);
      // Notaların ışıklı taşları: A S D F
      c.pads = [0xff5a5a, 0xffc23a, 0x4fe08a, 0x5aa8ff].map((h, i) => { const m = new T.MeshStandardMaterial({ color: h, emissive: h, emissiveIntensity: .25, roughness: .4 }); const p = part(c.scene, 'cyl', m, -.15 + i * .72, .03, .35, .3, .06, .3); part(p, torus(.98, .06), 0xf4ead2, 0, .5, 0, 1, 1, 1 / .06 * .06, HALF); return p; });
    },
    frame(c, s, dt) {
      c.star.update(dt, { guitar: 1 }); c.star.bend('Spine1', 0, Math.sin(c.t * 2.2) * .06); c.star.bend('RightForeArm', Math.sin(c.t * (s.lit >= 0 ? 22 : 7)) * (s.lit >= 0 ? .2 : .06)); c.guitar.rotation.x = Math.sin(c.t * 2.2) * .02;
      c.pads.forEach((p, i) => { const on = s.lit === i, m = p.material; m.emissiveIntensity = damp(m.emissiveIntensity, on ? 6 : .25, on ? 40 : 7, dt); p.position.y = damp(p.position.y, on ? .1 : .03, 18, dt); if (on && c.lit !== i) c.sparks(V(p.position.x, .25, .35), m.color.getHex(), 14); }); c.lit = s.lit;
      c.me.update(dt, { hips: s.playing, cheer: !s.playing && s.lit >= 0 }); c.crowd.forEach((a, i) => { a.update(dt, { cheer: s.lit >= 0 && i % 2, phone: i === 1 }); a.bend('Spine1', 0, 0, Math.sin(c.t * 2.2 + i) * .05); });
      c.cam(V(.25 + Math.sin(c.t * .25) * .2, 1.8, 6.3), V(.1, .37, -.2), 3, dt); c.focus = 6.4;
    }
  },

  // ---------------------------------------------------------------- terazi
  terazi: {
    place: 'sokak', fov: 38,
    build(c) {
      VIEWS.sogus.stand(c, 'KURUYEMİŞ · LOKUM · BAHARAT'); c.chef = c.actor(PERSON.carlos, { ...KIT.chef, shirt: 0x2f5a46 }).at(1.34, 0, -1.05, -.35);
      const br = mat(0xc99a3c, { metalness: .4, roughness: .3 }); part(c.scene, 'cyl', br, 0, 1.01, 0, .17, .05, .17); part(c.scene, 'cyl', br, 0, 1.3, 0, .022, .6, .022); part(c.scene, 'ball', br, 0, 1.63, 0, .045, .05, .045); c.beam = part(c.scene, 'box', br, 0, 1.58, 0, 1.36, .028, .03);
      c.pans = [-1, 1].map(k => { const g = new T.Group(); part(g, new T.SphereGeometry(.24, 26, 8, 0, Math.PI * 2, Math.PI * .62, Math.PI * .38), new T.MeshStandardMaterial({ color: 0xc99a3c, metalness: .4, roughness: .34, side: T.DoubleSide }), 0, -.17, 0); part(g, torus(.222, .008), br, 0, -.26, 0, 1, 1, 1, HALF); for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + .5; const r = part(g, 'cyl', br, Math.cos(a) * .11, -.13, Math.sin(a) * .11, .004, .34, .004); r.quaternion.setFromUnitVectors(V(0, 1, 0), V(-Math.cos(a) * .222, .26, -Math.sin(a) * .222).normalize()); } c.scene.add(g); return g; });
      c.nuts = [[0xb0703a, 1.5, .7], [0x9a5f32, 1, 1], [0x9aa04a, 1.3, .8]].map(([h, sx, sy]) => { const I = new T.InstancedMesh(new T.SphereGeometry(.021, 10, 7).scale(sx, sy, 1), mat(h, { roughness: .55 }), 110), M = new T.Matrix4(), q = new T.Quaternion(); for (let i = 0; i < 110; i++) { const k = i / 110, r = Math.sqrt((i * .618) % 1) * .17 * (1 - k * .55); M.compose(V(Math.cos(i * 2.4) * r, -.36 + k * .13 + .06 * (r / .17) ** 2, Math.sin(i * 2.4) * r), q.setFromEuler(new T.Euler(i, i * 2, i * 3)), V(1, 1, 1)); I.setMatrixAt(i, M); } I.castShadow = true; c.pans[0].add(I); return I; });
      c.w = c.s.weights.map((w, i) => { const g = new T.Group(), r = .032 + i * .0085; part(g, 'cyl', br, 0, r * .9, 0, r, r * 1.8, r); part(g, 'cyl', br, 0, r * 2, 0, r * .4, r * .5, r * .4); part(g, 'ball', br, 0, r * 2.4, 0, r * .5, r * .36, r * .5); c.scene.add(g); return g; });
      const sacks = [0xb0703a, 0x9a5f32, 0x9aa04a, 0xe6d6b0, 0xc8862e]; for (let i = 0; i < 5; i++) { const x = -1.9 + i * .95; part(c.scene, 'cyl', 0xcdb88c, x, .32, .85, .3, .64, .3); part(c.scene, 'ball', sacks[i], x, .62, .85, .27, .12, .27); }
    },
    map: (x, y) => V((x - 480) / 390, 1.58 - (y - 168) / 390, .1),
    frame(c, s, dt) {
      const tilt = clamp((s.total - s.order) * .32, -42, 42) / 390; c.a = damp(c.a || 0, tilt, 6, dt); c.beam.rotation.z = -c.a / .66; c.pans.forEach((p, i) => p.position.set((i ? 1 : -1) * .66, 1.58 - (i ? 1 : -1) * c.a, 0)); c.nuts.forEach((n, i) => n.visible = i === s.round);
      c.w.forEach((g, i) => { const list = [...s.chosen], j = list.indexOf(i), to = j >= 0 ? V(.66 + Math.cos(j * 2.4) * .085 * (list.length > 1), 1.58 - c.a - (list.length > 1 ? .335 : .39), Math.sin(j * 2.4) * .075) : V(-.36 + i * .18, .985, .33); g.position.lerp(to, 1 - Math.exp(-12 * dt)); });
      const ok = s.total === s.order; if (ok && !c.ok) c.sparks(V(0, 1.7, .1), 0xffe08a, 22); c.ok = ok; c.chef.update(dt, { hips: !ok, cheer: ok }, 8); c.cam(V(Math.sin(c.t * .3) * .05, 1.72, 2.35), V(0, 1.24, 0), 4, dt); c.focus = 2.4;
    }
  },

  // ---------------------------------------------------------------- vapur fotoğrafı
  kadraj: {
    place: 'sahil', fov: 30,
    build(c) { const src = c.world.ferry; c.ship = src.group ? src.group.clone(true) : src.clone(true); c.ship.traverse(o => { o.layers.enable(0); o.matrixAutoUpdate = true; }); c.ship.rotation.set(0, 0, 0); c.scene.add(c.ship); c.birds = Array.from({ length: 7 }, (_, i) => { const g = props.gull(); g.scale.setScalar(1.6); c.scene.add(g); return g; }); c.fl = 0; c.dirx = 1; },
    frame(c, s, dt) {
      const D = 74, half = Math.tan(this.fov * Math.PI / 360) * D * 16 / 9; const x = (s.x - 480) / 480 * half, v = x - (c.px ?? x); if (Math.abs(v) > .001) c.dirx = Math.sign(v); c.px = x;
      c.ship.position.set(x, -.75 + Math.sin(c.t * .8) * .12, 5 - D); c.ship.rotation.set(0, c.dirx > 0 ? 0 : Math.PI, Math.sin(c.t * .6) * .008);
      c.birds.forEach((g, i) => { const a = c.t * (.3 + i * .03) + i * 1.3; g.position.set(x + Math.cos(a) * (7 + i), 6 + i * .7 + Math.sin(a * 2), 5 - D + Math.sin(a) * 8); g.rotation.y = -a; g.flap(c.t * 9 + i * 2); });
      if (s.freeze > .56 && !c.snapped) { c.snapped = true; c.fl = 1; } if (s.freeze <= 0) c.snapped = false; c.fl = Math.max(0, c.fl - dt * 3.5); c.flash.material.opacity = c.fl * .8;
      c.cam(V(0, 2.2, 5), V(0, 3.4, -60), 20, dt); c.focus = 0;
    }
  }
};

// ------------------------------------------------------------------ sahne yöneticisi
export function createEventStage({ renderer, lens, world, getPlayer = () => null }) {
  const kit = world.kit; let live = null;
  const ids = ['emma_casual', 'carlos_casual', 'andre_casual', 'hannah_casual', 'leo_smart', 'priya_casual'];
  const seat = V(), prj = V();

  function open(id, game) {
    const def = VIEWS[id], people = kit?.people || [];
    if (!def || people.length < 6 || people.slice(0, 6).some(a => !a.template)) return null; // modeller inmediyse 2B yedek çizim
    try { return start(def, game, people); } catch (e) { console.warn('3B olay sahnesi kurulamadı, 2B çizim kullanılıyor:', e); live?.close(); return null; }
  }

  function start(def, game, people) {
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(def.fov, 16 / 9, .1, 7000);
    scene.fog = world.scene.fog.clone(); scene.fog.density = Math.min(scene.fog.density, .0011); scene.background = world.scene.background; scene.environment = world.scene.environment; scene.environmentIntensity = world.scene.environmentIntensity;
    const night = kit.sun.intensity < 1, hemi = kit.hemi.clone(), sun = new T.DirectionalLight(kit.sun.color, kit.sun.intensity);
    if (night) { hemi.intensity = 1.0; sun.color.set(0xffd9ae); sun.intensity = 2.1; } // gece: sahne sokak lambasıyla aydınlanır
    const dir = night ? V(.45, .8, .5) : kit.sky.material.uniforms.sunDir.value.clone(); dir.y = Math.max(dir.y, .3); dir.normalize();
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 90 }); sun.shadow.bias = -.0003; sun.shadow.normalBias = .025; sun.shadow.radius = 3; scene.add(hemi, sun, sun.target);
    const sky = new T.Mesh(kit.sky.geometry, kit.sky.material); sky.frustumCulled = false; sky.renderOrder = 900; scene.add(sky);
    const place = buildPlace(scene, kit, def.place);
    const flash = new T.Mesh(new T.PlaneGeometry(4, 4), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false })); flash.position.z = -.5; flash.renderOrder = 999; camera.add(flash); scene.add(camera);

    // Vuruş kıvılcımları / toz
    const N = 90, pg = new T.InstancedMesh(new T.OctahedronGeometry(.022), new T.MeshBasicMaterial({ color: 0xffffff }), N), P = Array.from({ length: N }, () => ({ t: 1, p: V(), v: V() })), M = new T.Matrix4(), Q = new T.Quaternion(), S = V(), col = new T.Color(); let pi = 0; pg.frustumCulled = false; for (let i = 0; i < N; i++) { pg.setMatrixAt(i, M.makeScale(0, 0, 0)); pg.setColorAt(i, col); } scene.add(pg);
    const own = getPlayer(), actors = [];
    const c = {
      scene, camera, world, game, place, flash, t: 0, shake: 0, focus: 0, fov: def.fov, ended: false,
      player: Math.max(0, ids.indexOf(own)) || (own === ids[0] ? 0 : PERSON.andre),
      get s() { return game.s; },
      actor(i, look, o) { const a = new Actor(scene, people[i], look || randomLook(actors.length), o); actors.push(a); return a; },
      sparks(at, color, n) { for (let i = 0; i < n; i++) { const q = P[pi], k = pi++ % N; pi %= N; q.t = 0; q.life = .35 + Math.random() * .3; q.p.copy(at); q.v.set(Math.random() - .5, Math.random() * .9, Math.random() - .3).multiplyScalar(4.4); pg.setColorAt(k, col.set(color).multiplyScalar(2.2)); } pg.instanceColor.needsUpdate = true; },
      cam(pos, look, k, dt) { if (!c.camPos) { c.camPos = pos.clone(); c.camLook = look.clone(); } else { const u = 1 - Math.exp(-k * dt); c.camPos.lerp(pos, u); c.camLook.lerp(look, u); } },
      sunAt(x, z) { const s = 26 / 2048 * 8; seat.set(Math.round(x / s) * s, 0, z); sun.target.position.copy(seat); sun.position.copy(seat).addScaledVector(dir, 40); },
      project(p) { prj.copy(p).project(camera); const w = innerWidth, h = innerHeight, k = Math.min(w / 960, h / 540); return [480 + prj.x * w / 2 / k, 270 - prj.y * h / 2 / k]; }
    };
    c.sunAt(0, 0); def.build(c);

    // Tek sahne açıkken çözünürlük kendi hızına göre ayarlanır; kapanınca dünyanınki geri gelir.
    const before = { scale: lens?.scale, auto: renderer.shadowMap.autoUpdate }; let scale = Math.max(.8, before.scale || 1), slow = 0, fast = 0, last = 0, ready = false, closed = false, skip = 0;
    if (lens) lens.scale = scale;
    function draw() {
      const w = innerWidth, h = innerHeight, F = c.fov * Math.PI / 360; camera.aspect = w / h;
      // 960×540 oyun alanı her pencere oranında ekranın içinde kalır.
      camera.fov = 2 * Math.atan(Math.tan(F) * Math.max(1, h / w * 16 / 9)) * 180 / Math.PI; camera.updateProjectionMatrix();
      if (c.camPos) { const k = c.shake * .055; camera.position.copy(c.camPos).add(S.set(Math.sin(c.t * 71) * k, Math.sin(c.t * 93 + 1) * k, 0)); camera.lookAt(c.camLook); }
      camera.updateMatrixWorld(); sky.position.copy(camera.position);
      if (--skip <= 0) { renderer.shadowMap.needsUpdate = true; skip = slow > 4 ? 2 : 1; }
      if (lens) { lens.setFocus(c.focus, 2.2, c.focus > 0 ? .55 : 0); lens(scene, camera, kit.sky); } else renderer.render(scene, camera);
    }
    function frame(dt, ended) {
      if (closed) return; c.ended = ended; c.t += dt; c.shake = Math.max(0, c.shake - dt * 3.6); kit.water.uniforms.time.value += dt;
      def.frame(c, game.s, dt);
      for (let i = 0; i < N; i++) { const q = P[i]; if (q.t >= 1) continue; q.t += dt / q.life; q.v.y -= 9 * dt; q.p.addScaledVector(q.v, dt); const k = Math.max(0, 1 - q.t); pg.setMatrixAt(i, M.compose(q.p, Q, S.setScalar(k))); } pg.instanceMatrix.needsUpdate = true;
      draw();
      const now = performance.now(), ms = now - last; last = now;
      if (lens && ms < 400) { slow = ms > 24 ? slow + 1 : Math.max(0, slow - 1); fast = ms < 18.5 ? fast + 1 : 0; if (slow > 14 && scale > .6) { scale = Math.max(.6, scale - .1); lens.scale = scale; slow = 0; } else if (fast > 240 && scale < 1) { scale = Math.min(1, scale + .05); lens.scale = scale; fast = 0; } }
    }
    live = {
      get ready() { return ready; }, frame, camera, scene, ctx: c,
      map: def.map ? (x, y) => c.project(def.map(x, y, game.s)) : (x, y) => [x, y],
      pick: def.pick ? (x, y) => def.pick(c, x, y) : null,
      close() {
        if (closed) return; closed = true; live = null; if (lens) { lens.setFocus(0, 4, 0); lens.scale = before.scale; } renderer.shadowMap.needsUpdate = true; sun.shadow.dispose();
        for (const a of actors) { a.mixer.stopAllAction(); a.root.traverse(o => { if (o.isSkinnedMesh) o.skeleton.dispose(); if (o.name === 'Outfit_original') o.material.dispose(); }); }
      }
    };
    const me = live;
    // İlk kareden önce gölgelendiriciler arka planda derlenir; oyun saati o zamana dek bekler.
    def.frame(c, game.s, 0); camera.position.copy(c.camPos); camera.lookAt(c.camLook);
    const go = () => { if (!closed) { ready = true; last = performance.now(); } };
    Promise.race([renderer.compileAsync(scene, camera), new Promise(r => setTimeout(r, 4000))]).then(() => { if (!closed) draw(); }).then(go, go);
    return me;
  }
  const LOOKS = [[0xc8b08a, 0x6a88a6], [0x5a7a9c, 0xb09a78], [0xe8c0c0, 0xd8cbb5], [0x6e6b52, 0xc0b098], [0x8a5a34, 0x2e2925], [0xd5c7b4, 0x3a4a5c], [0x5d6644, 0x4a5a74]];
  const randomLook = i => ({ shirt: LOOKS[i % 7][0], pants: LOOKS[i % 7][1], shoe: 0xd8d0c4, pattern: [5, 3, 5, 0][i % 4] });
  return { open, get live() { return live; }, has: id => !!VIEWS[id] };
}
