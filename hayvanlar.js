// Sokak kedileri ve köpekleri: sahilde ve çarşıda dolaşır, oturur, etrafa bakar.
// Kediler oyuncu yaklaşınca bazen kaçar, bazen durup bakar; köpekler yaklaşıp kuyruk sallar, biraz peşinden gelir.
// Modeller basit şekillerden kurulur (dış dosya yok). Uzaktakiler çizilmez ve güncellenmez.
import * as T from './vendor/three.module.min.js';
import { sfx } from './ses.js';
import { fame } from './olaylar.js';

const CATS = [
  { body: 0xd98b3a, belly: 0xf3e2c8 }, { body: 0x1e1e20, belly: 0x1e1e20 }, { body: 0xeeeeea, belly: 0xeeeeea },
  { body: 0x8a8a8c, belly: 0xe8e6e0 }, { body: 0x6b4a32, belly: 0xd8c2a0 }, { body: 0xc9a06a, belly: 0xf2ebe0 }
];
const DOGS = [{ body: 0xc9a77a, belly: 0xe6d3b4 }, { body: 0x7a5232, belly: 0xc9a77a }, { body: 0x2a2624, belly: 0xb07a4a }, { body: 0xe9e4da, belly: 0xe9e4da }];

const mats = new Map();
const mat = (c, r = .9) => { const k = c + '|' + r; if (!mats.has(k)) mats.set(k, new T.MeshStandardMaterial({ color: c, roughness: r })); return mats.get(k); };

function build(kind, look) {
  const cat = kind === 'kedi';
  const P = cat
    ? { L: .42, R: .075, head: .068, snout: .028, leg: .16, tail: .3, legR: .016 }
    : { L: .78, R: .14, head: .115, snout: .09, leg: .36, tail: .3, legR: .035 };
  const root = new T.Group(), body = new T.Group(); root.add(body);
  const add = (parent, geo, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o; };
  const by = P.leg + P.R * .7;
  body.position.y = by;
  const torso = add(body, new T.CapsuleGeometry(P.R, P.L - 2 * P.R, 4, 10), mat(look.body));
  torso.rotation.x = Math.PI / 2;
  add(body, new T.SphereGeometry(P.R * .82, 10, 8), mat(look.belly), 0, -P.R * .25, P.L * .22).scale.set(1, .8, 1.3);
  // Baş
  const head = new T.Group(); head.position.set(0, P.R * (cat ? 1.0 : .9), P.L / 2 + P.head * .2); body.add(head);
  add(head, new T.SphereGeometry(P.head, 12, 10), mat(look.body)).scale.set(1, .92, cat ? .95 : 1.05);
  const sn = add(head, cat ? new T.SphereGeometry(P.snout, 8, 6) : new T.BoxGeometry(P.snout * .9, P.snout * .75, P.snout * 1.3), mat(look.belly), 0, -P.head * .3, P.head * .85);
  if (!cat) sn.position.z = P.head + P.snout * .45;
  add(head, new T.SphereGeometry(cat ? .008 : .016, 6, 4), mat(0x151515, .4), 0, -P.head * .2, cat ? P.head + P.snout * .8 : P.head + P.snout * 1.05);
  for (const s of [-1, 1]) {
    add(head, new T.SphereGeometry(cat ? .01 : .015, 6, 4), mat(cat ? 0x9bbf3a : 0x1a1410, .3), s * P.head * .42, P.head * .2, P.head * .82);
    const ear = add(head, new T.ConeGeometry(P.head * (cat ? .42 : .38), P.head * (cat ? .7 : .8), 4), mat(look.body), s * P.head * .55, P.head * .85, -P.head * .05);
    ear.rotation.z = -s * (cat ? .25 : .35);
    if (!cat && s > 0) add(ear, new T.BoxGeometry(.035, .022, .006), mat(0xf2c51a, .5), 0, -.02, .03); // belediye küpesi
  }
  // Bacaklar (kalçadan sallanır)
  const legs = [];
  for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const pivot = new T.Group(); pivot.position.set(x * P.R * .55, -P.R * .3, z * P.L * .32); body.add(pivot);
    const len = P.leg + P.R * .4;
    add(pivot, new T.CylinderGeometry(P.legR, P.legR * .85, len, 6), mat(z > 0 ? look.belly : look.body), 0, -len / 2, 0);
    legs.push(pivot);
  }
  // Kuyruk
  const tail = new T.Group(); tail.position.set(0, P.R * .4, -P.L / 2 + P.R * .2); body.add(tail);
  add(tail, new T.CylinderGeometry(P.legR * (cat ? .9 : 1), P.legR * .5, P.tail, 6), mat(look.body), 0, P.tail / 2, 0);
  tail.rotation.x = cat ? -.5 : -1.0;
  root.userData = { body, head, legs, tail, by, P };
  return root;
}

function makeHeartTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.fillStyle = '#ff5a79';
  g.beginPath();
  g.moveTo(32, 50); g.bezierCurveTo(10, 36, 8, 16, 22, 14); g.bezierCurveTo(28, 13, 32, 20, 32, 22);
  g.bezierCurveTo(32, 20, 36, 13, 42, 14); g.bezierCurveTo(56, 16, 54, 36, 32, 50);
  g.fill();
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}

export function createAnimals({ scene, canWalk, heightAt, homes = [], lowPower = false }) {
  let seed = 4021;
  const rnd = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; };
  const list = [];
  const limit = lowPower ? 6 : 14;
  const count = { sahil: 0, carsi: 0 };
  homes.slice(0, limit).forEach(([hx, hz, where], i) => {
    const n = count[where]++;
    // Çarşıda çoğunlukla kedi, sahilde kedi ve köpek karışık.
    const kind = where === 'carsi' ? (n % 3 === 2 ? 'kopek' : 'kedi') : (n % 2 ? 'kopek' : 'kedi');
    const look = kind === 'kedi' ? CATS[i % CATS.length] : DOGS[i % DOGS.length];
    const obj = build(kind, look);
    const a = { id: 'hayvan-' + i, kind, obj, x: hx, z: hz, hx, hz, yaw: rnd() * 6.28, state: 'idle', t: 1 + rnd() * 4, tx: hx, tz: hz, speed: 0, phase: rnd() * 6, follow: 0, flee: 0, fedCount: 0, petCool: 0,
      range: where === 'carsi' ? 14 : 22, walk: kind === 'kedi' ? .55 : .95, run: kind === 'kedi' ? 2.6 : 2.2 };
    // Ev noktası yürünemiyorsa yakında yer ara.
    for (let k = 0; k < 12 && !canWalk(a.x, a.z); k++) { a.x = hx + (rnd() - .5) * 6; a.z = hz + (rnd() - .5) * 6; }
    a.hx = a.x; a.hz = a.z;
    obj.position.set(a.x, heightAt(a.x, a.z), a.z); obj.rotation.y = a.yaw;
    scene.add(obj); list.push(a);
  });

  // 1705 Sk. No. 26 bahçe kapısında karşılayan sarman kedi (beslenen hayvan >= 2 olunca görünür)
  const homeCatObj = build('kedi', CATS[0]);
  const homeCat = { id: 'hayvan-ev', kind: 'kedi', obj: homeCatObj, x: 229.2, z: -1027.8, hx: 229.2, hz: -1027.8, yaw: .6, state: 'idle', t: 3, tx: 229.2, tz: -1027.8,
    speed: 0, phase: 0, follow: 0, flee: 0, fedCount: 0, petCool: 0, range: 4, walk: .5, run: 2.2, isHomeCat: true, unlocked: false };
  homeCatObj.position.set(homeCat.x, heightAt(homeCat.x, homeCat.z), homeCat.z);
  homeCatObj.visible = false;
  scene.add(homeCatObj);
  list.push(homeCat);

  const heartMat = new T.SpriteMaterial({ map: makeHeartTexture(), transparent: true, depthWrite: false, opacity: 0 });
  const heart = new T.Sprite(heartMat);
  heart.scale.set(.28, .28, .28); heart.visible = false; scene.add(heart);
  let heartT = 1, heartOrigin = new T.Vector3();
  function showHeart(x, y, z) {
    heartOrigin.set(x, y + .65, z); heartT = 0; heart.visible = true;
  }

  function pickTarget(a) {
    for (let k = 0; k < 8; k++) {
      const ang = rnd() * 6.28, r = 2 + rnd() * a.range, x = a.hx + Math.cos(ang) * r, z = a.hz + Math.sin(ang) * r;
      if (canWalk(x, z)) { a.tx = x; a.tz = z; return true; }
    }
    return false;
  }

  function update(dt, camera, reduced = false) {
    if (!camera || !list.length) return;
    if (heartT < 1) {
      heartT = Math.min(1, heartT + dt / 1.1);
      heart.position.set(heartOrigin.x, heartOrigin.y + heartT * .6, heartOrigin.z);
      heart.material.opacity = 1 - heartT;
      if (heartT >= 1) heart.visible = false;
    }
    const px = camera.position.x, pz = camera.position.z;
    for (const a of list) {
      if (a.isHomeCat && !a.unlocked) { a.obj.visible = false; continue; }
      const dCam = Math.hypot(a.x - px, a.z - pz);
      a.obj.visible = dCam < 140;
      if (!a.obj.visible || reduced) continue;
      const u = a.obj.userData;
      if (a.petCool > 0) a.petCool -= dt;
      // Oyuncuya tepki (sevilmiş/beslenmiş kedi kaçmaz)
      if (dCam < 2.4 && a.state !== 'flee' && a.state !== 'pet' && a.follow <= 0 && rnd() < dt * 2) {
        if (a.kind === 'kedi' && a.fedCount === 0 && !a.isHomeCat && rnd() < .45) {
          const ax = (a.x - px) / (dCam || 1), az = (a.z - pz) / (dCam || 1);
          a.tx = a.x + ax * 6; a.tz = a.z + az * 6; a.state = 'flee'; a.t = 2.5;
        } else if (a.kind === 'kopek') { a.follow = 6; a.state = 'follow'; }
        else { a.state = 'stare'; a.t = 3; }
      }
      a.t -= dt;
      let goal = null, spd = 0;
      if (a.state === 'follow') {
        a.follow -= dt;
        if (a.follow <= 0) { a.state = 'idle'; a.t = 2; }
        else if (dCam > 1.5) { goal = [px, pz]; spd = dCam > 4 ? a.run * .85 : a.walk * 1.25; }
      } else if (a.state === 'pet') {
        if (a.t <= 0) { a.state = 'idle'; a.t = 2; }
      } else if (a.state === 'walk' || a.state === 'flee') {
        goal = [a.tx, a.tz]; spd = a.state === 'flee' ? a.run : a.walk;
        if (Math.hypot(a.tx - a.x, a.tz - a.z) < .3 || a.t < -20) { a.state = 'idle'; a.t = 2 + rnd() * 7; }
        if (a.state === 'flee' && a.t <= 0) { a.state = 'idle'; a.t = 3 + rnd() * 4; }
      } else if (a.t <= 0) {
        if (pickTarget(a)) { a.state = 'walk'; a.t = 0; } else a.t = 2;
      }
      // Hareket
      a.speed += (spd - a.speed) * Math.min(1, dt * 4);
      if (goal && a.speed > .02) {
        const target = Math.atan2(goal[0] - a.x, goal[1] - a.z);
        const turn = Math.atan2(Math.sin(target - a.yaw), Math.cos(target - a.yaw));
        a.yaw += turn * Math.min(1, dt * 5);
        const nx = a.x + Math.sin(a.yaw) * a.speed * dt, nz = a.z + Math.cos(a.yaw) * a.speed * dt;
        if (canWalk(nx, nz)) { a.x = nx; a.z = nz; }
        else { a.state = 'idle'; a.t = .5 + rnd(); a.speed = 0; }
      }
      a.obj.position.set(a.x, heightAt(a.x, a.z), a.z);
      a.obj.rotation.y = a.yaw;
      // Animasyon: bacaklar, gövde, baş, kuyruk
      const moving = a.speed > .05, k = Math.min(1, a.speed / a.walk);
      a.phase += dt * (moving ? 3 + a.speed * (a.kind === 'kedi' ? 9 : 5) : 0);
      const sw = Math.sin(a.phase) * (.45 + .25 * Math.min(1, a.speed / a.run)) * k;
      u.legs[0].rotation.x = sw; u.legs[3].rotation.x = sw; u.legs[1].rotation.x = -sw; u.legs[2].rotation.x = -sw;
      u.body.position.y = u.by + Math.abs(Math.cos(a.phase)) * .012 * k * (a.kind === 'kedi' ? 1 : 2);
      const now = performance.now() / 1000;
      if (a.state === 'stare' || a.state === 'pet' || (a.state === 'follow' && !moving)) {
        const look = Math.atan2(px - a.x, pz - a.z) - a.yaw;
        u.head.rotation.y = Math.max(-1, Math.min(1, Math.atan2(Math.sin(look), Math.cos(look))));
        u.head.rotation.z = a.state === 'pet' ? Math.sin(now * 6) * .22 : 0;
        if (a.state === 'stare' && a.t <= 0) { a.state = 'idle'; a.t = 1 + rnd() * 3; }
      } else { u.head.rotation.y = moving ? 0 : Math.sin(now * .7 + a.phase) * .6; u.head.rotation.z = 0; }
      const wag = a.kind === 'kopek' ? (a.state === 'follow' || a.state === 'pet' ? 15 : 4) : 1.5;
      u.tail.rotation.z = Math.sin(now * wag + a.phase) * (a.kind === 'kopek' ? .5 : .25);
      // Kedi uzun beklemede çömelir
      const sit = !moving && a.kind === 'kedi' && a.state === 'idle' ? Math.min(1, (a.t > 3 ? 1 : a.t / 3)) : 0;
      u.body.rotation.x = -sit * .35; u.legs[2].rotation.x += sit * .9; u.legs[3].rotation.x += sit * .9;
    }
  }
  return { update, list, homeCat, showHeart };
}

