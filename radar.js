// Sol altta yuvarlak radar (GTA tarzı): oyuncu ortada, harita yürüdüğün yöne göre döner.
// OSM verisi (Karşıyaka, Bostanlı, Kordon, Konak, Karataş) karolara bölünür; her karo ilk
// gerektiğinde bir kez çizilip saklanır, her karede yalnızca birkaç karo döndürülüp kopyalanır.
import { AX, AZ } from './alsancak.js';
import { KORDON } from './data/kordon_osm.js';
import { KARATAS } from './data/asansor_osm.js';
import { BOSTANLI } from './data/bostanli_osm.js';
import { KONAK } from './data/konak_osm.js';

const TILE = 160, PXM = 1.6, TPX = Math.round(TILE * PXM); // karo: 160 m, 1.6 piksel/m
const ZOOMS = [1.05, .62, .36];                              // piksel/m: yakın, orta, uzak
const COL = {
  water: '#8fc3cf', land: '#eceee2', green: '#c9ddb0', paving: '#f6f3e8', pier: '#ddd6c2',
  building: '#c4cab5', buildingEdge: '#aeb59f', casing: '#c3c6b6', road: '#ffffff', main: '#ffe7a6', path: '#f3eee0', rail: '#6f8f80'
};

const CSS = `
#radar{position:fixed;left:max(18px,env(safe-area-inset-left));bottom:max(18px,env(safe-area-inset-bottom));z-index:21;width:var(--radar,184px);height:var(--radar,184px);
  border-radius:50%;cursor:pointer;user-select:none;-webkit-tap-highlight-color:transparent}
#radar[hidden]{display:none!important}
/* Ekran yazılarını aç/kapa (Z ya da F2): harita, 3B görüntü, açık pencereler ve joystick kalır */
#hud-toggle{position:absolute;right:2px;top:2px;width:30px;height:30px;border:0;border-radius:50%;background:rgba(24,30,28,.9);color:#fff;font:14px/30px system-ui;cursor:pointer;padding:0;box-shadow:0 2px 8px rgba(0,0,0,.3);z-index:2}
#hud-toggle:hover{background:#2f6a4f}
body.hud-off #app>*:not(#world):not(#joystick):not(#loading):not(#error){visibility:hidden!important}
body.hud-off #world>*:not(canvas){visibility:hidden!important}
body.hud-off>*:not(#app):not(#radar):not(dialog):not(script):not(style):not(link):not(#balloon-aim){visibility:hidden!important}
body.hud-off #radar .rd-name{visibility:visible}
#radar canvas{width:100%;height:100%;display:block;border-radius:50%;box-shadow:0 6px 22px rgba(0,0,0,.35)}
#radar .rd-name{position:absolute;left:50%;top:calc(100% - 4px);transform:translate(-50%,-100%);max-width:150%;padding:3px 9px;border-radius:8px;background:rgba(20,26,24,.78);
  color:#f3f1e6;font:600 11px/1.25 system-ui,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none}
#radar .rd-name:empty{display:none}
/* Radar varken soldaki düğmeler radarın üstüne çıkar */
body.radar-on #taxi-call{bottom:max(calc(150px + var(--radar-lift)),calc(env(safe-area-inset-bottom) + 150px + var(--radar-lift)))}
body.radar-on #rent-call{bottom:max(calc(200px + var(--radar-lift)),calc(env(safe-area-inset-bottom) + 200px + var(--radar-lift)))}
body.radar-on #char-btn{bottom:max(calc(250px + var(--radar-lift)),calc(env(safe-area-inset-bottom) + 250px + var(--radar-lift)))}
body.radar-on #balloon-call{bottom:max(calc(300px + var(--radar-lift)),calc(env(safe-area-inset-bottom) + 300px + var(--radar-lift)))}
body.radar-on .ms-prompt{bottom:calc(96px + var(--radar-lift))}
body.radar-on .fish-bucket{bottom:calc(132px + var(--radar-lift))}
:root{--radar-lift:118px}
@media(max-height:700px){:root{--radar:150px;--radar-lift:84px}body.radar-on #taxi-call{bottom:calc(120px + var(--radar-lift))}body.radar-on #rent-call{bottom:calc(166px + var(--radar-lift))}body.radar-on #char-btn{bottom:calc(212px + var(--radar-lift))}body.radar-on #balloon-call{bottom:calc(258px + var(--radar-lift))}}
/* Dokunmatik ekranda sol altta joystick var: radar sol üste geçer, düğmeler yerinde kalır */
@media(pointer:coarse){#radar{top:max(14px,env(safe-area-inset-top));bottom:auto;--radar:128px}#radar .rd-name{top:100%;transform:translate(-50%,4px)}
  body.radar-on #taxi-call{bottom:max(150px,calc(env(safe-area-inset-bottom) + 150px))}body.radar-on #rent-call{bottom:max(200px,calc(env(safe-area-inset-bottom) + 200px))}
  body.radar-on #char-btn{bottom:max(250px,calc(env(safe-area-inset-bottom) + 250px))}body.radar-on #balloon-call{bottom:max(300px,calc(env(safe-area-inset-bottom) + 300px))}
  body.radar-on .ms-prompt{bottom:96px}body.radar-on .fish-bucket{bottom:132px}}`;

