import * as T from './vendor/three.module.min.js';
import { wallet, tl } from './cuzdan.js';
import { sfx } from './ses.js';
import { fame, titleOf } from './olaylar.js';
import { discountedPrice, fameDiscount } from './profil.js';

// Satıcılarla konuşma, satın alma, yeme-içme ve oturma.
// Boşluk: konuş / otur / kalk.  1-5: menüden al.  Y: iç / ye.  Esc: menüyü kapat.

const BITES = { bira: 5, sise: 5, limonata: 4, soda: 3, cerez: 4, durum: 5, kelle: 5, kokorec: 5, tursu: 3, ayran: 3, midye: 5, boyoz: 3, gevrek: 4, yumurta: 2, cay: 3, balik: 4, kahve: 3, pilav: 5, kumru: 4 };
const DRINKS = new Set(['bira', 'sise', 'limonata', 'soda', 'tursu', 'ayran', 'cay', 'kahve']);
const FORTUNES = [
  'Fincanda bir vapur göründü: bugün körfezde şansın açık, büyük balıklar oltaya koşacak!',
  'Saat Kulesi’nin gölgesinde kısmet var: sahilde midye tezgâhı bugün çok bereketli geçecek.',
  'Kaf Sin Kaf arması çıkmış! Alaybey basket sahasında bileğin bugün şaşmaz.',
  'Üç vakte kadar Kordon’da güzel bir karşılaşma ve +15 Ün seni bekliyor.',
  'Fincanın kenarında yeşil bir yol açılmış: Karşıyaka Çarşısı’nda esnaf bugün seni el üstünde tutacak.',
  'Fincanda bir martı süzülüyor: deniz havası bugün her zamankinden daha ferah.'
];
const DONE = {
  bira: 'Şerefe! Bira bitti.', sise: 'Şerefe! Şişe boşaldı.', limonata: 'Limonata ferahlattı.', soda: 'Soda bitti, mide rahatladı.',
  cerez: 'Çerez tabağı bitti.', durum: 'Afiyet olsun! Dürüm bitti.', kelle: 'Kelle söğüş bitti, kimyonu da yerinde.',
  kokorec: 'Kokoreç bitti, kekiği tam.', tursu: 'Acılı turşu suyu… gözler yaşardı ama değdi.', ayran: 'Ayran bitti.',
  midye: 'Midyeler bitti, limon da sıkıldı.', boyoz: 'Boyoz bitti, tam İzmir kahvaltısı.', gevrek: 'Gevrek bitti.',
  yumurta: 'Yumurta bitti.', pilav: 'Pilav bitti, nohudu da tam kıvamındaydı.', kumru: 'Kumru bitti. Çeşme usulü!', cay: 'Çay bitti. Bir tane daha?', balik: 'Ev yapımı ızgara balık harikaydı! (+25 Ün)'
};

