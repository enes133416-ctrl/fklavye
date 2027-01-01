# F Klavye — On Parmak Türkçe F Klavye Öğrenme Oyunu

Tarayıcıda çalışan, sunucusuz bir on parmak **Türkçe F klavye** öğrenme oyunu. Windows'ta Q klavye kullanıyor olsan bile fiziksel tuşları F düzenine çevirerek ("Sanal F") öğrenmeye hemen başlayabilirsin.

- Vite + TypeScript, çerçevesiz (vanilla DOM), arka uç yok
- Tüm ilerleme tarayıcıda (`localStorage`) saklanır; Ayarlar'dan JSON olarak dışa/içe aktarılabilir
- Sesler Web Audio ile sentezlenir (ses dosyası yok)
- Hedef: Windows'ta Chrome/Edge, 1920×1080 masaüstü (mobil desteklenmez)

## Çalıştırma

Node.js 20+ gerekir (CI'da 22 kullanılır).

```bash
npm install
```

```bash
npm run dev        # geliştirme sunucusu → http://localhost:5173/
```

```bash
npm test           # Vitest birim testleri (öğrenme motoru, klavye eşlemesi, kayıt, oyun mantığı)
```

```bash
npm run build      # tsc tip kontrolü + üretim derlemesi → dist/
```

```bash
npm run preview    # derlenmiş sürüm → http://localhost:4173/fklavye/
```

## F Klavye Usta (`/usta/`)

Aynı depoda, ilk siteden bağımsız ikinci site: geliştirmede `http://localhost:5173/usta/`, yayında `https://<kullanıcı>.github.io/fklavye/usta/`.

- 15 ders. Tuş öğreten her ders 3–6 yeni tuş, her ders 2 yeni kelime ekler; tüm harfler 7 derste biter.
- Shift, Backspace, Tab, Caps Lock, Enter ve Ctrl kısayolları derslerin içindedir.
- Akış: Tanışma → Kelimeler → Sınav. Sınav için hız, doğruluk **ve** yeni tuşların her biri hedefe ulaşmalıdır; eksik kalırsa o tuşlara özel Onarım turu gelir ve sınav yinelenir. Sonraki ders o zamana kadar kilitlidir.
- Hedefi erken tutturan kelime turundan doğrudan geçer; bilen kişi doğrudan sınava girebilir.
- İlerleme, yarım kalan tur dahil `fklavye-usta:v1` anahtarında saklanır (ilk sitenin kaydından ayrı).

Kod `usta/src/` altındadır: `curriculum.ts` (dersler ve hedefler), `textgen.ts`, `core.ts`, `engine.ts` (kilit ve akış), `store.ts`, `view.ts`, `main.ts`. Klavye düzeni, kelime listesi ve ekran klavyesi `src/` ile ortaktır.

## Yayınlama (GitHub Pages)

`.github/workflows/deploy.yml`, `main` dalına her push'ta testleri çalıştırır, derler ve GitHub Pages'e yayınlar.

1. Depo ayarlarında **Settings → Pages → Build and deployment → Source** değerini **GitHub Actions** yap (bir kez).
2. `main`'e push et (veya Actions sekmesinden iş akışını elle çalıştır).
3. Site `https://<kullanıcı>.github.io/fklavye/` adresinde yayınlanır.

Depo adı farklıysa `vite.config.ts` içindeki `base: '/fklavye/'` değerini `/<depo-adı>/` yap.

## Proje yapısı

```
src/
  layout/   F düzeni tablosu, parmak atamaları, Q/US eşlemeleri, düzen algılama, giriş çözümleme
  engine/   istatistik (EMA, tepki süreleri), ustalık, açılma sırası, %85 zorluk, SRS, yorgunluk,
            metin üretici, yazma çekirdeği (TypingCore)
  games/    seans akışı, oyun modları (zen, rain, race, hunt, rhythm, boss, story), ipuçları, geri bildirim
  stats/    kayıt biçimi, localStorage deposu, XP/rozet/görevler
  ui/       DOM yardımcıları, ekran klavyesi, eller, metin satırı, grafikler (kendi SVG'miz), ekranlar
  data/     ~3200 Türkçe kelime, atasözleri, cümleler, ekler, sık bigram/trigramlar, ergonomi ipuçları
tests/      Vitest testleri
```

## Öğrenme sisteminin mantığı

### Sanal F / Gerçek F
- **Sanal F** (varsayılan): tuşun fiziksel yeri (`event.code`) F karşılığına çevrilir. Windows'ta Q açık olsa bile parmakların doğru F hareketini öğrenir.
- **Gerçek F**: Windows'ta "Türkçe F" açıkken üretilen karakter (`event.key`) kullanılır.
- **Otomatik**: Son 8 bilgilendirici tuş basışından Windows düzeni (F / Q / US) tahmin edilir; F algılanırsa Gerçek F'ye, değilse Sanal F'ye geçilir. Üst çubukta mod göstergesi vardır.
- Ayarlarda elle **Gerçek F** seçilse bile, Windows'ta F düzeni algılanmadıkça Sanal F kullanılır (aynı fiziksel tuşlar zaten doğru harfe çevrilir). Böylece Windows'ta düzen Q'ya dönerse tuşlar "kabul edilmiyor" durumuna düşmez; bir kez uyarı gösterilir.
- Türkçe büyük/küçük harf `tr-TR` ile yapılır (i→İ, ı→I). Ctrl/Alt kombinasyonlarına dokunulmaz; Backspace, Tab, `'`, `/` gibi tarayıcı kısayolları oyun sırasında engellenir.
- İlk açılışta kalibrasyon ekranı ISO/ANSI klavyeyi belirler (ANSI'de `<` tuşu yoktur, uyarı gösterilir).

### Tuşların kademeli açılması
Başlangıçta ana sıradan 4 harf açıktır: **A K E M**. Sonraki sıra Türkçe harf sıklığına göre gruplanmıştır:

| Birim | Tuşlar |
|---|---|
| Ana sıra: ilk adım | a k e m |
| Ana sıra: tamamı | i l u y |
| Uzanmalar | t ü ı n |
| Üst sıra | r d o s |
| | z b ş h |
| Orta sıklık | g ç c v |
| Nadir harfler | ö p f ğ |
| Noktalama ve büyük harf | j . , ⇧ |
| Yabancı harfler | q w x |
| Rakamlar 1–5 | 1 2 3 4 5 |
| Rakamlar 6–0 | 6 7 8 9 0 |
| Enter ve Caps Lock | ↵ ⇪ |
| Soru, ünlem, kesme | ? ! ' - |
| Tırnak, parantez, iki nokta | " ( ) : ; |
| Matematik ve semboller | + = / * % & _ $ ^ |
| Ctrl kısayolları | Ctrl+C, V, X, A, Y, S, F, B, İ, U, P (Gerçek F'de Z de) |

Harfler bitince metne kademeli olarak sayılar, satır sonları (Enter), tamamı büyük kelimeler (Caps Lock), noktalama/semboller, doğru sonuçlu küçük işlemler (`12+4=16`) ve `Ctrl+C` gibi kısayol işaretleri karışır. Kısayol işaretinde Ctrl'yi basılı tutup harfe basılır; tarayıcının kendi kısayolu (ör. Ctrl+S kaydet) oyun sırasında engellenir. Tarayıcının hiçbir sayfaya engelletmediği Ctrl+W/T/N'ye denk gelen harfler (F'de G, O, Z; Gerçek F'de W, T, N) bilerek kullanılmaz; Ctrl+Z, Sanal F'de Q'daki Ctrl+N'ye denk geldiği için yalnız Gerçek F'de çalışılır.

Yeni tuş açılması için açık tuşlarda ortalama **≥%92 doğruluk**, **hedef hızın ≥%70'i** (varsayılan hedef 25 DBK), her tuşta en az 15 örnek ve hiçbir tuşun %82'nin altında olmaması gerekir. Yeni tuş 20–30 saniyelik bir **tanışma turu** ile tanıtılır (tuş + parmak vurgulu, tam ipucu). Yol haritasından tuşlar elle de açılabilir; otomatik açılma Ayarlar'dan kapatılabilir.

### Tuş, parmak ve n-gram istatistikleri
Her tuş, parmak, bigram ve trigram için: doğruluk (üstel hareketli ortalama), tepki süresi medyanı ve p90'ı, son görülme zamanı, Q hayaleti sayacı tutulur.
**Ustalık** (0–1) = (0,6 × doğruluk puanı + 0,4 × hız puanı) × güven (örnek sayısıyla artar).

### %85 kuralı (uyarlanabilir zorluk)
Zorluk 0–1 arası tek bir seviyedir; kelime uzunluğu, zayıf tuş payı (en fazla %40) ve tempo bundan türetilir.
- Tur doğruluğu ≥%95 ve yavaşlama yoksa zorluk artar.
- %85'in altı veya belirgin yavaşlama → zorluk **sessizce** düşer (kullanıcıya "zorlandın" denmez).
- Arada, son 10 turun başarı oranı %85–92 bandında tutulur.

### Zayıf tuş ağırlıklandırma ve metin üretici
Metin önce **gerçek Türkçe kelimelerden** seçilir (yalnızca açık harflerle yazılabilenler), zayıf tuş/bigramları içeren kelimeler ağırlıklı seçilir; ama metnin en az %60'ı rahat, bilinen içeriktir. Yeterli gerçek kelime yoksa Türkçe ünlü uyumuna uyan **telaffuz edilebilir sözde kelimeler** üretilir. "aaaa", "akakak" gibi monoton diziler ve art arda aynı kelime yasaktır.

### Q hayaleti 👻
F'de hedef harfi yazmak yerine, o harfin **Q klavyedeki yerine** basılırsa bu bir "Q hayaleti" sayılır (ör. hedef `m`, basılan fiziksel tuş Q'daki M). Ceza veya hata sesi yoktur; ekran klavyesinde basılan tuştan küçük bir 👻 uçar ve doğru tuş parlar. Hayaletler tuş bazında sayılır, istatistik sayfasında "Q söndürme" grafiğinde azalışı gösterilir ve en çok hayaleti olan tuşlar **Hayalet Avı** moduna beslenir.

### Aralıklı tekrar (SRS)
Her tuş için SM-2 benzeri bir tekrar çizelgesi (saat cinsinden: 2 sa → 6 sa → 1 gün → ×kolaylık) tutulur. Vakti gelen veya ustalığı düşen tuşlar seans başındaki **ısınmaya** eklenir.

### Yorgunluk algılama
Son 60 saniyenin ikinci yarısında hata oranı belirgin artar (≥+4 puan ve ≥%7) ve tepki süresi %12+ uzarsa, ya da 12 dakikadan uzun kesintisiz çalışılırsa **mola ekranı** (esneme animasyonu + geri sayım) önerilir. İki öneri arasında en az 4 dakika vardır.

### Seans yapısı (8–12 dakika)
1. **Isınma** (1 dk): tekrar vakti gelen tuşlar, kolay metin
2. **Ana blok** (3,5 dk): yeni tuş tanışması + zayıf tuş ağırlıklı alıştırma
3. **Oyun** (2,5 dk): Ayarlar'da açık olan modlar arasında dönüşümlü
4. **Kapanış** (1 dk): her zaman kolay, başarıyla biten metin

Kısa ve sık seanslar (günde 2–3 kez) tek uzun seanstan daha etkilidir: öğrenme dinlenme sırasında pekişir. Süreler Ayarlar'dan değiştirilebilir.

### İpucu soldurma
Ortalama ustalık arttıkça ekran klavyesi kademeli olarak sadeleşir: önce parmak renkleri solar (≥0,50), sonra harfler gizlenir (≥0,68), sonunda klavye saklanır (≥0,85). Bir tuşta ~2 saniye duraksanırsa ipucu geri gelir.

### Ölçütler
Başlangıçta **doğruluk** ve **ritim düzenliliği** büyük, hız (DBK — dakikada brüt kelime, 5 karakter = 1 kelime) küçük gösterilir. "Hatada dur" (varsayılan) modunda yanlış tuşta ilerlenmez; "Akıcı" modda hatalar kırmızı altı çizili kalır.

## Bölümler (serbest dersler)

Ana sayfadaki **📚 Bölümler** (kısayol `9`) ilerlemeden bağımsız, istediğin yerden başlayabileceğin derslerdir. Kilitli tuşlar da burada çalışılabilir; sonuçlar istatistiklere eklenir. Her tur 2 dakikadır, `Esc` ile bitirilir.

- **Satırlar**: orta sıra, üst sıra, alt sıra (ayrı ayrı), orta+üst, orta+alt, tüm harfler
- **Eller**: sol el, sağ el (F'de tüm sesliler sol elde olduğundan sağ el bölümü A, E, İ ile birlikte çalışır)
- **Harf dışı tuşlar**: rakamlar, büyük harf (Shift), Caps Lock, Enter, noktalama, sayılar ve işlemler, Ctrl kısayolları, hepsi bir arada

Tek satırın harfleriyle yeterince gerçek kelime yoksa (ör. üst sırada yalnız I ve O sesli) telaffuz edilebilir sözde kelimeler kullanılır.

## Oyun modları

| Mod | Açıklama |
|---|---|
| Akış (Zen) | Süresiz, sakin yazma; skor yok |
| Kelime Yağmuru | Düşen kelimeler yere değmeden yazılır |
| Hayalet Yarışı | Kendi en iyi turunun hayaletine karşı yarış |
| Hayalet Avı | En çok Q hayaleti olan tuşlara odaklı av |
| Ritim | Metronoma göre düzenli vuruş; tempo başarıyla ayarlanır |
| Boss Savaşı | Bir birimi bitirince o birimin tüm tuşlarıyla sınav; kazanınca yeni tuş + vurgu rengi |
| Hikâye / Cümle | Tüm harfler açılınca atasözleri, cümleler ve kendi metnin |
| Günlük Görev | Güne özel 3 görev (aynı gün herkes için aynı tohum) |

Tüm modlar yalnızca açık tuşları kullanır; turlar 1–4 dakikadır.

## İlerleme

XP (doğru vuruş + tur bonusu), seviye (seviye *l* için toplam 50·l·(l−1) XP), günlük seri, 20 rozet, istatistik sayfası (tuş ısı haritası, parmak doğruluk/hız, seans bazında DBK ve doğruluk, Q söndürme, en zayıf 10 bigram) ve beceri ağacı biçiminde yol haritası.

## Klavye kontrolü
- **Enter**: başlat / devam
- **Esc**: duraklat / geri
- **1–8**: ana sayfada mod seçimi, **9**: Bölümler
- **Ok tuşları + Enter**: menülerde gezinme

## Tasarım varsayımları (belirsiz noktalarda seçilen varsayılanlar)

- Açılma sırası katı sıra-sıra değil, **Türkçe harf sıklığı** önceliklidir (ör. `t ü ı n`, `r d o s`'tan önce gelir); birimler 4'er tuştur.
- Büyük harf (Shift) noktalama ile birlikte geç açılır; o zamana kadar metinler küçük harftir.
- `q w x` en sona bırakılmıştır (Türkçede nadir).
- Başarı eşiği: tur doğruluğu ≥%90. Açılma eşiği %92 doğruluk + hedef hızın %70'i.
- Hedef hız varsayılanı 25 DBK, ritim modu başlangıcı 60 BPM (40–220 arası).
- Seans süreleri: 1 + 3,5 + 2,5 + 1 = 8 dakika (8–12 dk önerisinin alt sınırı).
- Oyun fazında her tur en az 30 saniyedir.
- Kalibrasyonda ISO tuşu (`<`) bulunamazsa ANSI varsayılır ve ekran klavyesi ANSI çizilir. `<` alıştırma metinlerinde hiç kullanılmaz.
- Q hayaleti her iki modda da basılan tuşun **fiziksel konumu** (`event.code`) hedef harfin Q'daki konumuyla karşılaştırılarak algılanır.
- Renk körü dostu palet Okabe–Ito renklerini kullanır.
- Vurgu renkleri her Boss zaferiyle bir yenisi açılacak şekilde sıralanmıştır.

## Windows'a Türkçe F ekleme
Uygulama içinde **Ayarlar → Windows'a F klavye ekleme rehberi** ekranında adım adım anlatılır. Kısaca: Ayarlar → Zaman ve dil → Dil ve bölge → Türkçe → Dil seçenekleri → Klavye ekle → **Türkçe F**; geçiş için `Win + Boşluk`.
