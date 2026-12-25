import * as T from './vendor/three.module.min.js';
import { GLTFLoader } from './vendor/GLTFLoader.js';
import { clone } from './vendor/SkeletonUtils.js';
import { CHARACTERS, KIYAFET_INDEX, makeRun, prepareMotion } from './oyuncu-karakter.js';
import { createRiderPose } from './surus.js';
import { aracModeli } from './bisiklet.js';
import { dress } from './kiyafet.js';
import { registerKeyHandler } from './girdi.js';

// Çok oyunculu (PeerJS / WebRTC). Bir oyuncu oda kurar, ötekiler 5 harfli kodla ona bağlanır.
// Oda sahibi herkesin durumunu toplayıp saniyede 10 kez dağıtır; sahip çıkarsa oda kapanır.
// PeerJS'in ortak sunucusu yalnız tarafları buluşturur. Kütüphane ancak odaya girilince yüklenir.
// Karşıdan gelen hiçbir veriye güvenilmez: temiz* işlevlerinden geçmeyen değer kullanılmaz.
const ON_EK = 'karsiyaka3d-', SURUM = 1, EN_COK = 8, ARALIK = 100, GECIKME = 200, SESSIZ = 75000;
const HARF = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', KOD_BOY = 5, AD_KEY = 'karsiyaka-coklu-ad';
const RENK = ['#e0563f', '#3d8bd4', '#e0a526', '#8a5bc7', '#2f9e6e', '#d4568f', '#4bb3bd', '#b0763a'];
const ARAC = [null, 'bisiklet', 'scooter', 'motor'], FORMA = [null, 'forma', 'tisort'];
const MEVSIM = ['kis', 'bahar', 'yaz', 'sonbahar'], HAVA = ['acik', 'bulutlu', 'ruzgarli', 'yagmur', 'kar'];

// ------------------------------------------------------------------ gelen veriyi temizle
export const temizYazi = (s, n) => typeof s === 'string' ? s.slice(0, n * 4).replace(/[\p{C}\p{Zl}\p{Zp}]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, n) : '';
export const temizAd = s => temizYazi(s, 16) || 'Misafir';
export const temizKod = s => String(s ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, KOD_BOY);
const sec = (v, n) => Number.isInteger(v) && v >= 0 && v < n ? v : 0;
// Durum: [x, ayak y, z, yön, araç, görünür mü, forma, karakter]
export function temizDurum(d) {
  if (!Array.isArray(d) || d.length < 8 || ![0, 1, 2, 3].every(i => Number.isFinite(d[i]))) return null;
  if (Math.abs(d[0]) > 2e4 || Math.abs(d[2]) > 2e4 || d[1] < -20 || d[1] > 400) return null;
  return [d[0], d[1], d[2], Math.atan2(Math.sin(d[3]), Math.cos(d[3])), sec(d[4], ARAC.length), d[5] ? 1 : 0, sec(d[6], FORMA.length), sec(d[7], CHARACTERS.length)];
}
export const temizOrtam = o => o && typeof o === 'object' && Number.isInteger(o.isik) && o.isik >= 0 && o.isik < 4 && MEVSIM.includes(o.mevsim) && HAVA.includes(o.hava) ? { isik: o.isik, mevsim: o.mevsim, hava: o.hava } : null;
const kodUret = () => Array.from(crypto.getRandomValues(new Uint8Array(KOD_BOY)), b => HARF[b % HARF.length]).join('');

let kutuphane = null;
function peerYukle() {
  return kutuphane ??= new Promise((ok, hata) => {
    if (window.Peer) return ok(window.Peer);
    const s = document.createElement('script'); s.src = './vendor/peerjs.min.js';
    s.onload = () => ok(window.Peer); s.onerror = () => { kutuphane = null; s.remove(); hata(new Error('peerjs')); };
    document.head.append(s);
  });
}

