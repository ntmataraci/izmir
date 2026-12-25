import * as T from './vendor/three.module.min.js';
import { AX, AZ } from './alsancak.js';

// Konak Vapur İskelesi (modern İzdeniz terminali), tarihi 1951 Bergama Vapuru,
// T2 Konak İskele Tramvay Durağı (çimli hat + tramvay dizisi) ve Mustafa Kemal Sahil
// Bulvarı'nı aşarak doğrudan Konak Meydanı'na inen yürünebilir Konak Yaya Üst Geçidi.

const OVERPASS = { u: -2518, halfW: 2.4, railW: 2.85, v0: 122, v1: 141, v2: 170, v3: 189, deckY: 4.65, baseY: .09 };

export function konakOverpassHeight(x, z) {
  const u = x - AX, v = z - AZ;
  if (Math.abs(u - OVERPASS.u) > OVERPASS.railW || v < OVERPASS.v0 || v > OVERPASS.v3) return null;
  const { v0, v1, v2, v3, deckY, baseY } = OVERPASS;
  if (v < v1) {
    const t = (v - v0) / (v1 - v0);
    // Basamaklı rampa hissi veren yumuşak yükseliş
    const steps = 22, st = (Math.floor(t * steps) + Math.min(1, (t * steps % 1) * 1.6)) / steps;
    return baseY + (deckY - baseY) * st;
  }
  if (v <= v2) return deckY;
  const t = 1 - (v - v2) / (v3 - v2);
  const steps = 22, st = (Math.floor(t * steps) + Math.min(1, (t * steps % 1) * 1.6)) / steps;
  return baseY + (deckY - baseY) * st;
}

// null: üst geçit alanında değil; true: yürünebilir rampa/güverte; false: korkuluk veya asansör kulesi.
export function konakOverpassWalk(x, z) {
  const u = x - AX, v = z - AZ;
  // Asansör kuleleri (iki uçta yanlarda)
  for (const ev of [OVERPASS.v1 - 1.6, OVERPASS.v2 + 1.6]) {
    if (Math.abs(u - (OVERPASS.u + 4.3)) < 2.1 && Math.abs(v - ev) < 2.1) return false;
  }
  if (v < OVERPASS.v0 + .4 || v > OVERPASS.v3 - .4) return null;
  const du = Math.abs(u - OVERPASS.u);
  if (du <= OVERPASS.halfW) return true;
  if (du <= OVERPASS.railW + .35) return false;
  return null;
}

function terminalAtlas() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const g = canvas.getContext('2d');
  const rect = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };

  // Panel 0 (0..256): Modern giydirme cam cephe (deniz/gökyüzü yansımalı + iç salon ışığı)
  {
    g.save();
    const gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, '#1e3240');
    gr.addColorStop(.32, '#4d768b');
    gr.addColorStop(.58, '#7ea5b5');
    gr.addColorStop(.78, '#465e6b');
    gr.addColorStop(1, '#26343d');
    rect(gr, 0, 0, 256, 512);
    // İçerideki sıcak bekleme salonu tavan ve koltuk silüetleri
    rect('rgba(255,226,172,0.22)', 18, 56, 220, 36);
    rect('rgba(255,214,150,0.14)', 18, 180, 220, 210);
    for (let i = 0; i < 4; i++) rect('rgba(22,38,48,0.55)', 24 + i * 54, 385, 40, 70);
    // Diyagonal cam parlaması
    g.fillStyle = 'rgba(255,255,255,0.12)';
    g.beginPath(); g.moveTo(30, 0); g.lineTo(95, 0); g.lineTo(25, 512); g.lineTo(-20, 512); g.closePath(); g.fill();
    // Antrasit alüminyum doğrama profilleri
    for (const x of [0, 82, 170, 248]) rect('#222c33', x, 0, 8, 512);
    for (const y of [0, 118, 368, 498]) rect('#222c33', 0, y, 256, 12);
    g.restore();
  }

  // Panel 1 (256..512): Bilet holü, İzmirim Kart turnikeleri ve otomatik kayar cam kapı
  {
    g.save(); g.translate(256, 0);
    rect('#24333d', 0, 0, 256, 512);
    const warm = g.createLinearGradient(0, 40, 0, 490);
    warm.addColorStop(0, '#ffe4b5');
    warm.addColorStop(.45, '#e8c792');
    warm.addColorStop(1, '#706556');
    rect(warm, 14, 18, 228, 482);
    // Üstte elektronik sefer panosu şeridi
    rect('#10202b', 22, 32, 212, 46);
    g.fillStyle = '#ffb84d'; g.font = 'bold 16px system-ui,sans-serif';
    g.fillText('KARŞIYAKA · BOSTANLI', 32, 61);
    // Turnike silüetleri
    for (let i = 0; i < 4; i++) {
      rect('#9aa5ad', 34 + i * 52, 340, 18, 125);
      rect('#1d6fa5', 36 + i * 52, 348, 14, 22);
      rect('#d93829', 52 + i * 52, 382, 26, 8);
    }
    // Kayar kapı çerçevesi ve İZDENİZ kuşağı
    for (const x of [0, 56, 126, 196, 246]) rect('#1e2830', x, 0, 10, 512);
    rect('#1e2830', 0, 104, 256, 14);
    rect('#164a78', 58, 250, 140, 22);
    g.fillStyle = '#ffffff'; g.font = 'bold 13px system-ui,sans-serif';
    g.fillText('İZDENİZ · GİRİŞ', 75, 266);
    g.restore();
  }

  // Panel 2 (512..768): Beyaz kompozit alınlık (alkobond derzli cephe + menfez)
  {
    g.save(); g.translate(512, 0);
    rect('#f3f1eb', 0, 0, 256, 512);
    for (let y = 0; y < 512; y += 128) rect('#d5d1c7', 0, y, 256, 4);
    for (let x = 0; x < 256; x += 128) rect('#dcd8ce', x, 0, 4, 512);
    rect('#1b4b72', 0, 430, 256, 46);
    rect('#d1332a', 0, 476, 256, 14);
    g.restore();
  }

  // Panel 3 (768..1024): Bergama Vapuru ahşap salon pencereleri
  {
    g.save(); g.translate(768, 0);
    rect('#f4f1e6', 0, 0, 256, 512);
    rect('#dcd5c4', 0, 0, 256, 28);
    rect('#c9c0ad', 0, 470, 256, 42);
    for (let i = 0; i < 2; i++) {
      const x = 22 + i * 116;
      rect('#5c3822', x, 78, 96, 260);
      const wg = g.createLinearGradient(0, 86, 0, 330);
      wg.addColorStop(0, '#273a45'); wg.addColorStop(.5, '#6c8d99'); wg.addColorStop(1, '#312821');
      rect(wg, x + 10, 90, 76, 236);
      rect('#5c3822', x + 45, 90, 6, 236);
      rect('#5c3822', x + 10, 175, 76, 7);
      rect('rgba(255,222,165,0.25)', x + 14, 190, 30, 120);
    }
    g.restore();
  }

  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.MeshStandardMaterial({ map, roughness: .42, metalness: .12, vertexColors: true });
}

