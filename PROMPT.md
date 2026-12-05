# F Klavye Öğrenme Oyunu: Claude Code İçin Proje Promptu

> Bu dosyanın tamamını Claude Code'a ver. Rol, hedef, kurallar, teknik detaylar ve adım adım yol haritası burada.

---

## 0. Rol ve hedef

Sen deneyimli bir oyun tasarımcısı ve frontend geliştiricisisin. Öğrenme bilimini de (motor öğrenme, aralıklı tekrar, akış/flow teorisi) iyi biliyorsun.

**Hedef:** Windows'ta, tarayıcıda (Chrome/Edge) çalışan, **Türkçe F klavyeyi on parmak** öğreten bir web oyunu yap. Kullanıcı:

- Hayatı boyunca Q klavye kullanmış, on parmak bilmiyor ve yavaş yazıyor.
- Klasik ders sitelerinde (ör. "uae üüa eua" satırları) belli bir seviyeden sonra sıkılıyor, parmakları yoruluyor, dikkati dağılıyor. Ya yavaşlıyor ya hata yapmaya başlıyor, bazen ikisi birden.
- Q klavyedeki eski tuş yerleri ("Q hayaletleri") parmaklarına karışıyor.

**Ürünün üç temel vaadi:**

1. **Zihinsel yorgunluk sıfıra yakın olsun:** kısa, ritimli, hep "biraz zor ama yapılabilir" seviyede.
2. **Sıkılmak yok:** sürekli değişen mini oyunlar, gerçek Türkçe kelimeler, anlık ödül.
3. **Q alışkanlığı hızla silinsin:** Q kaynaklı hatalar özel olarak tespit edilip hedefli çalıştırılsın.

---

## 1. Teknik kararlar (bunlara uy)

- **Stack:** Vite + TypeScript, framework yok (vanilla DOM) veya istersen Preact. Backend yok; her şey istemci tarafında.
- **Kalıcılık:** `localStorage` (veya IndexedDB). Tüm ilerleme, istatistikler ve ayarlar burada saklanır. JSON olarak dışa/içe aktarma özelliği olsun.
- **Dağıtım:** GitHub Pages. `.github/workflows/deploy.yml` ile `main` dalına her push'ta otomatik build ve deploy yapılsın. `vite.config.ts` içinde doğru `base` yolunu ayarla.
- **Hedef:** 1920×1080 masaüstü, Chrome/Edge (Windows). Mobil desteği gerekmez.
- **Performans:** Tuş basımından ekrana tepki 16 ms'nin altında olsun. Ağır kütüphane kullanma. Sesler için Web Audio API kullan (dosya yerine sentezlenmiş kısa "tık" sesleri de olur).
- **Dil:** Arayüzün tamamı Türkçe olsun.
- **Tema:** Koyu tema varsayılan, açık tema seçeneği olsun. Göz yormayan renkler ve büyük, okunaklı monospace yazı kullan.
- **Kod kalitesi:** Modüler yapı kur (`layout/`, `engine/`, `games/`, `stats/`, `ui/`). Öğrenme motoru ve klavye eşlemesi için Vitest ile birim testi yaz.

---

## 2. Klavye düzeni ve kritik teknik nokta: fiziksel tuş eşlemesi

### 2.1 Türkçe F klavye düzeni (birebir bu olacak)

```
Sayı satırı : +  1  2  3  4  5  6  7  8  9  0  /  -
 (Shift)    : *  !  "  ^  $  %  &  '  (  )  =  ?  _
Üst sıra    : F  G  Ğ  I  O  D  R  N  H  P  Q  W
Temel sıra  : U  İ  E  A  Ü  T  K  M  L  Y  Ş  X
Alt sıra    : <  J  Ö  V  C  Ç  Z  S  B  .  ,
```

Temel sıra parmak yerleşimi: **sol el U İ E A** (serçe, yüzük, orta, işaret), **sağ el K M L Y** (işaret, orta, yüzük, serçe). İşaret parmakları ayrıca Ü (sol) ve T (sağ) tuşlarına bakar. Kabartmalı tuşlar: **A** ve **K**.

### 2.2 `event.code` ile fiziksel eşleme ("Sanal F modu")

