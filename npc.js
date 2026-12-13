import { foodFronts } from './sokak1690.js';

// Satıcılar: Batı İskele barmeni, 1690 Sokak'ın döner/kokoreç/tandır ustaları,
// OSM tabelalarındaki dönerciler ve fırınlar. Her satıcı bir yaya (kalabalık
// sistemi çizer) ve oyuncunun yaklaşınca konuşabildiği bir "nokta"dır.

export const MENUS = {
  bar: [
    { id: 'bira', name: 'Fıçı bira', price: 180, line: 'Buz gibi, köpüğü tam.' },
    { id: 'sise', name: 'Şişe bira', price: 160 },
    { id: 'limonata', name: 'Ev yapımı limonata', price: 90 },
    { id: 'soda', name: 'Soda', price: 40 },
    { id: 'cerez', name: 'Karışık çerez', price: 70 }
  ],
  doner: [
    { id: 'durum', name: 'Döner dürüm', price: 220 },
    { id: 'kelle', name: 'Kelle söğüş', price: 260, line: 'Bol kimyonlu, domatesli.' },
    { id: 'kokorec', name: 'Yarım ekmek kokoreç', price: 210 },
    { id: 'tursu', name: 'Acılı turşu suyu', price: 40, line: 'Acısı tam kıvamında.' },
    { id: 'ayran', name: 'Ayran', price: 35 }
  ],
  tandir: [
    { id: 'kelle', name: 'Kelle söğüş', price: 260, line: 'Sabah fırından çıktı.' },
    { id: 'durum', name: 'Tandır dürüm', price: 240 },
    { id: 'tursu', name: 'Acılı turşu suyu', price: 40 },
    { id: 'ayran', name: 'Ayran', price: 35 }
  ],
  kokorec: [
    { id: 'kokorec', name: 'Yarım ekmek kokoreç', price: 210, line: 'Bol kekikli olsun mu? Oldu bil.' },
    { id: 'kokorec', name: 'Çeyrek kokoreç', price: 140 },
    { id: 'midye', name: 'Midye dolma (5 adet)', price: 50, bites: 5 },
    { id: 'tursu', name: 'Acılı turşu suyu', price: 40 }
  ],
  firin: [
    { id: 'boyoz', name: 'Boyoz', price: 25, line: 'Sıcak sıcak, yumurtayla iyi gider.' },
    { id: 'gevrek', name: 'Gevrek', price: 20 },
    { id: 'yumurta', name: 'Haşlanmış yumurta', price: 15 },
    { id: 'cay', name: 'Çay', price: 20 }
  ]
};

const GREET = {
  bar: ['Hoş geldin! Ne içersin?', 'Akşamın en güzel saati, buyur.', 'Masalar boş, istediğine geç.'],
  doner: ['Buyur hemşerim, ne verelim?', 'Döner yeni kesildi, sıcak.', 'Hoş geldin usta!'],
  tandir: ['Kelle söğüş tam kıvamında, buyur.', 'Hoş geldin, ne alırsın?'],
  kokorec: ['Kokoreç közde, buyur!', 'Yarım mı, çeyrek mi?'],
  firin: ['Günaydın! Boyoz yeni çıktı.', 'Gevrek mi, boyoz mu?', 'Buyur, taze taze.']
};
const WHO = { bar: 'Barmen', doner: 'Döner ustası', tandir: 'Tandır ustası', kokorec: 'Kokoreççi', firin: 'Fırıncı' };
// Önlükler: barmen koyu yeşil, ustalar beyaz.
const OUTFIT = {
  bar: { shirt: 0x1f3a33, pants: 0x1d1c1b, shoe: 0x2a2522, pattern: 5 },
  doner: { shirt: 0xf3f1ea, pants: 0x2b2c30, shoe: 0x262423, pattern: 5 },
  tandir: { shirt: 0xf3f1ea, pants: 0x2b2c30, shoe: 0x262423, pattern: 5 },
  kokorec: { shirt: 0xf3f1ea, pants: 0x30353b, shoe: 0x262423, pattern: 5 },
  firin: { shirt: 0xf6f3ec, pants: 0x4a4b4f, shoe: 0xe7e3da, pattern: 5 }
};

// Muzaffer İzgü Sokağı barlarının barmenleri (izgu.js verir).
const PUB_GREET = ['Hoş geldin! Bira soğuk, müzik yüksek.', 'Buyur, canlı müzik dokuzda başlıyor.', 'Ne içersin? Fıçı yeni takıldı.', 'Hoş geldin, istediğin masaya geç.'];
export function addPubStaff(list = []) {
  const staff = [], spots = [];
  list.forEach((b, i) => {
    const npc = { x: b.x, y: .085, z: b.z, yaw: b.yaw, baseYaw: b.yaw, stationary: true, waiting: true, phase: i * 1.3,
      height: .96 + (i % 4) * .03, build: 1, model: [4, 1, 2, 0, 3, 5][i % 6], outfit: OUTFIT.bar };
    staff.push(npc);
    spots.push({ kind: 'bar', title: b.title, who: WHO.bar, greet: PUB_GREET[i % PUB_GREET.length], items: MENUS.bar, x: b.spot[0], z: b.spot[1], r: 1.3, npc });
  });
  return { staff, spots };
}

