// "İzmir Cepte" Akıllı Telefon Arayüzü:
// T tuşu veya sağ alttaki telefon düğmesiyle açılır.
// Sol alttaki dağınık yüzen düğmeleri tek bir telefon menüsünde toplar;
// İzmir Günlüğü (görevler), Çanta & Gardırop, Cüzdan & İstatistik ve Profil/Kayıt uygulamalarını sunar.
import { wallet, tl } from './cuzdan.js';
import { fame, titleOf } from './olaylar.js';
import { QUESTS, goldSellPrice, goldRate, fameDiscount } from './profil.js';

const CSS = `
body.phone-hud #quick-row,
body.phone-hud #taxi-call { display: none !important; }
#phone-btn {
  position: fixed; right: max(20px, env(safe-area-inset-right)); bottom: max(20px, env(safe-area-inset-bottom)); z-index: 21;
  display: flex; align-items: center; gap: 8px; padding: 10px 14px; border: 1px solid rgba(255,255,255,.22); border-radius: 16px;
  background: rgba(24, 38, 34, .9); color: #f6f4ea; font: 600 13px/1.2 system-ui, sans-serif;
  box-shadow: 0 8px 24px rgba(0,0,0,.3); backdrop-filter: blur(12px); cursor: pointer;
}
#phone-btn:hover { background: #284f3e; transform: translateY(-1px); }
#phone-btn kbd { padding: 2px 6px; border-radius: 5px; background: rgba(255,255,255,.16); color: #e2ebd8; font: 600 11px ui-monospace, monospace; border: 0; height: auto; }
#phone-btn .ph-badge { min-width: 18px; height: 18px; padding: 0 5px; border-radius: 99px; background: #e8b21a; color: #1d241f; font: 800 11px/18px system-ui; text-align: center; }
#phone-btn[hidden] { display: none !important; }
#clock-hud {
  position: fixed; right: max(20px, env(safe-area-inset-right)); bottom: max(68px, calc(env(safe-area-inset-bottom) + 68px)); z-index: 20;
  padding: 5px 11px; border-radius: 10px; background: rgba(24, 38, 34, .78); color: #eef2e6;
  font: 600 11.5px/1.2 system-ui, sans-serif; backdrop-filter: blur(8px); pointer-events: none; font-variant-numeric: tabular-nums;
}
#clock-hud[hidden] { display: none !important; }

dialog#izmir-phone {
  width: min(410px, 94vw); max-height: min(740px, 90dvh); padding: 0; border: 3px solid #1e2824; border-radius: 28px;
  background: #f5f3ea; color: #1d2a24; box-shadow: 0 28px 80px rgba(0,0,0,.5); overflow: hidden;
  font: 13px/1.4 system-ui, -apple-system, sans-serif;
}
dialog#izmir-phone::backdrop { background: rgba(10, 22, 18, .55); backdrop-filter: blur(6px); }
.ph-shell { display: flex; flex-direction: column; height: min(680px, 88dvh); }
.ph-status {
  display: flex; align-items: center; justify-content: space-between; padding: 10px 18px 8px;
  background: #1b3028; color: #e9efe2; font-size: 11px; font-weight: 600;
}
.ph-status strong { font-size: 13px; letter-spacing: -.2px; }
.ph-close { border: 0; background: rgba(255,255,255,.14); color: #fff; width: 28px; height: 28px; border-radius: 50%; font-size: 15px; cursor: pointer; }
.ph-close:hover { background: rgba(255,255,255,.25); }
.ph-buffs { display: flex; gap: 6px; flex-wrap: wrap; padding: 6px 14px; background: #264236; color: #d8f2b8; font-size: 11px; font-weight: 600; }
.ph-buffs:empty { display: none; }
.ph-buffs span { background: rgba(255,255,255,.12); padding: 2px 8px; border-radius: 99px; }

.ph-body { flex: 1; overflow-y: auto; padding: 14px 16px; display: flex; flex-direction: column; gap: 12px; }
.ph-nav {
  display: grid; grid-template-columns: repeat(5, 1fr); gap: 2px; padding: 6px 8px calc(8px + env(safe-area-inset-bottom));
  background: #eae6d8; border-top: 1px solid #d5cfbe;
}
.ph-nav button {
  display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 6px 2px; border-radius: 10px;
  font-size: 10px; font-weight: 600; color: #4c5a52; background: transparent; cursor: pointer;
}
.ph-nav button span:first-child { font-size: 17px; line-height: 1.1; }
.ph-nav button.on { background: #284f3e; color: #f6f8ef; }

.ph-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 9px; }
.ph-app {
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 5px;
  padding: 13px 6px; border-radius: 15px; background: #fff; border: 1px solid #e3dece;
  text-align: center; cursor: pointer; box-shadow: 0 2px 6px rgba(0,0,0,.04);
}
.ph-app:hover { background: #ebf1e3; border-color: #9eb79a; }
.ph-app i { font-style: normal; font-size: 24px; line-height: 1; }
.ph-app b { font-size: 11.5px; color: #1d2a24; }
.ph-app small { font-size: 10px; color: #6c7a70; }

.ph-card { background: #fff; border: 1px solid #e3dece; border-radius: 14px; padding: 11px 12px; display: flex; flex-direction: column; gap: 6px; }
.ph-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.ph-h { margin: 2px 0 0; font-size: 12px; font-weight: 700; letter-spacing: .5px; text-transform: uppercase; color: #52685b; }
.ph-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.ph-chips button { padding: 5px 10px; border-radius: 99px; background: #e8e4d6; color: #2b3a32; font-size: 11.5px; font-weight: 600; }
.ph-chips button.on { background: #284f3e; color: #fff; }
.ph-btn { padding: 7px 12px; border-radius: 10px; background: #284f3e; color: #fff; font-size: 12px; font-weight: 600; cursor: pointer; }
.ph-btn.alt { background: #7a5a2f; }
.ph-btn.danger { background: #9c2b2b; }
.ph-btn.ghost { background: #e4dfd0; color: #26352e; }
.ph-btn:disabled { opacity: .45; cursor: not-allowed; }

.ph-quest { background: #fff; border: 1px solid #e3dece; border-radius: 14px; padding: 10px 12px; }
.ph-quest.done { background: #eef6e9; border-color: #9ec494; }
.ph-quest-top { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }
.ph-quest-top b { font-size: 13px; }
.ph-quest-top span { font-size: 11px; font-weight: 700; color: #2f6a4f; }
.ph-quest p { margin: 4px 0 7px; font-size: 11.5px; color: #5b695f; }
.ph-bar { height: 6px; border-radius: 99px; background: #e2ded0; overflow: hidden; }
.ph-bar i { display: block; height: 100%; background: #2f6a4f; }

.ph-hist { display: flex; flex-direction: column; gap: 4px; max-height: 220px; overflow-y: auto; }
.ph-hist-item { display: flex; justify-content: space-between; font-size: 12px; padding: 5px 0; border-bottom: 1px dashed #e6e1d3; }
.ph-hist-item .plus { color: #287544; font-weight: 700; }
.ph-hist-item .minus { color: #a8382b; font-weight: 700; }
`;

