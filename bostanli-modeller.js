// Bostanlı sokak mobilyaları: oyun grubu, spor aletleri, büfe, durak, konteyner, scooter vb.
// İlk iki bölüm Google Gemini Carbon, son bölüm Claude; prosedürel, yerel eksende, ölçüler metre. Yerleştirme: bostanli-bati.js.

const p2=(()=>{
// İzmir - Bostanlı sahili ve mahalle parkları için prosedürel sokak mobilyaları
const PI = Math.PI;
const YARI_PI = PI / 2;

// Paylaşımlı renk paleti (20 renk <= 24 sınırı)
const R = {
  BETON: 0xb8bec2,
  BETON_KOYU: 0x8a9196,
  ANTRASIT: 0x2b3036,
  CELIK: 0xc4ccd4,
  DEMIR_KOYU: 0x454c54,
  SIYAH: 0x1a1d20,
  BELEDIYE_YESIL: 0x236b3b,
  GERI_MAVI: 0x1c6fb8,
  BISIM_TURKUAZ: 0x00a5b5,
  AHSAP: 0x8f5b34,
  AHSAP_ACIK: 0xc79563,
  AHSAP_KOYU: 0x4d311c,
  TAS_BEJ: 0xd9cfb8,
  PIRINC: 0xc89d3c,
  TELEKOM_GRI: 0x9ea6ad,
  BEYAZ: 0xf0f3f5,
  SARI: 0xeab308,
  KIRMIZI: 0xc92a2a,
  CAM_MAVI: 0x7ec8e3,
  SELE_KAHVE: 0x3b2a22,
};

const MODELLER = {
  // Yeşil belediye çöp konteyneri ve yanında geri dönüşüm kumbarası (39 parça)
  copKonteyneri(k) {
    const cx = -0.56;
    // 4 tekerlek ve maşa ayakları
    for (const sx of [-0.42, 0.42]) {
      for (const sz of [-0.28, 0.28]) {
        k.cyl(R.SIYAH, cx + sx, 0.08, sz, 0.08, 0.05, 0, YARI_PI);
        k.box(R.DEMIR_KOYU, cx + sx, 0.135, sz, 0.07, 0.09, 0.09);
      }
    }
    // Ön ayak pedalı mekanizması
    k.box(R.DEMIR_KOYU, cx - 0.28, 0.11, 0.36, 0.03, 0.03, 0.16);
    k.box(R.DEMIR_KOYU, cx + 0.28, 0.11, 0.36, 0.03, 0.03, 0.16);
    k.cyl(R.CELIK, cx, 0.11, 0.43, 0.016, 0.60, 0, YARI_PI);

    // Ana yeşil metal/HDPE konteyner gövdesi
    k.box(R.BELEDIYE_YESIL, cx, 0.29, 0, 1.02, 0.24, 0.72);
    k.box(R.BELEDIYE_YESIL, cx, 0.69, 0, 1.10, 0.56, 0.80);
    k.box(R.DEMIR_KOYU, cx, 0.995, 0, 1.16, 0.05, 0.86);

    // Ön takviye kaburgaları ve reflektör şeritler
    for (const rx of [-0.30, 0, 0.30]) {
      k.box(R.BELEDIYE_YESIL, cx + rx, 0.69, 0.41, 0.06, 0.48, 0.03);
    }
    k.box(R.SARI, cx - 0.46, 0.88, 0.412, 0.12, 0.05, 0.015);
    k.box(R.SARI, cx + 0.46, 0.88, 0.412, 0.12, 0.05, 0.015);

    // Yan kaldırma muyluları
    k.cyl(R.DEMIR_KOYU, cx - 0.59, 0.84, 0, 0.03, 0.08, 0, YARI_PI);
    k.cyl(R.DEMIR_KOYU, cx + 0.59, 0.84, 0, 0.03, 0.08, 0, YARI_PI);

    // Bombeli çift parçalı kapak, menteşe ve tutamaklar
    k.box(R.ANTRASIT, cx, 1.055, 0.20, 1.12, 0.04, 0.42, 0, 0.14, 0);
    k.box(R.ANTRASIT, cx, 1.055, -0.20, 1.12, 0.04, 0.42, 0, -0.14, 0);
    k.cyl(R.DEMIR_KOYU, cx, 1.03, -0.42, 0.018, 1.08, 0, YARI_PI);
    k.box(R.SIYAH, cx - 0.28, 1.06, 0.40, 0.14, 0.03, 0.04);
    k.box(R.SIYAH, cx + 0.28, 1.06, 0.40, 0.14, 0.03, 0.04);

    // Geri dönüşüm kumbarası (sağda)
    const gx = 0.64;
    k.cyl(R.ANTRASIT, gx, 0.04, 0, 0.44, 0.08);
    k.cyl(R.GERI_MAVI, gx, 0.51, 0, 0.42, 0.86);
    k.cyl(R.BEYAZ, gx, 0.96, 0, 0.428, 0.05);
    k.cyl(R.GERI_MAVI, gx, 1.11, 0, 0.40, 0.26);
    k.ball(R.GERI_MAVI, gx, 1.24, 0, 0.40, 0.22, 0.40);
    k.cyl(R.DEMIR_KOYU, gx, 1.47, 0, 0.06, 0.05);
    k.box(R.CELIK, gx, 1.53, 0, 0.09, 0.08, 0.03);

    // Atık atma delikleri ve ön etiket
    for (const ax of [-0.15, 0.15]) {
      k.cyl(R.BEYAZ, gx + ax, 1.12, 0.375, 0.095, 0.04, YARI_PI, 0);
      k.cyl(R.SIYAH, gx + ax, 1.12, 0.382, 0.072, 0.045, YARI_PI, 0);
    }
    k.box(R.BEYAZ, gx, 0.62, 0.418, 0.38, 0.26, 0.02);
    k.box(R.BELEDIYE_YESIL, gx, 0.68, 0.424, 0.32, 0.06, 0.015);
  },

  // 6 U demiri, 3 BİSİM turkuaz kiralık bisiklet ve kiosk direği (80 parça)
  bisikletPark(k) {
    // Taban montaj rayları
    k.box(R.CELIK, -0.25, 0.015, 0.36, 3.45, 0.03, 0.10);
    k.box(R.CELIK, -0.25, 0.015, -0.36, 3.45, 0.03, 0.10);

    // 6 adet U park demiri ve akıllı kilit yuvası
    for (let i = 0; i < 6; i++) {
      const ux = -1.75 + i * 0.60;
      k.cyl(R.CELIK, ux, 0.405, 0.36, 0.024, 0.75);
      k.cyl(R.CELIK, ux, 0.405, -0.36, 0.024, 0.75);
      k.cyl(R.CELIK, ux, 0.78, 0, 0.024, 0.74, YARI_PI, 0);
      k.box(R.ANTRASIT, ux, 0.56, 0.36, 0.07, 0.11, 0.09);
    }

    // 3 adet BİSİM turkuaz bisiklet (0, 2 ve 4. demirlerin yanında)
    for (const bx of [-1.52, -0.32, 0.88]) {
      // Tekerlekler ve jantlar
      k.cyl(R.SIYAH, bx, 0.31, 0.48, 0.31, 0.048, 0, YARI_PI);
      k.cyl(R.CELIK, bx, 0.31, 0.48, 0.23, 0.054, 0, YARI_PI);
      k.cyl(R.SIYAH, bx, 0.31, -0.48, 0.31, 0.048, 0, YARI_PI);
      k.cyl(R.CELIK, bx, 0.31, -0.48, 0.23, 0.054, 0, YARI_PI);
      // Park ayağı
      k.cyl(R.DEMIR_KOYU, bx - 0.05, 0.14, -0.09, 0.01, 0.28, 0, -0.22);
      // Maşa ve alçak geçişli şehir kadrosu
      k.cyl(R.BISIM_TURKUAZ, bx, 0.53, 0.41, 0.018, 0.46, -0.31, 0);
      k.cyl(R.BISIM_TURKUAZ, bx, 0.48, 0.16, 0.024, 0.56, 0.84, 0);
      k.cyl(R.BISIM_TURKUAZ, bx, 0.54, -0.11, 0.022, 0.52, -0.27, 0);
      k.box(R.BISIM_TURKUAZ, bx, 0.30, -0.26, 0.05, 0.035, 0.46);
      k.box(R.ANTRASIT, bx + 0.03, 0.29, -0.16, 0.03, 0.10, 0.34);
      // Sele, gidon, ön sepet ve arka BİSİM paneli
      k.ball(R.SELE_KAHVE, bx, 0.83, -0.19, 0.075, 0.035, 0.13);
      k.cyl(R.CELIK, bx, 0.85, 0.33, 0.016, 0.22);
      k.cyl(R.ANTRASIT, bx, 0.96, 0.32, 0.015, 0.50, 0, YARI_PI);
      k.box(R.DEMIR_KOYU, bx, 0.79, 0.45, 0.26, 0.17, 0.20);
      k.box(R.BISIM_TURKUAZ, bx, 0.65, -0.46, 0.09, 0.06, 0.32);
    }

    // Kiralama kiosk direği ve güneş paneli
    const kx = 1.82;
    k.box(R.DEMIR_KOYU, kx, 0.02, 0, 0.42, 0.04, 0.42);
    k.box(R.ANTRASIT, kx, 0.82, 0, 0.30, 1.56, 0.24);
    k.box(R.BISIM_TURKUAZ, kx, 1.48, 0, 0.31, 0.24, 0.25);
    k.box(R.ANTRASIT, kx, 1.62, 0.03, 0.32, 0.04, 0.30, 0, 0.20, 0);
    k.box(R.CAM_MAVI, kx, 1.18, 0.125, 0.22, 0.28, 0.02);
    k.box(R.BEYAZ, kx, 0.92, 0.125, 0.12, 0.10, 0.025);
    k.cyl(R.CELIK, kx, 1.88, -0.04, 0.024, 0.54);
    k.box(R.ANTRASIT, kx, 2.16, -0.04, 0.44, 0.03, 0.36, 0, 0.38, 0);
    k.box(R.GERI_MAVI, kx, 2.175, -0.035, 0.40, 0.012, 0.32, 0, 0.38, 0);
  },

  // Çatılı sahil yürüyüş ve mahalle parkı harita/bilgi panosu (27 parça)
  bilgiPanosu(k) {
    // Çelik taban pabuçları, saplamalar ve ahşap dikmeler
    for (const sx of [-0.72, 0.72]) {
      k.box(R.DEMIR_KOYU, sx, 0.07, 0, 0.17, 0.14, 0.17);
      k.cyl(R.CELIK, sx, 0.08, 0, 0.012, 0.19, 0, YARI_PI);
      k.box(R.AHSAP, sx, 1.05, 0, 0.12, 1.96, 0.12);
    }
    k.box(R.AHSAP_KOYU, 0, 0.52, 0, 1.34, 0.08, 0.07);

    // Pano kasası ve çift yüzlü harita zemini
    k.box(R.ANTRASIT, 0, 1.34, 0, 1.34, 0.96, 0.10);
    k.box(R.BEYAZ, 0, 1.34, 0, 1.22, 0.84, 0.112);

    // Bostanlı sahil harita grafikleri
    k.box(R.CAM_MAVI, 0, 1.06, 0.06, 1.16, 0.20, 0.01);
    k.box(R.BELEDIYE_YESIL, -0.18, 1.36, 0.06, 0.72, 0.34, 0.01);
    k.box(R.BISIM_TURKUAZ, 0, 1.67, 0.06, 1.18, 0.11, 0.01);
    k.cyl(R.KIRMIZI, -0.10, 1.28, 0.066, 0.03, 0.015, YARI_PI, 0);
    k.box(R.TELEKOM_GRI, 0.39, 1.42, 0.06, 0.32, 0.22, 0.01);
    k.box(R.TELEKOM_GRI, 0.39, 1.22, 0.06, 0.32, 0.12, 0.01);

    // Ön cam çıtaları
    k.box(R.CELIK, 0, 1.78, 0.056, 1.26, 0.03, 0.02);
    k.box(R.CELIK, 0, 0.90, 0.056, 1.26, 0.03, 0.02);
    k.box(R.CELIK, -0.62, 1.34, 0.056, 0.03, 0.88, 0.02);
    k.box(R.CELIK, 0.62, 1.34, 0.056, 0.03, 0.88, 0.02);

    // Broşür cebi
    k.box(R.CELIK, 0.50, 0.72, 0.06, 0.16, 0.20, 0.08);
    k.box(R.SARI, 0.50, 0.79, 0.06, 0.13, 0.10, 0.05);

    // Beşik çatı ve payandalar
    k.box(R.AHSAP_KOYU, 0, 2.02, 0, 1.66, 0.08, 0.14);
    k.box(R.AHSAP, 0, 2.13, 0.14, 1.76, 0.045, 0.36, 0, 0.42, 0);
    k.box(R.AHSAP, 0, 2.13, -0.14, 1.76, 0.045, 0.36, 0, -0.42, 0);
    k.cyl(R.ANTRASIT, 0, 2.21, 0, 0.034, 1.78, 0, YARI_PI);
    k.box(R.AHSAP_KOYU, -0.62, 1.92, 0, 0.20, 0.05, 0.06, 0, 0, 0.75);
    k.box(R.AHSAP_KOYU, 0.62, 1.92, 0, 0.20, 0.05, 0.06, 0, 0, -0.75);
  },

  // Park tipi taş ve çini detaylı içme suyu çeşmesi + patili dostlar çanağı (26 parça)
  cesme(k) {
    // Taban taşı ve gider ızgarası
    k.box(R.BETON, 0, 0.04, 0.04, 0.92, 0.08, 0.96);
    k.box(R.DEMIR_KOYU, 0, 0.085, 0.22, 0.44, 0.02, 0.30);
    for (const gz of [0.14, 0.22, 0.30]) {
      k.box(R.CELIK, 0, 0.092, gz, 0.38, 0.015, 0.03);
    }

    // Evcil hayvan su çanağı (sağda) ve çocuk basamağı (solda)
    k.cyl(R.TAS_BEJ, 0.32, 0.14, 0.22, 0.13, 0.12);
    k.cyl(R.CAM_MAVI, 0.32, 0.195, 0.22, 0.095, 0.02);
    k.cyl(R.BETON_KOYU, -0.32, 0.15, 0.24, 0.13, 0.14);

    // Ana taş sütun ve taç
    k.box(R.BETON_KOYU, 0, 0.15, -0.16, 0.54, 0.14, 0.44);
    k.box(R.TAS_BEJ, 0, 0.70, -0.16, 0.46, 0.96, 0.36);
    k.box(R.TAS_BEJ, 0, 1.22, -0.16, 0.56, 0.08, 0.46);
    k.box(R.BETON, 0, 1.28, -0.16, 0.40, 0.05, 0.32);
    k.ball(R.PIRINC, 0, 1.34, -0.16, 0.05, 0.06, 0.05);

    // Ön cephe İzmir çinisi motifi
    k.box(R.GERI_MAVI, 0, 0.96, 0.025, 0.30, 0.42, 0.02);
    k.box(R.BISIM_TURKUAZ, 0, 0.96, 0.028, 0.22, 0.34, 0.022);
    k.box(R.BEYAZ, 0, 1.03, 0.032, 0.09, 0.09, 0.025, 0, 0, PI / 4);

    // Üst kurna çanağı ve konsolu
    k.box(R.TAS_BEJ, 0, 0.62, 0.08, 0.22, 0.18, 0.22, 0, 0.45, 0);
    k.cyl(R.TAS_BEJ, 0, 0.73, 0.18, 0.21, 0.12);
    k.cyl(R.BETON, 0, 0.785, 0.18, 0.23, 0.03);
    k.cyl(R.BETON_KOYU, 0, 0.795, 0.18, 0.17, 0.02);
    k.cyl(R.PIRINC, 0, 0.802, 0.18, 0.028, 0.02);

    // Pirinç musluk grubu
    k.cyl(R.PIRINC, 0, 0.94, 0.04, 0.045, 0.02, YARI_PI, 0);
    k.cyl(R.PIRINC, 0, 0.94, 0.095, 0.016, 0.11, YARI_PI, 0);
    k.cyl(R.PIRINC, 0, 0.955, 0.11, 0.022, 0.045);
    k.cyl(R.PIRINC, 0, 0.985, 0.11, 0.008, 0.08, 0, YARI_PI);
    k.cyl(R.PIRINC, 0, 0.915, 0.15, 0.013, 0.06, 0.35, 0);
  },

  // Park satranç masası (masa üstü 0.74m, oturma yüksekliği 0.45m) (70 parça)
  satrancMasasi(k) {
    // Masa kaidesi, ayak ve tablası (üst yüzey tam y=0.74)
    k.box(R.BETON_KOYU, 0, 0.03, 0, 0.56, 0.06, 0.56);
    k.box(R.BETON, 0, 0.37, 0, 0.26, 0.62, 0.26);
    k.box(R.ANTRASIT, 0, 0.67, 0, 0.68, 0.04, 0.16);
    k.box(R.ANTRASIT, 0, 0.67, 0, 0.16, 0.04, 0.68);
    k.box(R.BETON, 0, 0.71, 0, 0.86, 0.06, 0.86);

    // Ahşap masa kenar çıtaları
    k.box(R.AHSAP, 0, 0.71, 0.445, 0.92, 0.064, 0.03);
    k.box(R.AHSAP, 0, 0.71, -0.445, 0.92, 0.064, 0.03);
    k.box(R.AHSAP, -0.445, 0.71, 0, 0.03, 0.064, 0.86);
    k.box(R.AHSAP, 0.445, 0.71, 0, 0.03, 0.064, 0.86);

    // 8x8 satranç tahtası (açık taban + 32 koyu kare)
    k.box(R.AHSAP_ACIK, 0, 0.741, 0, 0.48, 0.004, 0.48);
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if ((r + c) % 2 === 1) {
          const kx = -0.21 + c * 0.06;
          const kz = -0.21 + r * 0.06;
          k.box(R.AHSAP_KOYU, kx, 0.744, kz, 0.06, 0.004, 0.06);
        }
      }
    }

    // Karşılıklı 2 ahşap/metal bank (oturma üst yüzeyi tam y=0.45)
    for (const s of [-1, 1]) {
      const bz = s * 0.76;
      for (const lx of [-0.34, 0.34]) {
        k.box(R.ANTRASIT, lx, 0.015, bz, 0.08, 0.03, 0.36);
        k.box(R.ANTRASIT, lx, 0.215, bz, 0.05, 0.37, 0.06);
        k.box(R.ANTRASIT, lx, 0.41, bz, 0.05, 0.02, 0.36);
        k.box(R.ANTRASIT, lx, 0.58, bz + s * 0.17, 0.04, 0.34, 0.04, 0, s * 0.18, 0);
      }
      k.cyl(R.ANTRASIT, 0, 0.18, bz, 0.018, 0.68, 0, YARI_PI);
      for (const dz of [-0.12, 0, 0.12]) {
        k.box(R.AHSAP, 0, 0.435, bz + dz, 0.92, 0.03, 0.10);
      }
      k.box(R.AHSAP, 0, 0.61, bz + s * 0.185, 0.92, 0.026, 0.08, 0, s * 0.18, 0);
      k.box(R.AHSAP, 0, 0.72, bz + s * 0.205, 0.92, 0.026, 0.08, 0, s * 0.18, 0);
    }
  },

  // Bostanlı kaykay pisti (~8x5m): iki quarter pipe + orta funbox, korkuluk 1.0m (53 parça)
  kaykayRampasi(k) {
    // Ana beton zemin plakası
    k.box(R.BETON, 0, 0.04, 0, 7.90, 0.08, 4.90);

    // Sol ve sağ quarter pipe (y=0.08'den y=1.15 platforma, üstünde 1.0m korkuluk -> y=2.15)
    const R_YAY = 1.07;
    for (const dir of [-1, 1]) {
      // Üst sahanlık, arka ve yan kaplamalar
      k.box(R.AHSAP_ACIK, dir * 3.42, 1.115, 0, 1.02, 0.07, 4.76);
      k.box(R.ANTRASIT, dir * 3.89, 0.58, 0, 0.08, 1.00, 4.76);
      for (const sz of [-2.34, 2.34]) {
        k.box(R.AHSAP, dir * 3.40, 0.58, sz, 0.98, 1.00, 0.08);
        k.box(R.AHSAP, dir * 2.55, 0.34, sz, 0.88, 0.52, 0.07);
      }

      // 5 parçalı çeyrek daire geçiş yüzeyi
      for (let i = 0; i < 5; i++) {
        const a0 = (i * YARI_PI) / 5;
        const a1 = ((i + 1) * YARI_PI) / 5;
        const am = (a0 + a1) / 2;
        const x0 = 1.85 + R_YAY * Math.sin(a0);
        const y0 = 1.15 - R_YAY * Math.cos(a0);
        const x1 = 1.85 + R_YAY * Math.sin(a1);
        const y1 = 1.15 - R_YAY * Math.cos(a1);
        const xm = (x0 + x1) / 2 + 0.026 * Math.sin(am);
        const ym = (y0 + y1) / 2 - 0.026 * Math.cos(am);
        k.box(R.AHSAP_ACIK, dir * xm, ym, 0, 0.35, 0.052, 4.74, 0, 0, dir * am);
      }

      // Dudak çelik borusu (coping)
      k.cyl(R.CELIK, dir * 2.92, 1.15, 0, 0.036, 4.80, YARI_PI, 0);

      // Platform arkası 1.0m güvenlik korkuluğu (y=1.15..2.15)
      for (const pz of [-2.25, -0.75, 0.75, 2.25]) {
        k.cyl(R.CELIK, dir * 3.88, 1.65, pz, 0.024, 1.00);
      }
      k.cyl(R.CELIK, dir * 3.88, 2.15, 0, 0.026, 4.60, YARI_PI, 0);
      k.cyl(R.CELIK, dir * 3.88, 1.67, 0, 0.018, 4.54, YARI_PI, 0);
      k.box(R.CELIK, dir * 3.52, 2.13, -2.25, 0.72, 0.04, 0.04);
      k.box(R.CELIK, dir * 3.52, 2.13, 2.25, 0.72, 0.04, 0.04);
    }

    // Orta kutu (funbox), çıkış rampaları, grind bordürü ve demiri
    k.box(R.ANTRASIT, 0, 0.26, 0, 1.26, 0.36, 2.16);
    k.box(R.AHSAP_ACIK, 0, 0.46, 0, 1.30, 0.04, 2.20);
    for (const s of [-1, 1]) {
      k.box(R.AHSAP_ACIK, s * 0.99, 0.27, 0, 0.81, 0.045, 2.20, 0, 0, -s * 0.519);
      k.box(R.ANTRASIT, s * 0.84, 0.17, 0, 0.40, 0.18, 2.12);
    }
    k.box(R.BETON_KOYU, 0, 0.59, 0.98, 1.30, 0.22, 0.24);
    k.box(R.CELIK, 0, 0.695, 1.09, 1.32, 0.03, 0.04);
    k.box(R.CELIK, 0, 0.695, 0.87, 1.32, 0.03, 0.04);
    k.cyl(R.CELIK, -0.46, 0.65, -0.82, 0.022, 0.34);
    k.cyl(R.CELIK, 0.46, 0.65, -0.82, 0.022, 0.34);
    k.cyl(R.CELIK, 0, 0.82, -0.82, 0.026, 1.24, 0, YARI_PI);
  },

  // Park etmiş şehir scooter'ı (42 parça)
  parkEtmisMotor(k, renk) {
    const govde = renk ?? R.KIRMIZI;

    // Orta sehpa (y=0 temaslı)
    k.cyl(R.DEMIR_KOYU, -0.14, 0.11, -0.05, 0.013, 0.22, 0, -0.18);
    k.cyl(R.DEMIR_KOYU, 0.14, 0.11, -0.05, 0.013, 0.22, 0, 0.18);
    k.cyl(R.DEMIR_KOYU, 0, 0.013, -0.05, 0.013, 0.32, 0, YARI_PI);

    // Ön ve arka tekerlekler, jantlar ve disk fren
    k.cyl(R.SIYAH, 0, 0.23, 0.58, 0.23, 0.10, 0, YARI_PI);
    k.cyl(R.CELIK, 0, 0.23, 0.58, 0.14, 0.11, 0, YARI_PI);
    k.cyl(R.DEMIR_KOYU, 0.06, 0.23, 0.58, 0.10, 0.015, 0, YARI_PI);
    k.cyl(R.SIYAH, 0, 0.24, -0.58, 0.23, 0.11, 0, YARI_PI);
    k.cyl(R.CELIK, 0, 0.24, -0.58, 0.14, 0.12, 0, YARI_PI);

    // Ön amortisör çatalları ve çamurluk
    k.cyl(R.CELIK, -0.065, 0.42, 0.51, 0.02, 0.44, -0.32, 0);
    k.cyl(R.CELIK, 0.065, 0.42, 0.51, 0.02, 0.44, -0.32, 0);
    k.ball(govde, 0, 0.42, 0.59, 0.09, 0.08, 0.19);

    // Taban, ön göğüs siperi ve arka yan yanaklar
    k.box(R.ANTRASIT, 0, 0.26, 0.04, 0.38, 0.07, 0.62);
    k.box(R.SIYAH, 0, 0.30, 0.04, 0.34, 0.015, 0.54);
    k.box(govde, 0, 0.22, 0.04, 0.36, 0.06, 0.58);
    k.box(govde, 0, 0.58, 0.38, 0.42, 0.62, 0.11, 0, -0.26, 0);
    k.box(R.CELIK, 0, 0.60, 0.44, 0.06, 0.28, 0.025, 0, -0.26, 0);
    k.box(R.ANTRASIT, 0, 0.56, 0.32, 0.34, 0.38, 0.07, 0, -0.26, 0);
    k.box(govde, 0, 0.49, -0.36, 0.35, 0.36, 0.62);
    k.ball(govde, -0.15, 0.48, -0.40, 0.10, 0.16, 0.30);
    k.ball(govde, 0.15, 0.48, -0.40, 0.10, 0.16, 0.30);

    // Sele, arka tutamak, stop ve plaka
    k.ball(R.SELE_KAHVE, 0, 0.71, -0.34, 0.18, 0.09, 0.35);
    k.cyl(R.CELIK, 0, 0.72, -0.69, 0.014, 0.30, 0, YARI_PI);
    k.box(R.CELIK, -0.13, 0.70, -0.63, 0.025, 0.025, 0.12);
    k.box(R.CELIK, 0.13, 0.70, -0.63, 0.025, 0.025, 0.12);
    k.box(R.KIRMIZI, 0, 0.60, -0.68, 0.12, 0.07, 0.04);
    k.box(R.BEYAZ, 0, 0.44, -0.71, 0.15, 0.13, 0.02, 0, 0.22, 0);

    // Varyatör kutusu ve egzoz
    k.box(R.DEMIR_KOYU, -0.14, 0.26, -0.42, 0.09, 0.14, 0.38);
    k.cyl(R.ANTRASIT, 0.17, 0.27, -0.48, 0.046, 0.38, 1.42, 0);
    k.box(R.CELIK, 0.22, 0.28, -0.48, 0.018, 0.06, 0.24);

    // Far, gösterge, sinyaller, gidon ve aynalar
    k.ball(govde, 0, 0.96, 0.30, 0.15, 0.11, 0.13);
    k.cyl(R.CELIK, 0, 0.96, 0.41, 0.082, 0.04, YARI_PI, 0);
    k.cyl(R.BEYAZ, 0, 0.96, 0.414, 0.068, 0.042, YARI_PI, 0);
    k.cyl(R.SIYAH, 0, 1.04, 0.27, 0.055, 0.03, -0.40, 0);
    k.box(R.SARI, -0.16, 0.68, 0.43, 0.05, 0.035, 0.02);
    k.box(R.SARI, 0.16, 0.68, 0.43, 0.05, 0.035, 0.02);
    k.cyl(R.CELIK, 0, 0.96, 0.28, 0.017, 0.62, 0, YARI_PI);
    k.cyl(R.SIYAH, -0.28, 0.96, 0.28, 0.022, 0.12, 0, YARI_PI);
    k.cyl(R.SIYAH, 0.28, 0.96, 0.28, 0.022, 0.12, 0, YARI_PI);
    for (const s of [-1, 1]) {
      k.cyl(R.CELIK, s * 0.23, 1.06, 0.28, 0.008, 0.20, 0, -s * 0.28);
      k.cyl(R.CELIK, s * 0.26, 1.16, 0.28, 0.048, 0.018, YARI_PI, 0);
    }
  },

  // Silindirik kültür-sanat afiş kulesi (25 parça)
  ilanKulesi(k) {
    // Kademeli taş kaide ve döküm taban bileziği
    k.cyl(R.BETON_KOYU, 0, 0.07, 0, 0.68, 0.14);
    k.cyl(R.BETON, 0, 0.21, 0, 0.61, 0.14);
    k.cyl(R.ANTRASIT, 0, 0.33, 0, 0.58, 0.10);
    k.cyl(R.DEMIR_KOYU, 0, 0.405, 0, 0.555, 0.05);

    // Ana silindir gövde ve afiş yüzeyi
    k.cyl(R.ANTRASIT, 0, 1.49, 0, 0.52, 2.12);
    k.cyl(R.BEYAZ, 0, 1.49, 0, 0.528, 1.92);

    // Dört yönde renkli etkinlik afişleri
    k.box(R.BISIM_TURKUAZ, 0, 2.10, 0.524, 0.44, 0.26, 0.02);
    k.box(R.KIRMIZI, 0, 1.54, 0.524, 0.42, 0.56, 0.02);
    k.box(R.SARI, 0.524, 1.62, 0, 0.02, 0.66, 0.42);
    k.box(R.ANTRASIT, 0.526, 2.10, 0, 0.02, 0.16, 0.40);
    k.box(R.GERI_MAVI, 0, 1.52, -0.524, 0.44, 0.72, 0.02);
    k.box(R.BELEDIYE_YESIL, -0.524, 1.56, 0, 0.02, 0.64, 0.42);

    // Çapraz dikey çerçeve kayıtları ve orta kuşak
    for (const sx of [-0.375, 0.375]) {
      for (const sz of [-0.375, 0.375]) {
        k.box(R.ANTRASIT, sx, 1.49, sz, 0.04, 2.08, 0.04, PI / 4, 0, 0);
      }
    }
    k.cyl(R.DEMIR_KOYU, 0, 1.05, 0, 0.535, 0.035);

    // Üst friz, saçak, kubbe ve pirinç alem
    k.cyl(R.ANTRASIT, 0, 2.59, 0, 0.56, 0.08);
    k.cyl(R.BELEDIYE_YESIL, 0, 2.72, 0, 0.54, 0.18);
    k.cyl(R.ANTRASIT, 0, 2.845, 0, 0.66, 0.07);
    k.cyl(R.DEMIR_KOYU, 0, 2.91, 0, 0.58, 0.06);
    k.ball(R.ANTRASIT, 0, 2.96, 0, 0.56, 0.28, 0.56);
    k.cone(R.DEMIR_KOYU, 0, 3.24, 0, 0.30, 0.26);
    k.cyl(R.PIRINC, 0, 3.40, 0, 0.028, 0.14);
    k.ball(R.PIRINC, 0, 3.49, 0, 0.06, 0.06, 0.06);
  },

  // Sokak kenarı gri fiber/telekom saha dolabı (32 parça)
  telefonDolabi(k) {
    // Beton baza, alt süpürgelik ve ana kabin
    k.box(R.BETON, 0, 0.09, 0, 1.24, 0.18, 0.56);
    k.box(R.ANTRASIT, 0, 0.23, 0, 1.14, 0.10, 0.46);
    k.box(R.TELEKOM_GRI, 0, 0.87, 0, 1.16, 1.18, 0.48);

    // Yağmur damlalıklı eğimli üst şapka
    k.box(R.DEMIR_KOYU, 0, 1.48, 0, 1.20, 0.04, 0.52);
    k.box(R.TELEKOM_GRI, 0, 1.52, 0, 1.24, 0.05, 0.55, 0, 0.05, 0);

    // Çift ön kapak, orta conta, menteşeler ve kilit kolları
    k.box(R.CELIK, -0.275, 0.87, 0.245, 0.51, 1.06, 0.02);
    k.box(R.CELIK, 0.275, 0.87, 0.245, 0.51, 1.06, 0.02);
    k.box(R.ANTRASIT, 0, 0.87, 0.246, 0.018, 1.08, 0.025);
    for (const hx of [-0.545, 0.545]) {
      for (const hy of [0.52, 1.22]) {
        k.cyl(R.DEMIR_KOYU, hx, hy, 0.25, 0.014, 0.07);
      }
    }
    for (const lx of [-0.06, 0.06]) {
      k.box(R.ANTRASIT, lx, 0.88, 0.258, 0.04, 0.14, 0.02);
      k.box(R.DEMIR_KOYU, lx, 0.87, 0.27, 0.018, 0.09, 0.022);
    }

    // Havalandırma panjurları
    for (const vx of [-0.275, 0.275]) {
      for (let i = 0; i < 4; i++) {
        k.box(R.DEMIR_KOYU, vx, 1.14 + i * 0.045, 0.257, 0.32, 0.016, 0.02, 0, 0.35, 0);
      }
    }

    // Uyarı etiketi ve saha numara plakası
    k.box(R.SARI, -0.28, 0.94, 0.256, 0.10, 0.10, 0.01);
    k.box(R.SIYAH, -0.28, 0.94, 0.258, 0.025, 0.06, 0.012);
    k.box(R.BEYAZ, 0.28, 0.94, 0.256, 0.18, 0.07, 0.01);
    k.box(R.BISIM_TURKUAZ, 0.28, 0.962, 0.258, 0.18, 0.022, 0.012);

    // Yan buat kutusu ve zemine inen kablo muhafaza borusu
    k.box(R.DEMIR_KOYU, 0.62, 0.72, 0, 0.08, 0.24, 0.18);
    k.cyl(R.CELIK, 0.63, 0.30, 0, 0.024, 0.60);
    k.box(R.ANTRASIT, 0.61, 0.26, 0, 0.06, 0.025, 0.06);
    k.box(R.ANTRASIT, 0.61, 0.48, 0, 0.06, 0.025, 0.06);
  },
};

