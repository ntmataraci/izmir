import * as T from './vendor/three.module.min.js';
import { wallet, tl } from './cuzdan.js';
import { sfx } from './ses.js';

// Kıyıda balık tutma.
//  O        : kıyıdayken oltayı at (olta yere çapraz dayanır, gezebilirsin)
//  Boşluk   : oltanın yanında: balık varsa çekmeye başla, yoksa oltayı topla
//  Çekerken : Boşluk ya da fare basılı = yeşil bölgeyi yükselt. Balığı bölgede tut.
//             Balık bölgedeyken ilerleme dolar; dışındayken boşalır -> "Balık kaçtı".
//             Balık dışındayken çekmeye devam edersen misina gerilir -> "İp koptu".
// Balık oltaya gelince zil çalar ve sen gelene kadar bekler.
//  K        : kovadaki balıkları sat (ya da kovadaki Sat düğmesi)

// Balıkçının alış fiyatı, tane başına.
export const PRICE = { istavrit: 50, mirmir: 75, karagoz: 90, cipura: 100, levrek: 200, kalamar: 220, sinarit: 350 };

export const FISH = {
  istavrit: { name: 'İstavrit', chance: .36, len: [14, 26], kg: l => .0095 * l ** 3 / 1000, zone: 92, speed: 1.25, jump: .55, calm: .7, gain: .42, loss: .22, strain: .38,
    line: 'Küçük ama kıpır kıpır!' },
  mirmir: { name: 'Mırmır', chance: .20, len: [16, 28], kg: l => .012 * l ** 3 / 1000, zone: 82, speed: 1.15, jump: .6, calm: .65, gain: .40, loss: .23, strain: .42,
    line: 'Çizgili mırmır, kumluk sever.' },
  karagoz: { name: 'Karagöz', chance: .16, len: [18, 34], kg: l => .017 * l ** 3 / 1000, zone: 74, speed: 1.2, jump: .7, calm: .55, gain: .35, loss: .25, strain: .48,
    line: 'Taşlık dibin kralı!' },
  cipura: { name: 'Çipura', chance: .18, len: [20, 38], kg: l => .016 * l ** 3 / 1000, zone: 76, speed: 1, jump: .75, calm: .55, gain: .34, loss: .26, strain: .5,
    line: 'Yanlara kaçıyor, dikkat!' },
  levrek: { name: 'Levrek', chance: .10, len: [30, 60], kg: l => .0105 * l ** 3 / 1000, zone: 62, speed: 1.45, jump: 1, calm: .35, gain: .28, loss: .3, strain: .62,
    line: 'Ağır! Sert silkeliyor!' },
  kalamar: { name: 'Gece Kalamarı', chance: 0, len: [22, 42], kg: l => .008 * l ** 3 / 1000, zone: 70, speed: 1.3, jump: .85, calm: .5, gain: .33, loss: .26, strain: .46,
    line: 'Mavi saatte ışığa geldi!' },
  sinarit: { name: 'Sinarit', chance: 0, len: [35, 72], kg: l => .013 * l ** 3 / 1000, zone: 56, speed: 1.55, jump: 1.05, calm: .3, gain: .26, loss: .32, strain: .65,
    line: 'Açık suyun nadir avı! Sıkı tut!' }
};

