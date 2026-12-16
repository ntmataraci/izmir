// Kalıcı oyuncu profili, çanta & gardırop, istatistikler, yemek/içecek etkileri ve İzmir Günlüğü görevleri.
import { wallet, tl } from './cuzdan.js';
import { fame } from './olaylar.js';
import { sfx } from './ses.js';

const VISITED_KEY = 'karsiyaka-ziyaret-v1';
const BAG_KEY = 'karsiyaka-canta-v1';
const STATS_KEY = 'karsiyaka-istatistik-v1';
const QUEST_KEY = 'karsiyaka-gorevler-v1';
const OUTFIT_KEY = 'karsiyaka-kiyafet-v1';

const DEFAULT_STATS = {
  distance: 0,
  fishCaught: 0,
  deepLevrek: 0,
  basketballWon: 0,
  eventsWon: 0,
  foodsEaten: [],
  fedAnimals: [],
  bookNotes: [],
  goldSold: 0
};

// Altın bozdurma kuru: oturumda yavaşça dalgalanır (0.92 .. 1.18)
const goldBase = { ceyrek: 4250, kupe: 2900 };
let goldPhase = (Date.now() % 100000) / 10000;
export function goldRate() {
  const wave = Math.sin(goldPhase + performance.now() / 45000);
  return 1.04 + wave * 0.12; // 0.92 .. 1.16
}
export function goldSellPrice(id, basePrice = goldBase[id] || 0) {
  return Math.round((basePrice * goldRate()) / 10) * 10;
}

// Ün indirim oranı: 700+ (%10), 1500+ (%15)
export function fameDiscount(v = fame.value) {
  if (v >= 1500) return 0.15;
  if (v >= 700) return 0.10;
  return 0;
}
export function discountedPrice(price, v = fame.value) {
  const d = fameDiscount(v);
  if (!d) return price;
  return Math.max(5, Math.round((price * (1 - d)) / 5) * 5);
}

// Görev tanımları
export const QUESTS = [
  {
    id: 'kahvalti',
    title: 'İzmir Kahvaltısı',
    desc: 'Fırından boyoz ve haşlanmış yumurta alıp ye.',
    rewardMoney: 150,
    rewardFame: 40,
    progress: s => {
      const hasBoyoz = s.stats.foodsEaten.includes('boyoz');
      const hasEgg = s.stats.foodsEaten.includes('yumurta');
      return [(hasBoyoz ? 1 : 0) + (hasEgg ? 1 : 0), 2];
    }
  },
  {
    id: 'kasif10',
    title: 'Kıyı Kâşifi',
    desc: '33 durağın en az 10 tanesini keşfet.',
    rewardMoney: 250,
    rewardFame: 60,
    progress: s => [Math.min(10, s.visited.size), 10]
  },
  {
    id: 'levrek',
    title: 'Açık Su Avcısı',
    desc: 'Kendi kayığınla kıyıdan 40 m açılıp bir levrek tut.',
    rewardMoney: 500,
    rewardFame: 120,
    progress: s => [Math.min(1, s.stats.deepLevrek), 1]
  },
  {
    id: 'ev5',
    title: 'Yuva Kurma',
    desc: '1705 Sk. No. 26’daki evine 5 eşya yerleştir.',
    rewardMoney: 400,
    rewardFame: 80,
    progress: s => [Math.min(5, s.furnitureCount), 5]
  },
  {
    id: 'forma',
    title: 'Kaf Sin Kaf!',
    desc: 'Çarşıdaki Kasaba Jeans’ten Karşıyaka forması al.',
    rewardMoney: 200,
    rewardFame: 100,
    progress: s => [s.bag.some(i => i.id === 'forma') ? 1 : 0, 1]
  },
  {
    id: 'asansor',
    title: 'Körfeze Tepeden Bak',
    desc: 'Taksi ve Tarihi Asansör ile Asansör Terası’na çık.',
    rewardMoney: 150,
    rewardFame: 50,
    progress: s => [s.visited.has(28) ? 1 : 0, 1]
  },
  {
    id: 'patili',
    title: 'Patili Dost',
    desc: '5 farklı sokak kedisi veya köpeğini besle.',
    rewardMoney: 200,
    rewardFame: 120,
    progress: s => [Math.min(5, s.stats.fedAnimals.length), 5]
  },
  {
    id: 'kultur5',
    title: 'Kültür Kâşifi',
    desc: 'Pan Kitabevi’ndeki 5 İzmir tarih ve kültür anekdotunu oku.',
    rewardMoney: 300,
    rewardFame: 150,
    progress: s => [Math.min(5, s.stats.bookNotes.length), 5]
  },
  {
    id: 'konfor100',
    title: 'Eksiksiz Yuva',
    desc: 'Salon, Mutfak, Banyo ve Yatak Odası’nı döşeyip Ev Konforu’nu %100 yap.',
    rewardMoney: 600,
    rewardFame: 200,
    progress: s => [Math.min(100, s.comfort || 0), 100]
  },
  {
    id: 'kasif33',
    title: 'Karşıyaka’dan Konak’a',
    desc: 'Haritadaki tüm 33 durağı keşfet.',
    rewardMoney: 1500,
    rewardFame: 300,
    progress: s => [Math.min(33, s.visited.size), 33]
  }
];

