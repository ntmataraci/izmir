import * as T from './vendor/three.module.min.js';
import { GLTFLoader } from './vendor/GLTFLoader.js';
import { clone as cloneSkinned } from './vendor/SkeletonUtils.js';

// Sahnede dolaşan özel karakterler. Dosya yoksa sessizce atlanır.
// Yeni karakter eklemek için listeye bir satır eklemen yeterli.
export const KARAKTERLER = [
  { dosya: './models/kadin.glb', boy: 1.68, hiz: 1.25, yerler: ['sahil'], yok: ['yaz'] },
  // Seyrek görünen dört yaya: her birinden tek kopya, birbirinden uzak yerlerde.
  { dosya: './models/npc/npc-adam.glb', boy: 1.79, hiz: 1.2, yerler: ['sahil-bati'], yok: ['kis'] },
  { dosya: './models/npc/npc-sarisin.glb', boy: 1.70, hiz: 1.3, yerler: ['sahil-dogu'], yok: ['kis'] },
  { dosya: './models/npc/npc-gozluklu.glb', boy: 1.74, hiz: 1.15, yerler: ['kemalpasa-orta'] },
  { dosya: './models/npc/npc-deri-elbise.glb', boy: 1.74, hiz: 1.15, yerler: ['bahariye'] }
];

// Karakterlerin yürüyeceği gerçek yollar ve başlangıç noktaları (sahne koordinatı, metre)
const YERLER = {
  'kemalpasa-giris': { yol: p => p.n.startsWith('Kemal Paşa') && p.k === 'pedestrian', yakın: [-60, -25] },
  'kemalpasa-orta': { yol: p => p.n.startsWith('Kemal Paşa') && p.k === 'pedestrian', yakın: [-230, -160] },
  'sahil': { yol: p => /footway|path|pedestrian/.test(p.k) && p.len > 60, yakın: [-96, 124] },
  'sahil-bati': { yol: p => /footway|path|pedestrian/.test(p.k) && p.len > 60, yakın: [-430, 420] },
  'sahil-dogu': { yol: p => /footway|path|pedestrian/.test(p.k) && p.len > 60, yakın: [330, -90] },
  'bahariye': { yol: p => /pedestrian|living_street|footway/.test(p.k) && p.len > 60, yakın: [190, -330] }
};

export async function loadCharacters(world) {
  const loader = new GLTFLoader();
  const walkers = [];
  for (const k of KARAKTERLER) {
    let gltf;
    try { gltf = await loader.loadAsync(k.dosya); }
    catch (err) { console.info('Karakter yüklenemedi (dosya yoksa normal):', k.dosya, err?.message || err); continue; }
    const clip = pickWalkClip(gltf.animations);
    for (const yerAdi of k.yerler) {
      const yer = YERLER[yerAdi]; if (!yer) continue;
      const path = nearestPath(world, yer.yol, yer.yakın); if (!path) continue;
      const model = cloneSkinned(gltf.scene);
      normalize(model, k.boy);
      const root = new T.Group(); root.add(model); world.scene.add(root);
      model.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } });
      let mixer = null;
      if (clip) { mixer = new T.AnimationMixer(model); const a = mixer.clipAction(clip); a.play(); a.time = Math.random() * clip.duration; }
      walkers.push({ yok: k.yok || [], root, mixer, path, s: closestS(world, path, yer.yakın), dir: Math.random() < .5 ? 1 : -1, speed: k.hiz, off: (Math.random() - .5) * Math.max(0, Math.min(4, path.w - 2)), pause: 0, animated: !!clip, bob: Math.random() * 6 });
    }
  }
  const st = { x: 0, z: 0, dx: 0, dz: 0 };
  let yaw = 0;
  return {
    count: walkers.length,
    list: walkers,
    update(dt, reducedMotion, camera) {
      for (const w of walkers) {
        // Uzaktakiler çizilmez ve hesaplanmaz.
        if (w.yok.includes(world.kis?.mevsim)) { w.root.visible = false; continue; } // mevsime uymayan kıyafet
        if (camera) { w.root.visible = !w.ready || Math.hypot(camera.position.x - w.root.position.x, camera.position.z - w.root.position.z) < 130; if (!w.root.visible) continue; w.ready = true; }
        if (w.pause > 0) { w.pause -= dt; if (w.mixer) w.mixer.update(0); }
        else if (!reducedMotion) {
          w.s += w.dir * w.speed * dt;
          if (w.s > w.path.len - 1 || w.s < 1) { w.dir *= -1; w.s = Math.max(1, Math.min(w.path.len - 1, w.s)); w.pause = 2 + Math.random() * 3; }
          if (Math.random() < dt / 40) w.pause = 3 + Math.random() * 4; // ara sıra vitrin önünde durur
          if (w.mixer) w.mixer.update(dt * w.speed / 1.25);
        }
        world.samplePath(w.path, w.s, st);
        const x = st.x - st.dz * w.off, z = st.z + st.dx * w.off;
        const target = Math.atan2(st.dx * w.dir, st.dz * w.dir);
        yaw = w.root.rotation.y; w.root.rotation.y = yaw + Math.atan2(Math.sin(target - yaw), Math.cos(target - yaw)) * Math.min(1, dt * 6);
        const bob = !w.animated && w.pause <= 0 ? Math.abs(Math.sin(performance.now() / 300 + w.bob)) * .03 : 0;
        w.root.position.set(x, world.heightAt(x, z) + .02 + bob, z);
      }
    }
  };
}

function pickWalkClip(clips) {
  if (!clips || !clips.length) return null;
  const clip = (clips.find(c => /walk|yürü/i.test(c.name)) || clips[0]).clone();
  // Kök hareketini (root motion) kaldır: karakter yolu biz yürütüyoruz, animasyon yerinde oynasın
  for (const t of clip.tracks) {
    if (/(hips|pelvis|root)[^.]*\.position$/i.test(t.name)) {
      const v = t.values; for (let i = 0; i < v.length; i += 3) { v[i] = v[0]; v[i + 2] = v[2]; }
    }
  }
  return clip;
}

function normalize(model, height) {
  model.updateMatrixWorld(true);
  const box = new T.Box3().setFromObject(model), size = box.getSize(new T.Vector3());
  if (size.y > 0) model.scale.multiplyScalar(height / size.y);
  model.updateMatrixWorld(true);
  const b2 = new T.Box3().setFromObject(model), c = b2.getCenter(new T.Vector3());
  model.position.x -= c.x; model.position.z -= c.z; model.position.y -= b2.min.y;
}

function nearestPath(world, filter, [x, z]) {
  let best = null, bd = Infinity;
  for (const p of world.paths) {
    if (!filter(p)) continue;
    for (const [px, pz] of p.pts) { const d = Math.hypot(px - x, pz - z); if (d < bd) { bd = d; best = p; } }
  }
  return bd < 150 ? best : null;
}

function closestS(world, path, [x, z]) {
  let best = 0, bd = Infinity; const st = { x: 0, z: 0, dx: 0, dz: 0 };
  for (let s = 0; s <= path.len; s += 2) { world.samplePath(path, s, st); const d = Math.hypot(st.x - x, st.z - z); if (d < bd) { bd = d; best = s; } }
  return best;
}
