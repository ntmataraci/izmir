import {mafiaRoll} from './midye-kacis.js';
import * as T from './vendor/three.module.min.js';
import { wallet, tl } from './cuzdan.js';
import { sfx } from './ses.js';

// Midye dolma.
//  Sahilde rastgele yerlerde seyyar midyeciler: Boşluk = konuş, tanesi 10 ₺.
//  M (sahil bandında): kendi tezgâhını aç. Toptancıdan tanesi 5 ₺; kaç tane alacağını sen seçersin.
//  Kaç müşteri geleceği şansa bağlı (10–100), her biri 5–40 midye yer. Satılmayan midye çöpe gider.
//  Servis: bıçak kabuğun üstünde gidip gelir. Işıklı ağız çizgisine gelince Boşluk -> midye açılır.
//  Tam ortasına denk getirirsen iki tabak birden açarsın; ıskalarsan kabuk kırılır (o midye gider).

export const BUY = 5, SELL = 10;
export const CUSTOMERS = [10, 100], APPETITE = [5, 40];
const PLATE = 5;      // bir açışta tabağa konan midye
const POOL = 4;       // aynı anda görünen müşteri sayısı

const randInt = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

const MENU = [
  { id: 'midye', name: 'Midye dolma (1 adet)', price: 10, bites: 1, line: 'Limonu bol olsun, buyur.' },
  { id: 'midye', name: 'Midye dolma (5 adet)', price: 50, bites: 5 },
  { id: 'midye', name: 'Midye dolma (10 adet)', price: 100, bites: 10, line: 'On tane, saydım, hepsi dolu dolu.' },
  { id: 'midye', name: 'Midye dolma (20 adet)', price: 200, bites: 20, line: 'Yirmi tane! Afiyet olsun.' }
];
const GREET = ['Midye var midye! Tanesi 10 lira.', 'Buyur, taze midye, limonlu.', 'Pilavı bol, fıstıklı midye!', 'Kaç tane açayım?', 'Sahilin en iyi midyesi, buyur.'];
const LOOKS = [
  { shirt: 0x2c4a6e, pants: 0x2b2c30, shoe: 0x262423, pattern: 5 },
  { shirt: 0x7a2a2a, pants: 0x34363a, shoe: 0x2a2522, pattern: 5 },
  { shirt: 0x4e5a3a, pants: 0x2d2b28, shoe: 0x1f1d1c, pattern: 5 },
  { shirt: 0xd9d4c5, pants: 0x3a3d44, shoe: 0x2a2522, pattern: 5 }
];

// Tezgâhın parçaları, yerel eksende: +z müşteriye bakar, tepsi y = .95'te.
// Her parça [tip, renk, u, y, v, sx, sy, sz, rx, ry]
function cartParts() {
  const p = [];
  for (const u of [-.17, .17]) for (const tilt of [.36, -.36]) p.push(['box', 0xb9a57c, u, .47, 0, .035, 1.0, .035, tilt, 0]);
  p.push(['box', 0x8a7a5a, 0, .8, 0, .38, .05, .02, 0, 0]);
  p.push(['cyl', 0xc4c9cc, 0, .95, 0, .45, .04, .45, 0, 0]);
  p.push(['cyl', 0x9aa1a5, 0, .972, 0, .41, .01, .41, 0, 0]);
  // Asılı poşetler: yeşil, mavi ve beyaz.
  p.push(['box', 0x2f9a48, -.3, .55, .05, .2, .34, .05, .1, .3]);
  p.push(['box', 0x2f63b8, .32, .5, .02, .2, .36, .05, .08, -.2]);
  p.push(['box', 0xf0f0ec, .05, .55, .2, .16, .3, .04, 0, 0]);
  return p;
}
// Tepsideki midyeler ve limonlar (yerel u, v, dönüş).
function trayLayout(n) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const r = .06 + Math.sqrt((i + .5) / n) * .3, a = i * 2.39996;
    out.push([Math.cos(a) * r, Math.sin(a) * r, a * 1.7 + i]);
  }
  return out;
}
const LEMONS = [[.12, .05], [.02, .14], [.2, -.06], [-.05, .02], [.1, .22]];

