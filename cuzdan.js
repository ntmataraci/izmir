// Oyunun ortak cüzdanı. Bakiye tarayıcıda saklanır; sayfa yenilense de kalır.
// Para kazanma: balık satmak, basket düellosu. Harcama: yeme içme, düello kaybı.

const KEY = 'karsiyaka-cuzdan';
const HIST_KEY = 'karsiyaka-cuzdan-gecmis-v1';
export const START = 500;
let balance = START;
let history = [];
try { const v = Number(localStorage.getItem(KEY)); if (localStorage.getItem(KEY) !== null && Number.isFinite(v)) balance = v; } catch { /* gizli sekme */ }
try { const h = JSON.parse(localStorage.getItem(HIST_KEY) || '[]'); if (Array.isArray(h)) history = h.slice(0, 40); } catch { /* yoksay */ }
const subs = new Set();
// spent: satın alma (wallet.spend) ise true; ceza ve tazminat gibi eksiler false.
function save(delta, why, spent = false) {
  try { localStorage.setItem(KEY, String(balance)); } catch { /* yoksay */ }
  if (delta) {
    history.unshift({ t: Date.now(), delta, bal: balance, why: why || (delta > 0 ? 'Gelir' : 'Harcama') });
    if (history.length > 40) history.length = 40;
    try { localStorage.setItem(HIST_KEY, JSON.stringify(history)); } catch { /* yoksay */ }
  }
  for (const f of subs) f(balance, delta, why, spent);
}

export const wallet = {
  get balance() { return balance; },
  get history() { return history.slice(); },
  can(n) { return balance >= n; },
  add(n, why = '') { balance += n; save(n, why); return balance; },
  // Yetmiyorsa hiçbir şey almaz ve false döner.
  spend(n, why = '') { if (balance < n) return false; balance -= n; save(-n, why, true); return true; },
  on(f) { subs.add(f); f(balance, 0, ''); return () => subs.delete(f); },
  reset() { balance = START; history = []; try { localStorage.removeItem(HIST_KEY); } catch { /* yoksay */ } save(0, 'sıfırlandı'); }
};

export const tl = n => `${n.toLocaleString('tr-TR')} ₺`;

// Sağ altta cüzdan; değişince +/− miktarı kısa süre uçar.
export function createWalletUI(isActive) {
  const box = document.createElement('div'); box.className = 'wallet';
  (document.getElementById('app') || document.body).appendChild(box);
  const k = document.createElement('span'); k.className = 'wallet-k'; k.textContent = 'Cüzdan'; box.appendChild(k);
  const v = document.createElement('strong'); box.appendChild(v);
  wallet.on((b, d) => {
    v.textContent = tl(b);
    if (!d) return;
    const f = document.createElement('i'); f.className = 'wallet-fly ' + (d > 0 ? 'plus' : 'minus');
    f.textContent = (d > 0 ? '+' : '−') + tl(Math.abs(d)); box.appendChild(f);
    setTimeout(() => f.remove(), 1600);
  });
  return { update() { box.hidden = !isActive(); } };
}
