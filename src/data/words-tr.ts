/**
 * En sık kullanılan Türkçe kelimeler (yaklaşık sıklık sırasıyla, küçük harf).
 * Çevrimdışı çalışmak için gömülüdür. Çekimli biçimler de bilerek dahildir;
 * çünkü gerçek metinde en sık karşılaşılan biçimler bunlardır.
 */
const RAW = `
bir ve bu da de için ile ne o çok daha gibi kadar ben sen biz siz onlar var yok ama her şey olarak
olan en ki mi mı mu mü değil sonra önce büyük yeni iyi zaman gün yıl kendi bütün şimdi böyle şöyle
nasıl neden niye nerede kim hangi bazı birlikte ise ya veya hem hiç artık yine bile sadece hemen
yer iş insan çocuk ev el göz baş su yol adam kadın kız oğlan anne baba kardeş abla ağabey dede nine
olmak etmek yapmak gelmek gitmek almak vermek demek bilmek görmek istemek bulmak durmak çıkmak
başlamak kalmak yaşamak düşünmek söylemek konuşmak anlamak sevmek bakmak okumak yazmak oturmak
kalkmak yemek içmek uyumak koşmak yürümek çalışmak beklemek göstermek getirmek götürmek açmak
kapatmak tutmak bırakmak sormak cevap düşmek girmek dönmek atmak çekmek bitirmek öğrenmek öğretmek
oldu olur olacak oluyor olmuş olsa olsun olmaz olduğu olduğunu olan olanlar olarak oldum olduk
etti eder edecek ediyor etmiş etsin ettim ettik yaptı yapar yapacak yapıyor yapmış yaptım yapalım
geldi gelir gelecek geliyor gelmiş geldim gel gelin gitti gider gidecek gidiyor gitmiş gittim git
aldı alır alacak alıyor almış aldım al verdi verir verecek veriyor vermiş verdim ver dedi der diyor
demiş dedim bildi bilir biliyor bilmiyor bilmem gördü görür görüyor görmüş gördüm gör istedi ister
istiyor istemiyor istersen buldu bulur buluyor kaldı kalır kalıyor kal başladı başlar başlıyor
düşündü düşünür düşünüyor söyledi söyler söylüyor konuştu konuşur konuşuyor anladı anlar anlıyor
sevdi sever seviyor bak baktı bakar bakıyor okudu okur okuyor yazdı yazar yazıyor oturdu oturur
çıktı çıkar çıkıyor girdi girer giriyor döndü döner dönüyor çalıştı çalışır çalışıyor bekle bekledi
şu onu ona onun bunu buna bunun şunu şuna şunun beni bana benim seni sana senin bizi bize bizim
sizi size sizin onları onlara onların kendini kendine kendisi kendileri herkes hepsi hepimiz biri
birisi birkaç birçok bazen hep asla belki galiba tabii elbette evet hayır tamam peki lütfen teşekkür
merhaba selam hoşça günaydın iyi akşamlar geceler kolay gelsin afiyet olsun geçmiş olsun
bugün yarın dün sabah öğle akşam gece hafta ay saat dakika saniye an zamanda şimdiki eski genç yaşlı
küçük uzun kısa geniş dar yüksek alçak ağır hafif sıcak soğuk güzel çirkin kötü doğru yanlış
kolay zor hızlı yavaş erken geç açık kapalı dolu boş temiz kirli yakın uzak sağ sol ön arka üst alt
iç dış orta yan karşı arası içinde dışında üstünde altında yanında önünde arkasında karşısında
beyaz siyah kırmızı mavi yeşil sarı turuncu mor pembe gri kahverengi renk renkli
bir iki üç dört beş altı yedi sekiz dokuz on yirmi otuz kırk elli altmış yetmiş seksen doksan yüz bin
milyon ilk son birinci ikinci üçüncü yarım çeyrek tek çift
pazartesi salı çarşamba perşembe cuma cumartesi pazar ocak şubat mart nisan mayıs haziran temmuz
ağustos eylül ekim kasım aralık ilkbahar yaz sonbahar kış mevsim hava yağmur kar rüzgar güneş bulut
ay yıldız gök deniz göl nehir dağ tepe orman ağaç çiçek yaprak taş toprak kum ateş buz
kedi köpek kuş balık at inek koyun keçi tavuk arı kelebek aslan kurt ayı tilki tavşan fare yılan
ekmek peynir zeytin çay kahve süt yumurta bal reçel et tavuk pilav makarna çorba salata meyve sebze
elma armut muz portakal limon üzüm çilek kiraz karpuz kavun domates biber patates soğan sarımsak
şeker tuz yağ un pasta kek börek tatlı yemek kahvaltı öğle akşam sofra tabak kaşık çatal bıçak bardak
masa sandalye kapı pencere duvar oda mutfak banyo bahçe balkon yatak dolap kitap defter kalem silgi
çanta ayakkabı gömlek pantolon etek elbise ceket şapka gözlük saat telefon bilgisayar klavye ekran
okul sınıf öğretmen öğrenci ders sınav ödev not soru cevap kitaplık kütüphane üniversite lise
şehir köy ülke dünya sokak cadde yol köprü bina ev mahalle pazar market dükkan mağaza hastane eczane
doktor hemşire polis asker işçi memur müdür patron şoför aşçı garson satıcı mühendis avukat
para fiyat ucuz pahalı lira kuruş banka hesap kredi kart borç maaş ücret vergi
araba otobüs tren uçak gemi bisiklet taksi metro durak istasyon havalimanı bilet yolculuk tatil
baş saç yüz göz kulak burun ağız diş dil boyun omuz kol el parmak göğüs karın sırt bacak diz ayak
kalp kan kemik deri ses nefes beden vücut sağlık hasta ağrı ilaç
anne baba anneanne babaanne amca dayı teyze hala kuzen eş koca karı oğul kız torun aile akraba
arkadaş komşu misafir sevgili dost düşman kişi insanlar halk millet toplum devlet hükümet
`;

