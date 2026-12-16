// 3D Oyun İçi Fotoğraf Makinesi Modu:
// Vizör (üçler kuralı ızgarası), FOV yakınlaştırma, renk filtreleri,
// 3. şahıs pozu, yerel albüm (localStorage), PNG indirme ve evdeki şövaleye asma.
import { sfx } from './ses.js';

const ALBUM_KEY = 'karsiyaka-album-3d-v1';
const WALL_KEY = 'karsiyaka-ev-tablo-v1';

const FILTERS = [
  { id: 'normal', name: 'Doğal', css: 'none' },
  { id: 'izmir80', name: 'İzmir 1980', css: 'sepia(0.38) contrast(1.12) saturate(1.22)' },
  { id: 'altin', name: 'Altın Kartpostal', css: 'sepia(0.24) brightness(1.06) saturate(1.35)' },
  { id: 'bw', name: 'Siyah-Beyaz', css: 'grayscale(1) contrast(1.18)' }
];

const CSS = `
#cam-ui { position: fixed; inset: 0; z-index: 35; pointer-events: none; font: 13px/1.35 system-ui, sans-serif; }
#cam-ui[hidden] { display: none !important; }
#cam-grid { position: absolute; inset: 28px; border: 1px solid rgba(255,255,255,.38); pointer-events: none; }
#cam-grid::before, #cam-grid::after { content: ''; position: absolute; left: 33.33%; right: 33.33%; top: 0; bottom: 0; border-left: 1px dashed rgba(255,255,255,.28); border-right: 1px dashed rgba(255,255,255,.28); }
#cam-grid-h { position: absolute; inset: 28px; pointer-events: none; }
#cam-grid-h::before { content: ''; position: absolute; top: 33.33%; bottom: 33.33%; left: 0; right: 0; border-top: 1px dashed rgba(255,255,255,.28); border-bottom: 1px dashed rgba(255,255,255,.28); }
#cam-bar {
  position: absolute; left: 50%; bottom: max(18px, env(safe-area-inset-bottom)); transform: translateX(-50%);
  display: flex; flex-wrap: wrap; gap: 8px; align-items: center; justify-content: center;
  padding: 10px 14px; border-radius: 16px; background: rgba(18,26,24,.88); color: #f6f4ea;
  pointer-events: auto; backdrop-filter: blur(10px); max-width: 94vw; box-shadow: 0 10px 30px rgba(0,0,0,.45);
}
#cam-bar select, #cam-bar input[type=range] { accent-color: #62b886; }
#cam-bar select { background: #2a3a34; color: #fff; border: 0; border-radius: 8px; padding: 5px 8px; font-weight: 600; }
#cam-bar button { border: 0; border-radius: 9px; padding: 7px 12px; font-weight: 700; cursor: pointer; background: #31423c; color: #fff; }
#cam-bar button.shutter { background: #e8b21a; color: #1b221e; }
#cam-bar button.close { background: #8a2b2b; }
#cam-flash { position: fixed; inset: 0; background: #fff; opacity: 0; pointer-events: none; z-index: 36; transition: opacity .25s ease; }
dialog#cam-album { width: min(760px, 94vw); max-height: 86vh; padding: 18px; border: 0; border-radius: 18px; background: #f7f4ec; color: #1f2a24; font: 13px/1.4 system-ui, sans-serif; }
dialog#cam-album::backdrop { background: rgba(10,18,16,.6); }
.ca-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: 12px; margin-top: 12px; max-height: 62vh; overflow-y: auto; }
.ca-card { background: #fff; border: 1px solid #e2dccb; border-radius: 12px; padding: 8px; display: flex; flex-direction: column; gap: 6px; }
.ca-card img { width: 100%; aspect-ratio: 16/9; object-fit: cover; border-radius: 8px; background: #dde; }
.ca-acts { display: flex; gap: 6px; flex-wrap: wrap; }
.ca-acts button { flex: 1; border: 0; border-radius: 7px; padding: 5px 7px; font-size: 11px; font-weight: 700; cursor: pointer; background: #284f3e; color: #fff; }
.ca-acts button.alt { background: #7a5a2f; }
.ca-acts button.del { background: #9c2b2b; flex: 0 0 auto; }
`;