// Gerçek boyutlu küçük modeller (metre).
function makeItem(id) {
  const g = new T.Group();
  const m = (color, opts = {}) => new T.MeshStandardMaterial({ color, roughness: .5, ...opts });
  const glass = m(0xdde8ea, { transparent: true, opacity: .2, roughness: .08, depthWrite: false });
  const add = (geo, mat, x = 0, y = 0, z = 0, rx = 0, rz = 0) => { const o = new T.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); g.add(o); return o; };
  const cyl = (r1, r2, h, s = 16) => new T.CylinderGeometry(r1, r2, h, s);
  switch (id) {
    case 'bira':
      add(cyl(.042, .036, .16), glass, 0, .08);
      add(cyl(.039, .033, .13), m(0xc77d14, { transparent: true, opacity: .93, roughness: .15, emissive: 0x4a2600, emissiveIntensity: .6 }), 0, .067);
      add(cyl(.041, .04, .025), m(0xfbf6e8, { roughness: .9 }), 0, .145);
      add(new T.TorusGeometry(.028, .007, 6, 12), glass, .048, .085, 0, 0, Math.PI / 2);
      break;
    case 'sise':
      add(cyl(.032, .032, .15), m(0x4a2a10, { roughness: .15 }), 0, .075);
      add(cyl(.012, .03, .05), m(0x4a2a10, { roughness: .15 }), 0, .175);
      add(cyl(.012, .012, .03), m(0x4a2a10, { roughness: .15 }), 0, .215);
      add(cyl(.033, .033, .05), m(0xe6c25a), 0, .08);
      break;
    case 'limonata': case 'soda': case 'cay': case 'ayran': case 'tursu': case 'kahve': {
      const spec = { limonata: [.04, .035, .14, 0xf1e27a], soda: [.028, .028, .13, 0x9fd3a8], cay: [.022, .018, .07, 0x9b2d14], ayran: [.036, .03, .1, 0xf8f6ef], tursu: [.04, .032, .12, 0xc4352a], kahve: [.028, .022, .055, 0x2b1810] }[id];
      const [r1, r2, h, col] = spec;
      add(cyl(r1, r2, h), id === 'ayran' || id === 'tursu' || id === 'kahve' ? m(0xf4f2ee, { roughness: .6 }) : glass, 0, h / 2);
      add(cyl(r1 * .92, r2 * .92, h * .82), m(col, { transparent: id !== 'ayran' && id !== 'kahve', opacity: .88, roughness: .2 }), 0, h * .43);
      if (id === 'cay' || id === 'kahve') add(cyl(.045, .04, .008), m(0xf2f0ea), 0, .002);
      if (id === 'tursu') add(cyl(.004, .004, .16, 6), m(0xf1f1f1), .015, .1, 0, 0, .2);
      if (id === 'limonata') add(new T.CylinderGeometry(.03, .03, .004, 12), m(0xf5d443), .01, .15, 0, .3);
      break;
    }
    case 'cerez': case 'kelle': case 'midye': {
      add(cyl(.11, .08, .03, 20), m(0xf5f1e8, { roughness: .4 }), 0, .015);
      const n = id === 'midye' ? 5 : 14;
      for (let i = 0; i < n; i++) {
        const a = i * 2.4, r = .025 + (i % 4) * .016;
        const col = id === 'cerez' ? [0xc98a45, 0x8c5a2e, 0xe8c98a][i % 3] : id === 'kelle' ? [0x8a4a32, 0xc33b2a, 0x5b8a3a, 0x9a5a3e][i % 4] : 0x1f2124;
        const o = add(new T.SphereGeometry(id === 'midye' ? .022 : .016, 8, 6), m(col), Math.cos(a) * r, .04, Math.sin(a) * r);
        o.scale.set(1, id === 'midye' ? .45 : .7, id === 'midye' ? 1.5 : 1);
        if (id === 'midye') { o.rotation.y = a; add(new T.SphereGeometry(.012, 6, 4), m(0xd08a3a), Math.cos(a) * r, .05, Math.sin(a) * r).scale.set(1, .4, 1.2); }
      }
      if (id === 'kelle') add(new T.SphereGeometry(.01, 6, 4), m(0xf1d84a), .07, .04, -.03);
      break;
    }
    case 'durum': {
      const wrap = add(cyl(.032, .03, .2, 14), m(0xe8c993, { roughness: .8 }), 0, .1);
      add(cyl(.034, .034, .09, 14), m(0xf3efe6, { roughness: .9 }), 0, .045);
      add(cyl(.026, .026, .01, 12), m(0x8a4a2a), 0, .2);
      wrap.rotation.z = .05;
      break;
    }
    case 'kokorec': {
      const bread = add(new T.CapsuleGeometry(.04, .14, 4, 10), m(0xd9a35a, { roughness: .8 }), 0, .04, 0, 0, Math.PI / 2);
      bread.scale.set(1, 1, .9);
      add(new T.BoxGeometry(.16, .025, .05), m(0x6e3a22), 0, .07);
      for (let i = 0; i < 4; i++) add(new T.SphereGeometry(.008, 5, 4), m(0x3c6e2a), -.05 + i * .035, .085, .01);
      add(new T.BoxGeometry(.22, .002, .12), m(0xf2eee2, { roughness: 1 }), 0, .001);
      break;
    }
    case 'boyoz': {
      for (let i = 0; i < 3; i++) add(new T.TorusGeometry(.016 + i * .014, .009, 6, 18), m(0xd7a24c, { roughness: .45 }), 0, .016, 0, Math.PI / 2);
      add(cyl(.06, .062, .012, 18), m(0xc98f3e, { roughness: .45 }), 0, .006);
      add(new T.BoxGeometry(.16, .002, .16), m(0xf4efe0, { roughness: 1 }), 0, 0);
      break;
    }
    case 'gevrek': {
      const ring = add(new T.TorusGeometry(.068, .021, 10, 26), m(0x9a5321, { roughness: .7 }), 0, .02, 0, Math.PI / 2);
      ring.scale.set(1, 1, .85);
      for (let i = 0; i < 40; i++) {
        const a = i * .157, r = .068 + Math.sin(i * 7) * .012;
        add(new T.SphereGeometry(.003, 4, 3), m(0xf0dfb0), Math.cos(a) * r, .038, Math.sin(a) * r);
      }
      break;
    }
    case 'pilav': {
      add(cyl(.075, .05, .045, 20), m(0xf4f1ea, { roughness: .6 }), 0, .022);
      add(new T.SphereGeometry(.068, 16, 8), m(0xf6ecc9, { roughness: .9 }), 0, .042).scale.set(1, .42, 1);
      for (let i = 0; i < 11; i++) { const a = i * 2.4, r = .012 + i * .0042; add(new T.SphereGeometry(.0075, 7, 5), m(0xd9a653), Math.cos(a) * r, .071 - r * .32, Math.sin(a) * r); }
      break;
    }
    case 'kumru': {
      const bun = m(0xc98a45, { roughness: .75 });
      add(new T.SphereGeometry(.05, 14, 8), bun, 0, .02).scale.set(1.7, .42, .8);
      add(new T.BoxGeometry(.14, .012, .078), m(0xb5452f), 0, .038);
      add(new T.BoxGeometry(.13, .008, .085), m(0xf2d274), 0, .048);
      add(new T.SphereGeometry(.05, 14, 8), bun, 0, .055).scale.set(1.7, .5, .8);
      break;
    }
    case 'yumurta': {
      add(new T.SphereGeometry(.026, 12, 10), m(0xf6f2ea, { roughness: .4 }), 0, .033).scale.set(1, 1.3, 1);
      add(cyl(.03, .02, .02), m(0xd8d4cc), 0, .01);
      break;
    }
    case 'pasta': { // trileçe dilimi
      add(new T.BoxGeometry(.08, .04, .08), m(0xf3e6c8, { roughness: .6 }), 0, .02);
      add(new T.BoxGeometry(.08, .008, .08), m(0xb8742a, { roughness: .3 }), 0, .044);
      add(cyl(.07, .07, .006, 20), m(0xf5f1e8, { roughness: .4 }), 0, .003);
      break;
    }
    case 'balik': {
      add(cyl(.12, .09, .024, 20), m(0xf5f1e8, { roughness: .4 }), 0, .012);
      add(new T.SphereGeometry(.055, 10, 8), m(0xc47e3c, { roughness: .55 }), 0, .034).scale.set(1.5, .45, .75);
      add(new T.SphereGeometry(.014, 6, 4), m(0xf1d84a), .06, .035, .03);
      break;
    }
    default:
      add(new T.BoxGeometry(.06, .06, .06), m(0xcccccc), 0, .03);
  }
  g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.renderOrder = 5; } });
  return g;
}

