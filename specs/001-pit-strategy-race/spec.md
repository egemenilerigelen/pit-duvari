# Feature Specification: Pit Duvarı – 10 Araçlı Yarış Stratejisi

**Feature Branch**: `001-pit-strategy-race`

**Created**: 2026-12-22

**Status**: Draft

**Input**: User description: "Kullanıcının lastik değiştirme kararlarıyla bir robota karşı yarıştığı, 20 turluk ve yaklaşık 1,5 dakika süren yarış stratejisi simülasyonu. Kullanıcı aracı sürmez. Güvenlik aracı sürpriz olarak çıkar. Robot en hızlı planı hesaplar. Sonuç, gerçek hesaptan gelen bir açıklamayla gösterilir."

## Clarifications

### Session 2026-12-22

- Q: Yarış sırasında duraklatma düğmesi olsun mu? → A: Olsun; duraklatılmışken lastik kararı da verilebilir.
- Q: Robotun lastiği hakkında ne görünsün? → A: Türü ve yüzdesi.
- Q: Robotun başlangıç lastiği önceden görünsün mü? → A: Hayır, yarış başlayınca görünür.
- Q: Kolay robot ne kadar yenilebilir olsun? → A: Kolay olsun ama kullanıcı sürekli kazanmasın. Hesapla 5-10 saniye yavaş plan aralığı seçildi.
- Q: Rakip ekranda nasıl adlandırılsın? → A: "Robot" yerine her yarışta başka bir gerçek yarışçının soyadı.
- Q: Yarış kaç araçlı olsun? → A: 10; kullanıcı ve kendi planını hesaplayan 9 rakip. Aşağıdaki "robot" bu rakiplerin her biridir.
- Q: Aynı lastikteki araçların sırası uzun süre değişmiyor; ne yapılsın? → A: Rastgele hız farkı değil, her rakibe ada bağlı bir sürüş tarzı. Her tarzın avantajı kadar dezavantajı olur.
- Q: Rakip kullanıcıyla aynı lastikle başlasın mı? → A: Hayır; aynı lastikte iki araç uzun süre başa baş gidiyor. Rakip her zaman farklı bir lastikle başlar.
- Q: Proje herkese açık olunca rakip adları ne olsun? → A: Gerçek yarışçı soyadları yerine uydurma soyadlar.
- Q: Telefonda oynanabilsin mi? → A: Evet, dikey ekranda.
- Q: Orta zorluk olsun mu? → A: Olsun; en iyiden 0-5 saniye yavaş plan seçer. Varsayılan zorluk Kolay'dır.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Robota karşı bir yarışı baştan sona oynamak (Priority: P1)

Kullanıcı zorluğu ve başlangıç lastiğini seçer, yarışı başlatır. Lastiği aşındıkça yavaşladığını
görür, uygun bulduğu anda yeni lastik seçer ve 20. turun sonunda kimin kazandığını öğrenir.

**Why this priority**: Ürünün kendisi budur; tek başına gösterilebilir bir demo oluşturur.

**Independent Test**: Güvenlik aracı çıkmayan bir seed ile yarış başlatılır, bir kez lastik
değiştirilir ve sonucun toplam sürelerle uyuştuğu görülür.

**Acceptance Scenarios**:

1. **Given** açılış ekranı, **When** kullanıcı zorluk ve lastik seçip yarışı başlatır, **Then** iki araç pistte hareket eder ve tur sayısı, lastik yüzdesi ve robotla fark görünür.
2. **Given** süren bir yarış, **When** kullanıcı "Lastik değiştir" ile bir lastik seçer, **Then** değişim o turun sonunda uygulanır, süreye 20 saniye eklenir ve yeni lastik %100 olur.
3. **Given** tek tür lastik kullanmış bir kullanıcı, **When** yarış sürüyorsa, **Then** ikinci bir tür kullanması gerektiği uyarısı görünür; ikinci türe geçince uyarı kalkar.
4. **Given** kullanıcı bir başlangıç lastiği seçti, **When** yarış başlar, **Then** en güçlü robot farklı bir lastik türüyle başlar.
5. **Given** 20. tur bitti, **When** iki araç da lastik kuralına uyduysa, **Then** araçlar toplam sürelerine göre sıralanır, kullanıcı eşitlikte öndedir.

