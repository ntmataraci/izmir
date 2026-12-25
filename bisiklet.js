import * as T from './vendor/three.module.min.js';
import { wallet, tl } from './cuzdan.js';
import { fame } from './olaylar.js';
import { sfx } from './ses.js';
import { motorModel, MOTOR_RENK } from './motor.js';

// Kiralık bisiklet ve elektrikli scooter. Durakların yanındaki istasyonlarda durur;
// yanına gelince C (ya da ekrandaki düğme) ile 10 ₺ ödenir ve binilir, tekrar C ile inilir.
// İnilen yerde araç kalır (istasyonsuz bırakma); yeniden binmek yine 10 ₺.
import { BOSTANLI } from './data/bostanli_osm.js';
export const FEE = 10;
const KINDS = {
  bisiklet: { name: 'Bisiklet', speed: 13, verb: 'Bisiklete bin' },
  scooter: { name: 'Scooter', speed: 15.5, verb: 'Scootera bin' },
  motor: { name: 'Motor', speed: 19, verb: 'Motora bin', fee: 25 },
};
const feeOf = kind => KINDS[kind].fee || FEE;
// İstasyon kurulacak duraklar (route.js kimlikleri)
const STATION_STOPS = ['iskele', 'sahil', 'anayasa', 'insan-haklari', 'bati-iskele', 'gecit', 'meydan', '1705', 'lise',
  'gulbahce', 'yelken-kulubu', 'ucan-yunuslar', 'bostanli-iskele', 'alsancak', 'pasaport', 'cumhuriyet', 'konak'];

const CSS = `
#rent-call{position:fixed;left:max(18px,env(safe-area-inset-left));bottom:max(200px,calc(env(safe-area-inset-bottom) + 200px));z-index:21;
  display:flex;align-items:center;gap:8px;padding:9px 13px;border:0;border-radius:12px;background:#1f3b34;color:#fff;font:600 14px/1.2 system-ui,sans-serif;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.25)}
#rent-call:hover{background:#28503f}
#rent-call kbd{padding:2px 6px;border-radius:5px;background:rgba(255,255,255,.16);font:600 11px/1.2 ui-monospace,monospace}
#rent-call .rent-tag{padding:2px 7px;border-radius:6px;background:#7fd1a6;color:#123;font-weight:800;font-size:11px;letter-spacing:.04em}
#rent-call[hidden]{display:none!important}`;

