// Merkezi Öncelikli Girdi Yönlendiricisi (Input Router):
// Modüller arası keydown çakışmalarını önlemek için tek bir capture dinleyicisi üzerinden
// yüksek öncelikten düşüğe doğru işleyicileri çalıştırır.
// Bir işleyici `true` dönerse tuş tüketilmiş sayılır ve alt katmanlara iletilmez.

const handlers = [];
let attached = false;

function ensureAttached() {
  if (attached) return;
  attached = true;
  window.addEventListener('keydown', e => {
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
    for (const h of handlers) {
      if (h.fn(e) === true) {
        e.preventDefault();
        e.stopImmediatePropagation();
        return;
      }
    }
  }, true);
}

export function registerKeyHandler(priority, fn) {
  ensureAttached();
  const entry = { priority, fn };
  handlers.push(entry);
  handlers.sort((a, b) => b.priority - a.priority);
  return () => {
    const idx = handlers.indexOf(entry);
    if (idx >= 0) handlers.splice(idx, 1);
  };
}
