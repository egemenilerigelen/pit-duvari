# Contract: sim ve strategy

`ui` yalnızca bu fonksiyonları kullanır. Hepsi saf hesaptır; saat, DOM ve `Math.random` kullanmaz.

## sim/rules.ts

| Fonksiyon | Sözleşme |
|---|---|
| `lapTime(tyre, age, isSafetyCar, style = 0)` | Tur süresi. Yaşla azalmaz (FR-003). `style`: -1 en koruyucu, 0 kullanıcı, 1 en atak (FR-032) |
| `pitLoss(isSafetyCar)` | 20 000 veya 10 000 |
| `isSafetyCarLap(lap, conditions)` | Çıkış turu ve sonraki 2 tur için doğru |
| `tyrePercent(tyre, age)` | 0-100 |
| `isValid(plan)` | En az iki tür |
| `rankCars(entries)` | Araç numaralarını sıralar: önce kural uyumu, sonra süre, eşitlikte küçük numara (0 kullanıcı) |

## sim/race.ts

| Fonksiyon | Sözleşme |
|---|---|
| `createRace({seed, difficulty, startTyre, rivals})` | Başlangıç durumu. `startTyre`, yalnızca ilk (en güçlü) robotun ilk planına `avoidStart` olarak verilir (FR-029) |
| `choose(race, tyre \| null)` | Kullanıcının kararını yazar, değiştirir veya iptal eder. 20. turda etkisizdir |
| `advance(race, ms)` | Saati ilerletir. `advance(100)` × 10 ile `advance(1000)` × 1 aynı durumu verir |
| `view(race)` | Arayüzün görebileceği durum. Gelecekteki güvenlik aracını **içermez**. `cars` araç numarasına göre, `order` canlı sıralamadır; `rivalId` en yakın rakip, `gapMs` onunla farktır. Güvenlik aracı durumu kullanıcı için `none`, `soon` (yalnızca bir robot o turda), `active` veya `leaving` (yalnızca bir robot hâlâ o turlarda); `pitLossMs` şimdiki kararın kaybıdır |
| `result(race)` | Yarış bitmeden `null` |

## strategy

| Fonksiyon | Sözleşme |
|---|---|
| `rivalDrivers(seed)` | Yarıştaki 9 sürücü: ad ve sürüş tarzı, en güçlüsünden başlayarak |
| `planTime(plan, conditions, style = 0)` | Toplam süre; canlı yarışla ms düzeyinde aynıdır |
| `allPlans()` | 4218 geçerli plan |
| `createField(difficulty, seed)` | 9 robot; her birinin hata aralığı ve rastgelelik akışı ayrıdır |
| `chooseRobotPlan(known, range, random)` | `known`: robotun tamamladığı kısım ve o ana dek görülen güvenlik aracı. İlk planda ayrıca kullanıcının başlangıç lastiği (`avoidStart`) verilir; başka kullanıcı verisi yoktur (FR-014, FR-029) |
| `robotReason(...)` | FR-015'teki sırayla ilk doğru neden: `safetyCar`, `secondTyre` veya `wear` (yüzdesiyle) |
| `explain(user, rivalMs, conditions, gridMs)` | Birinci olunmadıysa öneri; sırası ve birinciyle farkı. Önce kullanıcının bir değişimini başka tura kaydırır; kazandıran yoksa aynı başlangıç lastiğiyle en iyi planı dener; o da sırayı iyileştirmiyorsa `null` |
| `comparePlans(conditions, userPlan)` | Geçerli planları süreye göre kısadan uzuna sıralar; kullanıcının planını her durumda ekler |

Robotların davranışı kullanıcının başlangıç lastiği dışında hiçbir şeyine bağlı değildir. `explain` bu lastiği
değiştirmediği için robotların sürelerini sabit kabul edebilir.