const CSS = `
#coklu-btn{position:fixed;left:max(18px,env(safe-area-inset-left));top:max(18px,env(safe-area-inset-top));z-index:21;padding:9px 13px;border:0;border-radius:12px;background:rgba(29,33,31,.86);color:#fff;font:600 13px/1.2 system-ui,sans-serif;cursor:pointer}
#coklu-btn:hover{background:rgba(45,52,49,.95)}#coklu-btn.bagli{background:#2f6b58}#coklu-btn[hidden],#coklu-sohbet[hidden],#coklu-yaz[hidden]{display:none!important}
#coklu-sohbet{position:fixed;left:max(18px,env(safe-area-inset-left));top:64px;z-index:20;width:min(330px,70vw);display:flex;flex-direction:column;gap:4px;pointer-events:none;font:14px/1.35 system-ui,sans-serif}
#coklu-sohbet p{margin:0;padding:5px 10px;border-radius:10px;background:rgba(20,26,24,.74);color:#fff;overflow-wrap:anywhere;width:fit-content;max-width:100%;box-sizing:border-box}
#coklu-yaz{position:fixed;left:50%;bottom:max(90px,calc(env(safe-area-inset-bottom) + 90px));transform:translateX(-50%);z-index:30;width:min(460px,88vw);box-sizing:border-box;padding:12px 14px;border:2px solid #7fd1a6;border-radius:12px;background:rgba(20,26,24,.94);color:#fff;font:16px system-ui,sans-serif}
#coklu-dlg{max-width:min(440px,94vw);width:100%;box-sizing:border-box;border:0;border-radius:18px;padding:22px 24px;background:#f7f3ea;color:#1d2a26;box-shadow:0 24px 60px rgba(0,0,0,.35);font:15px/1.45 system-ui,sans-serif}
#coklu-dlg::backdrop{background:rgba(10,20,18,.55)}#coklu-dlg h2{margin:0 0 6px;font-size:22px}#coklu-dlg p{margin:0 0 12px;color:#4b5a55}
#coklu-dlg label{display:block;margin:10px 0 4px;font-weight:700;font-size:13px}#coklu-dlg [hidden]{display:none!important}
#coklu-dlg input{width:100%;box-sizing:border-box;padding:10px 12px;border:1px solid #b9b39f;border-radius:10px;background:#fff;color:#1d2a26;font:16px system-ui,sans-serif}
#coklu-dlg button{padding:10px 14px;border:0;border-radius:10px;background:#2f6b58;color:#fff;font:700 14px system-ui,sans-serif;cursor:pointer}
#coklu-dlg button.ikinci{background:#e3ded2;color:#1d2a26}#coklu-dlg button:disabled{opacity:.5;cursor:default}
#coklu-dlg .sira{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}#coklu-dlg .sira input{flex:1;width:auto;min-width:0;text-transform:uppercase;letter-spacing:.2em}
#coklu-dlg .kod{font:800 34px ui-monospace,monospace;letter-spacing:.18em;margin:4px 0 8px}#coklu-dlg ul{list-style:none;margin:12px 0;padding:0}
#coklu-dlg li{display:flex;align-items:center;gap:8px;padding:6px 0;border-top:1px solid #e0dac9}#coklu-dlg li span{flex:1;overflow:hidden;text-overflow:ellipsis}#coklu-dlg li i{width:12px;height:12px;border-radius:50%}
#coklu-dlg li button{padding:6px 10px;font-size:12px}#coklu-dlg .durum{min-height:1.4em;margin:10px 0 0;font-weight:600;color:#9a3b22}#coklu-dlg small{display:block;margin-top:10px;color:#5d6a65}
@media(pointer:coarse){#coklu-btn{left:auto;right:max(76px,calc(env(safe-area-inset-right) + 76px))}#coklu-sohbet{top:170px}}`;

const PENCERE = `<h2>Birlikte oyna</h2>
<div data-b="giris"><p>Oda kur ve kodu arkadaşına gönder ya da onun koduyla katıl. Bir odada en çok ${EN_COK} kişi olur.</p>
<label for="coklu-ad">Adın</label><input id="coklu-ad" maxlength="16" autocomplete="off">
<div class="sira"><button data-i="kur">Oda kur</button></div>
<label for="coklu-kod">Oda kodu</label><div class="sira" style="margin-top:0"><input id="coklu-kod" maxlength="${KOD_BOY}" autocomplete="off" autocapitalize="characters" spellcheck="false"><button data-i="katil">Katıl</button></div>
<small>Oyuncular birbirine doğrudan bağlanır, bu yüzden odadakiler IP adresini görebilir. Kodu yalnız tanıdıklarınla paylaş.</small></div>
<div data-b="oda" hidden><p class="rol"></p><div class="kod"></div><div class="sira"><button data-i="kopya">Davet bağlantısını kopyala</button><button class="ikinci" data-i="cik">Odadan çık</button></div><ul></ul>
<small>Sohbet: Enter. Trafik, yayalar ve mini oyunlar her oyuncuda ayrı çalışır.</small><div class="sira"><button class="ikinci" data-i="yaz">Mesaj yaz</button></div></div>
<p class="durum" role="status"></p><div class="sira"><button class="ikinci" data-i="kapat">Kapat</button></div>`;