const RAW2 = `
ama fakat ancak lakin çünkü eğer madem rağmen göre karşın dolayı itibaren beri doğru kadar
üzere diye dahi bile ayrıca özellikle genellikle aslında gerçekten kesinlikle mutlaka tamamen
biraz çoğu az fazla daha en pek gayet oldukça epey hayli yeterli yeterince neredeyse hemen hemen
şimdilik henüz daima sürekli genelde nadiren sık sık arada sırada bazen hep yeniden tekrar
ilk önce sonunda nihayet zaten yani mesela örneğin aynı başka diğer öteki öbür hangisi kaç
nasılsın iyiyim teşekkürler sağ ol sağolun buyurun rica ederim affedersiniz pardon özür dilerim
kalem kale kalemi kalemler kalk kalkma kamu kan kana kanal kap kapak kara karar kararı karşı
kek keme kemer kemik kemiği kel kele kelime kelimeler kem keman kemanı ek eki ekim ekin ekmek
emek emeği emin emir emsal ama amma ak akıl akıllı akım akın akış akşam aksi al ala alan alem
ele elek elem elim elma elmas emel en eni etek eti ete etki etkili evet evi evim evin evler
mail mal mala malı mali malik mama mantık masa masal maske mat matem me mek mekan mektup melek
meme men mera mert mesai mesaj mesele meslek metin metre mey meyve mide mil mile milli mim mimar
kim kimi kimin kime kimse kimlik kil kili kiler kira kiralık kilo kilit kişi kişisel kitap kitabı
ilk ile ilim ilke ilkel ili illa imam imkan inek inmek iki ikili ikisi iklim ilaç ilan ilgi ilgili
lale lam lamba leke leylek lime limit liman lider liste likit lira lise lisan
uyku uykum uyum uymak ufuk ulus ulusal umut umutlu un unutmak usta ustalık ucu uç ucuz uzay uzak uzman
yaka yakı yakın yalan yalnız yalı yama yamuk yan yanlış yaş yaşam yayla yaz yazı yazar yeke yeme
yemek yemeği yemekler yeni yenilik yer yeri yerli yetenek yetkili yıl yılı yıllar yine yol yolu yoldaş
ayak ayakkabı ayna ayı ayık ayrı ayrıca ay aya ayın aylık mayıs kaya kayak kayık kayıt mayıl
leyla yemeni kimya kimyasal miyav aile ailem ailesi eylem eyalet
tek tekel teki tekme tekne tel tele telaş tema temel temiz temmuz tempo tepe tepki terim test tez
tatlı tat tatil tamam tam tamamen tane taraf tarih tarla tas taş taşı tavan tavuk tay tayin
kat katı katil katkı katman katmak kutu kutuk kutlu kutlama mutlu mutluluk mutfak mutlak mumya
üç ülke ülkem ülkü ümit ünlü üst üstü ütü üye üyelik üzüm üzgün üzeri üzerine ümitli
küçük kül külah kümes küme kürek kürk küt kütük kütle kültür mümkün müdür müze müzik müzisyen
türk türkü türkiye tüm tümü tüy tüketim tüketmek tütün tükürük tül tülü yük yükü yüklü yüksek yürek
ılık ılgın ılım ıtır kılık kılıç kına kırık kırmak kısa kısım kıta kıyı kıyma kız kızıl kıymet
alın altın amaç anı anı anlam anlamak ana anahtar anı anıt arı aralık arkadaş artık asıl
mısır mıknatıs nal nar nane nasıl ne neden nem nemli net nine nokta normal nüfus numara
kına kanun kanat kanal kantin kar kart kasa kasım kaş kat kaya kayın kaymak keçe kene kenar kent
anne annem annesi anneler kanat kanaat manav market mantı manken minder minik minnet
nida nikah nimet nişan niyet tane tanık tanım tanımak tanınmış tanıdık tanışmak teneke ten tenis
ilin inan inanç inat ince inci incir indirim insan insanlık inme intikam
lezzet lezzetli lider limon lokanta lokum
madde maden makine maksat manzara marul masraf matematik melodi merak meraklı merdiven merkez
mesafe metin mevki meydan mezun miras misal model moda mola mor motor mum muz
rakam rapor razı rehber renk resim resmi rol romantik rota ruh rüya rüzgar
sağlam sağlık saat sabah sabır saç sade safa sahil sahip sakin salon sanat sanatçı sanki sargı
satır sayfa sayı sebep seçim seçmek sefer sekiz selam sen sene sepet sergi serin sert ses seviye
sevgi sevinç sıcak sıfır sınav sınır sıra sırt sistem soba sofra soğuk sohbet sokak son sonuç
soru sorun sorumlu söz sözlük spor su sulu sunmak süre süreç sürpriz süs süt
şans şapka şarkı şart şehir şeker şekil şema şey şiir şimdi şirket şoför şube şükür
`;