// ---------------------------------------------------------------- seyyar midyeciler
export function addMusselCarts({ put, coast, ok, streetFixtures, max = 8 }) {
  const staff = [], spots = [], places = [];
  const cands = [];
  for (let i = 0; i < coast.length - 1; i++) {
    const [ax, az] = coast[i], [bx, bz] = coast[i + 1], L = Math.hypot(bx - ax, bz - az);
    if (L < 10) continue;
    const ux = (bx - ax) / L, uz = (bz - az) / L, lx = uz, lz = -ux;
    // Bank ve lambaların arasına (onlar 15 m'de bir, 4 m'den başlar).
    for (let s = 11.5; s < L - 2; s += 15) {
      const x = ax + ux * s + lx * 4.6, z = az + uz * s + lz * 4.6;
      if (Math.hypot(x, z) > 1300 || !ok(x, z)) continue;
      cands.push([x, z, Math.atan2(lx, lz)]);
    }
  }
  // Her açılışta başka yerlerde: rastgele seç, birbirine en az 45 m.
  for (let i = cands.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [cands[i], cands[j]] = [cands[j], cands[i]]; }
  for (const [x, z, a] of cands) {
    if (places.length >= max) break;
    if (places.some(([px, pz]) => Math.hypot(px - x, pz - z) < 45)) continue;
    places.push([x, z, a]);
  }
  places.forEach(([x, z, a], n) => {
    const c = Math.cos(a), s = Math.sin(a);
    const at = (u, v) => [x + c * u + s * v, z - s * u + c * v];
    for (const [type, col, u, y, v, sx, sy, sz, rx, ry] of cartParts()) {
      const [px, pz] = at(u, v);
      put(type, col, px, y, pz, sx, sy, sz, rx, a + ry, 0);
    }
    for (const [u, v, r] of trayLayout(34)) { const [px, pz] = at(u, v); put('sphere', 0x15171a, px, .987, pz, .046, .017, .026, 0, r, 0); }
    for (const [u, v] of LEMONS) { const [px, pz] = at(u, v); put('sphere', 0xf0bd1c, px, .995, pz, .032, .026, .026, 0, u * 9, 0); }
    streetFixtures.push([x, z, .55]);
    const [vx, vz] = at(.15, -.72), [sx, sz] = at(0, 1.05);
    const npc = { x: vx, y: .07, z: vz, yaw: a, baseYaw: a, stationary: true, waiting: true, phase: n * 1.3, height: .96 + (n % 3) * .04, build: 1.02,
      model: [1, 2, 4][n % 3], outfit: LOOKS[n % LOOKS.length] };
    staff.push(npc);
    spots.push({ kind: 'midye', title: 'Seyyar midyeci', who: 'Midyeci', greet: GREET[n % GREET.length], items: MENU, x: sx, z: sz, r: 1.5, npc, cart: [x, z] });
  });
  // Oyuncunun tezgâhına gelen müşteriler: kalabalığın parçası, boştayken yerin altında beklerler.
  const pool = [];
  for (let i = 0; i < POOL; i++) pool.push({ x: 0, y: -200, z: 0, yaw: 0, stationary: true, waiting: true, phase: i, height: .93 + Math.random() * .12, build: .9 + Math.random() * .2 });
  return { staff, spots, pool };
}

