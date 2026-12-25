import { createRiderPose } from './surus.js';
import * as T from './vendor/three.module.min.js';
import { GLTFLoader } from './vendor/GLTFLoader.js';
import { dress } from './kiyafet.js';
import { giydir } from './elbiseli-kadin.js';

export const KIYAFET_INDEX = {
  emma_casual: 0,
  carlos_casual: 1,
  andre_casual: 2,
  hannah_casual: 3,
  leo_smart: 4,
  priya_casual: 5,
};

// Oyuncunun karakteri: erkek ya da kız seçilir, 3. şahıs kamerayla görünür.
// Modeller models/yayalar/ altındaki GLB'ler (Idle + Walk). Koşu klibi Walk'tan türetilir:
// bacak ve kol salınımları büyütülür, gövde öne eğilir, hız arttıkça adım hızlanır.
export const CHARACTERS = [
  { id: 'andre_casual', g: 'erkek', name: 'Andre' },
  { id: 'carlos_casual', g: 'erkek', name: 'Carlos' },
  { id: 'leo_smart', g: 'erkek', name: 'Leo' },
  { id: 'emma_casual', g: 'kiz', name: 'Emma' },
  { id: 'hannah_casual', g: 'kiz', name: 'Hannah' },
  { id: 'priya_casual', g: 'kiz', name: 'Priya' },
  { id: 'paltolu_kadin', g: 'kiz', name: 'Defne', dosya: './models/kadin.glb' },
  { id: 'elbiseli_kadin', g: 'kiz', name: 'Selin', dosya: './models/yayalar/priya_casual.glb', hazirla: giydir },
];
const KEY = 'karsiyaka-karakter', VIEW_KEY = 'karsiyaka-gorus-v2';

const CSS = `
#char-pick{max-width:min(720px,94vw);border:0;border-radius:18px;padding:22px 24px 20px;background:#f7f3ea;color:#1d2a26;box-shadow:0 24px 60px rgba(0,0,0,.35);font:15px/1.4 system-ui,sans-serif}
#char-pick::backdrop{background:rgba(10,20,18,.55)}
#char-pick h2{margin:0 0 4px;font-size:22px}
#char-pick p{margin:0 0 14px;color:#4b5a55}
#char-pick .cp-group{margin:10px 0 4px;font-weight:800;font-size:12px;letter-spacing:.12em;color:#2f6b58}
#char-pick .cp-row{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
#char-pick .cp-row[data-g="kiz"]{grid-template-columns:repeat(5,1fr)}
#char-pick .cp-card{display:flex;flex-direction:column;align-items:center;gap:6px;padding:8px 8px 10px;border:2px solid transparent;border-radius:14px;background:#fff;cursor:pointer;font:600 14px system-ui,sans-serif;color:#1d2a26;box-shadow:0 2px 8px rgba(0,0,0,.08)}
#char-pick .cp-card:hover,#char-pick .cp-card:focus-visible{border-color:#2f6b58;outline:none}
#char-pick .cp-card.on{border-color:#2f6b58;background:#e7f3ec}
#char-pick .cp-card img,#char-pick .cp-card .cp-ph{width:100%;aspect-ratio:3/4;object-fit:cover;border-radius:10px;background:linear-gradient(#dfe9ee,#c9d6cf)}
#char-pick .cp-foot{display:flex;justify-content:space-between;align-items:center;margin-top:14px;color:#4b5a55;font-size:13px}
#char-pick .cp-foot kbd{padding:1px 6px;border-radius:5px;background:#e3ded2;font:600 12px ui-monospace,monospace}
#char-btn{position:fixed;left:max(18px,env(safe-area-inset-left));bottom:max(250px,calc(env(safe-area-inset-bottom) + 250px));z-index:21;display:flex;align-items:center;gap:8px;padding:8px 12px;border:0;border-radius:12px;background:rgba(29,33,31,.86);color:#fff;font:600 13px/1.2 system-ui,sans-serif;cursor:pointer}
#char-btn kbd{padding:2px 6px;border-radius:5px;background:rgba(255,255,255,.16);font:600 11px ui-monospace,monospace}
#char-btn[hidden]{display:none!important}`;

