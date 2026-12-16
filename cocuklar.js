// 1705 Sokak'ta top oynayan çocuklar: 2'ye 2 sokak maçı, iki küçük kale, bir futbol topu.
// Çocuklar yaya kalabalığının (yayalar.js) içinde çizilir; burada yalnız konum, yön ve adım fazı yönetilir.
// Oyuncu topa koşarak vurabilir; top oyuncuya gelirse çocuklar "Abi topu atar mısın?" diye seslenir.
import * as T from './vendor/three.module.min.js';
import { gameAudio } from './ses.js';
import { fame } from './olaylar.js';

const N26 = [228, -1029];               // 1705 Sk. No. 26 önü
const HALF_L = 8.5, BALL_R = .11, GOAL_W = 1.5;
const LINES = {
  goal: ['GOOOOL!', 'Gol gol gol!', 'Kaf Sin Kaf!', 'Ağlarla buluştu!'],
  ask: ['Abi topu atar mısın?', 'Abla topu atar mısın?', 'Topu at, topu!', 'Bizimle oynar mısın?'],
};

function ballTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#f7f7f4'; g.fillRect(0, 0, 256, 128);
  g.fillStyle = '#1c1c1c';
  const pent = (x, y, r) => { g.beginPath(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * Math.PI * 2 / 5; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); g.fill(); };
  for (const [x, y] of [[32, 30], [96, 70], [160, 30], [224, 70], [0, 70], [256, 70], [64, 112], [192, 112], [128, 112], [32, 0], [160, 0]]) pent(x, y, 15);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}