// ------------------------------------------------------------------ veri: tüm bölgeler dünya koordinatında
function collect(osm) {
  const L = [[], [], [], [], [], [], []]; // 0 kara, 1 alan, 2 yol kenarı, 3 yol, 4 bina, 5 demiryolu
  const flat = pts => { const a = new Float32Array(pts.length * 2); pts.forEach(([x, z], i) => { a[i * 2] = x; a[i * 2 + 1] = z; }); return a; };
  const loc = pts => flat(pts.map(([u, v]) => [AX + u, AZ + v]));
  const poly = (layer, p, fill, stroke) => p && p.length >= 6 && L[layer].push({ p, poly: true, fill, stroke });
  const road = (p, k, w, n) => {
    if (!p || p.length < 4) return;
    const foot = /footway|path|steps|cycleway|pedestrian|track|corridor/.test(k), main = /primary|secondary|trunk/.test(k);
    const width = Math.max(foot ? 1.6 : 4, w || (main ? 12 : foot ? 2 : 7));
    if (!foot) L[2].push({ p, w: width + 2.4, color: COL.casing });
    L[3].push({ p, w: width, color: k === 'pedestrian' ? '#f2dcb4' : foot ? COL.path : main ? COL.main : COL.road, n: !foot && n ? n : (k === 'pedestrian' && n) || null });
  };
  // Karşıyaka (+ kuzey mahalleler): düz dizi
  if (osm) {
    poly(0, Float32Array.from(osm.land), COL.land);
    for (const a of osm.areas || []) {
      if (a.k === 'green' || a.k === 'pitch' || a.k === 'play' || a.k === 'park') poly(1, Float32Array.from(a.p), COL.green);
      else if (a.k === 'paving') poly(1, Float32Array.from(a.p), COL.paving);
    }
    for (const r of osm.roads || []) road(Float32Array.from(r.p), r.k, r.w, r.n);
    for (const b of osm.buildings || []) poly(4, Float32Array.from(b.p), b.t === 'pier' ? COL.pier : COL.building, b.t === 'pier' ? null : COL.buildingEdge);
    for (const r of osm.rails || []) L[5].push({ p: Float32Array.from(r), w: 1.6, color: COL.rail, dash: true });
  }
  // Bostanlı – Girne (batı)
  {
    const B = BOSTANLI;
    poly(0, flat([...B.coast.filter(p => p[0] <= B.x0), [B.x0, -3000], [-6000, -3000]]), COL.land);
    for (const a of B.areas || []) poly(1, flat(a.p), a.k === 'square' ? COL.paving : COL.green);
    for (const r of B.roads || []) road(flat(r.p), r.k, r.w, r.n);
    for (const b of B.buildings || []) poly(4, flat(b.p), COL.building, COL.buildingEdge);
  }
  // Kordon (Alsancak)
  {
    const K = KORDON;
    poly(0, loc([[260, -60], [-107, -60], [-107, 0], ...K.coast, [-2900, K.coast.at(-1)[1]], [-2900, 900], [260, 900]]), COL.land);
    for (const a of [...(K.grass || []), ...(K.squares || [])]) poly(1, loc(a.p || a), COL.green);
    for (const p of K.piers || []) poly(4, loc(p.p || p), COL.pier);
    for (const b of K.breakwaters || []) L[3].push({ p: loc(b), w: 3, color: COL.pier });
    road(loc(K.base.map(([u], i) => [u, K.road[i]])), 'primary', 14, 'Atatürk Caddesi');
  }
  // Konak
  {
    const K = KONAK;
    poly(0, loc(K.region), COL.land);
    for (const a of K.grass || []) poly(1, loc(a.p || a), COL.green);
    for (const a of K.squares || []) poly(1, loc(a.p || a), COL.paving);
    for (const r of K.roads || []) road(loc(r.p), r.k, r.w, r.n);
    for (const b of K.buildings || []) poly(4, loc(b.p), COL.building, COL.buildingEdge);
  }
  // Karataş (Tarihi Asansör)
  {
    const K = KARATAS;
    poly(0, loc(K.region), COL.land);
    for (const r of K.roads || []) road(loc(r.p), r.k, r.w, r.n);
    for (const b of K.buildings || []) poly(4, loc(b.p), COL.building, COL.buildingEdge);
    if (K.lift) poly(4, loc(K.lift), '#a5533a');
  }
  // Karolara dağıt (sırayı korur: önce kara, sonra yollar, binalar)
  const grid = new Map(), named = new Map();
  for (const layer of L) for (const f of layer) {
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < f.p.length; i += 2) { const x = f.p[i], z = f.p[i + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    const pad = (f.w || 0) / 2 + 1;
    const ta = Math.floor((x0 - pad) / TILE), tb = Math.floor((x1 + pad) / TILE), tc = Math.floor((z0 - pad) / TILE), td = Math.floor((z1 + pad) / TILE);
    if ((tb - ta + 1) * (td - tc + 1) > 4000) continue; // aşırı büyük çokgen olmasın
    for (let tx = ta; tx <= tb; tx++) for (let tz = tc; tz <= td; tz++) {
      const k = tx + ',' + tz; let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(f);
      if (f.n) { let b = named.get(k); if (!b) named.set(k, b = []); b.push(f); }
    }
  }
  return { grid, named };
}

export function createRadar({ osm, getPlayer, getYaw, isVisible, blips = () => [] }) {
  const style = document.createElement('style'); style.textContent = CSS; document.head.append(style);
  const box = document.createElement('div'); box.id = 'radar'; box.hidden = true; box.title = 'Harita · tıkla: yakınlaştır / uzaklaştır';
  box.setAttribute('role', 'img'); box.setAttribute('aria-label', 'Çevre haritası');
  const cv = document.createElement('canvas'); const nameEl = document.createElement('div'); nameEl.className = 'rd-name';
  const hudBtn = document.createElement('button'); hudBtn.id = 'hud-toggle'; hudBtn.type = 'button'; hudBtn.textContent = '👁'; hudBtn.title = 'Ekran yazılarını gizle / göster (Z)';
  hudBtn.setAttribute('aria-label', 'Ekran yazılarını gizle ya da göster');
  box.append(cv, nameEl, hudBtn); document.body.append(box);
  function toggleHud() {
    const off = document.body.classList.toggle('hud-off');
    hudBtn.textContent = off ? '🙈' : '👁'; hudBtn.title = off ? 'Ekran yazılarını göster (Z)' : 'Ekran yazılarını gizle (Z)';
  }
  hudBtn.addEventListener('click', e => { e.stopPropagation(); hudBtn.blur(); toggleHud(); });
  addEventListener('keydown', e => {
    if ((e.code !== 'KeyZ' && e.code !== 'F2') || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName) || document.querySelector('dialog[open]')) return;
    e.preventDefault(); toggleHud();
  });
  const g = cv.getContext('2d');
  let data = null, zoom = 0, size = 0, dpr = 1, nameT = 0, shownName = '';
  const tiles = new Map(); // anahtar -> canvas (LRU)
  try { zoom = Math.min(ZOOMS.length - 1, Math.max(0, +localStorage.getItem('karsiyaka-radar-zoom') || 0)); } catch { }
  box.addEventListener('click', () => { zoom = (zoom + 1) % ZOOMS.length; try { localStorage.setItem('karsiyaka-radar-zoom', zoom); } catch { } });

  function tile(tx, tz, allowBuild) {
    const k = tx + ',' + tz;
    let c = tiles.get(k);
    if (c) { tiles.delete(k); tiles.set(k, c); return c; }
    if (!allowBuild) return null;
    c = document.createElement('canvas'); c.width = c.height = TPX; const t = c.getContext('2d');
    t.fillStyle = COL.water; t.fillRect(0, 0, TPX, TPX);
    t.setTransform(PXM, 0, 0, PXM, -tx * TILE * PXM, -tz * TILE * PXM);
    t.lineCap = 'round'; t.lineJoin = 'round';
    for (const f of data.grid.get(k) || []) {
      t.beginPath();
      const p = f.p; t.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) t.lineTo(p[i], p[i + 1]);
      if (f.poly) { t.closePath(); t.fillStyle = f.fill; t.fill(); if (f.stroke) { t.strokeStyle = f.stroke; t.lineWidth = .5; t.stroke(); } }
      else { if (f.dash) t.setLineDash([3, 3]); t.strokeStyle = f.color; t.lineWidth = f.w; t.stroke(); if (f.dash) t.setLineDash([]); }
    }
    tiles.set(k, c);
    while (tiles.size > 70) tiles.delete(tiles.keys().next().value);
    return c;
  }

  // En yakın isimli yol (radarın altında yazar)
  function streetName(x, z) {
    const tx = Math.floor(x / TILE), tz = Math.floor(z / TILE);
    let best = 26, name = '';
    for (let a = tx - 1; a <= tx + 1; a++) for (let b = tz - 1; b <= tz + 1; b++) for (const f of data.named.get(a + ',' + b) || []) {
      const p = f.p;
      for (let i = 2; i < p.length; i += 2) {
        const ax = p[i - 2], az = p[i - 1], dx = p[i] - ax, dz = p[i + 1] - az, L = dx * dx + dz * dz;
        const t = L ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)) : 0;
        const d = Math.hypot(x - ax - t * dx, z - az - t * dz) - f.w / 2;
        if (d < best) { best = d; name = f.n; }
      }
    }
    return name;
  }

  let drawT = 1, sizeT = 0, cssW = 0;
  function update(dt = .016) {
    const show = isVisible();
    if (box.hidden === show) { box.hidden = !show; document.body.classList.toggle('radar-on', show); }
    if (!show) return;
    if (!data) data = collect(osm);
    drawT += dt; sizeT -= dt;
    if (drawT < 1 / 30) return; // radar 30 kare/sn yeter
    drawT = 0;
    if (sizeT <= 0 || !cssW) { sizeT = 1; cssW = box.clientWidth || 184; } // düzen ölçümü her karede değil
    const css = cssW, want = Math.round(css * Math.min(2, devicePixelRatio || 1));
    if (want !== size) { size = cv.width = cv.height = want; dpr = want / css; }
    const P = getPlayer(), yaw = getYaw(), R = size / 2, s = ZOOMS[zoom] * dpr; // piksel/m (cihaz pikseli)
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, size, size);
    g.save();
    g.beginPath(); g.arc(R, R, R - 1, 0, Math.PI * 2); g.clip();
    g.fillStyle = COL.water; g.fillRect(0, 0, size, size);
    // Harita: merkez oyuncu, yürüdüğün yön yukarı (ileri = (-sin yaw, -cos yaw) → ekranda yukarı)
    g.translate(R, R); g.rotate(yaw); g.scale(s / PXM, s / PXM);
    const reach = R / s * 1.02, tx0 = Math.floor((P.x - reach) / TILE), tx1 = Math.floor((P.x + reach) / TILE), tz0 = Math.floor((P.z - reach) / TILE), tz1 = Math.floor((P.z + reach) / TILE);
    let built = 0;
    g.imageSmoothingEnabled = true;
    for (let tx = tx0; tx <= tx1; tx++) for (let tz = tz0; tz <= tz1; tz++) {
      // Merkezdeki karo hemen, diğerleri kare başına en çok 2 tane çizilir (takılma olmasın)
      const centre = P.x >= tx * TILE && P.x < (tx + 1) * TILE && P.z >= tz * TILE && P.z < (tz + 1) * TILE;
      const had = tiles.has(tx + ',' + tz);
      const c = tile(tx, tz, centre || built < 2);
      if (!c) continue;
      if (!had) built++;
      g.drawImage(c, (tx * TILE - P.x) * PXM, (tz * TILE - P.z) * PXM, TPX + .5, TPX + .5);
    }
    g.restore();
    // İşaretler (duraklar vb.): içerideyse yerinde, dışarıdaysa kenarda küçük nokta
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    for (const b of blips()) {
      const dx = (b.x - P.x) * s, dz = (b.z - P.z) * s;
      let x = dx * cy - dz * sy, y = dx * sy + dz * cy;
      const d = Math.hypot(x, y), lim = R - 9 * dpr, out = d > lim;
      if (out) { if (!b.edge) continue; x *= lim / d; y *= lim / d; }
      const r = (out ? 4 : b.r || 7) * dpr;
      g.beginPath(); g.arc(R + x, R + y, r, 0, Math.PI * 2);
      g.fillStyle = b.color; g.fill(); g.lineWidth = 1.5 * dpr; g.strokeStyle = '#fff'; g.stroke();
      if (!out && b.label) { g.fillStyle = '#fff'; g.font = `700 ${Math.round((b.label.length > 1 ? 8 : 9) * dpr)}px system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(b.label, R + x, R + y + .5 * dpr); }
    }
    // Oyuncu oku
    g.save(); g.translate(R, R);
    g.fillStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R * .55, -Math.PI / 2 - .5, -Math.PI / 2 + .5); g.closePath(); g.fill();
    g.scale(dpr, dpr);
    g.beginPath(); g.moveTo(0, -9); g.lineTo(6.5, 7); g.lineTo(0, 3.5); g.lineTo(-6.5, 7); g.closePath();
    g.fillStyle = '#ffffff'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#1d3a2e'; g.stroke();
    g.restore();
    // Çerçeve ve kuzey (K) işareti
    g.beginPath(); g.arc(R, R, R - 2 * dpr, 0, Math.PI * 2); g.lineWidth = 4 * dpr; g.strokeStyle = 'rgba(24,30,28,.88)'; g.stroke();
    const nx = R + Math.sin(yaw) * (R - 11 * dpr), ny = R - Math.cos(yaw) * (R - 11 * dpr);
    g.beginPath(); g.arc(nx, ny, 8 * dpr, 0, Math.PI * 2); g.fillStyle = '#1d2422'; g.fill();
    g.fillStyle = '#fff'; g.font = `800 ${Math.round(10 * dpr)}px system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('K', nx, ny + .5 * dpr);
    // Sokak adı (saniyede ~3 kez)
    nameT -= dt;
    if (nameT <= 0) { nameT = .35; const n = streetName(P.x, P.z); if (n !== shownName) { shownName = n; nameEl.textContent = n; } }
  }

  return { update, toggleHud, get hudOff() { return document.body.classList.contains('hud-off'); }, get zoom() { return zoom; }, get tiles() { return tiles.size; } };
}