export function createPhotoMode({ renderer, scene, camera, avatar, toast, release, canOpen, onWallUpdate = () => {} }) {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.append(style);

  let album = [];
  try { const a = JSON.parse(localStorage.getItem(ALBUM_KEY) || '[]'); if (Array.isArray(a)) album = a; } catch { }
  const saveAlbum = () => { try { localStorage.setItem(ALBUM_KEY, JSON.stringify(album)); } catch { } };

  const ui = document.createElement('div');
  ui.id = 'cam-ui';
  ui.hidden = true;
  ui.innerHTML = `
    <div id="cam-grid"></div><div id="cam-grid-h"></div>
    <div id="cam-bar">
      <label>Yakınlaştır <input id="cam-fov" type="range" min="24" max="76" value="56"></label>
      <select id="cam-filter">${FILTERS.map(f => `<option value="${f.id}">${f.name}</option>`).join('')}</select>
      <select id="cam-pose">
        <option value="normal">Poz: Normal</option>
        <option value="wave">Poz: El Salla</option>
        <option value="scarf">Poz: KSK Atkısı</option>
      </select>
      <button type="button" class="shutter" id="cam-snap">📷 Çek (Boşluk)</button>
      <button type="button" id="cam-gal">Albüm (${album.length})</button>
      <button type="button" class="close" id="cam-exit">Çık (Esc)</button>
    </div>`;
  document.body.append(ui);

  const flash = document.createElement('div');
  flash.id = 'cam-flash';
  document.body.append(flash);

  const galDlg = document.createElement('dialog');
  galDlg.id = 'cam-album';
  galDlg.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center">
    <h2 style="margin:0;font:20px Georgia,serif">📷 Karşıyaka Fotoğraf Albümü</h2>
    <button type="button" id="ca-close" style="border:0;background:#e4dfd0;border-radius:8px;padding:6px 12px;font-weight:700;cursor:pointer">Kapat</button>
  </div><div class="ca-grid"></div>`;
  document.body.append(galDlg);

  let active = false, savedFov = 56, hudWasOff = false;
  const fovEl = ui.querySelector('#cam-fov');
  const filterEl = ui.querySelector('#cam-filter');
  const poseEl = ui.querySelector('#cam-pose');
  const galBtn = ui.querySelector('#cam-gal');

  function applyCssFilter() {
    const f = FILTERS.find(x => x.id === filterEl.value) || FILTERS[0];
    renderer.domElement.style.filter = active ? f.css : '';
  }

  function enter() {
    if (active || !canOpen()) return;
    active = true;
    savedFov = camera.fov;
    fovEl.value = String(Math.round(savedFov));
    hudWasOff = document.body.classList.contains('hud-off');
    document.body.classList.add('hud-off');
    ui.hidden = false;
    applyCssFilter();
    release?.();
    toast('📷 Fotoğraf Modu · Sürükleyerek kadrajla, Boşluk ile çek.');
  }

  function exit() {
    if (!active) return;
    active = false;
    ui.hidden = true;
    renderer.domElement.style.filter = '';
    camera.fov = savedFov;
    camera.updateProjectionMatrix();
    avatar?.setPoseMode?.('normal');
    if (!hudWasOff) document.body.classList.remove('hud-off');
    release?.();
  }

  function snap() {
    if (!active) return;
    renderer.render(scene, camera);
    const src = renderer.domElement;
    const W = 640, H = Math.round(W * src.height / Math.max(1, src.width));
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    const f = FILTERS.find(x => x.id === filterEl.value) || FILTERS[0];
    if (f.css !== 'none') g.filter = f.css;
    g.drawImage(src, 0, 0, W, H);
    const dataUrl = cv.toDataURL('image/jpeg', 0.8);
    album.unshift({ id: Date.now(), url: dataUrl, filter: f.name, date: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) });
    if (album.length > 12) album.length = 12;
    saveAlbum();
    galBtn.textContent = `Albüm (${album.length})`;
    sfx.snap?.(.6);
    flash.style.opacity = '0.85';
    setTimeout(() => { flash.style.opacity = '0'; }, 90);
    toast('📸 Fotoğraf albüme kaydedildi!');
  }

  function renderAlbum() {
    const grid = galDlg.querySelector('.ca-grid');
    grid.innerHTML = '';
    if (!album.length) {
      grid.innerHTML = '<p style="color:#667;grid-column:1/-1">Henüz fotoğraf çekmedin. Kamera modunda Boşluk’a basarak kare yakala!</p>';
      return;
    }
    album.forEach((p, idx) => {
      const c = document.createElement('div'); c.className = 'ca-card';
      c.innerHTML = `<img src="${p.url}" alt="Karşıyaka fotoğrafı"><small style="color:#667">${p.filter} · ${p.date}</small><div class="ca-acts"></div>`;
      const acts = c.querySelector('.ca-acts');
      const dl = document.createElement('button'); dl.textContent = 'PNG İndir';
      dl.onclick = () => { const a = document.createElement('a'); a.href = p.url; a.download = `karsiyaka-${p.id}.png`; a.click(); };
      const wall = document.createElement('button'); wall.className = 'alt'; wall.textContent = 'Eve As';
      wall.onclick = () => {
        try { localStorage.setItem(WALL_KEY, p.url); } catch { }
        onWallUpdate(p.url);
        toast('🖼 Fotoğraf evindeki şövaleye asıldı!');
      };
      const del = document.createElement('button'); del.className = 'del'; del.textContent = 'Sil';
      del.onclick = () => { album.splice(idx, 1); saveAlbum(); galBtn.textContent = `Albüm (${album.length})`; renderAlbum(); };
      acts.append(dl, wall, del);
      grid.append(c);
    });
  }

  fovEl.oninput = () => {
    camera.fov = Number(fovEl.value);
    camera.updateProjectionMatrix();
  };
  filterEl.onchange = applyCssFilter;
  poseEl.onchange = () => avatar?.setPoseMode?.(poseEl.value);
  ui.querySelector('#cam-snap').onclick = snap;
  ui.querySelector('#cam-exit').onclick = exit;
  galBtn.onclick = () => { renderAlbum(); galDlg.showModal(); };
  galDlg.querySelector('#ca-close').onclick = () => galDlg.close();

  window.addEventListener('keydown', e => {
    if (galDlg.open) { if (e.code === 'Escape') { e.preventDefault(); galDlg.close(); } return; }
    if (active) {
      if (e.code === 'Space' && !e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); snap(); }
      else if (e.code === 'Escape' && !e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); exit(); }
      return;
    }
    if (e.code === 'F9' && !e.repeat && canOpen()) { e.preventDefault(); e.stopImmediatePropagation(); enter(); }
  }, true);

  return {
    enter, exit,
    openAlbum() { renderAlbum(); galDlg.showModal(); },
    get busy() { return active || galDlg.open; },
    get active() { return active; }
  };
}