const RAW3 = `
olmak oldu olur oluyor olacak olmuş olsun olmadı olmaz olmayan olduğu olduğunu olduğum olan olanı
yapmak yapılan yapılır yapıldı yapılacak yaparak yapmadan yapınca yaptığı yaptığım yaptıktan
etmek eden edilen edildi edilir ederek etmeden edince ettiği ettiğim
gelmek gelen gelince gelerek gelmeden geldiği geldiğim geleceğim gelecek geleceği
gitmek giden gidince giderek gitmeden gittiği gittiğim gideceğim
bilmek bilen bilinen bilerek bilmeden bildiği bildiğim bilgi bilgili bilim bilimsel bilgisayar
görmek gören görünce görerek görmeden gördüğü gördüğüm görüş görüşme görev görevli görüntü
almak alan alınca alarak almadan aldığı aldığım alınan alış alışveriş
vermek veren verince vererek vermeden verdiği verdiğim verilen
demek diyen deyince diyerek demeden dediği dediğim denilen denen
istemek isteyen isteyince isteyerek istemeden istediği istediğim istek
çıkmak çıkan çıkınca çıkarak çıkmadan çıktığı çıkış çıkar çıkarmak
kalmak kalan kalınca kalarak kalmadan kaldığı kaldığım
bulmak bulan bulunca bularak bulmadan bulduğu bulunan bulundu bulunur bulunuyor
yaşamak yaşayan yaşarken yaşadığı yaşadığım yaşam yaşantı yaşlı
anlamak anlayan anlayınca anlayarak anladığı anladığım anlam anlamlı anlatmak anlattı anlatıyor
çalışmak çalışan çalışırken çalıştığı çalıştığım çalışma çalışkan
düşünmek düşünen düşünce düşünürken düşündüğü düşündüğüm
konuşmak konuşan konuşurken konuştuğu konuşma
başlamak başlayan başlayınca başladığı başlangıç başlık başarı başarılı başarmak başka başkan
sevmek seven severek sevdiği sevdiğim sevgi sevgili sevimli
yazmak yazan yazarken yazdığı yazdığım yazılı yazılım yazık yazın
okumak okuyan okurken okuduğu okuduğum okul okuma okur
bakmak bakan bakınca bakarak baktığı baktığım bakış
dönmek dönen dönünce dönerek döndüğü dönem dönüş
girmek giren girince girerek girdiği giriş
tutmak tutan tutunca tutarak tuttuğu tutum
koymak koyan koyunca koyarak koyduğu
sormak soran sorunca sorarak sorduğu soru sorular sorun sorunlar
beklemek bekleyen beklerken beklediği beklenen beklenmedik
oturmak oturan oturunca oturarak oturduğu
yürümek yürüyen yürürken yürüyüş
koşmak koşan koşarken koşu
açmak açan açınca açarak açtığı açık açıklama
kapamak kapatan kapanış kapalı
sevinmek sevindi seviniyor üzülmek üzüldü üzülüyor korkmak korktu korkuyor korku korkunç
gülmek güldü gülüyor gülümsemek ağlamak ağladı ağlıyor
uyumak uyudu uyuyor uyanmak uyandı uyanık
içmek içti içiyor içecek yedi yiyor yiyecek
satmak sattı satıyor satış almak satın
binmek bindi biniyor inmek indi iniyor
taşımak taşıdı taşıyor taşınmak
öğrenmek öğrendi öğreniyor öğrenci öğretmek öğretti öğretmen öğretim
yardım yardımcı yardım etmek kazanmak kazandı kazanıyor kaybetmek kaybetti kaybediyor
seçmek seçti seçiyor seçenek seçim
hazırlamak hazırladı hazırlıyor hazır hazırlık
denemek denedi deniyor deneme deneyim
değişmek değişti değişiyor değişik değişim değer değerli değil değiştirmek
gerekmek gerekti gerekiyor gerek gerekli gereken
kullanmak kullandı kullanıyor kullanılan kullanım
göndermek gönderdi gönderiyor gönderi
hatırlamak hatırladı hatırlıyor hatıra unutmak unuttu unutuyor
inanmak inandı inanıyor inanç güvenmek güvendi güven güvenli
yaşadık gördük geldik gittik yaptık aldık verdik dedik bildik istedik
geliyorum gidiyorum yapıyorum alıyorum veriyorum diyorum biliyorum görüyorum istiyorum
geliyoruz gidiyoruz yapıyoruz alıyoruz istiyoruz biliyoruz
gelir gider yapar alır verir der bilir görür ister bulur kalır
gelecek gidecek yapacak alacak verecek diyecek görecek isteyecek
gelirim giderim yaparım alırım veririm bilirim görürüm isterim
gelsin gitsin yapsın alsın versin desin bilsin görsün
`;

