import {schoolCamera,schoolPano,schoolGate,ulvi} from './ulvi-plan.js';
import {cameras,cameraStop,panPoint} from './carsi-rota.js';
// Koordinatlar metre cinsindendir: x doğu, z güney; orijin Karşıyaka Vapur İskelesi girişi (OSM).
// Oyunun görüş açısı panoramadan daha dar, kapı ve tabelayı kadraja almak için geri çekil.
const panView={...cameras.pan,p:panPoint(3.3,5.55),look:panPoint(-.75,0)};
// Sokağın girişinde iki tenteyi de göstermek için panoramadan biraz geride dur.
const cornerView={...cameras.doner1,p:[-120.93,-82.76],look:[-116.1,-92.7]};
const alaybeyView={p:[42.386,-543.903],look:[54,-546.2],pano:'38.4601407,27.1206428',heading:84.1};
export const ALAYBEY_TOUR=[
  {p:[45.56,-592.91],look:[42.3,-574],pause:2.2},
  {p:[42.3,-574],speed:2.53},
  {p:[41.68,-565],look:[37,-568],speed:2.22,pause:2.6},
  {p:[41.103,-555.825],look:[45,-545],speed:2.18,pause:1.7},
  {...alaybeyView,stop:20,speed:2.16,pause:4},
  {p:[52,-550],speed:2.23},
  {p:[56,-557.5],look:[76.2,-572.7],speed:2.55,pause:2.2},
  {p:[72,-569.5],speed:2.42},
  {p:[78.4,-574.36],look:[83,-577.8],speed:1.81,pause:2.7}
];
export const STOPS = [
  { id:'iskele', short:'İskele', title:'Karşıyaka İskelesi', category:'KÖRFEZE MERHABA', description:'Vapur iskelesinin saçağı altındasın. Karşıda İzmir, arkanda Karşıyaka. Kıyıya doğru yürüyerek keşfe başla.', position:[30,1.7,42], target:[56,1.7,78], marker:[34,12,46], query:'Karşıyaka İskelesi İzmir' },
  { id:'sahil', short:'Sahil', title:'Sahilde kano ve balık avı', category:'DENİZLE YAN YANA', description:'U ile ücretsiz kanoya bin. Kürek çek, O ile oltanı at ve üç balık yakala. Kıyı boyunca Bostanlı yönüne ya da Alaybey’e doğru yürüyebilirsin.', position:[-94.6,1.7,141.9], target:[-90.5,1.7,135.5], pitch:-.095, marker:[-94.6,9,141.9], query:'Karşıyaka Sahili İzmir' },
  { id:'carsi', short:'Çarşı girişi', title:'Çarşının eşiğinde', category:'ŞEHRİN RİTMİ', description:'İki bronz heykeli geçtin. Solda Teknosa, sağda İş Bankası var. Pan Kitabevi için ileride Tiyatro Sokağı’na sağa dön.', ...cameraStop(cameras.giris), marker:[-40,12,-5], query:'Karşıyaka Çarşı Girişi Kemalpaşa Caddesi İzmir' },
  { id:'kemalpasa', short:'Kemalpaşa', title:'Kemal Paşa Caddesi', category:'SOKAĞIN HİKÂYESİ', description:'Solunda Ziraat Bankası, sağında Burger King. Biraz ileride Koton’un köşe vitriniyle karşı sıradaki Greyder’i görebilirsin.', ...cameraStop(cameras.no95,.04), marker:[-213.5,13,-149.3], query:'Kemalpaşa Caddesi Karşıyaka İzmir' },
  { id:'anayasa', short:'Atatürk Anıtı', title:'Atatürk, Annesi ve Kadın Hakları Anıtı', category:'ANAYASA MEYDANI', description:'Yedi beyaz plaka, bronz kuşağın içinden yükseliyor. Kuşakta Atatürk, Zübeyde Hanım ve farklı mesleklerden kadınlar tasvir ediliyor.', position:[301,1.7,-39], target:[348,1.7,-38], pitch:.35, marker:[348,43,-38], query:'Atatürk Annesi ve Kadın Hakları Anıtı Karşıyaka' },
  { id:'insan-haklari', short:'İnsan Hakları', title:'İnsan Hakları Anıtı', category:'AKSOY SAHİLİ', description:'Bihrat Mavitan’ın 1992 tarihli eserinde yol, büyük bir kapıdan geçerek gökyüzüne uzanıyor.', position:[-830.5,1.7,622], target:[-830.5,1.7,643], pitch:.17, marker:[-830.5,12,643], query:'İnsan Hakları Anıtı Aksoy Karşıyaka İzmir' },
  { id:'bati-iskele', short:'Batı İskele', title:'Batı İskele', category:'YALI BULVARI', description:'Sarı tentenin altından geçip açık kapıdan içeri yürüyebilirsin.', position:[-.86,1.7,-42.98], target:[-4.6,1.7,-49.25], pitch:.03, marker:[-4.6,8.3,-49.25], query:'Batı İskele Karşıyaka İzmir' },
  { id:'1705', short:'1705 Sk.', title:'1705 Sokak · No. 26', category:'BAHÇELİEVLER', description:'1852 Sokak köşesindeki bayraklı apartman. Kuzeye doğru ilerleyince Şehit Mustafa Tunçbilek Sokak’a çıkarsın.', position:[231.3,1.7,-1028.4],target:[221.15,1.7,-1029.55], pitch:.416, marker:[222,17,-1029.5],query:'1705 Sokak No 26 Karşıyaka İzmir',pano:'38.464503,27.1228008',heading:277 },
  { id:'1851-2', short:'1851/2 Sk.', title:'1851/2 Sokak', category:'BAHÇELİEVLER', description:'Cevdet Bilsay Caddesi arkanda. Bahçeli apartmanların arasından 1851/6 ve 1851/4 sokaklarına yürüyebilirsin.',position:[255.7,1.7,-1182],target:[259,1.7,-1227],pitch:.07,marker:[255.7,13,-1182],query:'1851/2 Sokak Bahçelievler Karşıyaka İzmir',pano:'38.465886,27.1230874',heading:6 },
  { id:'nevzatbey', short:'1851/3 Sk.', title:'1851/3 Sokak · Nevzatbey Apt. No. 12', category:'BAHÇELİEVLER', description:'Ahşap kaplı giriş, cam balkonlar ve ahşap çerçeveli cam cumba. Sağdaki komşu Öztürk Apt. No. 10. Kuzeye yürüyünce 1851/4 Sokak ve Karşıyaka Lisesi.', position:[212.4,1.7,-1234.8], target:[218.75,1.7,-1242.85], pitch:.42, marker:[218.75,22,-1242.85], query:'1851/3 Sokak Bahçelievler Karşıyaka İzmir' },
  { id:'lise', short:'Karşıyaka Lisesi', title:'Karşıyaka Lisesi', category:'1851/4 SOKAK', description:'1945’te kurulan okulun üç katlı binası. Bahçe kapısından girişe, bayrak direğine ve arkadaki basket sahasına bakabilirsin.', position:[316,1.7,-1287.2], target:[315.7,1.7,-1300.4], pitch:.16, marker:[315.7,16,-1300.4], query:'Karşıyaka Lisesi 1851/4 Sokak İzmir' },
  { id:'gulbahce', short:'Gülbahçe Camii', title:'Gülbahçe Camii', category:'1852 SOKAK', description:'Kurşun kaplı kubbe, sekizgen kasnak, revaklı son cemaat yeri ve tek şerefeli minare.', position:[167.5,1.7,-1017], target:[176.5,1.7,-996], pitch:.33, marker:[176.5,42,-996], query:'Gülbahçe Camii Karşıyaka İzmir' },
  { id:'ankara',short:'Ankara İlkokulu',title:'Ankara İlkokulu',category:'ULVİ BAŞMAN SOKAĞI',description:'Mavi tabelanın altındaki açık demir kapıdan avluya gir. Karşıda bayraklı ana giriş, solda renkli pencereli okul kanadı var.',...cameraStop({p:schoolCamera,look:ulvi(1.8,-5.4),pano:schoolPano.join(','),heading:235.13},.069),marker:[schoolGate[0],5,schoolGate[1]],query:'Ankara İlkokulu Ulvi Başman Karşıyaka İzmir' },
  { id:'kule-sakinleri', short:'Kule Sakinleri', title:'Kule Sakinleri · 1851 Sokak No. 63', category:'CEVDET BİLSAY KÖŞESİ', description:'Mızrak Ambalaj ile köşedeki Nergis Çiçek Evi arasında, üstünde müzik aletleri panosu olan cam vitrin. Açık kapıdan içeri girebilirsin: içeride FRP masası kurulu.', position:[174.8,1.7,-1134.0], target:[164.34,1.7,-1142.55], pitch:.12, marker:[164.34,8,-1142.55], query:'Kule Sakinleri 1851 Sokak Karşıyaka İzmir' },
  { id:'kule-masa', short:'FRP masası', title:'Kule Sakinleri · FRP masası', category:'ZARLAR HAZIR', description:'Üç oyuncu ve zindan ustası seni bekliyor. R ile d20, F ile d10 at; ekrandaki düğmeler de çalışır.', position:[161.6,1.7,-1142.85], target:[159.18,1.7,-1143.21], pitch:-.32, marker:[161.6,4.5,-1142.85], query:'Kule Sakinleri 1851 Sokak Karşıyaka İzmir' },
  { id:'gecit', short:'Işıklı geçit', title:'İskeleden çarşıya', category:'YALI BULVARI', description:'Yaya ışığında geri sayımı izle. Yeşil yanınca karşıya geçip iki heykelin arasından Kemal Paşa Caddesi’ne yürüyebilirsin.', position:[-27.45,1.7,10.63], target:[-43,1.6,-7.8], marker:[-26,6,10], query:'Karşıyaka Vapur İskelesi Yalı Bulvarı İzmir' },
  { id:'pan', short:'Pan Kitabevi', title:'Pan Kitabevi', category:'TİYATRO SOKAĞI · 1713 SK. 17/A', description:'Kafe masalarının yanından geçip vitrinin solundaki kapıdan gir. Arka duvarda edebiyat, tarih, sanat ve çocuk kitapları var.', ...cameraStop(panView,.073), marker:[-154.7,7,-158.6], query:'Pan Kitabevi Tiyatro Sokak 17/A Karşıyaka İzmir' },
  { id:'meydan', short:'İskele Meydanı', title:'İskele Meydanı', category:'VAPUR SAATİ', description:'Simit arabasının yanından geçip beyaz sütunların arasından iskeleye girebilirsin.',position:[-6.7,1.7,-8.1], target:[-4.6,3.2,1], pitch:.33,marker:[-4,10,1],query:'Karşıyaka İskele Meydanı İzmir' },
  { id:'1690',short:'1690 Sk.',title:'1690 Sokak',category:'ÇARŞI · KURUYEMİŞÇİ KÖŞESİ',description:'Can Kardeşler’in çizgili tentesinden içeri doğru yürü. Sağda döner ve kokoreç tezgâhları, ileride solda tandırcının masaları var.',...cameraStop(cornerView,.091),marker:[-118,7,-88],query:'1690 Sokak Karşıyaka İzmir'},
  { id:'carsi-camii',short:'Çarşı Camii',title:'M. Kemalpaşa Camii',category:'ÇARŞI · 1722 SOKAK',description:'Kırmızı saçağın üzerindeki kemere ve arkadaki kurşun kubbeye bak. Yeşil şemsiyelerin yanından 1722 Sokak’a dönersen kuyumcuları geçip çarşıya çıkarsın.',...cameraStop(cameras.cami,.216),marker:[-155,12,-52],query:'M. Kemalpaşa Camii Karşıyaka İzmir' },
  {id:'alaybey',short:'Alaybey İZBAN',title:'Alaybey İZBAN',category:'1690 SOKAK · 1671 SOKAK',description:'Migros’un arkasında, 1690 Sokak’taki tezgâhların sonundasın. Çıtırım Döner’in turuncu tentesiyle çay bahçesi arasından istasyona yürüyebilirsin.',...cameraStop(alaybeyView,.043),marker:[74,5.65,-571],query:'Alaybey İZBAN Karşıyaka İzmir'},
  // Karşı kıyı: Alsancak (yerel orijin 710,2610) ve Birinci Kordon boyunca Konak'a (kordon.js, iskeleler.js).
  {id:'alsancak',short:'Alsancak İskelesi',title:'Alsancak Vapur İskelesi',category:'KARŞI KIYI · ALSANCAK',description:'Karşıyaka vapurunun yanaştığı rıhtımdasın. Arkandaki Kordon’dan batıya yürürsen Pasaport’a, düz gidersen Kıbrıs Şehitleri’ne çıkarsın. V ile vapura binebilirsin.',position:[710,1.7,2581],target:[710,1.7,2552],pitch:.02,marker:[710,9,2556],query:'Alsancak Vapur İskelesi İzmir',side:'south'},
  {id:'izgu',short:'Muzaffer İzgü Sk.',title:'Muzaffer İzgü Sokak',category:'ALSANCAK · BARLAR SOKAĞI',description:'Masalar sokağa taşmış, müzik yükseliyor. Bir bara yaklaşıp Boşluk ile bira alabilir, boş bir tabureye oturabilirsin.',position:[543.1,1.7,2840],target:[543.1,1.7,2890],pitch:.04,marker:[543.1,8,2860],query:'Muzaffer İzgü Sokak Alsancak İzmir',side:'south'},
  {id:'pasaport',short:'Pasaport',title:'Pasaport İskelesi',category:'BİRİNCİ KORDON',description:'Kırmızı kiremitli tarihî iskele binası. Önünde V ile Karşıyaka vapuruna binebilir, Kordon boyunca Konak’a yürüyebilirsin.',position:[-629.3,1.7,2629],target:[-629,1.7,2610],pitch:.12,marker:[-629,11,2608],query:'Pasaport İskelesi İzmir',side:'south'},
  {id:'cumhuriyet',short:'Cumhuriyet Meydanı',title:'Atatürk Anıtı · Cumhuriyet Meydanı',category:'BİRİNCİ KORDON',description:'Atlı Atatürk heykeli denize bakıyor; az ötede Dikilitaş yükseliyor. Kordon’un en kalabalık meydanı.',position:[-514.3,1.7,2711.7],target:[-528.3,1.7,2725.7],pitch:.12,marker:[-528.3,16,2725.7],query:'Cumhuriyet Meydanı Atatürk Anıtı İzmir',side:'south'},
  {id:'konak-pier',short:'Konak Pier',title:'Konak Pier',category:'KONAK',description:'Kiremit çatılı eski gümrük binası. Deniz tarafındaki restoran teraslarının önünden yürüyebilirsin.',position:[-1234,1.7,2775],target:[-1312,1.7,2672],pitch:.045,marker:[-1314,17,2655],query:'Konak Pier İzmir',side:'south'},
  {id:'konak',short:'Konak İskelesi',title:'Konak Vapur İskelesi',category:'KONAK · SAHİL',description:'Modern İzdeniz terminali, yanında 1951 Bergama Vapuru ve T2 Konak İskele Tramvay Durağı. Beyaz kemerli yaya üst geçidinden yürüyerek doğrudan Konak Meydanı ve Saat Kulesi’ne geçebilirsin. V ile Karşıyaka vapuruna bin.',position:[-1848,1.7,2708],target:[-1902,1.7,2648],pitch:.08,marker:[-1902,12,2640],query:'Konak Vapur İskelesi İzmir',side:'south'},
  // Yürüyerek ulaşılmayan bölgeler: taksiyle veya bu listeden gelinir (asansor.js, LIFT noktaları).
  {id:'dario-moreno',short:'Dario Moreno Sk.',title:'Dario Moreno Sokağı',category:'KARATAŞ · TAKSİYLE',description:'Manolya ağaçlarının altında kafe masaları, duvarda Dario Moreno. Sokağın sonunda 1907’den kalma Tarihi Asansör: kapıda B ile 50 metre yukarı çık.',position:[-3181,1.7,2526.2],target:[-3203.7,1.7,2544.9],pitch:.18,marker:[-3203.7,16,2544.9],query:'Dario Moreno Sokağı Karataş İzmir',side:'karatas'},
  {id:'asansor-teras',short:'Asansör Terası',title:'Tarihi Asansör · Teras',category:'KARATAŞ · 50 M YUKARIDA',description:'Beyaz korkuluğun ardında bütün körfez: aşağıda Karataş’ın çatıları ve kıyı yolu, sağda Konak, karşıda Karşıyaka. Köşkün kapısında B ile sokağa in.',position:[-3211.3,1.7,2560.4],target:[-3189,1.7,2540],pitch:-.05,marker:[-3207.7,66,2548.2],query:'Tarihi Asansör İzmir',side:'karatas'},
  // Karşıyaka sahilinin batısı (bostanli.js): Aksoy'dan yürüyerek Girne ve Bostanlı'ya.
  {id:'yelken-kulubu',short:'Yelken Kulübü',title:'KSK Yelken Kulübü',category:'AKSOY SAHİLİ',description:'Karşıyaka Spor Kulübü’nün yelken şubesi. Çekek alanında römorklarda Optimist’ler, iskelede bağlı yelkenliler ve yeşil-kırmızı bayraklar.',position:[-933.5,1.7,603.6],target:[-938.5,1.7,637.2],pitch:.04,marker:[-938,9,630],query:'Karşıyaka Yelken Kulübü İzmir',side:'bostanli'},
  {id:'ucan-yunuslar',short:'Uçan Yunuslar',title:'Uçan Yunuslar Heykeli',category:'GİRNE SAHİLİ',description:'Girne Bulvarı’nın denize indiği yerde, havuzun ortasında dalgadan sıçrayan dört yunus. Sahil parkı buradan Bostanlı’ya kesintisiz uzanır.',position:[-1418.5,1.7,448.7],target:[-1432.7,1.7,446.9],pitch:.12,marker:[-1432.7,9,446.9],query:'Uçan Yunuslar Heykeli Karşıyaka',side:'bostanli'},
  {id:'bostanli-iskele',short:'Bostanlı İskelesi',title:'Bostanlı Vapur İskelesi',category:'BOSTANLI',description:'Cam cepheli iskele binası ve yanaşmış şehir hattı vapuru. Yanında Üçkuyular arabalı vapurunun rampası.',position:[-1999,1.7,321],target:[-1946,1.7,392],pitch:.06,marker:[-1962,12,348],query:'Bostanlı Vapur İskelesi',side:'bostanli'},
  {id:'bostanli-barinak',short:'Bostanlı Barınağı',title:'Bostanlı Barınağı',category:'BOSTANLI · LİMAN',description:'Dalgakıranın korunağında yüzer iskelelere bağlı balıkçı kayıkları ve yelkenliler. Batıda dere ağzındaki kambur yaya köprüsü.',position:[-2098,1.7,208.4],target:[-2154,1.7,208.4],pitch:.02,marker:[-2154,8,208],query:'Bostanlı Barınağı İzmir',side:'bostanli'},
  {id:'kibris-sehitleri',short:'Alsancak Çarşısı',title:'Kıbrıs Şehitleri Caddesi',category:'ALSANCAK · ÇARŞI',description:'Kordon’dan gelen yol burada çarşıya açılıyor. Vitrinlerin ve simit tezgâhlarının yanından ilerle. Muzaffer İzgü Sokak solda kalıyor.',position:[693,1.7,2831.5],target:[656,1.7,2832.5],pitch:.035,marker:[693,8,2832],query:'Kıbrıs Şehitleri Caddesi Alsancak İzmir',side:'south'},
  {id:'konak-meydani',short:'Konak Meydanı',title:'Konak Meydanı · Saat Kulesi',category:'KONAK · MEYDAN',description:'1901 İzmir Saat Kulesi’nin mermer sebilleri önünde güvercinlere yem at (E). Sağda Kütahya çinili 1755 Yalı Camii ve Tarihi Kemeraltı Çarşısı girişi, arkada Hükûmet Konağı, kıyı yönünde İlk Kurşun Anıtı ve üst geçit.',position:[-1762,1.7,2832],target:[-1742.6,1.7,2849.9],pitch:.16,marker:[-1742.6,28,2849.9],query:'İzmir Saat Kulesi Konak Meydanı',side:'south'}
];
// İlk 21 durak Karşıyaka'dadır (fotoğraf macerası yalnızca bunları kapsar).
export const KARSIYAKA_STOPS=21;

