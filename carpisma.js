import * as T from './vendor/three.module.min.js';
import { gameAudio } from './ses.js';

// İnsanlar ve araçlarla çarpışma. Oyuncu bir daire (r=.3); insanlar daire, araçlar
// yönlendirilmiş dikdörtgen (4.4 x 1.9 m). Çarpınca: geri sekme, kamera sarsıntısı, ses,
// toz bulutu ve kısa bir tepki. Araçlar önlerindeki oyuncu için fren yapar.
const R_PLAYER = .3, R_PERSON = .3, CAR_HL = 2.2, CAR_HW = .95;
const PERSON_LINES = ['Hop! Önüne baksana!', 'Pardon!', 'Aaa, dikkat!', 'Yavaş biraz!', 'Kardeşim, nereye böyle?', 'Ayy! Neyse, geçmiş olsun.'];
const CAR_LINES = ['Korna! Arabaya çarptın, dikkat et!', 'Şoför frene bastı: "Görmüyor musun?!"', 'Bum! Kaputa çarptın.'];

const CSS = `#hit-flash{position:fixed;inset:0;pointer-events:none;z-index:19;opacity:0;transition:opacity .08s;
  background:radial-gradient(ellipse at center,rgba(255,255,255,0) 45%,rgba(200,30,20,.55) 100%)}
#hit-flash.on{opacity:1;transition:none}`;

