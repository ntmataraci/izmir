// Ortam sesi: kıyıya vuran dalgalar, köpük hışırtısı, rüzgâr, martılar, şehir uğultusu,
// uzaktan geçen arabalar, gece cırcır böcekleri ve ara sıra vapur düdüğü.
// Hepsi Web Audio ile üretilir (dosya yüklemez). Karışım, oyuncunun kıyıya uzaklığına,
// denizin hangi yanda kaldığına (stereo) ve gece/gündüze göre sürekli ayarlanır.
export function createAmbience({ shore }) {
  let ac = null, master = null, on = false, pumpTimer = 0;
  let pink, brown, rev, seaPan, waveBus, bedSea, wind, windBp, city, nightBus, sfx;
  let outboard=null, windK=.4; // windK: 0 sakin .. 1 rüzgârlı (havadan gelir)
  const mix = { sea: .6, city: .4, pan: 0, night: false, pier: false };
  const next = { wave: 0, gull: 0, car: 0, cricket: 0, horn: 0, gust: 0 };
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
  function startOutboard(){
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
        pulse.frequency.setTargetAtTime(26+94*rpm,t,.16);
        exhaust.frequency.setTargetAtTime(1100+2600*load,t,.2);
        band.frequency.setTargetAtTime(1500+1700*rpm,t,.15);
        engine.gain.setTargetAtTime(anchored?0:.07+.07*load,t,.09);
        cutoff.frequency.setTargetAtTime(1050+4650*load,t,.32);
        wash.gain.setTargetAtTime(.12+.7*load,t,.26);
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
    chain(loopSrc(pink, 6.2), windBp, wind, panner(.25), master);
    const wind2 = gain(.4); chain(loopSrc(pink, 2.7), filter('bandpass', 950, 1.2), wind2, wind);

    // Şehir: çok alçak trafik uğultusu + uzak lastik hışırtısı.
    city = gain(0);
    chain(loopSrc(brown, .4), filter('lowpass', 150, .6), gain(.22), city, master);
    const tyres = gain(.18); chain(loopSrc(pink, 5.5), filter('bandpass', 700, .5), filter('lowpass', 1400, .5), tyres, city);

    nightBus = gain(0); nightBus.connect(master);
    const t = ac.currentTime;
    for (const k in next) next[k] = t + .3 + R() * 2;
    next.horn = t + 40 + R() * 60;
  }

  // --- Olaylar ---
  function wave(t) {
    const big = .45 + R() * .6, rise = 1.3 + R() * 1.7, fall = 2.6 + R() * 3.2, end = t + rise + fall + .5, p = panner((R() - .5) * .7);
    // Kabaran dalga ve kıyıya çarpış.
    const lp = filter('lowpass', 220, .3), g = gain(.0001), s = oneShot(pink, t, end - t);
    lp.frequency.setValueAtTime(220, t); lp.frequency.exponentialRampToValueAtTime(480 + (650 + 500 * windK) * big, t + rise); lp.frequency.exponentialRampToValueAtTime(300, t + rise + fall);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(1.7 * big * (.75 + .6 * windK), t + rise); g.gain.exponentialRampToValueAtTime(.0001, t + rise + fall);
    chain(s, lp, g, p, waveBus); cleanup(s, lp, g, p);
    // Dalganın kıyıya oturduğu andaki gövdeli, boğuk çarpma.
    const tb = t + rise - .15, lb = filter('lowpass', 170, .7), gb = gain(.0001), sb = oneShot(brown, tb, 2.2);
    gb.gain.setValueAtTime(.0001, tb); gb.gain.exponentialRampToValueAtTime(1.3 * big * (.6 + .8 * windK), tb + .14); gb.gain.exponentialRampToValueAtTime(.0001, tb + 2);
    chain(sb, lb, gb, p); cleanup(sb, lb, gb);
    // Geri çekilen köpüğün hışırtısı.
    const hp = filter('highpass', 700, .5), lp2 = filter('lowpass', 3200, .4), g2 = gain(.0001), s2 = oneShot(pink, t + rise * .85, fall * 1.3 + .3);
    g2.gain.setValueAtTime(.0001, t + rise * .85); g2.gain.exponentialRampToValueAtTime(.3 * big, t + rise + .25); g2.gain.exponentialRampToValueAtTime(.0001, t + rise + fall * 1.3);
    chain(s2, hp, lp2, g2, p); cleanup(s2, hp, lp2, g2);
    return (rise * .7 + 1.8 + R() * 3.5) * (1.15 - .45 * windK);
  }
  function gull(t) {
    const n = 2 + Math.floor(R() * 4), base = 1050 + R() * 600, dist = .35 + R() * .65, p = panner(mix.pan * .5 + (R() - .5) * 1.4);
    const out = gain(.045 * dist), bp = filter('bandpass', 1900, .9);
    chain(out, bp, p, sfx); p.connect(rev);
    let tk = t;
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
      tk += len + .07 + R() * .1;
    }
    setTimeout(() => { out.disconnect(); bp.disconnect(); p.disconnect(); }, (tk - ac.currentTime + 3) * 1000);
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
    for (let i = 0; i < beeps; i++) {
      const a = t + i * .32, o = ac.createOscillator(), o2 = ac.createOscillator(); o.type = o2.type = 'square';
      o.frequency.value = f; o2.frequency.value = f * 1.26; o.connect(g); o2.connect(g);
      g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(level * mix.city, a + .02); g.gain.setValueAtTime(level * mix.city, a + .2); g.gain.linearRampToValueAtTime(0, a + .24);
      o.start(a); o2.start(a); o.stop(a + .26); o2.stop(a + .26);
    }
    setTimeout(() => { g.disconnect(); lp.disconnect(); p.disconnect(); }, (t - ac.currentTime + 4) * 1000);
  }
  function ferryHorn(t) {
    // Uzak vapur düdüğü: alçak iki ses, uzun yankı.
    const dur = 2.2 + R() * .8, p = panner(mix.pan * .7), g = gain(0), lp = filter('lowpass', 520, .8), dry = gain(.35);
    chain(g, lp, dry, p, sfx); lp.connect(rev);
    const lvl = .06 * (.4 + mix.sea);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(lvl, t + .35); g.gain.setValueAtTime(lvl, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + .6);
    for (const f of [92, 138, 184.5]) {
      const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * .97, t); o.frequency.linearRampToValueAtTime(f, t + .3);
      const og = gain(f > 150 ? .4 : 1); chain(o, og, g); o.start(t); o.stop(t + dur + .7);
    }
    setTimeout(() => { g.disconnect(); lp.disconnect(); dry.disconnect(); p.disconnect(); }, (t - ac.currentTime + dur + 4) * 1000);
    return 110 + R() * 150;
  }
  function crickets(t) {
    // Birkaç cırcır böceği; her biri kendi perdesinde, kısa darbe dizileriyle öter.
    const span = 6;
    for (let v = 0; v < 3; v++) {
      if (R() < .25) continue;
      const o = ac.createOscillator(), e = gain(0), p = panner((R() - .5) * 1.6), f = 3900 + R() * 1300, lvl = .012 + R() * .014;
      o.frequency.value = f; chain(o, e, p, nightBus);
      let a = t + R() * .5; const gap = .45 + R() * .5, pulses = 2 + Math.floor(R() * 3);
      while (a < t + span) {
        for (let k = 0; k < pulses; k++) { const b = a + k * .045; e.gain.setValueAtTime(0, b); e.gain.linearRampToValueAtTime(lvl, b + .008); e.gain.linearRampToValueAtTime(0, b + .03); }
        a += gap * (.9 + R() * .2);
      }
      o.start(t); o.stop(t + span + .2); cleanup(o, e, p);
    }
    return span;
  }

  // Zamanlayıcı: verilen ana kadar olayları önceden planlar (canlıda her 250 ms'de bir çağrılır).
  function pump(until) {
    const day = !mix.night;
    while (next.wave < until) next.wave += mix.sea > .03 ? wave(next.wave) : 2;
    while (next.gull < until) next.gull += day && mix.sea > .15 && R() < .55 + mix.sea * .4 ? gull(next.gull) : 5 + R() * 6;
    while (next.car < until) next.car += mix.city > .2 && R() < (day ? .8 : .35) ? car(next.car) : 3 + R() * 4;
    while (next.cricket < until) next.cricket += mix.night ? crickets(next.cricket) : 3;
    while (next.horn < until) next.horn += mix.sea > .25 && R() < .6 ? ferryHorn(next.horn) : 45 + R() * 45;
    while (next.gust < until) {
      const t = next.gust, d = 2.5 + R() * 4.5, strong = R(), nightK = mix.night ? .7 : 1;
      windBp.frequency.linearRampToValueAtTime(320 + strong * 700, t + d);
      wind.gain.linearRampToValueAtTime((.015 + strong * .045) * (.6 + mix.sea * .6) * nightK * (.45 + 1.6 * windK), t + d);
      next.gust += d;
    }
  }
  function applyMix(tc = .8) {
    const t = ac.currentTime;
    bedSea.gain.setTargetAtTime(.45 * mix.sea * mix.sea + .02, t, tc);
    waveBus.gain.setTargetAtTime(Math.pow(mix.sea, 1.4), t, tc);
    seaPan.pan.setTargetAtTime(mix.pan, t, tc);
    city.gain.setTargetAtTime(mix.city * (mix.night ? .55 : 1) * .9, t, tc);
    nightBus.gain.setTargetAtTime(mix.night && !mix.aboard ? .6 + .4 * (1 - mix.sea) : 0, t, 2);
  }

  let lastMix = 0;
  return {
    get on() { return on; },
    setWind(k) { windK = clamp(k); },
    // Oyuncunun/kameranın konumu, bakış yönü (fx,fz) ve gece bilgisi.
    update(x, z, fx, fz, night, now = performance.now(), boat=null) {
      const changed=mix.aboard!==!!boat||mix.anchored!==boat?.anchored;
      if (!changed && now-lastMix < (boat?65:250)) return;
      lastMix=now;
      mix.aboard=!!boat;mix.anchored=boat?.anchored;
      if(boat&&ac&&on){
        outboard??=startOutboard();
        outboard.set(boat.speed,boat.anchored);
      }else if(outboard){outboard.stop();outboard=null}
      if(boat){
        mix.sea=1;mix.city=0;mix.pan=0;mix.night=!!night;
        if(ac&&on)applyMix(changed ? .15 : .8);
        return;
      }
      const s = shore(x, z), d = s.d;
      mix.sea = d === Infinity ? 0 : clamp(1 - (d - 6) / 130) ** 1.5;
      mix.city = .2 + .8 * clamp((d - 25) / 140);
      mix.night = !!night;
      const dx = s.x - x, dz = s.z - z, L = Math.hypot(dx, dz), F = Math.hypot(fx, fz) || 1;
      mix.pan = L > 3 ? clamp((dx * -fz / F + dz * fx / F) / L * .75, -.75, .75) : 0;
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
    // Test için: çevrim dışı bir bağlamda belirli bir karışımı baştan sona üretir.
    _engine: (ctx, speed) => _engineTest(ctx, speed),
    _offline(ctx, m, sec) { Object.assign(mix, m); build(ctx); on = true; master.gain.value = .65; applyMix(.01); pump(sec); }
  };
}