// Kök hareketini kaldır (oyun yürütür); adım boyunu döndür.
export function prepareMotion(clip) {
  const track = clip.tracks.find(t => t.name.endsWith('Hips.position'));
  if (!track) return 1.4;
  const { values, times } = track;
  const stride = Math.abs(values[values.length - 1] - values[2]) || 1.4;
  for (const axis of [0, 2]) {
    const start = values[axis], end = values[values.length - 3 + axis];
    for (let i = 0; i < times.length; i++) values[3 * i + axis] -= T.MathUtils.lerp(start, end, times[i] / clip.duration);
  }
  return stride;
}

// Yürüyüşten koşu: her eklemin salınımını ortalama pozuna göre büyüt.
export function makeRun(walk) {
  const run = walk.clone(); run.name = 'Run';
  const gain = [[/(Left|Right)UpLeg\.quaternion$/, 1.75], [/(Left|Right)Leg\.quaternion$/, 1.9], [/(Left|Right)Arm\.quaternion$/, 1.6],
    [/(Left|Right)ForeArm\.quaternion$/, 1.5], [/(Left|Right)Foot\.quaternion$/, 1.4]];
  const q = new T.Quaternion(), ref = new T.Quaternion(), inv = new T.Quaternion(), d = new T.Quaternion(), axis = new T.Vector3();
  for (const tr of run.tracks) {
    const g = gain.find(([re]) => re.test(tr.name)); if (!g) continue;
    const v = tr.values, n = v.length / 4;
    // ortalama poz (kuaternion toplamı, işaret hizalı)
    let x = 0, y = 0, z = 0, w = 0;
    for (let i = 0; i < n; i++) { const s = (v[i * 4 + 3] * v[3] + v[i * 4] * v[0] + v[i * 4 + 1] * v[1] + v[i * 4 + 2] * v[2]) < 0 ? -1 : 1; x += v[i * 4] * s; y += v[i * 4 + 1] * s; z += v[i * 4 + 2] * s; w += v[i * 4 + 3] * s; }
    ref.set(x, y, z, w).normalize(); inv.copy(ref).invert();
    for (let i = 0; i < n; i++) {
      q.fromArray(v, i * 4);
      d.multiplyQuaternions(inv, q); if (d.w < 0) d.set(-d.x, -d.y, -d.z, -d.w);
      const ang = 2 * Math.acos(Math.min(1, d.w)), s = Math.sqrt(1 - d.w * d.w);
      if (s > 1e-5) { axis.set(d.x / s, d.y / s, d.z / s); d.setFromAxisAngle(axis, ang * g[1]); }
      q.multiplyQuaternions(ref, d).normalize().toArray(v, i * 4);
    }
  }
  return run;
}