export function createCollisions({ scene, world, getPlayer, toast = () => {}, onHit = () => {}, shakeScale = () => 1 }) {
  const style = document.createElement('style'); style.textContent = CSS; document.head.append(style);
  const flash = document.createElement('div'); flash.id = 'hit-flash'; document.body.append(flash);

  // ---------------------------------------------------------------- toz bulutu
  const puffTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
  })();
  const puffs = [];
  for (let i = 0; i < 24; i++) {
    const s = new T.Sprite(new T.SpriteMaterial({ map: puffTex, color: 0xe8e2d4, transparent: true, depthWrite: false, opacity: 0 }));
    s.visible = false; scene.add(s); puffs.push({ s, t: 1, v: new T.Vector3() });
  }
  // Çarpma yıldızları (çizgi film etkisi): küçük parlak kıvılcımlar
  const starMat = new T.SpriteMaterial({ color: 0xffd34d, transparent: true, depthWrite: false, opacity: 0 });
  const stars = [];
  for (let i = 0; i < 6; i++) { const s = new T.Sprite(starMat.clone()); s.visible = false; scene.add(s); stars.push({ s, t: 1, a: 0 }); }
  let next = 0, starAt = new T.Vector3(), starT = 1;
  function burst(x, y, z, strength) {
    const n = Math.round(6 + strength * 8);
    for (let k = 0; k < n; k++) {
      const p = puffs[next++ % puffs.length];
      p.t = 0; p.s.visible = true; p.s.position.set(x, y + Math.random() * .4, z);
      const a = Math.random() * Math.PI * 2, sp = .8 + Math.random() * 1.6 * strength;
      p.v.set(Math.cos(a) * sp, .6 + Math.random() * .9, Math.sin(a) * sp);
    }
    starAt.set(x, y + 1.6, z); starT = 0;
  }

  // ---------------------------------------------------------------- ses
  function thud(strength, car) {
    const ac = gameAudio(); if (!ac) return;
    const t0 = ac.currentTime, len = .25;
    const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * len), ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / d.length * 9);
    const src = ac.createBufferSource(); src.buffer = buf;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = car ? 1800 : 520;
    const g = ac.createGain(); g.gain.value = .25 + .35 * strength;
    src.connect(lp).connect(g).connect(ac.destination); src.start(t0);
    const o = ac.createOscillator(), og = ac.createGain(); o.type = 'sine';
    o.frequency.setValueAtTime(car ? 140 : 95, t0); o.frequency.exponentialRampToValueAtTime(45, t0 + .18);
    og.gain.setValueAtTime(.35 * strength, t0); og.gain.exponentialRampToValueAtTime(.001, t0 + .22);
    o.connect(og).connect(ac.destination); o.start(t0); o.stop(t0 + .25);
    if (car) { // korna
      for (const [f, dl] of [[415, .12], [415, .42]]) {
        const h = ac.createOscillator(), hg = ac.createGain(), hl = ac.createBiquadFilter(); h.type = 'square'; h.frequency.value = f; hl.type = 'lowpass'; hl.frequency.value = 1500;
        hg.gain.setValueAtTime(0, t0 + dl); hg.gain.linearRampToValueAtTime(.05, t0 + dl + .02); hg.gain.setValueAtTime(.05, t0 + dl + .22); hg.gain.linearRampToValueAtTime(0, t0 + dl + .26);
        h.connect(hl).connect(hg).connect(ac.destination); h.start(t0 + dl); h.stop(t0 + dl + .3);
      }
    }
  }

  // ---------------------------------------------------------------- çözümleme
  const knock = new T.Vector2(); // geri sekme hızı
  let shake = 0, cooldown = 0, flashT = 0;
  function hit(nx, nz, strength, car, x, z, who) {
    const sc = shakeScale();
    knock.set(nx, nz).multiplyScalar((car ? 7 + 5 * strength : 3.5 + 4 * strength) * sc);
    shake = Math.min(1, shake + ((car ? .7 : .35) + strength * .3) * sc);
    if (cooldown > 0) return;
    cooldown = .7;
    const p = getPlayer();
    burst((p.x + x) / 2, p.y - 1.6, (p.z + z) / 2, strength + (car ? .6 : 0));
    thud(Math.min(1, .4 + strength), car);
    if (car) { flash.classList.add('on'); flashT = .18; }
    const lines = car ? CAR_LINES : PERSON_LINES;
    if (strength > .25 || car) toast(lines[Math.floor(Math.random() * lines.length)]);
    if (who) { who.stun = 2.2; }
    onHit({ car, strength });
  }

  // Oyuncunun yeni konumunu insan ve araçlardan dışarı it. speed: m/sn (etki gücü için).
  function resolve(prevX, prevZ, x, z, speed) {
    let px = x, pz = z;
    const strength = T.MathUtils.clamp((speed - 2) / 12, 0, 1);
    // İnsanlar
    for (const w of world.crowd()) {
      if (w.x == null || w.hidden) continue;
      const dx = px - w.x, dz = pz - w.z, R = R_PLAYER + R_PERSON;
      if (Math.abs(dx) > R || Math.abs(dz) > R) continue;
      const d = Math.hypot(dx, dz);
      if (d >= R || d < 1e-4) continue;
      const nx = dx / d, nz = dz / d;
      px = w.x + nx * R; pz = w.z + nz * R;
      // Sadece üstüne koşarken etki; yanından sürtünürken yok.
      const approach = ((prevX - x) * nx + (prevZ - z) * nz);
      if (approach > .004 && speed > 1.5) hit(nx, nz, strength, false, w.x, w.z, w.stationary ? null : w);
    }
    // Araçlar (hareketli + park)
    const tr = world.traffic, fleet = tr?.fleet || [];
    for (let i = 0; i < fleet.length; i++) {
      const c = fleet[i]; if (c.x == null) continue;
      const dx = px - c.x, dz = pz - c.z;
      if (!(dx * dx + dz * dz <= 16)) continue; // NaN konumlu araç da elenir
      const co = Math.cos(c.yaw), si = Math.sin(c.yaw);
      // aracın yerel ekseni: +x burun yönü (cos yaw, -sin yaw), +z yan (sin yaw, cos yaw)
      const lx = dx * co - dz * si, lz = dx * si + dz * co;
      const ox = (c.hl || CAR_HL) + R_PLAYER - Math.abs(lx), oz = (c.hw || CAR_HW) + R_PLAYER - Math.abs(lz);
      if (ox <= 0 || oz <= 0) continue;
      // En az içeri girilen eksenden dışarı it
      let nlx = 0, nlz = 0;
      if (ox < oz) { nlx = Math.sign(lx) || 1; px += (nlx * ox) * co; pz += -(nlx * ox) * si; }
      else { nlz = Math.sign(lz) || 1; px += (nlz * oz) * si; pz += (nlz * oz) * co; }
      const nx = nlx * co + nlz * si, nz = -nlx * si + nlz * co;
      const moving = i < (tr.moving || 0);
      if (moving) c.hold = Math.max(c.hold || 0, 2.5);
      const approach = ((prevX - x) * nx + (prevZ - z) * nz);
      if (approach > .004 && speed > 1.5) hit(nx, nz, Math.max(strength, moving ? .5 : 0), true, c.x, c.z, null);
    }
    return [px, pz];
  }

  // Araçlar önündeki oyuncuyu görünce yavaşlar/durur.
  function brakeFor(x, z) {
    const tr = world.traffic, fleet = tr?.fleet || [], n = tr?.moving || 0;
    for (let i = 0; i < n; i++) {
      const c = fleet[i]; if (c.x == null) continue;
      const dx = x - c.x, dz = z - c.z; if (dx * dx + dz * dz > 100) continue;
      const co = Math.cos(c.yaw), si = Math.sin(c.yaw), lx = dx * co - dz * si, lz = dx * si + dz * co;
      if (lx > 0 && lx < (c.hl || CAR_HL) + 6 && Math.abs(lz) < (c.hw || CAR_HW) + .8) c.hold = Math.max(c.hold || 0, .6);
    }
  }

  // Her kare: geri sekmeyi uygula, efektleri ilerlet. move(dx,dz) oyuncuyu güvenle kaydırır.
  function update(dt, move) {
    cooldown = Math.max(0, cooldown - dt);
    if (knock.lengthSq() > .0004) {
      move(knock.x * dt, knock.y * dt);
      knock.multiplyScalar(Math.exp(-dt * 7));
    }
    const p = getPlayer(); world.setPlayer?.(p.x, p.z); brakeFor(p.x, p.z);
    // Dururken üstüne gelen yaya/araçtan dışarı çık (etkisiz itme).
    const [rx, rz] = resolve(p.x, p.z, p.x, p.z, 0);
    if (rx !== p.x || rz !== p.z) move(rx - p.x, rz - p.z);
    shake = Math.max(0, shake - dt * 2.4);
    if (flashT > 0) { flashT -= dt; if (flashT <= 0) flash.classList.remove('on'); }
    for (const q of puffs) {
      if (q.t >= 1) continue;
      q.t += dt / .7;
      q.s.position.addScaledVector(q.v, dt); q.v.multiplyScalar(Math.exp(-dt * 3)); q.v.y -= dt * .5;
      const sc = .25 + q.t * .9; q.s.scale.set(sc, sc, sc);
      q.s.material.opacity = .75 * (1 - q.t);
      if (q.t >= 1) q.s.visible = false;
    }
    starT = Math.min(1, starT + dt / .9);
    stars.forEach((s, i) => {
      s.s.visible = starT < 1;
      if (!s.s.visible) return;
      const a = starT * 7 + i / stars.length * Math.PI * 2;
      s.s.position.set(starAt.x + Math.cos(a) * .45, starAt.y + Math.sin(starT * 9 + i) * .06, starAt.z + Math.sin(a) * .45);
      const k = .12 + .06 * Math.sin(starT * 20 + i); s.s.scale.set(k, k, k);
      s.s.material.opacity = 1 - starT;
    });
  }
  // Kameraya sarsıntı ekle (yerleştirildikten sonra çağrılır).
  function applyShake(camera, reduced) {
    if (shake <= 0 || reduced) return;
    const a = shake * shake * .12, t = performance.now() / 1000;
    camera.position.x += Math.sin(t * 61) * a; camera.position.y += Math.sin(t * 47 + 1) * a; camera.position.z += Math.sin(t * 53 + 2) * a;
  }

  // Kamera için: nokta bir aracın içinde mi (biraz payla)?
  function carAt(x, z, pad = .25) {
    for (const c of world.traffic?.fleet || []) {
      if (c.x == null) continue;
      const dx = x - c.x, dz = z - c.z; if (dx * dx + dz * dz > 9) continue;
      const co = Math.cos(c.yaw), si = Math.sin(c.yaw);
      if (Math.abs(dx * co - dz * si) < (c.hl || CAR_HL) + pad && Math.abs(dx * si + dz * co) < (c.hw || CAR_HW) + pad) return true;
    }
    return false;
  }

  return { resolve, update, applyShake, carAt, get shake() { return shake; } };
}