// Balık çizimleri: istavrit mavi-yeşil sırt ve yan çizgi, çipura derin gövde ve
// gözler arasında altın bant, levrek uzun gövde ve dikenli sırt yüzgeci.
export function drawFish(g, kind, x, y, L, flip = false, silhouette = false) {
  g.save(); g.translate(x, y); if (flip) g.scale(-1, 1);
  const H = kind === 'cipura' ? L * .42 : kind === 'levrek' ? L * .27 : L * .24;
  const body = new Path2D();
  body.moveTo(-L * .5, 0);
  body.bezierCurveTo(-L * .35, -H * .75, L * .15, -H * .62, L * .36, -H * .12);
  body.lineTo(L * .5, -H * .5); body.lineTo(L * .44, 0); body.lineTo(L * .5, H * .5); body.lineTo(L * .36, H * .12);
  body.bezierCurveTo(L * .15, H * .62, -L * .35, H * .7, -L * .5, 0);
  if (silhouette) { g.fillStyle = 'rgba(30,45,55,.85)'; g.fill(body); g.restore(); return; }
  const grad = g.createLinearGradient(0, -H, 0, H);
  const back = { istavrit: '#2f6f7a', mirmir: '#8c8a7a', karagoz: '#68747c', cipura: '#7f8d96', levrek: '#5d6b74', kalamar: '#b85a6a', sinarit: '#a84e58' }[kind] || '#5d6b74';
  grad.addColorStop(0, back); grad.addColorStop(.55, '#d9e1e4'); grad.addColorStop(1, '#f4f6f4');
  g.fillStyle = grad; g.fill(body);
  g.strokeStyle = 'rgba(20,30,35,.55)'; g.lineWidth = Math.max(1, L * .02); g.stroke(body);
  // Sırt yüzgeci.
  g.beginPath();
  if (kind === 'levrek' || kind === 'sinarit') { for (let i = 0; i < 6; i++) { g.moveTo(-L * .18 + i * L * .05, -H * .5); g.lineTo(-L * .15 + i * L * .05, -H * .85); } }
  else { g.moveTo(-L * .2, -H * .5); g.quadraticCurveTo(-L * .05, -H * .95, L * .12, -H * .45); }
  g.stroke();
  if (kind === 'istavrit') { g.beginPath(); g.moveTo(-L * .3, -H * .05); g.quadraticCurveTo(0, -H * .3, L * .36, 0); g.strokeStyle = '#1d3b40'; g.stroke(); }
  if (kind === 'mirmir') { g.strokeStyle = 'rgba(60,55,45,.55)'; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * L * .1, -H * .45); g.lineTo(i * L * .1, H * .35); g.stroke(); } }
  if (kind === 'karagoz') { g.fillStyle = '#1f2428'; g.beginPath(); g.arc(L * .28, 0, L * .05, 0, 7); g.fill(); }
  if (kind === 'cipura') { g.fillStyle = '#d9a72c'; g.fillRect(-L * .4, -H * .3, L * .05, H * .22); }
  if (kind === 'kalamar') { g.strokeStyle = '#9c3a4a'; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(L * .45, i * H * .15); g.lineTo(L * .64, i * H * .25); g.stroke(); } }
  // Göz.
  g.fillStyle = '#fff'; g.beginPath(); g.arc(-L * .36, -H * .12, L * .045, 0, 7); g.fill();
  g.fillStyle = '#111'; g.beginPath(); g.arc(-L * .365, -H * .12, L * .024, 0, 7); g.fill();
  g.restore();
}

function el(tag, cls, parent, text) {
  const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; parent?.appendChild(e); return e;
}

export function offshoreCatch(random=Math.random, hot=false){
  const r=random();
  const kind=r<(hot?.30:.15)?'sinarit':r<.65?'cipura':'levrek';
  const len=kind==='sinarit'?42+Math.round(random()*30):kind==='cipura'?40+Math.round(random()*25):61+Math.round(random()*29);
  return {kind,len,deep:true};
}
export const saleValue=b=>PRICE[b.kind]+(b.deep?Math.round(b.kg*12)*10:0);

const LOG_KEY='karsiyaka-balik-defter-v1';
const GEAR_KEY='karsiyaka-balik-ekipman-v1';