// 1705 → Şehit Mustafa Tunçbilek → 1851 → Cevdet Bilsay → 1851/2
export const NEIGHBORHOOD = [
  {p:[231.3,-1028.4],look:[221.15,-1029.55],stop:7,pause:4},
  {p:[230.5,-1037]}, {p:[234.3,-1065.7]}, {p:[204.6,-1069.9]},
  {p:[167.2,-1075.3]}, {p:[175,-1131.8]}, {p:[178.4,-1159.2]},
  {p:[179.1,-1166.4]}, {p:[180,-1170.4]}, {p:[253.6,-1166.2]},
  {p:[255.7,-1182],look:[259,-1227],stop:8,pause:2},
  {p:[258.9,-1226.8]}, {p:[265.4,-1292.8],look:[293,-1290],pause:2}
];

export const TOUR = [
  {p:[30,42],look:[56,78],stop:0,pause:4},
  {p:[11,22]}, {p:[0,7.56]}, {p:[-6.55,.68]},
  {p:[-6.7,-8.1],look:[-4.6,1],stop:17,pause:3},
  {p:[-25,5],look:[-45,35]},
  {p:[-45,35],look:[-62,65]},
  {p:[-62,65],look:[-96,124]},
  {p:[-96,124],look:[-90,139],stop:1,pause:5},
  {p:[-62,65],look:[-45,35]},
  {p:[-45,35],look:[-25,5]},
  {p:[-27.45,10.63],look:[-43,-7.8],stop:15,pause:2},
  {p:[-29.62,7.89],look:[-43,-7.8],signal:true},
  {p:[-40.7,-6.1]},
  {...cameras.giris,stop:2,pause:3},
  {...cameras.pergola,pause:2}, {p:[-82,-47]},
  {...cameras.no37,pause:2}, {p:[-121,-80]},
  {p:[-157.6,-107.7]}, {p:[-155.7,-122]}, {p:[-153.6,-140]},
  {p:panPoint(-2.4,3.8)}, {...panView,stop:16,pause:4},
  {p:panPoint(-2.4,3.8)}, {p:[-153.6,-140]}, {p:[-155.7,-122]},
  {p:[-157.6,-107.7]}, {...cameras.no64,pause:2}, {p:[-190,-131]},
  {...cameras.no95,stop:3,pause:4}, {...cameras.no116,pause:2},
  {p:[-273,-196],look:[-327,-236]},
  {p:[-327,-236],look:[-366,-269]}
];

