import * as T from './vendor/three.module.min.js';

// tools/osm_hazirla.py ile birebir aynı yerel metrik projeksiyon (orijin: Karşıyaka Vapur İskelesi)
export const ORIGIN = { lat: 38.4552409, lon: 27.1201572 };
const PHI = ORIGIN.lat * Math.PI / 180;
const M_LAT = 111132.954 - 559.822 * Math.cos(2 * PHI) + 1.175 * Math.cos(4 * PHI);
const M_LON = 111412.84 * Math.cos(PHI) - 93.5 * Math.cos(3 * PHI);

const KEY_STORAGE = 'ksk_gmap_key';

export function toLatLon(x, z) {
  return {
    lat: ORIGIN.lat - z / M_LAT,
    lon: ORIGIN.lon + x / M_LON,
  };
}

export function fromLatLon(lat, lon) {
  return [(lon - ORIGIN.lon) * M_LON, -(lat - ORIGIN.lat) * M_LAT];
}

export function yawToBearing(yaw) {
  const deg = ((-yaw * 180 / Math.PI) % 360 + 360) % 360;
  return Math.round(deg) % 360;
}

export function bearingLabel(deg) {
  const dirs = ['K', 'KD', 'D', 'GD', 'G', 'GB', 'B', 'KB'];
  return dirs[Math.round(((deg % 360) / 45)) % 8];
}

export function pitchToDeg(pitch) {
  return Math.max(-85, Math.min(85, Math.round(pitch * 180 / Math.PI)));
}

export function formatCoords(lat, lon, bearing) {
  const latStr = lat.toFixed(5) + '° K';
  const lonStr = lon.toFixed(5) + '° D';
  if (bearing === undefined) return `${latStr} · ${lonStr}`;
  return `${latStr} · ${lonStr} · ${bearing}° ${bearingLabel(bearing)}`;
}

export function streetViewUrl(x, z, yaw = Math.PI, pitch = 0) {
  const { lat, lon } = toLatLon(x, z);
  const heading = yawToBearing(yaw);
  const p = pitchToDeg(pitch);
  return `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${lat.toFixed(6)},${lon.toFixed(6)}&heading=${heading}&pitch=${p}`;
}

export function googleMapsUrl(x, z, { satellite = true, zoom = 18 } = {}) {
  const { lat, lon } = toLatLon(x, z);
  if (satellite) {
    return `https://www.google.com/maps/@${lat.toFixed(6)},${lon.toFixed(6)},${zoom}z/data=!3m1!1e3`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${lat.toFixed(6)},${lon.toFixed(6)}`;
}

function getStoredKey() {
  const fromUrl = new URLSearchParams(location.search).get('gmapKey');
  if (fromUrl) {
    try { localStorage.setItem(KEY_STORAGE, fromUrl.trim()); } catch {}
    return fromUrl.trim();
  }
  try { return (localStorage.getItem(KEY_STORAGE) || '').trim(); } catch { return ''; }
}

function setStoredKey(key) {
  try {
    if (key) localStorage.setItem(KEY_STORAGE, key.trim());
    else localStorage.removeItem(KEY_STORAGE);
  } catch {}
}

let mapsScriptPromise = null;
function loadGoogleMapsApi(apiKey) {
  if (window.google?.maps?.StreetViewPanorama) return Promise.resolve(window.google.maps);
  if (mapsScriptPromise) return mapsScriptPromise;
  mapsScriptPromise = new Promise((resolve, reject) => {
    const cb = '__kskGmapReady_' + Date.now();
    window[cb] = () => {
      delete window[cb];
      resolve(window.google.maps);
    };
    const s = document.createElement('script');
    s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&callback=${cb}&loading=async`;
    s.async = true;
    s.onerror = () => {
      delete window[cb];
      mapsScriptPromise = null;
      reject(new Error('Google Maps JS API yüklenemedi.'));
    };
    document.head.appendChild(s);
  });
  return mapsScriptPromise;
}

// Web Mercator yardımcıları: Static Maps uydu karolarını sahneye milimetrik hizalamak için
function mercatorBoundsForTile(centerLat, centerLon, zoom, pxSize = 640) {
  const worldPx = 256 * (2 ** zoom);
  const sinLat = Math.sin(centerLat * Math.PI / 180);
  const cx = (centerLon + 180) / 360 * worldPx;
  const cy = (0.5 - Math.log((1 + sinLat) / (1 - sinLat)) / (4 * Math.PI)) * worldPx;
  const toLL = (px, py) => {
    const lon = px / worldPx * 360 - 180;
    const n = Math.PI - 2 * Math.PI * py / worldPx;
    const lat = 180 / Math.PI * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
    return { lat, lon };
  };
  const nw = toLL(cx - pxSize / 2, cy - pxSize / 2);
  const se = toLL(cx + pxSize / 2, cy + pxSize / 2);
  const [x0, z0] = fromLatLon(nw.lat, nw.lon);
  const [x1, z1] = fromLatLon(se.lat, se.lon);
  return { nw, se, x0, z0, x1, z1 };
}