export function createFishing({ getBoat=()=>null, scene, camera, world, getPlayer, toast, isActive, quick = false, onCatch = () => {}, isNight = () => false }) {
  const ui = el('div', 'fish-ui', document.body);
  const prompt = el('div', 'fish-prompt', ui); prompt.hidden = true;
  const alarm = el('div', 'fish-alarm', ui); alarm.hidden = true;
  const bucketEl = el('div', 'fish-bucket', ui); bucketEl.hidden = true;
  const game = el('div', 'fish-game', ui); game.hidden = true;
  const title = el('div', 'fish-title', game);
  const canvas = el('canvas', null, game); canvas.width = 200; canvas.height = 380;
  const hint = el('div', 'fish-hint', game);
  const g = canvas.getContext('2d');
  const bucket = [];
  let fishLog = {};
  try { fishLog = JSON.parse(localStorage.getItem(LOG_KEY) || '{}') || {}; } catch { }
  let gear = { line: false, bucket: false, finder: false };
  try { gear = { ...gear, ...JSON.parse(localStorage.getItem(GEAR_KEY) || '{}') }; } catch { }
  const saveLog = () => { try { localStorage.setItem(LOG_KEY, JSON.stringify(fishLog)); } catch { } };
  const saveGear = () => { try { localStorage.setItem(GEAR_KEY, JSON.stringify(gear)); } catch { } };

  // ---- olta, çatal, misina, şamandıra, zil
  const rod = new T.Group(); rod.visible = false; scene.add(rod);
  const mat = c => new T.MeshStandardMaterial({ color: c, roughness: .5 });
  const ROD = 3.3;
  const shaft = new T.Mesh(new T.CylinderGeometry(.004, .013, ROD, 8).translate(0, ROD / 2, 0), mat(0x1d2b33));
  const grip = new T.Mesh(new T.CylinderGeometry(.019, .017, .42, 10).translate(0, .25, 0), mat(0x9b7650));
  const reel = new T.Mesh(new T.CylinderGeometry(.035, .035, .03, 14).rotateZ(Math.PI / 2).translate(.045, .55, 0), mat(0x8a8f92));
  const bell = new T.Mesh(new T.SphereGeometry(.024, 10, 8).translate(0, ROD - .05, .02), new T.MeshStandardMaterial({ color: 0xd8b04a, metalness: .8, roughness: .3 }));
  const pole = new T.Group(); pole.add(shaft, grip, reel, bell); rod.add(pole);
  const fork = new T.Group();
  const stick = new T.Mesh(new T.CylinderGeometry(.012, .014, .7, 6).translate(0, .35, 0), mat(0x6b4a2c));
  const prongA = new T.Mesh(new T.CylinderGeometry(.008, .008, .16, 5).translate(0, .08, 0), mat(0x6b4a2c));
  const prongB = prongA.clone(); prongA.position.y = prongB.position.y = .68; prongA.rotation.z = .5; prongB.rotation.z = -.5;
  fork.add(stick, prongA, prongB); rod.add(fork);
  const bobber = new T.Group();
  bobber.add(new T.Mesh(new T.SphereGeometry(.075, 10, 8), mat(0xe8352a)));
  bobber.add(new T.Mesh(new T.CylinderGeometry(.012, .012, .12, 6).translate(0, .08, 0), mat(0xf4f1e8)));
  bobber.visible = false; scene.add(bobber);
  const LINE_N = 20;
  const lineGeo = new T.BufferGeometry(); lineGeo.setAttribute('position', new T.BufferAttribute(new Float32Array(LINE_N * 3), 3));
  const line = new T.Line(lineGeo, new T.LineBasicMaterial({ color: 0xe8ecec, transparent: true, opacity: .75 }));
  line.frustumCulled = false; line.visible = false; scene.add(line);

  // ---- ses: üç vuruşluk pirinç zil
  let audio = null;
  function ring(volume) {
    try {
      audio ??= new (window.AudioContext || window.webkitAudioContext)();
      const t0 = audio.currentTime;
      for (let k = 0; k < 3; k++) for (const [f, a] of [[1760, .5], [2637, .25], [4186, .1]]) {
        const o = audio.createOscillator(), v = audio.createGain();
        o.frequency.value = f + k * 3; o.type = 'sine';
        v.gain.setValueAtTime(0, t0 + k * .22); v.gain.linearRampToValueAtTime(a * volume, t0 + k * .22 + .005);
        v.gain.exponentialRampToValueAtTime(.0001, t0 + k * .22 + .7);
        o.connect(v).connect(audio.destination); o.start(t0 + k * .22); o.stop(t0 + k * .22 + .75);
      }
    } catch { /* ses yoksa görsel uyarı yeter */ }
  }

  // ---- durum
  let state = 'none'; // none | cast | wait | bite | fight | slack
  let base = new T.Vector3(), dir = new T.Vector3(), tip = new T.Vector3(), target = new T.Vector3(), from = new T.Vector3();
  let timer = 0, castT = 0, ringT = 0, fish = null, time = 0;
  const up = new T.Vector3(0, 1, 0);

  function placeRod(p, sea) {
    dir.set(sea.x - p.x, 0, sea.z - p.z);
    if (dir.lengthSq() < .01) camera.getWorldDirection(dir).setY(0);
    dir.normalize();
    const boat=getBoat(),reach=boat?.reach??.35;
    base.set(p.x+dir.x*reach,boat?.reach ? .29 : world.heightAt(p.x,p.z)+.02,p.z+dir.z*reach);
    fork.visible=!boat?.canoe;
    if(boat?.canoe){
      base.y=-.13;base.x-=dir.z*.32;base.z+=dir.x*.32;
    }
    rod.position.copy(base); rod.visible = true;
    rod.rotation.set(0, 0, 0);
    // Olta yere çapraz dayalı: kabzası yerde, gövde 32° ile denize uzanır, çatal ortadan destekler.
    const angle=boat?.canoe ? .29 : .56;
    const rodDir = dir.clone().multiplyScalar(Math.cos(angle)).addScaledVector(up, Math.sin(angle)).normalize();
    pole.quaternion.setFromUnitVectors(up, rodDir);
    fork.position.copy(dir).multiplyScalar(.7 / Math.tan(.56));
    tip.copy(base).addScaledVector(rodDir, ROD);
  }
  function cast(p) {
    const boat=getBoat();
    const s = boat?{x:p.x+boat.dx*boat.reach,z:p.z+boat.dz*boat.reach,d:0}:world.shore(p.x,p.z);
    if (s.d > 4.5) { toast('Olta atmak için deniz kenarına git.'); return; }
    for (const dist of [11, 8, 14, 6]) {
      const dx = s.x - p.x, dz = s.z - p.z, n = Math.hypot(dx, dz) || 1;
      let ux = dx / n, uz = dz / n;
      if (n < .2) { const f = new T.Vector3(); camera.getWorldDirection(f); ux = f.x; uz = f.z; const m = Math.hypot(ux, uz) || 1; ux /= m; uz /= m; }
      const x = s.x + ux * dist, z = s.z + uz * dist;
      if (world.isWater(x, z) && world.isWater(s.x + ux * 2, s.z + uz * 2)) {
        placeRod(p, { x: s.x, z: s.z });
        target.set(x, -.55, z); from.copy(tip);
        state = 'cast'; castT = 0; bobber.visible = line.visible = true;
        sfx.cast();
        timer = quick ? 2.5 : boat?.canoe ? 3 + Math.random()*5 : 7 + Math.random() * 16;
        return;
      }
    }
    toast('Burada su yeterince derin değil, biraz ilerle.');
  }
  function pickFish() {
    if (isNight() && Math.random() < .24) return 'kalamar';
    let r = Math.random();
    for (const [kind, f] of Object.entries(FISH)) { if (f.chance > 0 && (r -= f.chance) <= 0) return kind; }
    return 'istavrit';
  }
  function collect(msg) {
    state = 'none'; rod.visible = bobber.visible = line.visible = false; alarm.hidden = true;
    if (msg) toast(msg);
  }
  function reelIn() { if(getBoat()?.canoe){ collect(); return; } state = 'slack'; bobber.visible = line.visible = false; alarm.hidden = true; }

  // ---- yakalama oyunu
  const graceSeconds = 1.5;
  const F = { pos: .5, vel: 0, goal: .5, goalT: 0, zone: .2, zoneV: 0, progress: .3, strain: 0, hold: false, result: null, resultT: 0, face: 1, reelT: 0 };
  function startFight() {
    F.grace = graceSeconds;
    Object.assign(F, { pos: .5, vel: 0, goal: .4, goalT: 0, zone: .1, zoneV: 0, progress: .3, strain: 0, hold: false, result: null, resultT: 0 });
    state = 'fight'; alarm.hidden = true; game.hidden = false;
    title.textContent = 'Balık oltada!';
    hint.textContent = 'Boşluk ya da fare basılı: yeşil bölge yükselir. Balığı içinde tut.';
  }
  function endFight(result) {
    F.result = result; F.resultT = 0;
    const f = FISH[fish.kind];
    if (result === 'caught') {
      const l = fish.len, kg = f.kg(l);
      bucket.push({ kind: fish.kind, len: l, kg, deep:!!fish.deep });
      const prev = fishLog[fish.kind] || { count: 0, maxLen: 0, maxKg: 0 };
      fishLog[fish.kind] = { count: prev.count + 1, maxLen: Math.max(prev.maxLen, l), maxKg: Math.max(prev.maxKg, kg) };
      saveLog();
      onCatch(fish.kind, !!fish.deep);
      title.textContent = (fish.deep?'İri ':'')+f.name+' tuttun!';
      hint.textContent = `${l} cm · ${kg < 1 ? Math.round(kg * 1000) + ' g' : kg.toFixed(2).replace('.', ',') + ' kg'} — kovaya koydun.`;
      renderBucket();
    } else if (result === 'snap') {
      sfx.snap();
      title.textContent = 'İp koptu!';
      hint.textContent = 'Balık dışarıdayken fazla çektin, misina dayanamadı.';
    } else {
      title.textContent = 'Balık kaçtı!';
      hint.textContent = fish.kind === 'levrek' ? 'Levrek kurnazdır, bir dahaki sefere.' : 'Kaçan balık büyük olur derler…';
    }
  }
  const worth = () => Math.round(bucket.reduce((s, b) => s + saleValue(b), 0) * (gear.bucket ? 1.15 : 1));
  function sellAll() {
    if (!bucket.length) { toast('Kovan boş.'); return; }
    if (state === 'fight') return;
    const n = bucket.length, sum = worth();
    bucket.length = 0;
    wallet.add(sum, 'balık');
    sfx.coin();
    toast(`${n} balık sattın: +${tl(sum)}`);
    renderBucket();
  }

  function renderBucket() {
    bucketEl.hidden = !bucket.length;
    const n = {};
    for (const b of bucket) n[b.kind] = (n[b.kind] || 0) + 1;
    bucketEl.innerHTML = '';
    el('span', 'fish-k', bucketEl, 'Kova');
    el('strong', null, bucketEl, Object.entries(n).map(([k, c]) => `${c} ${FISH[k].name.toLocaleLowerCase('tr')}`).join(' · '));
    const total = bucket.reduce((s, b) => s + b.kg, 0);
    el('span', 'fish-k', bucketEl, `toplam ${total.toFixed(2).replace('.', ',')} kg`);
    const sell = el('button', 'fish-sell', bucketEl, `Sat · ${tl(worth())} (K)`);
    sell.type = 'button';
    sell.addEventListener('click', e => { e.stopPropagation(); sellAll(); sell.blur(); });
  }
  function fightStep(dt) {
    const f = FISH[fish.kind], zoneH = (f.zone * (gear.bucket ? 1.18 : 1)) / 340;
    if (F.result) {
      F.resultT += dt;
      if (F.resultT > 2.6) { game.hidden = true; reelIn(); sfx.reelIn(.7); }
      return;
    }
    // Balık: aralıklarla yeni bir hedef seçer; levrek daha sert, istavrit daha kıpır.
    F.goalT -= dt;
    if (F.goalT <= 0) {
      const jump = (Math.random() - .5) * f.jump;
      F.goal = Math.min(.96, Math.max(.04, F.pos + jump + (Math.random() < .2 ? (Math.random() - .5) * .5 : 0)));
      F.goalT = (Math.random() * .9 + .25) / f.speed * (Math.random() < f.calm ? 1.6 : 1);
    }
    const prev = F.pos;
    F.vel += ((F.goal - F.pos) * 9 * f.speed - F.vel * 4) * dt;
    F.pos = Math.min(.98, Math.max(.02, F.pos + F.vel * dt));
    F.face = F.pos > prev ? 1 : -1;
    // Yeşil bölge: basılıyken yükselir, bırakınca düşer, kenarlarda seker.
    F.zoneV += (F.hold ? 2.6 : -2.1) * dt;
    F.zone += F.zoneV * dt;
    if (F.zone < 0) { F.zone = 0; F.zoneV *= -.35; }
    if (F.zone > 1 - zoneH) { F.zone = 1 - zoneH; F.zoneV *= -.2; }
    const inside = F.pos >= F.zone && F.pos <= F.zone + zoneH;
    // Makara: çevirirken düzenli tıkırtı (misina gerildikçe sıklaşır, incelir);
    // bırakınca balık kaçmaya çalıştıkça fren mandalı vızıldar.
    const rate = F.hold ? 13 + F.strain * 9 : Math.abs(F.vel) > .45 ? Math.abs(F.vel) * 26 : 0;
    if (rate) {
      F.reelT -= dt * rate;
      if (F.reelT <= 0) { F.reelT = Math.max(0, F.reelT + 1); F.hold ? sfx.reel(.5 + F.strain * .45, 1 + F.strain * .4) : sfx.reel(.35, .78); }
    }
    // İlk anda oyuncu kontrollere alışırken yalnızca kazanımlar işlesin.
    const penaltyTime = Math.max(0, dt - F.grace);
    F.grace = Math.max(0, F.grace - dt);
    F.progress += inside ? f.gain * dt : -f.loss * .65 * penaltyTime;
    F.strain = Math.max(0, F.strain + (F.hold && !inside
      ? f.strain * .75 * (gear.line ? .65 : 1) * penaltyTime
      : -.3 * dt));
    if (F.progress >= 1) endFight('caught');
    else if (F.strain >= 1) endFight('snap');
    else if (F.progress <= 0) endFight('lost');
  }
  function drawGame() {
    const W = canvas.width, H = canvas.height, f = FISH[fish.kind];
    const top = 20, barH = 340, bx = 58, bw = 64;
    g.clearRect(0, 0, W, H);
    // Su sütunu.
    const water = g.createLinearGradient(0, top, 0, top + barH);
    water.addColorStop(0, '#4d93a6'); water.addColorStop(1, '#12384a');
    g.fillStyle = water; g.beginPath(); g.roundRect(bx, top, bw, barH, 10); g.fill();
    g.strokeStyle = '#d8c79a'; g.lineWidth = 4; g.stroke();
    // Yeşil yakalama bölgesi (aşağıdan yukarı).
    const zh = f.zone, zy = top + barH - (F.zone * barH) - zh;
    g.fillStyle = 'rgba(120,214,110,.55)'; g.strokeStyle = '#b8f2a0'; g.lineWidth = 2;
    g.beginPath(); g.roundRect(bx + 4, zy, bw - 8, zh, 6); g.fill(); g.stroke();
    // Balık imgesi: yakalanana kadar gölge.
    const fy = top + barH - F.pos * barH;
    drawFish(g, fish.kind, bx + bw / 2 + Math.sin(time * 9) * 3, fy, 46, F.face < 0, !F.result || F.result !== 'caught');
    // İlerleme (sağ) ve misina gerginliği (sol).
    g.fillStyle = '#20302b'; g.fillRect(bx + bw + 14, top, 14, barH); g.fillRect(bx - 28, top, 14, barH);
    const p = Math.max(0, Math.min(1, F.progress)), s = Math.max(0, Math.min(1, F.strain));
    g.fillStyle = p > .66 ? '#7fd36a' : p > .33 ? '#e6c84a' : '#e0703c';
    g.fillRect(bx + bw + 14, top + barH * (1 - p), 14, barH * p);
    g.fillStyle = s > .7 ? '#ff3b2e' : '#c2695a';
    g.fillRect(bx - 28, top + barH * (1 - s), 14, barH * s);
    g.fillStyle = '#f2efe2'; g.font = '10px sans-serif'; g.textAlign = 'center';
    g.fillText('MİSİNA', bx - 21, top - 6); g.fillText('ÇEKİŞ', bx + bw + 21, top - 6);
    if (F.result === 'caught') drawFish(g, fish.kind, W / 2, top + barH / 2, 120, false, false);
  }

  // ---- giriş
  const near = p => rod.visible && (!!getBoat() || Math.hypot(p.x - base.x, p.z - base.z) < 2.6);
  window.addEventListener('keydown', e => {
    if (!isActive() || ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
    const p = getPlayer();
    if (state === 'fight') {
      if (e.code === 'Space') { F.hold = true; e.preventDefault(); e.stopImmediatePropagation(); }
      if (e.code === 'Escape' && !F.result) { endFight('lost'); e.preventDefault(); e.stopImmediatePropagation(); }
      return;
    }
    if (e.code === 'KeyK' && !e.repeat) { sellAll(); e.preventDefault(); return; }
    if (e.code === 'KeyO' && !e.repeat) {
      if (state === 'none') cast(p);
      else if (near(p) && state === 'slack') cast(p);
      else if (!near(p)) toast('Oltan kıyıda bekliyor. Önce yanına gidip topla (Boşluk).');
      e.preventDefault();
    }
    if (e.code === 'Space' && !e.repeat && near(p)) {
      if (state === 'bite') { startFight(); e.preventDefault(); e.stopImmediatePropagation(); }
      else if (state === 'wait' || state === 'slack' || state === 'cast') { if (state !== 'slack') sfx.reelIn(); collect('Oltayı topladın.'); e.preventDefault(); e.stopImmediatePropagation(); }
    }
  }, true);
  window.addEventListener('keyup', e => { if (e.code === 'Space') F.hold = false; }, true);
  game.addEventListener('pointerdown', e => { F.hold = true; e.preventDefault(); e.stopPropagation(); });
  window.addEventListener('pointerup', () => { F.hold = false; });
  window.addEventListener('blur', () => { F.hold = false; });

  // ---- her kare
  function update(dt) {
    time += dt;
    const active = isActive();
    ui.hidden = !active;
    if (!active) { F.hold = false; return; }
    const p = getPlayer();
    if (rod.visible) {
      // Isırıkta olta ucu ve zil titrer.
      const shake = state === 'bite' ? Math.sin(time * 38) * .035 * (Math.sin(time * 3) > 0 ? 1 : .3) : state === 'fight' ? Math.sin(time * 22) * .05 : 0;
      rod.rotation.y = shake;
      bell.position.x = state === 'bite' ? Math.sin(time * 60) * .01 : 0;
      tip.set(0, ROD, 0).applyQuaternion(pole.quaternion).applyAxisAngle(up, shake).add(base);
    }
    if (state === 'cast') {
      castT += dt / .9;
      const t = Math.min(1, castT);
      bobber.position.lerpVectors(from, target, t); bobber.position.y += Math.sin(t * Math.PI) * 4.5;
      if (t >= 1) state = 'wait';
    } else if (state === 'wait' || state === 'bite' || state === 'fight' ) {
      const dip = state === 'bite' ? (Math.sin(time * 5) > .3 ? -.16 : -.02) : state === 'fight' ? -.12 + Math.sin(time * 14) * .06 : 0;
      bobber.position.set(target.x + (state === 'fight' ? Math.sin(time * 2.3) * .6 : 0), -.55 + Math.sin(time * 2) * .025 + dip, target.z);
      if (state === 'wait') {
        timer -= dt;
        if (timer <= 0) {
          const kind = pickFish(), f = FISH[kind];
          fish = getBoat()?.deep ? offshoreCatch(Math.random, !!getBoat()?.hot) : { kind, len: Math.round(f.len[0] + Math.random() ** 1.6 * (f.len[1] - f.len[0])) };
          state = 'bite'; ringT = 0;
          toast('Zil çalıyor! Oltaya balık geldi.');
        }
      }
    }
    if (state === 'bite') {
      ringT -= dt;
      const d = Math.hypot(p.x - base.x, p.z - base.z);
      if (ringT <= 0) { ring(Math.max(.12, Math.min(1, 1 - d / 90))); ringT = 3.2; }
      alarm.hidden = false;
      alarm.textContent = d < 2.6 ? 'Oltada balık var! Boşluk ile çek.' : `Oltada balık var! Oltan ${Math.round(d)} m ötede — balık bekliyor.`;
    }
    if (state === 'fight') { fightStep(Math.min(dt, .05)); drawGame(); }
    // Misina: uçtan şamandıraya hafif sarkarak.
    if (line.visible) {
      const a = line.geometry.attributes.position.array, end = bobber.position;
      const sag = state === 'fight' ? .15 : .9;
      for (let i = 0; i < LINE_N; i++) {
        const t = i / (LINE_N - 1);
        a[i * 3] = tip.x + (end.x - tip.x) * t; a[i * 3 + 2] = tip.z + (end.z - tip.z) * t;
        a[i * 3 + 1] = tip.y + (end.y - tip.y) * t - Math.sin(t * Math.PI) * sag * (state === 'cast' ? 0 : 1);
      }
      line.geometry.attributes.position.needsUpdate = true;
    }
    // İpucu.
    let text = '';
    if (state === 'fight') text = '';
    else if (near(p)) text = state === 'bite' ? 'Boşluk: oltayı çek!' : state === 'slack' ? 'O: yeniden at · Boşluk: oltayı topla' : 'Balık bekleniyor… · Boşluk: oltayı topla';
    else if (state === 'none' && !getBoat() && world.shore(p.x, p.z).d < 4.5) text = 'O: oltayı at';
    prompt.textContent = text; prompt.hidden = !text;
  }
  return {
    update,
    boatAction(){
      if(!getBoat()||!isActive()||state==='fight')return;
      if(state==='none')cast(getPlayer());
      else if(state==='bite')startFight();
      else collect('Oltayı topladın.');
    },
    stow(){
      F.hold=false;game.hidden=true;prompt.hidden=true;collect();
    },
    get busy() { return state === 'fight'; },
    get state() { return state; },
    get bucket() { return bucket; },
    get fishLog() { return { ...fishLog }; },
    get gear() { return { ...gear }; },
    buyGear(id, price, name) {
      if (gear[id]) return false;
      if (!wallet.spend(price, 'Balık ekipmanı: ' + name)) { toast(`Bakiye yetersiz (${tl(price)}).`); return false; }
      gear[id] = true; saveGear(); sfx.coin?.(); toast(`${name} alındı!`); return true;
    },
    renderBucket,
    hasFish(kind) { return bucket.some(b => b.kind === kind); },
    takeFish(kind) {
      const idx = bucket.findIndex(b => b.kind === kind);
      if (idx < 0) return false;
      bucket.splice(idx, 1);
      renderBucket();
      return true;
    },
    sell: sellAll,
    _test: { F, startFight: () => startFight(), forceBite: () => { timer = 0; } }
  };
}

