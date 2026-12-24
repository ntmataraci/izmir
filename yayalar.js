import {dress,lookFor,KADIN,setSeason as setSeasonLooks} from './kiyafet.js';
import * as T from './vendor/three.module.min.js';
import { karPozu, karPozuGeri } from './mevsim.js';
import { GLTFLoader } from './vendor/GLTFLoader.js';
import { clone as cloneSkinned } from './vendor/SkeletonUtils.js';

const models = ['emma_casual', 'carlos_casual', 'andre_casual', 'hannah_casual', 'leo_smart', 'priya_casual'];
// Yüklenen portreyi modelin bağlama pozundaki yüzüne yansıt.
function portraitVariant(template) {
  const model = cloneSkinned(template);
  const map = new T.TextureLoader().load('./models/yayalar/bayan-yuz.jpg');
  map.colorSpace = T.SRGBColorSpace;
  const hair = model.getObjectByName('Hair');
  hair.material = hair.material.clone();
  hair.material.color.setHex(0x513023);
  const head = model.getObjectByName('Body');
  head.material = head.material.clone();
  head.material.onBeforeCompile = shader => {
    shader.uniforms.portrait = { value: map };
    shader.vertexShader = 'varying vec3 facePos;\n' + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nfacePos = position;');
    shader.fragmentShader = 'uniform sampler2D portrait; varying vec3 facePos;\n' +
      shader.fragmentShader.replace('#include <map_fragment>', `
        #include <map_fragment>
        vec2 uvFace = vec2(.5 + facePos.x * 4.4, .546 + (facePos.y - 1.612) * 4.3);
        float mask = 1.0 - smoothstep(.26,.37,length((uvFace-vec2(.5,.48))*vec2(1.22,.85)));
        mask *= smoothstep(-.005,.031,facePos.z);
        diffuseColor.rgb = mix(diffuseColor.rgb,texture2D(portrait,uvFace).rgb,mask*.87);
        float scalp = smoothstep(1.65,1.70,facePos.y) + (1.-smoothstep(-.07,-.04,facePos.z))*smoothstep(1.54,1.6,facePos.y);
        diffuseColor.rgb *= mix(vec3(1.),vec3(.1,.055,.035),min(1.,scalp));
      `);
  };
  return model;
}

// Yol üzerindeki ilerlemeyi oyun yönetir. Kalçanın adım içindeki salınımını koru.
function prepareMotion(clip) {
  const track = clip.tracks.find(t => t.name.endsWith('Hips.position'));
  const { values, times } = track;
  const stride = values[values.length - 1] - values[2];
  for (const axis of [0, 2]) {
    const start = values[axis], end = values[values.length - 3 + axis];
    for (let i = 0; i < times.length; i++) {
      values[3 * i + axis] -= T.MathUtils.lerp(start, end, times[i] / clip.duration);
    }
  }
  return stride;
}

function loadPedestrians() {
  const loader = new GLTFLoader();
  const portrait = { instances: [], used: 0 };
  const assets = models.map(name => {
    const asset = { instances: [], used: 0, model:models.indexOf(name) };
    loader.load('./models/yayalar/' + name + '.glb', gltf => {
      const walk = gltf.animations.find(a => a.name === 'Walk');
      const idle = gltf.animations.find(a => a.name === 'Idle');
      const stride = prepareMotion(walk);
      prepareMotion(idle);
      Object.assign(asset, { template: gltf.scene, walk, idle, stride });
      if (name === 'hannah_casual') {
        Object.assign(portrait, { template: portraitVariant(gltf.scene), walk, idle, stride });
      }
    }, undefined, error => console.warn('Yaya modeli yüklenemedi', name, error));
    return asset;
  });
  return [...assets, portrait];
}

