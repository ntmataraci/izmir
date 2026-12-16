// Orijinal: karsiyaka_carsi_3d/dukkanlar.js (dükkân içleri için kopya)
// Dükkân içleri. Her dükkân yerel koordinatta kurulur:
//   u: dükkânın içinden caddeye bakınca soldan sağa değil, düz x yönünde (0..W)
//   v: vitrinden içeri doğru derinlik (0..D)
// Böylece kuzey ve güney sıradaki dükkânlar aynı kodla döşenir.
import * as T from './vendor/three.module.min.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';

export const G = 4.0, F = 3.1; // çarşı zemin katı 4,2 m; asma tavan 4,0 m

export const INFO = {
  kitabevi: { ad: 'Kitabevi', zemin: 'parke', duvar: '#e6d8bf', isik: '#ffe2b8', yazi: 'Raf raf roman, şiir, İzmir tarihi.' },
  kuyumcu: { ad: 'Kuyumcu', zemin: 'mermer', duvar: '#7a6352', isik: '#fff4e0', yazi: 'Bilezikler, yüzükler, çeyrek altınlar.' },
  eczane: { ad: 'Eczane', zemin: 'karo', duvar: '#f2f5f1', isik: '#f4fbff', yazi: 'Nöbetçi eczane listesi kapıda asılı.' },
  kuruyemis: { ad: 'Kuruyemişçi', zemin: 'karo', duvar: '#e2cfae', isik: '#ffe6bf', yazi: 'Kavrulmuş fındık, leblebi, lokum ve baharat.' },
  giyim: { ad: 'Giyim', zemin: 'parke', duvar: '#f1ede6', isik: '#fff8ee', yazi: 'Askılarda yeni sezon, arkada kabinler.' },
  ayakkabi: { ad: 'Ayakkabıcı', zemin: 'karo', duvar: '#ebe5dc', isik: '#fff6ea', yazi: 'Raflarda çift çift ayakkabı, ortada pufflar.' },
  kafe: { ad: 'Kafe', zemin: 'parke', duvar: '#d8c4a2', isik: '#ffd59a', yazi: 'Türk kahvesi, çay ve günün pastası.' },
  firin: { ad: 'Fırın', zemin: 'terrazzo', duvar: '#f2e6d2', isik: '#ffe0b0', yazi: 'Sıcak boyoz, gevrek ve taş fırın ekmeği.' },
  doner: { ad: 'Dönerci', zemin: 'karo', duvar: '#efe5d8', isik: '#fff0d8', yazi: 'Ocakbaşında döner, yanında ayran.' },
  cicekci: { ad: 'Çiçekçi', zemin: 'karo', duvar: '#e3ece0', isik: '#fbfff2', yazi: 'Kova kova lale, gül, papatya.' },
  pasaj: { ad: 'Pasaj', zemin: 'terrazzo', duvar: '#e8e1d3', isik: '#fff1d8', yazi: 'İçeride küçük dükkânlar; merdivenle üst kattaki kafeye çıkılır.' },
  kepenk: { ad: 'Kapalı dükkân', zemin: 'karo', duvar: '#ddd', isik: '#fff', yazi: '' }
};

// Kutu listesinden tek geometri (sandalye, ayakkabı gibi tekrar eden parçalar).
function boxes(list) {
  return mergeGeometries(list.map(([w, h, d, x, y, z]) => new T.BoxGeometry(w, h, d).translate(x, y, z)));
}
const GEO = {};
function geos() {
  if (GEO.ok) return GEO;
  GEO.chair = boxes([[.44, .04, .44, 0, .46, 0], [.44, .46, .04, 0, .71, -.2], [.035, .46, .035, -.19, .23, -.19], [.035, .46, .035, .19, .23, -.19], [.035, .46, .035, -.19, .23, .19], [.035, .46, .035, .19, .23, .19]]);
  GEO.ring = new T.TorusGeometry(.022, .006, 8, 20);
  GEO.bangle = new T.TorusGeometry(.04, .005, 8, 28);
  GEO.cone = new T.ConeGeometry(.25, .2, 12);
  GEO.bread = new T.SphereGeometry(.1, 14, 10);
  GEO.simit = new T.TorusGeometry(.075, .024, 10, 22);
  GEO.boyoz = new T.CylinderGeometry(.05, .055, .035, 14);
  GEO.shoeTop = new T.CapsuleGeometry(.045, .17, 4, 10);
  GEO.sole = new T.BoxGeometry(.095, .025, .27);
  GEO.cyl = new T.CylinderGeometry(1, 1, 1, 18);
  GEO.cylLo = new T.CylinderGeometry(1, 1, 1, 10);
  GEO.ball = new T.IcosahedronGeometry(1, 1);
  GEO.sphere = new T.SphereGeometry(1, 16, 12);
  GEO.capsule = new T.CapsuleGeometry(.16, .42, 4, 12);
  GEO.spit = new T.LatheGeometry([[0, 0], [.16, .02], [.2, .3], [.23, .6], [.2, .75], [0, .78]].map(p => new T.Vector2(p[0], p[1])), 16);
  GEO.ok = true;
  return GEO;
}

const BOOKS = ['#7a2a26', '#1f3d5c', '#2f5a3a', '#c9a24a', '#e8e2d4', '#3b3b44', '#8c4a7a', '#d0682e', '#5e7d8c', '#a83a3a', '#244f4a', '#efe9da', '#1d1d22'];
const CLOTH = [['#1f2a44', '#2e3d63', '#4a5f8a'], ['#e9e4da', '#cfc5b3', '#b1a58e'], ['#7a1f2b', '#a3344a', '#c76a77'], ['#2f4a35', '#506e4e', '#8aa17c'], ['#1b1b1d', '#3a3a3e', '#5e5e63'], ['#c58b3e', '#d9a95e', '#ead2a0']];
const NUTS = ['#8a5a32', '#7f8f3a', '#b07f55', '#d8b66a', '#e6d2a6', '#3c3a36', '#e8dfc4', '#e7a5b8', '#e48a2a', '#8b6a4b', '#a8261d', '#5b3a24', '#c8a03c', '#6e2b2b'];
const FLOWERS = ['#d8253a', '#f4c430', '#f7f2e8', '#e86aa0', '#8a4fc2', '#ff8a3c', '#c71c5a', '#ffe7f0'];

