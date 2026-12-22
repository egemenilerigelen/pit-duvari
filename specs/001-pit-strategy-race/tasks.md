# Tasks: Pit Duvarı – Robota Karşı Yarış Stratejisi

**Input**: `/specs/001-pit-strategy-race/` altındaki tasarım belgeleri

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Zorunlu (constitution III). Test görevi, ilgili koddan önce yapılır ve önce başarısız olmalıdır.

**Biçim**: `[ID] [P?] [Story] Açıklama`. **[P]**: farklı dosya, birbirini beklemez.

## Phase 1: Setup

- [X] T001 Proje iskeletini kur: `package.json` (dev, test, typecheck, build komutları; yalnızca Vite, Vitest, TypeScript), `tsconfig.json` (strict), `tsconfig.core.json` (yalnızca `src/sim` ve `src/strategy`, DOM tipi yok), `index.html`, `.gitignore`

**Checkpoint**: `npm run dev` ile boş sayfa tarayıcıda hatasız açılır.

---

## Phase 2: Foundational

**Purpose**: Bütün senaryoların dayandığı yarış kuralları.

- [X] T002 [P] `src/sim/types.ts` içinde data-model.md'deki tipleri, `src/sim/config.ts` içinde research.md §1, §2 ve §4'teki bütün sayıları tanımla
- [X] T003 [P] `src/sim/rng.ts` içinde seed'li üreteci ve iki ayrı akışı yaz (FR-024, research.md §3)
- [X] T004 `tests/rules.test.ts` yaz: lastik sırası, süre yaşla azalmaz, yüzde, 20/10 sn kayıp, güvenlik aracı turu, geçerlilik, kazanan ve eşitlik (FR-002, FR-003, FR-004, FR-006, FR-007, FR-010)
- [X] T005 `src/sim/rules.ts` içinde contracts/sim-api.md'deki kural fonksiyonlarını yaz; T004 geçsin (FR-002, FR-003, FR-006, FR-007, FR-010). Alanlar: data-model.md `Plan.stops`, data-model.md `Result.winner`

**Checkpoint**: `npm test` ve `npm run typecheck` geçer; sayfa tarayıcıda hâlâ hatasız açılır.

---

## Phase 3: User Story 1 - Robota karşı bir yarışı baştan sona oynamak (P1) 🎯 MVP

**Goal**: Lastik seç, yarış, lastik değiştir, sonucu gör. Robot bu aşamada sabit ve geçerli bir plan uygular.

**Independent Test**: Medium ile başla, 11. turda Soft tak; toplam süre ve kazanan kurallarla uyuşur.

- [X] T006 [US1] `tests/race.test.ts` yaz: 20 tur, karar tur sonunda uygulanır, değiştirme ve iptal, 20. turda karar yok, aynı türün yenisi, araçlar bağımsız, `advance` adım boyundan bağımsız, aynı kararlar aynı sonuç (FR-001, FR-004, FR-005, FR-008, FR-024, SC-004)
- [X] T007 [US1] `src/sim/race.ts` içinde `createRace`, `choose`, `advance`, `view`, `result` yaz; robotun kararı parametreyle gelir; T006 geçsin (FR-001, FR-004, FR-005, FR-008). Alanlar (hepsi data-model.md): data-model.md `Stop.lap`, data-model.md `Stop.tyre`, data-model.md `CarState.owner`, data-model.md `CarState.lap`, data-model.md `CarState.phase`, data-model.md `CarState.pending`, data-model.md `RaceState.seed`, data-model.md `RaceState.difficulty`, data-model.md `Result.marginMs`
- [X] T008 [P] [US1] `src/ui/track.ts` içinde kuşbakışı pisti, pit yolunu ve etiketli iki aracı çiz (FR-017)
- [X] T009 [P] [US1] `src/ui/panels.ts` ve `src/ui/style.css` içinde açılış, yarış göstergeleri, lastik seçimi, kural uyarısı ve temel sonuç kartını yaz; metinler contracts/ui.md'den (FR-016, FR-017, FR-018, FR-019, FR-023, FR-025, FR-027)
- [X] T010 [US1] `src/ui/main.ts` içinde ekran geçişlerini, 20× oynatmayı, duraklatmayı ve arka planda durmayı bağla (FR-023, FR-025, FR-026)

**Checkpoint**: Testler geçer; tarayıcıda bir yarış baştan sona oynanır. **Tek başına demo olur.**

---

## Phase 4: User Story 2 - Akıllı ve adil bir robota karşı yarışmak (P1)

**Goal**: Robot planını hesaplar, seçer ve nedenini gösterir.

**Independent Test**: Güvenlik aracı yokken Zor robotun süresi 4218 planın en iyisine eşittir.

