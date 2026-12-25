// İzmir Masa & Kıyı Kültürleri:
// 1. Batı İskele / Alaybey çay bahçesinde Hızlı Pişti mini oyunu
// 2. Konak Saat Kulesi çevresinde 3D güvercin sürüsü & yem atma
// 3. Kordon çimlerinde oturup çiğdem çitleme
import * as T from './vendor/three.module.min.js';
import { AX, AZ } from './alsancak.js';
import { KONAK } from './data/konak_osm.js';
import { KORDON } from './data/kordon_osm.js';
import { wallet, tl } from './cuzdan.js';
import { fame } from './olaylar.js';
import { sfx } from './ses.js';

function pip(x, z, p) {
  let ins = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const xi = p[i][0], zi = p[i][1], xj = p[j][0], zj = p[j][1];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) ins = !ins;
  }
  return ins;
}

export function createCultureActivities({ scene, world, getPlayer, isActive, toast, release }) {
  const prompt = document.createElement('div');
  prompt.className = 'npc-prompt';
  prompt.style.bottom = '132px';
  prompt.hidden = true;
  document.body.append(prompt);

  // ---------------------------------------------------------------- 1. Konak Saat Kulesi 3D Güvercin Sürüsü
  const pigeons = [];
  const clockPos = KONAK.clock ? [AX + KONAK.clock[0], AZ + KONAK.clock[1]] : null;
  if (clockPos) {
    const bodyGeo = new T.SphereGeometry(.088, 10, 8);
    const headGeo = new T.SphereGeometry(.046, 8, 6);
    const beakGeo = new T.ConeGeometry(.016, .045, 6);
    const tailGeo = new T.BoxGeometry(.075, .014, .11);
    const wingGeo = new T.BoxGeometry(.21, .015, .085);
    const mats = [0x8e979e, 0x6f7880, 0xcfd5da, 0x5c646c].map(c => new T.MeshStandardMaterial({ color: c, roughness: .78 }));
    const neckMat = new T.MeshStandardMaterial({ color: 0x3f6b5e, roughness: .45, metalness: .25 });
    const beakMat = new T.MeshStandardMaterial({ color: 0xd98a3c, roughness: .6 });
    const y0 = world.heightAt(clockPos[0], clockPos[1]);
    for (let i = 0; i < 30; i++) {
      const g = new T.Group(), m = mats[i % mats.length];
      const b = new T.Mesh(bodyGeo, m); b.scale.set(1, .82, 1.48); g.add(b);
      const hd = new T.Mesh(headGeo, i % 2 ? neckMat : m); hd.position.set(0, .065, .095); g.add(hd);
      const bk = new T.Mesh(beakGeo, beakMat); bk.rotation.x = Math.PI / 2; bk.position.set(0, .06, .145); g.add(bk);
      const tlM = new T.Mesh(tailGeo, mats[1]); tlM.position.set(0, .01, -.13); tlM.rotation.x = -.15; g.add(tlM);
      const lw = new T.Mesh(wingGeo, m); lw.position.set(-.095, .03, 0); g.add(lw);
      const rw = new T.Mesh(wingGeo, m); rw.position.set(.095, .03, 0); g.add(rw);
      const a = (i / 30) * Math.PI * 2 + (i % 3) * .2, r = 7.2 + (i % 5) * 2.2;
      const x = clockPos[0] + Math.cos(a) * r, z = clockPos[1] + Math.sin(a) * r;
      const hy = world.heightAt(x, z) + .085 || (y0 + .085);
      g.position.set(x, hy, z); g.rotation.y = a + Math.PI / 2;
      scene.add(g);
      pigeons.push({ g, lw, rw, hd, x, z, y: hy, homeX: x, homeZ: z, homeY: hy, phase: i * 1.17, mode: 'ground', t: 0 });
    }
  }
  let pigeonFlyT = 0;
  function feedPigeons() {
    if (!wallet.spend(10, 'Saat Kulesi güvercin yemi')) { toast('Yem için 10 ₺ gerekiyor.'); return; }
    sfx.coin?.(.3);
    pigeonFlyT = 9.0;
    const p = getPlayer();
    for (const q of pigeons) { q.mode = 'gather'; q.t = 0; q.tx = p.x + (Math.random() - .5) * 3; q.tz = p.z + (Math.random() - .5) * 3; }
    fame.add(15, 'Saat Kulesi güvercinleri');
    toast('🕊 Güvercinler yem için etrafına toplandı ve havalandı! (+15 Ün)');
  }

  // ---------------------------------------------------------------- 2. Batı İskele / Alaybey Hızlı Pişti
  const PISTI_SPOTS = [
    { name: 'Batı İskele', x: -4.6, z: -49.25 },
    { name: 'Alaybey Çay Bahçesi', x: 55, z: -558 }
  ];
  const dlg = document.createElement('dialog');
  dlg.style.cssText = 'max-width:440px;width:92vw;padding:20px;border:0;border-radius:18px;background:#f7f3e8;color:#1e2c25;box-shadow:0 24px 60px rgba(0,0,0,.45);font:14px/1.4 system-ui,sans-serif';
  dlg.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
      <strong style="font-size:17px">🃏 Hızlı Pişti</strong>
      <button type="button" id="ps-close" style="background:#e3ded0;border-radius:8px;padding:4px 10px;font-weight:700">✕</button>
    </div>
    <div id="ps-setup">
      <p style="margin:0 0 12px;color:#4a5a52">Çay bahçesinde hızlı tek el Pişti! Aynı sayı veya Vale (J) yerdeki kartları toplar. Tek kartı alırsan Pişti (+10 puan).</p>
      <div style="display:flex;gap:8px">
        <button type="button" id="ps-free" class="primary-button" style="flex:1;padding:10px">Çayına (Ücretsiz)</button>
        <button type="button" id="ps-bet" class="primary-button" style="flex:1;padding:10px;background:#8a5a2f">50 ₺ İddia</button>
      </div>
    </div>
    <div id="ps-play" hidden>
      <div style="display:flex;justify-content:space-between;font-size:12px;color:#556;margin-bottom:8px">
        <span id="ps-score">Sen: 0 · Rakip: 0</span>
        <span id="ps-deck">Deste: 52</span>
      </div>
      <div id="ps-table" style="min-height:94px;background:#21543d;color:#fff;border-radius:12px;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:10px;margin-bottom:10px">
        <small id="ps-msg" style="opacity:.85;margin-bottom:6px">Ortadaki kart</small>
        <div id="ps-top" style="font-size:26px;font-weight:800;background:#fff;color:#1b2420;padding:8px 14px;border-radius:8px;min-width:56px;text-align:center">—</div>
      </div>
      <div id="ps-hand" style="display:flex;gap:8px;justify-content:center"></div>
    </div>`;
  document.body.append(dlg);

  const SUITS = ['♠', '♥', '♦', '♣'], RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  let ps = null;
  function cardVal(c) {
    if (c.r === 'J' || c.r === 'A') return 1;
    if (c.r === '10' && c.s === '♦') return 3;
    if (c.r === '2' && c.s === '♣') return 2;
    return 0;
  }
  function startPisti(stake) {
    if (stake > 0 && !wallet.spend(stake, 'Hızlı Pişti iddiası')) { toast(`İddia için ${tl(stake)} gerekiyor.`); return; }
    const deck = [];
    for (const s of SUITS) for (const r of RANKS) deck.push({ s, r });
    for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[deck[i], deck[j]] = [deck[j], deck[i]]; }
    const table = deck.splice(0, 4);
    ps = { stake, deck, table, me: deck.splice(0, 4), ai: deck.splice(0, 4), myPts: 0, aiPts: 0, myCnt: 0, aiCnt: 0, msg: 'Kart seç ve oyna' };
    dlg.querySelector('#ps-setup').hidden = true;
    dlg.querySelector('#ps-play').hidden = false;
    renderPisti();
  }
  function playCard(who, card) {
    const top = ps.table[ps.table.length - 1];
    const match = top && (card.r === top.r || card.r === 'J');
    ps.table.push(card);
    if (match) {
      const pisti = ps.table.length === 2 && card.r === top.r;
      const pts = ps.table.reduce((s, c) => s + cardVal(c), 0) + (pisti ? 10 : 0);
      const cnt = ps.table.length;
      if (who === 'me') { ps.myPts += pts; ps.myCnt += cnt; ps.msg = pisti ? '🔥 PİŞTİ! (+10)' : `Yerdeki ${cnt} kartı aldın!`; }
      else { ps.aiPts += pts; ps.aiCnt += cnt; ps.msg = pisti ? 'Rakip Pişti yaptı!' : `Rakip ${cnt} kartı aldı.`; }
      ps.table = [];
      sfx.snap?.(.35);
    } else {
      ps.msg = `${who === 'me' ? 'Sen' : 'Rakip'}: ${card.s}${card.r}`;
    }
  }
  function renderPisti() {
    if (!ps) return;
    dlg.querySelector('#ps-score').textContent = `Sen: ${ps.myPts} (${ps.myCnt} kart) · Rakip: ${ps.aiPts}`;
    dlg.querySelector('#ps-deck').textContent = `Deste: ${ps.deck.length}`;
    dlg.querySelector('#ps-msg').textContent = ps.msg;
    const top = ps.table[ps.table.length - 1];
    const topEl = dlg.querySelector('#ps-top');
    topEl.textContent = top ? `${top.s}${top.r}` : 'Boş';
    topEl.style.color = top && (top.s === '♥' || top.s === '♦') ? '#c8232b' : '#1b2420';
    const handEl = dlg.querySelector('#ps-hand');
    handEl.innerHTML = '';
    ps.me.forEach((c, idx) => {
      const b = document.createElement('button'); b.type = 'button';
      b.style.cssText = 'font-size:20px;font-weight:800;padding:10px 14px;border-radius:10px;background:#fff;border:2px solid #d5cfbe;min-width:56px';
      b.style.color = (c.s === '♥' || c.s === '♦') ? '#c8232b' : '#1b2420';
      b.textContent = `${c.s}${c.r}`;
      b.onclick = () => {
        ps.me.splice(idx, 1);
        playCard('me', c);
        if (ps.ai.length) {
          const t = ps.table[ps.table.length - 1];
          const aiIdx = Math.max(0, ps.ai.findIndex(x => t && (x.r === t.r || x.r === 'J')));
          playCard('ai', ps.ai.splice(aiIdx, 1)[0]);
        }
        if (!ps.me.length && !ps.ai.length) {
          if (ps.deck.length >= 8) { ps.me = ps.deck.splice(0, 4); ps.ai = ps.deck.splice(0, 4); }
          else {
            if (ps.myCnt > ps.aiCnt) ps.myPts += 3; else if (ps.aiCnt > ps.myCnt) ps.aiPts += 3;
            const win = ps.myPts >= ps.aiPts;
            if (win) {
              if (ps.stake > 0) wallet.add(ps.stake * 2, 'Hızlı Pişti galibiyeti');
              fame.add(ps.stake > 0 ? 40 : 30, 'Hızlı Pişti');
              sfx.coin?.(.5);
              toast(`🃏 Pişti’yi kazandın (${ps.myPts}–${ps.aiPts})! ${ps.stake > 0 ? `+${tl(ps.stake * 2)} ` : ''}+${ps.stake > 0 ? 40 : 30} Ün`);
            } else {
              sfx.lose?.(.4);
              toast(`🃏 Rakip kazandı (${ps.aiPts}–${ps.myPts}). Bir dahaki ele!`);
            }
            dlg.close(); return;
          }
        }
        renderPisti();
      };
      handEl.append(b);
    });
  }
  dlg.querySelector('#ps-close').onclick = () => dlg.close();
  dlg.querySelector('#ps-free').onclick = () => startPisti(0);
  dlg.querySelector('#ps-bet').onclick = () => startPisti(50);
  dlg.addEventListener('close', () => { ps = null; release?.(); });
  function openPisti() {
    if (dlg.open) return;
    release?.();
    dlg.querySelector('#ps-setup').hidden = false;
    dlg.querySelector('#ps-play').hidden = true;
    dlg.showModal();
  }

  // ---------------------------------------------------------------- 3. Kordon Çimlerinde Çiğdem Çitleme
  function inKordonGrass(x, z) {
    const u = x - AX, v = z - AZ;
    return KORDON.grass.some(g => pip(u, v, g.p || g));
  }
  let cigdemCool = 0;
  function sitCigdem() {
    if (cigdemCool > 0) { toast('Biraz önce çiğdem çitledin, Kordon havasının tadını çıkar!'); return; }
    if (!wallet.spend(20, 'Kordon çiğdem')) { toast('Çiğdem için 20 ₺ gerekiyor.'); return; }
    cigdemCool = 45;
    sfx.coin?.(.3);
    fame.add(15, 'Kordon’da çiğdem');
    toast('🌻 Kordon çimlerinde gün batımına karşı çiğdem çitliyorsun! (+15 Ün)');
  }

  // ---------------------------------------------------------------- Etkileşim & Güncelleme
  let activeSpot = null; // { kind: 'pisti' | 'pigeon' | 'cigdem', text }
  window.addEventListener('keydown', e => {
    if (!isActive() || dlg.open || !activeSpot || e.repeat) return;
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
    if (activeSpot.kind === 'pisti' && e.code === 'KeyP') { e.preventDefault(); e.stopImmediatePropagation(); openPisti(); }
    else if (activeSpot.kind === 'pigeon' && e.code === 'KeyE') { e.preventDefault(); e.stopImmediatePropagation(); feedPigeons(); }
    else if (activeSpot.kind === 'cigdem' && e.code === 'KeyG') { e.preventDefault(); e.stopImmediatePropagation(); sitCigdem(); }
  }, true);
  prompt.onclick = () => {
    if (!activeSpot) return;
    if (activeSpot.kind === 'pisti') openPisti();
    else if (activeSpot.kind === 'pigeon') feedPigeons();
    else if (activeSpot.kind === 'cigdem') sitCigdem();
  };

  function update(dt = .016) {
    if (cigdemCool > 0) cigdemCool -= dt;
    // Güvercin animasyonu
    if (pigeons.length) {
      const now = performance.now() / 1000;
      if (pigeonFlyT > 0) {
        pigeonFlyT -= dt;
        for (const q of pigeons) {
          q.t += dt;
          if (q.t < 2.2) {
            q.x += (q.tx - q.x) * Math.min(1, dt * 2.5);
            q.z += (q.tz - q.z) * Math.min(1, dt * 2.5);
            q.y = q.homeY + Math.abs(Math.sin(now * 8 + q.phase)) * .06;
            q.lw.rotation.z = q.rw.rotation.z = 0;
          } else {
            const ang = now * 1.3 + q.phase, rad = 11 + (q.phase % 3) * 2;
            const tx = clockPos[0] + Math.cos(ang) * rad, tz = clockPos[1] + Math.sin(ang) * rad;
            q.x += (tx - q.x) * Math.min(1, dt * 2.2);
            q.z += (tz - q.z) * Math.min(1, dt * 2.2);
            q.y += (q.homeY + 7 + Math.sin(now * 2 + q.phase) * 1.5 - q.y) * Math.min(1, dt * 2);
            const fl = Math.sin(now * 16 + q.phase) * .7;
            q.lw.rotation.z = fl; q.rw.rotation.z = -fl;
            q.g.rotation.y = -ang;
          }
          q.g.position.set(q.x, q.y, q.z);
        }
        if (pigeonFlyT <= 0) {
          for (const q of pigeons) { q.x = q.homeX; q.z = q.homeZ; q.y = q.homeY; q.lw.rotation.z = q.rw.rotation.z = 0; q.g.rotation.x = 0; q.g.position.set(q.x, q.y, q.z); }
        }
      } else {
        for (const q of pigeons) {
          const walkA = now * .45 + q.phase;
          const wx = q.homeX + Math.cos(walkA) * .65, wz = q.homeZ + Math.sin(walkA) * .65;
          const hop = Math.max(0, Math.sin(now * 3.4 + q.phase) - .72) * .1;
          const peck = Math.max(0, Math.sin(now * 5.2 + q.phase * 1.7) - .55) * .55;
          q.g.position.set(wx, q.homeY + hop, wz);
          q.g.rotation.y = -walkA;
          q.g.rotation.x = peck;
        }
      }
    }

    if (!isActive() || dlg.open) { prompt.hidden = true; activeSpot = null; return; }
    const p = getPlayer();
    let found = null;
    if (clockPos && Math.hypot(p.x - clockPos[0], p.z - clockPos[1]) < 18) {
      found = { kind: 'pigeon', text: 'E: Saat Kulesi güvercinlerine yem (darı) at (10 ₺)' };
    } else if (PISTI_SPOTS.some(s => Math.hypot(p.x - s.x, p.z - s.z) < 7.5)) {
      found = { kind: 'pisti', text: 'P: Masada Hızlı Pişti oyna' };
    } else if (inKordonGrass(p.x, p.z)) {
      found = { kind: 'cigdem', text: 'G: Çimlere otur ve çiğdem çitle (20 ₺)' };
    }
    activeSpot = found;
    prompt.hidden = !found;
    if (found) prompt.textContent = found.text;
  }

  return { update, get busy() { return dlg.open; } };
}
