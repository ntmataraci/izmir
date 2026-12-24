import * as T from './vendor/three.module.min.js';
import { wallet, tl } from './cuzdan.js';
import { fame } from './olaylar.js';
import { sfx } from './ses.js';
import { ALAN, DUVAR, alanda, yerel } from './mevsim.js';

// Kar topu savaşı (yalnız kışın, sahil durağının yanında). Dört rakip kar siperlerinin arkasından atar.
//  Boşluk (ev sahibinin yanında): başlat · Boşluk basılı: güç topla, bırakınca at · Shift: siper al · Esc: çekil
const SURE = 90, CAN = 6, RAKIP_CAN = 3, ODUL = 150, AD = ['Efe', 'Defne', 'Kerem', 'Elif'];
const CSS = `.kt-ui{position:fixed;inset:0;pointer-events:none;z-index:22;font-family:system-ui,sans-serif}.kt-ui[hidden],.kt-ui [hidden]{display:none!important}
.kt-tablo{position:absolute;left:50%;top:18px;transform:translateX(-50%);display:flex;gap:18px;align-items:center;padding:10px 18px;border-radius:14px;background:rgba(20,40,62,.88);color:#f1f7fd;font-size:13px}
.kt-tablo strong{font-size:22px;font-variant-numeric:tabular-nums}.kt-tablo i{display:inline-block;width:10px;height:10px;margin:0 1.5px;border-radius:50%;background:#fff}.kt-tablo i.yok{background:rgba(255,255,255,.2)}
.kt-kisi{display:grid;gap:3px;text-align:center}.kt-kisi.cikti{opacity:.4;text-decoration:line-through}
.kt-nisan{position:absolute;left:50%;top:50%;width:34px;height:34px;margin:-17px;border:2px solid rgba(255,255,255,.9);border-radius:50%;box-shadow:0 0 5px rgba(0,30,60,.7),inset 0 0 4px rgba(0,30,60,.5)}
.kt-nisan::after{content:'';position:absolute;left:50%;top:50%;width:4px;height:4px;margin:-2px;border-radius:50%;background:#fff}
.kt-guc{position:absolute;left:50%;top:calc(50% + 30px);width:90px;height:7px;margin-left:-45px;border-radius:4px;background:rgba(10,30,50,.55);overflow:hidden}.kt-guc i{display:block;height:100%;width:0;background:linear-gradient(90deg,#9ad7ff,#fff)}
.kt-ipucu{position:absolute;left:50%;bottom:112px;transform:translateX(-50%);padding:8px 15px;border-radius:99px;background:rgba(20,40,62,.88);color:#f1f7fd;font-size:13px;white-space:nowrap;pointer-events:auto;cursor:pointer}
.kt-yazi{position:absolute;left:50%;top:30%;transform:translate(-50%,-50%);padding:12px 22px;border-radius:14px;background:rgba(20,40,62,.9);color:#fff;font-size:20px;font-weight:700;text-align:center;max-width:82vw}
.kt-kar{position:absolute;inset:0;opacity:0;transition:opacity 1.1s;background:radial-gradient(circle at 38% 42%,rgba(255,255,255,.96) 0 9%,transparent 21%),radial-gradient(circle at 62% 58%,rgba(255,255,255,.93) 0 7%,transparent 18%),radial-gradient(ellipse at center,rgba(255,255,255,.12) 40%,rgba(235,245,255,.75))}
.kt-kar.var{opacity:1;transition:none}
.kt-dugme{position:absolute;right:22px;bottom:96px;display:none;gap:12px}.kt-dugme button{pointer-events:auto;width:76px;height:76px;border:0;border-radius:50%;background:rgba(255,255,255,.88);color:#17324d;font:700 15px system-ui;touch-action:none}
@media (pointer:coarse){.kt-dugme{display:flex}.kt-ipucu{white-space:normal;width:78vw;text-align:center;bottom:200px}}`;
function el(tag, cls, parent, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; parent?.appendChild(e); return e; }

