# Data Model: Pit Duvarı

Bütün süreler tam sayı milisaniyedir. Hiçbir veri kalıcı olarak saklanmaz.

## Tyre (Lastik türü)

`'S' | 'M' | 'H'` — ekrandaki adları Soft, Medium, Hard. Sayıları [research.md](./research.md) §1.

## Stop (Değişim)

| Alan | Kural |
|---|---|
| lap | 1-19; değişim bu turun sonunda uygulanır (FR-004, FR-005) |
| tyre | Takılacak lastik; aynı tür olabilir |

## Plan

| Alan | Kural |
|---|---|
| start | Başlangıç lastiği |
| stops | lap'e göre artan, tur başına en fazla bir Stop |

**Geçerli** = en az iki farklı tür (FR-006). Robot ve karşılaştırma en fazla 2 stop kullanır.

## Conditions (Yarış koşulu)

| Alan | Kural |
|---|---|
| safetyCarLap | `null` veya 5-15; etkisi bu tur ve sonraki 2 tur (FR-009, FR-010) |

## CarState (Araç)

| Alan | Kural |
|---|---|
| owner | `user` veya `robot` |
| lap | 1-20 |
| phase | `running` → (`pit` →) `running` … → `finished` |
| phaseStart, phaseEnd | Yarış saatinde bu evrenin başı ve sonu |
| tyre, tyreAge | Takılı lastik ve tamamladığı tur |
| start, stops | Şimdiye kadar uygulanan plan |
| pending | Tur sonunda uygulanacak lastik veya `null` |
| totalMs | Bitirdiği evrelerin toplamı |

**Geçişler**: Tur biter → lap 20 ise `finished`; pending varsa `pit` (lastik değişir, yaş 0, pending
silinir); yoksa sonraki tur. `pit` biter → sonraki tur. Lastik yaşı biten her turda 1 artar.

## RaceState (Yarış)

| Alan | Kural |
|---|---|
| seed | 0 ile 4 294 967 295 arası tam sayı |
| difficulty | `easy`, `medium` veya `hard` |
| conditions | Seed'den türetilir; bitene kadar arayüze ve robota verilmez |
| clock | Geçen yarış süresi; duraklatılmışken ilerlemez (FR-026) |
| cars | user, robot |
| robotNotes | Robot değişimlerinin turu ve nedeni (FR-015) |

## Result (Sonuç)

| Alan | Kural |
|---|---|
| winner | FR-006, sonra FR-007 |
| marginMs | Toplam sürelerin mutlak farkı |
| reason | `faster`, `tie` veya `ruleBroken` |
| advice | Kazandıran doğrulanmış plan veya `null` (FR-021) |
