// Akıcılık: kare hızı düşünce çizim çözünürlüğü (piksel oranı) kademeli düşer, rahatlayınca geri yükselir.
// F3: FPS, çözünürlük, çizim çağrısı ve üçgen sayısını gösteren küçük panel.
const CSS = `#perf-hud{position:fixed;right:max(14px,env(safe-area-inset-right));top:max(70px,env(safe-area-inset-top));z-index:30;padding:8px 11px;border-radius:10px;
  background:rgba(10,14,12,.82);color:#d9f2e2;font:600 12px/1.45 ui-monospace,Consolas,monospace;white-space:pre;pointer-events:none}
#perf-hud[hidden]{display:none}`;

export function createPerf({ renderer, stats = () => null, coarse = false, chunks = null, lens = null }) {
  const style = document.createElement('style'); style.textContent = CSS; document.head.append(style);
  const hud = document.createElement('div'); hud.id = 'perf-hud'; hud.hidden = true; document.body.append(hud);
  // Mercek varsa yalnız 3B sahnenin iç çözünürlüğü değişir; ekran ve son geçiş hep tam çözünürlükte kalır.
  const max = lens ? 1 : renderer.getPixelRatio(), min = lens ? lens.min : Math.min(max, coarse ? .6 : .75);
  const apply = v => { if (lens) lens.scale = v; else renderer.setPixelRatio(v); };
  renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;
  let shadowSkip = 0;
  let pr = max, last = performance.now(), acc = 0, n = 0, cool = 3, fps = 60, worst = 0, hudT = 0;
  try { const saved = +sessionStorage.getItem('karsiyaka-pr'); if (saved >= min && saved <= max) { pr = saved; } apply(pr); } catch { }
  addEventListener('keydown', e => {
    if (e.code !== 'F3' || e.repeat) return;
    e.preventDefault(); hud.hidden = !hud.hidden; if (!hud.hidden) hud.textContent = 'Ölçülüyor…';
  });
  function set(v) {
    v = Math.round(Math.min(max, Math.max(min, v)) * 100) / 100;
    if (v === pr) return;
    pr = v; apply(pr);
    try { sessionStorage.setItem('karsiyaka-pr', pr); } catch { }
  }
  function update() {
    // Gölge haritası her karede değil: hızlı bilgisayarda 2, yavaşta 3 karede bir yenilenir.
    if (--shadowSkip <= 0) { renderer.shadowMap.needsUpdate = true; shadowSkip = fps > 50 ? 2 : 3; }
    const now = performance.now(), dt = (now - last) / 1000; last = now;
    if (dt > 3 || document.hidden) return; // sekme arka plandaydı / ışınlanma takılması: sayma
    acc += dt; n++; worst = Math.max(worst, dt); cool -= dt;
    if (acc >= 1) {
      const avg = acc / n; fps = 1 / avg; acc = n = 0;
      if (cool <= 0) {
        // Yavaşsa: önce görüş mesafesi (600 m'ye kadar), sonra çözünürlük, en son yine mesafe.
        // Rahatsa: tersi sırayla geri verilir.
        const c = chunks, mid = c ? Math.max(c.min, Math.min(600, c.max)) : 0;
        if (fps < 34) {
          if (c && c.far > mid) c.setFar(c.far - (fps < 25 ? 200 : 120));
          else if (pr > min) set(pr - (fps < 25 ? .25 : .12));
          else if (c && c.far > c.min) c.setFar(c.far - 100);
          cool = 1.5;
        } else if (fps > 56) {
          if (c && c.far < mid) c.setFar(c.far + 80);
          else if (pr < max) set(pr + .08);
          else if (c && c.far < c.max) c.setFar(c.far + 100);
          cool = 4;
        }
      }
      if (!hud.hidden) {
        const s = stats() || {};
        hud.textContent = `FPS ${fps.toFixed(0)}  (en yavaş kare ${(worst * 1000).toFixed(0)} ms)\nÇözünürlük ×${pr.toFixed(2)}  (en çok ×${max.toFixed(2)})\nÇizim ${s.calls ?? '?'} · Üçgen ${s.tris ? (s.tris / 1e6).toFixed(1) + ' M' : '?'}` + (chunks ? `\nGörüş ${chunks.far} m · gizli parça ${chunks.stats.hidden}/${chunks.stats.items}` : '');
      }
      worst = 0;
    }
  }
  return { update, get fps() { return fps; }, get pixelRatio() { return pr; } };
}