function readJSON(key, fallback) {
  try {
    const v = JSON.parse(localStorage.getItem(key) || 'null');
    return v ?? fallback;
  } catch { return fallback; }
}
function writeJSON(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch { /* yoksay */ }
}

export function createProfile({ toast = () => {}, onChange = () => {} } = {}) {
  const visited = new Set(readJSON(VISITED_KEY, []).filter(n => Number.isInteger(n) && n >= 0));
  const rawBag = readJSON(BAG_KEY, []);
  const bag = Array.isArray(rawBag) ? rawBag.map(x => typeof x === 'string' ? { id: 'item', name: x, price: 0, qty: 1 } : x) : [];
  const stats = { ...DEFAULT_STATS, ...readJSON(STATS_KEY, {}) };
  if (!Array.isArray(stats.foodsEaten)) stats.foodsEaten = [];
  if (!Array.isArray(stats.fedAnimals)) stats.fedAnimals = [];
  if (!Array.isArray(stats.bookNotes)) stats.bookNotes = [];
  const completed = new Set(readJSON(QUEST_KEY, []));
  const outfit = { jersey: null, hat: null, ...readJSON(OUTFIT_KEY, {}) };

  // Aktif yeme-içme etkileri (buffs)
  const buffs = { speedUntil: 0, calmUntil: 0 };
  let furnitureGetter = () => 0;
  let comfortGetter = () => 0;

  function saveVisited() { writeJSON(VISITED_KEY, [...visited]); }
  function saveBag() { writeJSON(BAG_KEY, bag); }
  function saveStats() { writeJSON(STATS_KEY, stats); }
  function saveQuests() { writeJSON(QUEST_KEY, [...completed]); }
  function saveOutfit() { writeJSON(OUTFIT_KEY, outfit); }

  function addBagItem(item) {
    const existing = bag.find(b => b.id === item.id && b.name === item.name);
    if (existing) existing.qty = (existing.qty || 1) + 1;
    else bag.push({ id: item.id || 'item', name: item.name, price: item.price || 0, qty: 1 });
    saveBag();
    checkQuests();
    onChange();
  }

  function removeBagItem(index, count = 1) {
    const item = bag[index];
    if (!item) return null;
    item.qty = (item.qty || 1) - count;
    if (item.qty <= 0) bag.splice(index, 1);
    saveBag();
    onChange();
    return item;
  }

  function sellGold(index) {
    const item = bag[index];
    if (!item || !['ceyrek', 'kupe'].includes(item.id)) return false;
    const val = goldSellPrice(item.id, item.price || goldBase[item.id]);
    removeBagItem(index, 1);
    stats.goldSold++;
    saveStats();
    wallet.add(val, 'Altın bozdurma: ' + item.name);
    sfx.coin?.(.5);
    toast(`${item.name} bozduruldu: +${tl(val)}`);
    onChange();
    return true;
  }

  function toggleEquip(item) {
    const isHat = item.id === 'sapka';
    const isJersey = item.id === 'forma' || item.id === 'tisort';
    if (!isHat && !isJersey) return false;
    if (isHat) outfit.hat = outfit.hat === item.id ? null : item.id;
    if (isJersey) outfit.jersey = outfit.jersey === item.id ? null : item.id;
    saveOutfit();
    onChange();
    return true;
  }

  function useConsumable(index) {
    const item = bag[index];
    if (!item || !['agri', 'pastil', 'krem', 'yara', 'lokum'].includes(item.id)) return false;
    removeBagItem(index, 1);
    const now = performance.now();
    if (item.id === 'agri' || item.id === 'yara') {
      buffs.calmUntil = Math.max(buffs.calmUntil, now) + 90000;
      toast(`${item.name} kullanıldı · 90 sn çarpışma direnci.`);
    } else if (item.id === 'lokum') {
      buffs.speedUntil = Math.max(buffs.speedUntil, now) + 45000;
      fame.add(10, 'Lokum keyfi');
      toast('Lokum yendi · +10 Ün ve 45 sn enerji.');
    } else {
      buffs.speedUntil = Math.max(buffs.speedUntil, now) + 60000;
      toast(`${item.name} kullanıldı · 60 sn ferahlık ve hız.`);
    }
    sfx.snap?.(.3);
    onChange();
    return true;
  }

  function recordEat(id) {
    if (!stats.foodsEaten.includes(id)) stats.foodsEaten.push(id);
    saveStats();
    const now = performance.now();
    if (['boyoz', 'gevrek', 'cay', 'yumurta'].includes(id)) {
      buffs.speedUntil = Math.max(buffs.speedUntil, now) + 45000;
      toast('Enerjin arttı! 45 sn %18 daha hızlısın.');
    } else if (['soda', 'ayran', 'limonata', 'tursu'].includes(id)) {
      buffs.calmUntil = Math.max(buffs.calmUntil, now) + 60000;
      toast('Ferahlık! 60 sn çarpışma sarsıntısı %60 azaldı.');
    } else if (['bira', 'sise', 'kokorec', 'kelle', 'midye', 'pasta'].includes(id)) {
      fame.add(5, 'Keyifli mola');
    } else if (id === 'balik') {
      buffs.speedUntil = Math.max(buffs.speedUntil, now) + 60000;
      fame.add(25, 'Ev yapımı balık');
    }
    checkQuests();
    onChange();
  }

  function recordVisit(index) {
    const prev = visited.size;
    visited.add(index);
    if (visited.size !== prev) {
      saveVisited();
      checkQuests();
      onChange();
    }
  }

  function recordFish(kind, deep) {
    stats.fishCaught++;
    if (kind === 'levrek' && deep) stats.deepLevrek++;
    saveStats();
    checkQuests();
    onChange();
  }

  function recordBasketballWin() {
    stats.basketballWon++;
    saveStats();
    onChange();
  }

  function recordEventWin() {
    stats.eventsWon++;
    saveStats();
    onChange();
  }

  function recordFeedAnimal(animalId) {
    if (!stats.fedAnimals.includes(animalId)) stats.fedAnimals.push(animalId);
    saveStats();
    checkQuests();
    onChange();
  }

  function recordBookNote(id) {
    if (!stats.bookNotes.includes(id)) stats.bookNotes.push(id);
    saveStats();
    checkQuests();
    onChange();
  }

  let distAcc = 0;
  function addDistance(m) {
    if (!m || m <= 0 || m > 50) return;
    stats.distance += m;
    distAcc += m;
    if (distAcc >= 25) {
      distAcc = 0;
      saveStats();
    }
  }

  function checkQuests() {
    const snap = { visited, bag, stats, furnitureCount: furnitureGetter(), comfort: comfortGetter() };
    let any = false;
    for (const q of QUESTS) {
      if (completed.has(q.id)) continue;
      const [cur, req] = q.progress(snap);
      if (cur >= req) {
        completed.add(q.id);
        any = true;
        if (q.rewardMoney) wallet.add(q.rewardMoney, 'Görev: ' + q.title);
        if (q.rewardFame) fame.add(q.rewardFame, 'Görev: ' + q.title);
        sfx.coin?.(.5);
        toast(`🏆 Görev tamamlandı: ${q.title} (+${tl(q.rewardMoney)}, +${q.rewardFame} Ün)`);
      }
    }
    if (any) { saveQuests(); onChange(); }
  }

  function exportSave() {
    const data = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && (k.startsWith('karsiyaka-') || k.startsWith('bostanli-kayik:') || k === 'ksk-album-v1')) {
          data[k] = localStorage.getItem(k);
        }
      }
    } catch { /* yoksay */ }
    return JSON.stringify({ version: 1, date: new Date().toISOString(), data }, null, 2);
  }

  function importSave(jsonStr) {
    const parsed = JSON.parse(jsonStr);
    const data = parsed?.data || parsed;
    if (!data || typeof data !== 'object') throw new Error('Geçersiz kayıt dosyası');
    for (const [k, v] of Object.entries(data)) {
      if (k.startsWith('karsiyaka-') || k.startsWith('bostanli-kayik:') || k === 'ksk-album-v1') {
        localStorage.setItem(k, String(v));
      }
    }
  }

  function resetAll() {
    try {
      const keys = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && (k.startsWith('karsiyaka-') || k.startsWith('bostanli-kayik:') || k === 'ksk-album-v1')) keys.push(k);
      }
      keys.forEach(k => localStorage.removeItem(k));
    } catch { /* yoksay */ }
  }

  return {
    visited,
    bag,
    stats,
    completed,
    outfit,
    setFurnitureGetter(fn) { furnitureGetter = fn; },
    setComfortGetter(fn) { comfortGetter = fn; },
    get speedMultiplier() { return performance.now() < buffs.speedUntil ? 1.18 : 1; },
    get calmMultiplier() { return performance.now() < buffs.calmUntil ? 0.4 : 1; },
    get activeBuffs() {
      const now = performance.now(), out = [];
      if (buffs.speedUntil > now) out.push(`⚡ Hız (${Math.ceil((buffs.speedUntil - now) / 1000)} sn)`);
      if (buffs.calmUntil > now) out.push(`🛡 Direnç (${Math.ceil((buffs.calmUntil - now) / 1000)} sn)`);
      return out;
    },
    addBagItem,
    removeBagItem,
    sellGold,
    toggleEquip,
    useConsumable,
    recordEat,
    recordVisit,
    recordFish,
    recordBasketballWin,
    recordEventWin,
    recordFeedAnimal,
    recordBookNote,
    addDistance,
    checkQuests,
    exportSave,
    importSave,
    resetAll,
    getSnapshot() { return { visited, bag, stats, completed, outfit, furnitureCount: furnitureGetter(), comfort: comfortGetter() }; }
  };
}