// Her model için çarpışma / engel yarıçapı (metre)
const IZ = {
  copKonteyneri: 1.35,
  bisikletPark: 2.25,
  bilgiPanosu: 1.05,
  cesme: 0.75,
  satrancMasasi: 1.25,
  kaykayRampasi: 4.65,
  parkEtmisMotor: 0.95,
  ilanKulesi: 0.80,
  telefonDolabi: 0.85,
};
return {MODELLER,IZ};
})();

const p3=(()=>{
// İzmir - Bostanlı sahili ve mahalle parkları prosedürel oyun & açık hava spor mobilyaları

// Paylaşımlı renk paleti (14 renk <= 24)
const C_MAVI       = 0x1d5fa7; // Belediye tipi ana çelik gövde mavisi
const C_ACIK_MAVI  = 0x3b86d1; // Açık mavi vurgu / tabela çerçevesi
const C_SARI       = 0xf2b705; // Hareketli aksam, kaydırak ve çatı sarısı
const C_TURUNCU    = 0xe86a17; // Bostanlı sıcak turuncu panel/kubbe vurgusu
const C_KIRMIZI    = 0xd63629; // Çatı, salıncak oturağı ve tutamak kırmızısı
const C_YESIL      = 0x2e8b57; // Park yeşili korkuluk panelleri
const C_AHSAP      = 0x9c6b3c; // Platform ve köprü ahşabı
const C_AHSAP_KOYU = 0x6e4723; // Merdiven basamağı ve tırmanma rampası ahşabı
const C_GALVANIZ   = 0xb8c2cc; // Galvaniz zincir, mil ve korkuluk borusu
const C_TABAN      = 0x4a525a; // Zemin ankraj flanşları ve cıvatalar
const C_KOYU_METAL = 0x2f353b; // Rulman yatakları ve bağlantı bilezikleri
const C_KAUÇUK     = 0x202428; // Siyah kauçuk elcik, pedal, tampon ve sele pedi
const C_IP         = 0xd9cfb8; // Tırmanma halatı rengi
const C_BEYAZ      = 0xeef2f5; // Bilgilendirme levhası yüzeyi

const PI = Math.PI;

// İki 3B nokta arasına tam hizalı silindir boru/halat çizer (Three.js XYZ Euler sırasıyla)
function boru(k, renk, ax, ay, az, bx, by, bz, r) {
  const ux = bx - ax, uy = by - ay, uz = bz - az;
  const boy = Math.hypot(ux, uy, uz);
  if (boy < 1e-5) return;
  const s = Math.max(-1, Math.min(1, ux / boy));
  k.cyl(
    renk,
    (ax + bx) * 0.5,
    (ay + by) * 0.5,
    (az + bz) * 0.5,
    r,
    boy,
    Math.atan2(uz, uy),
    -Math.asin(s)
  );
}

const MODELLER = {
  // İki kuleli, çatılı, köprülü oyun grubu, kaydırak, tırmanma rampası ve ayrı ikili salıncak (~9x6 m, 85 parça)
  oyunParki(k) {
    const k1x = -2.65, k2x = 0.85, kz = -0.55; // İki kulenin merkezleri
    const pY = 1.24; // Kule sahanlık yüksekliği

    // --- 1. KULE (Sol: Piramit çatılı, merdivenli ve kaydıraklı) ---
    for (const dx of [-0.65, 0.65]) {
      for (const dz of [-0.65, 0.65]) {
        k.cyl(C_TABAN, k1x + dx, 0.02, kz + dz, 0.11, 0.04);
        k.cyl(C_MAVI, k1x + dx, 1.37, kz + dz, 0.055, 2.70);
      }
    }
    k.box(C_AHSAP, k1x, pY - 0.02, kz, 1.38, 0.08, 1.38); // Sahanlık
    k.box(C_KIRMIZI, k1x, 2.74, kz, 1.62, 0.08, 1.62);    // Çatı saçak çerçevesi
    k.cone(C_SARI, k1x, 3.16, kz, 1.16, 0.78);            // Piramit çatı
    k.ball(C_KIRMIZI, k1x, 3.59, kz, 0.09, 0.09, 0.09);   // Çatı alemi
    k.box(C_YESIL, k1x, pY + 0.52, kz - 0.65, 1.22, 0.78, 0.05); // Arka korkuluk paneli
    k.cyl(C_SARI, k1x - 0.44, pY + 0.50, kz + 0.65, 0.03, 0.96); // Kaydırak giriş yan dikme sol
    k.cyl(C_SARI, k1x + 0.44, pY + 0.50, kz + 0.65, 0.03, 0.96); // Kaydırak giriş yan dikme sağ

    // Sol merdiven (-x yönünden Kule 1'e çıkış)
    k.box(C_TABAN, -4.18, 0.02, kz, 0.22, 0.04, 0.84);
    for (const sz of [-0.34, 0.34]) {
      k.box(C_MAVI, -3.76, 0.63, kz + sz, 0.06, 1.46, 0.10, 0, 0, -0.62);
      k.cyl(C_SARI, -4.16, 0.36, kz + sz, 0.028, 0.68);
      boru(k, C_SARI, -4.16, 0.70, kz + sz, k1x - 0.65, pY + 0.78, kz + sz, 0.028);
    }
    for (let i = 0; i < 4; i++) {
      k.box(C_AHSAP_KOYU, -4.04 + i * 0.22, 0.25 + i * 0.25, kz, 0.20, 0.05, 0.64);
    }

    // Ön kaydırak (+z yönüne iniş)
    boru(k, C_GALVANIZ, k1x - 0.44, pY + 0.82, kz + 0.65, k1x + 0.44, pY + 0.82, kz + 0.65, 0.025);
    k.box(C_SARI, k1x, 0.72, 1.12, 0.58, 0.06, 2.20, 0, 0.48, 0);
    k.box(C_TURUNCU, k1x - 0.31, 0.79, 1.12, 0.05, 0.18, 2.20, 0, 0.48, 0);
    k.box(C_TURUNCU, k1x + 0.31, 0.79, 1.12, 0.05, 0.18, 2.20, 0, 0.48, 0);
    k.box(C_SARI, k1x, 0.21, 2.30, 0.67, 0.06, 0.46);
    k.cyl(C_MAVI, k1x, 0.10, 2.40, 0.045, 0.20);

    // --- KÖPRÜ (Kule 1 ile Kule 2 arası, korkuluk yüksekliği ~1.0 m) ---
    const bx = (k1x + k2x) * 0.5;
    for (const sz of [-0.46, 0.46]) {
      k.box(C_MAVI, bx, pY - 0.06, kz + sz, 2.24, 0.07, 0.07);
      boru(k, C_SARI, k1x + 0.65, pY + 0.96, kz + sz, k2x - 0.65, pY + 0.96, kz + sz, 0.03);
      k.box(C_YESIL, bx, pY + 0.50, kz + sz, 2.18, 0.05, 0.04);
      k.cyl(C_GALVANIZ, bx - 0.55, pY + 0.48, kz + sz, 0.02, 0.96);
      k.cyl(C_GALVANIZ, bx + 0.55, pY + 0.48, kz + sz, 0.02, 0.96);
    }
    for (let i = 0; i < 6; i++) {
      k.box(C_AHSAP, bx - 0.85 + i * 0.34, pY, kz, 0.28, 0.05, 0.98);
    }

    // --- 2. KULE (Sağ: Beşik çatılı ve kaya tırmanma rampalı) ---
    for (const dx of [-0.65, 0.65]) {
      for (const dz of [-0.65, 0.65]) {
        k.cyl(C_TABAN, k2x + dx, 0.02, kz + dz, 0.11, 0.04);
        k.cyl(C_MAVI, k2x + dx, 1.37, kz + dz, 0.055, 2.70);
      }
    }
    k.box(C_AHSAP, k2x, pY - 0.02, kz, 1.38, 0.08, 1.38);
    k.box(C_MAVI, k2x, 2.72, kz, 1.60, 0.07, 1.60);
    k.box(C_KIRMIZI, k2x, 2.96, kz - 0.40, 1.64, 0.06, 0.96, 0, -0.52, 0);
    k.box(C_KIRMIZI, k2x, 2.96, kz + 0.40, 1.64, 0.06, 0.96, 0, 0.52, 0);
    k.box(C_YESIL, k2x, pY + 0.52, kz - 0.65, 1.22, 0.78, 0.05);
    k.box(C_TURUNCU, k2x + 0.65, pY + 0.52, kz, 0.05, 0.78, 1.22);

    // Tırmanma rampası (+z yüzü) ve kaya tutamakları
    k.box(C_AHSAP_KOYU, k2x, 0.62, 0.76, 0.92, 0.07, 1.74, 0, 0.75, 0);
    const tutamaklar = [
      [-0.24, -0.52, C_SARI],
      [0.20, -0.26, C_KIRMIZI],
      [-0.16, 0.02, C_ACIK_MAVI],
      [0.22, 0.28, C_YESIL],
      [-0.08, 0.54, C_SARI],
    ];
    for (const [tx, t, renk] of tutamaklar) {
      const ty = 0.62 - t * Math.sin(0.75) + 0.055;
      const tz = 0.76 + t * Math.cos(0.75);
      k.ball(renk, k2x + tx, ty, tz, 0.07, 0.05, 0.06);
    }

    // --- AYRI İKİLİ SALINCAK (Sağ bölüm, oturma yüksekliği 0.45 m) ---
    const sx = 3.15, sz1 = -1.55, sz2 = 1.85;
    boru(k, C_MAVI, sx, 2.34, sz1 - 0.08, sx, 2.34, sz2 + 0.08, 0.055);
    for (const zUcu of [sz1, sz2]) {
      for (const yan of [-0.70, 0.70]) {
        k.cyl(C_TABAN, sx + yan, 0.02, zUcu, 0.09, 0.04);
        boru(k, C_MAVI, sx + yan, 0.03, zUcu, sx, 2.34, zUcu, 0.045);
      }
      boru(k, C_SARI, sx - 0.26, 1.48, zUcu, sx + 0.26, 1.48, zUcu, 0.03);
    }
    for (const salZ of [-0.42, 0.72]) {
      k.cyl(C_GALVANIZ, sx, 1.40, salZ - 0.21, 0.012, 1.86);
      k.cyl(C_GALVANIZ, sx, 1.40, salZ + 0.21, 0.012, 1.86);
      k.box(C_KIRMIZI, sx, 0.45, salZ, 0.24, 0.045, 0.48); // Gerçekçi 0.45 m oturma
    }
  },

  // İp ve çelik borulu 2V geodezik tırmanma kubbesi (yarıçap 2.2 m, 88 parça)
  tirmanmaKubbesi(k) {
    const R = 2.20;
    const alt = [], h1 = [], h2 = [];
    const y1 = 0.88, r1 = Math.sqrt(R * R - y1 * y1);
    const y2 = 1.72, r2 = Math.sqrt(R * R - y2 * y2);

    // Taban (10 düğüm) ve 1. kuşak (10 düğüm) koordinatları
    for (let i = 0; i < 10; i++) {
      const a0 = (i * PI) / 5;
      const a1 = ((i + 0.5) * PI) / 5;
      alt.push([R * Math.cos(a0), 0.03, R * Math.sin(a0)]);
      h1.push([r1 * Math.cos(a1), y1, r1 * Math.sin(a1)]);
      k.cyl(C_TABAN, alt[i][0], 0.02, alt[i][2], 0.095, 0.04);
    }
    // 2. kuşak (5 düğüm) koordinatları
    for (let j = 0; j < 5; j++) {
      const a2 = ((2 * j + 0.5) * PI) / 5;
      h2.push([r2 * Math.cos(a2), y2, r2 * Math.sin(a2)]);
    }

    // Taban - 1. kuşak üçgen çelik kayıtları (20 adet) ve 1. kuşak yatay çemberi (10 adet)
    for (let i = 0; i < 10; i++) {
      const n1 = h1[i], p0 = alt[i], p1 = alt[(i + 1) % 10], nNext = h1[(i + 1) % 10];
      boru(k, C_MAVI, p0[0], p0[1], p0[2], n1[0], n1[1], n1[2], 0.026);
      boru(k, C_MAVI, p1[0], p1[1], p1[2], n1[0], n1[1], n1[2], 0.026);
      boru(k, C_TURUNCU, n1[0], n1[1], n1[2], nNext[0], nNext[1], nNext[2], 0.024);
      k.ball(C_SARI, n1[0], n1[1], n1[2], 0.052, 0.052, 0.052);
    }

    // 1. kuşak - 2. kuşak kayıtları (15 adet), 2. kuşak çemberi (5 adet) ve tepe kayıtları (5 adet)
    for (let j = 0; j < 5; j++) {
      const u = h2[j], uNext = h2[(j + 1) % 5];
      const dMeridyen = h1[2 * j], dCapraz = h1[2 * j + 1];
      boru(k, C_MAVI, dMeridyen[0], dMeridyen[1], dMeridyen[2], u[0], u[1], u[2], 0.024);
      boru(k, C_MAVI, dCapraz[0], dCapraz[1], dCapraz[2], u[0], u[1], u[2], 0.024);
      boru(k, C_MAVI, dCapraz[0], dCapraz[1], dCapraz[2], uNext[0], uNext[1], uNext[2], 0.024);
      boru(k, C_TURUNCU, u[0], u[1], u[2], uNext[0], uNext[1], uNext[2], 0.023);
      boru(k, C_MAVI, u[0], u[1], u[2], 0, R, 0, 0.023);
      k.ball(C_SARI, u[0], u[1], u[2], 0.052, 0.052, 0.052);
    }
    k.ball(C_KIRMIZI, 0, R, 0, 0.065, 0.065, 0.065); // Tepe bağlantı küresi

    // İç halat tırmanma ağı (merkez gergi halatı ve 5 radyal ip kolu)
    k.cyl(C_IP, 0, R * 0.5, 0, 0.016, R - 0.02);
    k.ball(C_KOYU_METAL, 0, 0.96, 0, 0.055, 0.055, 0.055);
    for (let j = 0; j < 5; j++) {
      const d = h1[2 * j + 1];
      boru(k, C_IP, d[0], d[1], d[2], 0, 0.96, 0, 0.014);
    }
  },

  // Belediye tipi açık hava spor aleti 1: Eliptik yürüyüş / uzay yürüyüşü (sarı-mavi, 33 parça)
  sporAleti1(k) {
    // Ön ankraj flanşı, cıvatalar ve arka denge ayağı
    k.cyl(C_TABAN, 0, 0.02, 0.48, 0.15, 0.04);
    for (const [cx, cz] of [[-0.09, 0.39], [0.09, 0.39], [-0.09, 0.57], [0.09, 0.57]]) {
      k.cyl(C_GALVANIZ, cx, 0.045, cz, 0.013, 0.03);
    }
    boru(k, C_MAVI, -0.32, 0.04, -0.50, 0.32, 0.04, -0.50, 0.036);
    k.ball(C_KAUÇUK, -0.33, 0.04, -0.50, 0.042, 0.04, 0.045);
    k.ball(C_KAUÇUK, 0.33, 0.04, -0.50, 0.042, 0.04, 0.045);
    boru(k, C_MAVI, 0, 0.07, 0.48, 0, 0.07, -0.50, 0.042); // Alt şasi omurgası

    // Ön dikme, sabit tutamak ve bilgilendirme tabelası
    boru(k, C_MAVI, 0, 0.03, 0.48, 0, 1.12, 0.34, 0.052);
    k.box(C_MAVI, 0, 1.22, 0.35, 0.04, 0.14, 0.04);
    k.box(C_ACIK_MAVI, 0, 1.27, 0.34, 0.22, 0.16, 0.025, 0, -0.35, 0);
    k.box(C_BEYAZ, 0, 1.27, 0.33, 0.18, 0.12, 0.026, 0, -0.35, 0);
    boru(k, C_MAVI, -0.15, 1.05, 0.26, 0.15, 1.05, 0.26, 0.022);
    boru(k, C_KAUÇUK, -0.16, 1.05, 0.26, 0.16, 1.05, 0.26, 0.016);

    // Arka volan dikmesi ve sarı muhafaza tamburu
    k.cyl(C_MAVI, 0, 0.24, -0.44, 0.045, 0.42);
    k.cyl(C_SARI, 0, 0.44, -0.42, 0.21, 0.11, 0, PI * 0.5);
    k.cyl(C_KOYU_METAL, 0, 0.44, -0.42, 0.055, 0.24, 0, PI * 0.5);

    // Üst mafsal mili ve sağ/sol hareketli kol-pedal mekanizması
    boru(k, C_GALVANIZ, -0.24, 0.96, 0.36, 0.24, 0.96, 0.36, 0.024);
    for (const s of [-1, 1]) {
      const x = s * 0.23;
      const adim = s * 0.13; // Karşılıklı yürüyüş faz farkı
      const kx = s * 0.15, ky = 0.44 + s * 0.07, kz = -0.42 + adim;
      const ax = x, ay = 0.28, az = 0.30 + adim;
      boru(k, C_SARI, s * 0.11, 0.44, -0.42, kx, ky, kz, 0.023);              // Krank kolu
      boru(k, C_SARI, x, 0.96, 0.36, ax, ay, az, 0.027);                       // Salıncak alt kolu
      boru(k, C_SARI, x, 0.96, 0.36, x, 1.32, 0.24 - adim * 0.45, 0.024);      // Üst el kolu
      boru(k, C_KAUÇUK, x, 1.30, 0.25 - adim * 0.45, x, 1.44, 0.18 - adim * 0.45, 0.029); // Elcik
      boru(k, C_MAVI, ax, ay, az, kx, ky, kz, 0.025);                          // Pedal taşıyıcı bar
      k.box(C_KAUÇUK, (ax + kx) * 0.5, (ay + ky) * 0.5 + 0.03, (az + kz) * 0.5, 0.15, 0.035, 0.36);
      k.box(C_SARI, (ax + kx) * 0.5, (ay + ky) * 0.5 + 0.055, (az + kz) * 0.5 + 0.16, 0.15, 0.045, 0.03);
    }
  },

  // Belediye tipi açık hava spor aleti 2: Çiftli omuz çevirme / Tai Chi çarkları (sarı-mavi, 53 parça)
  sporAleti2(k) {
    // Merkez taban flanşı, kubbe bileziği ve cıvatalar
    k.cyl(C_TABAN, 0, 0.02, 0, 0.18, 0.04);
    k.cyl(C_MAVI, 0, 0.06, 0, 0.105, 0.06);
    for (const [cx, cz] of [[-0.11, -0.11], [0.11, -0.11], [-0.11, 0.11], [0.11, 0.11]]) {
      k.cyl(C_GALVANIZ, cx, 0.045, cz, 0.014, 0.03);
    }

    // Ana taşıyıcı direk ve kullanım levhası
    k.cyl(C_MAVI, 0, 0.73, 0, 0.06, 1.40);
    k.ball(C_SARI, 0, 1.44, 0, 0.065, 0.055, 0.065);
    k.box(C_MAVI, 0, 1.02, 0.07, 0.04, 0.04, 0.08);
    k.box(C_ACIK_MAVI, 0, 1.02, 0.11, 0.22, 0.26, 0.02);
    k.box(C_BEYAZ, 0, 1.02, 0.122, 0.18, 0.22, 0.008);

    // Sağ ve sol omuz yüksekliğinde (y=1.26 m) döner sarı çarklar
    const cR = 0.27;
    for (const s of [-1, 1]) {
      const mx = s * 0.37, my = 1.26, mz = 0.22;
      boru(k, C_MAVI, 0, 1.12, 0, mx, my, 0.16, 0.036);
      k.cyl(C_KOYU_METAL, mx, my, 0.19, 0.052, 0.09, PI * 0.5, 0);
      k.cyl(C_SARI, mx, my, mz, 0.042, 0.05, PI * 0.5, 0);

      // 12 dilimli çember kasnağı
      for (let i = 0; i < 12; i++) {
        const a1 = (i * PI) / 6, a2 = ((i + 1) * PI) / 6;
        boru(
          k, C_SARI,
          mx + cR * Math.cos(a1), my + cR * Math.sin(a1), mz,
          mx + cR * Math.cos(a2), my + cR * Math.sin(a2), mz,
          0.020
        );
      }
      // 4 iç jant kolu
      for (let j = 0; j < 4; j++) {
        const a = (j * PI) / 2 + 0.35;
        boru(k, C_SARI, mx, my, mz, mx + cR * Math.cos(a), my + cR * Math.sin(a), mz, 0.015);
      }
      // Tutma topuzu (asimetrik gerçekçi açı)
      const ka = s > 0 ? 0.35 : 2.25;
      const hx = mx + (cR - 0.02) * Math.cos(ka), hy = my + (cR - 0.02) * Math.sin(ka);
      k.cyl(C_GALVANIZ, hx, hy, mz + 0.05, 0.012, 0.10, PI * 0.5, 0);
      k.cyl(C_KAUÇUK, hx, hy, mz + 0.075, 0.024, 0.07, PI * 0.5, 0);
    }
  },

  // Belediye tipi açık hava spor aleti 3: Çift yönlü oturaklı bacak presi (oturma 0.45 m, sarı-mavi, 50 parça)
  sporAleti3(k) {
    // Orta dikme ankrajı, cıvatalar, ana sütun ve üst levha
    k.cyl(C_TABAN, 0, 0.02, 0, 0.19, 0.04);
    k.cyl(C_MAVI, 0, 0.06, 0, 0.11, 0.06);
    for (const [cx, cz] of [[-0.12, -0.12], [0.12, -0.12], [-0.12, 0.12], [0.12, 0.12]]) {
      k.cyl(C_GALVANIZ, cx, 0.045, cz, 0.014, 0.03);
    }
    k.cyl(C_MAVI, 0, 0.70, 0, 0.065, 1.34);
    k.ball(C_SARI, 0, 1.38, 0, 0.07, 0.06, 0.07);
    k.box(C_ACIK_MAVI, 0, 1.14, 0, 0.24, 0.22, 0.03);
    k.box(C_BEYAZ, 0, 1.14, 0, 0.20, 0.18, 0.034);

    // İki karşılıklı bacak itme istasyonu (-z ve +z yönlerinde)
    for (const d of [-1, 1]) {
      // Sabit ayak dayama pedalları
      boru(k, C_MAVI, 0, 0.36, 0, 0, 0.46, d * 0.25, 0.036);
      for (const px of [-0.12, 0.12]) {
        k.box(C_SARI, px, 0.47, d * 0.26, 0.15, 0.26, 0.03, 0, -d * 0.38, 0);
        k.box(C_KAUÇUK, px, 0.47, d * 0.275, 0.13, 0.22, 0.02, 0, -d * 0.38, 0);
      }

      // Alt sabit şasi kolu, arka destek ayağı ve kauçuk stoper tamponu
      boru(k, C_MAVI, 0, 0.24, 0, 0, 0.24, d * 0.86, 0.042);
      k.cyl(C_MAVI, 0, 0.13, d * 0.86, 0.04, 0.22);
      k.cyl(C_TABAN, 0, 0.015, d * 0.86, 0.09, 0.03);
      k.cyl(C_KAUÇUK, 0, 0.28, d * 0.66, 0.032, 0.05);

      // Sarı sarkaç mafsal kolları ve ergonomik koltuk (oturma = 0.45 m)
      for (const lx of [-0.11, 0.11]) {
        boru(k, C_SARI, lx, 0.24, d * 0.56, lx, 0.43, d * 0.78, 0.024);
      }
      k.box(C_SARI, 0, 0.44, d * 0.78, 0.38, 0.04, 0.34);
      k.box(C_KAUÇUK, 0, 0.465, d * 0.78, 0.34, 0.025, 0.30);

      // Sırtlık borusu, sırt minderi ve yan tutunma elcikleri
      boru(k, C_SARI, 0, 0.43, d * 0.91, 0, 0.84, d * 1.00, 0.028);
      k.box(C_SARI, 0, 0.72, d * 0.96, 0.36, 0.34, 0.035, 0, d * 0.20, 0);
      k.box(C_KAUÇUK, 0, 0.72, d * 0.94, 0.32, 0.30, 0.022, 0, d * 0.20, 0);
      for (const hx of [-0.22, 0.22]) {
        boru(k, C_SARI, hx * 0.7, 0.44, d * 0.78, hx, 0.52, d * 0.78, 0.018);
        k.cyl(C_KAUÇUK, hx, 0.52, d * 0.74, 0.022, 0.15, PI * 0.5, 0);
      }
    }
  },
};

const IZ = {
  oyunParki: 5.2,
  tirmanmaKubbesi: 2.35,
  sporAleti1: 1.15,
  sporAleti2: 0.95,
  sporAleti3: 1.25,
};
return {MODELLER,IZ};
})();