---

### User Story 2 - Akıllı ve adil bir robota karşı yarışmak (Priority: P1)

Robot kendi lastik planını hesaplar ve uygular. Kullanıcı, robotun her değişiminin nedenini görür.

**Why this priority**: Rakip olmadan yarışın anlamı yoktur; projenin "akıllı" kısmı budur.

**Independent Test**: Güvenlik aracı olmayan koşulda Zor robotun toplam süresi, bütün geçerli
planların süreleriyle karşılaştırılır.

**Acceptance Scenarios**:

1. **Given** Zor robot ve güvenlik aracı çıkmayan yarış, **When** yarış biter, **Then** robotun süresi hiçbir geçerli plandan uzun değildir.
2. **Given** Kolay veya Orta robot, **When** planını seçer, **Then** plan en iyiden Kolay'da 5-10, Orta'da 0-5 saniye yavaştır ve aynı seed'de hep aynıdır.
3. **Given** robot lastik değiştirir, **When** değişim uygulanır, **Then** ekranda kısa nedeni görünür.

---

### User Story 3 - Sürpriz güvenlik aracına tepki vermek (Priority: P2)

Yarışın ortasında güvenlik aracı çıkabilir. Kullanıcı, ucuzlayan lastik değişimini kullanıp
kullanmayacağına hızla karar verir.

**Why this priority**: Heyecanı ve her yarışın farklı olmasını sağlar; yarış onsuz da çalışır.

**Independent Test**: Güvenlik aracı çıkan bilinen bir seed ile yarış başlatılır; uyarı, yavaşlama
ve 10 saniyelik değişim kaybı doğrulanır.

**Acceptance Scenarios**:

1. **Given** güvenlik aracı çıkan bir seed, **When** kullanıcı belirlenen tura girer, **Then** güvenlik aracı pistte görünür, ekran kenarları sarı yanar ve "Güvenlik aracı pistte! Lastik değiştirmek şu an daha ucuz" yazar.
2. **Given** robot önde, **When** herhangi bir robot belirlenen tura kullanıcıdan önce girer, **Then** güvenlik aracı kullanıcıya da o anda görünür ve değişimin birazdan ucuzlayacağı yazar.
3. **Given** güvenlik aracı pistte, **When** bir araç bu 3 turdan birinin sonunda lastik değiştirir, **Then** kayıp 20 yerine 10 saniyedir.
4. **Given** güvenlik aracı çıktı, **When** robotun kalan planı artık en iyi değilse, **Then** robot planını yeniden hesaplar.
5. **Given** 3 tur doldu, **When** sonraki tur başlar, **Then** uyarı kalkar, hız ve değişim kaybı normale döner.

---

### User Story 4 - Sonucun nedenini anlamak (Priority: P2)

Yarış bitince kullanıcı sıralamayı, kazananı, farkı ve sonucu değiştirecek kararı görür; isterse bütün planları
karşılaştırır.

**Why this priority**: Arkadaki hesabı görünür kılar ve tekrar oynamaya teşvik eder.

**Independent Test**: Kaybedilen bir yarışta önerilen karar, aynı koşullarda uygulanır ve
gerçekten daha iyi sonuç verdiği doğrulanır.

**Acceptance Scenarios**:

1. **Given** kaybedilen bir yarış, **When** sonuç kartı açılır, **Then** kazanan, süre farkı ve daha iyi bir karar ("9. turda değiştirseydin kazanırdın" gibi) görünür.
2. **Given** biten bir yarış, **When** "Stratejileri karşılaştır" seçilir, **Then** planlar o yarışın koşullarındaki toplam süreye göre kısadan uzuna sıralanır ve kullanıcının planı işaretlenir.
3. **Given** süren bir yarış, **When** ekrana bakılır, **Then** "Stratejileri karşılaştır" kullanılamaz.

### Edge Cases

