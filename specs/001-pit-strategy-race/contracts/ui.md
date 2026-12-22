# Contract: Arayüz

Rakip her yerde o yarışın uydurma yarışçı adıyla yazılır; örneklerde Lindqvist (FR-028).

## Açılış

- Cümle: "Lastiğin aşındıkça yavaşlarsın, değiştirmek 20 saniye kaybettirir: doğru anı seç, 9 rakibini geç!"
- Rakiplerin seviyesi: "Kolay" (varsayılan), "Orta", "Zor"
- Lastikler: "Soft – hızlı, çabuk biter" · "Medium – dengeli" · "Hard – yavaş, uzun ömürlü"
- Yarış numarası: seed; otomatik dolar, elle değiştirilebilir
- Düğme: "Yarışı başlat"
- Rakiplerin başlangıç lastikleri burada gösterilmez

## Yarış

| Öğe | Davranış |
|---|---|
| Pist | Kuşbakışı; kullanıcı mavi, her rakip başka renkte. Yarışçılardan yalnızca kullanıcının aracı etiketlidir ("SEN"); rakipler renkleriyle sıralama tablosundan bulunur |
| Tur | "Tur 7 / 20" |
| Başlangıç | Beş kırmızı ışık yanar, sönünce yarış başlar; bu süre yarışa sayılmaz |
| Lastik geçmişi | İki araç için 20 turluk şerit; hangi turda hangi lastik |
| Sıra ve fark | "4. sıradasın" · "Lindqvist 3,2 sn önünde"; birinciyken "Lindqvist 3,2 sn arkanda" |
| Sıralama | 10 satır: sıra, renk, ad, lastik harfi (S, M, H), liderle fark. Telefonda 5'erli iki sıra: sıra, adın ilk üç harfi, lastik harfi |
| Son değişim | Rakiplerin değişim nedenleri sırayla, her biri en az 1,2 saniye görünür |
| Lastikler | Kullanıcı ve en yakın rakip için ad, yüzde ve renkli çubuk |
| "Lastik değiştir" | Üç lastiği açar; seçim sonrası "Tur sonunda: Hard" ve "Vazgeç" görünür; 20. turda kapalı |
| "Duraklat" / "Devam et" | Yarışı durdurur ve sürdürür; durmuşken lastik seçilebilir |
| Sürüş tarzı | Yakın rakibin kartında: "Atak: hızlı başlar, çabuk yavaşlar" / "Dengeli: ne hızlı başlar ne çabuk yavaşlar" / "Koruyucu: yavaş başlar, hızını uzun korur". 700 piksel ve altı yükseklikte yalnızca tarzın adı |
| Kural uyarısı | "En az iki farklı lastik kullanmalısın, yoksa kaybedersin" |
| Güvenlik aracı, kullanıcı o turlardayken | "Güvenlik aracı pistte! Lastik değiştirmek şu an daha ucuz" ve sarı kenar |
| Güvenlik aracı, yalnızca robot o tura girmişken | "Güvenlik aracı pistte! Lastik değiştirmek birazdan ucuzlayacak" ve sarı kenar |
| Güvenlik aracı açıklaması | İki durumda da: "Bir araç bozuldu, pist temizlenene kadar herkes yavaş gider." |
| Güvenlik aracı, kullanıcı için bitmiş ama rakip hâlâ o turlardayken | "Güvenlik aracı pistten ayrılıyor" · "Lastik değiştirmek yeniden 20 saniye kaybettirir." |
| Düğmedeki kayıp | Şimdi verilecek kararın gerçek kaybı |
| Robot nedeni (son değişim satırında) | "Lindqvist Medium taktı: " + "güvenlik aracı varken değişim 10 saniye ucuz" / "ikinci lastik türünü kullanması gerekiyordu, lastiğinde %25 kalmıştı" / "lastiğinde %25 kalmıştı" (sıra: FR-015) |

**Fark**: Öndeki aracın, gerideki aracın şu anki konumundan geçtiği andan bu yana geçen yarış süresi.

## Sonuç

- "Kazandın!" / "4. oldun", birinciyle süre farkı, neden
- 10 aracın sıralaması: sıra, ad, lastik şeridi, birinciyle fark
- Öneri: "Soft lastiğe 14. tur yerine 11. turda geçseydin 19,5 saniyeyle kazanırdın"; birinciliğe yetmiyorsa "... 2. olurdun"; o da yoksa "Medium ile başlayınca Lindqvist karşısında daha iyi bir sıra getiren plan yoktu"
- "Stratejileri karşılaştır": en iyi 10 plan ve kullanıcının planı, sırasıyla; kurala uymayan kullanıcı planı "kurala uymadı" diye işaretlenir
- "Yeni yarış" ve "Aynı yarışı tekrarla"

## Dikey telefon (720 piksel ve altı, FR-030)

- Açılış ve sonuç: panel ekranın altında tam genişliktedir, sığmazsa kendi içinde kayar; kalan yerde pist görünür.
- Yarış: üstte tur, fark ve duraklat; ortada pistin tamamı; altta sıralama, "Lastik değiştir" ve yan yana iki lastik kartı.
- Araçlar ve etiketler, pist küçülse de okunur boyutta kalır.

## Diğer

- Sekme arka plandayken yarış durur.
- Hiçbir bilgi yalnızca renkle verilmez.