const RAW4 = `
iyi iyilik kötü kötülük güzel güzellik çirkin büyük büyüklük küçük küçüklük yeni yenilik eski
mutlu mutsuz üzgün sevinçli neşeli yorgun dinç aç tok susuz uykulu hasta sağlıklı zengin fakir
akıllı aptal zeki çalışkan tembel cesur korkak sakin sinirli kibar kaba nazik dürüst yalancı
sabırlı sabırsız temiz düzenli dağınık sessiz gürültülü kalabalık tenha ünlü önemli önemsiz
özel genel ortak kişisel resmi gizli açık net belli belirsiz gerçek sahte doğal yapay tatlı acı
ekşi tuzlu taze bayat sıcak ılık serin soğuk sert yumuşak kalın ince derin sığ dolu boş
hızlı yavaş erken geç yakın uzak kolay zor basit karmaşık ucuz pahalı ağır hafif yüksek alçak
geniş dar uzun kısa düz eğri yuvarlak kare üçgen büyükçe küçücük kocaman minicik
anlamlı anlamsız ilginç sıkıcı eğlenceli komik ciddi tehlikeli güvenli rahat rahatsız
mümkün imkansız gerekli gereksiz faydalı zararlı yararlı uygun uygunsuz doğru eksik tam
ev evde evden eve evi evim evin evimiz eviniz evler evlerde evlerden
okul okulda okuldan okula okulu okulun okullar iş işte işten işe işi işim işler
yol yolda yoldan yola yolu yollar şehir şehirde şehirden şehre şehri
gün günde günden güne günü günler günlerde günlük gündüz gündem
yıl yılda yıldan yıla yılı yıllar yıllık zaman zamanı zamanla zamanlar
el elde elden ele eli elim elin eller göz gözü gözüm gözler gözlerini
su suyu suda sudan suya ev kapı kapıyı kapıda kapıdan kapıya
kitap kitapta kitaptan kitabı kitaplar kitapçı oda odada odadan odaya odası odalar
çocuk çocuklar çocuğu çocuğum çocukluk çocuklara çocukların
insan insanlar insanı insanın insanlara insanların
anne annem annen annesi annemiz baba babam baban babası kardeşim kardeşi
arkadaşım arkadaşın arkadaşı arkadaşlar arkadaşlık
dünya dünyada dünyanın dünyaya ülkemiz ülkede ülkenin türkiye türkçe türk türkler
sabah sabahları akşam akşamları gece geceleri öğlen öğleden
hayat hayatı hayatım hayatta hayatın ömür ölüm ölmek öldü doğum doğmak doğdu
aşk aşkı aşkım kalp kalbi kalbim gönül gönlü ruh can canım canı
söz sözü sözler sözlük kelime kelimesi kelimeler cümle cümleler dil dili diller
ad adı adım adın soyadı isim ismi yaş yaşı yaşında
yer yerde yerden yere yeri yerine yerler yerel
şey şeyi şeyler şeylerden her şey hiçbir hiçbiri hiç kimse
konu konusu konular konusunda durum durumu durumda olay olayı olaylar
sorun sorunu sorunlar çözüm çözmek çözdü fikir fikri fikirler düşünce düşünceler
haber haberi haberler bilgi bilgiler mesaj mesajı mektup mektubu
müzik müziği şarkı şarkısı film filmi filmler oyun oyunu oyunlar oyuncu oynamak oynadı oynuyor
spor futbol basketbol voleybol maç maçı takım takımı gol koşu yüzme yüzmek
resim resmi fotoğraf fotoğrafı sanat sanatçı tiyatro sinema konser kitap roman şiir hikaye masal
tarih tarihi coğrafya fizik kimya biyoloji matematik edebiyat felsefe bilim teknoloji
internet sayfa site program uygulama oyun dosya klasör ekran tuş klavye fare yazıcı
hafta haftada haftalık hafta sonu ay ayda aylık yılda yıllık saatte dakikada
sağa sola ileri geri yukarı aşağı içeri dışarı öne arkaya yana karşıya
burada şurada orada buraya şuraya oraya buradan oradan şuradan nereye nereden
bunlar şunlar bunlardan onlardan bunları onları bunlara onlara
benden senden ondan bizden sizden onlardan bende sende onda bizde sizde onlarda
benimle seninle onunla bizimle sizinle onlarla benim için senin için onun için
`;