function bikeModel(color) {
  const g = new T.Group(), wheels = [], steer = new T.Group(), AX = -.42; // steer: gidon ekseniyle dönen parçalar
  steer.position.z = AX; g.add(steer);
  const frame = new T.MeshStandardMaterial({ color, roughness: .45, metalness: .35 });
  const dark = new T.MeshStandardMaterial({ color: 0x1c1d1f, roughness: .7 });
  const steel = new T.MeshStandardMaterial({ color: 0xb9bec2, roughness: .3, metalness: .85 });
  const tyre = new T.TorusGeometry(.33, .035, 8, 24);
  const spokes = new T.CylinderGeometry(.006, .006, .64, 4);
  for (const z of [-.52, .52]) {
    const w = new T.Group(); w.position.set(0, .36, z);
    const t = new T.Mesh(tyre, dark); t.rotation.y = Math.PI / 2; w.add(t);
    for (let k = 0; k < 4; k++) { const s = new T.Mesh(spokes, steel); s.rotation.x = k * Math.PI / 4; w.add(s); }
    (z < 0 ? steer : g).add(w); if (z < 0) w.position.z -= AX; wheels.push(w);
  }
  const tube = (ax, ay, az, bx, by, bz, r = .022, m = frame, to = g) => {
    const a = new T.Vector3(ax, ay, az), b = new T.Vector3(bx, by, bz), len = a.distanceTo(b);
    const mesh = new T.Mesh(new T.CylinderGeometry(r, r, len, 8), m);
    mesh.position.copy(a).add(b).multiplyScalar(.5);
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    to.add(mesh);
  };
  // Kadro: arka göbek, pedal, sele borusu, gidon borusu (ön -z)
  tube(0, .36, .52, 0, .4, 0); tube(0, .4, 0, 0, .86, .12); tube(0, .86, .12, 0, .82, -.38);
  tube(0, .4, 0, 0, .78, -.4); tube(0, .36, .52, 0, .84, .14, .016);
  for (const s of [-1, 1]) { tube(s * .05, .36, -.1, s * .045, .74, -.03, .014, steel, steer); tube(0, 1.06, 0, s * .2, 1.08, .02, .014, steel, steer); tube(s * .2, 1.08, .02, s * .27, 1.07, .1, .014, steel, steer); }
  tube(-.05, .74, -.03, .05, .74, -.03, .016, steel, steer); tube(0, .74, -.03, 0, 1.06, 0, .02, steel, steer);
  const grips = [], feet = [];
  for (const s of [-1, 1]) { const grip = new T.Mesh(new T.CylinderGeometry(.021, .021, .11, 8), dark); grip.rotation.set(Math.PI / 2, 0, -s * .75); grip.position.set(s * .275, 1.07, .12); steer.add(grip); grips.push(grip); }
  const seat = new T.Mesh(new T.BoxGeometry(.13, .05, .26), dark); seat.position.set(0, .92, .16); g.add(seat);
  const basket = new T.Mesh(new T.BoxGeometry(.34, .2, .26), new T.MeshStandardMaterial({ color: 0x2b2d2f, roughness: .6, metalness: .4, wireframe: false }));
  basket.position.set(0, .9, -.24); steer.add(basket);
  const crank = new T.Group(); crank.position.set(0, .4, 0); g.add(crank);
  const ring = new T.Mesh(new T.CylinderGeometry(.09, .09, .02, 14), steel); ring.rotation.z = Math.PI / 2; ring.position.x = .05; crank.add(ring);
  for (const s of [-1, 1]) { // kollar ve pedallar
    tube(s * .07, 0, 0, s * .085, s * .165, 0, .011, steel, crank);
    const pd = new T.Mesh(new T.BoxGeometry(.1, .022, .085), dark); pd.position.set(s * .135, s * .165, 0); crank.add(pd); feet.push(pd);
  }
  const fender = new T.Mesh(new T.TorusGeometry(.36, .02, 4, 12, Math.PI * .7), frame); fender.rotation.y = Math.PI / 2; fender.position.set(0, .36, .52); fender.rotation.x = -.3; g.add(fender);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return { group: g, wheels, radius: .36, steer, crank, grips, feet };
}

function scooterModel(color) {
  const g = new T.Group(), wheels = [], steer = new T.Group(), grips = [], feet = [];
  steer.position.z = -.42; g.add(steer);
  const body = new T.MeshStandardMaterial({ color, roughness: .4, metalness: .3 });
  const dark = new T.MeshStandardMaterial({ color: 0x18191b, roughness: .65 });
  const steel = new T.MeshStandardMaterial({ color: 0x9aa1a6, roughness: .3, metalness: .8 });
  for (const z of [-.42, .42]) {
    const w = new T.Group(); w.position.set(0, .12, z);
    const t = new T.Mesh(new T.CylinderGeometry(.12, .12, .07, 16), dark); t.rotation.z = Math.PI / 2; w.add(t);
    const hub = new T.Mesh(new T.CylinderGeometry(.06, .06, .075, 10), steel); hub.rotation.z = Math.PI / 2; w.add(hub);
    (z < 0 ? steer : g).add(w); if (z < 0) w.position.z = 0; wheels.push(w);
  }
  const deck = new T.Mesh(new T.BoxGeometry(.17, .06, .74), body); deck.position.set(0, .17, .02); g.add(deck);
  const grip = new T.Mesh(new T.BoxGeometry(.16, .012, .6), dark); grip.position.set(0, .205, .04); g.add(grip);
  const stem = new T.Mesh(new T.CylinderGeometry(.028, .028, 1.02, 10), body); stem.position.set(0, .66, 0); stem.rotation.x = .1; steer.add(stem);
  const bar = new T.Mesh(new T.CylinderGeometry(.018, .018, .52, 8), steel); bar.rotation.z = Math.PI / 2; bar.position.set(0, 1.16, .05); steer.add(bar);
  for (const s of [-1, 1]) { const h = new T.Mesh(new T.CylinderGeometry(.024, .024, .1, 8), dark); h.rotation.z = Math.PI / 2; h.position.set(s * .24, 1.16, .05); steer.add(h); grips.push(h); }
  for (const [x, z] of [[-.035, -.14], [.035, .2]]) { const f = new T.Object3D(); f.position.set(x, .21, z); g.add(f); feet.push(f); } // sol ayak önde, sağ ayak arkada
  const lamp = new T.Mesh(new T.CylinderGeometry(.035, .035, .03, 12), new T.MeshStandardMaterial({ color: 0xfff6d8, emissive: 0xfff0c0, emissiveIntensity: .6 }));
  lamp.rotation.x = Math.PI / 2; lamp.position.set(0, 1.05, 0); steer.add(lamp);
  const screen = new T.Mesh(new T.BoxGeometry(.08, .01, .06), new T.MeshStandardMaterial({ color: 0x223344, emissive: 0x3a9bd8, emissiveIntensity: .5 })); screen.position.set(0, 1.18, .05); steer.add(screen);
  const rear = new T.Mesh(new T.BoxGeometry(.1, .03, .2), body); rear.position.set(0, .25, .46); g.add(rear);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return { group: g, wheels, radius: .12, steer, crank: null, grips, feet };
}