export async function fetchSatelliteGroundTexture(apiKey, onProgress) {
  if (!apiKey) throw new Error('Google Maps API anahtarı gerekli.');
  // Merkez Karşıyaka kıyı + çarşı + Bahçelievler hattını kapsayan 3x3 uydu mozaik (zoom 16)
  const zoom = 16;
  const gridCenters = [];
  // Merkez (-120, -450) civarı: iskele, sahil, çarşı, Anayasa Meydanı, İnsan Hakları ve Bahçelievler
  const baseCenter = toLatLon(-120, -450);
  const sample = mercatorBoundsForTile(baseCenter.lat, baseCenter.lon, zoom, 640);
  const tileW = sample.x1 - sample.x0;
  const tileH = sample.z1 - sample.z0;
  const cols = [-1, 0, 1];
  const rows = [-1, 0, 1];
  const canvas = document.createElement('canvas');
  const tilePx = 640;
  canvas.width = tilePx * cols.length;
  canvas.height = tilePx * rows.length;
  const ctx = canvas.getContext('2d');

  let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
  let loaded = 0;
  const total = cols.length * rows.length;

  for (let ri = 0; ri < rows.length; ri++) {
    for (let ci = 0; ci < cols.length; ci++) {
      const cx = -120 + cols[ci] * tileW;
      const cz = -450 + rows[ri] * tileH;
      const { lat, lon } = toLatLon(cx, cz);
      const bounds = mercatorBoundsForTile(lat, lon, zoom, 640);
      minX = Math.min(minX, bounds.x0);
      minZ = Math.min(minZ, bounds.z0);
      maxX = Math.max(maxX, bounds.x1);
      maxZ = Math.max(maxZ, bounds.z1);
      gridCenters.push({ ri, ci, lat, lon });
    }
  }

  await Promise.all(gridCenters.map(({ ri, ci, lat, lon }) => new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      ctx.drawImage(img, ci * tilePx, ri * tilePx, tilePx, tilePx);
      loaded++;
      onProgress?.(loaded, total);
      resolve();
    };
    img.onerror = () => reject(new Error('Google Uydu görüntüsü indirilemedi (API anahtarını veya Static Maps API iznini kontrol et).'));
    img.src = `https://maps.googleapis.com/maps/api/staticmap?center=${lat.toFixed(6)},${lon.toFixed(6)}&zoom=${zoom}&size=640x640&scale=2&maptype=satellite&key=${encodeURIComponent(apiKey)}`;
  })));

  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return { texture, bounds: [minX, minZ, maxX, maxZ] };
}

