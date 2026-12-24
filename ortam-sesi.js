import { EVENING_SPOTS } from './sahil.js';

// Ortam sesi: kıyıya vuran dalgalar, köpük hışırtısı, rüzgâr, martılar, şehir uğultusu,
// uzaktan geçen arabalar, gece cırcır böcekleri, akşam/gece kayalıkta akustik gitar,
// çimlerde oturan grupların hafif konuşma mırıltısı ve ara sıra vapur düdüğü.
// Çarşıda gerçek kalabalık kaydı, ayak sesleri ve çay bardakları;
// sakin mahalle sokaklarında serçeler duyulur. Deniz yalnız kıyıda işitilir.
// Kalabalık dışında hepsi Web Audio ile üretilir. Karışım, oyuncunun kıyıya uzaklığına,
// denizin hangi yanda kaldığına (stereo) ve gece/gündüze göre sürekli ayarlanır.
// Kemal Paşa Caddesi ekseni (carsi.js cephelerinin ortası): çarşı girişinden Anayasa Meydanı yönüne.
const BAZAAR = [[-66, -35], [-145, -99], [-215, -148], [-302, -210]];
export function bazaarLevel(x, z) {
  let best = Infinity;
  for (let i = 0; i < BAZAAR.length - 1; i++) {
    const [ax, az] = BAZAAR[i], dx = BAZAAR[i + 1][0] - ax, dz = BAZAAR[i + 1][1] - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - ax - t * dx, z - az - t * dz));
  }
  const k = Math.max(0, Math.min(1, 1 - (best - 12) / 58)); // 12 m'ye kadar tam, 70 m'de sıfır
  return k * k * (3 - 2 * k);
}
// Deniz: ilk 10 m'de tam, 85 m'de tamamen susar.
export const seaLevel = d => Math.max(0, Math.min(1, 1 - (d - 10) / 75)) ** 1.6;

