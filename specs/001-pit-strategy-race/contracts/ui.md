# Contract: Arayüz

Rakip her yerde o yarışın uydurma yarışçı adıyla yazılır; örneklerde Lindqvist (FR-028).

## Açılış

- Cümle: "Lastiğin aşındıkça yavaşlarsın, değiştirmek 20 saniye kaybettirir: doğru anı seç, rakibini geç!"
- Rakibin seviyesi: "Kolay" (varsayılan), "Orta", "Zor"
- Lastikler: "Soft – hızlı, çabuk biter" · "Medium – dengeli" · "Hard – yavaş, uzun ömürlü"
- Yarış numarası: seed; otomatik dolar, elle değiştirilebilir
- Düğme: "Yarışı başlat"
- Robotun başlangıç lastiği burada gösterilmez

## Yarış

| Öğe | Davranış |
|---|---|
| Pist | Kuşbakışı; kullanıcı mavi, robot turuncu, ikisi de yazıyla etiketli |
| Tur | "Tur 7 / 20" |
| Başlangıç | Beş kırmızı ışık yanar, sönünce yarış başlar; bu süre yarışa sayılmaz |
| Lastik geçmişi | İki araç için 20 turluk şerit; hangi turda hangi lastik |
| Fark | "Lindqvist 3,2 sn önünde" / "Lindqvist 3,2 sn arkanda" |
| Lastikler | İki araç için ad, yüzde ve renkli çubuk |
| "Lastik değiştir" | Üç lastiği açar; seçim sonrası "Tur sonunda: Hard" ve "Vazgeç" görünür; 20. turda kapalı |
| "Duraklat" / "Devam et" | Yarışı durdurur ve sürdürür; durmuşken lastik seçilebilir |
| Kural uyarısı | "En az iki farklı lastik kullanmalısın, yoksa kaybedersin" |
| Güvenlik aracı, kullanıcı o turlardayken | "Güvenlik aracı pistte! Lastik değiştirmek şu an daha ucuz" ve sarı kenar |
| Güvenlik aracı, yalnızca robot o tura girmişken | "Güvenlik aracı pistte! Lastik değiştirmek birazdan ucuzlayacak" ve sarı kenar |
| Güvenlik aracı açıklaması | İki durumda da: "Bir araç bozuldu, pist temizlenene kadar herkes yavaş gider." |
| Güvenlik aracı, kullanıcı için bitmiş ama rakip hâlâ o turlardayken | "Güvenlik aracı pistten ayrılıyor" · "Lastik değiştirmek yeniden 20 saniye kaybettirir." |
| Düğmedeki kayıp | Şimdi verilecek kararın gerçek kaybı |
| Robot nedeni | "Lindqvist Medium taktı: " + "güvenlik aracı varken değişim 10 saniye ucuz" / "ikinci lastik türünü kullanması gerekiyordu, lastiğinde %25 kalmıştı" / "lastiğinde %25 kalmıştı" (sıra: FR-015) |

**Fark**: Öndeki aracın, gerideki aracın şu anki konumundan geçtiği andan bu yana geçen yarış süresi.

## Sonuç

- "Kazandın!" / "Lindqvist kazandı", süre farkı, neden
- Öneri: "Soft lastiğe 14. tur yerine 11. turda geçseydin 19,5 saniyeyle kazanırdın"; yoksa "Medium ile başlayınca Lindqvist karşısında kazandıran bir plan yoktu"
- "Stratejileri karşılaştır": en iyi 10 plan ve kullanıcının planı, sırasıyla; kurala uymayan kullanıcı planı "kurala uymadı" diye işaretlenir
- "Yeni yarış" ve "Aynı yarışı tekrarla"

## Dikey telefon (720 piksel ve altı, FR-030)

- Açılış ve sonuç: panel ekranın altında tam genişliktedir, sığmazsa kendi içinde kayar; kalan yerde pist görünür.
- Yarış: üstte tur, fark ve duraklat; ortada pistin tamamı; altta önce "Lastik değiştir", sonra yan yana iki lastik kartı.
- Araçlar ve etiketler, pist küçülse de okunur boyutta kalır.

## Diğer

- Sekme arka plandayken yarış durur.
- Hiçbir bilgi yalnızca renkle verilmez.
