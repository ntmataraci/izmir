import * as T from './vendor/three.module.min.js';
import { clone as cloneSkinned } from './vendor/SkeletonUtils.js';
import { dress, lookFor, KADIN, seasonVersion } from './kiyafet.js';

const v = (x, y, z) => new T.Vector3(x, y, z);

function aimBone(root, joint, child, direction) {
  const inverse = joint.parent.getWorldQuaternion(new T.Quaternion()).invert();
  const target = direction.clone().normalize().applyQuaternion(root.getWorldQuaternion(new T.Quaternion())).applyQuaternion(inverse);
  const current = child.position.clone().normalize().applyQuaternion(joint.quaternion);
  joint.quaternion.premultiply(new T.Quaternion().setFromUnitVectors(current, target));
}

function buildBike(color) {
  const g = new T.Group(), wheels = [];
  const frame = new T.MeshStandardMaterial({ color, roughness: .45, metalness: .35 });
  const dark = new T.MeshStandardMaterial({ color: 0x1c1d1f, roughness: .7 });
  const steel = new T.MeshStandardMaterial({ color: 0xb9bec2, roughness: .3, metalness: .85 });
  const tyre = new T.TorusGeometry(.32, .032, 8, 22);
  const spokes = new T.CylinderGeometry(.005, .005, .61, 4);
  for (const z of [.5, -.5]) {
    const w = new T.Group(); w.position.set(0, .34, z);
    const t = new T.Mesh(tyre, dark); t.rotation.y = Math.PI / 2; w.add(t);
    for (let k = 0; k < 4; k++) { const s = new T.Mesh(spokes, steel); s.rotation.x = k * Math.PI / 4; w.add(s); }
    g.add(w); wheels.push(w);
  }
  const tube = (ax, ay, az, bx, by, bz, r = .02, m = frame) => {
    const a = v(ax, ay, az), b = v(bx, by, bz), len = a.distanceTo(b);
    const mesh = new T.Mesh(new T.CylinderGeometry(r, r, len, 8), m);
    mesh.position.copy(a).add(b).multiplyScalar(.5);
    mesh.quaternion.setFromUnitVectors(v(0, 1, 0), b.clone().sub(a).normalize());
    mesh.castShadow = true; g.add(mesh);
  };
  // Ön teker +z yönünde
  tube(0, .34, -.5, 0, .38, 0);
  tube(0, .38, 0, 0, .84, -.12);
  tube(0, .84, -.12, 0, .8, .36);
  tube(0, .38, 0, 0, .76, .38);
  tube(0, .34, .5, 0, .98, .4, .018, steel);
  tube(0, .34, -.5, 0, .82, -.14, .015);
  tube(-.25, 1.0, .42, .25, 1.0, .42, .015, steel);
  const seat = new T.Mesh(new T.BoxGeometry(.13, .05, .24), dark); seat.position.set(0, .9, -.14); g.add(seat);
  const headLamp = new T.Mesh(new T.CylinderGeometry(.032, .032, .04, 10), new T.MeshStandardMaterial({ color: 0xfff6d8, emissive: 0xffe8a3, emissiveIntensity: 1.4 }));
  headLamp.rotation.x = Math.PI / 2; headLamp.position.set(0, .94, .46); g.add(headLamp);
  const tailLamp = new T.Mesh(new T.BoxGeometry(.05, .035, .025), new T.MeshStandardMaterial({ color: 0xff2c24, emissive: 0xff2c24, emissiveIntensity: 1.2 }));
  tailLamp.position.set(0, .82, -.2); g.add(tailLamp);
  return { group: g, wheels };
}