// Oyuncunun tezgâhı: gerçek meshler (dinamik), tepsideki midye sayısı stokla azalır.
function buildCart() {
  const g = new T.Group();
  const geo = { box: new T.BoxGeometry(1, 1, 1), cyl: new T.CylinderGeometry(1, 1, 1, 24), sphere: new T.SphereGeometry(1, 10, 7) };
  const mats = new Map();
  const mat = c => { if (!mats.has(c)) mats.set(c, new T.MeshStandardMaterial({ color: c, roughness: c === 0xc4c9cc || c === 0x9aa1a5 ? .3 : .6, metalness: c === 0xc4c9cc || c === 0x9aa1a5 ? .6 : 0 })); return mats.get(c); };
  for (const [type, col, u, y, v, sx, sy, sz, rx, ry] of cartParts()) {
    const o = new T.Mesh(geo[type], mat(col));
    o.position.set(u, y, v); o.scale.set(sx, sy, sz); o.rotation.set(rx, ry, 0, 'YXZ'); o.castShadow = true;
    g.add(o);
  }
  const layout = trayLayout(70);
  const shells = new T.InstancedMesh(geo.sphere, new T.MeshStandardMaterial({ color: 0x15171a, roughness: .25, metalness: .2 }), layout.length);
  const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), s = new T.Vector3(.046, .017, .026), v = new T.Vector3();
  layout.forEach(([u, w, r], i) => { m.compose(v.set(u, .987 + (i % 3) * .006, w), q.setFromEuler(e.set(0, r, 0)), s); shells.setMatrixAt(i, m); });
  g.add(shells);
  for (const [u, w] of LEMONS) { const o = new T.Mesh(geo.sphere, mat(0xf0bd1c)); o.position.set(u, 1.0, w); o.scale.set(.032, .026, .026); g.add(o); }
  // Karton fiyat tabelası.
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
  const x = cv.getContext('2d');
  x.fillStyle = '#c9a26a'; x.fillRect(0, 0, 256, 128);
  x.fillStyle = '#1d1a16'; x.font = 'bold 44px system-ui, sans-serif'; x.textAlign = 'center';
  x.fillText('MİDYE', 128, 54); x.font = 'bold 40px system-ui, sans-serif'; x.fillText(`${SELL} ₺`, 128, 104);
  const sign = new T.Mesh(new T.PlaneGeometry(.34, .17), new T.MeshStandardMaterial({ map: new T.CanvasTexture(cv), roughness: 1 }));
  sign.position.set(0, .72, .26); sign.material.map.colorSpace = T.SRGBColorSpace;
  g.add(sign);
  return { group: g, shells, full: layout.length };
}

function el(tag, cls, parent, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  parent?.appendChild(e);
  return e;
}