export function createSnowFight({ scene, camera, world, getPlayer, setPose, toast, isActive, EYE }) {
  document.head.append(Object.assign(document.createElement('style'), { textContent: CSS }));
  const K = world.kis, rakip = K.rakipler, ui = el('div', 'kt-ui', document.body);
  const kar = el('div', 'kt-kar', ui), tablo = el('div', 'kt-tablo', ui), nisan = el('div', 'kt-nisan', ui), guc = el('div', 'kt-guc', ui), gucI = el('i', null, guc);
  const ipucu = el('div', 'kt-ipucu', ui), yazi = el('div', 'kt-yazi', ui), dugme = el('div', 'kt-dugme', ui), bSiper = el('button', null, dugme, 'Siper'), bAt = el('button', null, dugme, 'At');
  const elde = new T.Mesh(new T.IcosahedronGeometry(.038, 3), new T.MeshStandardMaterial({ color: 0xffffff, roughness: .9, emissive: 0xaebccb, emissiveIntensity: .3 })); elde.visible = false; scene.add(elde);
  // Güç toplarken topun yolunu gösteren noktalar
  const iz = new T.InstancedMesh(new T.SphereGeometry(.028, 8, 6), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .75 }), 14); iz.frustumCulled = false; iz.visible = false; scene.add(iz);
  let durum = 'yok', sure = 0, bekle = 0, can = CAN, basili = false, sarj = 0, hazir = 0, siper = false, isabet = 0, sesli = null, hazirlandi = false;
  const eski = new T.Vector3(), hiz = new T.Vector3(), yon = new T.Vector3(), from = new T.Vector3(), v = new T.Vector3(), m4 = new T.Matrix4();
  const kisSimdi = () => K.mevsim === 'kis', yuv = i => DUVAR[2 + i];
  const bak = (w, x, z) => { w.yaw = Math.atan2(x - w.x, z - w.z); };

  function diz() { // oyun dışında: ev sahibi önde, öbürleri siperlerin başında bekler
    rakip.forEach((w, i) => {
      const [x, z] = i === 0 ? alanda(11.5, 0) : alanda(-5.4, yuv(i)[1]);
      Object.assign(w, { x, z, y: .07, hidden: false, waiting: true, atis: null, egil: 0, can: RAKIP_CAN, durum: 'dur' });
      w.yaw = i === 0 ? Math.atan2(ALAN.u[0], ALAN.u[1]) : Math.atan2(ALAN.u[0], ALAN.u[1]);
    });
    hazirlandi = true;
  }
  function yaz() {
    tablo.innerHTML = '';
    const kisi = (ad, n, max, cikti) => { const k = el('div', 'kt-kisi' + (cikti ? ' cikti' : ''), tablo); el('span', null, k, ad); const s = el('span', null, k); for (let i = 0; i < max; i++) el('i', i < n ? '' : 'yok', s); };
    kisi('Sen', can, CAN); sesli = el('strong', null, tablo, ''); rakip.forEach((w, i) => kisi(AD[i], w.can, RAKIP_CAN, w.can <= 0)); saat();
  }
  function saat() { const s = Math.max(0, Math.ceil(sure)); if (sesli) sesli.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  function goster(t) { yazi.textContent = t; yazi.hidden = false; }
  function basla() {
    durum = 'hazirlik'; bekle = 2.4; sure = SURE; can = CAN; isabet = 0; basili = false; siper = false; sarj = 0; hazir = 0;
    rakip.forEach((w, i) => { const [x, z] = alanda(-5.05, yuv(i)[1]); Object.assign(w, { x, z, y: -.6, can: RAKIP_CAN, durum: 'sakla', sure: 1.2 + i * .8, atis: null, egil: 0, slot: i }); bak(w, ...alanda(9, 0)); });
    const [x, z] = alanda(10.2, 0); setPose(x, z, Math.atan2(ALAN.u[0], ALAN.u[1]), .02); eski.copy(getPlayer());
    yaz(); goster('Kar topu savaşı! Boşluk’u basılı tut, bırakınca at · Shift: siper al');
  }
  function bitir(cekildi) {
    durum = 'bitti'; bekle = 4.5; basili = false; elde.visible = iz.visible = false;
    const kalan = rakip.filter(w => w.can > 0).length, dusen = 4 - kalan, onlar = rakip.reduce((n, w) => n + Math.max(0, w.can), 0);
    const kazandi = !cekildi && can > 0 && (!kalan || can / CAN > onlar / (4 * RAKIP_CAN));
    if (kazandi) { const o = ODUL + (can === CAN ? 100 : 0); wallet.add(o, 'Kar topu savaşı'); fame.add(30, 'Kar topu savaşı'); sfx.coin(.6); goster(`Kazandın! ${dusen} rakip saf dışı, ${isabet} isabet${can === CAN ? ' · Hiç vurulmadın!' : ''}  +${tl(o)}, +30 Ün`); }
    else { sfx.lose?.(.5); goster(cekildi ? 'Savaştan çekildin.' : can <= 0 ? `Kar içinde kaldın! ${isabet} isabet yaptın.` : `Süre doldu, onlar önde. ${isabet} isabet yaptın.`); }
    for (const w of rakip) { w.atis = null; w.egil = 0; }
  }
  // Bakış yönünde, hafif yukarı kavisli atış
  function atis(out) { camera.getWorldDirection(yon); const s = 13 + 11 * sarj; out.copy(yon).multiplyScalar(s); out.y += s * .085; from.copy(camera.position).addScaledVector(yon, .5); from.y -= .1; return out; }
  const duvarda = q => { if (q.y > 1.12) return false; const [u, w] = yerel(q.x, q.z); return DUVAR.some(([a, b, g, h]) => q.y < h + .04 && Math.abs(u - a) < .3 && Math.abs(w - b) < g / 2); };
  function birak() {
    if (!basili) return; basili = false; iz.visible = false;
    if (durum !== 'oyun') return;
    atis(v); hazir = .55; sfx.karAt?.();
    K.toplar.at(from, v, q => {
      if (duvarda(q)) return true;
      for (const w of rakip) {
        if (w.can <= 0) continue;
        const bas = w.y + 1.74 * w.height;
        if (q.y < bas + .08 && q.y > .1 && Math.hypot(q.x - w.x, q.z - w.z) < .36) { if (durum === 'oyun') vur(w, q.y > bas - .3); return true; }
      }
      return false;
    });
  }
  function vur(w, kafa) {
    w.can -= kafa ? 2 : 1; isabet++; sfx.karVur?.(); w.atis = null; w.durum = 'sakla'; w.sure = 1.6;
    const ad = AD[rakip.indexOf(w)];
    if (w.can <= 0) { w.durum = 'cikti'; w.sure = 1.4; toast(`${ad} saf dışı!`); } else if (kafa) toast(`Tam isabet! ${ad} şapkasından vuruldu.`);
    yaz(); if (rakip.every(q => q.can <= 0)) bitir();
  }
  function vuruldum() {
    if (durum !== 'oyun') return;
    can--; sfx.karVur?.(1); kar.classList.add('var'); setTimeout(() => kar.classList.remove('var'), 120); yaz(); if (can <= 0) bitir();
  }
  function yapayZeka(w, i, dt, p) {
    w.sure -= dt; const Y = .07, zor = 1 + (1 - sure / SURE) * .5;
    let hy = Y - .67;
    if (w.durum === 'cikti') { hy = w.sure > .5 ? Y : -3; w.egil = Math.max(0, Math.min(1, (1.4 - w.sure) * 2)); if (w.sure < 0) { w.hidden = true; w.y = -200; return; } }
    else if (w.durum === 'sakla') {
      if (w.kay != null) { // siperin arkasında yer değiştir
        const [u0, v0] = yerel(w.x, w.z), dv = w.kay - v0; if (Math.abs(dv) < .06) { w.kay = null; w.waiting = true; } else { const s = Math.sign(dv) * Math.min(Math.abs(dv), 2.1 * dt), [x, z] = alanda(u0, v0 + s); w.x = x; w.z = z; w.phase += Math.abs(s) * 4.8; w.waiting = false; }
      }
      if (w.sure <= 0 && w.kay == null && rakip.filter(r => r.durum === 'nisan' || r.durum === 'at').length < (sure > 55 ? 1 : 2)) { w.durum = 'nisan'; w.sure = 1.25 / zor; w.atti = false; }
    } else if (w.durum === 'nisan') {
      hy = Y; bak(w, p.x, p.z); w.atis = Math.min(.42, (1 - w.sure * zor / 1.25) * .42);
      if (w.sure <= 0) { w.durum = 'at'; w.sure = .38; }
    } else {
      hy = Y; w.atis = .42 + .58 * (1 - Math.max(0, w.sure) / .38);
      if (!w.atti && w.atis > .66) {
        w.atti = true; const t = Math.hypot(p.x - w.x, p.z - w.z) / 14.5, e = 1.8 / zor, h = () => (Math.random() + Math.random() - 1) * e;
        K.firlat(w, p.x + hiz.x * t * .55 + h(), p.y - .35 + h() * .7, p.z + hiz.z * t * .55 + h(), 14.5, q => {
          if (duvarda(q)) return true; const o = getPlayer();
          if (Math.hypot(q.x - o.x, q.z - o.z) < .36 && q.y < o.y + .16) { vuruldum(); return true; } return false;
        }); sfx.karAt?.(.4);
      }
      if (w.sure <= -.4) { w.durum = 'sakla'; w.atis = null; w.sure = (1.5 + Math.random() * 2.6) / zor; if (Math.random() < .55) w.kay = yuv(i)[1] + (Math.random() - .5) * 1.7; }
    }
    w.y += (hy - w.y) * Math.min(1, dt * 9);
  }

  const yakin = () => { const p = getPlayer(), w = rakip[0]; return durum === 'yok' && kisSimdi() && Math.hypot(p.x - w.x, p.z - w.z) < 2.8; };
  const bas = () => { if (durum === 'oyun' && !basili && hazir <= 0) { basili = true; sarj = 0; } };
  window.addEventListener('keydown', e => {
    if (!isActive()) return;
    if (durum === 'yok') { if (e.code === 'Space' && !e.repeat && yakin()) { basla(); e.preventDefault(); e.stopImmediatePropagation(); } return; }
    if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (durum !== 'bitti') bitir(true); return; }
    if (e.code === 'Space') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) bas(); }
    if (/^Shift/.test(e.code)) siper = true;
  }, true);
  window.addEventListener('keyup', e => { if (e.code === 'Space') birak(); if (/^Shift/.test(e.code)) siper = false; }, true);
  window.addEventListener('blur', () => { siper = false; basili = false; iz.visible = false; });
  ipucu.addEventListener('click', () => { if (isActive() && yakin()) basla(); });
  bAt.addEventListener('pointerdown', e => { e.preventDefault(); bas(); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) bAt.addEventListener(n, birak);
  bSiper.addEventListener('pointerdown', e => { e.preventDefault(); siper = !siper; bSiper.textContent = siper ? 'Kalk' : 'Siper'; });

  function update(dt) {
    const active = isActive(), oyunda = durum === 'oyun' || durum === 'hazirlik';
    if (durum !== 'yok' && (!active && !document.querySelector('dialog[open]') || !kisSimdi())) { durum = 'yok'; hazirlandi = false; elde.visible = iz.visible = false; }
    ui.hidden = !active; if (!kisSimdi()) { hazirlandi = false; ui.hidden = true; return; }
    if (!hazirlandi) diz();
    tablo.hidden = durum === 'yok'; nisan.hidden = guc.hidden = durum !== 'oyun'; dugme.style.visibility = oyunda ? 'visible' : 'hidden'; if (durum === 'yok') yazi.hidden = true;
    ipucu.hidden = !yakin(); if (!ipucu.hidden) ipucu.textContent = `Boşluk: kar topu savaşına gir · 4 rakip, ${SURE} sn, ödül ${tl(ODUL)}`;
    if (durum === 'yok' || !active) return;
    const p = getPlayer();
    if (durum === 'bitti') { bekle -= dt; p.y += (world.heightAt(p.x, p.z) + EYE - p.y) * Math.min(1, dt * 9); if (bekle <= 0) { durum = 'yok'; yazi.hidden = true; siper = false; diz(); } return; }
    // Kendi yarı sahanda kal
    const [u, w] = yerel(p.x, p.z), cu = T.MathUtils.clamp(u, 3, 12.5), cv = T.MathUtils.clamp(w, -6.6, 6.6);
    if (cu !== u || cv !== w) { const [x, z] = alanda(cu, cv); p.x = x; p.z = z; }
    hiz.lerp(v.set((p.x - eski.x) / Math.max(dt, .001), 0, (p.z - eski.z) / Math.max(dt, .001)), Math.min(1, dt * 6)); eski.copy(p);
    p.y += (world.heightAt(p.x, p.z) + EYE - (siper ? .78 : 0) - p.y) * Math.min(1, dt * 11);
    if (durum === 'hazirlik') { bekle -= dt; if (bekle <= 0) { durum = 'oyun'; yazi.hidden = true; } }
    else {
      sure -= dt; saat(); hazir -= dt;
      rakip.forEach((r, i) => { if (!r.hidden) yapayZeka(r, i, dt, p); });
      if (durum !== 'oyun') return; if (sure <= 0) return bitir();
    }
    if (basili) {
      sarj = Math.min(1, sarj + dt / .75); atis(v); const t = .085;
      for (let i = 0; i < 14; i++) { const s = (i + 1) * t; iz.setMatrixAt(i, m4.makeTranslation(from.x + v.x * s, from.y + v.y * s - K.toplar.G * s * s / 2, from.z + v.z * s)); } iz.instanceMatrix.needsUpdate = true; iz.visible = true;
    } else sarj = 0;
    gucI.style.width = sarj * 100 + '%';
    elde.visible = hazir <= 0; elde.position.copy(v.set(.2, -.2 - (basili ? -.05 * sarj : 0), -.62 + .16 * sarj).applyQuaternion(camera.quaternion).add(camera.position));
  }
  return { update, basla, get busy() { return durum !== 'yok'; }, get durum() { return { durum, can, sure, isabet, rakip: rakip.map(w => w.can) }; } };
}
