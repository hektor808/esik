# EŞİK — kırkıncı gece

![Karanlık bir sahanlıkta EŞİK yazısı; I harfinin noktası, yanan merdiven düğmesi](game/kapak.jpg)

Three.js ile yapılmış, 15–20 dakikalık, birinci şahıs bir korku hikâyesi. 1987 kışı, İstanbul. Karın altında
kalmış bir apartmanda kapıcının zili çalar. Zil çalınca çıkılır. Beş zil, bir sonsuz merdiven, iki son.

## Oynamak

**Tarayıcıda oynayın: https://hektor808.github.io/esik/** Kulaklık önerilir.

İnternetsiz oynamak için `esik-tek-dosya.html` dosyasını indirip çift tıklayın; kurulum ya da sunucu gerekmez.

| | Klavye ve fare | Oyun kolu | Dokunmatik |
|---|---|---|---|
| Yürü | W A S D | sol çubuk | sol yarıda sürükle |
| Bak | fare | sağ çubuk | sağ yarıda sürükle |
| Kullan | E ya da sol tık (bazı işlerde basılı tut) | A ya da sağ tetik | sağ alttaki daire |
| Hızlı yürü | Shift | B ya da sol tetik | parmağını daha uzağa sürükle |
| Görevi göster | Tab ya da Q | | |
| Menü | Esc ya da P | Start | sağ üstteki iki çizgi |

F klavyede yürüme tuşları aynı yerdedir (G U İ E); ekrandaki harfler klavyenize uyar. Bir dakika boyunca
ilerlemezseniz görev kendiliğinden yeniden görünür.

İlerleme her zilde kaydedilir. Oyun bir kez bitince ana menüde zil seçme açılır.

Kâğıtlara, deftere, takvime yaklaşıp **Kullan** ile yakından bakabilirsiniz; yürümeye davranınca bakış geri çekilir.
Hiçbiri zorunlu değildir, hepsi bir şey söyler.

Ayarlar:

* **Parlaklık** çubuğunun altında üç çift ayakkabı vardır: soldaki görünmeli, sağdaki kaybolmalı.
* **Görüntü** ağır gelirse Düşük'e alın. Otomatik, açılışta ekran kartını tartar, kare hızına göre
  çözünürlüğü kendi ayarlar. Seçeneğin altında o anki çözünürlük ve kare hızı yazar.
* **Yakalanma** kapatılırsa merdivendeki karşılaşma sizi başa döndürmez: yolunda durursanız bekler, sonra kenara itip geçer.
* **Ses betimleme** konuşma dışındaki sesleri de yazar ve yönünü söyler: *topuk sesi, solda*.
* **Alt yazı** boyu, **baş sallanması**, **titreşim** (telefon ve oyun kolu) ve **ters dikey bakış** ayrı ayrı seçilir.

Telefonda ana ekrana eklerseniz tam ekran açılır.

## Geliştirmek

```bash
npm start
```

`http://localhost:8123` adresinde `game/` klasörünü açar; derleme adımı yoktur, dosyalar doğrudan çalışır.
`main` dalına gönderilen her oyun değişikliği siteye kendiliğinden yayınlanır (`.github/workflows/pages.yml`).

Tek dosyalık sürümü yeniden üretmek için:

```bash
npm install && npm run offline
```

Oyunu baştan sona, iki sonuyla birlikte kendi kendine oynatan test (Playwright gerekir). `npm start` açıkken:

```bash
node tools/test/daemon.cjs
```

```bash
node tools/test/oynat.mjs a full
```

Öteki denemeler de aynı yoldan çalışır; her biri `tools/test/sahneler/` içinde bir dosyadır. En çok işe yarayanlar:

| Sahne | Ne yapar |
|---|---|
| `full` | Oyunu baştan sona, iki sonuyla oynar |
| `maymun` | Dalgın oyuncu: hedeften sapar, olmadık yerde olmadık şeye basar. Takılma, duvardan geçme, kilitlenme arar |
| `sayi` | Bütün katlarda yüzlerce bakışta bozuk piksel arar |
| `catlak` | Arka planı yeşile boyar: yüzeylerin arasında kalan delikler, kılcal çizgiler ortaya çıkar |
| `sizma` | Kapalı kapının öte yanını gizler; görüntü değişiyorsa duvar sızdırıyordur |
| `nokta` | Çevresinden kat kat parlak, yalıtılmış noktaları sayar |
| `ui` | Menüler, ayarlar, alt yazılar |
| `bakis` | Yakından bakılan her şeyin kadrajı ve sözü |
| `acilis`, `hatirlat`, `kolay` | Açılış planları ve geçilmesi; takılan oyuncuya hatırlatma; yakalanma kapalıyken karşılaşma |
| `tuzak` | Okuyarak bulunmuş hatalar: çift basışta kilitlenme, silinen kayıt, görünmeyen ayakkabılar. Geri gelmesinler |
| `ses`, `muzik` | Ses dosyalarında gecikme, çıt, kırpma, döngü eki; uzun müziklerin zamanında açılıp bırakılması |
| `tempo` | İnsan hızında oynar, bölüm bölüm olay çizelgesi ve en uzun sessizlikleri çıkarır |
| `komsu` | Komşuların sözsüz olayları: kilitlenen kapı, kapanan televizyon, yanıp sönen ışık |
| `hiz` | Yürüyüş, onun adımları, otomatik ve kapı 15'ten 240 kareye aynı mı sürüyor |
| `prova` | Açılışta bütün gölgelendiriciler, varlıklar inerken derlenmiş mi |
| `c1` … `c5`, `flat`, `good`, `bad`, `cuma` | Bölüm bölüm ekran görüntüsü (`tools/test/cikti/`) |