// crowd(): sahnedeki yayalar; kalabalık sesi çevredeki gerçek insan sayısını da izler.
export function createAmbience({ shore, crowd = () => [] }) {
  let ac = null, master = null, on = false, pumpTimer = 0;
  let pink, brown, rev, seaPan, waveBus, bedSea, wind, windBp, city, nightBus, sfx;
  let guitarBus, guitarPan, chatBus, chatPan;
  let rainBus, rideBus, crowdBus, stepBus, windBus, birdBus, radioBus, radioOn = false, rainOn = false, rideSp = 0, moto = null;
  let outboard=null, windK=.4; // windK: 0 sakin .. 1 rüzgârlı (havadan gelir)
  const mix = { sea: .6, city: .4, pan: 0, night: false, pier: false, guitar: 0, guitarPan: 0, chat: 0, chatPan: 0, crowd: 0, quiet: 0 };
  const next = { wave: 0, gull: 0, car: 0, cricket: 0, horn: 0, gust: 0, guitar: 0, chat: 0, radio: 0, step: 0, glass: 0, sparrow: 0 };
  const R = Math.random, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

  // Döngüde tıklama olmasın diye başı/sonu harmanlanmış stereo gürültü.
  function noise(kind, sec) {
    const sr = ac.sampleRate, n = Math.floor(sr * sec), f = Math.floor(sr * .5), b = ac.createBuffer(2, n, sr);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c); let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
      for (let i = 0; i < n; i++) {
        const w = R() * 2 - 1;
        if (kind === 'pink') {
          b0 = .99886 * b0 + w * .0555179; b1 = .99332 * b1 + w * .0750759; b2 = .969 * b2 + w * .153852;
          b3 = .8665 * b3 + w * .3104856; b4 = .55 * b4 + w * .5329522; b5 = -.7616 * b5 - w * .016898;
          d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * .5362) * .11; b6 = w * .115926;
        } else { last = (last + .02 * w) / 1.02; d[i] = last * 3.5; }
      }
      for (let i = 0; i < f; i++) { const t = i / f; d[i] = d[i] * t + d[n - f + i] * (1 - t); }
    }
    return { buf: b, end: (n - f) / sr };
  }
  function loopSrc(nz, offset = 0) {
    const s = ac.createBufferSource(); s.buffer = nz.buf; s.loop = true; s.loopStart = 0; s.loopEnd = nz.end;
    s.start(0, offset % nz.end); return s;
  }
  function oneShot(nz, t, dur) {
    const s = ac.createBufferSource(); s.buffer = nz.buf; s.start(t, R() * Math.max(0, nz.end - dur - .1)); s.stop(t + dur);
    return s;
  }
  function filter(type, f, q = .7) { const x = ac.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; return x; }
  function gain(v) { const g = ac.createGain(); g.gain.value = v; return g; }
  function panner(p) { const x = ac.createStereoPanner(); x.pan.value = clamp(p, -1, 1); return x; }
  function chain(...n) { for (let i = 0; i < n.length - 1; i++) n[i].connect(n[i + 1]); return n[n.length - 1]; }
  function cleanup(src, ...nodes) { src.onended = () => nodes.forEach(n => n.disconnect()); }

  // Dıştan takma motor: ateşleme darbeleri, mekanik titreşim ve pervane suyu.
  // Kayığa binerken başlatılır, karaya dönünce kaynaklar serbest bırakılır.
  function startOutboard(land=false){ // land: motosiklet; su sesi yok, devir daha yüksek
    const engine=gain(0),wash=gain(0),sources=[];
    engine.connect(master);wash.connect(master);
    // Ateşleme darbesi: üst harmonikler güçlü, böylece ses bas uğultusu değil "tırıl tırıl" olur.
    const harmonics=[0,.35,.6,.55,.7,.5,.55,.42,.45,.36,.38,.3,.3,.24,.24,.2,.2,.16,.16,.13,.12,.1,.1,.08];
    const pulse=ac.createOscillator();
    pulse.setPeriodicWave(ac.createPeriodicWave(new Float32Array(harmonics.length),Float32Array.from(harmonics)));
    pulse.frequency.value=26;
    // Hafif yumuşak kırpma: egzoz pürüzü.
    const shaper=ac.createWaveShaper();
    {const n=1024,c=new Float32Array(n);for(let i=0;i<n;i++){const x=i/(n-1)*2-1;c[i]=Math.tanh(2.4*x)/Math.tanh(2.4)}shaper.curve=c;}
    const drive=gain(.9),lowCut=filter('highpass',120,.6),boom=filter('peaking',210,1.1),exhaust=filter('lowpass',1100,.5);
    boom.gain.value=-8;
    chain(pulse,drive,shaper,lowCut,boom,exhaust,engine);
    // Devir hiç tam sabit durmaz.
    const vibration=loopSrc(brown,2.9);
    chain(vibration,filter('lowpass',8),gain(35),pulse.detune);
    // Mekanik tıkırtı ve dişli vınlaması (orta-tiz bölgede).
    const mechanical=loopSrc(pink,3.5),band=filter('bandpass',1500,2.2);
    chain(mechanical,band,gain(.9),engine);
    // Düşük devirde tekneye çarpan su, hızlanırken iki yandan gelen köpük.
    const spray=loopSrc(pink,8.2),cutoff=filter('lowpass',900);
    chain(spray,filter('highpass',500,.55),cutoff,wash);
    const surge=loopSrc(brown,5.2);
    chain(surge,filter('lowpass',2),gain(480),cutoff.frequency);
    pulse.start();
    sources.push(pulse,vibration,mechanical,spray,surge);
    return {
      set(speed,anchored){
        const t=ac.currentTime,load=anchored?0:clamp(Math.abs(speed)/(speed<0?6:10));
        const rpm=Math.sqrt(load);
        pulse.frequency.setTargetAtTime((26+94*rpm)*(land?1.3:1),t,.16);
        exhaust.frequency.setTargetAtTime(1100+2600*load,t,.2);
        band.frequency.setTargetAtTime(1500+1700*rpm,t,.15);
        engine.gain.setTargetAtTime(anchored?0:.07+.07*load,t,.09);
        cutoff.frequency.setTargetAtTime(1050+4650*load,t,.32);
        wash.gain.setTargetAtTime(land?0:.12+.7*load,t,.26);
      },
      stop(){
        const t=ac.currentTime;
        engine.gain.setTargetAtTime(0,t,.045);wash.gain.setTargetAtTime(0,t,.07);
        for(const source of sources)source.stop(t+.5);
        cleanup(pulse,engine,wash);
      }
    };
  }
  // Test için: motoru belirli hızda çevrim dışı üretir.
  function _engineTest(ctx,speed){ac=ctx;pink=noise('pink',14);brown=noise('brown',10);master=gain(1);master.connect(ac.destination);startOutboard().set(speed,false);}
  function build(ctx) {
    ac = ctx;
    pink = noise('pink', 14); brown = noise('brown', 10);
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3; comp.attack.value = .008; comp.release.value = .4;
    master = gain(0); chain(master, comp, ac.destination);
    // Açık havada kısa ve yumuşak bir yankı (martı ve düdük uzaktan gelsin).
    rev = ac.createConvolver();
    { const sr = ac.sampleRate, n = sr * 2.6, ir = ac.createBuffer(2, n, sr);
      for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (R() * 2 - 1) * Math.pow(1 - i / n, 3.2) * (i < sr * .02 ? i / (sr * .02) : 1); }
      rev.buffer = ir; }
    chain(rev, gain(.5), master);
    sfx = gain(1); sfx.connect(master);

    // Deniz: sürekli alçak uğultu + üst üste binen dalgalar; denizin bulunduğu yana kaydırılır.
    seaPan = panner(0); seaPan.connect(master);
    bedSea = gain(0); chain(loopSrc(pink, 1.3), filter('lowpass', 380, .5), bedSea, seaPan);
    const bedHiss = gain(.035); chain(loopSrc(pink, 4.1), filter('highpass', 900, .4), filter('lowpass', 2600, .4), bedHiss, bedSea);
    waveBus = gain(0); waveBus.connect(seaPan);

    // Rüzgâr: bant geçiren filtre, frekansı ve gücü rastgele hamlelerle değişir.
    windBp = filter('bandpass', 520, .55); wind = gain(.03);
    windBus = gain(1); chain(loopSrc(pink, 6.2), windBp, wind, panner(.25), windBus, master);
    const wind2 = gain(.4); chain(loopSrc(pink, 2.7), filter('bandpass', 950, 1.2), wind2, wind);

    // Şehir: çok alçak trafik uğultusu + uzak lastik hışırtısı.
    city = gain(0);
    chain(loopSrc(brown, .4), filter('lowpass', 150, .6), gain(.22), city, master);
    const tyres = gain(.18); chain(loopSrc(pink, 5.5), filter('bandpass', 700, .5), filter('lowpass', 1400, .5), tyres, city);

    nightBus = gain(0); nightBus.connect(master);
    guitarPan = panner(0); guitarBus = gain(0);
    const guitarBody = filter('peaking', 115, 1.3); guitarBody.gain.value = 3.0;
    const guitarWarm = filter('lowpass', 3000, .7);
    chain(guitarBus, guitarBody, guitarWarm, guitarPan, master);
    guitarPan.connect(rev);
    chatPan = panner(0); chatBus = gain(0);
    chain(chatBus, filter('highpass', 180, .6), filter('lowpass', 2400, .6), chatPan, master);
    rainBus = gain(0); chain(loopSrc(pink, 3.1), filter('bandpass', 2200, .4), rainBus, master);
    rideBus = gain(0); chain(loopSrc(pink, 7.4), filter('bandpass', 650, .7), rideBus, master);
    crowdBus = gain(0); crowdBus.connect(master);
    stepBus = gain(0); stepBus.connect(master);
    birdBus = gain(0); birdBus.connect(master); birdBus.connect(rev);
    const babbleReady = crowdLoop().then(nz => { chain(loopSrc(nz, R() * nz.end), filter('highpass', 140, .6), crowdBus); }).catch(e => console.warn('Kalabalık kaydı yüklenemedi', e));
    radioBus = gain(0); chain(radioBus, filter('lowpass', 2600, .6), master);
    const t = ac.currentTime;
    for (const k in next) next[k] = t + .3 + R() * 2;
    next.horn = t + 40 + R() * 60;
    return babbleReady;
  }

  // Kalabalık: gerçek bir yaya meydanı kaydı (DrTrumpet, CC BY-SA 4.0, bkz. OKU.txt).
  // Sonu başına harmanlanır, böylece döngüde kesinti duyulmaz.
  async function crowdLoop() {
    const res = await fetch('./models/assets/carsi-kalabalik.mp3'); if (!res.ok) throw new Error('HTTP ' + res.status);
    const raw = await ac.decodeAudioData(await res.arrayBuffer()), sr = raw.sampleRate, skip = Math.floor(sr * .1); // MP3 baş/son boşluğu
    const f = sr * 3, n = raw.length - 2 * skip - f, buf = ac.createBuffer(2, n, sr);
    let sum = 0;
    for (let c = 0; c < 2; c++) {
      const s = raw.getChannelData(Math.min(c, raw.numberOfChannels - 1)).subarray(skip), d = buf.getChannelData(c);
      for (let i = 0; i < n; i++) { d[i] = i < f ? s[i] * Math.sin(i / f * Math.PI / 2) + s[n + i] * Math.cos(i / f * Math.PI / 2) : s[i]; sum += d[i] * d[i]; }
    }
    const k = .12 / Math.sqrt(sum / (2 * n) || 1);
    for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) d[i] *= k; }
    return { buf, end: n / sr };
  }
  // Yanından geçen birinin taş zemindeki adımları.
  function footsteps(t) {
    const n = 5 + Math.floor(R() * 6), gap = .46 + R() * .14, heel = R() < .35, side = R() < .5 ? -1 : 1;
    for (let k = 0; k < n; k++) {
      const a = t + k * gap + R() * .015, u = k / (n - 1), s = oneShot(pink, a, .1), g = gain(0);
      const bp = filter('bandpass', (heel ? 1900 : 850) * (.92 + R() * .16), heel ? 2.5 : 1.1), p = panner(side * (1 - 2 * u) * .8);
      g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime((.25 + .75 * Math.sin(Math.PI * u)) * (heel ? .5 : .6), a + .004); g.gain.exponentialRampToValueAtTime(.0001, a + .08);
      chain(s, bp, g, p, stepBus); cleanup(s, bp, g, p);
    }
    return n * gap * (.4 + R() * .8);
  }
  // İnce belli bardakta çay kaşığı.
  function teaGlass(t) {
    const n = 2 + Math.floor(R() * 5), f = 2700 + R() * 900, p = panner((R() - .5) * 1.5), far = .012 + R() * .025;
    p.connect(stepBus);
    for (let k = 0; k < n; k++) {
      const a = t + k * (.13 + R() * .03);
      [1, 2.32].forEach((m, i) => {
        const o = ac.createOscillator(), g = gain(0); o.frequency.value = f * m * (.99 + R() * .02);
        g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(far * (i ? .4 : 1), a + .002); g.gain.exponentialRampToValueAtTime(.00001, a + .16);
        chain(o, g, p); o.start(a); o.stop(a + .18); cleanup(o, g);
      });
    }
    return 4 + R() * 9;
  }
  function sparrow(t) {
    const n = 2 + Math.floor(R() * 6), f = 3300 + R() * 1300, p = panner((R() - .5) * 1.7), far = .012 + R() * .025;
    p.connect(birdBus);
    let a = t;
    for (let k = 0; k < n; k++) {
      const len = .05 + R() * .06, o = ac.createOscillator(), g = gain(0);
      o.frequency.setValueAtTime(f * (.9 + R() * .1), a); o.frequency.exponentialRampToValueAtTime(f * (1.2 + R() * .15), a + len * .35); o.frequency.exponentialRampToValueAtTime(f * .82, a + len);
      g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(far, a + .01); g.gain.linearRampToValueAtTime(0, a + len);
      chain(o, g, p); o.start(a); o.stop(a + len + .02); cleanup(o, g);
      a += len + .06 + R() * .16;
    }
    return a - t + .8 + R() * 5;
  }

  // --- Olaylar ---
  function wave(t) {
    const big = .45 + R() * .6, rise = 1.3 + R() * 1.7, fall = 2.6 + R() * 3.2, end = t + rise + fall + .5, p = panner((R() - .5) * .7);
    // Kabaran dalga ve kıyıya çarpış.
    const lp = filter('lowpass', 220, .3), g = gain(.0001), s = oneShot(pink, t, end - t);
    lp.frequency.setValueAtTime(220, t); lp.frequency.exponentialRampToValueAtTime(480 + (650 + 500 * windK) * big, t + rise); lp.frequency.exponentialRampToValueAtTime(300, t + rise + fall);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(1.7 * big * (.75 + .6 * windK), t + rise); g.gain.exponentialRampToValueAtTime(.0001, t + rise + fall);
    chain(s, lp, g, p, waveBus); cleanup(s, lp, g);
    // Dalganın kıyıya oturduğu andaki gövdeli, boğuk çarpma.
    const tb = t + rise - .15, lb = filter('lowpass', 170, .7), gb = gain(.0001), sb = oneShot(brown, tb, 2.2);
    gb.gain.setValueAtTime(.0001, tb); gb.gain.exponentialRampToValueAtTime(1.3 * big * (.6 + .8 * windK), tb + .14); gb.gain.exponentialRampToValueAtTime(.0001, tb + 2);
    chain(sb, lb, gb, p); cleanup(sb, lb, gb);
    // Geri çekilen köpüğün hışırtısı (en son bittiği için panner bağlantısını s2 kapatır).
    const hp = filter('highpass', 700, .5), lp2 = filter('lowpass', 3200, .4), g2 = gain(.0001), s2 = oneShot(pink, t + rise * .85, fall * 1.3 + .3);
    g2.gain.setValueAtTime(.0001, t + rise * .85); g2.gain.exponentialRampToValueAtTime(.3 * big, t + rise + .25); g2.gain.exponentialRampToValueAtTime(.0001, t + rise + fall * 1.3);
    chain(s2, hp, lp2, g2, p); cleanup(s2, hp, lp2, g2, p);
    return (rise * .7 + 1.8 + R() * 3.5) * (1.15 - .45 * windK);
  }
  function gull(t) {
    const n = 2 + Math.floor(R() * 4), base = 1050 + R() * 600, dist = .35 + R() * .65, p = panner(mix.pan * .5 + (R() - .5) * 1.4);
    const out = gain(.045 * dist), bp = filter('bandpass', 1900, .9);
    chain(out, bp, p, sfx); p.connect(rev);
    let tk = t, lastOsc = null;
    for (let k = 0; k < n; k++) {
      const len = k === n - 1 ? .42 : .2 + R() * .08, o = ac.createOscillator(), o2 = ac.createOscillator(), vib = ac.createOscillator(), vg = gain(base * .06), e = gain(0);
      o.type = 'sawtooth'; o2.type = 'triangle'; vib.frequency.value = 26 + R() * 10; chain(vib, vg); vg.connect(o.frequency); vg.connect(o2.frequency);
      const f = base * (1 + (R() - .5) * .08);
      for (const osc of [o, o2]) {
        const m = osc === o ? 1 : 2.01;
        osc.frequency.setValueAtTime(f * .78 * m, tk); osc.frequency.exponentialRampToValueAtTime(f * 1.22 * m, tk + .05);
        osc.frequency.exponentialRampToValueAtTime(f * (k === n - 1 ? .62 : .8) * m, tk + len);
      }
      const o2g = gain(.35); chain(o2, o2g, e); o.connect(e); e.connect(out);
      e.gain.setValueAtTime(0, tk); e.gain.linearRampToValueAtTime(1, tk + .025); e.gain.setValueAtTime(1, tk + len * .6); e.gain.linearRampToValueAtTime(0, tk + len);
      for (const osc of [o, o2, vib]) { osc.start(tk); osc.stop(tk + len + .02); }
      cleanup(o, o2g, e, vg, vib);
      lastOsc = o;
      tk += len + .07 + R() * .1;
    }
    if (lastOsc) {
      const prevEnd = lastOsc.onended;
      lastOsc.onended = () => { prevEnd?.(); out.disconnect(); bp.disconnect(); p.disconnect(); };
    }
    return 4 + R() * 12;
  }
  function car(t) {
    const dur = 3 + R() * 3, dir = R() < .5 ? -1 : 1, s = oneShot(brown, t, dur), s2 = oneShot(pink, t, dur);
    const bp = filter('lowpass', 300, .6), bp2 = filter('bandpass', 900, .7), g = gain(.0001), p = panner(-dir * .8);
    p.pan.linearRampToValueAtTime(dir * .8, t + dur);
    bp.frequency.setValueAtTime(220, t); bp.frequency.linearRampToValueAtTime(420, t + dur / 2); bp.frequency.linearRampToValueAtTime(200, t + dur);
    const peak = .25 + R() * .35;
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + dur / 2); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    const g2 = gain(.25); chain(s, bp, g); chain(s2, bp2, g2, g); chain(g, p, city);
    cleanup(s, bp, g, p); cleanup(s2, bp2, g2);
    if (R() < .08) horn(t + dur * .4 + R(), .02, p.pan.value, 380 + R() * 120);
    return 2 + R() * 6;
  }
  function horn(t, level, pan, f) {
    // Kısa araba kornası (uzaktan, nadiren).
    const p = panner(pan), g = gain(0), lp = filter('lowpass', 1400, .7); chain(g, lp, p, sfx); p.connect(rev);
    const beeps = R() < .5 ? 1 : 2;
    let last = null;
    for (let i = 0; i < beeps; i++) {
      const a = t + i * .32, o = ac.createOscillator(), o2 = ac.createOscillator(); o.type = o2.type = 'square';
      o.frequency.value = f; o2.frequency.value = f * 1.26; o.connect(g); o2.connect(g);
      g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(level * mix.city, a + .02); g.gain.setValueAtTime(level * mix.city, a + .2); g.gain.linearRampToValueAtTime(0, a + .24);
      o.start(a); o2.start(a); o.stop(a + .26); o2.stop(a + .26);
      last = o2;
    }
    if (last) last.onended = () => { g.disconnect(); lp.disconnect(); p.disconnect(); };
  }
  function ferryHorn(t) {
    // Uzak vapur düdüğü: alçak iki ses, uzun yankı.
    const dur = 2.2 + R() * .8, p = panner(mix.pan * .7), g = gain(0), lp = filter('lowpass', 520, .8), dry = gain(.35);
    chain(g, lp, dry, p, sfx); lp.connect(rev);
    const lvl = .06 * (.4 + mix.sea);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(lvl, t + .35); g.gain.setValueAtTime(lvl, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + .6);
    let last = null;
    for (const f of [92, 138, 184.5]) {
      const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * .97, t); o.frequency.linearRampToValueAtTime(f, t + .3);
      const og = gain(f > 150 ? .4 : 1); chain(o, og, g); o.start(t); o.stop(t + dur + .7);
      last = o;
    }
    if (last) last.onended = () => { g.disconnect(); lp.disconnect(); dry.disconnect(); p.disconnect(); };
    return 110 + R() * 150;
  }
  function crickets(t) {
    // Birkaç cırcır böceği; her biri kendi perdesinde, kısa darbe dizileriyle öter.
    const span = 6;
    for (let v = 0; v < 3; v++) {
      if (R() < .25) continue;
      const o = ac.createOscillator(), e = gain(0), bp = filter('bandpass', 4100, 1.4), p = panner((R() - .5) * 1.6), f = 3700 + R() * 1050, lvl = .01 + R() * .011;
      o.type = 'triangle'; o.frequency.value = f; chain(o, bp, e, p, nightBus);
      let a = t + R() * .5; const gap = .45 + R() * .5, pulses = 2 + Math.floor(R() * 3);
      while (a < t + span) {
        for (let k = 0; k < pulses; k++) { const b = a + k * .045; e.gain.setValueAtTime(0, b); e.gain.linearRampToValueAtTime(lvl, b + .008); e.gain.linearRampToValueAtTime(0, b + .03); }
        a += gap * (.9 + R() * .2);
      }
      o.start(t); o.stop(t + span + .2); cleanup(o, bp, e, p);
    }
    return span;
  }
  // Akustik gitar: Karplus-Strong fiziksel tel sentezi + sıcak arpejler
  const CHORDS = [
    [110.0, 164.81, 220.0, 261.63, 329.63], // Am
    [87.31, 130.81, 174.61, 220.0, 261.63], // F
    [130.81, 164.81, 196.0, 261.63, 329.63], // C
    [98.0, 146.83, 196.0, 246.94, 293.66],  // G
    [82.41, 123.47, 164.81, 196.0, 246.94], // Em
  ];
  const stringCache = new Map();
  function karplusBuffer(freq, dur = 2.4) {
    const key = Math.round(freq * 10);
    if (stringCache.has(key)) return stringCache.get(key);
    const sr = ac.sampleRate, len = Math.floor(sr * dur);
    const buf = ac.createBuffer(1, len, sr), out = buf.getChannelData(0);
    const period = Math.max(2, Math.round(sr / freq));
    const ring = new Float32Array(period);
    let lp = 0;
    for (let i = 0; i < period; i++) { lp = lp * .6 + (R() * 2 - 1) * .4; ring[i] = lp; }
    const damp = .995 - Math.min(.005, freq * .00001);
    let idx = 0, prev = 0;
    for (let i = 0; i < len; i++) {
      const cur = ring[idx];
      ring[idx] = damp * (.54 * cur + .46 * prev);
      prev = cur;
      out[i] = cur;
      idx = (idx + 1) % period;
    }
    const fade = Math.min(len, Math.floor(sr * .004));
    for (let i = 0; i < fade; i++) out[i] *= i / fade;
    stringCache.set(key, buf);
    return buf;
  }
  let chordStep = 0;
  function guitarPluck(t, freq, vel = 1) {
    const s = ac.createBufferSource();
    s.buffer = karplusBuffer(freq);
    const g = gain(.55 * vel);
    chain(s, g, guitarBus);
    s.start(t);
    s.stop(t + 2.35);
    cleanup(s, g);
  }
  function guitarPhrase(t) {
    const pattern = [0, 1, 2, 4, 3, 2, 1, 2];
    const chord = CHORDS[[0, 1, 2, 3, 4, 2, 3, 0][chordStep % 8]];
    chordStep++;
    const stepDur = .29 + R() * .03;
    pattern.forEach((idx, i) => {
      const nt = t + i * stepDur + (R() - .5) * .014;
      const vel = i === 0 ? 1.0 : i === 3 ? .82 : .62 + R() * .15;
      guitarPluck(nt, chord[idx], vel);
    });
    return pattern.length * stepDur + (chordStep % 4 === 0 ? .65 : .12);
  }
  // Çimlerde ve kayalıkta oturan grupların hafif sohbet mırıltısı (formant + sesli temel ton)
  function chatter(t) {
    const voices = 1 + (R() < .65 ? 1 : 0);
    for (let v = 0; v < voices; v++) {
      const female = v === 1 || R() < .45;
      const baseF = female ? 195 + R() * 35 : 118 + R() * 24;
      const f1 = female ? 580 + R() * 160 : 410 + R() * 120;
      const f2 = female ? 1520 + R() * 340 : 1150 + R() * 280;
      const start = t + v * (.22 + R() * .35);
      const sylCount = 3 + Math.floor(R() * 4);
      const dur = sylCount * .28 + .25;
      const vo = ac.createOscillator();
      vo.type = 'sawtooth';
      vo.frequency.setValueAtTime(baseF, start);
      vo.frequency.linearRampToValueAtTime(baseF * (.88 + R() * .16), start + dur);
      const s = oneShot(pink, start, dur);
      const ns = gain(.32), vg = gain(.55);
      const bp1 = filter('bandpass', f1, 4.2), bp2 = filter('bandpass', f2, 4.8);
      const g1 = gain(1.1), g2 = gain(.55), env = gain(.0001), p = panner((R() - .5) * .45);
      chain(vo, vg, bp1); chain(vo, vg, bp2);
      chain(s, ns, bp1); chain(s, ns, bp2);
      chain(bp1, g1, env); chain(bp2, g2, env); chain(env, p, chatBus);
      let st = start;
      for (let k = 0; k < sylCount; k++) {
        const sl = .10 + R() * .07;
        env.gain.setValueAtTime(.0001, st);
        env.gain.linearRampToValueAtTime(.65 + R() * .25, st + .025);
        env.gain.exponentialRampToValueAtTime(.0001, st + sl);
        st += sl + .04 + R() * .055;
      }
      vo.start(start); vo.stop(start + dur);
      cleanup(s, ns, vg, bp1, bp2, g1, g2, env, p);
    }
    return .75 + R() * 1.1;
  }

  // Zamanlayıcı: verilen ana kadar olayları önceden planlar (canlıda her 250 ms'de bir çağrılır).
  function pump(until) {
    const day = !mix.night;
    while (next.wave < until) next.wave += mix.sea > .01 ? wave(next.wave) : 1;
    while (next.gull < until) next.gull += day && mix.sea > .15 && R() < .55 + mix.sea * .4 ? gull(next.gull) : 5 + R() * 6;
    while (next.car < until) next.car += mix.city > .2 && R() < (day ? .8 : .35) ? car(next.car) : 3 + R() * 4;
    while (next.cricket < until) next.cricket += mix.night ? crickets(next.cricket) : 3;
    while (next.guitar < until) next.guitar += mix.night && !mix.aboard && mix.guitar > .02 ? guitarPhrase(next.guitar) : .6;
    while (next.chat < until) next.chat += mix.night && !mix.aboard && mix.chat > .02 ? chatter(next.chat) : .6;
    while (next.step < until) next.step += mix.crowd > .1 ? footsteps(next.step) + (1 - mix.crowd) * 3 : 1;
    while (next.glass < until) next.glass += mix.crowd > .4 ? teaGlass(next.glass) : 3;
    while (next.sparrow < until) next.sparrow += day && !rainOn && mix.quiet > .1 ? sparrow(next.sparrow) : 2;
    while (next.horn < until) next.horn += mix.sea > .25 && R() < .6 ? ferryHorn(next.horn) : 45 + R() * 45;
    while (next.gust < until) {
      const t = next.gust, d = 2.5 + R() * 4.5, strong = R(), nightK = mix.night ? .7 : 1;
      windBp.frequency.setTargetAtTime(320 + strong * 700, t, d * .45);
      wind.gain.setTargetAtTime((.015 + strong * .045) * nightK * (.45 + 1.6 * windK), t, d * .45);
      next.gust += d;
    }
    while (next.radio < until) {
      if (radioOn) {
        const scale = [220, 246.94, 261.63, 293.66, 329.63, 349.23, 392, 440];
        const t = next.radio, f = scale[Math.floor(R() * scale.length)];
        const o = ac.createOscillator(), g = gain(0);
        o.type = 'triangle'; o.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.09, t + .04); g.gain.exponentialRampToValueAtTime(.0001, t + .9);
        o.connect(g).connect(radioBus); o.start(t); o.stop(t + .95);
        next.radio += .45 + (R() < .35 ? .45 : 0);
      } else {
        next.radio += .6;
      }
    }
  }
  function applyMix(tc = .8) {
    const t = ac.currentTime;
    bedSea.gain.setTargetAtTime(.45 * mix.sea * mix.sea, t, tc);
    waveBus.gain.setTargetAtTime(Math.pow(mix.sea, 1.4), t, tc);
    seaPan.pan.setTargetAtTime(mix.pan, t, tc);
    city.gain.setTargetAtTime(mix.city * (mix.night ? .55 : 1) * .9, t, tc);
    nightBus.gain.setTargetAtTime(mix.night && !mix.aboard ? .6 + .4 * (1 - mix.sea) : 0, t, 2);
    guitarBus.gain.setTargetAtTime(mix.night && !mix.aboard ? .42 * mix.guitar : 0, t, .2);
    guitarPan.pan.setTargetAtTime(mix.guitarPan, t, .2);
    chatBus.gain.setTargetAtTime(mix.night && !mix.aboard ? .44 * mix.chat : 0, t, .25);
    chatPan.pan.setTargetAtTime(mix.chatPan, t, .25);
    rainBus?.gain.setTargetAtTime(rainOn ? .14 : 0, t, .5);
    rideBus?.gain.setTargetAtTime(rideSp > 1 ? clamp(rideSp / 20, 0, .18) : 0, t, .2);
    // Rüzgâr hışırtısı dalgaya benzer: binaların arasında kısılır.
    windBus.gain.setTargetAtTime(.2 + mix.sea, t, tc);
    crowdBus.gain.setTargetAtTime(mix.crowd * (mix.night ? .6 : 1) * CROWD, t, tc);
    stepBus.gain.setTargetAtTime(mix.crowd * (mix.night ? .18 : .24), t, tc);
    birdBus.gain.setTargetAtTime(mix.night ? 0 : mix.quiet, t, tc);
    radioBus?.gain.setTargetAtTime(radioOn ? .55 : 0, t, .3);
  }

  const CROWD = .75; // çarşı kalabalığının ses düzeyi
  let lastMix = 0;
  return {
    get on() { return on; },
    get radioOn() { return radioOn; },
    toggleRadio() { radioOn = !radioOn; if (ac && on) applyMix(.2); return radioOn; },
    setRain(v) { rainOn = !!v; if (ac && on) applyMix(.4); },
    setRideSpeed(v) { rideSp = v || 0; if (ac && on) applyMix(.2); },
    // Motosiklet: hız oranı (0…1), inince null.
    setMotor(v) { if (v == null || !ac || !on) { moto?.stop(); moto = null; return; } moto ??= startOutboard(true); moto.set(v * 9, false); },
    setWind(k) { windK = clamp(k); },
    // Oyuncunun/kameranın konumu, bakış yönü (fx,fz) ve gece bilgisi.
    update(x, z, fx, fz, night, now = performance.now(), boat=null, y = 1.7) {
      const changed=mix.aboard!==!!boat||mix.anchored!==boat?.anchored;
      if (!changed && now-lastMix < (boat?65:250)) return;
      lastMix=now;
      mix.aboard=!!boat;mix.anchored=boat?.anchored;
      if(boat&&ac&&on){
        outboard??=startOutboard();
        outboard.set(boat.speed,boat.anchored);
      }else if(outboard){outboard.stop();outboard=null}
      if(boat){
        mix.sea=1;mix.city=0;mix.crowd=0;mix.quiet=0;mix.pan=0;mix.night=!!night;
        if(ac&&on)applyMix(changed ? .15 : .8);
        return;
      }
      const s = shore(x, z), d = s.d;
      // Çevredeki insanlar: 35 m içindekiler, yakın olan daha çok sayılır.
      let near = 0;
      for (const w of crowd()) {
        const q = Math.hypot(w.x - x, w.z - z, (w.y || 0) + 1.7 - y);
        if (q < 35) near += 1 - q / 35;
      }
      const bazaar = bazaarLevel(x, z) * clamp(1 - (y - 12) / 50); // kuş bakışında uğultu uzakta kalır
      mix.crowd = clamp(Math.max(bazaar * (.75 + .25 * clamp(near / 10)), .7 * clamp((near - 2) / 12)));
      // Çarşının cepheleri denizi örter.
      mix.sea = d === Infinity ? 0 : seaLevel(d) * (1 - bazaar);
      // Çarşı yaya bölgesi: trafik yalnız uzaktan gelir.
      mix.city = (.2 + .8 * clamp((d - 25) / 140)) * (1 - .75 * bazaar);
      mix.quiet = clamp(1 - mix.sea * 1.5) * clamp(1 - mix.crowd * 1.6);
      mix.night = !!night;
      const dx = s.x - x, dz = s.z - z, L = Math.hypot(dx, dz), F = Math.hypot(fx, fz) || 1;
      mix.pan = L > 3 ? clamp((dx * -fz / F + dz * fx / F) / L * .75, -.75, .75) : 0;
      const panTo = (tx, tz) => {
        const vx = tx - x, vz = tz - z, d2 = Math.hypot(vx, vz);
        return d2 > 2 ? clamp((vx * -fz / F + vz * fx / F) / d2 * .85, -.85, .85) : 0;
      };
      const dg = Math.hypot(EVENING_SPOTS.guitar.x - x, EVENING_SPOTS.guitar.z - z);
      mix.guitar = mix.night ? clamp(1 - (dg - 3) / 34) ** 1.5 : 0;
      mix.guitarPan = panTo(EVENING_SPOTS.guitar.x, EVENING_SPOTS.guitar.z);
      let bestG = null, bestD = Infinity;
      for (const g of EVENING_SPOTS.groups) {
        const d0 = Math.hypot(g.x - x, g.z - z);
        if (d0 < bestD) { bestD = d0; bestG = g; }
      }
      mix.chat = mix.night && bestG ? clamp(1 - (bestD - 3) / 30) ** 1.5 : 0;
      mix.chatPan = bestG ? panTo(bestG.x, bestG.z) : 0;
      if (ac && on) applyMix();
    },
    async toggle() {
      if (!ac) {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) throw new Error('no audio');
        build(new AC());
        document.addEventListener('visibilitychange', () => { if (!on) return; document.hidden ? ac.suspend() : ac.resume(); });
      }
      await ac.resume(); on = !on;
      master.gain.setTargetAtTime(on ? .65 : 0, ac.currentTime, .6);
      if(!on&&outboard){outboard.stop();outboard=null}
      clearInterval(pumpTimer);
      if (on) { applyMix(.05); const t = ac.currentTime; for (const k in next) next[k] = Math.max(next[k], t + .2); pumpTimer = setInterval(() => !document.hidden && pump(ac.currentTime + 1.2), 250); pump(t + 1.2); }
      return on;
    },
    get mix() { return { ...mix }; },
    // Test için: çevrim dışı bir bağlamda belirli bir karışımı baştan sona üretir.
    _engine: (ctx, speed) => _engineTest(ctx, speed),
    async _offline(ctx, m, sec) { Object.assign(mix, m); await build(ctx); on = true; master.gain.value = .65; applyMix(.01); pump(sec); }
  };
}