const RAW5 = `
akıl akla akıllı kalk kalkan kalkış alkış alkışlamak elle elli ellik eller kel kelek leke lekeli
kek keki kekik kem kemik keyif keyifli kim kimi kimden kimle kimin ki kil kile kilim kimlik
mekik melek melekler meli mal mala malik maliye mama mana mantı mamak mayıs maya may
lale lama lamba lime liman limit lila lilyum ilke ilmek ilik ilim ilk ileti ileri ilmik
emlak emekli emek emekle emel emen ekmekçi ekme ekim ekili ekin ekle ekledi ekleme ekli
yumak yumuk yumruk yular yulaf yuva yuvalı yukarı yumurta yük yüklemek yüklü yüklem yüklendi
kuyu kuyruk kuyumcu kutu kul kule kulak kullanmak kulüp kum kumaş kumar kural kurum kurul kurmak
mum mumya mutlu mutluluk mutlak muz muhtar muhtemel mükemmel mümkün mülk mülakat müsait müşteri
tilki tıkla tıklamak tık tıkanmak tutkal tutku tutkulu tutum tuz tuzlu tüy tüylü
ütü ütüle ütülemek ülke ülkem ülkeler ülkü üye üyeler ümit ümitli
yıl yılmak yılan yılkı yıkamak yıkadı yıkık yıldız yıldızlı yılbaşı kılıç kılık kıl kına kına
ılık ılıman ıtır ıslak ışık ışıklı ıhlamur
anı anıt anlık anlatı anlaşma anlaşmak anlayış ana anadolu anahtar anlam ani aniden
alt altı alan alanı alet alma almak ama amaç amca amele ana ani anlık ara araba arada arama
kalın kalıp kalite kalkmak kalma kanun kapı kapak kar karı kart kat katı kaya kayık kaynak
dal dalga dam damla dana dans dar dede defa defne defter değil delik deli demek demir deniz
dere derece derin ders destek devam devlet devir dikkat dil dilek din dinlemek direk diş diz
doğa doğru doğum dokuz doktor dolap dolu domates dost dur durak durum duygu duvar düğme düğün
dükkan dün dünya dürüst düş düşman düşük düşünce düz düzen
rakı randevu ray reçel rehber renk resim rica roman ruh rüzgar
nane nasıl nazik ne neden nefes nehir nem nerede nesne neşe niçin nine nokta not numara
or orada oran orman orta otel oto otobüs otur oyun oyuncak oyuncu ön önce önem önemli önlem ördek örnek
sabun saç sadece sağ sahne sahil saklamak salata sallamak sanat sandalye sanmak sapmak sarı sarmak
sayı saymak sebze seçmek sekiz sel selam semt sene sepet ses sevmek seyahat sıcak sıkı sınıf sıra
soğan soğuk sokak sol son sonra sorun soru söz spor su sulamak sunmak süt sütun
zaman zarar zayıf zengin zeka zemin zevk zil zincir zor zorunlu zeytin zil zirve zor
bal balık balkon bardak barış basit baş başka bayram bazen bebek beden bekar belge belki ben
beyaz biber bilet bina bir biraz birlik bisiklet bitki boş boya boyun bölüm bu bugün buz büyük
şafak şaka şahane şahıs şair şal şampuan şart şaşırmak şef şeftali şeker şemsiye şeref şerit şey
şiddet şifre şikayet şimdi şirin şişe şişman şoför şöyle şu şubat şunlar
çaba çabuk çadır çağ çağırmak çalmak çam çamaşır çamur çanta çare çarşı çatı çay çekmek çelik
çember çerçeve çeşit çevre çeyrek çiçek çift çiftlik çiğ çikolata çilek çizgi çizmek çocuk çok
çorap çorba çöp çözüm çukur çünkü
ceket cep cesaret cevap cevher cami can canlı cadde cuma cümle cüzdan
vakit vapur var varlık vatan ve veda vermek veya vida vitamin vücut
öğle öğrenci öğretmen öğün ödev ödül ödünç öfke ölçü ölmek ömür ön önce önemli örnek örtü özel özlemek
pahalı paket palto pamuk pansiyon pantolon para parça park parmak parti pasta patates pay pazar
peki pencere pek perde peynir pilav pişirmek plaj plan polis pul pusula
fakat fark farklı fayda fazla fırın fırsat fikir film fincan fiyat fotoğraf fren fırça futbol
ğ yağ yağmur dağ dağlık bağ bağlı çağ sağ sağlık değer değil doğa eğitim eğlence öğrenci soğuk
jet jeton jilet jüri japon jandarma jöle
hadi hafif hafta hak hakkında hal hala hamur hangi hasta hat hata hatıra hava havuz hayal hayat
hayır hayvan hazır heyecan hediye hem hemen henüz her hesap hız hikaye his hoş hukuk hükümet
`;