- [X] T011 [US2] `tests/robot.test.ts` yaz: 4218 plan, `planTime` canlı yarışla aynı, Zor en iyi, Kolay 5-10 sn ve Orta 0-5 sn aralığında, aynı seed aynı plan, robot girdisinde kullanıcı verisi yok, neden FR-015'teki sırayla seçilir ve sayısı doğru, 4218 planın hesabı 50 ms altında (FR-011, FR-012, FR-014, FR-015, SC-003)
- [X] T012 [US2] `src/strategy/plans.ts` içinde `allPlans` ve `planTime` yaz (FR-011)
- [X] T013 [US2] `src/strategy/robot.ts` içinde `chooseRobotPlan` ve `robotReason` yaz; T011 geçsin (FR-011, FR-012, FR-014, FR-015)
- [X] T014 [P] [US2] `tests/balance.test.ts` yaz: güvenlik aracı yokken üç başlangıç lastiğinin en iyi planı 5 sn içinde (SC-006). Kazanma oranı testi T017'den sonra eklenir
- [X] T015 [US2] Sabit robotu gerçek robotla değiştir ve değişim nedenini `src/ui/main.ts` ile `src/ui/panels.ts` içinde göster (FR-015, FR-027)

**Checkpoint**: Testler geçer; tarayıcıda Kolay, Orta ve Zor denenir, neden görünür.

---

## Phase 5: User Story 3 - Sürpriz güvenlik aracına tepki vermek (P2)

**Goal**: Güvenlik aracı sürpriz çıkar, robot planını yeniler.

**Independent Test**: Güvenlik aracı çıkan bir seed'de uyarı, yavaşlama ve 10 sn'lik kayıp 3 tur sürer.

- [X] T016 [US3] `tests/race.test.ts` ve `tests/robot.test.ts` dosyalarına ekle: 1000 seed'de %65-75 ve 5-15. tur, 3 tur etki, `view` geleceği göstermez, robot önce girerse kullanıcı aynı anda görür (`soon`), robot kendi turunda yeniden hesaplar ama önceden bilmez (FR-009, FR-010, FR-013, FR-014, SC-005)
- [X] T017 [US3] `src/sim/race.ts` içinde güvenlik aracını seed'den belirle, `src/strategy/robot.ts` içinde yeniden hesabı ekle; T016 geçsin (FR-009, FR-010, FR-013). Alan: data-model.md `Conditions.safetyCarLap`. Ardından `tests/balance.test.ts` dosyasına ekle: örnek acemi oyuncunun kazanma oranı Kolay'da %45-70, Orta'da %20-45, Zor'da Orta'dan düşük (SC-008, research.md §4)
- [X] T018 [US3] `src/ui/track.ts`, `src/ui/panels.ts` ve `src/ui/style.css` içinde güvenlik aracını, yazıyı ve sarı kenarı göster (FR-020)

**Checkpoint**: Testler geçer; güvenlik aracı çıkan bir yarış tarayıcıda denenir.

---

## Phase 6: User Story 4 - Sonucun nedenini anlamak (P2)

**Goal**: Sonuç kartı doğrulanmış öneri verir, planlar karşılaştırılır.

**Independent Test**: Kaybedilen yarıştaki öneri aynı seed ile uygulanınca söylenen farkla kazandırır.

- [X] T019 [US4] `tests/explain.test.ts` yaz: öneri tekrar oynanınca aynı farkı verir, kazandıran yoksa `null`, kural ihlali nedeni, sıralama, 3 değişimli ve kurala uymayan kullanıcı planı listede (FR-021, FR-022, SC-007)
- [X] T020 [US4] `src/strategy/explain.ts` içinde `explain` ve `comparePlans` yaz; T019 geçsin (FR-021, FR-022). Alanlar: data-model.md `Result.reason`, data-model.md `Result.advice`
- [X] T021 [US4] `src/ui/panels.ts` içinde sonuç nedenini, öneriyi ve yalnızca yarış bitince açılan karşılaştırmayı göster (FR-021, FR-022)

**Checkpoint**: Testler geçer; öneri aynı yarış numarasıyla denenir.

---

## Phase 7: Polish

- [X] T022 `src/ui/track.ts` ve `src/ui/style.css` içinde araç izini, damalı bitişi ve yerleşimi tamamla (FR-017)
- [ ] T023 `specs/001-pit-strategy-race/quickstart.md` adımlarını dene, güvenlik aracı çıkan bir demo numarası bulup yaz, yarış süresini ölç (SC-002); 30 saniye ölçütünü gerçek bir kişiyle dene (SC-001). **Kalan tek iş: gerçek kişiyle deneme**; numara ve süre tamam
- [X] T024 `tests/rivals.test.ts` ve `src/ui/rivals.ts` yaz, rakip adını `src/ui/panels.ts`, `src/ui/track.ts` ve `src/ui/main.ts` içinde göster (FR-028)

**Checkpoint**: Bütün testler ve `npm run build` geçer; quickstart.md baştan sona tarayıcıda denenir.

---