// Öteki oyuncuların altındaki araç (coklu.js)
export const aracModeli = (kind, n) => kind === 'motor' ? motorModel(MOTOR_RENK[n % MOTOR_RENK.length]) : kind === 'bisiklet' ? bikeModel([0x2e7d5b, 0xd8d4c8, 0x2c5d8a][n % 3]) : scooterModel([0x1d1f22, 0x3f8f6a, 0xe6e2d6][n % 3]);

function stationSign() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#1f3b34'; x.fillRect(0, 0, 256, 128);
  x.fillStyle = '#7fd1a6'; x.fillRect(0, 0, 256, 10);
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '700 30px Arial'; x.fillText('KİRALIK', 128, 52);
  x.font = '600 19px Arial'; x.fillText('Bisiklet · Scooter · Motor', 128, 84);
  x.fillStyle = '#7fd1a6'; x.font = '800 24px Arial'; x.fillText(FEE + ' ₺ · Motor ' + feeOf('motor') + ' ₺', 128, 114);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
  const g = new T.Group();
  const post = new T.Mesh(new T.CylinderGeometry(.04, .04, 2.2, 8), new T.MeshStandardMaterial({ color: 0x5c6266, metalness: .6, roughness: .4 }));
  post.position.y = 1.1; g.add(post);
  const m = new T.MeshStandardMaterial({ map: t, roughness: .5, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .15 });
  const panel = new T.Mesh(new T.BoxGeometry(.8, .4, .03), [m, m, m, m, m, m]); panel.position.y = 2.1; g.add(panel);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