Başka kare hızında oynatmak için `ADIM=144 node tools/test/oynat.mjs a full`.

Aynı sahneler Firefox'ta ve WebKit'te (Safari'nin motoru) de oynatılabilir; `geckodriver` ya da WebKitGTK'nin
`WebKitWebDriver`'ı gerekir:

```bash
node tools/test/daemon_wd.mjs firefox
```

```bash
KAPI=8134 node tools/test/oynat.mjs a full
```

Sahne dışı denemeler:

| Komut | Ne yapar |
|---|---|
| `node tools/test/girdi.cjs` ve `… girdi.cjs mob` | Gerçek fare, klavye ve dokunma olaylarıyla oynar |
| `KAPI=8134 node tools/test/girdi_wd.mjs` | Aynısı, öteki tarayıcılarda |
| `node tools/test/zor.cjs` | Ses aygıtı, depolama ya da imleç kilidi olmayan, F klavyeli, ekran kartı zayıf tarayıcılar |
| `node tools/test/kol.cjs` | Oyun koluyla menü, yürüyüş, bakış, kullanma, ayarlar |
| `node tools/test/kesinti.cjs` | Ekran kartı kopması, pencere boyu ve yön değişimi, gizlenen sekme, inmeyen dosya |
| `node tools/test/sizinti.cjs` | Bölümleri defalarca oynatıp bellek artışı arar |
| `node tools/test/sicrama.cjs` | Bütün katlarda beliren, kaybolan, titreyen bir şey arar (yaklaşık on beş dakika) |
| `node tools/test/olcek.mjs` | Otomatik çözünürlüğü on ekran ve kart modelinde dener (tarayıcı gerekmez) |

| Klasör | İçinde ne var |
|---|---|
| `game/src/story` | Bölümler, replikler, yakından bakılan şeyler, iki son |
| `game/src/engine` | Yürüyüş, girdi, eller, merdiven otomatiği, "o", gölgeler |
| `game/src/render` | Yüzey gölgelendiricisi, ışık haritaları, ışık huzmesi, görüntü sonrası işlemler |
| `game/src/world` | Apartmanın tamamı; kodla kurulan geometri |
| `game/src/audio` | Yönlü ses, mekân yankıları, ses düzeyleri |
| `tools` | Işık pişirici; el, ayakkabı, kumaş, doku ve ses üreticileri; testler (oyunu çalıştırmak için gerekmez) |
| `TASARIM.md` | Hikâye ve tasarım notları. **Oyunu bitirmeden okumayın.** |

Geometriyi değiştirirseniz o modülün ışığını `tools/bake/bake.sh` ile yeniden pişirmeniz gerekir.
`node tools/test/pismis.mjs` hangi modülün pişmiş ışığı geometriyle uyuşmuyor, söyler.
Bir modülün geometrisi aynı kalıp ışığı değişebilir: `T4S`, dördüncü katın cuma günkü hâlidir; dokuz numaranın açık kapısından ışık alır.

Duvar, zemin ve tavan parçaları birbirinin 1 mm arkasına uzanır, duvarın boşluklu parçaları aynı ızgaradan kesilir. Yeni yüzey eklerken
buna uyun, sonra `catlak` sahnesini çalıştırın. İnce bir parçanın ucunu başka bir cismin içinde başlatmayın: köşesi ışık almaz, parça baştan başa kararır.

Üreticilerin yazdığı `.json` geometri ve köşe ışığı, `node tools/paket.mjs` ile oyunun okuduğu kayıpsız `.bin` paketlere döner.
Saydamlığı olan dokular `tools/tex/ayir.py` ile renk ve saydamlık diye iki dosyaya ayrılır; ekran kartında birleşirler.
Yeni modül eklerseniz `npm run offline` sayfadaki ön yükleme listesini de tazeler.

## Lisanslar

Three.js 0.187 (MIT), Jost ve Spectral yazı karakterleri (OFL), Piper'ın Fahrettin ve Fettah sesleri (CC0).
Tabela ve kâğıtların dokusunda ayrıca Courier Prime, Old Standard, Saira Stencil One, Mansalva, Caveat ve Kalam (OFL) basılıdır.
Geri kalan her şey (model, doku, ışık, efekt, müzik, metin) bu oyun için üretildi.