function createWalker(scene, asset) {
  const root = cloneSkinned(asset.template);
  const changeClothes=dress(root,asset.model);
  root.traverse(node => {
    if (!node.isMesh) return;
    node.castShadow = true;
    node.receiveShadow = true;
    node.frustumCulled = false;
  });
  scene.add(root);
  const mixer = new T.AnimationMixer(root);
  const walk = mixer.clipAction(asset.walk);
  const idle = mixer.clipAction(asset.idle);
  return { root, mixer, walk, idle, changeClothes };
}

export function contactShadows(scene, count) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const fade = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  fade.addColorStop(0, 'rgba(12,10,8,.75)');
  fade.addColorStop(.43, 'rgba(15,12,10,.36)');
  fade.addColorStop(1, 'rgba(25,18,12,0)');
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, 64, 64);
  const material = new T.MeshBasicMaterial({ map: new T.CanvasTexture(canvas), color: 0x181410, transparent: true, depthWrite: false });
  const shadows = new T.InstancedMesh(new T.PlaneGeometry(1.12, 1.42).rotateX(-Math.PI / 2), material, count);
  shadows.frustumCulled = false;
  scene.add(shadows);
  return shadows;
}

// Profiller metre cinsinden. Her vücut parçasını bütün kalabalık paylaşır.
function profile(rings, depth) {
  const shape = new T.LatheGeometry(rings.map(([y, radius]) => new T.Vector2(radius, y)), 7);
  return shape.scale(1, 1, depth);
}