export function createPetInteraction({ animals, getPlayer, isActive, profile, inter, fishing, toast }) {
  const prompt = document.createElement('div');
  prompt.className = 'npc-prompt';
  prompt.style.bottom = '90px';
  prompt.hidden = true;
  document.body.append(prompt);

  let near = null;
  function findFood() {
    const bagIdx = profile?.bag?.findIndex(b => b.id === 'mama') ?? -1;
    if (bagIdx >= 0) return { label: 'Mama', take: () => profile.removeBagItem(bagIdx, 1) };
    if (fishing?.hasFish?.('istavrit')) return { label: 'İstavrit', take: () => fishing.takeFish('istavrit') };
    if (inter?.hasFood?.('gevrek')) return { label: 'Gevrek', take: () => inter.takeFood('gevrek') };
    return null;
  }

  function pet(a) {
    a.state = 'pet'; a.t = 3.2;
    animals.showHeart(a.x, a.obj.position.y, a.z);
    if (a.kind === 'kedi') sfx.purr?.();
    else sfx.bark?.();
    if (a.petCool <= 0) {
      a.petCool = 25;
      fame.add(3, 'Patili dost');
      toast(a.kind === 'kedi' ? 'Kedi mırlayıp başını sürttü. (+3 Ün)' : 'Köpek neşeyle kuyruk salladı! (+3 Ün)');
    } else {
      toast(a.kind === 'kedi' ? 'Mırrr...' : 'Hav! Kuyruk sallıyor.');
    }
  }

  function feed(a) {
    const food = findFood();
    if (!food) { toast('Beslemek için çantada mama, kovada istavrit ya da elinde gevrek olmalı.'); return; }
    food.take();
    a.fedCount++;
    animals.showHeart(a.x, a.obj.position.y, a.z);
    if (a.kind === 'kedi') {
      sfx.purr?.();
      a.state = 'pet'; a.t = 4;
      toast(`Kedi ${food.label.toLowerCase()} ile karnını doyurdu! (+15 Ün)`);
    } else {
      sfx.bark?.();
      a.state = 'follow'; a.follow = 120;
      toast(`Köpek ${food.label.toLowerCase()} yedi, şimdi peşinden geliyor! (+15 Ün)`);
    }
    fame.add(15, 'Patili dost besleme');
    profile?.recordFeedAnimal(a.id);
    if ((profile?.stats?.fedAnimals?.length || 0) >= 2 && !animals.homeCat.unlocked) {
      animals.homeCat.unlocked = true;
      toast('🐾 Beslediğin sarman artık 1705 Sk. No. 26 kapısında da seni karşılayacak!');
    }
  }

  window.addEventListener('keydown', e => {
    if (!isActive() || !near || e.repeat || ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
    if (e.code === 'KeyE') { e.preventDefault(); e.stopImmediatePropagation(); pet(near); }
    else if (e.code === 'KeyF') { e.preventDefault(); e.stopImmediatePropagation(); feed(near); }
  }, true);

  function update() {
    if ((profile?.stats?.fedAnimals?.length || 0) >= 2) animals.homeCat.unlocked = true;
    if (!isActive()) { prompt.hidden = true; near = null; return; }
    const p = getPlayer();
    let best = 2.4, found = null;
    for (const a of animals.list) {
      if (!a.obj.visible) continue;
      const d = Math.hypot(a.x - p.x, a.z - p.z);
      if (d < best) { best = d; found = a; }
    }
    near = found;
    if (!near) { prompt.hidden = true; return; }
    const food = findFood();
    const who = near.kind === 'kedi' ? 'Kediyi' : 'Köpeği';
    prompt.textContent = `E: ${who} sev` + (food ? `  ·  F: Besle (${food.label})` : '  ·  (Beslemek için mama/gevrek/istavrit al)');
    prompt.hidden = false;
  }

  return { update };
}