export function furnish(b, S, r) {
  const g = geos();
  const s = S.s, W = S.ix1 - S.ix0, D = S.dep, X = u => S.ix0 + u, Z = v => S.zi + s * v;
  const pick = a => a[Math.floor(r() * a.length)];
  const box = (k, u0, u1, y0, y1, v0, v1, o) => b.box(k, X(u0), X(u1), y0, y1, Z(v0), Z(v1), o);
  const geo = (k, gg, c, u, y, v, rot = [0, 0, 0], sc = [1, 1, 1]) => b.geo(k, gg, c, { pos: [X(u), y, Z(v)], rot, scale: sc });
  const collide = (u0, u1, y0, y1, v0, v1) => b.collide(X(u0), X(u1), y0, y1, Z(v0), Z(v1));
  const du0 = S.du0 - S.ix0, du1 = S.du1 - S.ix0;
  const info = INFO[S.type];
  // Yerel "dönüş": v ekseni içeri bakar; kuzeyde içerisi -z, güneyde +z.
  const yawIn = s < 0 ? Math.PI : 0; // +z yönündeki modeli içeri çevirir

  // Duvara göre dikdörtgen: side L (u=0 duvarı), R (u=W), B (arka). a: duvar boyunca, d: duvardan uzaklık.
  const rect = (side, a0, a1, d0, d1) => side === 'L' ? [d0, d1, a0, a1] : side === 'R' ? [W - d1, W - d0, a0, a1] : [a0, a1, D - d1, D - d0];
  const rbox = (k, side, a0, a1, d0, d1, y0, y1, o) => { const q = rect(side, a0, a1, d0, d1); box(k, q[0], q[1], y0, y1, q[2], q[3], o); };
  const rpt = (side, a, d) => side === 'L' ? [d, a] : side === 'R' ? [W - d, a] : [a, D - d];
  const rrot = side => side === 'B' ? 0 : Math.PI / 2; // duvar boyunca uzanan öğeler için

  // Raf ünitesi: arka pano, yanlar, rafalar. fill(seviye y, boy aralığı a0..a1, derinlik dep, sıra)
  function shelf(side, a0, a1, h, dep, levels, color, fill, y0 = 0) {
    rbox('boya', side, a0, a1, 0, .03, y0, y0 + h, { color });
    rbox('boya', side, a0, a0 + .03, 0, dep, y0, y0 + h, { color });
    rbox('boya', side, a1 - .03, a1, 0, dep, y0, y0 + h, { color });
    const step = (h - .12) / levels;
    for (let i = 0; i <= levels; i++) {
      const y = y0 + .08 + i * step;
      rbox('boya', side, a0 + .03, a1 - .03, .03, dep, y - .03, y, { color });
      if (i < levels && fill) fill(y, a0 + .05, a1 - .05, dep, i, step);
    }
    const q = rect(side, a0, a1, 0, dep); collide(q[0], q[1], y0, y0 + h, q[2], q[3]);
  }
  function table(u0, u1, v0, v1, h, top = 'ahsap', topC, legC = '#2b2b2b', y0 = 0) {
    box(top, u0, u1, y0 + h - .045, y0 + h, v0, v1, { color: topC });
    for (const [a, c] of [[u0 + .05, v0 + .05], [u1 - .1, v0 + .05], [u0 + .05, v1 - .1], [u1 - .1, v1 - .1]]) box('metal', a, a + .05, y0, y0 + h - .045, c, c + .05, { color: legC });
    collide(u0, u1, y0, y0 + h, v0, v1);
  }
  function roundTable(u, v, y0 = 0, chairs = 2, wood = '#6b4a2e') {
    geo('mermer', g.cyl, '#f3efe8', u, y0 + .74, v, [0, 0, 0], [.36, .03, .36]);
    geo('metal', g.cylLo, '#262626', u, y0 + .37, v, [0, 0, 0], [.03, .72, .03]);
    geo('metal', g.cylLo, '#262626', u, y0 + .01, v, [0, 0, 0], [.2, .02, .2]);
    collide(u - .36, u + .36, y0, y0 + .76, v - .36, v + .36);
    for (let i = 0; i < chairs; i++) {
      const a = (i / chairs) * Math.PI * 2 + (r() - .5) * .4, cu = u + Math.sin(a) * .62, cv = v + Math.cos(a) * .62;
      geo('ahsap', g.chair, wood, cu, y0, cv, [0, Math.atan2(-Math.sin(a), -s * Math.cos(a)), 0]);
      collide(cu - .2, cu + .2, y0, y0 + .5, cv - .2, cv + .2);
    }
  }
  function counter(u0, u1, v0, v1, front = '#5a3d27', top = '#ece8e1', y0 = 0) {
    box('ahsap', u0, u1, y0, y0 + .95, v0, v1, { color: front, collide: true });
    box('mermer', u0 - .03, u1 + .03, y0 + .95, y0 + 1.0, v0 - .03, v1 + .03, { color: top });
  }
  function register(u, v, y = 1) {
    box('boya', u - .18, u + .18, y, y + .08, v - .15, v + .15, { color: '#2a2a2e' });
    box('isik', u - .14, u + .14, y + .12, y + .32, v - .01, v + .01, { color: '#a8d4ff' });
    box('boya', u - .02, u + .02, y + .08, y + .14, v - .02, v + .02, { color: '#2a2a2e' });
  }
  function pendant(u, v, y = G - .3, len = 1.2, c = '#ffd59a') {
    box('metal', u - .006, u + .006, y - len, y, v - .006, v + .006, { color: '#222' });
    geo('isik', g.sphere, c, u, y - len - .09, v, [0, 0, 0], [.11, .11, .11]);
    geo('metal', g.cylLo, '#1d1d1d', u, y - len, v, [0, 0, 0], [.13, .06, .13]);
  }
  function plant(u, v, h = 1, y0 = 0) {
    geo('boya', g.cyl, '#a65a3a', u, y0 + .18, v, [0, 0, 0], [.2, .36, .2]);
    for (let i = 0; i < 7; i++) geo('yaprak', g.ball, pick(['#2f5f2a', '#3f7a32', '#4c8a3a', '#2a4f26']), u + (r() - .5) * .35, y0 + .45 + r() * h * .7, v + (r() - .5) * .35, [r(), r(), r()], [.2 + r() * .14, .2 + r() * .14, .2 + r() * .14]);
    collide(u - .22, u + .22, y0, y0 + 1, v - .22, v + .22);
  }

  // ---------------------------------------------------- ortak kabuk: zemin, duvar kaplaması, tavan ışıkları
  if (S.type !== 'kepenk') {
    box(info.zemin, 0, W, -.1, .02, 0, D, { color: S.type === 'kuruyemis' ? '#efe3cf' : S.type === 'cicekci' ? '#d9dcd6' : undefined });
    const wc = info.duvar;
    box('siva', 0, .02, .02, G - .3, 0, D, { color: wc }); box('siva', W - .02, W, .02, G - .3, 0, D, { color: wc });
    box('siva', 0, W, .02, G - .3, D - .02, D, { color: wc });
    // süpürgelik
    box('boya', .02, .04, .02, .12, 0, D, { color: '#3a3330' }); box('boya', W - .04, W - .02, .02, .12, 0, D, { color: '#3a3330' }); box('boya', 0, W, .02, .12, D - .04, D - .02, { color: '#3a3330' });
    if (S.type !== 'pasaj') {
      for (let v = 1.4; v < D - .6; v += 2.6) for (let u = 1.2; u < W - .6; u += Math.max(2.2, (W - 2) / Math.max(1, Math.round((W - 2) / 2.6)))) box('isik', u - .3, u + .3, G - .34, G - .31, v - .3, v + .3, { color: info.isik });
    }
  }

  const T_ = {
    kitabevi() {
      const sh = '#6b4a30';
      const books = (side) => (y, a0, a1, dep, lvl, step) => {
        let a = a0;
        while (a < a1 - .06) {
          const t = .022 + r() * .035, hh = Math.min(step - .05, .17 + r() * .13), dd = .14 + r() * .07, q = rect(side, a, a + t, .04, .04 + dd);
          box('urun', q[0], q[1], y, y + hh, q[2], q[3], { color: pick(BOOKS) });
          a += t + (r() < .04 ? .12 + r() * .1 : .003);
        }
      };
      shelf('L', 2, D - .4, 2.4, .34, 6, sh, books('L'));
      shelf('R', 2, D - .4, 2.4, .34, 6, sh, books('R'));
      shelf('B', .5, W - .5, 2.4, .34, 6, sh, books('B'));
      for (const v of [3.4, 6.4]) if (v + 1 < D - 1) {
        table(W / 2 - .85, W / 2 + .85, v, v + 1, .78, 'ahsap', '#7a5636');
        for (let i = 0; i < 6; i++) {
          const u = W / 2 - .65 + (i % 3) * .55, vv = v + .25 + Math.floor(i / 3) * .5; let y = .78;
          const c = pick(BOOKS); for (let k = 0; k < 3 + Math.floor(r() * 5); k++) { const hh = .03 + r() * .02; box('urun', u - .12 + r() * .02, u + .12, y, y + hh, vv - .16, vv + .16, { color: r() < .7 ? c : pick(BOOKS) }); y += hh; }
        }
      }
      const cu = du0 > W / 2 ? 1.2 : W - 1.2;
      counter(cu - .8, cu + .8, .9, 1.5, '#5a3d27');
      register(cu, 1.2);
      plant(du0 > W / 2 ? .5 : W - .5, D - .9, 1.2);
    },
    kuyumcu() {
      const wood = '#5a3e2c';
      const jewels = (u0, u1, v0, v1, y) => {
        box('kumas', u0, u1, y, y + .015, v0, v1, { color: '#4a0f1a' });
        for (let u = u0 + .08; u < u1 - .06; u += .1) for (let v = v0 + .08; v < v1 - .06; v += .12) {
          const k = r();
          if (k < .45) geo('altin', g.ring, '#e6bb5a', u, y + .022, v, [Math.PI / 2, 0, 0]);
          else if (k < .75) geo('altin', g.bangle, '#e3b24c', u, y + .02, v, [Math.PI / 2, 0, 0]);
          else if (k < .9) box('altin', u - .03, u + .03, y + .015, y + .022, v - .045, v + .045, { color: '#ecc66a' });
          else { geo('metal', g.cylLo, '#d8d8dc', u, y + .025, v, [0, 0, 0], [.025, .012, .025]); box('kumas', u - .01, u + .01, y + .015, y + .02, v - .06, v + .06, { color: '#222' }); }
        }
      };
      // Duvar vitrinleri
      for (const side of ['L', 'R']) {
        rbox('ahsap', side, 1.6, D - 1.2, 0, .55, 0, .9, { color: wood, collide: true });
        rbox('kumas', side, 1.6, D - 1.2, 0, .04, .9, 2.3, { color: '#3d0c15' });
        rbox('cam', side, 1.6, D - 1.2, .5, .52, .9, 2.3);
        rbox('boya', side, 1.6, D - 1.2, 0, .55, 2.3, 2.42, { color: wood });
        for (const y of [.92, 1.4, 1.85]) { const q = rect(side, 1.7, D - 1.3, .05, .48); jewels(q[0], q[1], q[2], q[3], y); }
        const q = rect(side, 1.6, D - 1.2, 0, .55); collide(q[0], q[1], 0, 2.4, q[2], q[3]);
      }
      // Orta ada: camlı tezgâhlar
      const u0 = 1.6, u1 = W - 1.6, v0 = 3, v1 = Math.min(D - 3, 6.2);
      if (u1 - u0 > 1.2) {
        box('ahsap', u0, u1, 0, .9, v0, v0 + .6, { color: wood, collide: true });
        box('cam', u0, u1, .9, 1.15, v0, v0 + .6);
        box('metal', u0, u1, 1.15, 1.17, v0, v0 + .6, { color: '#c9a24a' });
        jewels(u0 + .05, u1 - .05, v0 + .05, v0 + .55, .9);
        box('ahsap', u0, u0 + .6, 0, .9, v0 + .6, v1, { color: wood, collide: true }); box('cam', u0, u0 + .6, .9, 1.15, v0 + .6, v1); jewels(u0 + .05, u0 + .55, v0 + .65, v1 - .05, .9);
        box('ahsap', u1 - .6, u1, 0, .9, v0 + .6, v1, { color: wood, collide: true }); box('cam', u1 - .6, u1, .9, 1.15, v0 + .6, v1); jewels(u1 - .55, u1 - .05, v0 + .65, v1 - .05, .9);
      }
      // Arka: aynalı duvar, kasa
      box('ayna', .8, W - .8, .9, 2.6, D - .05, D - .02);
      counter(1, W - 1, D - 1.9, D - 1.3, wood, '#1c1c1c');
      register(W / 2 + 1.1, D - 1.6);
      for (let u = 1.4; u < W - 1; u += 1.6) pendant(u, 4.2, G - .3, .9, '#fff2d8');
      // Kapı önü halısı
      box('kumas', du0, du1, .02, .03, .2, 1.6, { color: '#5a1420' });
    },
    eczane() {
      const wh = '#f7f8f6';
      const meds = side => (y, a0, a1, dep, lvl, step) => {
        let a = a0;
        while (a < a1 - .05) {
          const t = .05 + r() * .1, hh = Math.min(step - .04, .08 + r() * .12), dd = .06 + r() * .16, q = rect(side, a, a + t, .05, .05 + dd);
          const c = r() < .55 ? pick(['#ffffff', '#f4f1ea', '#eef3f7']) : pick(['#2f7fc1', '#d84a3a', '#3aa66a', '#f2b632', '#8a5fbf', '#e86aa0', '#1e9fa8']);
          box('urun', q[0], q[1], y, y + hh, q[2], q[3], { color: c });
          a += t + .006;
        }
      };
      shelf('L', 1.8, D - .4, 2.5, .38, 7, wh, meds('L'));
      shelf('R', 1.8, D - .4, 2.5, .38, 7, wh, meds('R'));
      shelf('B', .4, W - .4, 2.5, .38, 7, wh, meds('B'));
      const v = D - 2.6;
      box('boya', 1.1, W - 1.1, 0, 1.0, v, v + .6, { color: '#fbfbfb', collide: true });
      box('boya', 1.1, W - 1.1, .15, .3, v - .01, v, { color: '#2e8b57' });
      box('cam', 1.1, W - 1.1, 1.0, 1.25, v + .5, v + .52);
      register(W / 2 - 1.3, v + .3, 1);
      // Orta ada (iki yüzlü alçak raf)
      const gu = W / 2;
      for (const side of [-1, 1]) {
        box('boya', gu - .02 + side * 0, gu + .02, 0, 1.4, 2.6, 4.8, { color: wh });
        for (const y of [.15, .55, .95, 1.35]) {
          box('boya', side < 0 ? gu - .4 : gu, side < 0 ? gu : gu + .4, y - .03, y, 2.6, 4.8, { color: wh });
          let a = 2.65; while (a < 4.75 - .05) { const t = .05 + r() * .09, hh = .06 + r() * .14, dd = .08 + r() * .2; box('urun', side < 0 ? gu - .04 - dd : gu + .04, side < 0 ? gu - .04 : gu + .04 + dd, y, y + Math.min(hh, .36), a, a + t, { color: r() < .5 ? '#fff' : pick(['#2f7fc1', '#3aa66a', '#f2b632', '#e86aa0']) }); a += t + .006; }
        }
      }
      collide(gu - .4, gu + .4, 0, 1.4, 2.6, 4.8);
      box('boya', .02, .04, 1.4, 1.9, .4, 1.4, { color: '#fff' });
    },
    kuruyemis() {
      const wood = '#7a5232', bin = '#9a6a3c';
      const bins = (side, a0, a1, d, y) => {
        for (let a = a0; a + .52 <= a1; a += .56) {
          const q = rect(side, a, a + .52, d, d + .42);
          box('ahsap', q[0], q[1], y, y + .16, q[2], q[3], { color: bin });
          const cu = (q[0] + q[1]) / 2, cv = (q[2] + q[3]) / 2, c = pick(NUTS);
          box('urun', q[0] + .02, q[1] - .02, y + .1, y + .155, q[2] + .02, q[3] - .02, { color: c });
          geo('urun', g.cone, c, cu, y + .2, cv, [0, r(), 0], [Math.abs(q[1] - q[0]) / .55, .8 + r() * .4, Math.abs(q[3] - q[2]) / .55]);
        }
      };
      for (const side of ['L', 'R']) {
        for (let i = 0; i < 3; i++) {
          const d1 = 1.5 - i * .45, y = .55 + i * .38;
          rbox('ahsap', side, 1.6, D - 1.6, 0, d1, 0, y, { color: wood });
          bins(side, 1.62, D - 1.6, d1 - .45, y);
        }
        const q = rect(side, 1.6, D - 1.6, 0, 1.5); collide(q[0], q[1], 0, 1.4, q[2], q[3]);
        rbox('ahsap', side, 1.6, D - 1.6, 0, .3, 1.9, 1.94, { color: wood });
        // Üst raf: kavanozlar
        for (let a = 1.7; a < D - 1.8; a += .3) { const p = rpt(side, a, .15); geo('urunParlak', g.cylLo, pick(NUTS), p[0], 2.06, p[1], [0, 0, 0], [.1, .24, .1]); geo('metal', g.cylLo, '#c9a24a', p[0], 2.2, p[1], [0, 0, 0], [.1, .04, .1]); }
      }
      // Orta ada: iki kademeli
      if (W > 5.5) {
        const u0 = W / 2 - .8, u1 = W / 2 + .8, v0 = 3.2, v1 = Math.min(D - 2.8, 6.2);
        box('ahsap', u0, u1, 0, .6, v0, v1, { color: wood, collide: true });
        box('ahsap', u0 + .45, u1 - .45, .6, .95, v0 + .3, v1 - .3, { color: wood });
        for (let v = v0 + .05; v + .5 <= v1; v += .56) for (const u of [u0 + .02, u1 - .44]) { box('ahsap', u, u + .42, .6, .76, v, v + .5, { color: bin }); const c = pick(NUTS); box('urun', u + .02, u + .4, .7, .755, v + .02, v + .48, { color: c }); geo('urun', g.cone, c, u + .21, .8, v + .25, [0, r(), 0], [.8, 1, .95]); }
        for (let v = v0 + .35; v + .5 <= v1 - .3; v += .56) { box('ahsap', u0 + .5, u1 - .5, .95, 1.1, v, v + .5, { color: bin }); const c = pick(NUTS); geo('urun', g.cone, c, W / 2, 1.15, v + .25, [0, 0, 0], [1.1, 1, .95]); }
      }
      // Çuvallar (vitrin önü)
      for (let i = 0; i < 3; i++) { const u = du0 > W / 2 ? 1 + i * .7 : W - 1 - i * .7; geo('kumas', g.cyl, '#b59a6b', u, .3, 1.2, [0, 0, 0], [.26, .6, .26]); geo('urun', g.cone, pick(NUTS), u, .7, 1.2, [0, 0, 0], [.95, .9, .95]); collide(u - .28, u + .28, 0, .8, .9, 1.5); }
      counter(1, W - 1, D - 1.4, D - .8, wood);
      box('metal', W / 2 - .2, W / 2 + .2, 1.0, 1.1, D - 1.25, D - .95, { color: '#cfd2d4' });
      geo('metal', g.cyl, '#b9bcbe', W / 2, 1.14, D - 1.1, [0, 0, 0], [.2, .02, .2]);
      register(W / 2 + .8, D - 1.1);
      // Asılı kurutulmuş biberler
      for (let u = 1.5; u < W - 1.2; u += .5) for (let k = 0; k < 6; k++) geo('urunParlak', g.sphere, '#9b1d14', u + (r() - .5) * .06, 3.6 - k * .09, D - .15, [0, 0, 0], [.03, .06, .03]);
    },
    giyim() {
      const hue = pick(CLOTH);
      const garments = (u0, u1, v0, v1, alongU, y, colorSet) => { // askı boyunca giysi
        const len = alongU ? u1 - u0 : v1 - v0;
        for (let a = .05; a < len - .04; a += .075 + r() * .02) {
          const c = pick(colorSet), hh = .7 + r() * .25;
          if (alongU) box('kumas', u0 + a, u0 + a + .035, y - hh, y - .05, (v0 + v1) / 2 - .24, (v0 + v1) / 2 + .24, { color: c });
          else box('kumas', (u0 + u1) / 2 - .24, (u0 + u1) / 2 + .24, y - hh, y - .05, v0 + a, v0 + a + .035, { color: c });
        }
      };
      for (const side of ['L', 'R']) {
        const q = rect(side, 1.8, D - 2.2, 0, .55);
        rbox('boya', side, 1.8, D - 2.2, 0, .03, 0, 2.8, { color: '#e3ddd3' });
        rbox('metal', side, 1.8, D - 2.2, .27, .3, 1.68, 1.71, { color: '#bfc3c6' });
        garments(q[0], q[1], q[2], q[3], false, 1.7, pick(CLOTH));
        // üst raf: katlanmış yığınlar
        rbox('boya', side, 1.8, D - 2.2, 0, .4, 2.15, 2.18, { color: '#e3ddd3' });
        for (let a = 1.9; a < D - 2.4; a += .42) { const c = pick(pick(CLOTH)); let y = 2.18; for (let k = 0; k < 4 + Math.floor(r() * 3); k++) { rbox('kumas', side, a, a + .34, .04, .36, y, y + .045, { color: c }); y += .045; } }
        collide(q[0], q[1], 0, 2.8, q[2], q[3]);
      }
      // Ortada askılık
      for (const v of [3.4, 5.6]) if (v + 1.4 < D - 2.2) {
        const u0 = W / 2 - 1, u1 = W / 2 + 1;
        box('metal', u0, u0 + .04, 0, 1.55, v - .02, v + .02, { color: '#bfc3c6' }); box('metal', u1 - .04, u1, 0, 1.55, v - .02, v + .02, { color: '#bfc3c6' });
        box('metal', u0, u1, 1.53, 1.56, v - .015, v + .015, { color: '#bfc3c6' });
        garments(u0 + .05, u1 - .05, v - .02, v + .02, true, 1.55, hue);
        collide(u0, u1, 0, 1.6, v - .3, v + .3);
      }
      // Vitrin mankenleri
      for (const u of [1, W - 1]) if (u < du0 - .4 || u > du1 + .4) {
        geo('urunParlak', g.capsule, '#f1ece6', u, 1.28, .8);
        geo('urunParlak', g.sphere, '#f1ece6', u, 1.72, .8, [0, 0, 0], [.11, .13, .11]);
        geo('metal', g.cylLo, '#999', u, .5, .8, [0, 0, 0], [.02, 1, .02]);
        geo('metal', g.cyl, '#777', u, .02, .8, [0, 0, 0], [.2, .04, .2]);
        box('kumas', u - .19, u + .19, .95, 1.45, .64, .96, { color: pick(hue) });
        collide(u - .25, u + .25, 0, 1.9, .55, 1.05);
      }
      // Kabinler
      const cw = Math.min(1.2, (W - 1) / 3);
      for (let i = 0; i < 2; i++) {
        const u0 = .4 + i * (cw + .1), u1 = u0 + cw;
        box('boya', u0, u0 + .05, 0, 2.3, D - 1.5, D, { color: '#ded6c9', collide: true });
        box('boya', u1, u1 + .05, 0, 2.3, D - 1.5, D, { color: '#ded6c9', collide: true });
        box('kumas', u0 + .05, u1, .25, 2.25, D - 1.52, D - 1.48, { color: '#6b2737', collide: true });
        box('metal', u0, u1 + .05, 2.25, 2.28, D - 1.52, D - 1.48, { color: '#bfc3c6' });
      }
      box('ayna', W - 1.8, W - .6, .2, 2.2, D - .05, D - .02);
      counter(W - 2.2, W - .5, D - 2.3, D - 1.7, '#e9e2d6', '#2a2a2a');
      register(W - .8, D - 2);
    },
    ayakkabi() {
      const shoe = (u, y, v, rot, c, sole) => {
        geo('urunParlak', g.shoeTop, c, u, y + .05, v, [Math.PI / 2, rot, 0], [1, 1, .75]);
        geo('urun', g.sole, sole, u, y + .012, v, [0, rot, 0]);
      };
      const cols = ['#1b1b1d', '#5a3a22', '#8a5a34', '#f2efe8', '#a3262e', '#c9a27a', '#2b3d5c', '#3f4a3a'];
      for (const side of ['L', 'R', 'B']) {
        const a0 = side === 'B' ? .5 : 1.8, a1 = side === 'B' ? W - .5 : D - .4;
        rbox('boya', side, a0, a1, 0, .03, 0, 2.6, { color: '#f4f1eb' });
        for (let i = 0; i < 6; i++) {
          const y = .3 + i * .38;
          rbox('boya', side, a0, a1, .03, .34, y - .025, y, { color: '#ffffff' });
          for (let a = a0 + .2; a < a1 - .2; a += .34) {
            if (r() < .12) continue;
            const c = pick(cols), sole = c === '#f2efe8' ? '#e8e8e8' : '#2a2522', rot = side === 'B' ? 0 : Math.PI / 2;
            const p1 = rpt(side, a - .055, .19), p2 = rpt(side, a + .055, .19);
            shoe(p1[0], y, p1[1], rot, c, sole); shoe(p2[0], y, p2[1], rot, c, sole);
          }
        }
        const q = rect(side, a0, a1, 0, .34); collide(q[0], q[1], 0, 2.6, q[2], q[3]);
      }
      // Pufflar ve alçak sergi masası
      for (const [u, v] of [[W / 2 - 1.1, 4.2], [W / 2 + 1.1, 4.2], [W / 2, 6.2]]) if (v < D - 1) { geo('kumas', g.cyl, pick(['#7a2a2a', '#2e4a5e', '#6b5a3e']), u, .21, v, [0, 0, 0], [.32, .42, .32]); collide(u - .32, u + .32, 0, .42, v - .32, v + .32); }
      box('boya', W / 2 - .7, W / 2 + .7, 0, .45, 2.4, 3.1, { color: '#f4f1eb', collide: true });
      for (let k = 0; k < 4; k++) shoe(W / 2 - .5 + k * .33, .45, 2.75, 0, pick(cols), '#2a2522');
      counter(.6, 2, D - 1.6, D - 1.0, '#f4f1eb', '#2a2a2a'); register(1.3, D - 1.3);
      box('ayna', W - .05 - .02, W - .02, .2, 1.8, 2, 3.2);
    },
    kafe() {
      box('tugla', .3, W - .3, .02, G - .3, D - .05, D - .02);
      const v = D - 2.4;
      counter(.6, W - 1.6, v, v + .7, '#5b3a22', '#efe9df');
      box('metal', 1, 1.6, 1.0, 1.45, v + .1, v + .55, { color: '#c4c6c8' });
      box('boya', 1.05, 1.55, 1.2, 1.4, v + .54, v + .56, { color: '#222' });
      box('cam', W - 3.2, W - 2, 1.0, 1.4, v + .05, v + .65);
      for (let i = 0; i < 6; i++) geo('urunParlak', g.cyl, pick(['#6b3a1e', '#e8d8c0', '#c84a5a', '#f2d68a']), W - 3.05 + (i % 3) * .4, 1.05, v + .2 + Math.floor(i / 3) * .3, [0, 0, 0], [.12, .06, .12]);
      register(W - 2.6 + 1.8, v + .35);
      // Arka raf: fincanlar, kavanozlar
      box('ahsap', .8, W - .8, 1.6, 1.64, D - .35, D - .05, { color: '#5b3a22' });
      box('ahsap', .8, W - .8, 2.1, 2.14, D - .35, D - .05, { color: '#5b3a22' });
      for (let u = 1; u < W - 1; u += .22) { geo('urunParlak', g.cylLo, pick(['#f7f3ea', '#2e6f8e', '#c8a24a']), u, 1.7, D - .2, [0, 0, 0], [.05, .1, .05]); geo('urunParlak', g.cylLo, pick(NUTS), u, 2.24, D - .2, [0, 0, 0], [.07, .2, .07]); }
      // Masalar
      const rows = [];
      for (let vv = 2.4; vv < v - 1; vv += 1.8) for (let u = 1.2; u < W - .9; u += 2) { if (u > du0 - 1 && u < du1 + 1 && vv < 3.3) continue; rows.push([u, vv]); }
      for (const [u, vv] of rows) { roundTable(u, vv, 0, 2); pendant(u, vv, G - .3, 1.4); }
      plant(W - .5, 1, 1.3);
    },
    firin() {
      const wood = '#8a5d34';
      // Arka duvar: eğimli ekmek rafları
      for (let i = 0; i < 4; i++) {
        const y = .9 + i * .42;
        box('ahsap', .4, W - .4, y - .03, y, D - .5, D - .02, { color: wood });
        for (let u = .55; u < W - .55; u += .26) geo('urun', g.bread, pick(['#c98a45', '#b8742f', '#d9a05a', '#a8652a']), u, y + .06, D - .26, [0, .2 * r(), 0], [1.1, .6, 1.9]);
      }
      box('ahsap', .4, W - .4, .02, 2.6, D - .52, D - .5, { color: wood });
      collide(.4, W - .4, 0, 2.6, D - .52, D);
      // Camlı tezgâh: boyoz, gevrek, poğaça
      const v = D - 3;
      box('boya', .8, W - .8, 0, .85, v, v + .7, { color: '#f3e6cf', collide: true });
      box('cam', .8, W - .8, .85, 1.25, v, v + .7);
      box('metal', .8, W - .8, 1.25, 1.27, v, v + .7, { color: '#c4c6c8' });
      for (let u = 1; u < W - 1; u += .55) {
        box('metal', u - .22, u + .22, .86, .87, v + .1, v + .6, { color: '#d6d8da' });
        const k = Math.floor(u * 3) % 4;
        for (let j = 0; j < 4; j++) {
          const pu = u - .12 + (j % 2) * .24, pv = v + .22 + Math.floor(j / 2) * .24;
          if (k === 0) geo('urun', g.simit, '#b5652a', pu, .9, pv, [Math.PI / 2, 0, 0], [.9, .9, .9]);
          else if (k === 1) geo('urun', g.boyoz, '#e3b46a', pu, .89, pv);
          else if (k === 2) geo('urun', g.bread, '#d79a52', pu, .9, pv, [0, 0, 0], [.7, .45, .55]);
          else geo('urunParlak', g.cyl, pick(['#6b3a1e', '#f0e0c8', '#c8543a']), pu, .9, pv, [0, 0, 0], [.06, .05, .06]);
        }
      }
      // Tezgâh üstü simit tablası
      for (let j = 0; j < 9; j++) geo('urun', g.simit, '#b5652a', W / 2 - .3 + (j % 3) * .3 - .3, 1.3 + Math.floor(j / 3) * .05, v + .35 + (j % 2) * .05, [Math.PI / 2, 0, r()], [1, 1, 1]);
      register(W - 1.2, v + .35, 1.27);
      // Taş fırın
      const ou = W > 7 ? W - 2.2 : W - 1.6;
      box('traverten', ou - 1, ou + 1, 0, 2.3, D - 2.2, D - .55, { collide: true });
      box('isik', ou - .45, ou + .45, .7, 1.3, D - 2.21, D - 2.2, { color: '#ff7a2a' });
      box('boya', ou - .55, ou + .55, 1.3, 1.4, D - 2.22, D - 2.2, { color: '#2a1d16' });
      // Masa ve sandalyeler (ön)
      if (W > 7) roundTable(du0 > W / 2 ? 1.3 : W - 1.3, 2.4, 0, 2, '#7b5532');
    },
    doner() {
      box('karo', .02, W - .02, .1, 1.4, D - .06, D - .03);
      const v = D - 2.6;
      box('metal', .8, W - .8, 0, 1.0, v, v + .65, { color: '#c8cacc', collide: true });
      box('cam', .8, W - .8, 1.0, 1.35, v, v + .04);
      for (let u = 1; u < W - 1; u += .35) box('urunParlak', u, u + .3, 1.0, 1.05, v + .15, v + .55, { color: pick(['#c8331f', '#e9e0c8', '#5a8a2a', '#f2c94c', '#ffffff']) });
      // Döner ocakları
      for (const u of [W / 2 - .8, W / 2 + .8]) {
        box('boya', u - .4, u + .4, .9, 2.2, D - .5, D - .3, { color: '#2a2a2a' });
        box('isik', u - .32, u + .32, 1.0, 2.1, D - .52, D - .5, { color: '#ff6a1a' });
        geo('urun', g.spit, '#8a4a22', u, 1.05, D - .95, [0, 0, 0], [1, 1.3, 1]);
        geo('metal', g.cylLo, '#cfcfcf', u, 1.7, D - .95, [0, 0, 0], [.012, 1.6, .012]);
      }
      collide(.5, W - .5, 0, 2.3, D - 1.3, D);
      // Masalar
      for (let vv = 2.2; vv < v - 1; vv += 1.8) for (let u = 1.2; u < W - .9; u += 2.2) { if (u > du0 - 1 && u < du1 + 1 && vv < 3.3) continue; roundTable(u, vv, 0, 2, '#9a2a20'); }
    },
    cicekci() {
      const bucket = (u, y, v) => {
        geo('metal', g.cyl, '#9aa3a8', u, y + .17, v, [0, 0, 0], [.14, .34, .14]);
        const c = pick(FLOWERS);
        for (let k = 0; k < 9; k++) {
          const a = r() * 6.28, rr = r() * .1, hh = .45 + r() * .3, pu = u + Math.cos(a) * rr, pv = v + Math.sin(a) * rr;
          box('yaprak', pu - .006, pu + .006, y + .3, y + .3 + hh, pv - .006, pv + .006, { color: '#3d6b2a' });
          geo('urun', g.ball, c, pu, y + .32 + hh, pv, [r(), r(), 0], [.045, .04, .045]);
        }
      };
      for (const side of ['L', 'R']) {
        for (let i = 0; i < 3; i++) { const d1 = 1.2 - i * .38, y = i * .3; rbox('ahsap', side, 1.6, D - 1.6, 0, d1, y, y + .3, { color: '#6d5a44' }); for (let a = 1.8; a < D - 1.7; a += .34) { const p = rpt(side, a, d1 - .2); bucket(p[0], y + .3, p[1]); } }
        const q = rect(side, 1.6, D - 1.6, 0, 1.2); collide(q[0], q[1], 0, 1.2, q[2], q[3]);
      }
      table(W / 2 - .8, W / 2 + .8, 3.6, 4.6, .8, 'ahsap', '#7b6040');
      for (let k = 0; k < 5; k++) { const u = W / 2 - .6 + k * .3; geo('kumas', g.cone, pick(['#f2e9e0', '#d9c7b0', '#e8d0dd']), u, .95, 4.1, [Math.PI, 0, .3], [.4, 1, .4]); for (let j = 0; j < 5; j++) geo('urun', g.ball, pick(FLOWERS), u + (r() - .5) * .12, 1.12 + r() * .06, 4.1 + (r() - .5) * .12, [0, 0, 0], [.04, .04, .04]); }
      for (const [u, v] of [[.6, D - .8], [W - .6, D - .8], [W / 2, D - .7]]) plant(u, v, 1.6);
      counter(W / 2 - .9, W / 2 + .9, D - 2.4, D - 1.8, '#6d5a44'); register(W / 2 + .4, D - 2.1);
      geo('kumas', g.cyl, '#e8d0dd', W / 2 - .5, 1.12, D - 2.1, [0, 0, Math.PI / 2], [.08, .7, .08]);
    },
    pasaj() {
      // Yan duvarlarda küçük vitrinler
      for (const side of ['L', 'R']) {
        for (let a = 1.2; a + 1.6 < D - 2; a += 2) {
          rbox('boya', side, a, a + 1.6, 0, .35, 0, .8, { color: '#3b2f28' });
          rbox('isik', side, a + .05, a + 1.55, 0, .02, .8, 2.1, { color: pick(['#fff4dc', '#f2f6ff', '#fff0e6']) });
          rbox('cam', side, a, a + 1.6, .33, .35, .8, 2.2);
          rbox('boya', side, a, a + 1.6, 0, .35, 2.2, 2.6, { color: '#3b2f28' });
          for (let k = 0; k < 8; k++) { const p = rpt(side, a + .2 + k * .17, .18); geo('urunParlak', g.ball, pick(['#c9a24a', '#2e6f8e', '#a3262e', '#eae2d2', '#3a3a3e']), p[0], .9 + (k % 2) * .5, p[1], [0, 0, 0], [.06, .06, .06]); }
          const q = rect(side, a, a + 1.6, 0, .35); collide(q[0], q[1], 0, 2.6, q[2], q[3]);
        }
      }
      // Merdiven: arka duvar boyunca, +u yönünde yükselir.
      const us = 1.2, run = .3, rise = G / 15, ue = us + 15 * run * 1.5, vb = D - 1.5;
      for (let i = 0; i < 15; i++) box('mermer', us + i * run * 1.5, ue, i * rise, (i + 1) * rise, vb, D);
      b.floor(X(us), X(ue), Z(vb), Z(D), 0, { axis: 'x', a0: X(us - run * .75), a1: X(ue - run * .75), y0: 0, y1: G }); // basamak ortasında basamak üstü
      // korkuluk
      const ang = Math.atan2(G, ue - us), len = Math.hypot(G, ue - us);
      geo('metal', new T.BoxGeometry(len, .05, .05), '#2a2a2a', (us + ue) / 2, G / 2 + .95, vb + .03, [0, 0, ang]);
      for (let i = 1; i < 15; i += 2) { const u = us + i * run * 1.5 + .2; box('metal', u - .015, u + .015, (i + 1) * rise, (i + 1) * rise + .95, vb + .01, vb + .05, { color: '#2a2a2a' }); }
      collide(us + .7, ue, 0, 9, vb - .02, vb + .06);
      // Üst kat döşemesi (merdiven boşluğu hariç)
      const slab = (u0, u1, v0, v1) => { box('boya', u0, u1, G - .3, G - .02, v0, v1, { color: '#f4f2ee' }); box('parke', u0, u1, G - .02, G, v0, v1); b.floor(X(u0), X(u1), Z(v0), Z(v1), G); };
      slab(0, W, 0, vb); slab(ue, W, vb, D); slab(0, us, vb, D);
      // boşluk korkulukları (üst kat)
      box('cam', us, ue, G, G + 1, vb - .02, vb); box('metal', us, ue, G + 1, G + 1.04, vb - .04, vb + .02, { color: '#2a2a2a' });
      box('cam', us - .02, us, G, G + 1, vb, D); box('metal', us - .04, us + .02, G + 1, G + 1.04, vb, D, { color: '#2a2a2a' });
      collide(us - .06, us + .06, G - .1, G + 6, vb, D);
      // Zemin kat ışıkları
      for (let v = 1.5; v < vb - .5; v += 2.4) box('isik', W / 2 - .9, W / 2 + .9, G - .34, G - .31, v - .25, v + .25, { color: '#fff1d8' });
      plant(W / 2 - 1.6, vb - 1.2, 1.4); plant(W / 2 + 1.6, vb - 1.2, 1.4);
      // ------------------------- Üst kat: kafe
      const y0 = G, top = G + F;
      box('boya', 0, W, top - .3, top, 0, D, { color: '#f4f2ee' });
      box('siva', 0, .02, y0, top - .3, 0, D, { color: '#d8c4a2' }); box('siva', W - .02, W, y0, top - .3, 0, D, { color: '#d8c4a2' });
      box('tugla', 0, W, y0, top - .3, D - .04, D - .02);
      counter(ue + .6, W - .5, D - 1.3, D - .7, '#5b3a22', '#efe9df', y0);
      box('metal', W - 1.4, W - .8, y0 + 1, y0 + 1.45, D - 1.2, D - .8, { color: '#c4c6c8' });
      for (const [u, v] of [[1.6, 1.8], [4, 1.8], [6.4, 1.8], [8.8, 1.8], [11.2, 1.8], [2.6, 4.4], [5.4, 4.4], [8.2, 4.4], [11, 4.4], [4, 6.8], [7.2, 6.8], [10.4, 6.8]]) {
        if (u > W - .8) continue;
        roundTable(u, v, y0, 2, '#4a3324'); pendant(u, v, top - .3, .9);
      }
      plant(.6, .8, 1.4, y0); plant(W - .6, .8, 1.4, y0);
    },
    kepenk() { }
  };
  T_[S.type]?.();
  return { light: [X(W / 2), G - 1.5, Z(D / 2)], upper: S.type === 'pasaj' ? [X(W / 2), G + F - .8, Z(D / 2)] : null };
}