const RAW6 = `
yaşasın aferin harika mükemmel muhteşem süper bravo helal olsun şahane enfes nefis
güle güle hoş geldin hoş bulduk iyi geceler iyi şanslar kolay gelsin
dikkat dikkatli dikkatle sakin ol yavaş yavaş adım adım az az çok çok
ama kim nerede ne zaman neden nasıl hangisi kaç tane ne kadar
kalemlik kaleler kalemle kalemi kalemim kalemin kalemleri
elmalar elmalı elmayı elmanın elmam
emekli emekçi emekler emeği
yemekler yemekte yemekten yemeği yemeğe yemekhane
kemikli kemikler
melekler meleği
ekimde ekimden
kimse kimseyi kimsenin kimsesiz
ilkel ilkler ilkokul ilkbahar ilkin
iki kez iki kişi ikinci ikiz ikindi
mektup mektuplar meslek meslekler mesleki
kayık kayıklar kayak kayakçı kayalık
leylak leylekler limanda limandan limana
taklit takım takımlar takip takmak takvim taksi taksit takma
teklif teknik teknoloji tekrar tekil tekme tekne tektip
kalkın kalktı kalkıyor kalkacak
yakmak yaktı yakıyor yakacak yakıt yakışıklı yakışmak
satmak sattı satılık satıcı satış satıyor
atmak attı atıyor atacak ateş ateşli
taşmak taştı taşıma taşıt taşra
tutmak tuttu tutuyor tutacak
kokmak koktu kokuyor koku kokulu
kesmek kesti kesiyor kesin kesinlikle kesik
dikmek dikti dikiyor dikiş dikili
silmek sildi siliyor silgi silah
dinlemek dinledi dinliyor dinlenmek dinlendi
dökmek döktü döküyor
bükmek büktü büküyor
sökmek söktü
ekmek ekti ekiyor ekin
dökülmek ölmek öldü ölüyor
yetmek yetti yetiyor yeter yeterli
yatmak yattı yatıyor yatak yatırım
salmak saldı salıyor
kırmak kırdı kırıyor kırık
sürmek sürdü sürüyor sürücü süre
yemek yedi yiyor yiyecek yemiş
demek dedi diyor diyecek demiş
ölçmek ölçtü ölçüyor ölçü
sevgiyle saygıyla selamlar sevgiler
memleket memur menü merkez mevsim meydan mezar mısır misafir mutfak
kardeşlik komşuluk arkadaşlık dostluk
iyileşmek iyileşti iyileşiyor
büyümek büyüdü büyüyor
küçülmek küçüldü
yükselmek yükseldi yükseliyor
azalmak azaldı azalıyor
artmak arttı artıyor artış
gelişmek gelişti gelişiyor gelişme
değişmek değişti
bitmek bitti bitiyor bitecek
başarmak başardı başarıyor
yenmek yendi yeniyor yenilmek
korumak korudu koruyor koruma
bağırmak bağırdı bağırıyor
çağırmak çağırdı çağırıyor
düşmek düştü düşüyor
uçmak uçtu uçuyor uçak uçuş
yüzmek yüzdü yüzüyor
dans etmek şarkı söylemek resim yapmak
sinirlenmek sinirlendi kızmak kızdı
sarılmak sarıldı öpmek öptü
`;