export function createPlayerAvatar({ scene, renderer, getPlayer, eye = 1.65, toast = () => {} }) {
  const style = document.createElement('style'); style.textContent = CSS; document.head.append(style);
  const loader = new GLTFLoader();
  const cache = new Map();
  function load(id) {
    if (!cache.has(id)) cache.set(id, loader.loadAsync(CHARACTERS.find(c => c.id === id)?.dosya || './models/yayalar/' + id + '.glb').then(gltf => {
      const walk = gltf.animations.find(a => a.name === 'Walk'), idle = gltf.animations.find(a => a.name === 'Idle');
      const stride = prepareMotion(walk); prepareMotion(idle);
      CHARACTERS.find(c => c.id === id)?.hazirla?.(gltf.scene);
      return { scene: gltf.scene, walk, idle, run: makeRun(walk), stride };
    }));
    return cache.get(id);
  }

  // ---------------------------------------------------------------- sahnedeki karakter
  const holder = new T.Group(), lean = new T.Group(); holder.add(lean); holder.visible = false; scene.add(holder);
  let actor = null, chosen = null, loading = null;
  let outfitState = { jersey: null, hat: null };
  let outfitMeshes = { jersey: null, hat: null };
  let poseMode = 'normal', poseScarf = null;

  function setPoseMode(mode = 'normal') {
    poseMode = mode;
    if (poseScarf) poseScarf.visible = mode === 'scarf';
  }

  function makeHatMesh() {
    const g = new T.Group();
    const green = new T.MeshStandardMaterial({ color: 0x166d3b, roughness: .7 });
    const red = new T.MeshStandardMaterial({ color: 0xc8232b, roughness: .7 });
    const crown = new T.Mesh(new T.CylinderGeometry(.092, .102, .072, 18), green);
    crown.position.y = .036; g.add(crown);
    const brim = new T.Mesh(new T.CylinderGeometry(.11, .11, .012, 18, 1, false, -Math.PI * .42, Math.PI * .84), red);
    brim.position.set(0, .006, .045); g.add(brim);
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    return g;
  }

  function findBone(root, re) {
    let found = null;
    root.traverse(o => { if (!found && o.isBone && re.test(o.name)) found = o; });
    return found;
  }

  function applyOutfit() {
    if (outfitMeshes.hat) { outfitMeshes.hat.parent?.remove(outfitMeshes.hat); outfitMeshes.hat = null; }
    if (!actor) return;
    if (actor.outfitMesh) {
      if (outfitState.jersey === 'forma' && actor.changeClothes) {
        actor.outfitMesh.material = actor.dressedMat;
        actor.changeClothes({ shirt: 0x0f7a3d, pants: 0x1c2822, shoe: 0x222222, pattern: 2 });
      } else if (outfitState.jersey === 'tisort' && actor.changeClothes) {
        actor.outfitMesh.material = actor.dressedMat;
        actor.changeClothes({ shirt: 0xf4f1e6, pants: 0x243448, shoe: 0xe6e2da, pattern: 0 });
      } else if (actor.origMat) {
        actor.outfitMesh.material = actor.origMat;
      }
    }
    if (outfitState.hat) {
      const m = makeHatMesh();
      const head = findBone(actor.root, /head$/i);
      if (head) {
        lean.updateMatrixWorld(true);
        const headWorldPos = head.getWorldPosition(new T.Vector3());
        const leanWorldQ = lean.getWorldQuaternion(new T.Quaternion());
        const headWorldQ = head.getWorldQuaternion(new T.Quaternion());
        const targetWorldPos = headWorldPos.clone().add(new T.Vector3(0, .105, .012).applyQuaternion(leanWorldQ));
        head.add(m);
        m.position.copy(head.worldToLocal(targetWorldPos));
        m.quaternion.copy(headWorldQ.clone().invert().multiply(leanWorldQ));
        const headScale = head.getWorldScale(new T.Vector3());
        if (headScale.x > 0 && Math.abs(headScale.x - 1) > 0.01) {
          m.scale.set(1 / headScale.x, 1 / headScale.y, 1 / headScale.z);
        }
      } else {
        m.position.set(0, 1.66, 0);
        lean.add(m);
      }
      outfitMeshes.hat = m;
    }
  }

  function setOutfit(next = {}) {
    outfitState = { jersey: next.jersey ?? null, hat: next.hat ?? null };
    applyOutfit();
  }
  try { chosen = localStorage.getItem(KEY); } catch { }
  if (!CHARACTERS.some(c => c.id === chosen)) chosen = null;
  let third = true; try { third = localStorage.getItem(VIEW_KEY) !== 'first'; } catch { }

  async function use(id) {
    chosen = id; try { localStorage.setItem(KEY, id); } catch { }
    const token = loading = id;
    let a;
    try { a = await load(id); } catch (e) { console.warn('Karakter yüklenemedi', id, e); if (loading === token) { loading = null; toast('Karakter yüklenemedi, sayfayı yenileyip tekrar dene.'); } return; }
    if (loading !== token) return;
    if (actor) { lean.remove(actor.root); actor.mixer.stopAllAction(); }
    // Her seçimde taze kopya: model yayalarla paylaşılmasın diye ayrı yüklenmiş sahne kullanılır.
    const root = a.scene;
    root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } });
    const outfitMesh = CHARACTERS.find(c => c.id === id)?.hazirla ? null : root.getObjectByName('Outfit_original');
    const origMat = outfitMesh ? outfitMesh.material : null;
    const changeClothes = outfitMesh ? dress(root, KIYAFET_INDEX[id] ?? 0) : null;
    const dressedMat = outfitMesh ? outfitMesh.material : null;
    if (outfitMesh && origMat) outfitMesh.material = origMat;
    const mixer = new T.AnimationMixer(root);
    const acts = { idle: mixer.clipAction(a.idle), walk: mixer.clipAction(a.walk), run: mixer.clipAction(a.run) };
    for (const k in acts) { acts[k].play(); acts[k].setEffectiveWeight(k === 'idle' ? 1 : 0); }
    mixer.update(0);
    lean.add(root);
    actor = { root, mixer, acts, stride: a.stride, dur: a.walk.duration, w: { idle: 1, walk: 0, run: 0 }, outfitMesh, origMat, dressedMat, changeClothes };
    const headBone = findBone(root, /head$/i);
    let neckY = 1.42;
    if (headBone) {
      lean.updateMatrixWorld(true);
      neckY = lean.worldToLocal(headBone.getWorldPosition(new T.Vector3())).y - .13;
    }
    if (!poseScarf) {
      poseScarf = new T.Group();
      const gMat = new T.MeshStandardMaterial({ color: 0x0f7a3d, roughness: .8 });
      const rMat = new T.MeshStandardMaterial({ color: 0xc8232b, roughness: .8 });
      const ring = new T.Mesh(new T.TorusGeometry(.115, .028, 8, 18), gMat); ring.rotation.x = Math.PI / 2; poseScarf.add(ring);
      const tail = new T.Mesh(new T.BoxGeometry(.075, .32, .022), rMat); tail.position.set(.06, -.16, .11); poseScarf.add(tail);
      poseScarf.visible = poseMode === 'scarf';
      lean.add(poseScarf);
    }
    poseScarf.position.set(0, neckY, 0);
    applyOutfit();
  }
  if (chosen) use(chosen);
  setTimeout(() => { if (!chosen) renderThumbs(); }, 1500);

  // ---------------------------------------------------------------- seçim ekranı
  const dlg = document.createElement('dialog'); dlg.id = 'char-pick'; dlg.setAttribute('aria-label', 'Karakter seç');
  dlg.innerHTML = `<h2>Karakterini seç</h2><p>Karşıyaka'yı kimin gözünden gezmek istersin? Sonra soldaki düğmeden değiştirebilirsin.</p>
    <div class="cp-group">ERKEK</div><div class="cp-row" data-g="erkek"></div>
    <div class="cp-group">KIZ</div><div class="cp-row" data-g="kiz"></div>
    <div class="cp-foot"><span><kbd>F1</kbd> / <kbd>P</kbd> FPS (1. şahıs) / 3. şahıs görünüm</span><span class="cp-note"></span></div>`;
  document.body.append(dlg);
  // Seçmeden kapatılırsa (Esc, dışarı tıklama) karaktersiz kalınmasın: varsayılan karakter gelir.
  dlg.addEventListener('close', () => { if (!chosen) { use(CHARACTERS[0].id); toast(CHARACTERS[0].name + ' ile devam. Soldaki Karakter düğmesinden değiştirebilirsin.'); } });
  const cards = new Map();
  for (const c of CHARACTERS) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'cp-card';
    b.innerHTML = `<span class="cp-ph"></span><span>${c.name}</span>`;
    b.onclick = () => { use(c.id); dlg.close(); toast(c.name + ' seçildi. F1 ya da P ile FPS / 3. şahıs görünüm.'); };
    dlg.querySelector(`.cp-row[data-g="${c.g}"]`).append(b); cards.set(c.id, b);
  }
  const btn = document.createElement('button'); btn.id = 'char-btn'; btn.type = 'button'; btn.hidden = true;
  btn.innerHTML = 'Karakter'; btn.onclick = () => open();
  document.body.append(btn);
  // Görünüm düğmesi: F1/P'ye ek olarak ekranda da 3. şahıs ↔ FPS geçişi
  const viewBtn = document.createElement('button'); viewBtn.id = 'view-btn'; viewBtn.type = 'button'; viewBtn.hidden = true;
  viewBtn.className = 'quick-btn'; viewBtn.title = 'F1 ya da P';
  const viewLabel = () => { viewBtn.textContent = third ? '👁 FPS' : '👁 3. şahıs'; };
  viewLabel(); viewBtn.onclick = () => { toggleView(); viewBtn.blur(); };
  document.body.append(viewBtn);

  // Kart görselleri: modeller paralel yüklenir, her biri bir kez çizilip tarayıcıda saklanır.
  const THUMB_KEY = 'karsiyaka-karakter-resim-v1';
  let saved = {}; try { saved = JSON.parse(localStorage.getItem(THUMB_KEY) || '{}'); } catch { }
  function setThumb(id, url) {
    const el = cards.get(id).querySelector('.cp-ph, img');
    const im = document.createElement('img'); im.alt = CHARACTERS.find(c => c.id === id).name; im.src = url; el.replaceWith(im);
  }
  for (const id in saved) if (cards.has(id)) setThumb(id, saved[id]);
  let thumbs = null;
  function renderThumbs() {
    if (thumbs) return thumbs;
    const todo = CHARACTERS.filter(c => !saved[c.id]);
    if (!todo.length) return (thumbs = Promise.resolve());
    thumbs = (async () => {
      const W = 180, H = 240;
      const { clone } = await import('./vendor/SkeletonUtils.js');
      const rt = new T.WebGLRenderTarget(W, H, { samples: 4 }); rt.texture.colorSpace = T.SRGBColorSpace;
      const sc = new T.Scene(); sc.background = new T.Color(0xdde7ea);
      sc.add(new T.HemisphereLight(0xffffff, 0xb8b0a0, 2.2));
      const sun = new T.DirectionalLight(0xfff0dd, 2.4); sun.position.set(1.5, 3, 4); sc.add(sun);
      const cam = new T.PerspectiveCamera(30, W / H, .1, 20); cam.position.set(0, 1.05, 4.3); cam.lookAt(0, .92, 0);
      const px = new Uint8Array(W * H * 4), cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const g = cv.getContext('2d'), img = g.createImageData(W, H);
      // Hepsi birlikte iner; hangisi önce gelirse o çizilir.
      await Promise.all(todo.map(c => load(c.id).then(a => {
        const m = clone(a.scene); m.rotation.y = -.35; sc.add(m);
        const mixer = new T.AnimationMixer(m); mixer.clipAction(a.idle).play(); mixer.update(.4);
        const prev = renderer.getRenderTarget();
        renderer.setRenderTarget(rt); renderer.render(sc, cam); renderer.setRenderTarget(prev);
        renderer.readRenderTargetPixels(rt, 0, 0, W, H, px);
        for (let y = 0; y < H; y++) img.data.set(px.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
        g.putImageData(img, 0, 0);
        saved[c.id] = cv.toDataURL('image/jpeg', .85); setThumb(c.id, saved[c.id]);
        sc.remove(m);
      }).catch(e => console.warn('Karakter önizlemesi çizilemedi', c.id, e))));
      rt.dispose();
      try { localStorage.setItem(THUMB_KEY, JSON.stringify(saved)); } catch { }
    })();
    return thumbs;
  }  function open() {
    for (const [id, b] of cards) b.classList.toggle('on', id === chosen);
    dlg.querySelector('.cp-note').textContent = chosen ? 'Şu an: ' + CHARACTERS.find(c => c.id === chosen).name : '';
    if (!dlg.open) dlg.showModal();
    renderThumbs();
  }
  function toggleView() {
    third = !third; try { localStorage.setItem(VIEW_KEY, third ? 'third' : 'first'); } catch { }
    viewLabel();
    if (third && !actor) toast(chosen ? 'Karakter hâlâ yükleniyor ya da yüklenemedi; birkaç saniye bekle.' : 'Önce bir karakter seç (soldaki Karakter düğmesi).');
    toast(third ? '3. şahıs görünüm · F1 ile FPS' : 'FPS (1. şahıs) görünüm · F1 ile 3. şahıs');
  }

  // ---------------------------------------------------------------- her kare
  const ridePose = createRiderPose(); let wasRiding = false;
  let last = null, facing = 0, speedS = 0, asked = false;
  const fade = (k, target, dt) => { actor.w[k] += (target - actor.w[k]) * Math.min(1, dt * 8); actor.acts[k].setEffectiveWeight(actor.w[k]); };
  // walking: yürüme modunda mı; firstOnly: koltuk, olta gibi anlarda 1. şahısa dön; rider: rentals.rider (araç ve sürüş durumu) ya da null
  function update(dt, { walking, firstOnly = false, rider = null, canPick = true }) {
    const ride = rider && rider.k > 0 ? rider.v.kind : null;
    btn.hidden = !walking; viewBtn.hidden = !walking;
    if (walking && !chosen && !asked && canPick) { asked = true; open(); }
    const show = walking && third && !firstOnly && !!actor;
    holder.visible = show;
    const p = getPlayer();
    if (!actor) { last = [p.x, p.z]; return; }
    const moved = last ? Math.hypot(p.x - last[0], p.z - last[1]) : 0;
    const teleport = moved > 6;
    const sp = teleport ? 0 : moved / Math.max(dt, 1e-3);
    speedS += (sp - speedS) * Math.min(1, dt * 10);
    if (ride) { const t = rider.v.yaw + Math.PI; facing += Math.atan2(Math.sin(t - facing), Math.cos(t - facing)) * (rider.k < 1 ? Math.min(1, dt * 14) : 1); }
    else if (moved > .004 && !teleport) {
      const target = Math.atan2(p.x - last[0], p.z - last[1]);
      facing += Math.atan2(Math.sin(target - facing), Math.cos(target - facing)) * Math.min(1, dt * 12);
    }
    last = [p.x, p.z];
    if (!show) return;
    holder.position.set(p.x, p.y - eye, p.z);
    holder.rotation.set(0, facing, 0);
    if (wasRiding && !ride) lean.position.set(0, 0, 0);
    wasRiding = !!ride;
    // Durum: araçta dik dur; koşarken öne eğil.
    const running = !ride && speedS > 3.6, walkingNow = !ride && speedS > .4 && !running;
    const waveOffset = poseMode === 'wave' && !running && !walkingNow ? Math.sin(performance.now() / 160) * .08 : 0;
    lean.rotation.x += ((running ? .13 : 0) - lean.rotation.x) * Math.min(1, dt * 6);
    lean.rotation.z = waveOffset;
    fade('idle', !running && !walkingNow ? 1 : 0, dt);
    fade('walk', walkingNow ? 1 : 0, dt);
    fade('run', running ? 1 : 0, dt);
    // Ayak kaymasın: adım hızı yer hızına bağlı. Koşu adımı yürüyüşün ~1.9 katı.
    const natural = actor.stride / actor.dur;
    actor.acts.walk.timeScale = T.MathUtils.clamp(speedS / natural, .6, 2.4);
    actor.acts.run.timeScale = T.MathUtils.clamp(speedS / (natural * 1.9), .8, 3.2);
    ridePose.restore(actor.root);
    actor.mixer.update(dt);
    if (ride) ridePose.apply(actor.root, holder, lean, rider);
  }

  // ---------------------------------------------------------------- 3. şahıs kamera
  const tgt = new T.Vector3(), fwd = new T.Vector3();
  let dist = 3.4;
  // canSee(x,z): kamera bu noktada durabilir mi (duvar ve bina içi değil).
  function placeCamera(camera, yaw, pitch, dt, canSee, ride) {
    const p = getPlayer();
    const pc = T.MathUtils.clamp(pitch, -1.2, .9);
    fwd.set(-Math.sin(yaw) * Math.cos(pc), Math.sin(pc), -Math.cos(yaw) * Math.cos(pc));
    tgt.set(p.x, p.y - eye + 1.62, p.z);
    // omuz üstü: biraz sağa kaydır
    const side = .35, sx = Math.cos(yaw) * side, sz = -Math.sin(yaw) * side;
    tgt.x += sx; tgt.z += sz;
    const want = ride ? 4.4 : 3.4;
    let free = want;
    for (let d = .6; d <= want; d += .2) {
      const x = tgt.x - fwd.x * d, z = tgt.z - fwd.z * d;
      if (!canSee(x, z)) { free = Math.max(.6, d - .35); break; }
    }
    // İçeri hızlı gir, dışarı yavaş çık (titremesin)
    dist += (free - dist) * Math.min(1, dt * (free < dist ? 18 : 3));
    camera.position.set(tgt.x - fwd.x * dist, Math.max(p.y - eye + .35, tgt.y - fwd.y * dist), tgt.z - fwd.z * dist);
    camera.lookAt(camera.position.x + fwd.x, camera.position.y + fwd.y, camera.position.z + fwd.z);
  }

  window.addEventListener('keydown', e => {
    // P ya da F1: 1. şahıs (FPS) / 3. şahıs. F1'in tarayıcı yardımını açması engellenir.
    if (e.code === 'F1') e.preventDefault();
    if ((e.code !== 'KeyP' && e.code !== 'F1') || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName) || dlg.open) return;
    if (btn.hidden) return;
    e.preventDefault(); toggleView();
  });

  return {
    update, placeCamera, open, toggleView, setOutfit, setPoseMode,
    // Çarpışmada geriye sendele.
    hit(strength = .5) { lean.rotation.x = -.25 - .3 * strength; },
    get thirdPerson() { return third && !!actor; },
    get chosen() { return chosen; },
    get yon() { return facing; },
    get busy() { return dlg.open; },
    get state() { return actor ? { chosen, third, w: { ...actor.w }, visible: holder.visible } : { chosen, third }; },
  };
}
