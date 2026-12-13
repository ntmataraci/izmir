# Karşıyaka Çarşı cepheleri

Taban geometrisi ve tabela noktaları projenin OpenStreetMap verisinden gelir. Kemal Paşa Caddesi boyunca bazı dükkânların yönü, sırası, rengi ve ürün grubu Google Haritalar ve Sokak Görünümü ile karşılaştırıldı. Ekran görüntüleri oyun dokusu olarak kullanılmadı.

## Görsel kontroller

| İncelenen bölüm | Gözlenen ayrıntılar |
| --- | --- |
| [İskele ve çarşı girişi](https://www.google.com/maps/@38.45567,27.11923,20z) · [9 Kemal Paşa Cd.](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=38.4555504,27.119384&heading=306&pitch=2&fov=95) | İş Bankası tarafı, Teknosa, dondurma vitrini, siyah lamba ve gri yaya yolu |
| [37 Kemal Paşa Cd.](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=38.4558617,27.1189195&heading=306&pitch=2&fov=95) | Solda Blackspade ve Vodafone, sağda Küçük Avcı ve Atasun Optik |
| [Tiyatro Sokak çevresi](https://www.google.com/maps/@38.45636,27.11815,20z) · [64 Kemal Paşa Cd.](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=38.4562497,27.1183002&heading=306&pitch=2&fov=95) | Turkuaz Watsons, açık zeminli LC Waikiki ve karşı köşedeki mavi kuyumcu tabelası |
| [95 Kemal Paşa Cd.](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=38.4566403,27.1176609&heading=306&pitch=2&fov=95) | Ziraat Bankası karşısında Burger King, mavi tente, ağaçlı oturma yerleri |
| [116 Kemal Paşa Cd.](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=38.4567526,27.1174663&heading=295&pitch=2&fov=95) · [Salah Birsel Sokak çevresi](https://www.google.com/maps/@38.45692,27.11708,20z) | Koton ve Greyder, ileride Deva Eczanesi, Vodafone, Penti ve Tuğba Kuruyemiş |

İncelenen Street View kayıtları Eylül 2025 tarihlidir. Bağlantılar zamanla daha yeni bir panoramaya açılabilir. Harita etiketleriyle görüntüler farklı tarihlerden gelebilir. Liste güncel işletme rehberi değildir.

## Modelleme

Oyundaki cephe merkezlerini ve tahmini genişlik paylarını `carsi.js` belirler. Köşe dükkânının tabelası iki yöne bakabilir. Diğer cephelerde yönü ve konumu uyan OSM tabelası kullanılır. Belirsiz cephelere ticari ürün atamak yerine nötr cam yerleştirilir. Pan Kitabevi, Tiyatro Sokak 17/A cephesinde yer alır. İç mekân ve masa aralıkları temsilidir.

## Görsel üretimi

Yerleşik ImageGen ile oluşturulan yeni doku `models/carsi-cepheler.png`. İlk atlasın üretim metni `models/macera/carsi-uretim.txt` dosyasındadır.

Create a photorealistic square 1:1 architectural texture atlas, exactly FOUR columns by FOUR rows = SIXTEEN separate equal square photographs in a seamless GRID, each cell 25% wide by 25% tall. Street-level contemporary shops in a pedestrian street in Izmir Turkey. Each independent cell is a straight-on perpendicular architectural photograph of one GLASS WINDOW filling the entire square, store interior visible with realistic lighting and perspective and subtle tree and street reflections. No letters, NO TEXT or branding. Absolutely no sky, no pavement, no upper facade or signs, no people, no gaps or borders. Each square is full frame. High texture detail. FIRST ROW: (1) neutral clear silver double sliding glass shop entrance doors with tall handles and dark subtle street reflections, (2) bank branch window navy smoked reflective glass with horizontal frosted white strips, no products, (3) glass-fronted hamburger fast food restaurant serving counter with glowing digital overhead photo menu boards showing burgers and fries and red seating, (4) optician sunglasses on rows of clear illuminated stands. SECOND ROW: (1) modern Turkish nuts and dried fruit shop with glass-front display of rich colorful bins of nuts and Turkish delight, (2) bright white pharmacy interior with many medicine boxes and red trim, (3) contemporary men's clothes shop with mannequins in blue denim jeans and shirts, (4) Turkish doner grill restaurant with vertical rotating doner kebab spit, stainless steel counter. THIRD ROW: (1) contemporary bookstore with colorful book racks, (2) handbags and purses accessories display in classy boutique, (3) real cosmetics store interior with aisles packed makeup and colorful shampoo, (4) Turkish ice cream shop gelato in many flavors under a glass counter. FOURTH ROW: (1) quiet neutral architectural shopfront, closed black tinted mirror glass reflecting leafy tree and street with faint sky, (2) white and beige boutique with modern white clothing on two realistic full female mannequins, (3) a Turkish pastry and dessert shop counter full of trays of baklava under glass, (4) modern phone store white tables with many smartphones and illuminated screen posters. EXACT 4 by 4 grid. Realistic slightly muted colors. Make each square accurately fill its own quarter-width and quarter-height rectangle.

## Çarşı koordinat denemesi

2025 tarihli referanslara ek olarak yüklenen çarşı1.jpg, 2018'deki bulvar köşesini gösterir. Yeni çarşı2, çarşı3, iskele1, iskele2 ve pan1 görselleri ayrıntı ve kadraj için kullanıldı. Üç yeni fotoğraf sahnesinin üretim metni models/macera/pan-uretim.txt dosyasındadır.

[Pan Kitabevi, 1713. Sokak 17/A](https://izmir.ktb.gov.tr/TR-77345/kitabevleri.html) · [Tiyatro Sokağı'ndaki bakış noktası](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=38.4566966,27.1184245&heading=246.98). Panorama konumu kameraya aittir. Pan'ın mağaza cephesi OSM bina sınırına ve Pan etiketine göre yerleştirildi. 3B kameranın görüş açısı daha dar olduğundan durak birkaç metre geriye alındı.

node tools/carsi-tara.mjs komutu yerel OSM hattını 4 metrede bir örnekleyip data/carsi-tarama.csv dosyasını üretir. Metre sütunu iskeledeki başlangıçtan itibaren biriken yol uzunluğudur. x doğuya, z güneye doğru artar. Önce 125 yol kesiti, sonra carsi-rota.js içindeki on dört Google Maps referans noktası listelenir. Sol ve sağ, ilk grupta yol doğrultusuna, son grupta kamera açısına göredir. Işının 17 metre içinde kestiği ilk duvara olan uzaklık ve varsa oyunda eşleşen işletme gösterilir. Boş alanlar bilinmeyen veya uzaktaki cephelerdir. Bağlantılar Google Maps'te elle karşılaştırma içindir. Yazılım Google görüntülerini otomatik indirmez veya görüntülerden işletme tanımaz.

node tools/carsi-kontrol.mjs ile mağaza sırası, rota ve kamera dönüşümleri kontrol edilir.

## 1690 Sokak

Yüklenen doner1, doner2, doner3 görselleri, Kemal Paşa Caddesi'ndeki Can Kardeşler köşesinden kuzeydoğuya bakışı ve ters yönünü gösteriyor. Konum ve tabela referansları Eylül 2025 tarihli. 19. durak bu köşeden başlıyor. Dört bina kenarı OSM verisinden, iki ara tezgâh ve masa düzeni görüntülere göre yaklaşık olarak modellendi. Rota ilk 25 metreyi kapsıyor. Kıyafet çeşitleri kiyafet.js, cepheler sokak1690.js dosyasında. Yerleşik ImageGen üretim metinleri models/macera/1690-uretim.txt içinde.

## M. Kemalpaşa Camii ve 1722 Sokak

Kaynak olarak models/yuklenenler/carsi_camii.mp4 içindeki Eylül 2025 tarihli Google Street View kaydı kullanıldı. 00:00–00:09 arasında Efes ve Mira Diamond köşeleri, 00:11–00:18 arasında kuyumcular ve kafeler, 00:19–00:25 arasında ise cami, saçak, bayrak, çiçeklik ve şemsiyeler görülüyor.

carsi-rota.js dosyasındaki efes, kuyumcular ve cami kamera noktaları videodaki koordinatlara dayanıyor. cami-plan.js oyunda 1722 Sokak bağlantısını ekliyor ve sokağa bakan cephelerle cami tabanını görüntüye göre yaklaşık olarak düzeltiyor. Ham OSM veri dosyası korunuyor. Bina yükseklikleri, kısmen görünen minareler, arka cephe ve mobilyalar temsili. Model dış mekânla sınırlı. 20. duraktaki sabit görselin üretim metni models/macera/cami-uretim.txt içinde.

## Ankara İlkokulu ve Ulvi Başman Sokağı

models/yuklenenler/ankarailkokulu.mp4 kaydında 00:11–00:14 aralığında okulun sokağa bakan yan kanadı ve çay masaları, 00:21–00:26 aralığında mavi tabela, kapı, yeşil çit ve avludaki bayraklı cephe seçiliyor. 00:27–00:43 aralığında karşıdaki Kazan Köfte ve Mesut İletişim, motosiklet, çantacılar ve Peynir Diyarı, sonraki bölümde Migros çevresi görülüyor.

[Ulvi Başman Sokak kamera noktası](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=38.4555524,27.1171132&heading=235.13) oyundaki 13. durağın konumudur. Kapı ve bina ayrı modellenmiştir. ulvi-plan.js içindeki L planı özgün OSM sınırını korur. Kapı mesafesi, cephe ayrıntıları, avlu çizgileri ve bahçenin videoda görülmeyen kısımları temsilidir. Bina içine girilmez. Fotoğraf sahnesinin üretim metni models/macera/ankara-uretim.txt dosyasındadır.

### Alaybey İZBAN ve Migros arkası

- Kullanıcı kaydı `models/yuklenenler/alaybeymetro1.mp4` (Street View, Eylül 2025). 00:00–00:08 arası 1690/1 kavşağı ve manavlar, 00:12–00:16 arası çay bahçesi ve Çıtırım Döner, 00:17–00:29 arası kepenk ve 1671 Sokak. 21. durağın kamera konumu 38.4601407, 27.1206428.
- OSM 380488823 ve 384522135 yapı izleri istasyon ve havalandırma modelinin temelidir. 1269147929 ve 1269147930 numaralı yer altı peronları yüzeyden çıkarıldı. [İZBAN istasyonları](https://www.izban.com.tr/Sayfalar/Single.aspx?MenuId=17)
- Kadraj dışında kalan istasyon saçağı, turnikeler, otoparkın Migros tarafı ve cephe ayrıntıları yaklaşık olarak modellendi. Fotoğraflı macera sahnesi 00:15 görüntüsünden üretilmiş temsili bir görseldir.

### Alsancak

Kaynak, kullanıcının Alsancak klasöründeki Kayıt 2026-12-13 144941.mp4 videosudur.
00:00–00:12 iskele, çim parterler, Atatürk Caddesi ve Brew Mood köşesi.
00:12–00:43 Enver Dündar Başar Sokak, Cumhuriyet Bulvarı, taş kilise ve mobil team.
00:43–01:49 Kıbrıs Şehitleri Caddesi, Teyzem Börek, Tekno Pluss, LC Waikiki, Ora, mion ve Özsüt.
Kıyı ve yol ölçüleri oynanış için sıkıştırılmıştır. Bina cepheleri, tabelası
okunamayan dükkânlar ve vitrinler temsilîdir. İZBAN’daki deniz manzarası ve
iskeleye doğrudan varış oyun için tasarlanmıştır. Video çalışma anında okunmaz.

### Muzaffer İzgü Sokak

Kullanıcının bar1.jpg–bar6.jpg görüntüleri (Eylül 2025). bar1 ve bar2 ile
Karataş karşısındaki giriş, bar3 ve bar4 ile tenteler, merdiven ve ahşap masa
dizilimi, bar5 ve bar6 ile Duvar çevresindeki kasalar ve kara tahtalar modellendi.
Sokak ölçüleri, okunamayan tabelalar ve akşam kalabalığı temsilîdir.
Bar cepheleri için ImageGen ile dört temsili doku üretildi (models/assets/izgu-barlar.jpg).
Özgün enstrümantal döngü tools/izgu-rock.py ile üretildi (models/assets/izgu-rock.mp3).
Oyun sadece bu iki hazır dosyayı kullanır.
