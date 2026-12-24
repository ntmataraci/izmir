// Küçük oyunların sesleri: tamamı WebAudio ile üretilir, dosya gerekmez.

let ctx = null, noise = null;
function ac() {
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    if (!noise) {
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return ctx;
  } catch { return null; }
}
function env(a, t0, peak, dur, attack = .004) {
  const g = a.createGain();
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(peak, t0 + attack);
  g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
  g.connect(a.destination); return g;
}
function tone(a, f, t0, peak, dur, type = 'sine', f1 = null) {
  const o = a.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t0);
  if (f1) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
  o.connect(env(a, t0, peak, dur)); o.start(t0); o.stop(t0 + dur + .02);
}
function hiss(a, t0, peak, dur, type, f, q = 1, f1 = null) {
  const s = a.createBufferSource(); s.buffer = noise;
  const b = a.createBiquadFilter(); b.type = type; b.frequency.setValueAtTime(f, t0); b.Q.value = q;
  if (f1) b.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
  s.connect(b).connect(env(a, t0, peak, dur, .01)); s.start(t0, Math.random() * .5); s.stop(t0 + dur + .02);
}

// Makaranın tek "tık"ı: mandal dişine çarpan küçük metal.
function tick(a, t0, v, pitch = 1) {
  hiss(a, t0, .32 * v, .018, 'bandpass', 5200 * pitch, 2.5);
  tone(a, 2600 * pitch, t0, .05 * v, .02, 'square');
}