export const BAZAAR_TOUR=[
  ...TOUR.slice(0,TOUR.findIndex(n=>n.stop===17)+1), ...TOUR.slice(TOUR.findIndex(n=>n.stop===15),TOUR.findIndex(n=>n.stop===16)+1),
  {p:panPoint(-2.4,3.25),speed:2.1}, {p:panPoint(-2.4,0),speed:1.6},
  {p:panPoint(-2.4,-1.8),speed:1.6}, {p:panPoint(0,-2.3),speed:1.6},
  {p:panPoint(0,-4),look:panPoint(0,-7),speed:1.6,pause:3}
];

export const SCHOOL_TOUR=[
  {p:schoolCamera,look:ulvi(1.8,-5.4),stop:12,pause:3},
  {p:ulvi(.8,-3.9),speed:1.52},{p:ulvi(.8,-6.96),speed:1.34},
  {p:ulvi(2,-12.6),look:ulvi(5,-41),speed:1.97,pause:2.4},
  {p:ulvi(5.8,-32),look:ulvi(6,-42),speed:2.46,pause:3}
];

export const CAMI_TOUR=[
  {...cameras.efes,pause:2.5},
  {...cameras.kuyumcular,speed:2.45,pause:2.5},
  {...cameras.cami,stop:19,pause:5,speed:1.85}
];

export const FOOD_TOUR=[
  {...cornerView,stop:18,pause:2},
  {p:[-119.85,-84.64],speed:1.4},
  {p:[-118.7,-86.3],speed:1.48},
  {p:[-116.57,-90.53],speed:1.5},
  {...cameras.doner2,speed:1.45,pause:2},
  {p:[-113.98,-99.74],speed:1.5},
  {p:[-112.5,-103.2],look:cameras.doner3.look,speed:1.45,pause:5}
];

export const CROSSING_TOUR=BAZAAR_TOUR.slice(BAZAAR_TOUR.findIndex(n=>n.stop===15));

export function closestStop(x,z){let best=0,dist=Infinity;STOPS.forEach((s,i)=>{const d=Math.hypot(s.position[0]-x,s.position[2]-z);if(d<dist){dist=d;best=i}});return {index:best,distance:dist}}
