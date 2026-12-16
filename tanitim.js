// Tanıtım videosu modu.
// Menüdeki 🎬 düğmesi ya da ?tanitim=1 ile açılır. Oyun kendi kamerasını yönetir, sahneler arasında
// geçiş yapar, olaylardan kesitler gösterir, ortam sesini (dalga, martı, şehir) açar. İstenirse sekmeyi
// sesiyle birlikte kaydeder ve sonunda video dosyasını indirir (tarayıcının "sekme paylaş" izniyle).
// Esc: tanıtımı durdur.

import { wallet } from './cuzdan.js';

const ease = u => u < .5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2;
const lerp = (a, b, u) => a + (b - a) * u;

export function createTrailer(api) {
  const { world, player, orbit, EYE, STOPS } = api;
  const idx = id => STOPS.findIndex(s => s.id === id);

  // Yürüyüş kamerası: duraktan bakış yönünde ileri kayar, başı döner, istenirse yükselir.
  function walkShot(id, { forward = 8, side = 0, turn = .35, rise = 0, pitch = .03, pitchTo = null }) {
    let base;
    return {
      start() {
        const i = idx(id); api.gotoStop(i);
        const s = STOPS[i], [px, , pz] = s.position, [tx, , tz] = s.target;
        base = { x: px, z: pz, yaw: Math.atan2(-(tx - px), -(tz - pz)) };
      },
      update(u) {
        const e = ease(u), fx = -Math.sin(base.yaw), fz = -Math.cos(base.yaw), rx = Math.cos(base.yaw), rz = -Math.sin(base.yaw);
        player.x = base.x + fx * forward * e + rx * side * e; player.z = base.z + fz * forward * e + rz * side * e;
        player.y = world.heightAt(player.x, player.z) + EYE + rise * e;
        api.setLook(base.yaw - turn / 2 + turn * e, pitchTo == null ? pitch : lerp(pitch, pitchTo, e));
      }
    };
  }
  // Kuş bakışı: yörünge kamerası bir uçtan ötekine.
  function orbitShot(from, to) {
    return {
      start() { api.setView('overview'); },
      update(u) {
        const e = ease(u);
        orbit.theta = lerp(from.theta, to.theta, e); orbit.phi = lerp(from.phi, to.phi, e); orbit.radius = lerp(from.radius, to.radius, e);
        orbit.target.set(lerp(from.target[0], to.target[0], e), 0, lerp(from.target[1], to.target[1], e));
      }
    };
  }
  // Olay kesiti: mini oyun birkaç saniye kendi kendine akar, sonra sessizce kapanır.
  function eventShot(id, behind) {
    return {
      start() { if (behind) behind.start(); api.events.abort(); id === 'mafya' ? api.events.startMafia() : api.events.force(id); },
      update(u) { behind?.update(u); },
      end() { api.events.abort(); }
    };
  }

  // Tuş basışı taklidi (oyunun kendi tuş dinleyicileri çalışsın diye).
  const press = code => window.dispatchEvent(new KeyboardEvent('keydown', { code, key: code, bubbles: true }));
  const once = new Set(), step = (key, cond, fn) => { if (cond && !once.has(key)) { once.add(key); fn(); } };

  // Kayıkla açılma: Bostanlı barınağında en yakın kayığa binilir, motor gaz verir, hafif dümen kırılır.
  function boatShot(d) {
    return {
      start() {
        api.gotoStop(idx('bostanli-barinak'));
        const boats = world.boats || [];
        const b = boats.reduce((m, o) => !m || Math.hypot(o.x - player.x, o.z - player.z) < Math.hypot(m.x - player.x, m.z - player.z) ? o : m, null);
        if (b && !api.sailing.active) api.sailing.board(b, api.getYaw(), 0);
      },
      update(u) { api.drive([1, .45 * Math.sin(u * 5)]); },
      end() { api.drive([0, 0]); }
    };
  }
  // Balık tutma: kayıkta olta atılır, zil çalar, balık oltada; çekiş otomatik.
  // Kayığı açık suya taşır (kıyıdan 25 m+ ve çevresi tamamen deniz), sahne başındaki siyah geçişte görünmez.
  function openWater() {
    const x0 = player.x, z0 = player.z, ok = (x, z) => world.isWater(x, z) && world.shore(x, z).d > 25 &&
      [0, 1, 2, 3, 4, 5, 6, 7].every(i => world.isWater(x + Math.cos(i * .785) * 16, z + Math.sin(i * .785) * 16));
    if (ok(x0, z0)) return;
    for (const r of [30, 50, 70, 100, 140]) for (let i = 0; i < 24; i++) {
      const x = x0 + Math.cos(i * .2618) * r, z = z0 + Math.sin(i * .2618) * r;
      if (ok(x, z)) { player.x = x; player.z = z; return; }
    }
  }
  let castT = 0;
  function fishShot() {
    return {
      start() { once.clear(); api.drive([0, 0]); castT = 0; if (api.sailing.active) openWater(); },
      update(u, el) {
        const f = api.fishing;
        if (!api.sailing.active || !f) return;
        // Olta atılamazsa (sığ su vb.) her 0,8 sn'de bir yeniden dene.
        if (el > .8 && f.state === 'none' && el - castT > .8) { castT = el; f.boatAction(); }
        step('bite', el > 4 && f.state === 'wait', () => f._test.forceBite());
        step('pull', f.state === 'bite', () => f.boatAction());
        if (f.state === 'fight') { const F = f._test.F; F.hold = F.pos > F.zone + .085; }
      },
      end() { api.drive(null); if (api.fishing?._test) api.fishing._test.F.hold = false; api.sailing.dock(); }
    };
  }
  // Söğüş: tandır ustasının önüne gelinir, söğüş alınır ve yenir.
  function sogusShot(d) {
    return {
      start() {
        once.clear();
        const spot = (world.interactions?.spots || []).find(s => s.kind === 'tandir');
        api.gotoStop(idx('carsi'));
        if (!spot) return;
        const nx = spot.npc?.x ?? spot.x, nz = spot.npc?.z ?? spot.z;
        player.x = spot.x; player.z = spot.z; player.y = world.heightAt(spot.x, spot.z) + EYE;
        api.setLook(Math.atan2(-(nx - spot.x), -(nz - spot.z)) || 0, -.12);
      },
      update(u, el) {
        step('talk', el > 1.3, () => press('Space'));
        step('buy', el > 3.4, () => press('Digit1'));
        step('eat', el > 5.8, () => press('KeyY'));
        step('eat2', el > 7.6, () => press('KeyY'));
        step('close', el > 9.6, () => press('Space'));
      },
      end() { api.inter?.drop(); }
    };
  }
  // Midye dolma tezgâhı: sahilde tezgâh açılır, müşteri gelir, bıçak doğru anda midyeyi açar.
  function midyeShot(d) {
    return {
      start() {
        api.gotoStop(idx('sahil'));
        const s = api.stall; if (!s || s.busy) return;
        s._test.openSetup(); if (s.state !== 'setup') return;
        s._test.setQty(40); s._test.openStall();
      },
      update() {
        const s = api.stall; if (s?.state !== 'open') return;
        const k = s._test.knife;
        if (!k.show && k.cool <= 0 && Math.abs(k.pos - k.seam) < k.wide * .25) s._test.press();
      },
      end() { api.stall?.abort(); api.events.abort(); }
    };
  }

  const LIGHT = { altin: 0, gunduz: 1, mavi: 2, gece: 3 };
  const SHOTS = [
    { d: 7, light: 'altin', hava: 'acik', cap: ['KÖRFEZİN ÖBÜR YAKASI', 'Karşıyaka', 'İzmir’in kıyısı, adım adım, üç boyutta.'],
      cam: orbitShot({ theta: .15, phi: 1.0, radius: 900, target: [-160, -60] }, { theta: .85, phi: .86, radius: 520, target: [-90, -40] }) },
    { d: 6, light: 'gunduz', hava: 'acik', cap: ['KIYI', 'Denizle yan yana', 'Dalganın sesi, martılar, bankta oturan Karşıyakalılar.'],
      cam: walkShot('sahil', { forward: 14, turn: .6 }) },
    { d: 8, light: 'gunduz', hava: 'acik', cap: ['KAYIK', 'Motoru çalıştır, açıl', 'Barınaktan kayığını al, körfeze çık.'], cam: boatShot(8), fx: .48 },
    { d: 10, cap: ['BALIK', 'Oltayı at', 'Zil çalınca çek: istavrit, çupra, levrek…'], cam: fishShot(), fx: .6 },
    { d: 6, light: 'gunduz', hava: 'ruzgarli', cap: ['BOSTANLI', 'Rüzgâr çıkınca', 'Körfez köpürür, kayıklar iskelede sallanır.'],
      cam: walkShot('bostanli-iskele', { forward: 6, turn: -.5, rise: 3, pitch: .02, pitchTo: -.12 }) },
    { d: 5, light: 'gunduz', hava: 'acik', cap: ['ÇARŞI', 'Şehrin ritmi', 'Dükkânlar, geçitler, kalabalık.'],
      cam: walkShot('kemalpasa', { forward: 9, turn: .35 }) },
    { d: 7, light: 'gunduz', hava: 'acik', cap: ['TANDIR', 'Söğüşçüden bir porsiyon', 'Al, ye, yoluna devam et.'], cam: sogusShot(7), fx: .5 },
    { d: 10, light: 'gunduz', hava: 'acik', cap: ['MİDYE DOLMA', 'Tezgâhını kur', 'Toptancıdan al, bıçağı tam ağzına denk getir, sat.'], cam: midyeShot(10), fx: .66 },
    { d: 4, cap: ['ŞEHİR OLAYLARI', 'Kordon’da kavga', 'Karşıyakalı genci kurtar, ünün artsın.'], cam: eventShot('kavga'), cut: true, fit: true },
    { d: 4, cap: ['ŞEHİR OLAYLARI', 'Kapkaç!', 'Çantayı kapanın peşine düş.'], cam: eventShot('kapkac'), cut: true, fit: true },
    { d: 4, cap: ['ŞEHİR OLAYLARI', 'Simitçinin tablası', 'Martılardan önce simitleri kurtar.'], cam: eventShot('simit'), cut: true, fit: true },
    { d: 4, cap: ['MİDYE TEZGÂHI', 'Midye mafyası', 'Tezgâhını aç, kazancını koru, kaç!'], cam: eventShot('mafya'), cut: true, fit: true },
    { d: 7, light: 'altin', hava: 'acik', cap: ['KARŞI KIYI', 'Vapurla Kordon’a', 'Pasaport İskelesi’nde gün batımı.'],
      cam: walkShot('pasaport', { forward: 8, turn: .7, rise: 1.5 }) },
    { d: 7, light: 'gece', hava: 'acik', cap: ['GECE', 'Asansör’den İzmir', 'Körfezin üstünde yanan ışıklar.'],
      cam: walkShot('asansor-teras', { forward: 2, turn: -.6, pitch: -.05 }) },
    { d: 8, light: 'gece', hava: 'acik', cap: ['KARŞIYAKA · KIYI KEŞFİ', 'Tarayıcında gez', 'Kurulum yok. Aç ve yürü.'], end: true,
      cam: orbitShot({ theta: .55, phi: .85, radius: 480, target: [-90, -40] }, { theta: .95, phi: .95, radius: 700, target: [-130, -40] }) }
  ];
  // Sahne süreleri 1,5 kat (daha sakin kurgu).
  for (const s of SHOTS) s.d *= 1.5;

  // --- arayüz
  const root = document.createElement('div'); root.className = 'tanitim'; root.hidden = true;
  root.innerHTML = `<div class="tn-bar tn-top"></div><div class="tn-bar tn-bottom"></div>
    <div class="tn-cap"><small></small><strong></strong><p></p></div>
    <div class="tn-fade"></div>
    <div class="tn-start"><div><small>TANITIM VİDEOSU</small><h2>Karşıyaka · Kıyı Keşfi</h2>
      <p>Yaklaşık ${Math.round(SHOTS.reduce((a, s) => a + s.d, 0))} saniyelik otomatik bir tanıtım oynatılır: sahil, çarşı, olaylar, gece ve dalga sesleri.</p>
      <label><input type="checkbox" class="tn-rec" checked> Videoyu kaydet ve indir</label>
      <div class="tn-format"><label><input type="radio" name="tn-f" value="yatay" checked> Yatay · 16:9</label><label><input type="radio" name="tn-f" value="reels"> Dikey · Instagram Reels 9:16</label></div>
      <p class="tn-note">Kayıt için tarayıcı bir paylaşım penceresi açar: <b>Bu sekmeyi</b> seç ve <b>sekme sesini de paylaş</b> kutusunu işaretle.</p>
      <div class="tn-acts"><button class="tn-go">Başlat</button><button class="tn-no">Vazgeç</button></div></div></div>
    <div class="tn-done" hidden><div><small>TANITIM BİTTİ</small><h2>Video hazır</h2><p></p>
      <div class="tn-acts"><a class="tn-dl" download>Videoyu indir</a><button class="tn-close">Kapat</button></div></div></div>`;
  document.body.appendChild(root);
  const $ = s => root.querySelector(s);
  const cap = $('.tn-cap'), fade = $('.tn-fade');

  let saved = null; // tanıtımdaki alışverişler bitince cüzdan eski haline döner
  let running = false, shot = -1, t0 = 0, raf = 0, rec = null, chunks = [], stream = null, mime = '';

  function open() { if (running) return; root.hidden = false; $('.tn-start').hidden = false; $('.tn-done').hidden = true; }
  function hide() { root.hidden = true; document.body.classList.remove('tanitim-on'); }
  $('.tn-no').onclick = hide;
  $('.tn-close').onclick = hide;
  $('.tn-go').onclick = () => start($('.tn-rec').checked, 0, root.querySelector('input[name=tn-f]:checked')?.value === 'reels');

  // ---------------------------------------------------------- dikey (Reels 9:16) kurgu
  // Sekme görüntüsü 1080×1920 bir tuvale yeniden kurulur: 3B sahnelerde sahnenin önemli bölgesine (fx)
  // odaklanan dikey kesit, mini oyunlarda tam genişlikte oyun ekranı + arkada bulanık zemin.
  // Yazılar tuvale büyük çizilir; Instagram arayüzü (üst hesap satırı, alt açıklama ve düğmeler) kapatmasın diye
  // üst %13 ile alt %25 boş bırakılır.
  const RW = 1080, RH = 1920;
  let reels = null;
  function capAlpha(el, d) { const a = Math.min(1, Math.max(0, (el - .35) / .9)); return a * Math.min(1, Math.max(0, (d - el) / .45)); }
  function wrapLines(g, text, max) {
    const out = []; let line = '';
    for (const w of text.split(' ')) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > max && line) { out.push(line); line = w; } else line = t; }
    if (line) out.push(line); return out;
  }
  function drawReels(g, src, sw, sh, s, el) {
    g.fillStyle = '#000'; g.fillRect(0, 0, RW, RH);
    if (!sw || !sh) return;
    // Dikey kurguda sayfadaki sinema bantları gizli; kaynak bandsız tam sekmedir.
    const top = 0, ch = sh;
    let capTop;
    if (s.fit) {
      g.save(); g.filter = 'blur(28px) brightness(.55)';
      const cw = ch * RW / RH; g.drawImage(src, (sw - cw) / 2, top, cw, ch, -60, -60, RW + 120, RH + 120); g.restore();
      // Oyun penceresi açıksa yalnızca o bölge tam genişlikte gösterilir (kenarlardaki boş sahne atılır).
      const d = document.getElementById('olay'), r = d?.open ? d.getBoundingClientRect() : null, k = sw / innerWidth;
      const R = r && r.width > 50 ? [r.left * k, r.top * k, r.width * k, r.height * k] : [0, top, sw, ch];
      const fh = Math.min(RH * .56, RW * R[3] / R[2]), fw = fh * R[2] / R[3], y = (RH - fh) / 2 + 80;
      g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 40;
      g.drawImage(src, R[0], R[1], R[2], R[3], (RW - fw) / 2, y, fw, fh); g.restore();
      capTop = y - 330;
    } else {
      const cw = ch * RW / RH, cx = Math.max(0, Math.min(sw - cw, sw * (s.fx ?? .5) - cw / 2));
      g.drawImage(src, cx, top, cw, ch, 0, 0, RW, RH);
      const grd = g.createLinearGradient(0, 160, 0, 900); grd.addColorStop(0, 'rgba(0,0,0,.55)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grd; g.fillRect(0, 0, RW, 900);
      capTop = s.end ? 720 : 300;
    }
    // Yazılar
    const a = capAlpha(el, s.d) * (1 - Number(fade.style.opacity || 0));
    if (a <= 0) return;
    g.save(); g.globalAlpha = a; g.textAlign = 'center'; g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 24;
    const rise = (1 - Math.min(1, Math.max(0, (el - .35) / .9))) * 24;
    let y = capTop + rise;
    g.fillStyle = '#f0c96a'; g.font = '700 34px system-ui, sans-serif';
    g.fillText(s.cap[0].split('').join(' '), RW / 2, y); y += 98;
    g.fillStyle = '#fff'; g.font = '92px Georgia, serif';
    for (const l of wrapLines(g, s.cap[1], RW - 140)) { g.fillText(l, RW / 2, y); y += 100; }
    g.fillStyle = '#eef2e6'; g.font = '40px system-ui, sans-serif'; y += 6;
    for (const l of wrapLines(g, s.cap[2], RW - 180)) { g.fillText(l, RW / 2, y); y += 52; }
    g.restore();
  }
  function startReels(tabStream) {
    const video = document.createElement('video'); video.muted = true; video.playsInline = true; video.srcObject = tabStream; video.play().catch(() => {});
    const canvas = document.createElement('canvas'); canvas.width = RW; canvas.height = RH;
    const g = canvas.getContext('2d');
    let id = 0;
    const draw = () => {
      const s = SHOTS[shot];
      if (s && video.readyState >= 2) drawReels(g, video, video.videoWidth, video.videoHeight, s, (performance.now() - t0) / 1000);
      id = requestAnimationFrame(draw);
    };
    id = requestAnimationFrame(draw);
    const out = canvas.captureStream(30);
    for (const t of tabStream.getAudioTracks()) out.addTrack(t);
    reels = { stop() { cancelAnimationFrame(id); video.srcObject = null; } };
    return out;
  }

  async function start(record, from = 0, vertical = false) {
    $('.tn-start').hidden = true;
    // Ses tıklamanın hemen ardından açılır (tarayıcı izin versin diye); beklenmez.
    api.sound(true).catch(() => {});
    if (record) {
      try {
        stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: true,
          preferCurrentTab: true, selfBrowserSurface: 'include', surfaceSwitching: 'exclude', systemAudio: 'include' });
        mime = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(m => MediaRecorder.isTypeSupported(m)) || '';
        rec = new MediaRecorder(vertical ? startReels(stream) : stream, { mimeType: mime || undefined, videoBitsPerSecond: vertical ? 10e6 : 8e6 });
        chunks = []; rec.ondataavailable = e => e.data.size && chunks.push(e.data);
        stream.getVideoTracks()[0].addEventListener('ended', () => stop());
      } catch (e) { console.info('Kayıt başlatılamadı, tanıtım kayıtsız oynatılıyor:', e.message); rec = null; stream = null; }
    }
    document.body.classList.add('tanitim-on');
    // Dikey kurguda yazılar tuvale çizilir; sayfadaki altyazı ve bantlar gizlenir.
    document.body.classList.toggle('tanitim-reels', !!(vertical && rec));
    saved = wallet.balance;
    api.events.autopilot = true;
    running = true; shot = from - 1;
    // Paylaşım penceresi kapanırken ekran bir an kararır; kayıt temiz başlasın diye kısa bekleme.
    fade.style.opacity = 1;
    await new Promise(r => setTimeout(r, 700));
    rec?.start(250);
    next();
    raf = requestAnimationFrame(loop);
  }
  function next() {
    SHOTS[shot]?.cam.end?.();
    shot++;
    if (shot >= SHOTS.length) { stop(); return; }
    const s = SHOTS[shot];
    if (s.light) api.light(LIGHT[s.light]);
    if (s.hava) api.weather(undefined, s.hava);
    s.cam.start(); s.cam.update(0, 0);
    cap.querySelector('small').textContent = s.cap[0]; cap.querySelector('strong').textContent = s.cap[1]; cap.querySelector('p').textContent = s.cap[2];
    cap.classList.toggle('tn-end', !!s.end);
    cap.classList.remove('in'); void cap.offsetWidth; cap.classList.add('in');
    t0 = performance.now();
  }
  function loop(now) {
    if (!running) return;
    const s = SHOTS[shot], el = (now - t0) / 1000, u = Math.min(1, el / s.d);
    s.cam.update(u, el);
    // Siyaha geçiş: her sahnenin ilk ve son 0,45 sn'si (olay kesitleri arasında daha kısa).
    const f = s.cut ? .2 : .45;
    fade.style.opacity = Math.max(0, 1 - el / f, 1 - (s.d - el) / f).toFixed(3);
    if (el >= s.d) next();
    raf = requestAnimationFrame(loop);
  }
  function stop() {
    if (!running) return;
    running = false; cancelAnimationFrame(raf);
    SHOTS[shot]?.cam.end?.();
    api.events.abort(); api.events.autopilot = false;
    fade.style.opacity = 0; cap.classList.remove('in');
    document.body.classList.remove('tanitim-on', 'tanitim-reels');
    const wasReels = !!reels;
    reels?.stop(); reels = null;
    api.weather(undefined, 'acik'); api.light(LIGHT.altin);
    api.gotoStop(0);
    if (saved != null) { const diff = saved - wallet.balance; if (diff) wallet.add(diff, 'tanıtım'); saved = null; }
    if (rec && rec.state !== 'inactive') {
      rec.onstop = () => {
        stream?.getTracks().forEach(t => t.stop());
        const type = (mime || 'video/webm').split(';')[0], blob = new Blob(chunks, { type });
        const a = $('.tn-dl'); URL.revokeObjectURL(a.href); a.href = URL.createObjectURL(blob);
        a.download = 'karsiyaka-tanitim' + (wasReels ? '-reels' : '') + '.' + (type.includes('mp4') ? 'mp4' : 'webm');
        $('.tn-done p').textContent = `${(blob.size / 1048576).toFixed(1)} MB · ${type.includes('mp4') ? 'MP4' : 'WebM'}. Sekme sesi paylaşıldıysa dalga ve şehir sesleri videoda.`;
        $('.tn-done').hidden = false; root.hidden = false; rec = null;
      };
      rec.stop();
    } else { stream?.getTracks().forEach(t => t.stop()); hide(); }
  }
  window.addEventListener('keydown', e => { if (running && e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); stop(); } }, true);

  // Menüdeki düğme (olay test düğmesinin yanında).
  const btn = document.createElement('button'); btn.className = 'icon-button tn-btn'; btn.type = 'button'; btn.textContent = '🎬';
  btn.title = 'Tanıtım videosu'; btn.setAttribute('aria-label', 'Tanıtım videosunu oynat ve kaydet');
  btn.onclick = e => { e.stopPropagation(); open(); };
  const tools = document.querySelector('.scene-tools');
  (tools || document.body).insertBefore(btn, tools?.querySelector('#sound-toggle') || null);

  if (api.auto) open();
  // Test/önizleme: i. sahneyi u (0..1) anında kurar; zaman çizelgesi çalışmaz.
  function preview(i, u = .5) {
    root.hidden = false; $('.tn-start').hidden = true; document.body.classList.add('tanitim-on'); api.events.autopilot = true;
    shot = i - 1; next(); SHOTS[shot].cam.update(u, u * SHOTS[shot].d); fade.style.opacity = 0; cap.style.animation = 'none'; cap.style.opacity = 1; cap.style.transform = SHOTS[shot].end ? 'translateY(-50%)' : 'none';
    return SHOTS.length;
  }
  // Test: verilen ekran görüntüsünden i. sahnenin dikey (Reels) karesini kurar, dataURL döner.
  async function reelsFrame(url, i, el = 3) {
    const img = new Image(); img.src = url; await img.decode();
    const c = document.createElement('canvas'); c.width = RW; c.height = RH;
    drawReels(c.getContext('2d'), img, img.naturalWidth, img.naturalHeight, SHOTS[i], el);
    return c.toDataURL('image/jpeg', .85);
  }
  window.__tanitim = { preview, reelsFrame, shots: SHOTS.length, play: i => { root.hidden = false; start(false, i); } };
  return { open, stop, preview, get running() { return running; } };
}