function buildSkateboard(deckColor) {
  const g = new T.Group(), wheels = [];
  const deckMat = new T.MeshStandardMaterial({ color: deckColor, roughness: .55 });
  const gripMat = new T.MeshStandardMaterial({ color: 0x1b1d1f, roughness: .9 });
  const metal = new T.MeshStandardMaterial({ color: 0xb2b8bc, roughness: .35, metalness: .8 });
  const wheelMat = new T.MeshStandardMaterial({ color: 0xf4d35e, roughness: .35 });
  const body = new T.Mesh(new T.BoxGeometry(.22, .018, .58), deckMat); body.position.y = .09; g.add(body);
  const grip = new T.Mesh(new T.BoxGeometry(.21, .004, .56), gripMat); grip.position.y = .101; g.add(grip);
  for (const s of [-1, 1]) {
    const tail = new T.Mesh(new T.BoxGeometry(.21, .016, .16), deckMat);
    tail.position.set(0, .112, s * .34); tail.rotation.x = -s * .28; g.add(tail);
    const truck = new T.Mesh(new T.BoxGeometry(.18, .022, .03), metal);
    truck.position.set(0, .062, s * .21); g.add(truck);
    for (const side of [-1, 1]) {
      const wh = new T.Mesh(new T.CylinderGeometry(.032, .032, .028, 12), wheelMat);
      wh.rotation.z = Math.PI / 2; wh.position.set(side * .095, .035, s * .21);
      g.add(wh); wheels.push(wh);
    }
  }
  return { group: g, wheels };
}

function buildInlineSkate(accent) {
  const g = new T.Group();
  const boot = new T.MeshStandardMaterial({ color: 0x1f2428, roughness: .6 });
  const cuff = new T.MeshStandardMaterial({ color: accent, roughness: .45 });
  const frame = new T.MeshStandardMaterial({ color: 0x9aa2a8, metalness: .7, roughness: .35 });
  const wheelMat = new T.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: .35, roughness: .35 });
  const shoe = new T.Mesh(new T.BoxGeometry(.095, .075, .24), boot); shoe.position.set(0, .09, .02); g.add(shoe);
  const top = new T.Mesh(new T.BoxGeometry(.092, .07, .1), cuff); top.position.set(0, .155, -.03); g.add(top);
  const rail = new T.Mesh(new T.BoxGeometry(.032, .02, .25), frame); rail.position.set(0, .042, .02); g.add(rail);
  for (let i = 0; i < 4; i++) {
    const w = new T.Mesh(new T.CylinderGeometry(.026, .026, .02, 10), wheelMat);
    w.rotation.z = Math.PI / 2; w.position.set(0, .026, -.07 + i * .062); g.add(w);
  }
  return g;
}