export function createCrowd(scene, people, pick, lowPower) {
  const assets = loadPedestrians();
  const limit = lowPower ? 10 : 28;
  const shadows = contactShadows(scene, limit);
  const nearby = [];
  // Aynı sokakta yan yana başlayan yayalar farklı görünsün.
  const streets = new Map();
  for (const w of people) {
    if (!streets.has(w.p)) streets.set(w.p, []);
    streets.get(w.p).push(w);
  }
  let sequence = 0;
  for (const group of streets.values()) {
    group.sort((a, b) => a.s - b.s);
    for (const w of group) {
      w.asset = assets[sequence % models.length];
      w.seq = sequence++;
    }
  }
  people[0].asset = assets.at(-1);
  const isFemale = w => KADIN.has(w.asset.model ?? 3);
  // Satıcılar kendi modelini ve önlüğünü taşır.
  for (const w of people) if (w.model != null) w.asset = assets[w.model % models.length];
  for (const w of people) w.look = w.outfit ?? lookFor(w.seq ?? 0, isFemale(w));

  const hidden = new T.Matrix4().makeTranslation(0, -100, 0);
  const fabric = new T.MeshStandardMaterial({ roughness: .92 });
  const oval = new T.SphereGeometry(1, 8, 5); // 45 m ötesi için yeterli
  const parts = [];
  function batch(geometry, count = 1) {
    const mesh = new T.InstancedMesh(geometry, fabric, people.length * count);
    mesh.castShadow = false; // 60 m ötesi: gölgesi seçilmez, maliyeti büyük
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.userData.per = count;
    scene.add(mesh);
    parts.push(mesh);
    return mesh;
  }
  const coat = batch(profile([[0,0],[.01,.15],[.08,.165],[.24,.15],[.41,.185],[.47,.182],[.5,.085],[.5,0]], .72));
  const face = batch(profile([[0,0],[.015,.052],[.065,.085],[.13,.095],[.18,.091],[.215,.068],[.23,0]], 1.05));
  const neck = batch(oval), hair = batch(oval), nose = batch(new T.OctahedronGeometry(1, 0)), eyes = batch(new T.OctahedronGeometry(1, 0), 2);
  const hip = batch(oval);
  const thigh = batch(profile([[-.415,.059],[-.32,.076],[-.13,.095],[-.045,.092],[0,.065]], 1.07), 2);
  const shin = batch(profile([[-.405,.051],[-.31,.058],[-.14,.076],[-.04,.067],[0,.059]], 1.06), 2);
  const shoe = batch(oval, 2), sleeve = batch(oval, 2), forearm = batch(oval, 2), hand = batch(oval, 2);
  const tone = new T.Color();
  function tint(mesh, i, hex) { mesh.setColorAt(i, tone.setHex(hex)); }
  people.forEach((w, i) => {
    w.index = i;
    w.skin = pick([0xdab298,0xb48165,0xc4977a,0xe6c3a4]);
    w.hairTone = pick([0x352b26,0x514036,0x827565,0x292727]);
  });
  // Akıcılık: yalnız yakındaki uzak-gövdeler çizilir. Sırayla ilk yuvalara dizilir;
  // yuvanın sahibi değişince o yuvanın renkleri yeniden boyanır.
  const owner = [];
  let paintVersion = 0;
  function paint(w, s) {
    const {shirt,pants,shoe:leather,kol,paca,bot,etek,bere}=w.look;
    for (const part of [neck,face,nose]) tint(part,s,w.skin);
    tint(hair,s,bere??w.hairTone); tint(coat,s,shirt); tint(hip,s,etek??pants);
    for (let k = s*2; k < s*2+2; k++) {
      tint(eyes,k,0x493a31); tint(hand,k,w.skin);
      tint(thigh,k,etek??pants); tint(shin,k,paca?w.skin:bot>.3?leather:pants); tint(shoe,k,leather);
      tint(sleeve,k,shirt); tint(forearm,k,kol===2?w.skin:shirt);
    }
    owner[s] = w; w.painted = paintVersion;
  }
  // Mevsim değişince kumaşlar bir sonraki çizimde yeniden boyanır.
  function clothe() { paintVersion++; }
  let season = 'bahar';
  function setSeason(s) {
    season = setSeasonLooks(s);
    for (const w of people) w.look = w.outfit ?? lookFor(w.seq ?? 0, isFemale(w));
    clothe();
  }
  clothe();
  const root = new T.Object3D(), local = new T.Object3D(), matrix = new T.Matrix4();
  function put(mesh,i,x,y,z,sx=1,sy=1,sz=1,angle=0) {
    local.position.set(x,y,z); local.scale.set(sx,sy,sz); local.rotation.x = angle;
    local.updateMatrix();
    mesh.setMatrixAt(i,matrix.multiplyMatrices(root.matrix,local.matrix));
  }
  function pose(w,i,x,y,z,yaw,phase,moving) {
    root.position.set(x,y,z); root.rotation.y = yaw;
    root.scale.set(w.height*w.build,w.height,w.height);
    root.updateMatrix();
    const lift = moving ? .023*Math.cos(2*phase) : 0;
    const pelvis = .86 + lift;
    put(hip,i,0,pelvis+.025,0,.164,.12,.119);
    put(coat,i,0,pelvis+.053,0);
    put(neck,i,0,pelvis+.57,0,.056,.079,.059);
    put(face,i,0,pelvis+.604,.014);
    put(hair,i,0,pelvis+.782,-.004,.097,.082,.105);
    put(nose,i,0,pelvis+.703,.109,.021,.029,.025);
    for (let side=0;side<2;side++) {
      const sign=side*2-1, k=i*2+side;
      put(eyes,k,sign*.037,pelvis+.739,.104,.014,.006,.006);
      const stride=moving ? Math.sin(phase)*sign : 0;
      const a=-.46*stride, b=a+(moving ? .55*Math.max(0,-sign*Math.cos(phase)) : 0);
      const kneeY=pelvis-.411*Math.cos(a), kneeZ=-.411*Math.sin(a);
      put(thigh,k,sign*.089,pelvis,0,1,1,1,a);
      put(shin,k,sign*.089,kneeY,kneeZ,1,1,1,b);
      put(shoe,k,sign*.089,Math.max(.052,kneeY-.402*Math.cos(b)),kneeZ-.402*Math.sin(b)+.053,.065,.053,.133);
      const arm=.37*stride, elbow=arm-.22, shoulderY=pelvis+.49;
      const elbowY=shoulderY-.269*Math.cos(arm), elbowZ=-.269*Math.sin(arm);
      put(sleeve,k,sign*.182,shoulderY-.13*Math.cos(arm),-.13*Math.sin(arm),.066,.161,.068,arm);
      put(forearm,k,sign*.194,elbowY-.106*Math.cos(elbow),elbowZ-.106*Math.sin(elbow),.045,.132,.045,elbow);
      put(hand,k,sign*.194,elbowY-.249*Math.cos(elbow),elbowZ-.249*Math.sin(elbow),.037,.069,.034,elbow);
    }
  }
  // Kameranın arkasında kalan insan çizilmez (gölgesi kadraja düşebilsin diye yakın pay bırakılır).
  const facing = new T.Vector3();
  function seen(camera, w, margin) {
    if (!camera) return true;
    return (w.x-camera.position.x)*facing.x + (w.z-camera.position.z)*facing.z > -margin;
  }
  function draw(camera, moving) {
    camera?.getWorldDirection(facing); if (camera && Math.abs(facing.y) > .8) facing.set(0,0,0);
    nearby.length = 0;
    for (const asset of assets) asset.used = 0;
    for (const w of people) {
      if (!camera || !w.asset.template) continue;
      const { x, y, z } = camera.position;
      w.distanceSq = (x-w.x)**2 + (y-w.y-1)**2 + (z-w.z)**2;
      const radius = (lowPower ? 32 : 60) + (w.detailed ? 5 : 0);
      if (w.distanceSq < radius * radius) nearby.push(w);
    }
    nearby.sort((a, b) => a.distanceSq - b.distanceSq);
    shadows.count = Math.min(nearby.length, limit);
    for (const w of people) w.detailed = false;
    for (let i = 0; i < shadows.count; i++) {
      const w = nearby[i], asset = w.asset;
      w.detailed = true;
      const slot = asset.used++;
      const actor = asset.instances[slot] ??= createWalker(scene, asset);
      const { root, mixer, walk, idle } = actor;
      actor.changeClothes(w.look);
      root.visible = seen(camera, w, 9);
      root.position.set(w.x, w.y + .005, w.z);
      root.rotation.y = w.yaw;
      const scale = .96 + (w.height - 1) * .65;
      root.scale.set(scale * (1 + (w.build - 1) * .6), scale, scale);
      const action = moving&&!w.waiting ? walk : idle;
      if (!action.isRunning()) {
        mixer.stopAllAction();
        action.play();
      }
      const distance = w.phase * w.height / 4.8;
      action.time = moving&&!w.waiting ? (distance / (asset.stride * scale) % 1) * asset.walk.duration : 0;
      karPozuGeri(root);
      mixer.update(0);
      karPozu(root, w);
      root.updateMatrix();
      shadows.setMatrixAt(i, root.matrix);
    }
    shadows.instanceMatrix.needsUpdate = true;
    for (const asset of assets) {
      for (let i = asset.used; i < asset.instances.length; i++) asset.instances[i].root.visible = false;
    }
    // Uzak-gövdeler: yalnız görüş mesafesindekiler, sıkıştırılmış yuvalarda.
    const far = (lowPower ? 180 : 320) ** 2;
    let used = 0, painted = false;
    for (const w of people) {
      if (w.detailed) continue;
      if (camera) {
        const { x, z } = camera.position;
        if ((x-w.x)**2 + (z-w.z)**2 > far || !seen(camera, w, 2)) continue;
      }
      const s = used++;
      if (owner[s] !== w || w.painted !== paintVersion) { paint(w, s); painted = true; }
      pose(w, s, w.x, w.y, w.z, w.yaw, w.phase, moving&&!w.waiting);
    }
    for (const mesh of parts) {
      mesh.count = used * mesh.userData.per;
      mesh.instanceMatrix.needsUpdate = true;
      if (painted && mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }
  return { people, draw, assets, setSeason };
}