/**
 * benim(): { x, y, z, yon, arac, gorunur, forma, karakter } oyuncunun o anki durumu
 * ortam: { al(): {isik, mevsim, hava}, uygula(o) }; git(x, y, z): arkadaşın yanına ışınlar
 */
export function createCoklu({ scene, camera, toast, benim, ortam, git, serbest, gorunsun, birak = () => { } }) {
  const el = (t, o) => Object.assign(document.createElement(t), o);
  document.head.append(el('style', { textContent: CSS }));
  const btn = el('button', { id: 'coklu-btn', type: 'button', hidden: true }), sohbet = el('div', { id: 'coklu-sohbet', hidden: true });
  const yaz = el('input', { id: 'coklu-yaz', maxLength: 120, placeholder: 'Mesaj yaz, Enter ile gönder', hidden: true, autocomplete: 'off' }), dlg = el('dialog', { id: 'coklu-dlg', innerHTML: PENCERE });
  sohbet.setAttribute('aria-live', 'polite'); yaz.setAttribute('aria-label', 'Sohbet mesajı'); dlg.setAttribute('aria-label', 'Birlikte oyna');
  document.body.append(btn, sohbet, yaz, dlg);
  const $ = s => dlg.querySelector(s), adEl = $('#coklu-ad'), kodEl = $('#coklu-kod'), durum = s => { $('.durum').textContent = s; };
  try { adEl.value = temizYazi(localStorage.getItem(AD_KEY) || '', 16); } catch { }

  // ---------------------------------------------------------------- oturum
  let peer = null, sahip = false, kod = '', ben = 0, adim = '', kapi = null, sayac = 0, zaman = 0, sonYay = 0, ortamYazi = '', oturum = 0;
  const hatlar = new Map();   // sahipte: bağlantı -> { id, ad, d, son, hak, hakT }
  const uzak = new Map();     // herkeste: id -> uzaktaki oyuncunun sahnedeki hâli
  const bagli = () => !!peer && (sahip ? !!kod : ben > 0);
  const yolla = (h, m) => { if (h?.open && (h.dataChannel?.bufferedAmount || 0) < 65536) try { h.send(m); } catch { } };
  const herkese = m => { for (const [h, o] of hatlar) if (o.id) yolla(h, m); };

  function durumum() {
    const b = benim(), f = v => Math.round(v * 100) / 100;
    return temizDurum([f(b.x), f(b.y), f(b.z), f(b.yon), Math.max(0, ARAC.indexOf(b.arac)), b.gorunur ? 1 : 0, Math.max(0, FORMA.indexOf(b.forma)), Math.max(0, CHARACTERS.findIndex(c => c.id === b.karakter))]);
  }
  const ortamim = () => { const o = temizOrtam(ortam.al()); return o && { t: 'ortam', ...o }; };

  function yay(simdi) { // sahip: herkesin son durumu tek pakette
    if (simdi - sonYay < ARALIK * .9) return; sonYay = simdi;
    const l = [[1, adim, durumum()]];
    for (const o of hatlar.values()) if (o.id) l.push([o.id, o.ad, o.d]);
    herkese({ t: 'l', l });
    const o = ortamim(), s = JSON.stringify(o); if (o && s !== ortamYazi) { ortamYazi = s; herkese(o); }
  }
  function tik() {
    const simdi = performance.now();
    if (sahip) {
      for (const [h, o] of hatlar) if (simdi - o.son > SESSIZ) { hatlar.delete(h); h.close(); if (o.id) ayrildi(o); }
      yay(simdi);
    } else if (ben) { const d = durumum(); if (d) yolla(kapi, { t: 'd', d }); }
  }
  function ayrildi(o) { sil(o.id); bildir(`${o.ad} ayrıldı.`); herkese({ t: 'bilgi', ad: o.ad, g: 0 }); }

  function misafir(h) { // sahip tarafında yeni bağlantı
    const o = { id: 0, ad: '', d: null, son: performance.now(), hak: 5, hakT: 0, paket: 0, paketT: 0 };
    if (hatlar.size >= EN_COK + 4) { h.close(); return; }
    hatlar.set(h, o);
    h.on('data', m => {
      const simdi = performance.now();
      if (simdi - o.paketT > 1000) { o.paketT = simdi; o.paket = 0; }
      if (++o.paket > 40 || !m || typeof m !== 'object' || !hatlar.has(h)) return; // sel gibi gelen paket yok sayılır
      o.son = simdi;
      if (m.t === 'merhaba' && !o.id) {
        const dolu = [...hatlar.values()].filter(x => x.id).length + 1 >= EN_COK;
        if (dolu || m.v !== SURUM) { yolla(h, { t: 'red', n: dolu ? 'dolu' : 'surum' }); hatlar.delete(h); setTimeout(() => h.close(), 800); return; }
        o.id = ++sayac; o.ad = temizAd(m.ad);
        yolla(h, { t: 'hosgeldin', id: o.id }); const e = ortamim(); if (e) yolla(h, e);
        bildir(`${o.ad} katıldı.`); for (const [k, x] of hatlar) if (x.id && x !== o) yolla(k, { t: 'bilgi', ad: o.ad, g: 1 });
        ekle(o.id, o.ad); listele();
      } else if (m.t === 'd' && o.id) { const d = temizDurum(m.d); if (d) { o.d = d; isle(o.id, o.ad, d); yay(simdi); } }
      else if (m.t === 'yaz' && o.id) {
        o.hak = Math.min(5, o.hak + (simdi - o.hakT) / 1200); o.hakT = simdi; if (o.hak < 1) return; o.hak--;
        const s = temizYazi(m.m, 120); if (s) { herkese({ t: 'yaz', id: o.id, ad: o.ad, m: s }); konustu(o.id, o.ad, s); }
      }
    });
    const bitti = () => { if (hatlar.delete(h) && o.id) ayrildi(o); };
    h.on('close', bitti); h.on('error', bitti);
  }
  function sahipten(m) { // misafir tarafında gelen paket
    if (!m || typeof m !== 'object') return;
    if (m.t === 'hosgeldin' && !ben && Number.isInteger(m.id) && m.id > 1) { ben = m.id; durum(''); bildir('Odaya katıldın. Sohbet: Enter.'); dlg.close(); listele(); }
    else if (m.t === 'red') bitir(m.n === 'dolu' ? 'Oda dolu.' : 'Oyun sürümleri farklı. İkiniz de sayfayı yenileyin.');
    else if (!ben) return;
    else if (m.t === 'l' && Array.isArray(m.l)) {
      const var_ = new Set();
      for (const s of m.l.slice(0, EN_COK)) {
        if (!Array.isArray(s) || !Number.isInteger(s[0]) || s[0] < 1 || s[0] === ben) continue;
        var_.add(s[0]); const ad = temizAd(s[1]), d = temizDurum(s[2]); ekle(s[0], ad); if (d) isle(s[0], ad, d);
      }
      for (const id of [...uzak.keys()]) if (!var_.has(id)) sil(id);
    } else if (m.t === 'yaz') { const s = temizYazi(m.m, 120); if (s) konustu(m.id, temizAd(m.ad), s); }
    else if (m.t === 'bilgi') bildir(`${temizAd(m.ad)} ${m.g ? 'katıldı' : 'ayrıldı'}.`);
    else if (m.t === 'ortam') { const o = temizOrtam(m); if (o) ortam.uygula(o); }
  }

  const HATA = { 'peer-unavailable': 'Bu kodla açık bir oda yok.', 'browser-incompatible': 'Tarayıcın bu bağlantıyı desteklemiyor.', network: 'Buluşma sunucusuna ulaşılamadı. İnternetini kontrol et.', 'server-error': 'Buluşma sunucusu yanıt vermiyor. Biraz sonra dene.', webrtc: 'Doğrudan bağlantı kurulamadı.' };
  async function basla(kurucu, istenen = '') {
    bitir(); adim = temizAd(adEl.value); try { localStorage.setItem(AD_KEY, adim); } catch { }
    const no = ++oturum; durum('Bağlanıyor…'); mesgul(true);
    let Peer; try { Peer = await peerYukle(); } catch { if (no === oturum) bitir('Bağlantı kütüphanesi yüklenemedi.'); return; }
    if (no !== oturum) return;
    sahip = kurucu; const aday = kurucu ? kodUret() : istenen;
    const p = peer = kurucu ? new Peer(ON_EK + aday) : new Peer();
    const gecerli = () => p === peer, sure = setTimeout(() => { if (gecerli() && !bagli()) bitir('Bağlantı zaman aşımına uğradı. Oda açık mı, internetin çalışıyor mu?'); }, 25000);
    p.on('open', () => {
      if (!gecerli()) return;
      if (kurucu) { if (kod) return; kod = aday; ben = sayac = 1; mesgul(false); durum(''); clearTimeout(sure); listele(); }
      else if (!kapi) {
        kod = aday; const h = kapi = p.connect(ON_EK + aday, { reliable: true, serialization: 'json' });
        h.on('open', () => { if (gecerli()) yolla(h, { t: 'merhaba', v: SURUM, ad: adim }); });
        h.on('data', m => { if (gecerli()) { sonSes = performance.now(); sahipten(m); if (ben) { clearTimeout(sure); mesgul(false); } } });
        h.on('close', () => { if (gecerli()) bitir('Oda kapandı ya da bağlantı koptu.'); });
        h.on('error', () => { if (gecerli()) bitir(HATA.webrtc); });
      }
    });
    p.on('connection', h => { if (gecerli() && sahip) misafir(h); else h.close(); });
    // Buluşma sunucusu koparsa kurulu bağlantılar sürer; oda yeni oyuncu alabilsin diye yeniden bağlanılır.
    p.on('disconnected', () => { if (gecerli() && sahip && kod) setTimeout(() => { if (gecerli() && p.disconnected && !p.destroyed) try { p.reconnect(); } catch { } }, 4000); });
    p.on('error', e => { if (!gecerli()) return; if (e.type === 'unavailable-id' && !kod) { clearTimeout(sure); basla(true); return; } if (!bagli() || p.destroyed) bitir(HATA[e.type] || 'Bağlantı kurulamadı.'); });
    sonSes = performance.now(); clearInterval(zaman);
    zaman = setInterval(() => { if (!gecerli()) return; if (!sahip && ben && performance.now() - sonSes > SESSIZ) bitir('Oda sahibi yanıt vermiyor.'); else tik(); }, ARALIK);
  }
  let sonSes = 0;
  function bitir(neden = '') {
    const p = peer, vardi = bagli(); oturum++; peer = null; clearInterval(zaman);
    for (const id of [...uzak.keys()]) sil(id);
    hatlar.clear(); kapi = null; kod = ''; ben = sayac = 0; sahip = false; ortamYazi = ''; sonYay = 0;
    try { p?.destroy(); } catch { }
    mesgul(false); durum(neden); yaz.hidden = true; listele(); if (vardi && neden) toast(neden);
  }
  addEventListener('pagehide', () => { try { peer?.destroy(); } catch { } });

  // ---------------------------------------------------------------- pencere ve sohbet
  function mesgul(v) { for (const i of ['kur', 'katil']) $(`[data-i=${i}]`).disabled = v; }
  function listele() {
    const b = bagli(); $('[data-b=giris]').hidden = b; $('[data-b=oda]').hidden = !b;
    btn.textContent = b ? `👥 ${uzak.size + 1} · ${kod}` : '👥 Birlikte oyna'; btn.classList.toggle('bagli', b);
    if (!b) return;
    $('.kod').textContent = kod; $('.rol').textContent = sahip ? 'Oda senin. Sen çıkınca oda kapanır.' : 'Bir arkadaşının odasındasın. Işık, mevsim ve hava oda sahibininkiyle aynı olur.';
    const satir = (id, ad, u) => {
      const li = el('li'), nokta = el('i'), s = el('span', { textContent: ad }); nokta.style.background = RENK[id % RENK.length]; li.append(nokta, s);
      if (u) { const g = el('button', { type: 'button', textContent: 'Yanına git' }); g.onclick = () => { dlg.close(); const d = u.kayit.at(-1)?.d; if (!d || !git(d[0], d[1], d[2])) toast('Şu an oraya gidilemiyor.'); }; li.append(g); }
      return li;
    };
    $('ul').replaceChildren(satir(ben, adim + ' (sen)'), ...[...uzak].map(([id, u]) => satir(id, u.ad, u)));
  }
  function ac() { birak(); listele(); if (!dlg.open) dlg.showModal(); }
  function bildir(s, ad, renk) {
    const p = el('p'); if (ad) { const b = el('b', { textContent: ad + ': ' }); b.style.color = renk; p.append(b); }
    p.append(s); sohbet.append(p); while (sohbet.children.length > 6) sohbet.firstChild.remove(); setTimeout(() => p.remove(), 14000);
  }
  function konustu(id, ad, s) { bildir(s, ad, RENK[sec(id, 1e9) % RENK.length]); const u = uzak.get(id); if (u) { u.soz = s; u.sozT = performance.now() + 7000; etiket(u); } }
  function gonder(s) {
    s = temizYazi(s, 120); if (!s || !bagli()) return;
    if (sahip) { herkese({ t: 'yaz', id: 1, ad: adim, m: s }); konustu(1, adim, s); } else yolla(kapi, { t: 'yaz', m: s });
  }
  function yazAc() { if (!bagli() || !serbest()) return false; birak(); yaz.hidden = false; yaz.value = ''; yaz.focus(); return true; }
  const yazKapat = () => { yaz.hidden = true; yaz.blur(); };
  yaz.addEventListener('keydown', e => { e.stopPropagation(); if (e.isComposing) return; if (e.code === 'Enter' || e.code === 'NumpadEnter') { gonder(yaz.value); yazKapat(); } else if (e.code === 'Escape') yazKapat(); });
  yaz.addEventListener('blur', () => { yaz.hidden = true; });
  dlg.addEventListener('keydown', e => { if (e.code !== 'Escape') e.stopPropagation(); if (e.code === 'Enter' && e.target === kodEl) $('[data-i=katil]').click(); });
  kodEl.addEventListener('input', () => { kodEl.value = temizKod(kodEl.value); });
  btn.onclick = () => { btn.blur(); ac(); };
  dlg.addEventListener('click', async e => {
    const i = e.target.dataset?.i;
    if (i === 'kapat') dlg.close(); else if (i === 'kur') basla(true); else if (i === 'cik') { bitir(); toast('Odadan çıktın.'); } else if (i === 'yaz') { dlg.close(); yazAc(); }
    else if (i === 'katil') { const k = temizKod(kodEl.value); if (k.length === KOD_BOY) basla(false, k); else durum(`Oda kodu ${KOD_BOY} karakter olmalı.`); }
    else if (i === 'kopya') {
      const a = new URL(location.href); a.search = ''; a.hash = ''; a.searchParams.set('oda', kod);
      try { await navigator.clipboard.writeText(a.href); durum('Bağlantı kopyalandı.'); } catch { durum(a.href); }
    }
  });
  registerKeyHandler(1, e => (e.code === 'Enter' || e.code === 'NumpadEnter') && !e.repeat && !e.target.closest?.('button,a') && bagli() && yazAc());

  // ---------------------------------------------------------------- sahnedeki oyuncular
  const yukleyici = new GLTFLoader(), modeller = new Map();
  const model = i => {
    const c = CHARACTERS[i]; if (!modeller.has(c.id)) modeller.set(c.id, yukleyici.loadAsync(c.dosya || `./models/yayalar/${c.id}.glb`).then(g => {
      const walk = g.animations.find(a => a.name === 'Walk'), idle = g.animations.find(a => a.name === 'Idle'), adim = prepareMotion(walk); prepareMotion(idle); c.hazirla?.(g.scene);
      return { scene: g.scene, walk, idle, run: makeRun(walk), adim };
    }).catch(e => { modeller.delete(c.id); throw e; }));
    return modeller.get(c.id);
  };
  function ekle(id, ad) {
    if (uzak.has(id)) return;
    const kok = new T.Group(), egim = new T.Group(), cv = el('canvas', { width: 512, height: 160 }), doku = new T.CanvasTexture(cv); kok.add(egim); kok.visible = false; doku.colorSpace = T.SRGBColorSpace;
    const isim = new T.Sprite(new T.SpriteMaterial({ map: doku, transparent: true, depthWrite: false, fog: false, toneMapped: false })); isim.center.set(.5, 0); isim.visible = false; scene.add(kok, isim);
    const u = { id, ad, kok, egim, isim, cv, doku, kayit: [], hiz: 0, w: { idle: 1, walk: 0, run: 0 }, karakter: -1, forma: 0, arac: null, poz: createRiderPose(), krank: 0, gidon: 0, it: 0 };
    uzak.set(id, u); etiket(u); listele();
  }
  function isle(id, ad, d) {
    const u = uzak.get(id); if (!u) return;
    if (u.ad !== ad) { u.ad = ad; etiket(u); listele(); }
    u.kayit.push({ t: performance.now(), d }); if (u.kayit.length > 30) u.kayit.shift();
    if (u.karakter !== d[7]) karakter(u, d[7]);
    if (u.forma !== d[6]) { u.forma = d[6]; giyin(u); }
    if ((u.arac?.kind || null) !== ARAC[d[4]]) arac(u, d[4]);
  }
  async function karakter(u, i) {
    u.karakter = i; let a; try { a = await model(i); } catch (e) { console.warn('Oyuncu modeli yüklenemedi', e?.message || e); return; }
    if (uzak.get(u.id) !== u || u.karakter !== i) return;
    if (u.kisi) { u.kisi.mixer.stopAllAction(); u.egim.remove(u.kisi.root); u.kisi.root.traverse(o => o.skeleton?.dispose()); }
    const root = clone(a.scene), mixer = new T.AnimationMixer(root), act = {};
    root.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } });
    for (const k of ['idle', 'walk', 'run']) act[k] = mixer.clipAction(a[k]).play().setEffectiveWeight(u.w[k]);
    const parca = CHARACTERS[i].hazirla ? null : root.getObjectByName('Outfit_original'), asil = parca?.material;
    u.kisi = { root, mixer, act, hizi: a.adim / a.walk.duration, parca, asil, giydir: null }; u.egim.add(root); giyin(u);
  }
  function giyin(u) {
    const k = u.kisi; if (!k?.parca) return; const f = FORMA[u.forma];
    if (!f) { k.parca.material = k.asil; return; }
    if (!k.giydir) { k.parca.material = k.asil; k.giydir = dress(k.root, KIYAFET_INDEX[CHARACTERS[u.karakter].id] ?? 0); k.giyim = k.parca.material; }
    k.parca.material = k.giyim; k.giydir(f === 'forma' ? { shirt: 0x0f7a3d, pants: 0x1c2822, shoe: 0x222222, pattern: 2 } : { shirt: 0xf4f1e6, pants: 0x243448, shoe: 0xe6e2da, pattern: 0 });
  }
  function arac(u, i) {
    if (u.arac) { scene.remove(u.arac.group); u.arac = null; u.egim.position.set(0, 0, 0); }
    if (ARAC[i]) { u.arac = { kind: ARAC[i], ...aracModeli(ARAC[i], u.id) }; u.arac.group.visible = false; scene.add(u.arac.group); }
  }
  function etiket(u) { // ad ve son söz; metin tuvale çizilir
    const g = u.cv.getContext('2d'); g.clearRect(0, 0, 512, 160); g.textAlign = 'center'; g.textBaseline = 'middle';
    const kutu = (s, y, h, font, zemin) => { g.font = font; const w = Math.min(500, g.measureText(s).width + 36); g.fillStyle = zemin; g.beginPath(); g.roundRect(256 - w / 2, y, w, h, 16); g.fill(); g.fillStyle = '#fff'; g.fillText(s, 256, y + h / 2 + 2, 470); };
    if (u.soz) kutu(u.soz.length > 34 ? u.soz.slice(0, 33) + '…' : u.soz, 16, 58, '600 30px system-ui,sans-serif', 'rgba(20,26,24,.86)');
    kutu(u.ad, 88, 62, '700 38px system-ui,sans-serif', RENK[u.id % RENK.length]); u.doku.needsUpdate = true;
  }
  function sil(id) {
    const u = uzak.get(id); if (!u) return; uzak.delete(id); arac(u, 0);
    u.kisi?.mixer.stopAllAction(); u.kisi?.root.traverse(o => o.skeleton?.dispose()); u.doku.dispose(); u.isim.material.dispose(); scene.remove(u.kok, u.isim); listele();
  }

  // ---------------------------------------------------------------- her kare
  function hareket(u, dt, simdi) {
    const K = u.kayit, t = simdi - GECIKME; if (!K.length) return;
    while (K.length > 2 && K[1].t <= t) K.shift();
    const a = K[0], b = K[1] || a, k = b === a ? 0 : T.MathUtils.clamp((t - a.t) / Math.max(1, b.t - a.t), 0, 1), uzakta = Math.hypot(b.d[0] - a.d[0], b.d[2] - a.d[2]) > 15;
    const f = i => uzakta ? b.d[i] : a.d[i] + (b.d[i] - a.d[i]) * k, ara = v => Math.atan2(Math.sin(v), Math.cos(v));
    const x = f(0), y = f(1), z = f(2), yon = a.d[3] + ara(b.d[3] - a.d[3]) * k, P = u.kok.position, gez = Math.hypot(x - P.x, z - P.z), h = gez > 6 ? 0 : gez / Math.max(dt, .001), donus = ara(yon - (u.yon ?? yon)); u.yon = yon;
    u.hiz += (h - u.hiz) * Math.min(1, dt * 9); P.set(x, y, z); u.kok.rotation.set(0, yon, 0);
    const d = Math.hypot(x - camera.position.x, y - camera.position.y, z - camera.position.z), gor = !!b.d[5], yakin = gor && d < 260;
    u.kok.visible = yakin; if (u.arac) u.arac.group.visible = yakin;
    if (u.soz && simdi > u.sozT) { u.soz = ''; etiket(u); }
    const s = T.MathUtils.clamp(d * .15, 1.1, 24); u.isim.visible = d < 400 && gorunsun(); u.isim.position.set(x, y + (gor ? 1.95 : 2.6), z); u.isim.scale.set(s, s * 160 / 512, 1);
    const c = u.kisi; if (!yakin || !c) return;
    const bin = u.arac, kos = !bin && u.hiz > 3.6, yuru = !bin && !kos && u.hiz > .4;
    for (const [n, v] of [['idle', !kos && !yuru], ['walk', yuru], ['run', kos]]) { u.w[n] += (v - u.w[n]) * Math.min(1, dt * 8); c.act[n].setEffectiveWeight(u.w[n]); }
    c.act.walk.timeScale = T.MathUtils.clamp(u.hiz / c.hizi, .6, 2.4); c.act.run.timeScale = T.MathUtils.clamp(u.hiz / (c.hizi * 1.9), .8, 3.2);
    u.egim.rotation.x += ((kos ? .13 : 0) - u.egim.rotation.x) * Math.min(1, dt * 6);
    u.poz.restore(c.root); c.mixer.update(dt);
    if (!bin) return;
    const oran = Math.min(1, u.hiz / 14), oran2 = Math.min(1, dt * 7), hizla = u.hiz > .6;
    u.gidon += (T.MathUtils.clamp(donus / Math.max(dt, .001) * .28 / (1 + u.hiz * .12), -.5, .5) - u.gidon) * oran2; if (hizla) u.krank += dt * (3.5 + 6.5 * oran);
    bin.group.position.set(x, y, z); bin.group.rotation.set(0, yon - Math.PI, 0); bin.steer.rotation.y = u.gidon; if (bin.crank) bin.crank.rotation.x = -u.krank;
    for (const w of bin.wheels) w.rotation.x -= u.hiz * dt / bin.radius;
    u.poz.apply(c.root, u.kok, u.egim, { v: bin, k: 1, vel: oran, accel: 0, steer: u.gidon, crank: u.krank, push: 0, pushPh: 0 });
  }
  function update(dt) {
    const g = gorunsun(); btn.hidden = !g; sohbet.hidden = !g || !bagli();
    const simdi = performance.now(); for (const u of uzak.values()) hareket(u, dt, simdi);
  }

  listele();
  // ?oda=KOD davetinde pencere kod yazılı açılır; bağlanmak için yine "Katıl"a basılır.
  const davet = temizKod(new URLSearchParams(location.search).get('oda'));
  if (davet.length === KOD_BOY) { kodEl.value = davet; durum('Davet kodun hazır. Adını yazıp Katıl düğmesine bas.'); }
  return {
    update, ac, get davet() { return davet.length === KOD_BOY; }, get bagli() { return bagli(); }, get kod() { return kod; }, get oyuncular() { return uzak; },
    noktalar: () => [...uzak.values()].filter(u => u.kayit.length).map(u => ({ x: u.kok.position.x, z: u.kok.position.z, color: RENK[u.id % RENK.length], label: u.ad[0].toLocaleUpperCase('tr'), edge: true })),
  };
}