- Kullanıcı tur bitmeden fikrini değiştirirse son seçimi geçerlidir; seçimi iptal de edebilir.
- 20. turda lastik değiştirilemez, çünkü turun sonu yarışın sonudur. Düğme kapalıdır.
- Aynı tür lastiğin yenisine geçilebilir, ama bu iki tür kuralını sağlamaz.
- Lastik %0'a inerse araç durmaz, en yavaş haliyle devam eder.
- İki tür kuralına uymayan araç, uyan bütün araçların arkasında sıralanır.
- Kullanıcı hiçbir şey yapmazsa yarış yine biter ve kural ihlali nedeniyle kaybettiği açıklanır.
- Kullanıcının başlangıç lastiğiyle hiçbir plan birinciliği getirmiyorsa sonuç kartı daha iyi bir sıra getiren planı gösterir; o da yoksa sonuç kartı bunu açıkça söyler, sahte öneri göstermez.
- Kullanıcı kazandıysa sonuç kartı kazandıran nedeni gösterir.
- Tarayıcı sekmesi arka plana alınırsa yarış durur, geri gelince kaldığı yerden devam eder.

## Requirements *(mandatory)*

### Functional Requirements

**Yarış kuralları**

- **FR-001**: Yarış 20 tur sürer; bir kullanıcı ve 9 robot aracı MUST aynı anda kalkar. Gridde koruyucular önde, ataklar arkada, kullanıcı aradadır; her sıra başlangıç çizgisine bir öndekinden 0,25 saniye geç varır ve bu, toplam süreye dahildir.
- **FR-002**: Sistem üç lastik sunar MUST: Soft (yeniyken en hızlı, en çabuk aşınan), Medium (ikisinin arası), Hard (yeniyken en yavaş, en geç aşınan).
- **FR-003**: Lastik aşındıkça tur süresi MUST uzar; hiçbir lastikte aşınma süreyi kısaltamaz.
- **FR-032**: Her robotun ada bağlı, yarıştan yarışa değişmeyen bir sürüş tarzı MUST vardır. Atak: yeni lastikte daha hızlı, lastik eskidikçe daha çabuk yavaşlar. Koruyucu: yeni lastikte daha yavaş, hızını daha uzun korur. Dengeli: ikisinin arası. Aynı tarzdaki iki sürücünün derecesi farklıdır. Kullanıcı tam ortadadır. Hiçbir tarz genelde üstün değildir (SC-009).
- **FR-004**: Lastik değiştirme kararı MUST içinde bulunulan turun sonunda uygulanır ve toplam süreye 20 saniye ekler.
- **FR-005**: Kullanıcı 1-19. turlarda karar verebilir, tur bitmeden kararını değiştirebilir veya iptal edebilir MUST.
- **FR-006**: En az iki farklı lastik türü kullanmayan araç, kurala uyan bütün araçların arkasında MUST sıralanır.
- **FR-007**: Araçlar toplam sürelerine göre kısadan uzuna MUST sıralanır; eşitlikte kullanıcı öndedir. Birinci olan kazanır.
- **FR-008**: Araçlar birbirini etkilemez MUST; çarpışma veya yol kapatma yoktur.

**Güvenlik aracı**

- **FR-009**: Güvenlik aracı her yarışta %70 ihtimalle, 5-15. turlardan birinin başında MUST çıkar. Çıkıp çıkmayacağı ve turu yalnızca seed'den belirlenir.
- **FR-010**: Güvenlik aracı çıktığı tur dahil 3 tur kalır MUST. Bu turlarda bütün araçlar aynı ölçüde yavaşlar ve lastik değiştirme kaybı 10 saniyedir. Turlar her araç için kendi tur numarasıyla sayılır.

**Robot**