## Dependencies & Execution Order

- Setup → Foundational → US1 → US2 → US3 → US4 → Polish
- US3, robotun yeniden hesabı için US2'yi bekler. US4, `planTime` için US2'yi bekler; US3 olmadan da yapılabilir.
- Her senaryoda sıra: test, hesap, ekran.

## Parallel Example

- Foundational: T002 ile T003
- US1: T007 bitince T008 ile T009
- US2: T013 bitince T014 ile T015

## Implementation Strategy

1. **MVP**: Phase 1-3. Burada durulsa bile çalışan bir demo vardır.
2. **Asıl hedef**: Phase 4 ve 5.
3. **Süre daralırsa** kesme sırası: T022, sonra T021'deki karşılaştırma tablosu, sonra Phase 5.
   Testler kesilmez; kesilen özellik önce spec.md'de işaretlenir.

## Phase 8: Convergence

- [X] T025 CRITICAL `src/ui/panels.ts` içindeki "Pittesin, lastik takılıyor" metnini yarış terimi içermeyen bir metinle değiştir per Constitution V (contradicts)
- [X] T026 CRITICAL Güvenlik aracının ne olduğunu ve herkesi yavaşlattığını `src/ui/panels.ts` içindeki uyarıda kısaca açıkla per Constitution V, FR-020 (partial)
- [X] T027 CRITICAL Lastik seçeneklerindeki kısa açıklamaları `src/ui/style.css` içinde dar ekranlarda da göster per Constitution V (partial)
- [X] T028 Güvenlik aracını, iki araç da o turları bitirene kadar pistte göster: önce `tests/race.test.ts`, sonra `src/sim/race.ts` ve `src/ui/panels.ts`; "şu an daha ucuz" yazısı yalnızca kullanıcı için geçerliyken kalsın per FR-020 (partial)
- [X] T029 "Lastik değiştir" düğmesindeki kaybı, kararın uygulanacağı turun gerçek kaybından al (duruş sırasında bir sonraki tur): önce `tests/race.test.ts`, sonra `src/sim/race.ts` ve `src/ui/panels.ts` per FR-020 (partial)

## Phase 9: Herkese açık sürüm

- [X] T030 Robotu farklı lastikle başlat: önce `tests/robot.test.ts`, `tests/explain.test.ts` ve `tests/balance.test.ts`, sonra `src/sim/types.ts`, `src/sim/race.ts`, `src/strategy/robot.ts` ve `src/strategy/explain.ts` (FR-029, FR-014, FR-021)
- [X] T031 Uydurma rakip adlarına geç: önce `tests/rivals.test.ts`, sonra `src/ui/rivals.ts` (FR-028)
- [X] T032 Dikey telefon yerleşimi: `src/ui/style.css`, `src/ui/main.ts`, `src/ui/track.ts` (FR-030)
- [X] T033 Kazanma oranlarını ve demo yarışını yeniden doğrula, `quickstart.md` güncelle (SC-008)
- [X] T034 `README.md`, `LICENSE` ve geçici notların temizliği

**Checkpoint**: Bütün testler ve `npm run build` geçer; üç ekran masaüstünde ve telefon boyutunda denenir.

## Phase 10: 10 araçlı yarış

- [X] T035 Yarışı 10 araca geçir: önce `tests/rules.test.ts` ve `tests/race.test.ts`, sonra `src/sim/` (FR-001, FR-006, FR-007, FR-020)
- [X] T036 9 robotu ve öneriyi yaz: önce `tests/robot.test.ts`, `tests/explain.test.ts`, `tests/balance.test.ts`, sonra `src/strategy/` (FR-011–FR-015, FR-021, FR-029, SC-008)
- [X] T037 Tekrarsız rakip adları: önce `tests/rivals.test.ts`, sonra `src/ui/rivals.ts` (FR-028)
- [X] T038 Pist, canlı sıralama, son değişim ve sonuç ekranı: `src/ui/` (FR-015, FR-017, FR-021, FR-030, FR-031)
- [X] T039 Demo yarışını, `quickstart.md`, `README.md` ve ekran görüntülerini güncelle

**Checkpoint**: Bütün testler ve `npm run build` geçer; üç ekran masaüstünde ve telefon boyutunda denenir.

## Phase 11: Sürüş tarzları

- [X] T040 Tarzı tur süresine ekle: önce `tests/rules.test.ts`, sonra `src/sim/config.ts`, `src/sim/rules.ts`, `src/sim/race.ts` (FR-032)
- [X] T041 Sürücüler ve robotların kendi tarzıyla planlaması: önce `tests/drivers.test.ts`, `tests/robot.test.ts`, `tests/balance.test.ts`, sonra `src/strategy/` (FR-032, SC-003, SC-009, SC-010)
- [X] T042 Tarzı yakın rakibin kartında göster: `src/ui/panels.ts`, `src/ui/style.css` (FR-017)