export {ac as gameAudio};
export const sfx = {
  note(index){
    const a=ac();if(!a)return;
    const f=[261.63,329.63,392,440][index];
    tone(a,f,a.currentTime,.19,.43,'triangle');
    tone(a,2*f,a.currentTime,.045,.26);
  },
  depart(train){
    const a=ac();if(!a)return;
    const t=a.currentTime;
    if(train){
      tone(a,740,t,.2,.32,'sine');tone(a,554,t+.26,.18,.45,'sine');
    }else{
      tone(a,146,t,.23,1.74,'sawtooth',139);tone(a,220,t,.14,1.7,'triangle',210);
      hiss(a,t,.28,.43,'lowpass',760);
    }
  },
  // İleri ve geri sürtüşte frekans yönü değişir. Islak bez daha boğuk.
  brush(stage) {
    const a = ac(); if (!a) return;
    const hz = [3800, 1050, 2400, 1560, 4900][stage], t = a.currentTime;
    for (const i of [0,1]) {
      const at = t + i*.185;
      hiss(a, at, .54, .23, 'bandpass', hz*(i ? 1.28 : .73), .78, hz*(i ? .76 : 1.32));
      hiss(a, at+.047, .27, .16, 'highpass', hz*1.1);
      hiss(a, at+.092, .16, .11, 'bandpass', hz, .66);
    }
  },
  // Olta atışı: kamçı "vuuş" ve hızla boşalan makaranın gittikçe yavaşlayan vızıltısı.
  cast(v = 1) {
    const a = ac(); if (!a) return; const t = a.currentTime;
    hiss(a, t, .3 * v, .32, 'bandpass', 900, 1.4, 2600);
    let dt = .011, at = t + .08;
    while (at < t + 1.15) { tick(a, at, v * (.55 + Math.random() * .2) * (1 - (at - t) / 1.4), 1.15); at += dt; dt *= 1.045; }
  },
  // Makara çevirme ya da balığın misina çekişi (tek tık; oyun döngüsü sıklığı ayarlar).
  reel(v = 1, pitch = 1) {
    const a = ac(); if (!a) return;
    tick(a, a.currentTime, v * (.8 + Math.random() * .3), pitch * (.94 + Math.random() * .1));
  },
  // Oltayı toplarken kısa bir sarma.
  reelIn(v = 1) {
    const a = ac(); if (!a) return; const t = a.currentTime;
    for (let i = 0; i < 14; i++) tick(a, t + i * .055, v * .6, .95);
  },
  // İp koptu: gergin misinanın "tıng"ı.
  snap(v = 1) {
    const a = ac(); if (!a) return; const t = a.currentTime;
    tone(a, 1900, t, .22 * v, .35, 'triangle', 520);
    hiss(a, t, .3 * v, .05, 'highpass', 4000);
  },
  // Midye açma: bıçağın kabuğa girişi "çıt", ardından ıslak açılma ve limon sıkma.
  shell(v = 1) {
    const a = ac(); if (!a) return; const t = a.currentTime;
    hiss(a, t, .4 * v, .025, 'bandpass', 3400, 3);
    tone(a, 1500, t, .08 * v, .03, 'square', 900);
    hiss(a, t + .05, .22 * v, .12, 'bandpass', 900, 1.5, 420);
    hiss(a, t + .2, .12 * v, .09, 'highpass', 2600);
  },
  // Kabuk kırıldı: kuru, dağınık çatırtı.
  crunch(v = 1) {
    const a = ac(); if (!a) return; const t = a.currentTime;
    for (let i = 0; i < 5; i++) hiss(a, t + i * .022 + Math.random() * .01, (.35 - i * .05) * v, .03, 'bandpass', 1800 + Math.random() * 2200, 2);
    tone(a, 240, t, .15 * v, .08, 'triangle', 120);
  },
  // Topun zeminde sekmesi: boğuk "tump".
  bounce(v = 1) {
    const a = ac(); if (!a || v < .05) return; const t = a.currentTime;
    tone(a, 150, t, .55 * v, .16, 'sine', 58);
    hiss(a, t, .25 * v, .06, 'lowpass', 900);
  },
  // Çember: metalik, uyumsuz kısmi tonlar.
  rim(v = 1) {
    const a = ac(); if (!a) return; const t = a.currentTime;
    for (const [f, g, d] of [[523, .22, .5], [1187, .14, .38], [1873, .1, .3], [2741, .06, .22]]) tone(a, f, t, g * v, d, 'triangle');
    hiss(a, t, .2 * v, .03, 'highpass', 3000);
  },
  // Panya: tok bir çarpma.
  board(v = 1) {
    const a = ac(); if (!a) return; const t = a.currentTime;
    tone(a, 190, t, .45 * v, .14, 'sine', 120);
    hiss(a, t, .35 * v, .1, 'bandpass', 420, 1.2);
  },
  // File: hışırtılı "şuf".
  swish(v = 1) {
    const a = ac(); if (!a) return; const t = a.currentTime;
    hiss(a, t, .35 * v, .38, 'bandpass', 4200, .9, 1400);
    hiss(a, t + .04, .15 * v, .25, 'highpass', 6000);
  },
  // Para: iki tınılı yazar kasa.
  coin(v = 1) {
    const a = ac(); if (!a) return; const t = a.currentTime;
    tone(a, 1318, t, .22 * v, .12, 'square'); tone(a, 1760, t + .09, .2 * v, .35, 'square');
  },
  // Kayıp: alçalan iki ton.
  lose(v = 1) {
    const a = ac(); if (!a) return; const t = a.currentTime;
    tone(a, 392, t, .2 * v, .25, 'triangle'); tone(a, 294, t + .22, .2 * v, .45, 'triangle');
  },
  // Kedi mırlaması: yumuşak düşük titreşim.
  purr(v = 1) {
    const a = ac(); if (!a) return; const t = a.currentTime;
    for (let i = 0; i < 3; i++) {
      const o = a.createOscillator(), g = env(a, t + i * .36, .08 * v, .32, .08);
      o.type = 'sawtooth'; o.frequency.setValueAtTime(28 + (i % 2) * 3, t + i * .36);
      const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 180;
      o.connect(lp).connect(g); o.start(t + i * .36); o.stop(t + i * .36 + .34);
    }
  },
  // Köpek mutlu havlaması.
  bark(v = 1) {
    const a = ac(); if (!a) return; const t = a.currentTime;
    for (const dt of [0, .18]) {
      tone(a, 340, t + dt, .16 * v, .11, 'triangle', 190);
      hiss(a, t + dt, .08 * v, .07, 'bandpass', 700, 1.5);
    }
  },
  // Martı sesi.
  gull(v = 1) {
    const a = ac(); if (!a) return; const t = a.currentTime;
    tone(a, 1450, t, .11 * v, .18, 'sine', 1950);
    tone(a, 1850, t + .16, .1 * v, .24, 'sine', 1100);
  },
  // Yüzeye göre hafif ayak sesi ('stone' | 'wood' | 'grass' | 'indoor').
  footstep(surface = 'stone', v = .35) {
    const a = ac(); if (!a) return; const t = a.currentTime;
    if (surface === 'grass') {
      hiss(a, t, .14 * v, .07, 'bandpass', 1800, .9, 900);
    } else if (surface === 'wood') {
      tone(a, 130, t, .18 * v, .06, 'triangle', 75);
      hiss(a, t, .12 * v, .04, 'bandpass', 900, 1.4);
    } else if (surface === 'indoor') {
      tone(a, 170, t, .12 * v, .045, 'sine', 95);
      hiss(a, t, .08 * v, .03, 'highpass', 2200);
    } else {
      hiss(a, t, .14 * v, .04, 'bandpass', 1400, 1.2, 700);
      tone(a, 110, t, .1 * v, .04, 'sine', 65);
    }
  },
  // Bisiklet zili: "Çın çın!"
  bell(v = .7) {
    const a = ac(); if (!a) return; const t = a.currentTime;
    for (const dt of [0, .14]) {
      tone(a, 2450, t + dt, .14 * v, .32, 'sine');
      tone(a, 3680, t + dt, .06 * v, .25, 'sine');
    }
  },
  // Kar topu: atış hışırtısı ve yumuşak "pof"
  karAt(v = .8) { const a = ac(); if (!a) return; hiss(a, a.currentTime, .1 * v, .2, 'bandpass', 700, .8, 2200); },
  karVur(v = .7) { const a = ac(); if (!a) return; const t = a.currentTime; hiss(a, t, .32 * v, .16, 'lowpass', 1500, .6, 300); tone(a, 120, t, .16 * v, .1, 'sine', 60); },
  // Motor kornası: kısa "bip bip"
  horn(v = .5) {
    const a = ac(); if (!a) return; const t = a.currentTime;
    for (const dt of [0, .2]) { tone(a, 430, t + dt, .12 * v, .15, 'square'); tone(a, 545, t + dt, .07 * v, .15, 'square'); }
  },
  // Tramvay çanı: "Ding ding"
  tramBell(v = .45) {
    const a = ac(); if (!a) return; const t = a.currentTime;
    for (const dt of [0, .24]) {
      tone(a, 980, t + dt, .16 * v, .42, 'triangle');
      tone(a, 1960, t + dt, .06 * v, .28, 'sine');
    }
  },
  // İnce belli çay bardağı / kaşık sesi
  teaGlass(v = .5) {
    const a = ac(); if (!a) return; const t = a.currentTime;
    for (let i = 0; i < 3; i++) tone(a, 3200 + (i % 2) * 280, t + i * .09, .08 * v, .12, 'sine');
  }
};