export function createGoogleMapController({ getState, onToast, onSatelliteApply }) {
  const panel = document.getElementById('gmap-panel');
  const toggleBtn = document.getElementById('gmap-toggle');
  const closeBtn = document.getElementById('gmap-close');
  const iframe = document.getElementById('gmap-iframe');
  const streetHost = document.getElementById('gmap-street-host');
  const streetFallback = document.getElementById('gmap-street-fallback');
  const streetOpenBtn = document.getElementById('gmap-street-open');
  const coordsEl = document.getElementById('gmap-coords');
  const syncToggle = document.getElementById('gmap-live-sync');
  const snapBtn = document.getElementById('gmap-snap');
  const externalBtn = document.getElementById('gmap-external');
  const keyForm = document.getElementById('gmap-key-form');
  const keyInput = document.getElementById('gmap-api-key');
  const satApplyBtn = document.getElementById('gmap-sat-ground');
  const tabBtns = [...document.querySelectorAll('[data-gmap-tab]')];

  let open = false;
  let activeTab = 'satellite'; // 'satellite' | 'roadmap' | 'street'
  let liveSync = true;
  let lastSyncedPos = null;
  let lastSyncedTab = null;
  let pano = null;
  let apiKey = getStoredKey();
  let satLoaded = false;

  if (keyInput && apiKey) keyInput.value = apiKey;

  function currentAnchor() {
    const st = getState();
    const x = st.mode === 'overview' ? st.orbitTarget[0] : st.position[0];
    const z = st.mode === 'overview' ? st.orbitTarget[2] : st.position[2];
    const yaw = st.mode === 'overview' ? st.orbitTheta : st.yaw;
    const pitch = st.mode === 'overview' ? -0.15 : st.pitch;
    return { x, z, yaw, pitch, ...toLatLon(x, z), bearing: yawToBearing(yaw), pitchDeg: pitchToDeg(pitch) };
  }

  function updateReadout() {
    const a = currentAnchor();
    if (coordsEl) coordsEl.textContent = formatCoords(a.lat, a.lon, a.bearing);
    if (externalBtn) {
      externalBtn.href = activeTab === 'street'
        ? streetViewUrl(a.x, a.z, a.yaw, a.pitch)
        : googleMapsUrl(a.x, a.z, { satellite: activeTab === 'satellite' });
    }
    if (streetOpenBtn) {
      streetOpenBtn.href = streetViewUrl(a.x, a.z, a.yaw, a.pitch);
    }
    return a;
  }

  function embedUrl(a, tab) {
    const t = tab === 'roadmap' ? 'm' : 'k';
    const zoom = tab === 'roadmap' ? 17 : 18;
    return `https://maps.google.com/maps?q=${a.lat.toFixed(6)},${a.lon.toFixed(6)}&ll=${a.lat.toFixed(6)},${a.lon.toFixed(6)}&t=${t}&z=${zoom}&hl=tr&output=embed`;
  }

  async function syncStreetView(a, force = false) {
    if (!apiKey) {
      streetHost.hidden = true;
      streetFallback.hidden = false;
      return;
    }
    try {
      const maps = await loadGoogleMapsApi(apiKey);
      streetFallback.hidden = true;
      streetHost.hidden = false;
      if (!pano) {
        pano = new maps.StreetViewPanorama(streetHost, {
          position: { lat: a.lat, lng: a.lon },
          pov: { heading: a.bearing, pitch: a.pitchDeg },
          zoom: 1,
          addressControl: false,
          fullscreenControl: false,
          motionTracking: false,
        });
      } else {
        const cur = pano.getPosition();
        const moved = !cur || Math.hypot(cur.lat() - a.lat, cur.lng() - a.lon) > 0.00012;
        if (force || moved) pano.setPosition({ lat: a.lat, lng: a.lon });
        pano.setPov({ heading: a.bearing, pitch: a.pitchDeg });
      }
    } catch (err) {
      streetHost.hidden = true;
      streetFallback.hidden = false;
      onToast?.(err.message || 'Sokak Görünümü yüklenemedi.');
    }
  }

  function syncView(force = false) {
    const a = updateReadout();
    if (!open) return;
    if (activeTab === 'street') {
      iframe.hidden = true;
      syncStreetView(a, force);
      return;
    }
    streetHost.hidden = true;
    streetFallback.hidden = true;
    iframe.hidden = false;
    const dist = lastSyncedPos ? Math.hypot(a.x - lastSyncedPos[0], a.z - lastSyncedPos[1]) : Infinity;
    if (force || lastSyncedTab !== activeTab || (liveSync && dist > 26)) {
      iframe.src = embedUrl(a, activeTab);
      lastSyncedPos = [a.x, a.z];
      lastSyncedTab = activeTab;
    }
  }

  function setOpen(next) {
    open = next;
    panel.hidden = !open;
    toggleBtn?.setAttribute('aria-expanded', String(open));
    toggleBtn?.classList.toggle('active', open);
    if (open) syncView(true);
  }

  function setTab(tab) {
    activeTab = tab;
    tabBtns.forEach(b => {
      const active = b.dataset.gmapTab === tab;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', String(active));
    });
    syncView(true);
  }

  toggleBtn?.addEventListener('click', () => setOpen(!open));
  closeBtn?.addEventListener('click', () => setOpen(false));
  tabBtns.forEach(b => b.addEventListener('click', () => setTab(b.dataset.gmapTab)));
  syncToggle?.addEventListener('change', () => {
    liveSync = syncToggle.checked;
    if (liveSync) syncView(true);
  });
  snapBtn?.addEventListener('click', () => syncView(true));

  keyForm?.addEventListener('submit', e => {
    e.preventDefault();
    apiKey = (keyInput?.value || '').trim();
    setStoredKey(apiKey);
    pano = null;
    if (apiKey) {
      onToast?.('Google Maps API anahtarı kaydedildi.');
      if (activeTab === 'street') syncView(true);
    } else {
      onToast?.('API anahtarı temizlendi.');
      syncView(true);
    }
  });

  satApplyBtn?.addEventListener('click', async () => {
    if (!apiKey) {
      onToast?.('Uydu zemin kaplaması için önce Google Maps API anahtarını kaydet.');
      keyInput?.focus();
      return;
    }
    if (satLoaded) {
      onSatelliteApply?.(null);
      satLoaded = false;
      satApplyBtn.textContent = '3D zemine uydu kapla';
      onToast?.('Standart zemin dokusuna dönüldü.');
      return;
    }
    satApplyBtn.disabled = true;
    try {
      const result = await fetchSatelliteGroundTexture(apiKey, (done, total) => {
        satApplyBtn.textContent = `Uydu indiriliyor (${done}/${total})…`;
      });
      onSatelliteApply?.(result);
      satLoaded = true;
      satApplyBtn.textContent = 'Uydu kaplamasını kaldır';
      onToast?.('Google Maps uydu görüntüsü 3D zemine uygulandı.');
    } catch (err) {
      satApplyBtn.textContent = '3D zemine uydu kapla';
      onToast?.(err.message || 'Uydu görüntüsü alınamadı.');
    } finally {
      satApplyBtn.disabled = false;
    }
  });

  // URL'de ?gmapKey=... varsa ve kullanıcı isterse otomatik uydu kaplamayı açabilsin diye hazır tut
  return {
    update: () => syncView(false),
    openTab: tab => { setOpen(true); setTab(tab); },
    isOpen: () => open,
  };
}