export function createRentals({ scene, world, stops, getPlayer, isActive, toast, thirdPerson = () => false, setYaw = () => { } }) {
  const style = document.createElement('style'); style.textContent = CSS; document.head.append(style);
  const btn = document.createElement('button'); btn.id = 'rent-call'; btn.type = 'button'; btn.hidden = true;
  document.body.append(btn);

  const vehicles = [];
  const colors = { bisiklet: [0x2e7d5b, 0xd8d4c8, 0x2c5d8a], scooter: [0x1d1f22, 0x3f8f6a, 0xe6e2d6] };
  function spawn(kind, x, z, yaw, n) {
    const m = kind === 'motor' ? motorModel(MOTOR_RENK[n % MOTOR_RENK.length]) : kind === 'bisiklet' ? bikeModel(colors[kind][n % 3]) : scooterModel(colors[kind][n % 3]);
    const v = { kind, ...m, x, z, yaw, lean: 0 };
    v.group.position.set(x, world.heightAt(x, z), z); v.group.rotation.y = yaw;
    scene.add(v.group); vehicles.push(v);
    return v;
  }
  // İstasyon: durağın 4-16 m çevresinde dört aracın da sığdığı yürünebilir bir şerit aranır.
  const stations = [], uzakta = []; // uzakta: sokak istasyonlarının parçaları, yalnız yakınken çizilir
  let motorNo = 0;
  // En yakın taşıt yolu: uzaklık, genişlik ve yola doğru birim yön.
  const batiYol = world.traffic?.batiYol || [], roads = [...(world.traffic?.roads || []), ...batiYol];
  // Bostanlı sokakları: ana yollardan başlayarak birbirinden en az 260 m uzak istasyonlar.
  const yerler = STATION_STOPS.map(id => stops.find(s => s.id === id)).filter(Boolean).map(s => ({ id: s.id, x: s.position[0], z: s.position[2] }));
  const sinif = p => ['primary', 'secondary', 'tertiary'].indexOf(p.k) + 1 || 4;
  const ek = [];
  for (const p of [...batiYol].sort((a, b) => sinif(a) - sinif(b))) for (const [x, z] of p.pts) {
    if (x > -1000 || [...yerler, ...ek].some(q => Math.hypot(q.x - x, q.z - z) < 260)) continue;
    ek.push({ id: 'bostanli-' + ek.length, x, z, ek: true });
  }
  // Tramvay ve İZBAN hattına araç konmaz.
  const rays = (x, z) => BOSTANLI.rails.some(h => (h.p || h).some(([bx, bz], i, p) => {
    const [ax, az] = p[i - 1] || [bx, bz], L = (bx - ax) ** 2 + (bz - az) ** 2 || 1, t = T.MathUtils.clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / L, 0, 1);
    return Math.hypot(ax + (bx - ax) * t - x, az + (bz - az) * t - z) < 3;
  }));
  let yakinYol = [];
  function roadNear(x, z) {
    let b = null;
    for (const p of yakinYol) for (let i = 1; i < p.pts.length; i++) {
      const [ax, az] = p.pts[i - 1], [bx, bz] = p.pts[i];
      if (Math.min(ax, bx) - x > 45 || x - Math.max(ax, bx) > 45 || Math.min(az, bz) - z > 45 || z - Math.max(az, bz) > 45) continue;
      const L = (bx - ax) ** 2 + (bz - az) ** 2 || 1, t = T.MathUtils.clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / L, 0, 1);
      const nx = ax + (bx - ax) * t - x, nz = az + (bz - az) * t - z, d = Math.hypot(nx, nz);
      if (!b || d - p.w / 2 < b.d - b.w / 2) b = { d, w: p.w, nx: nx / (d || 1), nz: nz / (d || 1) };
    }
    return b;
  }
  let n = 0;
  for (const { id, x: sx, z: sz, ek: sokakta } of [...yerler, ...ek]) {
    yakinYol = roads.filter(p => p.pts.some(([a, b], i) => { const [c, d] = p.pts[i - 1] || [a, b]; return Math.min(a, c) < sx + 110 && Math.max(a, c) > sx - 110 && Math.min(b, d) < sz + 110 && Math.max(b, d) > sz - 110; }));
    let found = null;
    for (let r = 4; r <= (sokakta ? 34 : 16) && !found; r += 2) for (let k = 0; k < 16 && !found; k++) {
      const a = k / 16 * Math.PI * 2 + r, x = sx + Math.cos(a) * r, z = sz + Math.sin(a) * r;
      const dx = Math.cos(a + Math.PI / 2), dz = Math.sin(a + Math.PI / 2); // şerit yönü
      let ok = true;
      for (let j = -1; j <= 5 && ok; j++) for (const s of [-1.2, 1.2]) if (!world.canWalk(x + dx * j * 1.1 + Math.cos(a) * s, z + dz * j * 1.1 + Math.sin(a) * s)) { ok = false; break; }
      // Sokak istasyonunda araçlar asfaltta değil kaldırımda ya da boş alanda durur.
      if (ok && sokakta) for (let j = 0; j <= 4 && ok; j++) { const y = roadNear(x + dx * j * 1.1, z + dz * j * 1.1); if (y && y.d < y.w / 2 + .5 || rays(x + dx * j * 1.1, z + dz * j * 1.1)) ok = false; }
      if (ok) found = { x, z, dx, dz, a };
    }
    if (!found) continue;
    // Araçlar şeride dik, yan yana; burunları duraktan dışarı bakar.
    const { x, z, dx, dz, a } = found, yaw = Math.atan2(-Math.cos(a), -Math.sin(a));
    const sign = stationSign(); sign.position.set(x, world.heightAt(x, z), z); sign.rotation.y = yaw; scene.add(sign);
    const ilk = vehicles.length;
    (sokakta ? ['bisiklet', 'scooter'] : ['bisiklet', 'bisiklet', 'scooter', 'scooter']).forEach((kind, j) => {
      const px = x + dx * (j + 1) * 1.1, pz = z + dz * (j + 1) * 1.1;
      spawn(kind, px, pz, yaw, n++);
    });
    stations.push({ id, x, z });
    // İki motor: istasyona yakın bir taşıt yolunun kenarında, burnu yola dönük.
    let best = null;
    for (let r = 5; r <= 40; r += 1.5) for (let k = 0; k < 24; k++) {
      const a = k / 24 * Math.PI * 2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, road = roadNear(px, pz);
      const score = r * .25 + (road ? Math.abs(road.d - road.w / 2 - 1.5) * 1.6 : 20);
      if (best && score >= best.score || road && road.d < road.w / 2 + 1.1) continue;
      const ry = road ? Math.atan2(-road.nx, -road.nz) : yaw, ux = Math.cos(ry), uz = -Math.sin(ry);
      if (vehicles.some(v => Math.hypot(v.x - px, v.z - pz) < 2.6)) continue;
      let ok = true;
      for (const u of [-.6, .4, 1.4, 2]) for (const f of [-1.2, 0, 1.2]) if (!world.canWalk(px + ux * u + Math.sin(ry) * f, pz + uz * u + Math.cos(ry) * f)) ok = false;
      if (ok && x < -700 && [0, 1.35].some(u => rays(px + ux * u, pz + uz * u))) ok = false;
      if (ok) best = { score, px, pz, ry, ux, uz };
    }
    if (best) for (let j = 0; j < 2; j++) spawn('motor', best.px + best.ux * j * 1.35, best.pz + best.uz * j * 1.35, best.ry, motorNo++);
    if (sokakta) { sign.visible = false; uzakta.push(sign); for (const v of vehicles.slice(ilk)) { v.group.visible = false; uzakta.push(v.group); } }
  }

  let ride = null, near = null, last = null;
  // anim: binme ve inme canlandırması. vel: -.25…1 arası hız oranı (pedal/gaz ile artar, bırakınca süzülür).
  let anim = null, vel = 0, pedal = 0, accel = 0, steerNow = 0, crankA = 0, push = 0, pushPh = 0, seat = 0;
  const ease = x => x * x * (3 - 2 * x), wrap = x => Math.atan2(Math.sin(x), Math.cos(x));
  // ---------------------------------------------------------------- Sahil Zaman Parkuru (İskele -> Bostanlı)
  const CHECKPOINTS = [
    [-20, 40], [-95, 138], [-320, 310], [-610, 485],
    [-830, 622], [-1150, 520], [-1418, 449], [-2000, 318]
  ];
  const RECORD_KEY = 'karsiyaka-bisiklet-rekor-v1';
  let bestTime = 0;
  try { bestTime = Number(localStorage.getItem(RECORD_KEY)) || 0; } catch { }

  const gateGroup = new T.Group();
  const gateMat = new T.MeshBasicMaterial({ color: 0x5be38c, transparent: true, opacity: .6, side: T.DoubleSide });
  const gateRing = new T.Mesh(new T.TorusGeometry(3.2, .14, 8, 28), gateMat);
  gateRing.position.y = 2.6;
  const gateBeam = new T.Mesh(new T.CylinderGeometry(3.1, 3.1, 8, 24, 1, true), new T.MeshBasicMaterial({ color: 0x7fd1a6, transparent: true, opacity: .16, side: T.DoubleSide, depthWrite: false }));
  gateBeam.position.y = 4;
  gateGroup.add(gateRing, gateBeam);
  gateGroup.visible = false;
  scene.add(gateGroup);

  const raceHud = document.createElement('div');
  raceHud.style.cssText = 'position:fixed;left:50%;top:76px;transform:translateX(-50%);z-index:22;padding:8px 16px;border-radius:14px;background:rgba(20,44,34,.9);color:#f5f3e6;font:600 13px system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.35);display:flex;gap:12px;align-items:center';
  raceHud.hidden = true;
  document.body.append(raceHud);

  const raceStartBtn = document.createElement('button');
  raceStartBtn.type = 'button';
  raceStartBtn.style.cssText = 'position:fixed;left:50%;bottom:132px;transform:translateX(-50%);z-index:21;padding:8px 14px;border:0;border-radius:99px;background:#1f3b34;color:#fff;font:600 13px system-ui,sans-serif;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.25)';
  raceStartBtn.textContent = '🏁 Sahil Zaman Yarışı Başlat (G)';
  raceStartBtn.hidden = true;
  document.body.append(raceStartBtn);

  let race = null; // { idx, t, hits }
  function startRace() {
    if (!ride || race || ride.kind === 'motor') return;
    race = { idx: 0, t: 0, hits: 0 };
    const [gx, gz] = CHECKPOINTS[0];
    gateGroup.position.set(gx, world.heightAt(gx, gz), gz);
    gateGroup.visible = true;
    raceStartBtn.hidden = true;
    raceHud.hidden = false;
    sfx.snap?.(.4);
    toast('🏁 Sahil Zaman Yarışı başladı! Yeşil kapılardan geç!');
  }
  function stopRace(msg) {
    if (!race) return;
    race = null;
    gateGroup.visible = false;
    raceHud.hidden = true;
    if (msg) toast(msg);
  }
  raceStartBtn.onclick = startRace;
  function mount(v) {
    const k = KINDS[v.kind];
    const fee = feeOf(v.kind);
    if (!wallet.spend(fee, k.name + ' kiralama')) { toast(k.name + ' için bakiye yetersiz (' + tl(fee) + ').'); return; }
    ride = v; last = null; vel = pedal = accel = steerNow = push = pushPh = seat = 0;
    // Önce aracın soluna yürünür, sonra bacak atılıp binilir.
    const p = getPlayer(), sx = v.x - Math.cos(v.yaw) * .52, sz = v.z + Math.sin(v.yaw) * .52;
    anim = { in: true, t: 0, walk: T.MathUtils.clamp(Math.hypot(sx - p.x, sz - p.z) / 3.2, .2, .7), dur: v.kind === 'scooter' ? .6 : .95, from: [p.x, p.z], side: [sx, sz], yaw0: null };
    toast(k.name + ' kiralandı · ' + tl(fee) + '. İnmek için C.' + (v.kind === 'motor' ? ' Korna: Boşluk.' : ''));
  }
  function dismount() {
    if (!ride || anim) return;
    const p = getPlayer(), y = ride.yaw, sx = p.x - Math.cos(y) * .6, sz = p.z + Math.sin(y) * .6;
    vel = pedal = 0;
    if (!world.canWalk(sx, sz)) { leave(); return; } // solu kapalı: canlandırmasız in
    if (race) stopRace('Araçtan indin, zaman yarışı iptal edildi.');
    anim = { in: false, t: 0, walk: 0, dur: ride.kind === 'scooter' ? .5 : .8, from: [p.x, p.z], side: [sx, sz] };
  }
  function leave(stay = false) {
    if (!ride) return;
    if (race) stopRace('Araçtan indin, zaman yarışı iptal edildi.');
    raceStartBtn.hidden = true;
    const v = ride, p = getPlayer();
    ride = null; anim = null; seat = 0; v.steer.rotation.y = 0;
    if (stay) { v.lean = 0; v.group.rotation.set(0, v.yaw, 0); toast(KINDS[v.kind].name + ' bırakıldı.'); return; }
    // Aracı oyuncunun sağına bırak (yürünebilir değilse olduğu yerde).
    const yaw = v.yaw, rx = Math.cos(yaw) * .7, rz = -Math.sin(yaw) * .7;
    const x = world.canWalk(p.x + rx, p.z + rz) ? p.x + rx : p.x, z = world.canWalk(p.x + rx, p.z + rz) ? p.z + rz : p.z;
    v.x = x; v.z = z; v.lean = 0;
    v.group.position.set(x, world.heightAt(x, z), z); v.group.rotation.set(0, yaw, 0);
    toast(KINDS[v.kind].name + ' bırakıldı.');
  }
  function toggle() {
    if (ride) { dismount(); return; }
    if (near && isActive()) mount(near);
  }
  btn.onclick = toggle;
  window.addEventListener('keydown', e => {
    if (race && e.code === 'Escape' && !e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); stopRace('Zaman yarışı iptal edildi.'); return; }
    if (ride && ride.kind !== 'motor' && !race && e.code === 'KeyG' && !e.repeat && isActive()) { e.preventDefault(); e.stopImmediatePropagation(); startRace(); return; }
    if (ride && e.code === 'Space' && !e.repeat && isActive()) { e.preventDefault(); e.stopImmediatePropagation(); if (ride.kind === 'motor') sfx.horn?.(); else sfx.bell?.(); return; }
    if (e.code !== 'KeyC' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (!ride && !(near && isActive())) return;
    e.preventDefault(); toggle();
  });

  function update(dt, yaw) {
    const p = getPlayer();
    for (const g of uzakta) g.visible = (g.position.x - p.x) ** 2 + (g.position.z - p.z) ** 2 < 25600;
    if (ride) {
      const v = ride;
      // Taksi, vapur ya da durağa ışınlanma: araç son konumunda kalır.
      if (last && Math.hypot(p.x - last[0], p.z - last[1]) > 25) {
        const [lx, lz] = last; ride = null; anim = null; seat = 0; v.steer.rotation.y = 0;
        v.x = lx; v.z = lz; v.group.position.set(lx, world.heightAt(lx, lz), lz); v.group.rotation.set(0, v.yaw, 0);
        toast(KINDS[v.kind].name + ' bırakıldı.');
      }

      if (ride && anim) {
        const A = anim; A.t += dt; A.yaw0 ??= yaw;
        if (A.in && A.t < A.walk) {
          const u = A.t / A.walk; p.x = T.MathUtils.lerp(A.from[0], A.side[0], u); p.z = T.MathUtils.lerp(A.from[1], A.side[1], u); setYaw(A.yaw0 + wrap(v.yaw - A.yaw0) * ease(u));
        } else {
          const u = Math.min(1, (A.t - A.walk) / A.dur), k = A.in ? u : 1 - u, on = A.in ? [v.x, v.z] : A.from; seat = k;
          if (A.in) setYaw(v.yaw);
          p.x = T.MathUtils.lerp(A.side[0], on[0], ease(k)); p.z = T.MathUtils.lerp(A.side[1], on[1], ease(k));
          v.lean = -Math.sin(Math.PI * k) * .09; v.group.rotation.set(0, v.yaw, 0); v.group.rotateZ(-v.lean); // ağırlık binince araç hafifçe yatar
          if (u >= 1) { anim = null; if (A.in) { v.lean = 0; sfx.snap?.(.15); } else leave(true); }
        }
        last = [p.x, p.z];
      } else if (ride) {
        const moved = last ? Math.hypot(p.x - last[0], p.z - last[1]) : 0;
        const turn = Math.atan2(Math.sin(yaw - v.yaw), Math.cos(yaw - v.yaw));
        v.yaw = yaw; seat = 1;
        const sp = moved / Math.max(dt, 1e-3);
        v.lean += (T.MathUtils.clamp(-turn / Math.max(dt, 1e-3) * .05 * Math.min(1, sp / 8), v.kind === 'motor' ? -.5 : -.35, v.kind === 'motor' ? .5 : .35) - v.lean) * Math.min(1, dt * 6);
        // Araç oyuncunun biraz önünde: gidon, aşağı bakınca görünür.
        const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
        // 3. şahısta sele karakterin altına gelir; 1. şahısta gidon görünsün diye öne alınır.
        const off = thirdPerson() ? 0 : .25;
        v.x = p.x + fx * off; v.z = p.z + fz * off;
        v.group.position.set(v.x, world.heightAt(v.x, v.z), v.z);
        v.group.rotation.set(0, yaw, 0); v.group.rotateZ(v.lean);
        const go = last && (p.x - last[0]) * fx + (p.z - last[1]) * fz < 0 ? -moved : moved;
        for (const w of v.wheels) w.rotation.x -= go / v.radius;
        // Duvara dayanınca hız düşer.
        if (Math.abs(vel) > .2 && sp < Math.abs(vel) * KINDS[v.kind].speed * .3) vel *= Math.max(0, 1 - dt * 7);
        const damp = Math.min(1, dt * 7), rate = turn / Math.max(dt, 1e-3);
        steerNow += (T.MathUtils.clamp(rate * .28 / (1 + sp * .12), -.5, .5) - steerNow) * damp; v.steer.rotation.y = steerNow;
        accel += (T.MathUtils.clamp((pedal - vel) * 1.4, -1, 1) - accel) * damp;
        // Pedal yalnız basılınca döner; bırakınca ayaklar durur, araç süzülür.
        if (v.crank) { if (pedal > .05) crankA += dt * (3.5 + 6.5 * Math.max(0, vel)); else if (go < 0) crankA -= dt * 3; v.crank.rotation.x = -crankA; }
        push += ((v.kind === 'scooter' && pedal > .05 && vel < .9 ? 1 : 0) - push) * Math.min(1, dt * 9); pushPh = push > .02 ? pushPh + dt / .62 : 0;
        last = [p.x, p.z];
      }
      btn.innerHTML = `<span class="rent-tag">${KINDS[v.kind].name.toLocaleUpperCase('tr')}</span> İn <kbd>C</kbd>`;
      btn.hidden = false;
      raceStartBtn.hidden = !!race || !isActive() || v.kind === 'motor';
      if (race) {
        race.t += dt;
        const [gx, gz] = CHECKPOINTS[race.idx];
        gateGroup.rotation.y += dt * 1.4;
        if (Math.hypot(p.x - gx, p.z - gz) < 6.5) {
          sfx.coin?.(.3);
          race.idx++;
          if (race.idx >= CHECKPOINTS.length) {
            const total = race.t, clean = race.hits === 0;
            const isRec = !bestTime || total < bestTime;
            if (isRec) { bestTime = total; try { localStorage.setItem(RECORD_KEY, String(bestTime)); } catch { } }
            const money = 250 + (clean ? 150 : 0) + (isRec ? 100 : 0);
            const fPts = 80 + (clean ? 40 : 0);
            wallet.add(money, 'Sahil Zaman Yarışı');
            fame.add(fPts, 'Sahil Zaman Yarışı');
            sfx.coin?.(.6);
            stopRace(`🏁 Parkur bitti! Süre: ${total.toFixed(1)} sn${isRec ? ' (YENİ REKOR!)' : ''}${clean ? ' · Temiz Sürüş!' : ''} (+${tl(money)}, +${fPts} Ün)`);
          } else {
            const [nx, nz] = CHECKPOINTS[race.idx];
            gateGroup.position.set(nx, world.heightAt(nx, nz), nz);
            toast(`Kapı ${race.idx} / ${CHECKPOINTS.length} geçildi!`);
          }
        }
        if (race) {
          const [cx, cz] = CHECKPOINTS[race.idx];
          const distM = Math.round(Math.hypot(cx - p.x, cz - p.z));
          raceHud.textContent = `🏁 ${race.t.toFixed(1)} sn · Kapı ${race.idx + 1}/${CHECKPOINTS.length} (${distM} m) · Çarpma: ${race.hits}` + (bestTime ? ` · Rekor: ${bestTime.toFixed(1)} sn` : '');
        }
      }
      return;
    }
    raceStartBtn.hidden = true;
    if (race) stopRace();
    near = null;
    if (isActive()) {
      let best = 2.4;
      for (const v of vehicles) { const d = Math.hypot(v.x - p.x, v.z - p.z); if (d < best) { best = d; near = v; } }
    }
    if (near) {
      const k = KINDS[near.kind];
      btn.innerHTML = `<span class="rent-tag">${tl(feeOf(near.kind))}</span> ${k.verb} <kbd>C</kbd>`;
      btn.disabled = !wallet.can(feeOf(near.kind));
    }
    btn.hidden = !near;
  }

  return {
    update, toggle,
    // Girdi → sürüş: W/S hız, A/D direksiyon. Dönen: { f: yön, k: hız oranı, turn: bu karedeki dönüş (radyan) }
    drive(dt, f, r) {
      pedal = f > .03 ? Math.min(1, f) : f < -.03 ? -.25 : 0;
      const motor = ride?.kind === 'motor', up = motor ? 3 : ride?.kind === 'scooter' ? 1.9 : 1.5, rate = pedal > vel ? 1 / up : pedal < 0 && vel > 0 ? 2.2 : .75;
      vel += T.MathUtils.clamp(pedal - vel, -rate * dt, rate * dt); if (!pedal && Math.abs(vel) < .02) vel = 0;
      return { f: Math.sign(vel), k: Math.abs(vel), turn: T.MathUtils.clamp(r, -1, 1) * dt * (.55 + 1.05 * Math.min(1, Math.abs(vel) * 1.6)) * (motor ? 1 - .4 * Math.max(0, vel) : 1) };
    },
    get mounting() { return !!anim; },
    get vel() { return ride && !anim ? vel : 0; },
    // Karakterin sürüş pozu için o anki durum (surus.js)
    get rider() { return ride ? { v: ride, k: seat, vel: Math.max(0, vel), accel, steer: steerNow, crank: crankA, push, pushPh } : null; },
    get riding() { return !!ride; },
    get speed() { return ride ? KINDS[ride.kind].speed : null; },
    get kind() { return ride?.kind || null; },
    recordCollision() { if (race) race.hits++; },
    stations, vehicles,
  };
}
