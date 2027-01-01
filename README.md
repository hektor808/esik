# EŞİK — kırkıncı gece

Three.js ile yapılmış, 12–18 dakikalık, birinci şahıs bir korku hikâyesi. 1987 kışı, İstanbul. Karın altında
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

İlerleme her zilde kaydedilir. Oyun bir kez bitince ana menüde zil seçme açılır.
Görüntü ağır gelirse: Ayarlar → Görüntü → Düşük.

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

| Klasör | İçinde ne var |
|---|---|
| `game/src/story` | Bölümler, replikler, iki son |
| `game/src/engine` | Yürüyüş, girdi, merdiven otomatiği, "o", gölgeler |
| `game/src/render` | Yüzey gölgelendiricisi, ışık haritaları, görüntü sonrası işlemler |
| `game/src/world` | Apartmanın tamamı; kodla kurulan geometri |
| `game/src/audio` | Yönlü ses, mekân yankıları, ses düzeyleri |
| `tools` | Işık pişirici, doku, ses ve kumaş üreticileri, testler (oyunu çalıştırmak için gerekmez) |
| `TASARIM.md` | Hikâye ve tasarım notları. **Oyunu bitirmeden okumayın.** |

Geometriyi değiştirirseniz o modülün ışığını `tools/bake/bake.sh` ile yeniden pişirmeniz gerekir.

## Lisanslar

Three.js 0.187 (MIT), Jost ve Spectral yazı karakterleri (OFL), Piper'ın Fahrettin ve Fettah sesleri (CC0).
Geri kalan her şey (model, doku, ışık, efekt, müzik, metin) bu oyun için üretildi.
