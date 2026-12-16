import * as T from './vendor/three.module.min.js';
import { wallet, tl } from './cuzdan.js';
import { gameAudio } from './ses.js';

// Karşıyaka İskelesi'nin solunda (doğu), deniz kenarında balon atış tezgâhı.
// 50 ₺ öde, havalı tüfekle 12 saçmayla denizin üstündeki 10 balonu patlatmaya çalış.
// Hedef imleci fareyi izler ve nefes alır gibi hafifçe salınır. Esc ile bırak.
export const FEE = 50, SHOTS = 12, COUNT = 10;
const PRIZES = [[10, 150, 'Hepsi! Büyük ödül'], [8, 60, 'Çok iyi atış']];
// Konum: kıyı z≈-20 boyunca uzanır, deniz +z yönünde.
const STAND = { x: 48, z: -25.2 }, SHOOT = { x: 48, z: -26.7 }, LINE_Z = -15.4;

const CSS = `
#balloon-call{position:fixed;left:max(18px,env(safe-area-inset-left));bottom:max(300px,calc(env(safe-area-inset-bottom) + 300px));z-index:21;
  display:flex;align-items:center;gap:8px;padding:9px 13px;border:0;border-radius:12px;background:#7a1f2b;color:#fff;font:600 14px/1.2 system-ui,sans-serif;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.25)}
#balloon-call:hover{background:#94283a}
#balloon-call kbd{padding:2px 6px;border-radius:5px;background:rgba(255,255,255,.16);font:600 11px ui-monospace,monospace}
#balloon-call .b-tag{padding:2px 7px;border-radius:6px;background:#ffd34d;color:#3a1a00;font-weight:800;font-size:11px}
#balloon-call[hidden],#balloon-aim[hidden]{display:none!important}
#balloon-aim{position:fixed;inset:0;z-index:20;cursor:none;touch-action:none}
#balloon-aim .b-cross{position:absolute;left:0;top:0;width:46px;height:46px;margin:-23px 0 0 -23px;pointer-events:none}
#balloon-aim .b-cross i{position:absolute;background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,.55)}
#balloon-aim .b-cross i:nth-child(1){left:22px;top:0;width:2px;height:15px}
#balloon-aim .b-cross i:nth-child(2){left:22px;bottom:0;width:2px;height:15px}
#balloon-aim .b-cross i:nth-child(3){top:22px;left:0;height:2px;width:15px}
#balloon-aim .b-cross i:nth-child(4){top:22px;right:0;height:2px;width:15px}
#balloon-aim .b-cross b{position:absolute;left:20px;top:20px;width:6px;height:6px;border-radius:50%;background:#ff3b3b;box-shadow:0 0 0 1px rgba(0,0,0,.6)}
#balloon-aim .b-cross u{position:absolute;inset:6px;border:2px solid rgba(255,255,255,.85);border-radius:50%;box-shadow:0 0 0 1px rgba(0,0,0,.35)}
#balloon-aim .b-cross.hit u{border-color:#ffd34d}
#balloon-aim .b-hud{position:absolute;left:50%;top:18px;transform:translateX(-50%);display:flex;gap:16px;align-items:center;padding:10px 16px;border-radius:14px;background:rgba(20,22,24,.78);color:#fff;font:600 14px system-ui,sans-serif;pointer-events:none}
#balloon-aim .b-hud .b-ammo{letter-spacing:2px;color:#ffd34d}
#balloon-aim .b-hud small{color:#c9cdd0;font-weight:500}
#balloon-aim .b-pop{position:absolute;pointer-events:none;font:900 26px system-ui,sans-serif;color:#ffd34d;text-shadow:0 2px 0 #7a1f2b,0 0 8px rgba(0,0,0,.5);transform:translate(-50%,-50%);animation:bpop .7s ease-out forwards}
@keyframes bpop{from{opacity:1;transform:translate(-50%,-50%) scale(.6)}to{opacity:0;transform:translate(-50%,-120%) scale(1.3)}}`;

function signTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#7a1f2b'; g.fillRect(0, 0, 512, 128);
  for (let x = 0; x < 512; x += 32) { g.fillStyle = x / 32 % 2 ? '#f4ead2' : '#ffd34d'; g.fillRect(x, 0, 32, 12); g.fillRect(x, 116, 32, 12); }
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '900 50px Arial'; g.fillText('BALON ATIŞI', 256, 72);
  g.fillStyle = '#ffd34d'; g.font = '800 28px Arial'; g.fillText(SHOTS + ' saçma · ' + FEE + ' ₺', 256, 106);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}

export function createBalloonGame({ scene, camera, world, getPlayer, setPose, isActive, toast }) {
  const style = document.createElement('style'); style.textContent = CSS; document.head.append(style);
  const gy = x => world.heightAt(x.x, x.z);

  // ---------------------------------------------------------------- tezgâh
  const booth = new T.Group(); booth.position.set(STAND.x, gy(STAND), STAND.z); scene.add(booth);
  const wood = new T.MeshStandardMaterial({ color: 0x8a5a36, roughness: .7 });
  const red = new T.MeshStandardMaterial({ color: 0x9c2433, roughness: .6 });
  const cream = new T.MeshStandardMaterial({ color: 0xf4ead2, roughness: .7 });
  const add = (geo, mat, x, y, z) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; booth.add(m); return m; };
  add(new T.BoxGeometry(3.4, 1.0, .55), red, 0, .5, 0);
  add(new T.BoxGeometry(3.6, .07, .75), wood, 0, 1.035, 0);
  for (let i = 0; i < 6; i++) add(new T.BoxGeometry(.5, .9, .02), i % 2 ? cream : red, -1.25 + i * .5, .5, -.29);
  for (const s of [-1, 1]) add(new T.BoxGeometry(.09, 2.7, .09), wood, s * 1.72, 1.35, .2);
  // çizgili saçak
  for (let i = 0; i < 8; i++) { const m = add(new T.BoxGeometry(.46, .04, 1.2), i % 2 ? cream : red, -1.62 + i * .463, 2.62, .05); m.rotation.x = -.18; }
  const signMat = new T.MeshStandardMaterial({ map: signTexture(), roughness: .5, emissive: 0xffffff, emissiveIntensity: .12 });
  signMat.emissiveMap = signMat.map;
  const sign = add(new T.BoxGeometry(2.6, .62, .05), [wood, wood, wood, wood, signMat, signMat], 0, 3.05, .1);
  sign.rotation.y = Math.PI; // yazı oyuncuya (-z) baksın
  // ampul dizisi
  const bulbMat = new T.MeshStandardMaterial({ color: 0xfff1c2, emissive: 0xffd27a, emissiveIntensity: .9 });
  for (let i = 0; i < 9; i++) add(new T.SphereGeometry(.045, 8, 6), bulbMat, -1.6 + i * .4, 2.5 - Math.sin(i / 8 * Math.PI) * .12, -.5);
  // tezgâhta yatan tüfek
  const rifleOnCounter = makeRifle(); rifleOnCounter.position.set(.6, 1.1, -.05); rifleOnCounter.rotation.set(0, -1.35, Math.PI / 2); booth.add(rifleOnCounter);

  // ---------------------------------------------------------------- balon çerçevesi (denizde iki direk ve ip)
  const water = -.6;
  const frame = new T.Group(); frame.position.set(STAND.x, 0, LINE_Z); scene.add(frame);
  const pole = new T.CylinderGeometry(.08, .1, 4.2, 10);
  for (const s of [-1, 1]) { const m = new T.Mesh(pole, wood); m.position.set(s * 5.6, water + 2.1, 0); m.castShadow = true; frame.add(m); }
  const rope = new T.Mesh(new T.CylinderGeometry(.015, .015, 11.2, 6), new T.MeshStandardMaterial({ color: 0xe8e2d0, roughness: .9 }));
  rope.rotation.z = Math.PI / 2; rope.position.set(0, 1.0, 0); frame.add(rope);
  const COLORS = [0xe8202e, 0xffc21a, 0x1e7be0, 0x2fb34d, 0xff6a13, 0xd52aa4, 0xf2f2f2, 0x7c3fe0, 0x14b8b0, 0xff4d6d];
  const balloonGeo = new T.SphereGeometry(.27, 20, 14); balloonGeo.scale(1, 1.18, 1);
  const knotGeo = new T.ConeGeometry(.045, .08, 8); knotGeo.translate(0, -.34, 0);
  const balloons = [];
  for (let i = 0; i < COUNT; i++) {
    const g = new T.Group();
    const top = i % 2 === 0;
    const x = -4.5 + i * 1.0, y = top ? 2.75 : 2.05;
    const mat = new T.MeshPhysicalMaterial({ color: COLORS[i], roughness: .22, clearcoat: .6, emissive: COLORS[i], emissiveIntensity: .08 });
    const body = new T.Mesh(balloonGeo, mat); body.castShadow = true; g.add(body);
    const knot = new T.Mesh(knotGeo, mat); g.add(knot);
    const len = y - 1.0 - .34;
    const str = new T.Mesh(new T.CylinderGeometry(.004, .004, len, 4), new T.MeshBasicMaterial({ color: 0xf5f5f5 }));
    str.position.y = -.34 - len / 2; g.add(str);
    g.position.set(x, y, 0); frame.add(g);
    balloons.push({ g, body, x, y, phase: i * 1.7, alive: true, regrow: 0 });
  }

  // ---------------------------------------------------------------- patlama parçaları
  const shardGeo = new T.PlaneGeometry(.09, .06);
  const shards = [];
  for (let i = 0; i < 48; i++) { const m = new T.Mesh(shardGeo, new T.MeshBasicMaterial({ side: T.DoubleSide, transparent: true })); m.visible = false; scene.add(m); shards.push({ m, v: new T.Vector3(), t: 1, s: new T.Vector3() }); }
  let shardNext = 0;
  function burst(pos, color) {
    for (let k = 0; k < 14; k++) {
      const s = shards[shardNext++ % shards.length];
      s.m.visible = true; s.t = 0; s.m.position.copy(pos); s.m.material.color.setHex(color); s.m.material.opacity = 1;
      s.v.set(Math.random() - .5, Math.random() * .8 - .1, Math.random() - .5).normalize().multiplyScalar(2 + Math.random() * 3);
      s.s.set(Math.random() * 9, Math.random() * 9, Math.random() * 9);
    }
  }
  // su sıçraması (ıska)
  const splashGeo = new T.RingGeometry(.05, .12, 16); splashGeo.rotateX(-Math.PI / 2);
  const splashes = [];
  for (let i = 0; i < 6; i++) { const m = new T.Mesh(splashGeo, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false })); m.visible = false; scene.add(m); splashes.push({ m, t: 1 }); }
  let splashNext = 0;
  // saçma izi
  const tracer = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3()]), new T.LineBasicMaterial({ color: 0xfff2b0, transparent: true }));
  tracer.visible = false; tracer.frustumCulled = false; scene.add(tracer);
  let tracerT = 1;

  // ---------------------------------------------------------------- elde tüfek
  function makeRifle() {
    const r = new T.Group();
    const stock = new T.Mesh(new T.BoxGeometry(.06, .11, .42), new T.MeshStandardMaterial({ color: 0x7a4a26, roughness: .55 })); stock.position.set(0, -.02, .2); r.add(stock);
    const grip = new T.Mesh(new T.BoxGeometry(.05, .12, .06), stock.material); grip.position.set(0, -.09, .02); grip.rotation.x = .3; r.add(grip);
    const body = new T.Mesh(new T.BoxGeometry(.055, .07, .3), new T.MeshStandardMaterial({ color: 0x2a2c2e, roughness: .35, metalness: .7 })); body.position.set(0, .02, -.12); r.add(body);
    const barrel = new T.Mesh(new T.CylinderGeometry(.013, .013, .62, 10), body.material); barrel.rotation.x = Math.PI / 2; barrel.position.set(0, .035, -.55); r.add(barrel);
    const sight = new T.Mesh(new T.BoxGeometry(.012, .03, .012), body.material); sight.position.set(0, .065, -.84); r.add(sight);
    r.traverse(o => { if (o.isMesh) o.castShadow = true; });
    return r;
  }
  const rifle = makeRifle(); rifle.visible = false; scene.add(rifle);
  rifle.traverse(o => { if (o.isMesh) { o.castShadow = false; o.renderOrder = 5; } });
  let kick = 0;

  // ---------------------------------------------------------------- arayüz
  const btn = document.createElement('button'); btn.id = 'balloon-call'; btn.type = 'button'; btn.hidden = true;
  btn.innerHTML = `<span class="b-tag">${tl(FEE)}</span> Balon atışı <kbd>N</kbd>`;
  document.body.append(btn);
  const aim = document.createElement('div'); aim.id = 'balloon-aim'; aim.hidden = true;
  aim.innerHTML = `<div class="b-hud"><span>🎈 <b class="b-score">0</b>/${COUNT}</span><span class="b-ammo"></span><small>Tıkla: ateş · Esc: bırak</small></div><div class="b-cross"><u></u><i></i><i></i><i></i><i></i><b></b></div>`;
  document.body.append(aim);
  const cross = aim.querySelector('.b-cross'), ammoEl = aim.querySelector('.b-ammo'), scoreEl = aim.querySelector('.b-score');

  // ---------------------------------------------------------------- ses
  function noise(len, type, freq, gain, t0 = 0) {
    const ac = gameAudio(); if (!ac) return;
    const b = ac.createBuffer(1, Math.floor(ac.sampleRate * len), ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / d.length * 7);
    const s = ac.createBufferSource(); s.buffer = b; const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq;
    const g = ac.createGain(); g.gain.value = gain; s.connect(f).connect(g).connect(ac.destination); s.start(ac.currentTime + t0);
  }
  const shotSound = () => { noise(.12, 'bandpass', 1800, .5); noise(.06, 'lowpass', 400, .5); };
  const popSound = () => { noise(.09, 'highpass', 1200, .9, .03); noise(.2, 'lowpass', 300, .4, .03); };
  const splashSound = () => noise(.25, 'bandpass', 900, .15, .05);

  // ---------------------------------------------------------------- oyun
  let state = 'idle', shots = 0, score = 0, mx = innerWidth / 2, my = innerHeight / 2, t = 0, endT = 0;
  const near = () => { const p = getPlayer(); return Math.hypot(p.x - SHOOT.x, p.z - SHOOT.z) < 5; };
  function start() {
    if (state !== 'idle' || !isActive() || !near()) return;
    if (!wallet.spend(FEE, 'Balon atışı')) { toast('Balon atışı için ' + tl(FEE) + ' gerekiyor.'); return; }
    state = 'aim'; shots = SHOTS; score = 0;
    for (const b of balloons) { b.alive = true; b.g.visible = true; b.g.scale.setScalar(1); }
    // Atış noktası: tezgâhın arkası, balonlara bak (ileri = (-sin yaw, -cos yaw) = +z → yaw = π)
    const dz = LINE_Z - SHOOT.z, dy = 2.4 - (world.heightAt(SHOOT.x, SHOOT.z) + 1.65);
    setPose(SHOOT.x, SHOOT.z, Math.PI, Math.atan2(dy, dz));
    mx = innerWidth / 2; my = innerHeight * .42;
    aim.hidden = false; btn.hidden = true; rifle.visible = true; hud();
    toast('Tüfek dolu: ' + SHOTS + ' saçma. Balonu imlece al, tıkla!');
  }
  function hud() { ammoEl.textContent = '•'.repeat(shots) + '◦'.repeat(SHOTS - shots); scoreEl.textContent = score; }
  function finish(early = false) {
    if (state !== 'aim') return;
    state = 'done'; endT = 0; aim.hidden = true; rifle.visible = false;
    const prize = PRIZES.find(([n]) => score >= n);
    if (prize) { wallet.add(prize[1], 'Balon atışı ödülü'); toast(`${prize[2]}: ${score}/${COUNT} balon! Ödül ${tl(prize[1])}.`); }
    else toast(early ? `Bıraktın: ${score}/${COUNT} balon.` : `${score}/${COUNT} balon patladı. ${score >= 5 ? 'Fena değil!' : 'Bir dahakine!'} (8+ balon ödül kazandırır)`);
  }
  const ray = new T.Raycaster(), ndc = new T.Vector2(), tmp = new T.Vector3(), wp = new T.Vector3();
  function sway() { return [Math.sin(t * 1.3) * 7 + Math.sin(t * 3.1) * 2.5, Math.sin(t * 1.7 + 1) * 5 + Math.sin(t * 2.6) * 2]; }
  function fire() {
    if (state !== 'aim' || shots <= 0) return;
    shots--; kick = 1; shotSound();
    const [sx, sy] = sway();
    ndc.set(((mx + sx) / innerWidth) * 2 - 1, -((my + sy) / innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    // en yakın vurulan balon (elips ≈ küre)
    let best = null, bd = Infinity;
    for (const b of balloons) {
      if (!b.alive) continue;
      b.body.getWorldPosition(wp);
      const d = ray.ray.distanceSqToPoint(wp), along = tmp.copy(wp).sub(ray.ray.origin).dot(ray.ray.direction);
      if (d < .29 * .29 && along > 0 && along < bd) { bd = along; best = b; }
    }
    const from = rifleTip();
    let to;
    if (best) {
      best.alive = false; best.g.visible = false; score++;
      best.body.getWorldPosition(wp); burst(wp, best.body.material.color.getHex()); popSound();
      to = wp.clone();
      const el = document.createElement('div'); el.className = 'b-pop'; el.textContent = 'PAT!'; el.style.left = (mx + sx) + 'px'; el.style.top = (my + sy) + 'px'; aim.append(el); setTimeout(() => el.remove(), 800);
      cross.classList.add('hit'); setTimeout(() => cross.classList.remove('hit'), 180);
    } else {
      // denize düşen saçma: su yüzeyine çarptığı yer
      const dir = ray.ray.direction, o = ray.ray.origin;
      const k = dir.y < -.001 ? (water + .02 - o.y) / dir.y : 40;
      to = o.clone().addScaledVector(dir, Math.min(60, k));
      if (dir.y < -.001 && k < 60) { const s = splashes[splashNext++ % splashes.length]; s.m.position.copy(to); s.t = 0; s.m.visible = true; splashSound(); }
    }
    const pos = tracer.geometry.attributes.position; pos.setXYZ(0, from.x, from.y, from.z); pos.setXYZ(1, to.x, to.y, to.z); pos.needsUpdate = true;
    tracer.visible = true; tracerT = 0;
    hud();
    if (score >= COUNT || shots <= 0) setTimeout(() => finish(), 700);
  }
  function rifleTip() { return tmp.set(0, .035, -.86).applyMatrix4(rifle.matrixWorld).clone(); }

  aim.addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; });
  aim.addEventListener('pointerdown', e => { e.preventDefault(); mx = e.clientX; my = e.clientY; if (e.button === 0 || e.pointerType !== 'mouse') fire(); });
  aim.addEventListener('contextmenu', e => e.preventDefault());
  btn.onclick = start;
  window.addEventListener('keydown', e => {
    if (state === 'aim') {
      if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); finish(true); }
      else if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); e.stopImmediatePropagation(); fire(); }
      else if (/^(Key[WASDQE]|Arrow)/.test(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); }
      return;
    }
    if (e.code === 'KeyN' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && near() && isActive()) { e.preventDefault(); start(); }
  }, true);

  // ---------------------------------------------------------------- her kare
  const camQ = new T.Quaternion(), aimDir = new T.Vector3(), up = new T.Vector3(0, 1, 0), m4 = new T.Matrix4();
  function update(dt) {
    t += dt;
    // balonlar rüzgârda salınır; patlayanlar tur bitince yeniden şişer
    for (const b of balloons) {
      b.g.position.x = b.x + Math.sin(t * .9 + b.phase) * .12;
      b.g.position.y = b.y + Math.sin(t * 1.4 + b.phase * 1.3) * .07;
      b.g.rotation.z = Math.sin(t * .9 + b.phase) * .08;
      if (!b.alive && state !== 'aim') {
        b.regrow += dt;
        if (b.regrow > 1.5) { b.alive = true; b.g.visible = true; b.regrow = 0; b.g.scale.setScalar(.2); }
      }
      if (b.alive && b.g.scale.x < 1) b.g.scale.setScalar(Math.min(1, b.g.scale.x + dt * 1.5));
    }
    for (const s of shards) {
      if (s.t >= 1) continue;
      s.t += dt / 1.1; s.m.position.addScaledVector(s.v, dt); s.v.y -= 9 * dt; s.v.multiplyScalar(Math.exp(-dt * 1.5));
      s.m.rotation.set(s.s.x * s.t, s.s.y * s.t, s.s.z * s.t); s.m.material.opacity = 1 - s.t; if (s.t >= 1) s.m.visible = false;
    }
    for (const s of splashes) { if (s.t >= 1) continue; s.t += dt / .6; const k = .5 + s.t * 3; s.m.scale.set(k, 1, k); s.m.material.opacity = .8 * (1 - s.t); if (s.t >= 1) s.m.visible = false; }
    if (tracerT < 1) { tracerT += dt / .12; tracer.material.opacity = 1 - tracerT; if (tracerT >= 1) tracer.visible = false; }

    if (state === 'aim') {
      const [sx, sy] = sway();
      cross.style.transform = `translate(${mx + sx}px,${my + sy}px)`;
      // tüfek kameranın sağ altında, imlece doğru döner; atışta geri teper
      kick = Math.max(0, kick - dt * 6);
      ndc.set(((mx + sx) / innerWidth) * 2 - 1, -((my + sy) / innerHeight) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      tmp.set(.2, -.2, -.45 + kick * .06).applyQuaternion(camera.quaternion).add(camera.position);
      rifle.position.copy(tmp);
      aimDir.copy(ray.ray.direction);
      m4.lookAt(tmp, tmp.clone().add(aimDir), up); camQ.setFromRotationMatrix(m4);
      rifle.quaternion.copy(camQ);
      rifle.rotateX(kick * .25);
      return;
    }
    if (state === 'done') { endT += dt; if (endT > .3) state = 'idle'; }
    const show = state === 'idle' && isActive() && near();
    btn.hidden = !show;
    if (show) btn.disabled = !wallet.can(FEE);
  }

  // Tezgâhın içinden geçilmesin
  function blocks(x, z) {
    return Math.abs(x - STAND.x) < 1.85 && Math.abs(z - STAND.z) < .42;
  }

  return { pos: { x: STAND.x, z: STAND.z }, update, blocks, start, finish, get busy() { return state === 'aim'; }, get state() { return { state, shots, score }; }, fire, aimAt(x, y) { mx = x; my = y; },
    // test: i. balonu imlece al ve ateş et (salınım hesaba katılır)
    shootAt(i) { const b = balloons[i]; if (!b) return; b.body.getWorldPosition(wp).project(camera); const [sx, sy] = sway(); mx = (wp.x + 1) / 2 * innerWidth - sx; my = (1 - wp.y) / 2 * innerHeight - sy; fire(); } };
}