export function createCoastalNightLife({ scene, assets, paths, samplePath, coastDist, lowPower }) {
  const entities = [];
  const bikePath = paths.filter(p => p.k === 'cycleway' && p.len > 400).sort((a, b) => b.len - a.len)[0];
  const walkPaths = paths
    .filter(p => (p.k === 'footway' || p.k === 'pedestrian') && p.len > 120 && coastDist(p.pts[0][0], p.pts[0][1]) < 45)
    .sort((a, b) => b.len - a.len);

  if (!walkPaths.length) return { update() {} };

  const bikeColors = [0xe04f3e, 0x2a9d8f, 0x3a7bd5, 0xe9c46a, 0x8338ec, 0xf4a261];
  const skateColors = [0xe76f51, 0x2ec4b6, 0xf4a261, 0x72efdd, 0xe63946, 0x457b9d];

  // 1. Çocuklu aileler (akşam/gece sahilde yürüyen 24 aile = 8x)
  const familyCount = 24;
  for (let i = 0; i < familyCount; i++) {
    const path = walkPaths[i % walkPaths.length];
    const s = ((i + .35) / familyCount) * (path.len - 8) + 4;
    const dir = i % 2 ? -1 : 1;
    const speed = .96 + (i % 5) * .04;
    const twoKids = i % 3 === 1;
    const members = [
      { asset: (i * 2 + 3) % assets.length, off: -.48, scale: .99, ds: 0 },
      { asset: (i * 2 + 4) % assets.length, off: .48, scale: 1.02, ds: -.1 },
      { asset: (i + 1) % assets.length, off: 0, scale: .63 + (i % 3) * .03, ds: .34 },
    ];
    if (twoKids) members.push({ asset: (i + 3) % assets.length, off: .92, scale: .72, ds: -.24 });
    for (const m of members) {
      entities.push({
        kind: 'walker',
        asset: assets[m.asset],
        path,
        s: Math.max(2, Math.min(path.len - 2, s + m.ds)),
        dir,
        speed,
        off: m.off,
        scale: m.scale,
        seq: 500 + entities.length,
        dressed: -1,
      });
    }
  }

  // 2. Bisiklet süren gençler (kıyı bisiklet yolunda 24 bisikletli = 8x)
  if (bikePath) {
    const bikeCount = 24;
    for (let i = 0; i < bikeCount; i++) {
      const dir = i % 2 ? -1 : 1;
      entities.push({
        kind: 'cyclist',
        asset: assets[(i * 2) % assets.length],
        path: bikePath,
        s: Math.max(4, Math.min(bikePath.len - 4, ((i + .4) / bikeCount) * (bikePath.len - 16) + 8)),
        dir,
        speed: 4.6 + (i % 5) * .35,
        off: dir * .55,
        color: bikeColors[i % bikeColors.length],
        phase: i * 1.7,
        seq: 600 + i,
        dressed: -1,
      });
    }
  }

  // 3. Kaykay yapan gençler (sahil yürüyüş yolunda 16 kaykaycı = 8x)
  const skaterCount = 16;
  for (let i = 0; i < skaterCount; i++) {
    const path = walkPaths[i % walkPaths.length];
    const dir = i % 2 ? 1 : -1;
    entities.push({
      kind: 'skater',
      asset: assets[(i + 1) % assets.length],
      path,
      s: Math.max(4, Math.min(path.len - 4, ((i + .25) / skaterCount) * (path.len - 12) + 6)),
      dir,
      speed: 3.3 + (i % 4) * .25,
      off: dir * 1.1,
      color: skateColors[i % skateColors.length],
      phase: i * 1.9,
      seq: 650 + i,
      dressed: -1,
    });
  }

  // 4. Paten yapan gençler (sahil yürüyüş yolunda 16 patenci = 8x)
  const rollerCount = 16;
  for (let i = 0; i < rollerCount; i++) {
    const path = walkPaths[(i + 1) % walkPaths.length];
    const dir = i % 2 ? -1 : 1;
    entities.push({
      kind: 'roller',
      asset: assets[(i + 3) % assets.length],
      path,
      s: Math.max(4, Math.min(path.len - 4, ((i + .6) / rollerCount) * (path.len - 12) + 6)),
      dir,
      speed: 3.5 + (i % 4) * .25,
      off: -dir * 1.0,
      color: skateColors[(i + 2) % skateColors.length],
      phase: i * 2.4,
      seq: 700 + i,
      dressed: -1,
    });
  }

  function spawnEntity(ent) {
    const asset = ent.asset;
    if (!asset?.template) return;
    const holder = new T.Group();
    const root = cloneSkinned(asset.template);
    root.traverse(n => { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; n.frustumCulled = false; } });
    ent.dressUp = dress(root, asset.model);
    const mixer = new T.AnimationMixer(root);
    const clip = ent.kind === 'walker' ? asset.walk : asset.idle;
    const action = mixer.clipAction(clip);
    action.play();
    mixer.update(.05);
    holder.add(root);

    const bone = name => root.getObjectByName('mixamorig' + name);
    if (ent.kind === 'cyclist') {
      const bike = buildBike(ent.color);
      holder.add(bike.group);
      ent.bike = bike;
      root.position.set(0, .06, -.12);
      const hips = bone('Hips');
      if (hips) hips.position.set(0, .86, -.05);
      for (const side of ['Left', 'Right']) {
        const s = side === 'Left' ? 1 : -1;
        aimBone(root, bone(side + 'Arm'), bone(side + 'ForeArm'), v(.08 * s, -.6, .85));
        aimBone(root, bone(side + 'ForeArm'), bone(side + 'Hand'), v(-.05 * s, -.25, 1));
      }
      const spine = bone('Spine');
      if (spine) spine.rotation.x = .28;
    } else if (ent.kind === 'skater') {
      const board = buildSkateboard(ent.color);
      holder.add(board.group);
      ent.board = board;
      root.position.y = .11;
      root.rotation.y = Math.PI * .4;
      const hips = bone('Hips');
      if (hips) hips.position.y -= .07;
      for (const side of ['Left', 'Right']) {
        const s = side === 'Left' ? 1 : -1;
        aimBone(root, bone(side + 'UpLeg'), bone(side + 'Leg'), v(.22 * s, -.88, .35));
        aimBone(root, bone(side + 'Leg'), bone(side + 'Foot'), v(-.08 * s, -.94, -.32));
        aimBone(root, bone(side + 'Arm'), bone(side + 'ForeArm'), v(.65 * s, -.55, .2));
      }
    } else if (ent.kind === 'roller') {
      root.position.y = .055;
      for (const side of ['Left', 'Right']) {
        const foot = bone(side + 'Foot');
        if (foot) {
          const skate = buildInlineSkate(ent.color);
          skate.rotation.x = Math.PI / 2;
          skate.position.set(0, .04, -.04);
          foot.add(skate);
        }
      }
    } else {
      root.scale.setScalar(ent.scale);
      action.timeScale = 1 / ent.scale;
    }

    scene.add(holder);
    ent.holder = holder;
    ent.root = root;
    ent.mixer = mixer;
    ent.bone = bone;
  }

  const st = { x: 0, z: 0, dx: 0, dz: 0 };
  const range = lowPower ? 55 : 95;

  return {
    update(dt, time, camera, night) {
      if (!camera) return;
      for (const ent of entities) {
        if (night) {
          ent.s += ent.dir * ent.speed * dt;
          if (ent.s >= ent.path.len - 2) { ent.s = ent.path.len - 2; ent.dir = -1; }
          else if (ent.s <= 2) { ent.s = 2; ent.dir = 1; }
        }
        samplePath(ent.path, ent.s, st);
        const x = st.x - st.dz * ent.off;
        const z = st.z + st.dx * ent.off;
        const visible = night && Math.hypot(camera.position.x - x, camera.position.z - z) < range;
        if (!visible) {
          if (ent.holder) ent.holder.visible = false;
          continue;
        }
        if (!ent.holder) spawnEntity(ent);
        if (!ent.holder) continue;
        ent.holder.visible = true;
        if (ent.dressUp && ent.dressed !== seasonVersion()) {
          ent.dressUp(lookFor(ent.seq, KADIN.has(ent.asset.model)));
          ent.dressed = seasonVersion();
        }
        const yaw = Math.atan2(st.dx * ent.dir, st.dz * ent.dir);
        ent.holder.position.set(x, .05, z);
        ent.holder.rotation.y = yaw;

        if (ent.kind === 'walker') {
          ent.mixer.update(dt);
        } else if (ent.kind === 'cyclist') {
          const spin = (ent.speed * dt) / .34;
          ent.bike.wheels.forEach(w => { w.rotation.x += spin; });
          const p = time * 5.8 + ent.phase;
          for (const [si, side] of ['Left', 'Right'].entries()) {
            const ph = p + si * Math.PI;
            const thigh = ent.bone(side + 'UpLeg'), knee = ent.bone(side + 'Leg');
            if (thigh && knee) {
              const s = side === 'Left' ? 1 : -1;
              aimBone(ent.root, thigh, knee, v(.14 * s, -.45 + Math.sin(ph) * .35, .85 + Math.cos(ph) * .2));
              aimBone(ent.root, knee, ent.bone(side + 'Foot'), v(.05 * s, -.92, -.2 + Math.cos(ph) * .35));
            }
          }
        } else if (ent.kind === 'skater') {
          const spin = (ent.speed * dt) / .032;
          ent.board.wheels.forEach(w => { w.rotation.x += spin; });
          ent.holder.rotation.z = Math.sin(time * 2.2 + ent.phase) * .06;
        } else if (ent.kind === 'roller') {
          const stride = Math.sin(time * 3.6 + ent.phase);
          ent.holder.rotation.z = stride * .07;
          for (const [si, side] of ['Left', 'Right'].entries()) {
            const s = side === 'Left' ? 1 : -1;
            const push = si === 0 ? stride : -stride;
            const thigh = ent.bone(side + 'UpLeg'), knee = ent.bone(side + 'Leg');
            if (thigh && knee) {
              aimBone(ent.root, thigh, knee, v(.25 * s * (1 + push * .45), -.85, .32 - push * .35));
              aimBone(ent.root, knee, ent.bone(side + 'Foot'), v(.05 * s, -.95, -.28 - push * .25));
            }
            const arm = ent.bone(side + 'Arm'), fore = ent.bone(side + 'ForeArm');
            if (arm && fore) aimBone(ent.root, arm, fore, v(.22 * s, -.72, .45 + push * .45));
          }
        }
      }
    }
  };
}
