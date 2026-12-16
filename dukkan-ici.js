// Çarşıda içine girilebilen, döşenmiş dükkânlar ve satıcıları.
// world.js vitrinleri çizerken claim() ile seçili mağazaları alır; burada vitrin yerine
// kapılı/camlı cephe ve arkasında raflı, ürünlü bir iç mekân kurulur. Her dükkânda bir satıcı
// (etkilesim.js menüsü: alışveriş + sohbet) ve bazen bir müşteri durur.
import * as T from './vendor/three.module.min.js';
import { Builder } from './ic-insa.js';
import { textures } from './ic-dokular.js';
import { furnish, INFO } from './ic-dukkanlar.js';

const G = 4.0, WALL = .3, FLOOR_Y = .07;
// Tabela adı → dükkân türü (carsi.js frontage adlarıyla aynı yazılmalı).
const PICKS = {
  'Erler Altın': 'kuyumcu',
  'Tuğba Kuruyemiş': 'kuruyemis',
  'Evim Pastanesi': 'firin',
  'Ferah Eczanesi': 'eczane',
  'Kasaba Jeans': 'giyim',
  'Mezzo': 'kafe',
  'Baydöner': 'doner',
  'Greyder': 'ayakkabi',
  'Nergis Çiçekçilik': 'cicekci'
};
const WHO = { kuyumcu: 'Kuyumcu', kuruyemis: 'Kuruyemişçi', firin: 'Pastaneci', eczane: 'Eczacı', giyim: 'Tezgâhtar', kafe: 'Barista', doner: 'Döner Ustası', ayakkabi: 'Ayakkabıcı', cicekci: 'Çiçekçi' };
// bag: yenmez, çantaya girer. Diğerleri elde tutulur ve Y ile yenir/içilir.
const MENUS = {
  kuyumcu: [
    { id: 'ceyrek', name: 'Çeyrek altın', price: 4250, bag: 1, line: 'Hayırlı olsun! Düğüne mi?' },
    { id: 'yuzuk', name: 'Gümüş yüzük', price: 650, bag: 1 },
    { id: 'kupe', name: 'Altın küpe', price: 2900, bag: 1, line: 'Kutusuna koydum, hediye paketi de yaptım.' },
    { id: 'pil', name: 'Saat pili değişimi', price: 150, bag: 1, line: 'Pil yenilendi, saat tıkır tıkır.' }
  ],
  kuruyemis: [
    { id: 'cerez', name: 'Kavrulmuş fındık (100 g)', price: 90, line: 'Yeni kavruldu, sıcak sıcak.' },
    { id: 'cerez', name: 'Leblebi (100 g)', price: 45 },
    { id: 'cerez', name: 'Antep fıstığı (100 g)', price: 180 },
    { id: 'lokum', name: 'Lokum kutusu', price: 160, bag: 1, line: 'Güllü, fıstıklı karışık koydum.' },
    { id: 'mama', name: 'Kedi/Köpek maması', price: 25, bag: 1, line: 'Sahildeki patili dostlara afiyet olsun.' }
  ],
  firin: [
    { id: 'boyoz', name: 'Boyoz', price: 25, line: 'Fırından yeni çıktı.' },
    { id: 'gevrek', name: 'Gevrek', price: 20 },
    { id: 'yumurta', name: 'Haşlanmış yumurta', price: 15 },
    { id: 'pasta', name: 'Trileçe', price: 95, line: 'Karamelini az önce döktük.' },
    { id: 'cay', name: 'Çay', price: 20 },
    { id: 'mama', name: 'Kedi/Köpek maması', price: 25, bag: 1, line: 'Kapıdaki kediler çok sever.' }
  ],
  eczane: [
    { id: 'agri', name: 'Ağrı kesici', price: 85, bag: 1, line: 'Tok karnına, günde en fazla üç tane.' },
    { id: 'krem', name: 'Güneş kremi', price: 340, bag: 1, line: 'Bostanlı sahili yakar, bol sür.' },
    { id: 'pastil', name: 'Boğaz pastili', price: 45, bag: 1 },
    { id: 'soda', name: 'Maden suyu', price: 25 },
    { id: 'yara', name: 'Yara bandı', price: 35, bag: 1 }
  ],
  giyim: [
    { id: 'forma', name: 'Karşıyaka forması', price: 1250, bag: 1, line: 'Kaf kaf! Kırmızı-yeşil sana yakışır.' },
    { id: 'tisort', name: 'Tişört', price: 420, bag: 1 },
    { id: 'kot', name: 'Kot pantolon', price: 950, bag: 1, line: 'Paçasını istersen kısaltırız.' },
    { id: 'sapka', name: 'Şapka', price: 260, bag: 1 }
  ],
  kafe: [
    { id: 'kahve', name: 'Türk kahvesi (Falı bakılır)', price: 65, bites: 3, line: 'Orta şekerli, köpüğü bol! Bitirince falına bakalım.' },
    { id: 'cay', name: 'Çay', price: 25 },
    { id: 'limonata', name: 'Ev yapımı limonata', price: 55 },
    { id: 'pasta', name: 'Trileçe', price: 95 }
  ],
  doner: [
    { id: 'durum', name: 'Et döner dürüm', price: 185, line: 'Sosu yerinde, afiyet olsun.' },
    { id: 'kokorec', name: 'Yarım ekmek döner', price: 150 },
    { id: 'ayran', name: 'Yayık ayran', price: 35 },
    { id: 'tursu', name: 'Acılı şalgam', price: 35 }
  ],
  ayakkabi: [
    { id: 'spor-ayakkabi', name: 'Yürüyüş ayakkabısı', price: 1450, bag: 1, line: 'Kordon yürüyüşlerinde çok rahat edersin.' },
    { id: 'bot', name: 'Deri bot', price: 2100, bag: 1 },
    { id: 'cila-bakim', name: 'Ayakkabı bakım kremi', price: 120, bag: 1 }
  ],
  cicekci: [
    { id: 'bitki', name: 'Saksıda Orkide (Eve)', price: 240, furnId: 'bitki', line: 'Evine çok yakışacak, deposuna gönderdim!' },
    { id: 'bitki', name: 'Saksıda Begonya (Eve)', price: 160, furnId: 'bitki', line: 'Evinin deposunda seni bekliyor.' },
    { id: 'buket', name: 'İzmir Kır Çiçeği Buketi', price: 120, bag: 1, line: 'Mis gibi kokuyor!' }
  ]
};
const GREET = {
  kuyumcu: 'Hoş geldiniz, buyurun bakın. Ne arıyordunuz?',
  kuruyemis: 'Buyur, tadına bak istersen. Fındık yeni kavruldu.',
  firin: 'Günaydın! Boyoz sıcak, trileçe taze.',
  eczane: 'Geçmiş olsun, nasıl yardımcı olayım?',
  giyim: 'Hoş geldin! Yeni sezon geldi, rahat rahat bak.',
  kafe: 'Hoş geldin! Bir Türk kahvesi yapayım, falına da bakarız.',
  doner: 'Buyur abi, yaprak döner yeni kesildi!',
  ayakkabi: 'Hoş geldiniz, numaranızı söyleyin hemen getireyim.',
  cicekci: 'Hoş geldin! Evine canlı saksı çiçeği ister misin?'
};
const TALK = {
  kuyumcu: ['Babamdan kaldı bu dükkân; kırk yıldır bu çarşıdayız.', 'Altın yine uçtu, çeyrek almak bile iş oldu.', 'Akşamüstü vapurdan inenlerle çarşı dolar. O saatte gel, kalabalığı gör.', 'Eskiden düğün sezonunda kapıda sıra olurdu.'],
  kuruyemis: ['Fındığı Giresun\'dan, leblebiyi Çorum\'dan getiriyoruz.', 'Maç günü leblebi biter; Karşıyaka tribünü çok sever.', 'Kavurma kokusu sokağa yayılınca müşteri kendiliğinden gelir.', 'Lokumu bayramda kutu kutu satarız.'],
  firin: ['Boyozu sabah altıda fırına veriyoruz. Yanına haşlanmış yumurta şart.', 'Gevreğe simit deme, burası İzmir!', 'Trileçe yeni moda, ama boyozun yeri ayrı.', 'Pazar sabahı çarşı boyoz kokar.'],
  eczane: ['Nöbetçi eczane listesi kapıda asılı.', 'Yazın en çok güneş kremi gider.', 'Rüzgârlı havada boğaz pastili de çok satılır.', 'Bir şeyin olursa çekinme, söyle.'],
  giyim: ['Formalar yeni geldi, kırmızı-yeşil kaçmaz.', 'Kabinler arkada, rahat dene.', 'Çarşıda en çok kot satılır.', 'Sezon sonu indirimi yakında, haber vereyim.'],
  kafe: ['Türk kahvesini ağır ateşte pişiriyoruz, köpüğü kaçmasın.', 'Kahveni bitirince fincanı kapatmayı unutma, falın hazır!', 'Çarşının kalabalığını camdan izlemek gibisi yok.'],
  doner: ['Sabah erken takarız şişi, öğlene kalmaz biter.', 'Yanına mutlaka yayık ayran yakışır.', 'Karşıyaka Çarşısı’nda esnafın öğle adresi burasıdır.'],
  ayakkabi: ['İskelede boyacıya uğramadan önce buradan güzel bir çift alabilirsin.', 'Kordon’da kilometrelerce yürümek için tabanı yumuşak model seç.'],
  cicekci: ['Saksıda aldığın çiçekler doğrudan 1705 Sokak’taki evinin deposuna gider.', 'İzmir’in güneşiyle begonyalar coşar.']
};
// Satıcının tezgâh arkasındaki yeri ve müşterinin duracağı yer (furnish yerel u,v; v dükkân içine derinlik).
const POSE = {
  kuyumcu: (W, D) => ({ npc: [W / 2, D - .85], spot: [W / 2, D - 2.5] }),
  kuruyemis: (W, D) => ({ npc: [W / 2 - .6, D - .45], spot: [W / 2 - .6, D - 2] }),
  firin: (W, D) => ({ npc: [W / 2, D - 1.9], spot: [W / 2, D - 3.65] }),
  eczane: (W, D) => ({ npc: [W / 2, D - 1.6], spot: [W / 2, D - 3.25] }),
  giyim: (W, D) => ({ npc: [W - 1.6, D - 1.3], spot: [W - 1.6, D - 2.9] }),
  kafe: (W, D) => ({ npc: [W / 2, D - 1.6], spot: [W / 2, D - 3.3] }),
  doner: (W, D) => ({ npc: [W / 2, D - 1.6], spot: [W / 2, D - 3.3] }),
  ayakkabi: (W, D) => ({ npc: [W / 2, D - 1.2], spot: [W / 2, D - 2.8] }),
  cicekci: (W, D) => ({ npc: [W / 2, D - 1.3], spot: [W / 2, D - 2.9] })
};
const OUTFIT = {
  kuyumcu: { shirt: 0x23262e, pants: 0x1c1c1f, shoe: 0x1a1918, pattern: 5 },
  kuruyemis: { shirt: 0x8a5a34, pants: 0x2f2d2b, shoe: 0x2a2522, pattern: 5 },
  firin: { shirt: 0xf6f3ec, pants: 0x4a4b4f, shoe: 0xe7e3da, pattern: 5 },
  eczane: { shirt: 0xf8f8f6, pants: 0x2b3340, shoe: 0x262423, pattern: 5 },
  giyim: { shirt: 0x8a1f2a, pants: 0x1f2a44, shoe: 0xf0efe9, pattern: 5 },
  kafe: { shirt: 0x3b2c25, pants: 0x232426, shoe: 0x1a1a1a, pattern: 5 },
  doner: { shirt: 0xf2f0ea, pants: 0x2b2d30, shoe: 0x222222, pattern: 5 },
  ayakkabi: { shirt: 0x2c4a6e, pants: 0x1e2124, shoe: 0x1a1a1a, pattern: 5 },
  cicekci: { shirt: 0x386641, pants: 0x2b3a2e, shoe: 0x3a2a1e, pattern: 5 }
};