export function createKids({ scene, roadPaths, samplePath, heightAt, lowPower = false }) {
  // ------------------------------------------------------------ saha: 1705 Sokak'ın No. 26 önündeki kısmı
  const road = roadPaths.filter(p => p.n === '1705. Sokak');
  let best = null;
  for (const p of road) for (let s = 0; s <= p.len; s += 1) {
    const st = {}; samplePath(p, s, st); const d = Math.hypot(st.x - N26[0], st.z - N26[1]);
    if (!best || d < best.d) best = { d, x: st.x, z: st.z, dx: st.dx, dz: st.dz, w: p.w || 6 };
  }
  if (!best) return { people: [], update() { }, get state() { return null; } };
  // Eksen: sokak boyunca (A), enine (N, binadan uzağa doğru)
  const A = [best.dx, best.dz], Nn = [-best.dz, best.dx];
  if (Nn[0] * (best.x - N26[0]) + Nn[1] * (best.z - N26[1]) < 0) { Nn[0] *= -1; Nn[1] *= -1; }
  const shift = .9, halfW = Math.max(1.6, best.w / 2 - 1.4);
  const C = [best.x + Nn[0] * shift, best.z + Nn[1] * shift];
  const W = (a, n) => [C[0] + A[0] * a + Nn[0] * n, C[1] + A[1] * a + Nn[1] * n];
  const L = (x, z) => { const dx = x - C[0], dz = z - C[1]; return [dx * A[0] + dz * A[1], dx * Nn[0] + dz * Nn[1]]; };
  const ground = (x, z) => Math.max(heightAt(x, z), .06);

  // ------------------------------------------------------------ kaleler ve top
  const group = new T.Group(); group.name = '1705 sokak maçı'; scene.add(group);
  const pvc = new T.MeshStandardMaterial({ color: 0xf4f4f0, roughness: .5 });
  const net = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .9, transparent: true, opacity: .35, side: T.DoubleSide, depthWrite: false });
  const post = new T.CylinderGeometry(.03, .03, 1, 8);
  for (const end of [-1, 1]) {
    const g = new T.Group(); const [x, z] = W(end * (HALF_L + .3), 0); g.position.set(x, ground(x, z), z);
    g.rotation.y = Math.atan2(A[0], A[1]) + (end > 0 ? 0 : Math.PI); group.add(g);
    const P = (sx, sy, sz, px, py, pz, rx = 0, rz = 0) => { const m = new T.Mesh(post, pvc); m.scale.set(1, sy, 1); m.position.set(px, py, pz); m.rotation.set(rx, 0, rz); m.castShadow = true; g.add(m); };
    for (const s of [-1, 1]) { P(1, .9, 1, s * GOAL_W / 2, .45, 0); P(1, .55, 1, s * GOAL_W / 2, .03, .27, Math.PI / 2); }
    P(1, GOAL_W, 1, 0, .9, 0, 0, Math.PI / 2); P(1, GOAL_W, 1, 0, .03, .55, 0, Math.PI / 2);
    const back = new T.Mesh(new T.PlaneGeometry(GOAL_W, 1.0), net); back.position.set(0, .45, .3); back.rotation.x = -.55; g.add(back);
  }
  const ballMesh = new T.Mesh(new T.SphereGeometry(BALL_R, 20, 14), new T.MeshStandardMaterial({ map: ballTexture(), roughness: .45 }));
  ballMesh.castShadow = true; group.add(ballMesh);
  const ball = { a: 0, n: 0, va: 0, vn: 0, rest: 0 };

  // ------------------------------------------------------------ çocuklar (yaya kalabalığına eklenir)
  const TEAM = [{ shirt: 0x0f7a3d, pants: 0xf2f2ee, shoe: 0xf0efe9, pattern: 5 }, { shirt: 0xd0202e, pants: 0x1d2a44, shoe: 0x262423, pattern: 5 }];
  const kids = [0, 1, 2, 3].map(i => {
    const team = i % 2, [x, z] = W((team ? 1 : -1) * (2 + (i > 1 ? 3 : 0)), (i > 1 ? 1 : -1) * .8);
    return { x, y: ground(x, z), z, yaw: 0, phase: i * 1.7, height: .54 + (i * .037) % .1, build: .9, stationary: true, waiting: true, kid: true,
      model: [0, 1, 3, 4][i], outfit: { ...TEAM[team], pants: i === 3 ? 0x2b3340 : TEAM[team].pants }, team, role: i > 1 ? 'arka' : 'ön', cool: 0, speed: 0 };
  });
  const score = [0, 0];
  let resetT = 0, cheerT = 0, askT = 0, lastP = null, lastScorer = 0, kickerTeam = 0;
  let match = { active: false, score: [0, 0], onGoal: null, onEnd: null };
  const axis = new T.Vector3();

  function sound(kind, near) {
    if (!near) return;
    const ac = gameAudio(); if (!ac) return;
    const t0 = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(kind === 'kick' ? 160 : 520, t0); o.frequency.exponentialRampToValueAtTime(kind === 'kick' ? 70 : 760, t0 + (kind === 'kick' ? .08 : .25));
    g.gain.setValueAtTime(kind === 'kick' ? .35 : .08, t0); g.gain.exponentialRampToValueAtTime(.001, t0 + (kind === 'kick' ? .12 : .35));
    o.connect(g).connect(ac.destination); o.start(t0); o.stop(t0 + .4);
  }
  const pick = a => a[Math.floor(Math.random() * a.length)];

  function kick(k, tA, tN, power) {
    const da = tA - ball.a, dn = tN - ball.n, d = Math.hypot(da, dn) || 1;
    ball.va = da / d * power; ball.vn = dn / d * power; k.cool = .9; kickerTeam = k.team;
  }

  // ------------------------------------------------------------ her kare
  function update(dt, player, toast) {
    dt = Math.min(dt, .05);
    const P = player ? L(player.x, player.z) : null;
    const near = player && Math.hypot(player.x - C[0], player.z - C[1]) < 28;
    // oyuncunun hızı (topa vurmak için)
    let pva = 0, pvn = 0;
    if (P && lastP) { pva = (P[0] - lastP[0]) / Math.max(dt, 1e-3); pvn = (P[1] - lastP[1]) / Math.max(dt, 1e-3); }
    lastP = P ? [...P] : null;
    if (Math.hypot(pva, pvn) > 30) pva = pvn = 0; // ışınlanma

    // --- top
    if (resetT > 0) { resetT -= dt; if (resetT <= 0) { ball.a = ball.n = ball.va = ball.vn = 0; } }
    ball.a += ball.va * dt; ball.n += ball.vn * dt;
    const f = Math.exp(-dt * .9); ball.va *= f; ball.vn *= f;
    if (Math.hypot(ball.va, ball.vn) < .05) ball.va = ball.vn = 0;
    // kenar (kaldırım ve park etmiş arabalar): sek
    if (Math.abs(ball.n) > halfW) { ball.n = Math.sign(ball.n) * halfW; ball.vn *= -.55; }
    // kale çizgisi: gol ya da geri sek
    if (Math.abs(ball.a) > HALF_L && resetT <= 0) {
      if (Math.abs(ball.n) < GOAL_W / 2 - BALL_R) {
        const scorer = ball.a > 0 ? 0 : 1; score[scorer]++; lastScorer = scorer;
        resetT = 1.8; cheerT = 1.6; ball.va *= .15; ball.vn *= .15;
        if (match.active) {
          match.score[scorer]++;
          match.onGoal?.(scorer, [...match.score]);
          if (match.score[scorer] >= 3) {
            const won = scorer === 0;
            match.active = false;
            match.onEnd?.(won, [...match.score]);
          }
        } else if (near && toast) toast(`${pick(LINES.goal)} ${scorer ? 'Kırmızılar' : 'Yeşiller'} attı · Yeşil ${score[0]} – ${score[1]} Kırmızı`);
        sound('cheer', near);
      } else { ball.a = Math.sign(ball.a) * HALF_L; ball.va *= -.5; }
    }
    if (Math.abs(ball.a) > HALF_L + .6) { ball.a = Math.sign(ball.a) * (HALF_L + .6); ball.va = 0; }
    // oyuncu topa koşarak vurur
    if (P) {
      const da = ball.a - P[0], dn = ball.n - P[1], d = Math.hypot(da, dn), sp = Math.hypot(pva, pvn);
      if (d < .5 && sp > .8) {
        const pw = Math.min(9, 2.5 + sp * .7);
        ball.va = (pva / sp * .7 + da / (d || 1) * .3) * pw; ball.vn = (pvn / sp * .7 + dn / (d || 1) * .3) * pw;
        sound('kick', near); kickerTeam = -1;
      } else if (d < .45) { ball.a = P[0] + da / (d || 1) * .45; ball.n = P[1] + dn / (d || 1) * .45; }
      // top oyuncunun ayağına geldi: çocuklar seslenir
      askT -= dt;
      if (d < 1.6 && sp < .5 && askT <= 0 && near && toast && resetT <= 0) { askT = 12; toast('Çocuklar: “' + pick(LINES.ask) + '”'); }
    }
    const [bx, bz] = W(ball.a, ball.n), by = ground(bx, bz) + BALL_R;
    const roll = Math.hypot(ball.va, ball.vn) * dt / BALL_R;
    if (roll > 0) { // yuvarlanma ekseni = yukarı × hız
      const vx = A[0] * ball.va + Nn[0] * ball.vn, vz = A[1] * ball.va + Nn[1] * ball.vn;
      axis.set(vz, 0, -vx).normalize(); if (axis.lengthSq() > 0) ballMesh.rotateOnWorldAxis(axis, roll);
    }
    ballMesh.position.set(bx, by, bz);

    // --- çocuklar: her takımdan topa en yakın olan kovalar, diğeri yerini tutar
    for (const team of [0, 1]) {
      const mine = kids.filter(k => k.team === team);
      const dir = team ? -1 : 1; // hücum yönü (+a: yeşil, -a: kırmızı)
      let chaser = mine[0], cd = Infinity;
      for (const k of mine) { const [ka, kn] = L(k.x, k.z), d = Math.hypot(ka - ball.a, kn - ball.n); if (d < cd) { cd = d; chaser = k; } }
      for (const k of mine) {
        k.cool -= dt;
        const [ka, kn] = L(k.x, k.z);
        let ta, tn, run = 3.4;
        if (cheerT > 0) { ta = ka; tn = kn; run = 0; }
        else if (k.stun > 0) { ta = ka; tn = kn; run = 0; k.stun -= dt; }
        else if (k === chaser) {
          // topun arkasına geç (kaleye doğru vuracak şekilde)
          ta = ball.a - dir * .32; tn = ball.n;
          if (cd < .42 && k.cool <= 0 && resetT <= 0) {
            const mate = mine.find(m => m !== k), [ma, mn] = L(mate.x, mate.z);
            const shoot = dir * ball.a > 1.5 || Math.random() < .45;
            if (shoot) kick(k, dir * (HALF_L + 1), (Math.random() - .5) * GOAL_W * 1.3, 5.5 + Math.random() * 2.5);
            else kick(k, ma + dir * 1.2, mn, 3.8 + Math.random() * 1.5);
            sound('kick', near);
          }
        } else {
          // destek: topun biraz önünde, kenarda; arkadaki kaleyi de gözet
          ta = T.MathUtils.clamp(ball.a + dir * (k.role === 'ön' ? 2.2 : -2.5), -HALF_L + .6, HALF_L - .6);
          tn = T.MathUtils.clamp(-ball.n * .6 + (k.role === 'ön' ? .9 : -.9), -halfW + .3, halfW - .3);
          run = 2.2;
        }
        const da = ta - ka, dn = tn - kn, d = Math.hypot(da, dn);
        const want = d > .08 ? Math.min(run, d * 3) : 0;
        k.speed += (want - k.speed) * Math.min(1, dt * 6);
        let na = ka, nn = kn;
        if (k.speed > .05 && d > 1e-3) { na += da / d * k.speed * dt; nn += dn / d * k.speed * dt; }
        // oyuncuya çarpma
        if (P) { const pa = na - P[0], pn = nn - P[1], pd = Math.hypot(pa, pn); if (pd < .55) { na = P[0] + pa / (pd || 1) * .55; nn = P[1] + pn / (pd || 1) * .55; } }
        // diğer çocuklarla üst üste binme
        for (const o of kids) if (o !== k) { const [oa, on] = L(o.x, o.z), qa = na - oa, qn = nn - on, qd = Math.hypot(qa, qn); if (qd < .45 && qd > 1e-4) { na = oa + qa / qd * .45; nn = on + qn / qd * .45; } }
        na = T.MathUtils.clamp(na, -HALF_L - .4, HALF_L + .4); nn = T.MathUtils.clamp(nn, -halfW - .2, halfW + .2);
        const [x, z] = W(na, nn), moved = Math.hypot(x - k.x, z - k.z);
        // yön: koşarken gittiği yere, dururken topa bak
        const face = moved > .002 ? Math.atan2(x - k.x, z - k.z) : Math.atan2(bx - x, bz - z);
        k.yaw += Math.atan2(Math.sin(face - k.yaw), Math.cos(face - k.yaw)) * Math.min(1, dt * 10);
        k.x = x; k.z = z; k.y = ground(x, z);
        k.waiting = moved < .002;
        if (!k.waiting) k.phase += moved * 4.8 / k.height;
        // gol sevinci: yerinde zıpla
        if (cheerT > 0 && k.team === lastScorer) k.y += Math.abs(Math.sin(cheerT * 9)) * .18;
      }
    }
    if (cheerT > 0) cheerT -= dt;
  }

  function startMatch(onGoal, onEnd) {
    match.active = true; match.score = [0, 0]; match.onGoal = onGoal; match.onEnd = onEnd;
    ball.a = ball.n = ball.va = ball.vn = 0; resetT = 0;
  }
  function stopMatch() { match.active = false; }
  function shoot(player, yaw) {
    if (!player) return false;
    const P = L(player.x, player.z);
    if (Math.hypot(ball.a - P[0], ball.n - P[1]) > 1.6) return false;
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    const fa = fx * A[0] + fz * A[1], fn = fx * Nn[0] + fz * Nn[1];
    ball.va = fa * 9.5; ball.vn = fn * 9.5; kickerTeam = 0;
    sound('kick', true);
    return true;
  }

  return { people: kids, update, startMatch, stopMatch, shoot, center: C, get matchActive() { return match.active; }, get state() { return { score: [...score], ball: { a: +ball.a.toFixed(2), n: +ball.n.toFixed(2) }, kids: kids.map(k => [+k.x.toFixed(1), +k.z.toFixed(1)]), center: C, halfW }; } };
}