// ---------------------------------------------------------------- oyuncunun tezgâhı
export function createMusselStall({ onMafia, scene, world, getPlayer, getYaw, setPose, toast, isActive, getPeriod = () => 'gunduz' }) {
  const pool = world.mussel?.pool || [];
  const carts = (world.mussel?.spots || []).map(s => s.cart);
  const ui = el('div', 'ms-ui', document.body);
  const promptEl = el('button', 'ms-prompt', ui); promptEl.type = 'button'; promptEl.hidden = true;
  promptEl.innerHTML = '🦪 Midye tezgâhı aç <kbd>M</kbd>'; promptEl.onclick = () => { promptEl.blur(); if (state === 'idle' && isActive()) openSetup(); };
  const setup = el('div', 'ms-panel ms-setup', ui); setup.hidden = true;
  const game = el('div', 'ms-panel ms-game', ui); game.hidden = true;
  const summary = el('div', 'ms-panel ms-summary', ui); summary.hidden = true;

  // --- kurulum paneli
  el('small', 'ms-k', setup, 'Toptancı');
  el('h3', null, setup, 'Midye tezgâhı aç');
  el('p', 'ms-desc', setup, `Toptancıdan tanesi ${tl(BUY)}, tezgâhta tanesi ${tl(SELL)}. Kaç müşteri geleceği şansa bağlı (${CUSTOMERS[0]}–${CUSTOMERS[1]}), her müşteri ${APPETITE[0]}–${APPETITE[1]} midye yer. Satamadığın midye akşam çöpe gider.`);
  const qRow = el('div', 'ms-qty', setup);
  const qIn = el('input', null, qRow); qIn.type = 'number'; qIn.min = '0'; qIn.step = '1'; qIn.setAttribute('aria-label', 'Midye adedi');
  el('span', null, qRow, 'midye');
  const slider = el('input', 'ms-slider', setup); slider.type = 'range'; slider.min = '0'; slider.step = '1'; slider.setAttribute('aria-label', 'Midye adedi');
  const steps = el('div', 'ms-steps', setup);
  for (const d of [-100, -10, -1, 1, 10, 100]) {
    const b = el('button', null, steps, (d > 0 ? '+' : '−') + Math.abs(d)); b.type = 'button';
    b.addEventListener('click', e => { e.stopPropagation(); setQty(qty + d); });
  }
  const costEl = el('p', 'ms-cost', setup);
  const acts = el('div', 'ms-acts', setup);
  const okBtn = el('button', 'ms-ok', acts, 'Al ve tezgâhı aç · Enter'); okBtn.type = 'button';
  const noBtn = el('button', null, acts, 'Vazgeç · Esc'); noBtn.type = 'button';
  el('p', 'ms-help', setup, '← → bir, ↑ ↓ on, PgUp PgDn yüz adet. Rakamı kutuya da yazabilirsin.');
  okBtn.addEventListener('click', e => { e.stopPropagation(); openStall(); });
  noBtn.addEventListener('click', e => { e.stopPropagation(); closeSetup(); });
  qIn.addEventListener('input', () => setQty(Number(qIn.value) || 0, true));
  slider.addEventListener('input', () => setQty(Number(slider.value)));

  // --- servis paneli
  const head = el('div', 'ms-head', game);
  const gTitle = el('strong', null, head);
  const gStock = el('span', 'ms-stock', head);
  const order = el('p', 'ms-order', game);
  const canvas = el('canvas', null, game); canvas.width = 300; canvas.height = 170;
  const ctx = canvas.getContext('2d');
  const patience = el('div', 'ms-bar', game); const patFill = el('i', null, patience);
  const gHint = el('p', 'ms-hint', game, 'Bıçak ışıklı çizginin üstüne gelince Boşluk (ya da tıkla). Esc: tezgâhı kapat.');
  canvas.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); press(); });

  let state = 'idle', qty = 100, stall = null, stand = null;
  // Gün: stok, satılan, kırılan, gelir; müşteri sayısı açılışta çekilir ama gösterilmez.
  let day = null;
  const knife = { t: 0, pos: 0, speed: 1, seam: .5, wide: .085, cool: 0, show: null, showT: 0, shake: 0 };
  const cust = pool.map(npc => ({ npc, st: 'off', target: null, want: 0, got: 0, pat: 0, patMax: 1 }));
  let serving = null, waiting = null;

  const maxQty = () => Math.max(0, Math.min(5000, Math.floor(wallet.balance / BUY)));
  function setQty(n, typing = false) {
    qty = Math.max(0, Math.min(maxQty(), Math.round(n)));
    if (!typing || Number(qIn.value) !== qty) qIn.value = String(qty);
    slider.max = String(maxQty()); slider.value = String(qty);
    const cost = qty * BUY;
    costEl.textContent = `Tutar: ${tl(cost)} · cüzdanda kalacak: ${tl(wallet.balance - cost)}`;
    okBtn.disabled = qty < 1;
  }

  // Tezgâh nereye kurulur: oyuncunun önüne, sahil bandında.
  function placement() {
    const p = getPlayer(), yaw = getYaw();
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    const sh = world.shore(p.x, p.z);
    if (sh.d > 30 || world.isWater(p.x, p.z)) return { err: 'Midye tezgâhını sahil bandında açabilirsin.' };
    const sx = p.x + fx * .8, sz = p.z + fz * .8, cx = p.x + fx * 1.75, cz = p.z + fz * 1.75;
    if (!world.canWalk(sx, sz) || !world.canWalk(cx, cz)) return { err: 'Önün kapalı; tezgâhı açık bir yere kur.' };
    if (carts.some(([x, z]) => Math.hypot(x - p.x, z - p.z) < 8)) return { err: 'Burası başka midyecinin yeri! Biraz uzaklaş.' };
    return { p: { x: p.x, z: p.z }, yaw, f: [fx, fz], r: [Math.cos(yaw), -Math.sin(yaw)], stand: [sx, sz], front: [cx, cz] };
  }

  function openSetup() {
    if (!wallet.can(BUY)) { toast(`Midye almak için en az ${tl(BUY)} lazım.`); return; }
    const pl = placement();
    if (pl.err) { toast(pl.err); return; }
    stall = pl;
    state = 'setup'; setup.hidden = false; promptEl.hidden = true;
    setQty(Math.min(maxQty(), 300));
    setPose(pl.p.x, pl.p.z, pl.yaw, -.3);
  }
  function closeSetup() { state = 'idle'; setup.hidden = true; qIn.blur(); stall = null; }

  function openStall() {
    if (state !== 'setup') return;
    if (qty < 1) { toast('En az bir midye almalısın.'); return; }
    if (!wallet.spend(qty * BUY, 'midye toptan')) { toast('Paran yetmiyor.'); return; }
    sfx.lose(.35);
    setup.hidden = true; qIn.blur();
    const rush = getPeriod() === 'aksamustu';
    day = { bought: qty, stock: qty, sold: 0, broken: 0, revenue: 0, total: Math.round(randInt(CUSTOMERS[0], CUSTOMERS[1]) * (rush ? 1.3 : 1)), came: 0, done: 0, left: 0 };
    if (rush) toast('Akşamüstü sahil kalabalık, müşteri akışı +%30 bereketli!');
    stand = buildCart();
    stand.group.position.set(stall.stand[0], world.heightAt(stall.stand[0], stall.stand[1]), stall.stand[1]);
    stand.group.rotation.y = Math.atan2(stall.f[0], stall.f[1]);
    scene.add(stand.group);
    updateTray();
    state = 'open'; game.hidden = false;
    serving = waiting = null;
    newMussel();
    toast(`${qty} midye aldın (−${tl(qty * BUY)}). Tezgâh açıldı, müşteri bekleniyor…`);
    render();
  }

  function updateTray() {
    if (!stand) return;
    stand.shells.count = day.stock <= 0 ? 0 : Math.max(3, Math.ceil(stand.full * Math.min(1, day.stock / Math.max(80, day.bought * .6))));
  }

  // --- müşteriler
  const P = (f, r) => [stall.front[0] + stall.f[0] * f + stall.r[0] * r, stall.front[1] + stall.f[1] * f + stall.r[1] * r];
  function spawn() {
    if (day.came >= day.total || day.stock <= 0) return null;
    const c = cust.find(c => c.st === 'off');
    if (!c) return null;
    day.came++;
    const side = Math.random() < .5 ? 1 : -1;
    const [x, z] = P(.8 + Math.random() * .6, side * (6 + Math.random() * 2));
    Object.assign(c.npc, { x, z, y: world.heightAt(x, z) });
    c.side = side; c.st = 'in'; c.target = P(.55, side * 1.25); c.want = randInt(APPETITE[0], APPETITE[1]); c.got = 0;
    return c;
  }
  function walk(c, dt) {
    const [tx, tz] = c.target, n = c.npc, dx = tx - n.x, dz = tz - n.z, d = Math.hypot(dx, dz);
    const sp = c.st === 'leave' ? 1.7 : 2.1;
    if (d < .05) { n.waiting = true; return true; }
    const k = Math.min(1, sp * dt / d);
    n.x += dx * k; n.z += dz * k; n.y = world.heightAt(n.x, n.z);
    n.yaw = Math.atan2(dx, dz); n.waiting = false; n.phase += dt * sp * 4.8 / n.height;
    return false;
  }
  function faceSeller(c) { const p = stall.p; c.npc.yaw = Math.atan2(p.x - c.npc.x, p.z - c.npc.z); }
  function startOrder(c) {
    serving = c; c.st = 'order';
    c.patMax = c.pat = 6 + Math.ceil(c.want / PLATE) * 2.4;
    newMussel();
    sayOrder();
    // Sırada bekleyenler ve tek tek açılan midyeler yeni zar üretmez.
    if(day.stock>0 && mafiaRoll())onMafia?.();
  }
  function sayOrder() {
    const c = serving;
    if (!c) { order.textContent = day.came >= day.total ? 'Müşteri kalmadı…' : 'Müşteri bekleniyor…'; return; }
    order.innerHTML = '';
    el('b', null, order, `${c.want} midye`);
    el('span', null, order, ` istiyor · tabağında ${c.got}`);
  }
  function finishCustomer(c, why) {
    const pay = c.got * SELL;
    if (pay) { wallet.add(pay, 'midye'); day.revenue += pay; day.sold += c.got; sfx.coin(.5); }
    if (why === 'angry') day.left++;
    day.done++;
    const lines = why === 'angry' ? ['Çok bekledim, kusura bakma!', 'Ben gidiyorum, akşam oldu.'] : why === 'out' ? ['Bitti mi? Olsun, eline sağlık.'] : ['Eline sağlık usta!', 'Limon tam olmuş, sağ ol.', 'Yarın yine gelirim!', 'Bunlar harika, bereket versin.'];
    toast(`${lines[Math.floor(Math.random() * lines.length)]}  ${pay ? '+' + tl(pay) : ''}`);
    c.st = 'leave'; c.target = P(.9, -c.side * (7 + Math.random() * 2));
    serving = null;
  }

  // --- midye açma oyunu
  function newMussel() {
    knife.seam = .2 + Math.random() * .6;
    knife.wide = .1 - Math.min(.035, (day?.done || 0) * .0012);
    knife.speed = .85 + Math.random() * .3 + Math.min(.5, (day?.done || 0) * .012);
  }
  function press() {
    if (state === 'summary') { if (performance.now() - summaryAt > 900) closeDay(); return; }
    if (state !== 'open' || !serving || serving.st !== 'order' || knife.cool > 0 || knife.show || day.stock <= 0) return;
    const c = serving, off = Math.abs(knife.pos - knife.seam);
    knife.cool = .28;
    if (off <= knife.wide) {
      const perfect = off <= knife.wide * .3;
      const n = Math.min((perfect ? 2 : 1) * PLATE, c.want - c.got, day.stock);
      c.got += n; day.stock -= n;
      knife.show = perfect ? 'perfect' : 'open'; knife.showT = .45; knife.count = n;
      sfx.shell(perfect ? 1 : .8);
    } else {
      day.stock -= 1; day.broken += 1;
      knife.show = 'broken'; knife.showT = .5; knife.shake = .35;
      sfx.crunch();
    }
    updateTray();
    sayOrder();
  }

  let summaryAt = 0;
  function endDay(reason) {
    state = 'summary'; summaryAt = performance.now();
    const trash = Math.max(0, day.stock);
    const cost = day.bought * BUY, net = day.revenue - cost;
    game.hidden = true; summary.hidden = false; summary.innerHTML = '';
    el('small', 'ms-k', summary, reason);
    el('h3', null, summary, net >= 0 ? `Günü kârla kapattın: +${tl(net)}` : `Bugün zarar ettin: −${tl(-net)}`);
    const dl = el('dl', null, summary);
    const row = (k, v) => { el('dt', null, dl, k); el('dd', null, dl, v); };
    row('Gelen müşteri', `${day.done} / ${day.total}${day.left ? ` (${day.left} kişi sıkılıp gitti)` : ''}`);
    row('Alınan midye', `${day.bought} · −${tl(cost)}`);
    row('Satılan midye', `${day.sold} · +${tl(day.revenue)}`);
    row('Kırılan kabuk', String(day.broken));
    row('Çöpe giden', trash ? `${trash} midye (${tl(trash * BUY)} heba oldu)` : 'Hiç — tepsi tertemiz!');
    const b = el('button', 'ms-ok', summary, 'Tezgâhı topla · Boşluk'); b.type = 'button';
    b.addEventListener('click', e => { e.stopPropagation(); closeDay(); });
    if (trash) sfx.lose(.4); else sfx.coin(.7);
  }
  function closeDay() {
    summary.hidden = true; state = 'idle';
    if (stand) { scene.remove(stand.group); stand = null; }
    for (const c of cust) { c.st = 'off'; Object.assign(c.npc, { y: -200, waiting: true }); }
    serving = waiting = null; day = null; stall = null;
  }
  function closeEarly() {
    // Masadaki müşteri o ana kadar yediğini öder.
    if (serving) finishCustomer(serving, serving.got ? 'ok' : 'angry');
    endDay('Tezgâhı erken kapattın');
  }

  // --- giriş: diğer oyunlardan önce dinlenir; tezgâhtayken tüm tuşları bu modül alır.
  window.addEventListener('keydown', e => {
    if (state === 'idle') {
      if (e.code !== 'KeyM' || e.repeat || !isActive() || ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
      openSetup(); e.preventDefault(); e.stopImmediatePropagation(); return;
    }
    const typing = document.activeElement === qIn;
    if (state === 'setup') {
      if (e.code === 'Escape') closeSetup();
      else if (e.code === 'Enter' || e.code === 'NumpadEnter') openStall();
      else if (typing) return;  // kutuya rakam yazılıyor
      else {
        const d = { ArrowRight: 1, ArrowLeft: -1, ArrowUp: 10, ArrowDown: -10, PageUp: 100, PageDown: -100 }[e.code];
        if (d) setQty(qty + d);
      }
    } else if (state === 'open') {
      if (e.code === 'Escape' && !e.repeat) closeEarly();
      else if (e.code === 'Space' && !e.repeat) press();
    } else if (state === 'summary') {
      // Son midyeyi açarken basılan Boşluk özeti hemen kapatmasın.
      if (['Space', 'Enter', 'Escape'].includes(e.code) && !e.repeat && performance.now() - summaryAt > 900) closeDay();
    }
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);

  // --- çizim
  function shellPath(x0, x1, cy, h) {
    ctx.beginPath();
    ctx.moveTo(x0, cy);
    ctx.bezierCurveTo(x0 + 40, cy - h * 1.1, x1 - 60, cy - h * 1.25, x1, cy - h * .2);
    ctx.bezierCurveTo(x1 - 10, cy + h * .9, x0 + 50, cy + h * 1.05, x0, cy);
    ctx.closePath();
  }
  const X0 = 38, X1 = 262, CY = 98, H = 48;
  const seamX = t => X0 + 22 + t * (X1 - X0 - 40);
  const seamY = x => CY - ((x - X0) / (X1 - X0)) * H * .2;
  function drawMussel(shake) {
    ctx.save();
    ctx.translate(shake ? Math.sin(performance.now() * .09) * 6 * shake : 0, 0);
    const g = ctx.createLinearGradient(0, CY - H, 0, CY + H);
    g.addColorStop(0, '#2b3442'); g.addColorStop(.45, '#0f1217'); g.addColorStop(1, '#1d2430');
    shellPath(X0, X1, CY, H); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = '#3d4a5c'; ctx.lineWidth = 2; ctx.stroke();
    // Büyüme halkaları
    ctx.strokeStyle = 'rgba(120,140,170,.18)'; ctx.lineWidth = 1.2;
    for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.ellipse(X0 + 14, CY, i * 46, i * 11, -.08, -.9, .9); ctx.stroke(); }
    // Parlama
    ctx.fillStyle = 'rgba(190,210,240,.16)'; ctx.beginPath(); ctx.ellipse(150, CY - 26, 70, 8, -.06, 0, Math.PI * 2); ctx.fill();
    // Ağız çizgisi ve hedef bölge
    ctx.strokeStyle = '#6b5a3e'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X0 + 6, seamY(X0 + 6)); ctx.lineTo(X1 - 8, seamY(X1 - 8)); ctx.stroke();
    const a = seamX(knife.seam - knife.wide), b = seamX(knife.seam + knife.wide), p = seamX(knife.seam - knife.wide * .3), q = seamX(knife.seam + knife.wide * .3);
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(255,214,102,.85)'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(a, seamY(a)); ctx.lineTo(b, seamY(b)); ctx.stroke();
    ctx.strokeStyle = '#fff4c2'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(p, seamY(p)); ctx.lineTo(q, seamY(q)); ctx.stroke();
    ctx.lineCap = 'butt';
    ctx.restore();
  }
  function drawOpen(perfect) {
    // İki kabuk açılmış, ortada turuncu pilav, kuş üzümü ve limon.
    ctx.save();
    ctx.fillStyle = '#121519'; shellPath(X0, X1, CY - 30, H * .55); ctx.fill();
    const g = ctx.createLinearGradient(0, CY - 20, 0, CY + 50);
    g.addColorStop(0, '#2a3340'); g.addColorStop(1, '#10141a');
    ctx.fillStyle = g; shellPath(X0, X1, CY + 18, H * .8); ctx.fill();
    ctx.fillStyle = '#c9cbd3'; shellPath(X0 + 10, X1 - 12, CY + 14, H * .62); ctx.fill();
    ctx.fillStyle = '#e08b3a'; shellPath(X0 + 22, X1 - 26, CY + 12, H * .48); ctx.fill();
    for (let i = 0; i < 26; i++) { const x = X0 + 40 + ((i * 47) % 170), y = CY + 2 + ((i * 29) % 22); ctx.fillStyle = i % 5 ? '#f3b062' : '#3a1d20'; ctx.fillRect(x, y, 4, 2.5); }
    ctx.fillStyle = '#f2d33a'; ctx.beginPath(); ctx.moveTo(X1 - 30, CY + 30); ctx.arc(X1 - 30, CY + 30, 24, Math.PI * 1.05, Math.PI * 1.6); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.fillStyle = perfect ? '#fff1a8' : '#e9f6e2'; ctx.font = 'bold 18px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(perfect ? `Ustaca! +${knife.count}` : `+${knife.count}`, 150, 28);
  }
  function drawBroken() {
    drawMussel(knife.shake);
    ctx.strokeStyle = '#d7dde6'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(120, 60); ctx.lineTo(140, 90); ctx.lineTo(128, 108); ctx.lineTo(150, 130); ctx.moveTo(140, 90); ctx.lineTo(170, 82); ctx.stroke();
    ctx.fillStyle = '#ff9a84'; ctx.font = 'bold 18px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('Kabuk kırıldı! −1', 150, 28);
  }
  function drawKnife() {
    const x = seamX(knife.pos), y = seamY(x);
    ctx.save(); ctx.translate(x, y - 6);
    ctx.fillStyle = '#e6eaee'; ctx.strokeStyle = '#7d8790'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-7, -34); ctx.lineTo(6, -34); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#6b3f22'; ctx.fillRect(-6, -62, 11, 28);
    ctx.restore();
  }
  function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!serving) { ctx.globalAlpha = .45; drawMussel(0); ctx.globalAlpha = 1; }
    else if (knife.show === 'open' || knife.show === 'perfect') drawOpen(knife.show === 'perfect');
    else if (knife.show === 'broken') drawBroken();
    else { drawMussel(0); drawKnife(); }
    if (day) {
      gTitle.textContent = `Midye tezgâhı · ${day.done + (serving ? 1 : 0)}. müşteri`;
      gStock.textContent = `Tepside ${day.stock} · kasada ${tl(day.revenue)}`;
    }
    if (serving) { patFill.style.width = (100 * Math.max(0, serving.pat / serving.patMax)).toFixed(1) + '%'; patience.classList.toggle('low', serving.pat < serving.patMax * .3); }
    else patFill.style.width = '0%';
  }

  // --- her kare
  function update(dt) {
    if (state === 'idle') {
      // İpucu: sahil bandındayken
      const show = isActive() && !!world.shore && (() => { const p = getPlayer(); const s = world.shore(p.x, p.z); return s.d < 22 && !world.isWater(p.x, p.z); })();
      if (show !== !promptEl.hidden) { promptEl.hidden = !show; }
      return;
    }
    if (state !== 'open') return;
    knife.cool = Math.max(0, knife.cool - dt);
    knife.shake = Math.max(0, knife.shake - dt);
    if (knife.show) { knife.showT -= dt; if (knife.showT <= 0) { knife.show = null; newMussel(); } }
    knife.t += dt * knife.speed;
    knife.pos = .5 - .5 * Math.cos(knife.t * Math.PI);
    // Müşteri akışı: biri tezgâhta, biri sırada.
    if (!waiting) waiting = spawn();
    for (const c of cust) {
      if (c.st === 'in') { if (walk(c, dt)) { c.st = 'queue'; faceSeller(c); } }
      else if (c.st === 'step') { if (walk(c, dt)) { faceSeller(c); startOrder(c); } }
      else if (c.st === 'leave') { if (walk(c, dt)) { c.st = 'off'; c.npc.y = -200; } }
    }
    let stepping = cust.find(c => c.st === 'step');
    if (!serving && !stepping && waiting && waiting.st === 'queue') {
      waiting.st = 'step'; waiting.target = P(0, 0); stepping = waiting; waiting = null;
    }
    if (serving && serving.st === 'order') {
      serving.pat -= dt;
      if (serving.got >= serving.want) finishCustomer(serving, 'ok');
      else if (day.stock <= 0) finishCustomer(serving, 'out');
      else if (serving.pat <= 0) finishCustomer(serving, serving.got ? 'ok' : 'angry');
    }
    if (!serving && !stepping && !waiting && day.stock > 0 && day.came >= day.total && cust.every(c => c.st === 'off' || c.st === 'leave')) endDay('Akşam oldu, müşteri kalmadı');
    else if (day.stock <= 0 && !serving && !knife.show && state === 'open') endDay('Tepside midye kalmadı');
    if (state === 'open') { sayOrder(); render(); }
  }

  return {
    update,
    open() { if (state === 'idle' && isActive()) openSetup(); },
    get busy() { return state !== 'idle'; },
    // Tezgâhı hemen topla (tanıtım videosu için): özet gösterilmez.
    abort() { if (state === 'idle') return; setup.hidden = game.hidden = true; if (state === 'setup') { closeSetup(); return; } closeDay(); },
    get state() { return state; },
    _test: { get day() { return day; }, get knife() { return knife; }, press, openSetup, openStall, setQty, cust }
  };
}