function materials(tex, lowPower) {
  const std = (o, tile, extra = {}) => ({ mat: new T.MeshStandardMaterial({ vertexColors: true, ...o }), tile, ...extra });
  const tx = (t, ns = 1) => t ? { map: t.map, normalMap: lowPower ? null : t.normalMap, roughnessMap: t.roughnessMap, normalScale: new T.Vector2(ns, ns) } : {};
  return {
    siva: std(tx(tex.siva, .6), 3), traverten: std(tx(tex.traverten, .8), 1.2), parke: std(tx(tex.parke, .5), 2),
    karo: std(tx(tex.karo, .4), 1.2), mermer: std(tx(tex.mermer, .3), 1.5), terrazzo: std(tx(tex.terrazzo, .3), 1.5), tugla: std(tx(tex.tugla, 1), 2),
    ahsap: std(tx(tex.parke, .4), .9),
    boya: std({ roughness: .62 }), urun: std({ roughness: .7 }), urunParlak: std({ roughness: .3 }), kumas: std({ roughness: .95 }),
    yaprak: std({ roughness: .8, flatShading: true }),
    // Bu sahnede ortam yansıması yok: metaller yarı mat ve hafif kendinden parlak tutulur.
    metal: std({ metalness: .45, roughness: .38 }),
    altin: std({ metalness: .35, roughness: .3, color: '#f2c86a', emissive: '#5a3a08', emissiveIntensity: .6 }, 1, { shadow: false }),
    ayna: std({ metalness: .2, roughness: .05, color: '#b9c6cc', emissive: '#2a3236', emissiveIntensity: .5 }, 1, { shadow: false }),
    isik: { mat: new T.MeshBasicMaterial({ vertexColors: true }), tile: 1, shadow: false, receive: false },
    cam: { mat: new T.MeshStandardMaterial({ color: '#c8dde2', metalness: .1, roughness: .05, transparent: true, opacity: .16, depthWrite: false }), tile: 1, shadow: false, receive: false },
    camVitrin: { mat: new T.MeshStandardMaterial({ color: '#b9d2d8', metalness: .1, roughness: .05, transparent: true, opacity: .12, depthWrite: false }), tile: 1, shadow: false, receive: false }
  };
}