export function createKidsMatch({ kids, getPlayer, getYaw, isActive, toast }) {
  const prompt = document.createElement('div');
  prompt.className = 'npc-prompt';
  prompt.style.bottom = '132px';
  prompt.hidden = true;
  document.body.append(prompt);

  const hud = document.createElement('div');
  hud.style.cssText = 'position:fixed;left:50%;top:76px;transform:translateX(-50%);z-index:22;padding:8px 16px;border-radius:14px;background:rgba(20,42,30,.9);color:#f5f3e6;font:600 13px system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.35);display:flex;gap:12px;align-items:center';
  hud.hidden = true;
  document.body.append(hud);

  const WIN_LINES = ['Abi efsane attın!', 'Kaf Sin Kaf! Çok iyi oynadın!', 'Helal olsun, mahallenin yıldızı!'];
  const LOSE_LINES = ['Rövanş isteriz!', 'İyi maçtı abi, bir daha oynayalım!', 'Kırmızılar bugün formdaydı!'];
  const pick = a => a[Math.floor(Math.random() * a.length)];

  function renderHud(sc) {
    hud.innerHTML = `<span>⚽ <b>1705 Sk. Maçı</b></span><span>Yeşil (Sen) <b>${sc[0]}</b> – <b>${sc[1]}</b> Kırmızı</span><small style="opacity:.8">Boşluk: Şut · Esc: Çık</small>`;
  }

  function begin() {
    if (!kids || kids.matchActive) return;
    kids.startMatch(
      (scorer, sc) => {
        renderHud(sc);
        toast(scorer === 0 ? 'GOOOOL! Yeşiller (Sen) attı!' : 'Kırmızılar gol attı!');
      },
      (won, sc) => {
        hud.hidden = true;
        const pts = won ? 80 : 20;
        fame.add(pts, '1705 Sokak maçı');
        toast(`Maç bitti (${sc[0]}–${sc[1]})! Çocuklar: “${pick(won ? WIN_LINES : LOSE_LINES)}” (+${pts} Ün)`);
      }
    );
    renderHud([0, 0]);
    hud.hidden = false;
    toast('Maç başladı! İlk 3 gol atan kazanır. Koşarak sür, Boşluk ile şut at!');
  }

  function nearCourt() {
    if (!kids?.center) return false;
    const p = getPlayer();
    return Math.hypot(p.x - kids.center[0], p.z - kids.center[1]) < 12;
  }

  window.addEventListener('keydown', e => {
    if (!isActive() || ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
    if (kids?.matchActive) {
      if (e.code === 'Space' && !e.repeat) {
        if (kids.shoot(getPlayer(), getYaw())) { e.preventDefault(); e.stopImmediatePropagation(); }
      } else if (e.code === 'Escape' && !e.repeat) {
        kids.stopMatch(); hud.hidden = true; toast('Sokak maçından çıktın.');
        e.preventDefault(); e.stopImmediatePropagation();
      }
      return;
    }
    if (e.code === 'Space' && !e.repeat && nearCourt()) {
      e.preventDefault(); e.stopImmediatePropagation(); begin();
    }
  }, true);

  prompt.onclick = begin;

  function update() {
    const active = isActive() && !!kids;
    if (!active) { prompt.hidden = true; if (kids?.matchActive) hud.hidden = true; return; }
    if (kids.matchActive) {
      prompt.hidden = true; hud.hidden = false;
      return;
    }
    hud.hidden = true;
    const show = nearCourt();
    prompt.textContent = 'Boşluk: Çocuklarla maça katıl (3 golde biter)';
    prompt.hidden = !show;
  }

  return { update };
}