const RAW7 = `
acele acemi acıkmak acımak adalet adam adres affetmek ağabey ağaç ağlamak ahşap ahır aile akıcı
akraba aksam aksesuar aktör aktris alçak alışkanlık alışmak alt altın ambulans amfi ampul anket
antrenman apartman araç araştırma araştırmak arıza arka arkadaşça armut arsa arzu asansör asker
aşağı aşçı aşı ateş avcı avlu avuç ayakkabıcı aydın aydınlık ayna ayrılık ayrılmak ayrıntı ayva
bacak badem bahar bahçıvan bahçe bahis bakan bakkal bakır bakım bakkal balina balon bant banyo
baraj barınak basamak baskı basın baston başarısız başlangıç bavul bayan bayrak bazı bebek beceri
beğenmek bekçi belediye belge bellek benzemek benzer benzin beraber bereket berber beş beşik
beyin bezelye bıçak bırakmak biçim bilezik bilgin bilinç bilye bina binlerce birden birikim
birleşmek birlikte bisküvi bitki bitmek biz bluz boğaz bol bomba borç boş boşluk boy boyut bozuk
bozmak böcek bölge bölmek bölüm börek böyle bulaşık bulmaca bulut burç burs buzdolabı bülten
büro bütçe bütün büyükanne büyükbaba büyülü
cadı cahil canavar canlı cetvel ceviz ceza cımbız cilt cins civciv coşku cömert cumhuriyet cüce
çakıl çakmak çalı çamaşır çanak çarpmak çarşaf çatal çay çaydanlık çayır çekiç çekici çekirdek
çeşme çevirmek çevirmen çığlık çıplak çırak çizelge çizme çoban çoğunluk çömlek çöl çömez
dahil daire dakik daktilo damat damga davet davranış davul dayanmak dede dedektif değirmen
değnek delikanlı demlik denge deneyimli depo deprem dergi derman dert destan deve devirmek
dikiş dilim dilenci dinlenme dinamik diploma direksiyon dirsek dişçi diyet dizi dizüstü doğal
doğrudan doğu dolmuş dolar domuz donmak dondurma dosya dökmek döşek döviz dua duman duş duyuru
duymak düdük düğüm dükkan dümen dünür düşes düzlük düzgün
ebe ecza eczacı edebi efendi egzersiz eğilmek eğitimli eğri ekonomi ekran ekşi eldiven elektrik
elveda emanet emir emniyet endişe engel enerji erik erkek erkenden eser esir eski esnaf eşek eşya
etiket etkinlik evlat evlenmek evlilik evrak evren eylem ezber ezmek
fabrika facia fakülte fal fasulye fatura fazlalık fener fidan fikir filiz fincan fındık firma
fıkra fırtına fiş fiziksel form fotokopi fön fren fuar
galeri gazete gazeteci gece gecikmek gelenek gelin gemi genç gençlik gerçek gerçeklik gerilim
getirmek gezi gezmek gezegen gıda giriş gitar giyim giymek gizem gizli gol gölge gömlek görgü
görkem görünmek göstermek götürmek göç göçmen gönüllü göl gümüş gün günah güneş güneşli gürültü
güvercin güzellik
hafıza hakem hakim hal halı halka hamile hamam hane hangar hapis harç harf harita harika
hasat hastalık hatta havlu hazine hedef hekim hemşire hendek hesaplamak heykel hızlı hiçbir
hile his hissetmek hizmet hoca horoz hoşlanmak hücre hür hürriyet
ıhlamur ırmak ısı ısıtmak ıslık ısrar ızgara
iade ibadet icat iç içerik içten idare iğne ihtiyaç ihtiyar ikram iktidar ilçe ileti iletişim
ilgi ilginç ilişki imza inanılmaz indirim iniş insanca ipek iplik ipucu irade isim iskele istasyon
istek iş işaret işçi işlem işletme itiraz iyilik izin izlemek izleyici
kabak kabul kabuk kader kadın kafa kafes kağıt kahraman kahvaltı kalabalık kalça kalıcı kamyon
kanepe kapak kaplan kaplumbağa kar karakter karanlık kardeşçe kare karınca karpuz kartal kartpostal
karton kasaba kasap kasa kaş kaşık kavga kavanoz kavşak kaygı kaza kazak kazan keçi keder kedi
kelebek kemer kepçe kervan kesir kestane keyif kez kılavuz kırlangıç kırmızı kısım kış kışla
kıyafet kızak kibrit kilise kiraz kirpi klasik koku kolay kolye komşu konak konser kontrol
konuk korku korna koruma koşul koyun köfte kömür köpek köprü köşe köy kral kraliçe kredi kum
kumanda kumbara kundura kupa kuru kuruluş kurt kurtarmak kuş kuşak kuzu küpe küre
lacivert laf lahana lamba lastik lazım lehçe leopar levha lezzet liman lise liste lokanta
maç macera mağara mahalle mahkeme makas makarna maymun mazeret meclis medeniyet mendil mercimek
merdiven mesaj mesken meşhur metal metro mevcut meyhane mezun mikrop mimari minare misket
mobilya montaj motosiklet mucize mum musluk muhabbet mühür mürekkep müthiş
nadir nakit nasihat nazar nefret nehir neşeli nesil nezle nişasta nöbet
ocak oda odun ofis okyanus olgun olumlu olumsuz omuz onay onur orkestra ortak ortam otel otlak
otopark oturum oyalanmak ozan
öbür öğütmek ölçek ömür önder önlük öpücük ördek örgü örümcek öykü özen özgür özgürlük özlem
paha palamut pamuk pancar panik papatya parça parfüm park parlak parmak paspas patlıcan pazar
pekmez pencere pergel peri perşembe pervane peçete pırasa pide pijama pil pilot pinpon pişman
plaj plaka plan plastik polis porsiyon posta postacı pratik problem profesör proje
radyo rahat rahatlık rahip raf rakip ramazan rastgele reçete rehin rekor renk resepsiyon reyon
rezervasyon risk robot rozet rüya rüzgarlı
saat sabır sağanak sahne sahte saksı salça salıncak sallanmak saman samimi sanayi sandık
santral saray sarımsak sarhoş satranç savaş saygı sebze seçmen sedir sehpa sekreter sel semaver
sepet serbest sermaye servis ses sessizlik sevimli sıhhat sınıf sıradan sırça sicim sigorta
silgi simit sincap sinek sinir sirke siyaset soba sofra sokak somun sonsuz sopa soygun sözleşme
stres sulh sultan sunucu suç suçlu sünger süpürge sürücü süslü
şahit şaheser şair şalgam şamdan şampiyon şapka şarap şarkıcı şatafat şehir şelale şerbet şeytan
şımarık şırınga şifa şikayet şimşek şişe şimdiki şöyle şölen
tabela tabiat tabii tablo tabur tahta takdir taklit taksi talep tamir tane tanıtım tarçın
tarif tarih tarım tartışma tasarım tasarruf taslak tatbikat tavla tavşan tebrik tedavi tehlike
tekerlek telefon televizyon tembellik temsil teneffüs tepsi terazi terlik terzi teşekkür tırnak
tiyatro tohum ton top toplantı toplum tören trafik tren tuğla turist turşu tuzluk tüccar
tülbent tünel türlü
ucuzluk uçurtma uğur ulaşım umursamak unvan uslu usul utanç uyarı uydu uygar uzaklık uzman
üniforma ünite üretim üretmek ürün üstelik ütüleme üzüntü
vadi vazo vazgeçmek vefa vergi veri vicdan vitrin
yabancı yağmurluk yakalamak yakışmak yaprak yara yaramaz yaratmak yardımsever yarış yarışma
yasa yasak yastık yatak yavru yaygın yayın yazılım yazlık yedek yelek yelken yemin yengeç
yerleşmek yeşillik yetişkin yetişmek yiğit yoğurt yolcu yorgan yorum yön yönetim yöntem yufka
yumurta yurt yürüyüş yüzük yüzyıl
zafer zahmet zalim zamanında zanaat zannetmek zararsız zarf zayıflamak zehir zeytinyağı zıt
zihin zil zimmet ziyaret ziyaretçi zürafa
aldım aldın aldı aldık aldınız aldılar geldim geldin geldi geldik geldiniz geldiler
gördüm gördün gördü gördük gördünüz gördüler yaptım yaptın yaptı yaptık yaptınız yaptılar
okudum okudun okuduk yazdım yazdın yazdık sevdim sevdin sevdik bildim bildin bildik
gideriz geliriz yaparız alırız veririz biliriz görürüz isteriz
gelmiyor gitmiyor yapmıyor almıyor vermiyor görmüyor istemiyor anlamıyor sevmiyor
gelmedi gitmedi yapmadı almadı vermedi görmedi istemedi anlamadı bilmedi
gelmeli gitmeli yapmalı almalı vermeli bilmeli görmeli okumalı yazmalı çalışmalı
gelebilir gidebilir yapabilir alabilir verebilir bilebilir görebilir okuyabilir yazabilir
gelemez gidemez yapamaz alamaz veremez göremez okuyamaz yazamaz
`;

function build(): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const chunk of [RAW, RAW2, RAW3, RAW4, RAW5, RAW6, RAW7]) {
    for (const w of chunk.split(/\s+/)) {
      const word = w.trim().toLocaleLowerCase('tr-TR');
      if (!word || word.length < 2 || seen.has(word)) continue;
      if (!/^[a-zçğıöşü]+$/.test(word)) continue;
      seen.add(word);
      out.push(word);
    }
  }
  return out;
}

export const WORDS_TR: string[] = build();
