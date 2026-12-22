# Research: Pit Duvarı

## 1. Lastik ve yarış sayıları

**Decision**: Tur süresi (ms) = 90 000 + ek + doğrusal × yaş + karesel × yaş²; yaş, lastik ömründe sabitlenir.

| Lastik | Ek | Doğrusal | Karesel | Ömür (tur) |
|---|---|---|---|---|
| Soft | 0 | 100 | 60 | 12 |
| Medium | 600 | 60 | 40 | 18 |
| Hard | 1800 | 30 | 15 | 28 |

Yaş, turun başında lastiğin tamamladığı tur sayısıdır (yeni lastikte 0).
Kalan yüzde = max(0, 100 × (1 − yaş / ömür)). Güvenlik aracı turu: +30 000 ms.
Değişim kaybı: 20 000 ms, güvenlik aracında 10 000 ms.

**Rationale**: 4218 geçerli planın tamamı hesaplanarak seçildi. Güvenlik aracı yokken:

- En iyi toplam 1 861 140 ms: S→9. tur M ve M→11. tur S (berabere).
- Başlangıç lastiğine göre en iyi plan farkı: Soft 0, Medium 0, Hard 1,23 sn (SC-006 sınırı 5 sn).
- En iyi 2 değişimli plan yalnızca 0,32 sn geride; tek ve çift değişim birlikte yarışır.
- Güvenlik aracı 5, 8, 10, 12 ve 15. turlarda denendi: ilk plana bağlı kalmanın kaybı 0-10 sn.
  Tepki vermek çoğu zaman değerlidir.

**Alternatives considered**: 855 sayı bileşimi tarandı, 66'sı ölçütleri sağladı. En iyi planı 2 değişimli
olanlar, ilk kez oynayan için daha zor olduğundan elendi.

## 2. Oynatma hızı

**Decision**: 1 saniye oynatma = 20 saniye yarış.
**Rationale**: Son araç bitirene kadar yarış 96-101 sn sürer; 900 yarışta ölçüldü (SC-002: 75-105).
20 saniyelik değişim ekranda 1 saniyelik duruş olarak görünür.
**Alternatives considered**: Tur başına sabit süre; araçlar arasındaki fark görünmez olurdu.

## 3. Rastgelelik

**Decision**: 32 bitlik küçük bir seed'li üreteç (mulberry32). Güvenlik aracı ve robot seçimi seed'den
türetilen iki ayrı akış kullanır.
**Rationale**: Bağımlılık istemez; bir akıştaki değişiklik diğerini etkilemez.
**Alternatives considered**: `Math.random` seed alamaz (IV. ilkeye aykırı).

## 4. Robotun planlaması

**Decision**: En fazla 2 değişimli bütün planları kaba kuvvetle hesapla.
**Rationale**: 4218 plan küçüktür, en iyi olduğu kesindir ve testle doğrulanır.
Tam eşit en iyi planlar arasında seed ile seçim yapılır; robot her yarışta aynı oynamaz.
**Alternatives considered**: Dinamik programlama; gereksiz karmaşıklık.

### Farklı başlangıç lastiği

**Decision**: En güçlü robot ilk planını, kullanıcının başlangıç lastiğiyle başlamayan planlar arasından seçer (FR-029).
**Rationale**: Aynı lastikte iki araç ilk değişime kadar başa baş gider. Soft ve Medium başlangıçların en iyi
planları berabere olduğundan Zor robot yine genel en iyi süreyi yapar (SC-003). Yarış başlarken takılı lastik
herkese görünür; gelecekteki bir karar değildir (VII. ilke).
**Alternatives considered**: Araçları farklı hızda başlatmak; kuralların eşitliğini bozar.

### Kolay ve Orta robotun ayarı

**Decision**: Kolay, en iyiden 5-10 saniye; Orta, 0-5 saniye yavaş plan.
**Rationale**: İstenen, kolay ama her zaman kazanılmayan bir rakip. Her aralık için 1500 yarış, iki örnek
oyuncuyla denendi. İkisi de rastgele iki farklı lastikle başlar ve bir kez değiştirir. Acemi, lastik %35
civarındayken değiştirir ve güvenlik aracına %50 tepki verir; dikkatli olan %50 ve %90.

| Aralık (sn) | Acemi kazanır | Dikkatli kazanır |
|---|---|---|
| 0 (Zor) | %13 | %9 |
| **0-5 (Orta)** | %29 | %31 |
| 3-8 | %48 | %51 |
| **5-10 (Kolay)** | %54 | %61 |
| 8-15 | %68 | %76 |

Bunlar tek rakipli sürümün örnek oyuncu tahminleridir; gerçek kişilerle denenmedi.

### 9 robotun güç dağılımı

**Decision**: En güçlü robot yukarıdaki aralığı kullanır. Sonraki her robotun aralığı 2,5 saniye daha geriden
başlar ve 5 saniye geniştir.
**Rationale**: Birincilik için asıl rakip aynı kalır, diğerleri sıralamayı yayar. Aynı acemi oyuncuyla 600'er yarış:

| Seviye | Birinci | İlk 3 | Ortalama sıra |
|---|---|---|---|
| Kolay | %51 | %73 | 2,5 |
| Orta | %26 | %54 | 3,8 |
| Zor | %9 | %53 | 4,0 |

**Alternatives considered**: 9 eşit güçte robot; en şanslısı her yarışta öne çıkar, kazanmak zorlaşır ve
sıralama tek bir grup halinde kalır.

### Yakın araçların çizimi

**Decision**: Araçlar birbirini etkilemediği için aynı lastiktekiler tam üst üste gelir. Arayüz onları sıraları
değişmeden iki şeritte aralıklı çizer; hesap, sıralama ve farklar değişmez.
**Alternatives considered**: Gridde gerçek zaman farkı vermek; toplam süreleri ve önerileri değiştirir.

## 5. Güvenlik aracının turu

**Decision**: Tur numarası her araç için kendi turudur. Robot, güvenlik aracını ancak kendisi o tura
başlayınca hesaba katar. Kullanıcıya ise ilk araç o tura girdiği anda gösterilir. Etki: çıkış turu ile sonraki iki tur; bu turların sonundaki değişim 10 sn kaybettirir.
**Rationale**: Robot hiçbir zaman kullanıcıdan önce bilgi sahibi olmaz (VII. ilke). Kullanıcı öndeyse robottan
biraz önce öğrenebilir; bu küçük fark kullanıcı lehinedir. Robotun kararları kullanıcının konumuna ve yarış içi kararlarına bağlı
olmadığı için öneriler tekrar oynandığında aynı sonucu verir (SC-007).
**Alternatives considered**: Ortak saat; süreleri rakibin konumuna bağlar, karşılaştırmayı bozar.

## 6. Araçlar

**Decision**: Vite, Vitest, TypeScript; Canvas 2D ve düz HTML/CSS.
**Rationale**: Vite TypeScript'i kurulumsuz sunar, Vitest onunla aynı ayarı kullanır, TypeScript II. ilkeyi
derleme sırasında denetler. Arayüz üç ekrandır.
**Alternatives considered**: React ve oyun motorları; bu ölçekte karşılığı olmayan yük (VI. ilke).