Kullanıcı Windows'u F klavyeye geçirmeden de çalışabilsin. Bunun için **`event.key` yerine `event.code`** (fiziksel tuş konumu) kullan ve kendi F tablonla çevir:

| Sıra | `event.code` sırası | F karşılığı |
|---|---|---|
| Üst | KeyQ KeyW KeyE KeyR KeyT KeyY KeyU KeyI KeyO KeyP BracketLeft BracketRight | F G Ğ I O D R N H P Q W |
| Temel | KeyA KeyS KeyD KeyF KeyG KeyH KeyJ KeyK KeyL Semicolon Quote Backslash | U İ E A Ü T K M L Y Ş X |
| Alt | IntlBackslash KeyZ KeyX KeyC KeyV KeyB KeyN KeyM Comma Period Slash | < J Ö V C Ç Z S B . , |

Shift ile büyük harf üret ve Türkçe büyük/küçük harf kurallarına uy: `i→İ`, `ı→I`. Bunun için `toLocaleUpperCase('tr-TR')` kullan.

**İki mod olsun:**

- **Sanal F (varsayılan, başlangıç için):** `event.code` eşlemesi kullanılır, Windows düzeni ne olursa olsun çalışır.
- **Gerçek F:** `event.key` kullanılır. Kullanıcı Windows'ta "Türkçe F" düzenini açtığında bu mod devreye girer. Uygulama ilk basışlarda `event.key` ile `event.code` değerlerini karşılaştırıp işletim sistemi düzenini **otomatik algılasın** ve kullanıcıya hangi modda olduğunu göstersin. Ayarlar sayfasında Windows'a F klavye eklemenin adımlarını anlatan kısa bir rehber de olsun.

**Kalibrasyon ekranı:** İlk açılışta kullanıcıdan birkaç tuşa basmasını iste (ör. "Q'nun solundaki tuşa bas", "Enter'ın solundaki tuşa bas") ve eşlemeyi doğrula. ISO/ANSI farkı ya da eksik `IntlBackslash` tuşu varsa kullanıcıyı uyar ve alternatif sun.

Tarayıcı kısayollarının oyunu bozmaması için oyun alanı odaktayken `preventDefault` kullan: Backspace, Tab, `'` ve `/` tuşlarının hızlı bulma özelliği. Ctrl ve Alt kombinasyonlarına dokunma.

---

## 3. Öğrenme motoru (projenin kalbi)

### 3.1 Takip edilecek veriler

Her tuş, her parmak, her ikili (bigram, ör. "ar", "le", "in") ve her üçlü (trigram, ör. "lar", "ler", "bir") için şunları tut:

- doğruluk (son N deneme, üstel hareketli ortalama)
- tepki süresi (önceki tuştan bu tuşa geçen ms; medyan ve p90)
- son görülme zamanı
- "ustalık puanı" (0–1): doğruluk ve hızın birleşimi
- **Q hayaleti sayacı** (bkz. 3.4)

### 3.2 Tuşların kademeli açılması