function departureBoardTexture() {
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 256;
  const g = cv.getContext('2d');
  g.fillStyle = '#0f2336'; g.fillRect(0, 0, 512, 256);
  g.fillStyle = '#184e7d'; g.fillRect(0, 0, 512, 54);
  g.fillStyle = '#ffffff'; g.font = 'bold 24px system-ui,sans-serif';
  g.fillText('İZDENİZ · KONAK KALKIŞLAR', 22, 36);
  const rows = [
    ['KARŞIYAKA', '1. İSKELE', '05 dk', '#57f287'],
    ['BOSTANLI', '2. İSKELE', '12 dk', '#ffd166'],
    ['PASAPORT · ALSANCAK', '1. İSKELE', '18 dk', '#ffd166'],
    ['GÖZTEPE · ÜÇKUYULAR', '3. İSKELE', '24 dk', '#9ad1f5']
  ];
  g.font = 'bold 21px ui-monospace,Consolas,monospace';
  rows.forEach(([hat, isk, sure, col], i) => {
    const y = 92 + i * 44;
    g.fillStyle = i % 2 ? '#132b42' : '#0d1e2e';
    g.fillRect(14, y - 26, 484, 36);
    g.fillStyle = col; g.fillText(hat, 24, y);
    g.fillStyle = '#b9d4ea'; g.fillText(isk, 285, y);
    g.fillStyle = '#ffb703'; g.fillText(sure, 418, y);
  });
  const tex = new T.CanvasTexture(cv);
  tex.colorSpace = T.SRGBColorSpace;
  return new T.MeshStandardMaterial({ map: tex, roughness: .35, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: .55 });
}