function el(tag, cls, parent, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  parent?.appendChild(e);
  return e;
}

export function createInteraction({ scene, camera, spots, seats, toast, isActive, getPlayer, onSit, profile = null, getPeriod = () => 'gunduz', onFurnBuy = () => {} }) {
  const root = el('div', 'npc-ui', document.body);
  const prompt = el('div', 'npc-prompt', root);
  const menu = el('div', 'npc-menu', root); menu.hidden = true;
  const hand = el('div', 'npc-hand', root); hand.hidden = true;
  let near = null, nearSeat = null, open = null, seat = null, standAt = null, spent = 0, bubbleTimer = 0, talkIndex = 0;
  const inventory = [];
  let held = null, heldMesh = null, biting = 0, placed = false;
  const offset = new T.Vector3(), quat = new T.Quaternion();
  const priceOf = item => {
    let p = discountedPrice(item.price, fame.value);
    if (getPeriod() === 'sabah' && (item.id === 'boyoz' || item.id === 'gevrek')) p = Math.max(5, Math.round((p * .7) / 5) * 5);
    return p;
  };

  function renderHand() {
    hand.hidden = !inventory.length;
    if (!inventory.length) return;
    const [first, ...rest] = inventory;
    hand.innerHTML = '';
    el('span', 'npc-hand-k', hand, 'Elinde');
    el('strong', null, hand, first.name + (first.left < first.total ? ` · ${first.left}/${first.total}` : ''));
    if (rest.length) el('span', 'npc-hand-r', hand, '+ ' + rest.map(i => i.name).join(', '));
    el('span', 'npc-hand-k', hand, (DRINKS.has(first.id) ? 'Y: iç' : 'Y: ye'));
  }
  function setHeld() {
    if (heldMesh) { scene.remove(heldMesh); heldMesh = null; }
    held = inventory[0] || null;
    if (held) { heldMesh = makeItem(held.id); scene.add(heldMesh); }
    placed = false;
    renderHand();
  }
  function buy(item) {
    const cost = priceOf(item);
    if (item.furnId) {
      if (!wallet.spend(cost, item.name)) {
        say('Kusura bakma, veresiye yok.');
        toast(`Paran yetmiyor: ${item.name} ${tl(cost)}.`);
        sfx.lose(.5); return;
      }
      sfx.coin(.45); spent += cost; onFurnBuy(item.furnId);
      say(item.line || 'Evine çok yakışacak, deposuna koydum!');
      toast(`${item.name} evinin deposuna eklendi.`);
      updateMenuFooter(); return;
    }
    if (item.bag) { // dükkân alışverişi: ele değil çantaya
      if (!wallet.spend(cost, item.name)) {
        say(['Kusura bakma, bu fiyatın altına inemem.', 'Paran yetmiyor galiba, sonra yine gel.'][spent % 2]);
        toast(`Paran yetmiyor: ${item.name} ${tl(cost)}, cüzdanında ${tl(wallet.balance)}.`);
        sfx.lose(.5); return;
      }
      sfx.coin(.45); spent += cost; profile?.addBagItem({ id: item.id, name: item.name, price: item.price });
      say(item.line || ['Güle güle kullan!', 'Hayırlı olsun, yine bekleriz.', 'Poşete koydum, buyur.'][spent % 3]);
      toast(`${item.name} çantaya kondu.`);
      updateMenuFooter(); return;
    }
    if (inventory.length >= 3) { toast('Ellerin dolu. Önce birini bitir (Y).'); return; }
    if (!wallet.spend(cost, item.name)) {
      say(['Kusura bakma, veresiye yok.', 'Paran yetmiyor gibi abi.', 'Önce bir para bulalım, sonra gel.'][spent % 3]);
      toast(`Paran yetmiyor: ${item.name} ${tl(cost)}, cüzdanında ${tl(wallet.balance)}.`);
      sfx.lose(.5);
      return;
    }
    sfx.coin(.45);
    const bites = item.bites || BITES[item.id] || 3;
    inventory.push({ id: item.id, name: item.name, left: bites, total: bites });
    spent += cost;
    if (inventory.length === 1) setHeld(); else renderHand();
    const line = item.line || ['Buyur, afiyet olsun!', 'Al bakalım, ellerine sağlık.', 'Buyrun, yine bekleriz!'][spent % 3];
    say(line);
    updateMenuFooter();
  }
  function say(text) {
    const b = menu.querySelector('.npc-say');
    if (b) { b.textContent = '“' + text + '”'; bubbleTimer = 0; }
  }
  function updateMenuFooter() {
    const f = menu.querySelector('.npc-foot');
    const bagLen = profile?.bag?.length || 0;
    const disc = fameDiscount(fame.value);
    if (f) f.textContent = `Cüzdan: ${tl(wallet.balance)}` + (disc ? `  ·  %${Math.round(disc * 100)} ün indirimi` : '') + (spent ? `  ·  harcanan ${tl(spent)}` : '  ·  rakam tuşu ya da tıkla') + (bagLen ? `  ·  çantada ${bagLen} çeşit` : '');
    menu.querySelectorAll('.npc-items button').forEach(b => b.classList.toggle('pahali', !wallet.can(+b.dataset.price)));
  }
  // Bakiye nereden değişirse değişsin açık menü güncel kalsın.
  wallet.on(() => { if (open) updateMenuFooter(); });
  function openMenu(spot) {
    open = spot;
    menu.innerHTML = '';
    const head = el('div', 'npc-head', menu);
    el('small', null, head, spot.who);
    el('strong', null, head, spot.title);
    const greetPrefix = fame.value >= 100 ? `Hoş geldin ${titleOf(fame.value)}! ` : '';
    const morningNote = getPeriod() === 'sabah' && spot.items.some(i => i.id === 'boyoz' || i.id === 'gevrek') ? ' (Sabah taze %30 indirim!)' : '';
    el('p', 'npc-say', menu, '“' + greetPrefix + spot.greet + morningNote + '”');
    const list = el('div', 'npc-items', menu);
    spot.items.forEach((item, i) => {
      const cost = priceOf(item);
      const b = el('button', null, list);
      b.dataset.price = cost;
      el('span', 'npc-key', b, String(i + 1));
      el('span', 'npc-name', b, item.name);
      el('span', 'npc-price', b, cost + ' ₺');
      b.addEventListener('click', e => { e.stopPropagation(); buy(item); });
    });
    if (spot.talk?.length) {
      const talk = el('button', 'npc-close npc-talk', menu, 'Sohbet et · 0');
      talk.addEventListener('click', e => { e.stopPropagation(); chat(); });
    }
    el('p', 'npc-foot', menu);
    const close = el('button', 'npc-close', menu, 'Kapat · Boşluk');
    close.addEventListener('click', e => { e.stopPropagation(); closeMenu(); });
    updateMenuFooter();
    menu.hidden = false;
  }
  function chat() {
    if (!open?.talk?.length) return;
    say(open.talk[talkIndex++ % open.talk.length]);
  }
  function closeMenu() {
    if (open?.npc) open.npc.yaw = open.npc.baseYaw;
    open = null; menu.hidden = true;
  }
  function sit(s) {
    const p = getPlayer();
    standAt = { x: p.x, z: p.z };
    seat = { ...s, yaw: Math.atan2(-s.face[0], -s.face[1]) };
    closeMenu();
    onSit?.(seat);
    toast(s.bench ? 'Banka oturdun. Kalkmak için yürü ya da Boşluk.' : 'Masaya oturdun. Kalkmak için yürü ya da Boşluk.');
  }
  function stand() {
    const back = standAt || { x: seat?.x ?? 0, z: seat?.z ?? 0 };
    seat = null; standAt = null; placed = false;
    return back;
  }
  function consume() {
    if (!held || biting > 0) return;
    biting = .001;
  }
  function finishBite() {
    held.left--;
    if (held.left <= 0) {
      if (held.id === 'kahve') {
        const fal = FORTUNES[Math.floor(Math.random() * FORTUNES.length)];
        fame.add(15, 'Kahve falı');
        toast(`☕ Kahve Falın: ${fal} (+15 Ün)`);
      } else {
        toast(DONE[held.id] || 'Afiyet olsun!');
      }
      profile?.recordEat(held.id);
      inventory.shift();
      setHeld();
    } else renderHand();
  }

  window.addEventListener('keydown', e => {
    if (!isActive() || ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
    if (e.code === 'Space' && !e.repeat) {
      if (open) { closeMenu(); e.preventDefault(); return; }
      if (seat) { const p = getPlayer(), b = stand(); p.x = b.x; p.z = b.z; e.preventDefault(); return; }
      if (near) { openMenu(near); e.preventDefault(); return; }
      if (nearSeat) { sit(nearSeat); e.preventDefault(); return; }
    }
    if (open && /^(Digit|Numpad)0$/.test(e.code)) { chat(); e.preventDefault(); }
    if (open && /^(Digit|Numpad)[1-9]$/.test(e.code)) {
      const item = open.items[Number(e.code.slice(-1)) - 1];
      if (item) { buy(item); e.preventDefault(); }
    }
    if (e.code === 'KeyY' && !e.repeat && held) { consume(); e.preventDefault(); }
    if (e.code === 'Escape' && open) { closeMenu(); e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);
  prompt.addEventListener('click', e => {
    e.stopPropagation();
    if (seat) { const p = getPlayer(), b = stand(); p.x = b.x; p.z = b.z; }
    else if (near) openMenu(near); else if (nearSeat) sit(nearSeat);
  });

  function update(dt) {
    const active = isActive();
    root.hidden = !active;
    if (heldMesh) heldMesh.visible = active;
    if (!active) { if (open) closeMenu(); return; }
    const p = getPlayer();
    // En yakın satıcı ve oturulacak yer.
    near = null; nearSeat = null;
    if (!seat) {
      // Satıcı ve sandalye yan yanaysa hangisine daha yakınsan o seçilir.
      let dv = Infinity, ds = 1.35;
      for (const s of spots) {
        const d = Math.hypot(p.x - s.x, p.z - s.z);
        if (d < s.r && d < dv) { dv = d; near = s; }
      }
      for (const s of seats) {
        const d = Math.hypot(p.x - s.x, p.z - s.z);
        if (d < ds) { ds = d; nearSeat = s; }
      }
      if (near && nearSeat) { if (ds < dv - .4) near = null; else nearSeat = null; }
    }
    if (open) {
      if (Math.hypot(p.x - open.x, p.z - open.z) > open.r + .8) closeMenu();
      else if (open.npc) open.npc.yaw = Math.atan2(p.x - open.npc.x, p.z - open.npc.z);
    }
    let text = '';
    if (seat) text = 'Boşluk: kalk';
    else if (open) text = '';
    else if (near) text = `Boşluk: ${near.who.toLocaleLowerCase('tr')} ile konuş · ${near.title}`;
    else if (nearSeat) text = nearSeat.bench ? 'Boşluk: banka otur' : `Boşluk: ${nearSeat.name} masasına otur`;
    prompt.textContent = text;
    prompt.hidden = !text;
    bubbleTimer += dt;

    // Eldeki yiyecek: kameranın sağ altında; masada otururken masaya konur.
    if (heldMesh) {
      const onTable = seat?.table && biting === 0;
      if (onTable) {
        heldMesh.position.fromArray(seat.table);
        heldMesh.quaternion.identity();
        heldMesh.scale.setScalar(1);
        placed = true;
      } else {
        let lift = 0;
        if (biting > 0) {
          biting += dt / .9;
          lift = Math.sin(Math.min(1, biting) * Math.PI);
          if (biting >= 1) { biting = 0; finishBite(); if (!heldMesh) return; }
        }
        offset.set(.2 - .17 * lift, -.21 + .11 * lift, -.52 + .2 * lift).applyQuaternion(camera.quaternion);
        heldMesh.position.copy(camera.position).add(offset);
        quat.setFromAxisAngle(new T.Vector3(1, 0, 0), DRINKS.has(held.id) ? -.75 * lift : -.35 * lift);
        heldMesh.quaternion.copy(camera.quaternion).multiply(quat);
        heldMesh.scale.setScalar(.62);
        // Kameranın yatay açısına göre bardağı dik tut.
        const e = new T.Euler().setFromQuaternion(heldMesh.quaternion, 'YXZ');
        e.x = DRINKS.has(held.id) ? -.75 * lift : -.25 - .35 * lift; e.z = 0;
        heldMesh.quaternion.setFromEuler(e);
      }
    }
  }
  return {
    update,
    get seat() { return seat; },
    stand,
    // Eldekileri bırak (tanıtım videosu sonrası temizlik).
    drop() { closeMenu(); inventory.length = 0; biting = 0; setHeld(); },
    get spent() { return spent; },
    get bag() { return (profile?.bag || []).map(i => i.name); },
    hasFood(id) { return inventory.some(i => i.id === id); },
    takeFood(id) {
      const idx = inventory.findIndex(i => i.id === id);
      if (idx < 0) return false;
      inventory.splice(idx, 1);
      setHeld();
      return true;
    },
    giveFood(id, name, bites = 4) {
      if (inventory.length >= 3) { toast('Ellerin dolu. Önce birini bitir (Y).'); return false; }
      inventory.push({ id, name, left: bites, total: bites });
      if (inventory.length === 1) setHeld(); else renderHand();
      return true;
    }
  };
}