- **FR-011**: Zor seviyede en güçlü robot, bildiği koşullarda toplam süresi en kısa olan geçerli planı MUST uygular.
- **FR-029**: En güçlü robot, kullanıcının başlangıç lastiğinden farklı bir türle MUST başlar. FR-011 ve FR-012'deki "en iyi", robotun kendi sürüş tarzıyla hesaplanır ve ilk planda bu koşula uyan planların en iyisidir.
- **FR-012**: En güçlü robot Kolay'da en iyi plandan 5-10, Orta'da 0-5 saniye yavaş geçerli bir planı; ondan sonraki her robot giderek yavaşlayan 5 saniyelik bir aralıktan bir planı (sayılar: research.md), bildiği koşullara göre hesaplayıp seed'e göre MUST seçer. Yeniden hesapta bu aralıkta plan kalmadıysa aralığa en yakın planı seçer.
- **FR-013**: Her robot, güvenlik aracının çıktığı tura kendisi girince kalan planını MUST yeniden hesaplar.
- **FR-014**: Robotlar, güvenlik aracının çıkacağını, kullanıcının uygulanmamış kararlarını ve birbirlerinin planlarını MUST NOT kullanır. Kullanıcı hakkında kullandığı tek bilgi, yarış başlarken takılı olan lastiktir ve yalnızca aynısını seçmemek içindir (FR-029).
- **FR-015**: Her robotun her lastik değişiminin hesaptan gelen kısa nedeni ekranda MUST görünür. Neden şu sırayla ilk doğru olandır: değişim güvenlik aracı sayesinde ucuz; robot henüz ikinci lastik türünü kullanmadı ve başka değişimi kalmadı; lastiğin kalan yüzdesi. Robotun kararı en iyisi değilse en iyisiymiş gibi anlatılmaz.

**Ekran**

- **FR-016**: Açılış ekranı oyunu tek cümleyle anlatır, zorluk (Kolay, Orta, Zor; varsayılan Kolay) ve başlangıç lastiği seçtirir MUST. Her lastiğin kısa Türkçe açıklaması görünür.
- **FR-017**: Yarış ekranı kuşbakışı pisti, farklı renkte 10 aracı, tur sayısını, kullanıcının sırasını, en yakın rakiple (öndeki; kullanıcı birinciyse arkadaki) farkı, kullanıcının ve bu rakibin lastiğini, rakibin sürüş tarzını kısa açıklamasıyla ve tek büyük "Lastik değiştir" düğmesini MUST gösterir.
- **FR-018**: Lastik durumu MUST hem yeşilden kırmızıya dönen renkle hem yüzdeyle gösterilir.
- **FR-019**: İki tür kuralı sağlanana kadar kullanıcıya uyarı MUST görünür.
- **FR-020**: Güvenlik aracı pistteyken araç pistte görünür, ekran kenarları sarı yanar ve durum yazıyla açıklanır MUST. Güvenlik aracı, araçlardan ilki o tura girdiği anda kullanıcıya görünür; kullanıcı hiçbir robottan sonra öğrenemez. "Şu an daha ucuz" yazısı yalnızca değişim kullanıcı için gerçekten ucuzken görünür.
- **FR-026**: Kullanıcı yarışı duraklatıp devam ettirebilir MUST. Duraklatılmışken yarış süresi ilerlemez, lastik kararı verilebilir.
- **FR-031**: Yarış boyunca 10 aracın canlı sıralaması MUST görünür: sıra, ad ve takılı lastiğin türü; geniş ekranda liderle fark da. Kullanıcının satırı ayırt edilir. Birbirine çok yakın araçlar pistte aralıklı çizilebilir; sıralama ve farklar her zaman gerçek hesaptan gelir.
- **FR-027**: Robotların başlangıç lastikleri, kullanıcı kendi lastiğini seçip yarışı başlatana kadar MUST NOT gösterilir.
- **FR-028**: Her robot uydurma ve yarış içinde tekrarlanmayan bir yarışçı soyadıyla MUST görünür; gerçek yarışçı adı kullanılmaz. Ad seed'den belirlenir, "Yeni yarış" en güçlü rakibin adını her zaman değiştirir. Ada yalnızca sürüş tarzı bağlıdır (FR-032).
- **FR-030**: Açılış, yarış ve sonuç ekranları 360 piksel ve daha geniş dikey telefon ekranlarında MUST yatay kaydırma veya kesilme olmadan kullanılır; yarışta pistin tamamı, sıralama, iki lastik kartı ve bütün düğmeler görünür.

**Sonuç**