export function buildKonakIskele({
  scene, poly, ship, deckCorners, baseV, roadV,
  box, cyl, put, palm, lamp, bench, textSign, batch, colorOf,
  stoneMat, grassMat, asphaltMat, plain, glass, flag, lampHeadMat, solids, lowPower
}) {
  const W = ([u, v]) => [AX + u, AZ + v];
  const white = colorOf(0xffffff);
  const atlasMat = terminalAtlas();
  const atlas = batch(atlasMat);
  const boardMat = departureBoardTexture();

  // İskele ana eksenini kara girişinden ([-2588.7,62.3]..[-2603.3,68.8]) denize doğru kur.
  // Kara kenarı orta noktasıyaklaşık (-2596, 65.5), deniz ucu (-2613.5, 5.8).
  const landMid = [-2596.0, 65.55], seaTip = [-2613.5, 5.8];
  let su = seaTip[0] - landMid[0], sv = seaTip[1] - landMid[1];
  const sL = Math.hypot(su, sv) || 1; su /= sL; sv /= sL; // denize doğru birim vektör
  const ru = -sv, rv = su;                                  // sağa (doğu/Alsancak yönü) birim vektör
  const yaw = Math.atan2(-rv, ru);                          // yerel +x = sağ, yerel +z = karaya doğru (-su,-sv)

  const uv = (x, z) => [landMid[0] + ru * x - su * z, landMid[1] + rv * x - sv * z];
  const P = (x, y, z) => { const [u, v] = uv(x, z); return [AX + u, y, AZ + v]; };
  const B = (col, x, y, z, w, h, d, extraYaw = 0, mat) => box(col, ...P(x, y, z), w, h, d, yaw + extraYaw, 0, mat);

  function panelWall(ax, az, bx, bz, y0, y1, panelIdx, rep = 1) {
    const [wax, , waz] = P(ax, 0, az), [wbx, , wbz] = P(bx, 0, bz);
    const u0 = (panelIdx + .008) / 4, u1 = (panelIdx + .992) / 4;
    for (let k = 0; k < rep; k++) {
      const t0 = k / rep, t1 = (k + 1) / rep;
      const x0 = wax + (wbx - wax) * t0, z0 = waz + (wbz - waz) * t0;
      const x1 = wax + (wbx - wax) * t1, z1 = waz + (wbz - waz) * t1;
      atlas.wall(x0, z0, x1, z1, y0, y1, u0, u1, .005, .995, white);
    }
  }

  // ================================================================ 1. KONAK VAPUR İSKELESİ BİNASI
  // OSM ayak izini koruyarak gerçek T-planlı modern İzdeniz terminali:
  // a) Kara giriş holü ve yolcu koridoru (z: 0 .. -33, genişlik 15.6 m)
  // b) Deniz tarafı geniş bekleme ve yanaşma salonu (z: -33 .. -54, genişlik 32.4 m)
  const steel = 0x26333d, roofWhite = 0xf5f4ef, navy = 0x164a78, stone = 0xded6c6;

  // Granit subasman kaidesi
  B(stone, 0, .32, -16.5, 15.8, .46, 33.2);
  B(stone, -2.2, .32, -43.2, 32.6, .46, 20.6);

  // Kara giriş cephesi (z = 0, yolcuların bilet alıp girdiği ana cephe)
  panelWall(-7.7, .04, -2.6, .04, .52, 5.35, 0, 2);
  panelWall(-2.6, .06, 2.6, .06, .52, 5.35, 1, 1);  // Otomatik kapı + turnike holü
  panelWall(2.6, .04, 7.7, .04, .52, 5.35, 0, 2);
  panelWall(-7.8, .06, 7.8, .06, 5.35, 6.85, 2, 4);

  // Koridor yan cepheleri (z: 0 .. -33)
  panelWall(7.75, -33, 7.75, 0, .52, 5.35, 0, 8);
  panelWall(-7.75, 0, -7.75, -33, .52, 5.35, 0, 8);
  panelWall(7.8, -33, 7.8, 0, 5.35, 6.85, 2, 6);
  panelWall(-7.8, 0, -7.8, -33, 5.35, 6.85, 2, 6);

  // Deniz tarafı geniş T-salon cepheleri (x: -18.4 .. +14.0, z: -33 .. -53.5)
  panelWall(13.95, -53.4, 13.95, -33, .52, 5.55, 0, 5);
  panelWall(-18.35, -33, -18.35, -53.4, .52, 5.55, 0, 5);
  // Koridor ile T-salon birleşim omuzları (z = -33)
  panelWall(7.75, -33, 13.95, -33, .52, 5.55, 0, 2);
  panelWall(-18.35, -33, -7.75, -33, .52, 5.55, 0, 3);
  // Denize bakan ön panoramik salon cephesi + vapur biniş kapıları (z = -53.4)
  panelWall(13.95, -53.45, 4.2, -53.45, .52, 5.55, 0, 3);
  panelWall(4.2, -53.48, -1.8, -53.48, .52, 5.55, 1, 1);
  panelWall(-1.8, -53.45, -9.8, -53.45, .52, 5.55, 0, 2);
  panelWall(-9.8, -53.48, -14.8, -53.48, .52, 5.55, 1, 1);
  panelWall(-14.8, -53.45, -18.35, -53.45, .52, 5.55, 0, 1);
  // T-salon üst beyaz alınlık kuşağı
  panelWall(14.0, -53.5, -18.4, -53.5, 5.55, 7.15, 2, 8);
  panelWall(14.0, -33, 14.0, -53.5, 5.55, 7.15, 2, 5);
  panelWall(-18.4, -53.5, -18.4, -33, 5.55, 7.15, 2, 5);
  panelWall(7.8, -33, 14.0, -33, 5.55, 7.15, 2, 2);
  panelWall(-18.4, -33, -7.8, -33, 5.55, 7.15, 2, 3);

  // Çelik dış taşıyıcı kolonlar ve diyagonal V-payandalar
  for (let z = -.5; z >= -32.5; z -= 5.3) {
    for (const k of [-1, 1]) B(steel, k * 7.88, 3.5, z, .28, 6.4, .28);
  }
  for (const x of [-18.3, -12, -5.5, 1, 7.5, 13.9]) {
    B(steel, x, 3.6, -53.55, .3, 6.6, .3);
    B(steel, x, 3.6, -33.05, .3, 6.6, .3);
  }

  // Modern geniş saçaklı martı-kanadı çatı ve ışıklık (clerestory) katmanı
  B(roofWhite, 0, 7.02, -16.5, 18.8, .36, 36.6);
  B(navy, 0, 7.24, -16.5, 19.0, .12, 36.8);
  B(roofWhite, -2.2, 7.32, -43.3, 36.4, .42, 24.4);
  B(navy, -2.2, 7.58, -43.3, 36.6, .14, 24.6);
  // Üst çatı feneri (doğal ışık bandı)
  B(0x5d8296, 0, 7.62, -16.5, 7.6, .85, 24, 0, glass);
  B(roofWhite, 0, 8.14, -16.5, 8.8, .24, 25.2);
  B(0x5d8296, -2.2, 7.98, -43.3, 18.5, .95, 11, 0, glass);
  B(roofWhite, -2.2, 8.55, -43.3, 19.8, .26, 12.4);

  // Kara girişinde geniş çelik-cam yolcu sundurması ve gece tavan spotları
  B(steel, 0, 4.18, 2.35, 13.4, .22, 4.6);
  B(0x7aa0b2, 0, 4.32, 2.35, 12.8, .08, 4.2, 0, glass);
  for (const x of [-5.4, 0, 5.4]) {
    B(steel, x, 2.12, 4.25, .2, 4.1, .2);
    B(0xfff1cf, x, 4.04, 2.3, 1.4, .06, .45, 0, lampHeadMat);
  }
  // Deniz tarafı saçak altı aydınlatmaları
  for (const x of [-15, -8.5, -2, 4.5, 11]) {
    B(0xfff1cf, x, 7.08, -54.7, 1.6, .07, .4, 0, lampHeadMat);
  }

  // Tabelalar (hem kara girişi hem körfezden gelen vapur cephesi)
  textSign('KONAK VAPUR İSKELESİ', ...P(0, 6.18, .24), 10.6, 1.05, yaw, '#14436e', '#ffffff');
  textSign('İZDENİZ', ...P(0, 4.58, 4.72), 4.2, .68, yaw, '#ffffff', '#14436e');
  textSign('KONAK', ...P(-2.2, 6.42, -53.72), 9.4, 1.35, yaw + Math.PI, '#14436e', '#ffffff');
  textSign('İZDENİZ · ŞEHİR HATLARI', ...P(-2.2, 8.56, -49.65), 11.2, .75, yaw + Math.PI, '#ffffff', '#14436e');

  // Giriş önü dijital kalkış ekranı ve İzmirim Kart Dolummatik cihazları
  {
    const [bx, by, bz] = P(5.6, 2.35, 5.9);
    B(steel, 4.7, 1.45, 5.9, .14, 2.8, .14);
    B(steel, 6.5, 1.45, 5.9, .14, 2.8, .14);
    B(steel, 5.6, 2.35, 5.84, 2.2, 1.25, .14);
    const scr = new T.Mesh(new T.PlaneGeometry(2.04, 1.08), boardMat);
    scr.position.set(bx - su * .09, by, bz - sv * .09);
    scr.rotation.y = yaw;
    scene.add(scr);

    // 2 adet İzmirim Kart Dolummatik
    for (const k of [0, 1]) {
      const kx = -5.6 - k * 1.25, kz = 5.6;
      B(0x164a78, kx, 1.02, kz, .82, 1.95, .62);
      B(0xd62f26, kx, 1.92, kz, .86, .22, .66);
      B(0x9ad4f5, kx, 1.32, kz + .33, .48, .38, .04, 0, lampHeadMat);
    }
    textSign('İZMİRİM KART', ...P(-6.22, 2.22, 5.62), 2.1, .34, yaw, '#164a78', '#ffffff');
  }

  // İskele bayrak direkleri (Türk bayrağı)
  if (flag) {
    for (const x of [-8.8, 8.8]) {
      const [fx, , fz] = P(x, 0, 5.4);
      cyl(0xd8dde0, fx, 5.2, fz, .08, 10.2);
      put('sphere', 0xe5b85c, fx, 10.35, fz, .13, .13, .13);
      const fg = new T.PlaneGeometry(2.2, 1.4, 10, 2);
      const pos = fg.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const u = pos.getX(i) + 1.1;
        pos.setXYZ(i, u, pos.getY(i) - u * .08, .12 * Math.sin(u * 4.2));
      }
      fg.computeVertexNormals();
      const fm = new T.Mesh(fg, flag);
      fm.position.set(fx, 9.45, fz);
      fm.rotation.y = yaw - .4;
      scene.add(fm);
    }
  }

  // Rıhtım donanımı: döküm babalar, kauçuk usturmaçalar, sarı emniyet şeridi ve can simidi dolabı
  if (deckCorners?.length === 4) {
    for (let i = 0; i < 4; i++) {
      const a = deckCorners[i], b = deckCorners[(i + 1) % 4];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const isSeaEdge = (a[1] + b[1]) / 2 < 45;
      if (!isSeaEdge) continue;
      const n = Math.max(2, Math.floor(L / 8.5));
      const ry = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
      for (let k = 0; k <= n; k++) {
        const t = k / n, u = a[0] + (b[0] - a[0]) * t, v = a[1] + (b[1] - a[1]) * t;
        // Döküm iskele babası
        cyl(0x2a2f33, AX + u, .28, AZ + v, .17, .38);
        cyl(0x1f2428, AX + u, .48, AZ + v, .23, .1);
        if (k < n) {
          const mu = a[0] + (b[0] - a[0]) * (t + .5 / n), mv = a[1] + (b[1] - a[1]) * (t + .5 / n);
          // Siyah kauçuk usturmaça + sarı uyarı çizgisi
          box(0x1b1e21, AX + mu, -.15, AZ + mv, 2.4, .55, .36, ry);
          box(0xe6b422, AX + mu, .125, AZ + mv, L / n * .75, .02, .18, ry);
        }
      }
    }
    // Can simidi panosu
    const [lx, , lz] = P(15.6, 0, -49.5);
    cyl(0xc82b24, lx, .85, lz, .06, 1.5);
    B(0xf5f2eb, 15.6, 1.35, -49.5, .75, .75, .14);
    const torus = new T.Mesh(new T.TorusGeometry(.24, .065, 8, 18), new T.MeshStandardMaterial({ color: 0xeb5e28, roughness: .5 }));
    torus.position.set(...P(15.6, 1.35, -49.38));
    torus.rotation.y = yaw;
    scene.add(torus);
  }

  // ================================================================ 2. TARİHİ BERGAMA VAPURU (1951)
  if (ship?.length) {
    let best = 0, ang = 0;
    for (let i = 0; i < ship.length; i++) {
      const a = ship[i], b = ship[(i + 1) % ship.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L > best) { best = L; ang = Math.atan2(b[1] - a[1], b[0] - a[0]); }
    }
    const c = Math.cos(ang), s = Math.sin(ang);
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    for (const [u, v] of ship) {
      const a = u * c + v * s, b = -u * s + v * c;
      a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b);
    }
    const len = a1 - a0, wid = b1 - b0;
    const mc = (a0 + a1) / 2, ms = (b0 + b1) / 2;
    const midU = mc * c - ms * s, midV = mc * s + ms * c;
    // Denize bakan uç pruva (+x yerel eksende deniz tarafı seçilsin)
    const endA = [a0 * c - ms * s, a0 * s + ms * c], endB = [a1 * c - ms * s, a1 * s + ms * c];
    const dir = endA[1] < endB[1] ? -1 : 1;
    const sc = c * dir, ss = s * dir; // +x: pruva (deniz), -x: kıç (kara)
    const syaw = Math.atan2(-ss, sc);
    const SP = (lx, y, lz) => [AX + midU + sc * lx - ss * lz, y, AZ + midV + ss * lx + sc * lz];
    const SB = (col, lx, y, lz, w, h, d, dy = 0, mat) => box(col, ...SP(lx, y, lz), w, h, d, syaw + dy, 0, mat);

    const walls = (poly, y0, y1, col) => {
      let ar = 0;
      for (let i = 0; i < poly.length; i++) {
        const [x1, z1] = poly[i], [x2, z2] = poly[(i + 1) % poly.length];
        ar += x1 * z2 - x2 * z1;
      }
      const p = ar < 0 ? poly : [...poly].reverse();
      const b = batch(plain);
      for (let i = 0; i < p.length; i++) {
        const [ax, az] = W(p[i]), [bx, bz] = W(p[(i + 1) % p.length]);
        const L = Math.hypot(bx - ax, bz - az);
        b.wall(ax, az, bx, bz, y0, y1, 0, L / 4, 0, (y1 - y0) / 4, colorOf(col));
      }
    };

    // Gövde: bordo su kesimi, koyu lacivert-siyah borda, beyaz kuşak ve tik güverte
    walls(ship, -.75, .18, 0x7c2522);
    walls(ship, .18, 1.58, 0x1b232b);
    walls(ship, 1.58, 2.45, 0xf4f2ea);
    batch(plain).flat(ship.map(W), 2.46, colorOf(0xa98458), 3);

    // Borda lumbozları (pirinç çerçeveli yuvarlak pencereler)
    for (const side of [-1, 1]) {
      for (let lx = -len * .34; lx <= len * .34; lx += 2.6) {
        SB(0xd4a959, lx, 1.08, side * (wid * .47), .34, .34, .1);
        SB(0x1f3642, lx, 1.08, side * (wid * .48), .22, .22, .11);
      }
    }

    // Alt yolcu salonu (ahşap doğramalı pencereler)
    const sL1 = len * .66, sW1 = wid * .76;
    SB(0xf4f1e6, -1.2, 3.65, 0, sL1, 2.35, sW1);
    for (const side of [-1, 1]) {
      const [ax, , az] = SP(-1.2 - sL1 / 2, 0, side * (sW1 / 2 + .03));
      const [bx, , bz] = SP(-1.2 + sL1 / 2, 0, side * (sW1 / 2 + .03));
      const u0 = 3.008 / 4, u1 = 3.992 / 4;
      const rep = 7;
      for (let k = 0; k < rep; k++) {
        const t0 = k / rep, t1 = (k + 1) / rep;
        const p0x = ax + (bx - ax) * t0, p0z = az + (bz - az) * t0;
        const p1x = ax + (bx - ax) * t1, p1z = az + (bz - az) * t1;
        if (side > 0) atlas.wall(p0x, p0z, p1x, p1z, 2.52, 4.76, u0, u1, .01, .99, white);
        else atlas.wall(p1x, p1z, p0x, p0z, 2.52, 4.76, u0, u1, .01, .99, white);
      }
    }
    // Üst gezinti güvertesi ve salonu
    SB(0x9f7b50, -1.0, 4.86, 0, len * .74, .16, wid * .84);
    const sL2 = len * .46, sW2 = wid * .62;
    SB(0xf6f3ea, -.8, 5.95, 0, sL2, 2.05, sW2);
    for (const side of [-1, 1]) {
      for (let lx = -.8 - sL2 * .42; lx <= -.8 + sL2 * .42; lx += 2.2) {
        SB(0x5c3822, lx, 5.98, side * (sW2 / 2 + .03), 1.45, 1.15, .07);
        SB(0x537585, lx, 5.98, side * (sW2 / 2 + .05), 1.25, .95, .07, 0, glass);
      }
      // Üst güverte beyaz korkuluklar ve can simitleri
      SB(0xf2f0e8, -1.0, 5.72, side * (wid * .41), len * .72, .07, .07);
      SB(0xf2f0e8, -1.0, 5.32, side * (wid * .41), len * .72, .05, .05);
      for (let lx = -len * .35; lx <= len * .33; lx += 2.4) {
        SB(0xe6e4dc, lx, 5.3, side * (wid * .41), .06, .88, .06);
      }
      // Can filikaları (matafora üzerinde beyaz filikalar)
      SB(0xf7f5ee, -3.5, 7.45, side * (wid * .34), 5.6, .85, 1.45);
      SB(0x7c4b2b, -3.5, 7.88, side * (wid * .34), 5.2, .12, 1.22);
    }
    // Üst tente tavanı
    SB(0xf2efe6, -.6, 7.04, 0, len * .56, .16, wid * .74);

    // Kaptan köşkü (pruva tarafında yükselen köprüüstü + iskele/sancak seyir fenerleri)
    const bx = len * .16;
    SB(0xf7f4ec, bx, 7.85, 0, 4.4, 1.65, wid * .58);
    SB(0xffffff, bx + .2, 8.74, 0, 5.0, .18, wid * .72);
    for (const lz of [-1.4, 0, 1.4]) SB(0x2a4452, bx + 2.22, 8.0, lz, .08, .78, 1.15, 0, glass);
    // Sancak (yeşil) ve İskele (kırmızı) fener kanatları
    SB(0xd62828, bx + .6, 8.05, wid * .36, .45, .38, .45);
    SB(0x2a9d49, bx + .6, 8.05, -wid * .36, .45, .38, .45);

    // Klasik sarı-siyah vapur bacası ve direkler
    const [fx, , fz] = SP(-1.8, 0, 0);
    cyl(0xe8b624, fx, 8.55, fz, .88, 3.0);
    cyl(0x1b2228, fx, 10.25, fz, .91, .65);
    cyl(0x164a78, fx, 8.75, fz, .9, .38);
    const [m1x, , m1z] = SP(bx + 1.2, 0, 0), [m2x, , m2z] = SP(-len * .28, 0, 0);
    cyl(0xf2f0e8, m1x, 10.8, m1z, .08, 4.4);
    cyl(0xf2f0e8, m2x, 9.2, m2z, .07, 4.2);
    put('sphere', 0xfff2cc, m1x, 13.05, m1z, .16, .16, .16, 0, 0, 0, lampHeadMat);

    // Rıhtıma uzanan ahşap biniş pasarellası (gangway)
    SB(0x7c5836, -len * .16, 2.35, wid * .56, 2.2, .14, 3.6, .08);
    SB(0xf2f0e8, -len * .16 - 1.0, 2.85, wid * .56, .07, .9, 3.6, .08);
    SB(0xf2f0e8, -len * .16 + 1.0, 2.85, wid * .56, .07, .9, 3.6, .08);

    for (const side of [-1, 1]) {
      const [tx, ty, tz] = SP(0, 2.02, side * (wid / 2 + .08));
      textSign('BERGAMA · 1951', tx, ty, tz, 6.4, .78, syaw + (side > 0 ? 0 : Math.PI), '#f4f1e6', '#1b232b');
    }
  }

  // ================================================================ 3. İSKELE ÖNÜ MEYDANI & T2 KONAK İSKELE TRAMVAY DURAĞI
  // İskele kapısından (u≈-2596, v≈68) tramvay durağına ve üst geçit ayağına uzanan açık granit-traverten meydan
  const forecourt = [
    [-2624, 72], [-2504, 72], [-2504, 133], [-2624, 133]
  ];
  batch(stoneMat).flat(forecourt.map(W), .086, colorOf(0xded6c7), 2.8);
  // Dekoratif koyu bazalt yürüyüş şeritleri (iskeleden üst geçide yönlendiren aks)
  for (let k = 0; k < 5; k++) {
    const vA = 76 + k * 11;
    batch(plain).flat([[-2606, vA], [-2512, vA], [-2512, vA + .8], [-2606, vA + .8]].map(W), .089, colorOf(0x8a857c), 2);
  }
  // Ön meydan palmiye adaları ve oturma bankları (durak kamerası u=-2558,v=98 aksını açık bırakır)
  for (const [pu, pv] of [[-2610, 86], [-2610, 108], [-2576, 84], [-2536, 88], [-2536, 112]]) {
    box(0xcbc2b0, AX + pu, .24, AZ + pv, 3.6, .32, 3.6);
    box(0x5d7a4c, AX + pu, .41, AZ + pv, 3.0, .06, 3.0);
    palm?.(AX + pu, AZ + pv, 9.2);
    solids.push([pu, pv, 1.85]);
  }
  for (const [bu, bv, byaw] of [[-2604, 96, Math.PI / 2], [-2580, 104, 0], [-2542, 100, Math.PI]]) {
    bench?.(AX + bu, AZ + bv, byaw, .085, false);
    solids.push([bu, bv, 1.0]);
  }

  // T2 Konak Tramvayı Çimli Hat (u: -2660 .. -2380, sahil bulvarının deniz kenarında)
  const tramPts = [];
  for (let u = -2380; u >= -2660; u -= 8) tramPts.push([u, roadV(u) - 12.2]);
  batch(grassMat).ribbon(tramPts.map(W), 7.4, .087, colorOf(0x8fb573), 4);
  batch(stoneMat).ribbon(tramPts.map(W), .32, .13, colorOf(0xc8c0b2), 3, 0, -3.75);
  batch(stoneMat).ribbon(tramPts.map(W), .32, .13, colorOf(0xc8c0b2), 3, 0, 3.75);
  // İki hat (4 çelik ray)
  for (const off of [-2.35, -.92, .92, 2.35]) {
    batch(plain).ribbon(tramPts.map(W), .11, .115, colorOf(0x555e66), 6, 0, off);
  }
  // Katener elektrik direkleri
  for (let u = -2390; u >= -2655; u -= 28) {
    const tv = roadV(u) - 12.2;
    cyl(0x3a464e, AX + u, 3.4, AZ + tv, .11, 6.7);
    box(0x3a464e, AX + u, 6.45, AZ + tv, .12, .14, 6.4);
    solids.push([u, tv, .35]);
  }

  // T2 Konak İskele Tramvay Durağı (u: -2588 .. -2548) ve durakta bekleyen İzmir Tramvayı
  {
    const stU = -2568, stV = roadV(stU) - 12.2;
    // Orta ada peronu
    box(0xd9d2c5, AX + stU, .26, AZ + stV, 38, .36, 3.1);
    box(0xe8b923, AX + stU, .445, AZ + stV - 1.42, 37.6, .02, .18);
    box(0xe8b923, AX + stU, .445, AZ + stV + 1.42, 37.6, .02, .18);
    // Beyaz kavisli modern peron sundurması
    for (const du of [-13, -4.5, 4.5, 13]) {
      cyl(0x2c3942, AX + stU + du, 2.1, AZ + stV, .11, 3.4);
      box(0xf4f3ee, AX + stU + du, 3.82, AZ + stV, 1.2, .16, 4.3);
    }
    box(0xf6f5f0, AX + stU, 3.92, AZ + stV, 32, .18, 4.1);
    box(0x164a78, AX + stU, 4.04, AZ + stV, 32.2, .1, 4.2);
    box(0x6c90a1, AX + stU, 1.75, AZ + stV, 22, 1.9, .1, 0, 0, glass);
    textSign('T2  KONAK İSKELE', AX + stU, 4.36, AZ + stV - 2.08, 6.2, .58, Math.PI, '#164a78', '#ffffff');
    textSign('T2  KONAK İSKELE', AX + stU, 4.36, AZ + stV + 2.08, 6.2, .58, 0, '#164a78', '#ffffff');

    // Deniz tarafı rayda duran modern turkuaz-beyaz İzmir Tramvayı (3 modüllü körüklü dizi)
    const trV = stV - 2.05;
    for (const [mIdx, du, mLen] of [[0, -9.8, 8.6], [1, 0, 6.8], [2, 9.8, 8.6]]) {
      const mx = AX + stU + du, mz = AZ + trV;
      box(0x222a30, mx, .48, mz, mLen, .46, 2.45);              // şasi / bojiler
      box(0xf4f5f6, mx, 1.72, mz, mLen, 2.15, 2.52);             // beyaz gövde
      box(0x1598a8, mx, .96, mz, mLen + .04, .62, 2.55);         // İzmir Tramvayı turkuaz etek kuşağı
      box(0x1598a8, mx, 2.72, mz, mLen + .04, .28, 2.54);        // üst turkuaz şerit
      box(0x263842, mx, 1.85, mz, mLen - .7, 1.12, 2.57, 0, 0, glass); // panoramik yan camlar
      box(0xe2e6e8, mx, 3.02, mz, mLen - .8, .28, 1.9);          // tavan klima ünitesi
      if (mIdx < 2) box(0x32393f, mx + 4.9, 1.75, mz, 1.5, 2.15, 2.32); // körük
    }
    // Ön/arka eğimli kabin burunları ve farlar
    for (const dir of [-1, 1]) {
      const nx = AX + stU + dir * 14.45, nz = AZ + trV;
      box(0x1b242c, nx, 1.65, nz, .75, 2.1, 2.38);
      box(0x1598a8, nx + dir * .22, .95, nz, .45, .62, 2.28);
      box(0xfff4cf, nx + dir * .41, .92, nz - .75, .08, .22, .32, 0, 0, lampHeadMat);
      box(0xfff4cf, nx + dir * .41, .92, nz + .75, .08, .22, .32, 0, 0, lampHeadMat);
      textSign('T2 F.ALTAY · KONAK', nx + dir * .42, 2.52, nz, 1.9, .28, dir > 0 ? Math.PI / 2 : -Math.PI / 2, '#101820', '#ffb703');
    }
    // Pantograf
    box(0x39424a, AX + stU, 3.55, AZ + trV, 1.8, .75, .12);
    box(0x39424a, AX + stU, 4.15, AZ + trV, .14, .55, 1.6);
    solids.push(['poly', [[stU - 15.2, trV - 1.45], [stU + 15.2, trV - 1.45], [stU + 15.2, trV + 1.45], [stU - 15.2, trV + 1.45]]]);
  }

  // ================================================================ 4. KONAK YAYA ÜST GEÇİDİ (YÜRÜNEBİLİR KEMERLİ KÖPRÜ)
  // Sahil ve tramvay meydanından (v=122) Mustafa Kemal Sahil Bulvarı'nı (v≈156.5) aşarak
  // doğrudan Konak Meydanı saat kulesi aksına (v=189) bağlanan ikonik beyaz çelik kemerli üst geçit.
  {
    const { u: bu, halfW, v0, v1, v2, v3, deckY, baseY } = OVERPASS;
    const bx = AX + bu, deckLen = v2 - v1, midV = (v1 + v2) / 2;

    // Ana köprü tabliyesi
    box(0xe9e4d8, bx, deckY - .22, AZ + midV, halfW * 2 + .7, .44, deckLen + .6);
    box(0x36454f, bx, deckY - .52, AZ + midV, halfW * 2 + .2, .26, deckLen + .4);
    // Tabliye üstü kaymaz granit yürüme yüzeyi
    box(0xcfc8ba, bx, deckY + .01, AZ + midV, halfW * 2, .03, deckLen + .4);

    // İki uçta basamaklı çıkış/iniş rampaları (22 basamak)
    const steps = 22;
    for (const [va, vb] of [[v0, v1], [v3, v2]]) {
      const span = vb - va;
      for (let i = 0; i < steps; i++) {
        const t0 = i / steps, t1 = (i + 1) / steps;
        const sv0 = va + span * t0, sv1 = va + span * t1;
        const sy = baseY + (deckY - baseY) * ((i + .5) / steps);
        box(0xdcd5c6, bx, sy / 2, AZ + (sv0 + sv1) / 2, halfW * 2 + .5, sy, Math.abs(sv1 - sv0) + .08);
        // Basamak burunluğu
        box(0x9a9387, bx, sy + .01, AZ + sv0, halfW * 2 + .1, .03, .08);
      }
      // Rampa yan korkulukları
      for (const side of [-1, 1]) {
        const rx = bx + side * (halfW + .18);
        for (let i = 0; i <= 6; i++) {
          const t = i / 6, rv = va + span * t, ry = baseY + (deckY - baseY) * t;
          box(0xd8dee2, rx, ry + .55, AZ + rv, .08, 1.1, .08);
        }
        const ang = Math.atan2(deckY - baseY, Math.abs(span)) * (span > 0 ? -1 : 1);
        const rLen = Math.hypot(span, deckY - baseY);
        put('box', 0xf4f6f8, rx, (baseY + deckY) / 2 + 1.08, AZ + (va + vb) / 2, .1, .09, rLen, ang, 0, 0);
      }
    }

    // Ana açıklık cam korkuluklar, paslanmaz küpeşte ve gece LED aydınlatma
    for (const side of [-1, 1]) {
      const rx = bx + side * (halfW + .22);
      box(0x7ca2b5, rx, deckY + .56, AZ + midV, .06, 1.05, deckLen + .4, 0, 0, glass);
      box(0xf4f6f8, rx, deckY + 1.12, AZ + midV, .12, .1, deckLen + .6);
      box(0xfff1cf, bx + side * (halfW - .05), deckY + .08, AZ + midV, .08, .08, deckLen - 1, 0, 0, lampHeadMat);

      // İkonik beyaz parabolik çelik kemer ve askı çubukları
      const segs = 14;
      for (let i = 0; i < segs; i++) {
        const t0 = i / segs, t1 = (i + 1) / segs;
        const z0 = v1 + deckLen * t0, z1 = v1 + deckLen * t1;
        const archH = 5.4;
        const y0 = deckY + .2 + 4 * archH * t0 * (1 - t0);
        const y1 = deckY + .2 + 4 * archH * t1 * (1 - t1);
        const segLen = Math.hypot(z1 - z0, y1 - y0);
        const pitch = Math.atan2(y1 - y0, z1 - z0);
        put('box', 0xf7f8fa, rx + side * .14, (y0 + y1) / 2, AZ + (z0 + z1) / 2, .32, .36, segLen + .12, -pitch, 0, 0);
        if (i > 0) {
          const hY = y0 - (deckY + .2);
          cyl(0x8e9aa2, rx + side * .14, deckY + .2 + hY / 2, AZ + z0, .035, hY);
        }
      }
    }
    // Kemer üst bağlantı kirişleri
    for (const t of [.25, .5, .75]) {
      const zv = v1 + deckLen * t, ay = deckY + .2 + 4 * 5.4 * t * (1 - t);
      box(0xf0f3f5, bx, ay, AZ + zv, halfW * 2 + .8, .22, .26);
    }

    // Taşıyıcı betonarme ayaklar ve camlı asansör kuleleri
    for (const pv of [v1, v2]) {
      for (const side of [-1, 1]) cyl(0xdad4c8, bx + side * (halfW - .2), deckY / 2, AZ + pv, .42, deckY - .2);
      const ev = pv === v1 ? v1 - 1.6 : v2 + 1.6;
      const ex = bx + 4.3;
      box(0xe5dfd3, ex, 3.2, AZ + ev, 2.8, 6.4, 2.8);
      box(0x6d92a3, ex - 1.42, 3.1, AZ + ev, .08, 5.4, 1.9, 0, 0, glass);
      box(0x164a78, ex, 6.52, AZ + ev, 3.0, .26, 3.0);
      box(0xe5dfd3, (bx + ex) / 2, deckY - .15, AZ + ev, 3.6, .3, 2.0);
    }

    textSign('↑ KONAK MEYDANI · SAAT KULESİ', bx, deckY + 3.15, AZ + v1 - .2, 5.2, .62, Math.PI, '#164a78', '#ffffff');
    textSign('↑ KONAK VAPUR İSKELESİ · TRAMVAY', bx, deckY + 3.15, AZ + v2 + .2, 5.4, .62, 0, '#164a78', '#ffffff');
  }

  // Üst geçit yanında bulvar üzerinde geniş yaya geçitleri (zemin seviyesinden geçmek isteyenler için)
  for (const cu of [-2566, -2454]) {
    const rv = roadV(cu);
    for (let k = -4; k <= 4; k++) {
      box(0xf5f3eb, AX + cu + k * 1.05, .09, AZ + rv, .58, .014, 8.4);
    }
  }
}