const p4=(()=>{
// Büfe, kafe masası, pergola, çiçek adası ve duraklar (Claude)
const AHSAP=0x8f5b34,AHSAP_K=0x5d3b22,ANTRASIT=0x2b3036,CELIK=0xb9c1c8,BEYAZ=0xf0f3f5,BETON=0xb8bec2,BETON_K=0x8a9196,CAM=0x9fc4cf,
  TURKUAZ=0x00a5b5,KIRMIZI=0xc92a2a,SARI=0xeab308,YESIL=0x3f7a3a,YESIL_A=0x639a48,TOPRAK=0x5a4030,PEMBE=0xd9668f,MOR=0x7d5bb0,KREM=0xe9dfc8,SIMIT=0xb9772f;
// 1.8 m'lik sırtlı bank: iki döküm ayak, üç oturak, iki sırt latası
const bank=(k,x,z,yon=1,w=1.8)=>{
  for(const s of [-1,1]){k.box(ANTRASIT,x+s*(w/2-.2),.21,z,.06,.42,.42);k.box(ANTRASIT,x+s*(w/2-.2),.64,z-yon*.2,.06,.46,.05)}
  for(const d of [-.15,0,.15])k.box(AHSAP,x,.44,z+d,w,.04,.12);
  for(const y of [.64,.8])k.box(AHSAP,x,y,z-yon*.165,w,.1,.03);
};
const MODELLER={
  bufe(k){
    k.box(BETON_K,0,.06,0,3.2,.12,2.5);
    k.box(TURKUAZ,0,.6,1.06,2.9,.96,.08);k.box(KREM,0,1.33,-1.06,2.9,2.42,.08);
    for(const s of [-1,1]){k.box(KREM,s*1.41,1.33,-.02,.08,2.42,2.1);k.box(ANTRASIT,s*1.4,1.33,1.06,.1,2.42,.1);k.box(BEYAZ,s*1.456,1.3,0,.012,.9,1.3)}
    k.box(AHSAP,0,1.1,1.16,3,.05,.42);                                   // tezgâh
    k.box(ANTRASIT,0,2.6,0,3.3,.12,2.6);k.box(TURKUAZ,0,2.42,1.12,2.9,.28,.06);k.box(BEYAZ,0,2.42,1.156,1.7,.13,.012);
    for(let i=0;i<8;i++)k.box(i%2?BEYAZ:KIRMIZI,-1.365+i*.39,2.2,1.6,.39,.03,1,0,.28);   // tente
    k.box(BEYAZ,-.95,1.05,-.72,.7,1.86,.6);k.box(CAM,-.95,1.15,-.412,.58,1.5,.02);       // dolap
    for(let r=0;r<3;r++)k.box([KIRMIZI,SARI,YESIL][r],-.95,.75+r*.45,-.395,.5,.22,.012);
    k.box(AHSAP_K,.5,1.75,-.9,1.7,.04,.28);for(let i=0;i<6;i++)k.cyl([SARI,KIRMIZI,YESIL_A][i%3],-.1+i*.24,1.88,-.9,.04,.22);
    k.box(CAM,.7,1.31,1.14,.9,.36,.32);for(let i=0;i<5;i++)k.cyl(SIMIT,.38+i*.16,1.17,1.33,.07,.04); // gevrek camekânı
    k.cyl(CELIK,-.35,1.29,1.12,.11,.34);k.cyl(ANTRASIT,-.35,1.49,1.12,.05,.06);         // semaver
    k.box(ANTRASIT,-2,.6,1.5,.62,1.1,.05,0,-.12);k.box(BEYAZ,-2,.62,1.532,.5,.9,.02,0,-.12);  // menü panosu
  },
  kafeMasasi(k,renk=KIRMIZI){
    k.cyl(ANTRASIT,0,.04,0,.3,.08);k.cyl(CELIK,0,1.25,0,.025,2.4);
    k.cyl(BEYAZ,0,.72,0,.45,.035);k.cone(renk,0,2.42,0,1.45,.5);k.cyl(BEYAZ,0,2.17,0,1.42,.03);k.ball(BEYAZ,0,2.69,0,.05,.05,.05);
    k.cyl(BEYAZ,.18,.775,.1,.04,.07);k.cyl(SIMIT,-.17,.75,-.08,.09,.02);
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2+.4,s=Math.sin(a),c=Math.cos(a),q=(u,v)=>[u*c+v*s,-u*s+v*c];
      const kutu=(r,u,y,v,w,h,d)=>{const [x,z]=q(u,v);k.box(r,x,y,z,w,h,d,a)};
      kutu(AHSAP,0,.45,.82,.42,.04,.42);kutu(AHSAP,0,.78,1.02,.42,.22,.03);
      for(const u of [-.18,.18]){kutu(ANTRASIT,u,.215,.64,.03,.43,.03);kutu(ANTRASIT,u,.445,1.01,.03,.89,.03)}
    }
  },
  pergola(k){
    for(const x of [-1.9,1.9])for(const z of [-1.2,1.2]){k.box(BETON,x,.1,z,.34,.2,.34);k.box(AHSAP_K,x,1.35,z,.15,2.3,.15);k.box(AHSAP_K,x-Math.sign(x)*.28,2.25,z,.62,.08,.08,0,0,Math.sign(x)*.78)}
    for(const z of [-1.2,1.2])k.box(AHSAP_K,0,2.58,z,4.6,.18,.12);
    for(let i=0;i<11;i++)k.box(AHSAP,-2.15+i*.43,2.72,0,.07,.12,3.1);
    bank(k,0,-.95,1,2.4);bank(k,0,.95,-1,2.4);
    for(let i=0;i<9;i++)k.ball(i%2?YESIL:YESIL_A,-2+i*.46,2.8+(i%3)*.04,-1+(i%4)*.35,.42,.16,.4);
    for(let i=0;i<5;i++)k.ball(i%2?YESIL_A:YESIL,-1.9,.45+i*.46,-1.2,.17,.28,.17);
    for(let i=0;i<4;i++)k.ball(MOR,-1.3+i*.8,2.56,-1.02+(i%2)*.4,.09,.17,.09);
  },
  cicekAdasi(k,tohum=0){
    const h=n=>{const v=Math.sin(n*127.1+tohum*311.7)*43758.5453;return v-Math.floor(v)},renk=[[KIRMIZI,SARI],[PEMBE,BEYAZ],[MOR,SARI],[SARI,BEYAZ]][Math.floor(h(1)*4)];
    for(const s of [-1,1]){k.box(BETON,0,.12,s*.75,3,.24,.12);k.box(BETON,s*1.44,.12,0,.12,.24,1.38)}
    k.box(TOPRAK,0,.1,0,2.8,.2,1.4);
    for(let i=0;i<24;i++){
      const x=-1.22+(i%8)*.35+(h(i+3)-.5)*.14,z=-.45+Math.floor(i/8)*.45+(h(i+40)-.5)*.14,y=.3+h(i+80)*.1;
      k.ball(i%3?YESIL_A:YESIL,x,y-.05,z,.18,.14,.18);k.ball(renk[(i+Math.floor(i/8))%2],x,y+.09,z,.1,.06,.1);
    }
    k.ball(YESIL,0,.5,0,.34,.36,.34);
  },
  otobusDuragi(k){
    k.box(BETON,0,.04,0,4.4,.08,1.7);
    for(const x of [-1.95,0,1.95])k.box(ANTRASIT,x,1.3,-.66,.08,2.45,.08);
    for(const x of [-1.95,1.95])k.box(ANTRASIT,x,1.3,.5,.06,2.45,.06);
    k.box(ANTRASIT,0,2.57,0,4.3,.1,1.65);k.box(TURKUAZ,0,2.57,.835,4.3,.16,.03);k.box(BEYAZ,-.9,2.57,.855,1.3,.09,.012);
    for(const x of [-.975,.975]){k.box(CAM,x,1.38,-.66,1.8,1.8,.02);k.box(CELIK,x,.45,-.66,1.87,.04,.05)}
    k.box(CAM,-1.95,1.38,-.1,.02,1.8,1);
    k.box(ANTRASIT,1.95,1.3,-.08,.14,2,1.12);for(const s of [-1,1]){k.box(BEYAZ,1.95+s*.074,1.32,-.08,.012,1.75,.94);k.box(s>0?KIRMIZI:TURKUAZ,1.95+s*.083,1.5,-.08,.01,.9,.8)}
    for(const x of [-1.5,-.1,1.2])k.box(ANTRASIT,x,.26,-.38,.05,.36,.34);
    for(const z of [-.5,-.36,-.22])k.box(AHSAP,-.15,.46,z,3,.04,.11);
    k.box(BEYAZ,-.5,1.5,-.642,.7,.5,.012);
    k.cyl(CELIK,-2.6,1.4,.6,.035,2.8);k.box(TURKUAZ,-2.6,2.55,.6,.5,.5,.04);k.box(BEYAZ,-2.6,2.57,.624,.32,.22,.012);k.box(BEYAZ,-2.6,1.5,.645,.34,.5,.02);
  },
  tramDuragi(k){
    k.box(BETON,0,.13,0,14,.26,2.2);k.box(SARI,0,.265,.78,14,.012,.3);k.box(BETON_K,0,.265,1.04,14,.014,.12);
    for(const x of [-4.5,-1.5,1.5,4.5]){k.box(ANTRASIT,x,1.55,-.72,.12,2.6,.12);k.box(ANTRASIT,x,2.8,-.1,.08,.12,1.5)}
    k.box(BEYAZ,0,2.91,-.05,10.4,.1,2);k.box(TURKUAZ,0,2.91,.965,10.4,.18,.04);k.box(TURKUAZ,0,2.91,-1.065,10.4,.18,.04);k.box(BEYAZ,0,2.91,.99,2.2,.1,.012);
    for(const x of [-3,0,3]){k.box(CAM,x,1.55,-.72,2.8,1.8,.02);k.box(CELIK,x,.62,-.72,2.88,.04,.05)}
    for(const x of [-3,3]){for(const s of [-.8,.8])k.box(ANTRASIT,x+s,.47,-.4,.06,.42,.4);for(const z of [-.55,-.4,-.25])k.box(AHSAP,x,.7,z,2,.04,.12)}
    k.box(ANTRASIT,0,1.6,-.69,.9,1.2,.03);k.box(BEYAZ,0,1.6,-.67,.8,1.1,.012);
    k.box(ANTRASIT,6,1.85,-.6,.14,3.2,.14);k.box(TURKUAZ,6,3,-.6,.7,.7,.08);k.box(BEYAZ,6,3,-.552,.44,.3,.012);k.box(ANTRASIT,6,2.35,-.45,.9,.3,.12);k.box(SARI,6,2.35,-.385,.7,.1,.012);
    k.box(TURKUAZ,-6,.86,-.6,.36,1.2,.3);k.box(ANTRASIT,-6,1.15,-.445,.22,.2,.012);
    for(const x of [-6.9,6.9]){k.box(CELIK,x,1.2,-.1,.04,.05,1.6);for(const z of [-.86,.66])k.box(CELIK,x,.73,z,.04,.94,.04)}
  },
};
const IZ={bufe:2.1,kafeMasasi:1.2,pergola:2.5,cicekAdasi:1.6,otobusDuragi:2.3,tramDuragi:7};
return {MODELLER,IZ};
})();

export const MODELLER={...p2.MODELLER,...p3.MODELLER,...p4.MODELLER};
export const IZ={...p2.IZ,...p3.IZ,...p4.IZ};