- **FR-021**: Sonuç kartı kullanıcının sırasını, 10 aracın sıralamasını, birinciyle (kullanıcı birinciyse ikinciyle) süre farkını ve sonucun nedenini MUST gösterir. Kazanılmadıysa birinci yapan, yoksa daha iyi bir sıra getiren karar önerilir. Önerilen karar, aynı koşullarda hesaplanıp doğrulanmış olmalıdır ve kullanıcının başlangıç lastiğini değiştirmez; başka bir başlangıç lastiği robotun planını da değiştirebilir.
- **FR-022**: "Stratejileri karşılaştır" yalnızca yarış bitince açılır ve geçerli planları o yarışın koşullarındaki toplam süreye göre MUST sıralar. Kullanıcının planı, değişim sayısı ne olursa olsun listede yer alır; iki tür kuralına uymadıysa bu belirtilir.
- **FR-023**: Kullanıcı sonuç ekranından yeni yarış başlatabilir MUST.

**Tekrarlanabilirlik**

- **FR-024**: Aynı seed, aynı zorluk, aynı başlangıç lastiği ve aynı kararlar her zaman aynı sonucu MUST verir.
- **FR-025**: Her yarışın seed'i görünür ve istenen seed ile yarış başlatılabilir MUST.

### Kapsam Dışı

Yağmur, yakıt, yol kapatma ve sollama mücadelesi, 3D, ses, gerçek takım ve pist adları.

### Key Entities

- **Yarış**: Seed, zorluk, geçerli tur, 10 araç ve varsa güvenlik aracının çıktığı tur.
- **Araç**: Sahibi (kullanıcı veya robot), toplam süresi, takılı lastiği, kullandığı lastik türleri.
- **Lastik**: Türü, kaç tur kullanıldığı, kalan yüzdesi.
- **Plan**: Başlangıç lastiği ile hangi turda hangi lastiğe geçileceğinin listesi. En az iki tür içeriyorsa geçerlidir.
- **Sonuç**: Sıralama, süre farkı, neden, varsa daha iyi karar.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: F1 bilmeyen biri, sözlü açıklama almadan 30 saniye içinde ilk kararını verir.
- **SC-002**: Bir yarış baştan sona 75-105 saniye sürer.
- **SC-003**: Güvenlik aracı çıkmayan yarışların tamamında Zor seviyedeki en güçlü robotun süresi, kendi tarzıyla ve FR-029'a uyan en iyi geçerli planın süresine eşittir.
- **SC-004**: Aynı seed ve kararlarla 100 tekrarın 100'ü aynı sonucu verir.
- **SC-005**: 1000 farklı seed'in %65-75'inde güvenlik aracı çıkar ve hepsinde 5-15. turlar arasındadır.
- **SC-006**: Güvenlik aracı olmadan, üç başlangıç lastiğinin her biriyle kurulabilen en iyi plan, genel en iyi plandan en fazla 5 saniye yavaştır.
- **SC-007**: Önerilen "şöyle yapsaydın" kararlarının tamamı, tekrar oynandığında söylenen sonucu verir.
- **SC-008**: Tek değişim yapan örnek bir acemi oyuncu, yarışların Kolay'da %35-60'ını, Orta'da %12-35'ini kazanır; Zor'da kazanma oranı Orta'dan düşüktür. İlk 3'e Kolay'da yarışların en az %60'ında girer; ortalama sırası zorlukla kötüleşir.
- **SC-009**: Ortalama grid yeri dahil, her sürücünün en iyi plan süresi kullanıcınınkinden güvenlik aracı yokken ve bütün güvenlik aracı turlarının ortalamasında en fazla 1 saniye farklıdır.
- **SC-010**: Yarışların en az %90'ında, ilk 4 turda henüz hiç lastik değiştirmemiş ve aynı lastikle başlamış iki araç yer değiştirir.

## Assumptions

- Plan, yarış boyunca en fazla 2 lastik değişimi içerir. Robot ve strateji karşılaştırması bu planlara bakar; kullanıcı için değişim sayısı sınırı yoktur.
- Robot başlangıç lastiğini, kullanıcınınkinden farklı türler arasından kendi planına göre seçer.
- Kesin lastik hızları, aşınma oranları ve güvenlik aracı yavaşlaması, SC-006'yı sağlayacak biçimde planlama aşamasında belirlenir.
- Süreler yarış süresidir; ekrandaki oynatma hızlandırılmıştır.
- Tek kullanıcı, dizüstü bilgisayarda veya dikey tutulan telefonda oynar. Yatay telefon ekranı hedeflenmez.
- Yarış sonuçları kaydedilmez.