export function addVendors({ box, cyl, signs, streetFixtures, bar }) {
  const staff = [], spots = [];
  let n = 0;
  function vendor(kind, x, z, yaw, title, spotX, spotZ, r, model, y = .072) {
    const npc = { x, y, z, yaw, baseYaw: yaw, stationary: true, waiting: true, phase: n * 1.7, height: .97 + (n % 4) * .03, build: 1,
      model, outfit: OUTFIT[kind] };
    staff.push(npc);
    spots.push({ kind, title, who: WHO[kind], greet: GREET[kind][n % GREET[kind].length], items: MENUS[kind], x: spotX, z: spotZ, r, npc });
    n++;
    return npc;
  }

  // Batı İskele barmeni tezgâhın arkasında, kapıya bakar.
  if (bar) vendor('bar', bar.npc[0], bar.npc[1], bar.yaw, 'Batı İskele', bar.spot[0], bar.spot[1], 1.5, 4, bar.y);

  // 1690 Sokak: tandır (2), Deniz Döner (3), iki kokoreççi (4, 5).
  const kinds = { 2: 'tandir', 3: 'doner', 4: 'kokorec', 5: 'kokorec' };
  for (const [id, [ax, az, bx, bz, , name]] of foodFronts.entries()) {
    const kind = kinds[id];
    if (!kind) continue;
    const len = Math.hypot(bx - ax, bz - az), c = (bx - ax) / len, s = (az - bz) / len, angle = Math.atan2(s, c);
    const point = (u, v) => [ax + c * u + s * v, az - s * u + c * v];
    const u = id === 3 ? 4.92 : id === 2 ? 1.85 : len * .62;
    const [x, z] = point(u, .96), [sx, sz] = point(len / 2, 1.35);
    vendor(kind, x, z, angle + Math.PI, name.replace(/\s+/g, ' '), sx, sz, Math.max(2.4, len / 2), [1, 2, 4, 1][id - 2]);
  }

  // Tabelası olan dönerciler ve fırınlar: kaldırıma küçük tezgâh ve satıcı.
  const placed = [];
  for (const sg of signs) {
    const t = sg.t || '';
    const kind = /fırın|unlu|simit|boyoz|börek|gevrek/i.test(t) ? 'firin' : /döner|dönerevi/i.test(t) ? 'doner' : null;
    if (!kind || placed.some(([x, z]) => Math.hypot(x - sg.x, z - sg.z) < 3)) continue;
    placed.push([sg.x, sg.z]);
    const nx = Math.sin(sg.a), nz = Math.cos(sg.a), tx = Math.cos(sg.a), tz = -Math.sin(sg.a);
    const at = (u, v) => [sg.x + tx * u + nx * v, sg.z + tz * u + nz * v];
    const [cx, cz] = at(0, 1.05);
    // Tezgâh: ahşap gövde, paslanmaz üst, cam vitrin.
    box(kind === 'firin' ? 0x8a5a36 : 0x3b3f42, cx, .5, cz, 1.5, .9, .55, sg.a);
    box(0xb9bcbc, cx, .97, cz, 1.58, .04, .62, sg.a);
    const [gx, gz] = at(0, 1.3);
    box(0xcfe3e8, gx, 1.2, gz, 1.5, .4, .03, sg.a);
    if (kind === 'firin') {
      for (let j = 0; j < 6; j++) {
        const [px, pz] = at(-.55 + j * .22, 1.05);
        // Gevrek halkaları ve yağlı boyozlar.
        if (j % 2) cyl(0xc98a45, px, 1.02, pz, .075, .05); else box(0xb96a2a, px, 1.03, pz, .17, .05, .17, sg.a + j);
      }
    } else {
      const [px, pz] = at(-.42, 1.05);
      cyl(0x7a4a2a, px, 1.32, pz, .16, .62); cyl(0x9a5f35, px, 1.62, pz, .1, .06); cyl(0x8d9192, px, 1.36, pz, .012, .84);
      for (let j = 0; j < 3; j++) { const [qx, qz] = at(.18 + j * .2, 1.05); cyl(0xb2312a, qx, 1.08, qz, .045, .16); }
    }
    streetFixtures.push([cx, cz, .62]);
    const [vx, vz] = at(.05, .42), [sx, sz] = at(0, 2.1);
    vendor(kind, vx, vz, sg.a, t, sx, sz, 1.9, kind === 'firin' ? (n % 2 ? 0 : 1) : 2);
  }
  return { staff, spots };
}