function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export function createShopInteriors({ scene, insideBuilding, lowPower = false }) {
  const rooms = [], people = [], spots = [];
  let M = null;
  const light = new T.PointLight(0xffe6c4, 0, 13, 1.6); light.position.set(0, -50, 0); scene.add(light);

  function claim(st) {
    const type = PICKS[st.name];
    if (!type || rooms.some(r => r.name === st.name)) return false;
    const dx = Math.cos(st.a), dz = -Math.sin(st.a), ix = dz, iz = -dx; // ix,iz: içeri
    const W = st.width;
    if (W < 3.2) { console.warn('Dükkân içi kurulmadı (dar):', st.name, W.toFixed(1)); return false; }
    let depth = 0;
    for (let d = 1; d <= 9.5; d += .5) {
      let ok = true;
      for (const u of [-W / 2 + .8, 0, W / 2 - .8]) if (!insideBuilding(st.x + dx * u + ix * d, st.z + dz * u + iz * d)) { ok = false; break; }
      if (!ok) break; depth = d;
    }
    if (depth < 3.5) { console.warn('Dükkân içi kurulmadı (sığ):', st.name, depth); return false; }
    M ||= materials(textures(k => ['siva', 'traverten', 'parke', 'karo', 'mermer', 'terrazzo', 'tugla'].includes(k)), lowPower);

    const group = new T.Group(); group.name = 'Dükkân: ' + st.name;
    group.position.set(st.x, FLOOR_Y, st.z); group.rotation.y = st.a; scene.add(group);
    const b = new Builder(M), r = rng(Math.round(st.x * 13 + st.z * 7));
    const x0 = -W / 2, x1 = W / 2, back = -depth;
    // Kapı
    const du0 = W >= 7 ? -.9 : r() < .5 ? x0 + .7 : x1 - 2.5, du1 = du0 + 1.8;
    const holes = [{ a0: du0, a1: du1, y0: -1, y1: 2.9 }];
    if (du0 - (x0 + .55) > .8) holes.push({ a0: x0 + .55, a1: du0 - .3, y0: .45, y1: 3.1 });
    if ((x1 - .55) - du1 > .8) holes.push({ a0: du1 + .3, a1: x1 - .55, y0: .45, y1: 3.1 });
    b.wall('traverten', 'x', -WALL, WALL, x0, x1, 0, 3.3, holes);
    b.box('boya', x0, x1, 3.3, 4.2, -WALL, .02, { color: '#' + st.bg.toString(16).padStart(6, '0') }); // tabela bandı (yazıyı world.js etiketler)
    b.box('traverten', x0, x1, 3.18, 3.3, -WALL, .12);
    for (const h of holes) {
      if (h.y0 < 0) { b.box('metal', h.a0, h.a1, 2.85, 2.95, -.14, -.08, { color: '#2a2b2d' }); continue; }
      b.box('camVitrin', h.a0, h.a1, h.y0, h.y1, -.13, -.11);
      for (const [a, c] of [[h.a0, h.a0 + .05], [h.a1 - .05, h.a1]]) b.box('metal', a, c, h.y0, h.y1, -.15, -.08, { color: '#2a2b2d' });
      b.box('metal', h.a0, h.a1, h.y1 - .05, h.y1, -.15, -.08, { color: '#2a2b2d' });
    }
    // Kabuk: yan duvarlar, arka duvar, asma tavan
    const wc = INFO[type].duvar;
    b.box('siva', x0, x0 + .2, -.02, G + .2, back, -WALL, { color: wc }); b.box('siva', x1 - .2, x1, -.02, G + .2, back, -WALL, { color: wc });
    b.box('siva', x0, x1, -.02, G + .2, back, back + .2, { color: wc });
    b.box('boya', x0 + .2, x1 - .2, G - .3, G, back + .2, -WALL, { color: '#f4f2ee' });
    const S = { s: -1, ix0: x0 + .2, ix1: x1 - .2, zi: -WALL, zb: back + .2, dep: depth - .5, du0, du1, type, name: st.name };
    furnish(b, S, r);
    b.build(group);

    // Kayar cam kapı
    const glass = M.cam.mat, frameMat = new T.MeshStandardMaterial({ color: 0x2a2b2d, metalness: .4, roughness: .4 });
    const panels = [0, 1].map(() => {
      const m = new T.Mesh(new T.BoxGeometry(.88, 2.8, .03), glass); m.position.set(0, 1.42, -.1);
      for (const [w, h, x, y] of [[.88, .05, 0, 1.375], [.88, .05, 0, -1.375], [.05, 2.8, -.415, 0], [.05, 2.8, .415, 0], [.03, .5, .3, 0]]) {
        const f = new T.Mesh(new T.BoxGeometry(w, h, .045), frameMat); f.position.set(x, y, 0); m.add(f);
      }
      group.add(m); return m;
    });

    const inv = (u, v) => [S.ix0 + u, S.zi - v]; // furnish yerel → grup yereli
    const toWorld = (lx, lz) => [st.x + dx * lx - dz * lz, st.z + dz * lx + dx * lz];
    const Dd = S.dep, Ww = S.ix1 - S.ix0, pose = POSE[type](Ww, Dd);
    const yawOut = Math.atan2(-dz, dx);
    const [nx, nz] = toWorld(...inv(...pose.npc)), [sx, sz] = toWorld(...inv(...pose.spot));
    const npc = { x: nx, y: FLOOR_Y + .02, z: nz, yaw: yawOut, baseYaw: yawOut, stationary: true, waiting: true, phase: rooms.length * 1.9,
      height: .96 + (rooms.length % 3) * .03, build: 1, model: [4, 0, 1, 3, 5][rooms.length % 5], outfit: OUTFIT[type] };
    people.push(npc);
    spots.push({ kind: 'dukkan-' + type, title: st.name, who: WHO[type], greet: GREET[type], items: MENUS[type], talk: TALK[type], x: sx, z: sz, r: 1.5, npc });
    // Bir müşteri raflara bakıyor.
    const [cx, cz] = toWorld(...inv(Ww * .3, Dd * .45));
    people.push({ x: cx, y: FLOOR_Y + .02, z: cz, yaw: yawOut + Math.PI / 2, stationary: true, waiting: true, phase: rooms.length * 2.3 + 1, height: .92 + r() * .1, build: .95 + r() * .1 });

    const [lx, lz] = toWorld(...inv(Ww / 2, Dd / 2));
    rooms.push({ name: st.name, type, group, panels, door: (du0 + du1) / 2, du0, du1, x0, x1, back, ox: st.x, oz: st.z, dx, dz,
      colliders: b.colliders.filter(c => c.y0 < 1.6), light: [lx, FLOOR_Y + G - 1.3, lz], t: 0 });
    return true;
  }

  // Dünya → dükkân yereli (u: cephe boyunca, w: dışarı +)
  const local = (R, x, z) => [(x - R.ox) * R.dx + (z - R.oz) * R.dz, -(x - R.ox) * R.dz + (z - R.oz) * R.dx];
  function walkable(x, z) {
    for (const R of rooms) {
      const [u, w] = local(R, x, z);
      if (u < R.x0 - .1 || u > R.x1 + .1 || w > .8 || w < R.back - .1) continue;
      const inDoor = u > R.du0 + .2 && u < R.du1 - .2;
      if (w > 0) return inDoor ? true : null;          // kaldırım: kapı önü serbest, gerisi genel kurala
      if (w > -WALL - .05) return inDoor;              // duvar kalınlığı
      if (u < R.x0 + .45 || u > R.x1 - .45 || w < R.back + .45) return false;
      for (const c of R.colliders) if (u > c.x0 - .25 && u < c.x1 + .25 && w > c.z0 - .25 && w < c.z1 + .25) return false;
      return true;
    }
    return null;
  }

  let poolT = 0;
  function update(camera, night, dt = .016) {
    if (!camera || !rooms.length) return;
    const p = camera.position;
    let best = null, bd = 26 * 26;
    for (const R of rooms) {
      const d = (R.light[0] - p.x) ** 2 + (R.light[2] - p.z) ** 2;
      if (d < bd) { bd = d; best = R; }
      // kapılar
      const [u, w] = local(R, p.x, p.z), near = Math.abs(u - R.door) < 1.7 && Math.abs(w) < 2.6;
      R.t += ((near ? 1 : 0) - R.t) * Math.min(1, dt * 5);
      R.panels[0].position.x = R.door - .45 - R.t * .85; R.panels[1].position.x = R.door + .45 + R.t * .85;
    }
    if ((poolT -= dt) > 0) return; poolT = .3;
    if (best) { light.position.set(...best.light); light.intensity = (night ? 18 : 12) * (best.type === 'kuyumcu' ? 1.6 : 1); }
    else light.intensity = 0;
  }

  return { claim, walkable, update, people, spots, get rooms() { return rooms.map(R => R.name); } };
}