- Başlangıçta sadece temel sıradan birkaç tuş açık olsun: **A K E M**, ardından U İ L Y, ardından Ü T. Sonra üst sıra (I O D R N H...), en son alt sıra ve noktalama gelsin. Açılma sırası **Türkçe harf frekansına** göre olsun. F klavye zaten bu mantıkla tasarlandı; yeni gelen harfin hemen gerçek kelimelerde kullanılabilmesine dikkat et.
- Yeni tuş, açık tuşların ortalama ustalığı eşiği geçince açılsın (ör. %92 doğruluk ve hedef hızın %70'i). Kullanıcı isterse manuel de açabilsin.
- Yeni tuş açılınca 20–30 saniyelik bir **"tanışma"** anı olsun: ekran klavyesinde tuş ve hangi parmakla basılacağı parlasın, sonra bol tekrarlı ama gerçek kelimeli bir mini tur gelsin.

### 3.3 Uyarlanabilir zorluk: "%85 kuralı"

- Hedef: kullanıcı turların **yaklaşık %85–92'sinde başarılı** olsun. Bu aralık hem en hızlı öğrenmeyi hem de akış hissini sağlar.
- Doğruluk %95'in üstündeyse zorluğu artır: daha uzun kelimeler, zayıf tuşlar, daha hızlı tempo.
- Doğruluk %85'in altına düşerse veya tepki süresi artmaya başlarsa zorluğu **sessizce düşür**: daha kısa kelimeler, güçlü tuşlarla karışık, daha yavaş tempo. Kullanıcıya "başarısız oldun" hissi verme.
- Metin üretirken **zayıf tuş/bigramları ağırlıklandır**, ama metnin en az %60'ı rahat tuşlardan oluşsun. Böylece akış bozulmaz.

### 3.4 Q hayaleti tespiti (Q alışkanlığını silen özel sistem)

- Her yanlış basışta kontrol et: **basılan fiziksel tuş, hedef harfin Q klavyedeki yeri mi?** (Ör. hedef "a", kullanıcı fiziksel `KeyA`'ya bastı. Bu, Q alışkanlığı.) Bu hataları "Q hayaleti" olarak ayrıca say.
- Hayalet hatası olunca ekran klavyesinde kısa bir animasyon göster: eski Q yerinde soluk bir 👻, doğru F yerinde parlayan tuş. **Ses veya ceza olmasın**, sadece bilgi versin.
- En çok hayalet çıkan harfler için "Hayalet Avı" mini oyunu otomatik önerilsin (bkz. 4).
- İstatistik ekranında "Q alışkanlığı söndürme" grafiği olsun: hayalet oranının zamanla düşüşü.

### 3.5 Aralıklı tekrar

- Her tuş/bigram için basit bir SM-2 benzeri zamanlama tut. Unutulmaya yüz tutan tuşlar (uzun süredir görülmeyen veya ustalığı düşen) günlük ısınma turuna otomatik eklensin.

### 3.6 Yorgunluk algılama ve mola

- Son 30–60 saniyede **hata oranı artıyor ve tepki süresi uzuyorsa** bu yorgunluk sinyalidir. Nazikçe mola öner: "Harika gidiyorsun, 30 saniye parmaklarını gevşet 🙌". Mola ekranında kısa bir el/parmak esnetme animasyonu ve geri sayım olsun.
- Varsayılan seans yapısı şöyle olsun (ayarlanabilir):
  - **Isınma** (1 dk): kolay tekrar
  - **Ana blok** (3–4 dk): yeni/zayıf tuşlar
  - **Oyun** (2–3 dk): eğlenceli mod
  - **Kapanış** (1 dk): kolay ve başarılı biten bir tur. Seans her zaman iyi bir hisle bitsin.
- Toplam **8–12 dakikalık mikro seanslar** önerilsin. Günde 2–3 seans, uzun tek seanstan iyidir. Bunu kullanıcıya açıkla.

### 3.7 Önce doğruluk, sonra hız

- İlk aşamalarda hız (DBK) göstergesi küçük, doğruluk ve **ritim düzenliliği** büyük gösterilsin.
- **Metronom/ritim modu:** sabit tempoda (ör. 60 → 80 → 100 vuruş/dk) her vuruşta bir tuş. Telaşla yazmayı ve takılmayı önler. Tempo, kullanıcının ustalığına göre otomatik artsın.
- "Hatada dur" (yanlış tuşta ilerleme yok) ve "akıcı" (hata işaretlenir ama devam edilir) modları olsun. Başlangıçta "hatada dur" varsayılan olsun.

---

## 4. Oyun modları (sıkılmayı önleyen çeşitlilik)

Tüm modlar **sadece açık tuşlardan** içerik üretsin. Mod seçimi kullanıcıya bırakılabilir ama varsayılan akışta motor otomatik olarak dönüşümlü sunsun.

1. **Akış (Zen) Modu:** Süre yok, skor yok. Gerçek Türkçe kelimeler yumuşak biçimde akar, her doğru kelimede hafif bir ses ve renk dalgası olur. Yorgunken "dinlenerek pratik" yapmak için.
2. **Kelime Yağmuru:** Yukarıdan kelimeler düşer, yere değmeden yaz. Hız, motorun önerdiği zorluğa göre ayarlanır. Kombo çarpanı ve can sistemi olsun. Zayıf tuş içeren kelimeler farklı renkte olsun ve ekstra puan versin.
3. **Hayalet Yarışı:** Kendi en iyi turunun "hayaletine" karşı yarış (yarış çizgisi veya iki imleç). Başkasıyla değil, **kendinle** yarış. Bu, motivasyonu korur ve kıyas stresini yok eder.
4. **Hayalet Avı (Q söndürme):** En çok Q hatası yapılan harflerin yoğun olduğu kısa, hızlı turlar. Her doğru basışta ekrandaki bir 👻 patlasın.
5. **Ritim Modu:** Metronom eşliğinde, tempo yavaş yavaş artar. Notalar gibi akan harfler olsun (genel ritim oyunu mekaniği, belirli bir oyunun kopyası değil).
6. **Boss Savaşı:** Her ünitenin sonunda, o ünitedeki tuşların en zor kombinasyonlarından oluşan bir "boss" metni. Doğru vuruşlar boss'un canını azaltır. Kazanınca yeni tuş/tema/rozet açılır.
7. **Hikâye/Cümle Modu:** Açık tuşlara uygun atasözleri, kısa cümleler ve deyimler. Tüm harfler açılınca kullanıcının kendi yapıştırdığı metin (şarkı sözü, makale vb.) de kullanılabilsin.
8. **Günlük Görev:** Her gün 3 küçük görev (ör. "Ş tuşunda %95 doğruluk", "Hayalet Avı'nı 1 kez bitir", "5 dk Akış Modu").

Her mod 1–4 dakikalık olsun. Uzun ve monoton tur olmasın.

---

## 5. İçerik: gerçek Türkçe kelimeler

- `src/data/words-tr.ts` içine **en sık kullanılan ~3000 Türkçe kelimeyi** gömülü liste olarak koy (internete bağlı olmadan çalışsın). Kelimeler küçük harfle ve Türkçe karakterlerle doğru yazılsın.
- Ayrıca sık Türkçe **ekler, bigram ve trigramlar** (lar/ler, ın/in/un/ün, da/de, bir, ve, için...) ve kısa atasözü/cümle listesi ekle.
- Metin üretici şu sırayla çalışsın:
  1. Sadece açık tuşlardan oluşan gerçek kelimeleri filtrele.
  2. Zayıf tuş/bigram ağırlığıyla örnekle.
  3. Yeterli kelime yoksa (ilk aşamalarda) **telaffuz edilebilir sözde kelimeler** üret (ünlü-ünsüz düzenine uyan, ör. "makel", "ekim"). Asla "üüa eua" gibi anlamsız ve tekdüze diziler üretme.
- Arka arkaya aynı kelime tekrar etmesin. Bir turda çeşitlilik olsun.

---

## 6. Arayüz ve geri bildirim

- **Ekran klavyesi:** F düzeni, her tuş parmağın rengiyle boyalı (8 parmak için 8 renk). Sıradaki tuş parlar ve hangi parmakla basılacağı el çiziminde gösterilir.
- **Kademeli ipucu soldurma:** Ustalık arttıkça ekran klavyesindeki ipuçları azalır: önce renkler solar, sonra harfler gizlenir, en sonunda klavye tamamen saklanabilir. Amaç, gözün klavyeye/ekran klavyesine bakma bağımlılığını kırmak. Kullanıcı takılırsa (ör. 2 saniye beklerse) ipucu geçici olarak geri gelir.
- **Metin alanı:** Büyük yazı, sıradaki karakter belirgin, yazılanlar soluk. Hatalı karakter kırmızı alt çizgiyle gösterilsin. Göz yormamak için tek satır ve kayan metin tercih et.
- **Mikro ödüller:** Her doğru kelimede hafif tık sesi ve küçük parçacık efekti. Kombo sayacı ve seviye atlama animasyonu. Abartma; sakin ama tatmin edici olsun. Ses kapatılabilsin.
- **Duruş ve ergonomi hatırlatıcıları:** İlk açılışta kısa bir "doğru oturuş ve el pozisyonu" ekranı. Ara sıra "omuzlarını gevşet", "bileklerini kaldırma" gibi tek satırlık ipuçları.
- **Odak:** Oyun sırasında gereksiz arayüz gizlensin. Tam ekran butonu olsun.
- **Klavye ile tam kontrol:** Menülerde de fare gerekmesin. Enter ile başlat/devam et, Esc ile duraklat.

---

## 7. İlerleme, motivasyon ve istatistik

- XP, seviye, günlük seri (streak) ve rozetler (ör. "İlk 100 kelime", "Hayaletsiz gün", "Ş ustası").
- **İstatistik sayfası:**
  - Tuş başına ısı haritası (doğruluk ve hız)
  - Parmak başına doğruluk ve hız
  - DBK ve doğruluk zaman grafiği (seans bazında)
  - Q hayaleti oranı grafiği
  - En zayıf 10 bigram
- Seans sonu özeti kısa ve **pozitif** olsun: "Bugün en çok gelişen tuş: Ğ (+%12)". Sadece bir veya iki iyileştirme önerisi ver.
- Yol haritası ekranı: tüm tuşların kilit durumu ve ustalık seviyesi tek bakışta görünsün ("yetenek ağacı" görünümü).

---

## 8. Geliştirme aşamaları (sırayla yap, her aşama sonunda çalışır halde commit et)

**Aşama 1 – Temel (MVP)**
- Vite + TS iskeleti, GitHub Pages deploy workflow'u
- F düzeni tanımı, `event.code` eşlemesi, Türkçe büyük/küçük harf, kalibrasyon ekranı, OS düzeni otomatik algılama
- Basit yazma ekranı: metin, ekran klavyesi, parmak renkleri, sıradaki tuş vurgusu
- Tuş başına istatistik kaydı (localStorage)
- Vitest: eşleme tablosu ve Türkçe harf dönüşümü testleri

**Aşama 2 – Öğrenme motoru**
- Kademeli tuş açılması, ustalık puanı, uyarlanabilir zorluk (%85 kuralı)
- Kelime listesi ve metin üretici (gerçek kelime → sözde kelime yedeği)
- Q hayaleti tespiti ve görselleştirmesi
- Yorgunluk algılama ve mola ekranı
- Seans yapısı (ısınma → ana → oyun → kapanış)

**Aşama 3 – Oyunlar**
- Akış Modu, Kelime Yağmuru, Hayalet Avı, Ritim Modu
- Hayalet Yarışı, Boss Savaşı
- Sesler (Web Audio), parçacık efektleri

**Aşama 4 – Motivasyon ve istatistik**
- XP, seviye, seri, rozetler, günlük görevler
- İstatistik sayfası ve grafikler (hafif, kendi canvas/SVG çizimin; ağır chart kütüphanesi kullanma)
- Yetenek ağacı, seans sonu özeti
- İpucu soldurma sistemi

**Aşama 5 – Cila**
- Ayarlar (tema, ses, seans süresi, mod tercihleri, Sanal/Gerçek F)
- Veri dışa/içe aktarma
- Windows'a F klavye ekleme rehberi
- Erişilebilirlik (renk körlüğü dostu parmak paleti seçeneği), performans kontrolü

---

## 9. Kabul kriterleri

- [ ] Windows'ta Q düzeni açıkken bile Sanal F modunda tüm F tuşları doğru harfi üretiyor.
- [ ] Windows F düzenine geçilince uygulama bunu algılıyor ve Gerçek F moduna geçiyor.
- [ ] `i/İ` ve `ı/I` dönüşümleri her yerde doğru.
- [ ] Yeni kullanıcı ilk 2 dakikada sadece temel sıradan birkaç tuşla **gerçek veya telaffuz edilebilir kelimeler** yazıyor; anlamsız tekdüze diziler yok.
- [ ] Doğruluk düşünce zorluk otomatik azalıyor, yükselince artıyor.
- [ ] Q hayaleti hataları ayrıca sayılıyor, görselleştiriliyor ve Hayalet Avı modunu besliyor.
- [ ] Yorgunluk sinyalinde mola öneriliyor. Seans her zaman kolay ve başarılı bir turla bitiyor.
- [ ] Sayfa yenilenince tüm ilerleme korunuyor.
- [ ] `npm run build` hatasız, `npm test` yeşil, GitHub Pages'te çalışıyor.

---

## 10. Çalışma şekli

- Her aşamaya başlamadan önce kısa bir plan yaz, sonra uygula.
- Her aşama sonunda uygulamayı çalıştırıp (Playwright ile ekran görüntüsü alarak) gerçekten çalıştığını doğrula.
- Belirsiz bir tasarım kararında makul varsayılanı seç ve README'ye not düş; beni gereksiz sorularla durdurma.
- README'yi Türkçe yaz: nasıl çalıştırılır, nasıl deploy edilir, öğrenme sisteminin mantığı.