export function createPhone({
  profile,
  isHud,
  canOpen,
  release,
  actions,
  toast = () => {}
}) {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.append(style);
  document.body.classList.add('phone-hud');

  const btn = document.createElement('button');
  btn.id = 'phone-btn';
  btn.type = 'button';
  btn.hidden = true;
  btn.innerHTML = '<span>📱</span><span>İzmir Cepte</span><span class="ph-badge" hidden></span><kbd>T</kbd>';
  document.body.append(btn);

  const clockHud = document.createElement('div');
  clockHud.id = 'clock-hud';
  clockHud.hidden = true;
  document.body.append(clockHud);

  const dlg = document.createElement('dialog');
  dlg.id = 'izmir-phone';
  dlg.setAttribute('aria-label', 'İzmir Cepte Akıllı Telefon');
  dlg.innerHTML = `
    <div class="ph-shell">
      <div class="ph-status">
        <div><strong>İzmir Cepte</strong> · <span class="ph-bal"></span></div>
        <button class="ph-close" type="button" aria-label="Kapat">✕</button>
      </div>
      <div class="ph-buffs"></div>
      <div class="ph-body"></div>
      <nav class="ph-nav" aria-label="Telefon uygulamaları">
        <button type="button" data-tab="apps"><span>📱</span><span>Uygulamalar</span></button>
        <button type="button" data-tab="quests"><span>📋</span><span>Günlük</span></button>
        <button type="button" data-tab="bag"><span>🎒</span><span>Çanta</span></button>
        <button type="button" data-tab="stats"><span>💳</span><span>Cüzdan</span></button>
        <button type="button" data-tab="profile"><span>👤</span><span>Profil</span></button>
      </nav>
    </div>`;
  document.body.append(dlg);

  const body = dlg.querySelector('.ph-body');
  const balEl = dlg.querySelector('.ph-bal');
  const buffsEl = dlg.querySelector('.ph-buffs');
  const badgeEl = btn.querySelector('.ph-badge');
  let tab = 'apps';
  let resetConfirm = false;

  const TABS = ['apps', 'quests', 'bag', 'stats', 'profile'];

  function updateStatus() {
    balEl.textContent = `${tl(wallet.balance)} · ${titleOf(fame.value)}`;
    const buffs = profile.activeBuffs;
    buffsEl.innerHTML = buffs.map(b => `<span>${b}</span>`).join('');
  }

  function render() {
    updateStatus();
    for (const b of dlg.querySelectorAll('.ph-nav button')) {
      b.classList.toggle('on', b.dataset.tab === tab);
    }
    body.innerHTML = '';

    if (tab === 'apps') renderApps();
    else if (tab === 'quests') renderQuests();
    else if (tab === 'bag') renderBag();
    else if (tab === 'stats') renderStats();
    else renderProfile();
  }

  function renderApps() {
    const grid = document.createElement('div');
    grid.className = 'ph-grid';
    const items = [
      { icon: '🚕', name: 'Taksi Çağır', sub: 'Kısayol: J', fn: () => { dlg.close(); actions.taxi(); } },
      { icon: '🦪', name: 'Midye Tezgâhı', sub: 'Kısayol: M (sahilde)', fn: () => { dlg.close(); actions.mussel?.(); } },
      { icon: '🏠', name: 'Eve Git', sub: 'Kısayol: I', fn: () => { dlg.close(); actions.home(); } },
      { icon: '🛋', name: 'Ev Kataloğu', sub: 'Eşya al / diz', fn: () => { dlg.close(); actions.furniture(); } },
      { icon: '👥', name: 'Birlikte Oyna', sub: 'Oda kur / katıl', fn: () => { dlg.close(); actions.coklu?.(); } },
      { icon: '🧑', name: 'Karakter', sub: 'Model seç', fn: () => { dlg.close(); actions.character(); } },
      { icon: '👁', name: actions.isThirdPerson() ? 'FPS Geç' : '3. Şahıs', sub: 'Kısayol: F1 / P', fn: () => { actions.toggleView(); render(); } },
      { icon: '🗺', name: 'Google Harita', sub: 'Uydu & Sokak', fn: () => { dlg.close(); actions.gmap(); } },
      { icon: '📷', name: 'Fotoğraf Modu', sub: 'Kısayol: F9', fn: () => { dlg.close(); actions.photo?.(); } },
      { icon: '🖼', name: '3D Albüm', sub: 'Çekilen kareler', fn: () => { dlg.close(); actions.album?.(); } },
      { icon: actions.isSoundOn() ? '🔊' : '🔇', name: 'Ortam Sesi', sub: actions.isSoundOn() ? 'Açık' : 'Kapalı', fn: async () => { await actions.toggleSound(); render(); } },
      { icon: '📻', name: 'Körfez Radyosu', sub: actions.isRadioOn?.() ? 'Çalıyor' : 'Kapalı', fn: async () => { await actions.toggleRadio?.(); render(); } },
      { icon: '⛶', name: 'Tam Ekran', sub: 'Tarayıcı', fn: () => { actions.fullscreen(); } },
      { icon: '🙈', name: 'HUD Gizle', sub: 'Kısayol: Z', fn: () => { dlg.close(); actions.toggleHud(); } },
    ];
    for (const it of items) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ph-app';
      b.innerHTML = `<i>${it.icon}</i><b>${it.name}</b><small>${it.sub}</small>`;
      b.onclick = it.fn;
      grid.append(b);
    }
    body.append(grid);

    // Hava & Işık kontrol kartı
    const env = actions.getEnv();
    const ti = actions.getTimeInfo?.();
    const card = document.createElement('div');
    card.className = 'ph-card';
    card.innerHTML = `<div class="ph-row"><div class="ph-h">Işık & Saat</div><button type="button" class="ph-btn ${ti?.liveClock ? '' : 'ghost'}" id="ph-live-clk">${ti?.liveClock ? '⏱ Canlı Saat: Açık' : '⏱ Canlı Saat: Kapalı'}</button></div>
      <div class="ph-chips" data-g="light"></div>
      <div class="ph-h">Mevsim</div><div class="ph-chips" data-g="season"></div>
      <div class="ph-h">Hava Durumu</div><div class="ph-chips" data-g="weather"></div>`;
    card.querySelector('#ph-live-clk').onclick = () => { actions.toggleLiveClock?.(); render(); };

    const lights = [['0', 'Altın saat'], ['1', 'Gündüz'], ['2', 'Mavi saat'], ['3', 'Gece']];
    const seasons = [['kis', 'Kış'], ['bahar', 'Bahar'], ['yaz', 'Yaz'], ['sonbahar', 'Sonbahar']];
    const weathers = [['acik', 'Açık'], ['bulutlu', 'Bulutlu'], ['ruzgarli', 'Rüzgârlı'], ['yagmur', 'Yağmur'], ['kar', 'Kar']];

    const fill = (sel, list, cur, cb) => {
      const host = card.querySelector(sel);
      for (const [val, label] of list) {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = label;
        if (String(cur) === String(val)) b.classList.add('on');
        b.onclick = () => { cb(val); render(); };
        host.append(b);
      }
    };
    fill('[data-g="light"]', lights, env.lightIndex, v => actions.setLight(Number(v)));
    fill('[data-g="season"]', seasons, env.season, v => actions.setWeather(v, undefined));
    fill('[data-g="weather"]', weathers, env.weather, v => actions.setWeather(undefined, v));
    body.append(card);
  }

  function renderQuests() {
    const snap = profile.getSnapshot();
    const doneCount = profile.completed.size;
    const head = document.createElement('div');
    head.className = 'ph-card';
    head.innerHTML = `<div class="ph-row"><b>İzmir Günlüğü</b><span>${doneCount} / ${QUESTS.length} tamamlandı</span></div>`;
    body.append(head);

    for (const q of QUESTS) {
      const isDone = profile.completed.has(q.id);
      const [cur, req] = q.progress(snap);
      const pct = Math.min(100, Math.round((cur / req) * 100));
      const el = document.createElement('div');
      el.className = 'ph-quest' + (isDone ? ' done' : '');
      el.innerHTML = `
        <div class="ph-quest-top">
          <b>${isDone ? '✅ ' : ''}${q.title}</b>
          <span>+${tl(q.rewardMoney)} · +${q.rewardFame} Ün</span>
        </div>
        <p>${q.desc} (${cur} / ${req})</p>
        <div class="ph-bar"><i style="width:${isDone ? 100 : pct}%"></i></div>`;
      body.append(el);
    }
  }

  function renderBag() {
    const ratePct = Math.round((goldRate() - 1) * 100);
    const rateCard = document.createElement('div');
    rateCard.className = 'ph-card';
    rateCard.innerHTML = `<div class="ph-row"><b>Kuyumcu Piyasası</b><span style="font-weight:700;color:${ratePct >= 0 ? '#287544' : '#a8382b'}">${ratePct >= 0 ? '+' : ''}${ratePct}%</span></div>
      <small style="color:#5c6b61">Çeyrek altın bozdurma: ${tl(goldSellPrice('ceyrek', 4250))} · Altın küpe: ${tl(goldSellPrice('kupe', 2900))}</small>`;
    body.append(rateCard);

    if (!profile.bag.length) {
      const empty = document.createElement('div');
      empty.className = 'ph-card';
      empty.innerHTML = '<b>Çantan boş</b><small style="color:#5c6b61">Çarşıdaki Kasaba Jeans, Erler Altın, Ferah Eczanesi veya Tuğba Kuruyemiş’ten ürün alabilirsin.</small>';
      body.append(empty);
      return;
    }

    profile.bag.forEach((item, idx) => {
      const card = document.createElement('div');
      card.className = 'ph-card';
      const isWearable = ['forma', 'tisort', 'sapka'].includes(item.id);
      const isEquipped = (item.id === 'sapka' && profile.outfit.hat === 'sapka') ||
        ((item.id === 'forma' || item.id === 'tisort') && profile.outfit.jersey === item.id);
      const isGold = ['ceyrek', 'kupe'].includes(item.id);
      const isConsumable = ['agri', 'pastil', 'krem', 'yara', 'lokum'].includes(item.id);

      const row = document.createElement('div');
      row.className = 'ph-row';
      row.innerHTML = `<div><b>${item.name}</b> <small style="color:#667">×${item.qty || 1}</small></div>`;

      const act = document.createElement('button');
      act.type = 'button';
      if (isWearable) {
        act.className = 'ph-btn' + (isEquipped ? ' ghost' : '');
        act.textContent = isEquipped ? 'Çıkar' : '3D Giy';
        act.onclick = () => {
          profile.toggleEquip(item);
          actions.applyOutfit();
          toast(isEquipped ? `${item.name} çıkarıldı.` : `${item.name} giyildi!`);
          render();
        };
      } else if (isGold) {
        const val = goldSellPrice(item.id, item.price);
        act.className = 'ph-btn alt';
        act.textContent = `Bozdur +${tl(val)}`;
        act.onclick = () => { profile.sellGold(idx); render(); };
      } else if (isConsumable) {
        act.className = 'ph-btn';
        act.textContent = 'Kullan';
        act.onclick = () => { profile.useConsumable(idx); render(); };
      } else {
        act.className = 'ph-btn ghost';
        act.textContent = 'Çantada';
        act.disabled = true;
      }
      row.append(act);
      card.append(row);
      body.append(card);
    });
  }

  function renderStats() {
    const s = profile.stats;
    const disc = Math.round(fameDiscount(fame.value) * 100);
    const top = document.createElement('div');
    top.className = 'ph-card';
    top.innerHTML = `
      <div class="ph-row"><span>Cüzdan Bakiyesi</span><b>${tl(wallet.balance)}</b></div>
      <div class="ph-row"><span>Ün & Unvan</span><b>${fame.value.toLocaleString('tr-TR')} · ${titleOf(fame.value)}</b></div>
      <div class="ph-row"><span>Esnaf İndirimi</span><b>%${disc}</b></div>
      <div class="ph-row"><span>Yürünen Mesafe</span><b>${s.distance >= 1000 ? (s.distance / 1000).toFixed(2) + ' km' : Math.round(s.distance) + ' m'}</b></div>
      <div class="ph-row"><span>Tutulan Balık</span><b>${s.fishCaught} (Açık su levrek: ${s.deepLevrek})</b></div>
      <div class="ph-row"><span>Basket / Olay Galibiyeti</span><b>${s.basketballWon} / ${s.eventsWon}</b></div>`;
    body.append(top);

    const log = actions.getFishLog?.() || {};
    const fCard = document.createElement('div');
    fCard.className = 'ph-card';
    const names = { istavrit: 'İstavrit', mirmir: 'Mırmır', karagoz: 'Karagöz', cipura: 'Çipura', levrek: 'Levrek', kalamar: 'Gece Kalamarı', sinarit: 'Sinarit' };
    fCard.innerHTML = '<div class="ph-h">🎣 Körfez Balık Defteri</div>' + Object.entries(names).map(([k, n]) => {
      const r = log[k];
      return `<div class="ph-row"><span>${r ? '✅' : '⬜'} ${n}</span><b>${r ? `${r.maxLen} cm · ${r.maxKg.toFixed(2)} kg (${r.count}×)` : '—'}</b></div>`;
    }).join('');
    body.append(fCard);

    const hCard = document.createElement('div');
    hCard.className = 'ph-card';
    hCard.innerHTML = '<div class="ph-h">Son İşlemler</div><div class="ph-hist"></div>';
    const histBox = hCard.querySelector('.ph-hist');
    const list = wallet.history;
    if (!list.length) {
      histBox.innerHTML = '<small style="color:#6c7a70">Henüz kayıtlı işlem yok.</small>';
    } else {
      for (const h of list.slice(0, 20)) {
        const row = document.createElement('div');
        row.className = 'ph-hist-item';
        const sign = h.delta > 0 ? '+' : '−';
        row.innerHTML = `<span>${h.why}</span><span class="${h.delta > 0 ? 'plus' : 'minus'}">${sign}${tl(Math.abs(h.delta))}</span>`;
        histBox.append(row);
      }
    }
    body.append(hCard);
  }

  function renderProfile() {
    const info = document.createElement('div');
    info.className = 'ph-card';
    info.innerHTML = `
      <div class="ph-row"><span>Keşfedilen Duraklar</span><b>${profile.visited.size} / 33</b></div>
      <div class="ph-row"><span>Evdeki Eşyalar</span><b>${profile.getSnapshot().furnitureCount} adet (Konfor %${profile.getSnapshot().comfort || 0})</b></div>
      <div class="ph-row"><span>Tamamlanan Görevler</span><b>${profile.completed.size} / ${QUESTS.length}</b></div>`;
    body.append(info);

    const saveCard = document.createElement('div');
    saveCard.className = 'ph-card';
    saveCard.innerHTML = `<div class="ph-h">Kayıt Yönetimi (Tarayıcı)</div>
      <small style="color:#5c6b61">Tüm ilerlemen tarayıcıda otomatik saklanır. Dilersen yedekleyip başka tarayıcıya aktarabilirsin.</small>
      <div class="ph-row" style="margin-top:6px">
        <button type="button" class="ph-btn" id="ph-exp">Dışa Aktar (JSON)</button>
        <label class="ph-btn alt" style="text-align:center;cursor:pointer">İçe Aktar<input type="file" accept=".json,application/json" hidden id="ph-imp"></label>
      </div>
      <button type="button" class="ph-btn danger" id="ph-rst" style="margin-top:6px">${resetConfirm ? 'Emin misin? Tekrar Tıkla (Sayfa Yenilenir)' : 'Tüm Kaydı Sıfırla'}</button>`;

    saveCard.querySelector('#ph-exp').onclick = () => {
      const blob = new Blob([profile.exportSave()], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'karsiyaka-kayit.json';
      a.click();
      URL.revokeObjectURL(a.href);
      toast('Kayıt dosyası indirildi.');
    };
    saveCard.querySelector('#ph-imp').onchange = async e => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        profile.importSave(await file.text());
        toast('Kayıt yüklendi, sayfa yenileniyor...');
        setTimeout(() => location.reload(), 600);
      } catch {
        toast('Geçersiz kayıt dosyası.');
      }
    };
    saveCard.querySelector('#ph-rst').onclick = () => {
      if (!resetConfirm) {
        resetConfirm = true;
        render();
        return;
      }
      profile.resetAll();
      location.reload();
    };
    body.append(saveCard);
  }

  function open(initialTab) {
    if (dlg.open || !canOpen()) return;
    if (initialTab && TABS.includes(initialTab)) tab = initialTab;
    resetConfirm = false;
    release();
    render();
    dlg.showModal();
  }

  function close() {
    if (!dlg.open) return;
    dlg.close();
    release();
  }

  btn.onclick = () => open();
  dlg.querySelector('.ph-close').onclick = close;
  dlg.addEventListener('close', () => { resetConfirm = false; release(); });
  dlg.addEventListener('click', e => {
    const r = dlg.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close();
  });
  for (const b of dlg.querySelectorAll('.ph-nav button')) {
    b.onclick = () => { tab = b.dataset.tab; resetConfirm = false; render(); };
  }

  window.addEventListener('keydown', e => {
    if (e.code === 'KeyT' && !e.repeat && !e.ctrlKey && !e.altKey && !e.metaKey) {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
      if (dlg.open) { e.preventDefault(); e.stopImmediatePropagation(); close(); return; }
      if (canOpen()) { e.preventDefault(); e.stopImmediatePropagation(); open(); }
    } else if (dlg.open && e.code === 'Escape') {
      e.preventDefault(); e.stopImmediatePropagation(); close();
    }
  }, true);

  let uiTimer = 0;
  function update(dt = .016) {
    const show = isHud();
    btn.hidden = !show;
    const ti = actions.getTimeInfo?.();
    clockHud.hidden = !show || !ti;
    if (show && ti) {
      const pName = { sabah: 'Sabah', gunduz: 'Gündüz', aksamustu: 'Akşamüstü', gece: 'Gece' }[ti.period] || '';
      clockHud.textContent = `Gün ${ti.day} · ${ti.text} · ${pName}`;
    }
    const rem = QUESTS.length - profile.completed.size;
    badgeEl.hidden = rem <= 0;
    badgeEl.textContent = String(rem);
    if (dlg.open) {
      uiTimer -= dt;
      if (uiTimer <= 0) { uiTimer = .5; updateStatus(); }
    }
  }

  return {
    open,
    close,
    update,
    get busy() { return dlg.open; },
    get actions() { return actions; }
  };
}
