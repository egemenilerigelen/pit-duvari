# Implementation Plan: Pit Duvarı – Robota Karşı Yarış Stratejisi

**Branch**: `001-pit-strategy-race` | **Date**: 2026-12-22 | **Spec**: [spec.md](./spec.md)

## Summary

Kullanıcı, 20 turluk bir yarışta lastik değiştirme kararlarıyla hesap yapan 9 robota karşı yarışır.
Yarış kuralları tarayıcıdan bağımsız saf fonksiyonlardır. Her robot, en fazla 2 değişimli bütün
planları (4218 adet) aynı kurallarla hesaplayıp seçer. Arayüz yalnızca durumu çizer ve kararı iletir.

## Technical Context

**Language/Version**: TypeScript (strict), Node.js 26

**Primary Dependencies**: Çalışma zamanında kütüphane yok. Geliştirmede: Vite (yerel sunucu), Vitest (test), TypeScript, Saira Condensed yazı tipi (dosyası projeye gömülür, internet gerektirmez; uzaktan okunur dar rakamlar ve Türkçe harfler için, FR-017)

**Storage**: N/A

**Testing**: Vitest; sim ve strategy testleri tarayıcısız Node ortamında çalışır

**Target Platform**: Güncel masaüstü ve dikey telefon tarayıcısı; statik dosyalar

**Project Type**: Tek sayfalık web uygulaması, sunucusuz

**Performance Goals**: 60 fps çizim; bütün planların hesabı 50 ms altında

**Constraints**: Çalışırken internet gerekmez; bütün süreler tam sayı milisaniye

**Scale/Scope**: 3 ekran (açılış, yarış, sonuç), 10 araç, 20 tur; 1 saatlik oturum

## Constitution Check

*GATE: Phase 0 öncesi ve Phase 1 sonrası denetlendi. Sonuç: GEÇTİ, sapma yok.*

| İlke | Plandaki karşılığı | Durum |
|---|---|---|
| I. Önce Spec | Her modül ve test FR numarasına bağlanır | ✅ |
| II. Ekrandan Bağımsız | `src/sim` ve `src/strategy`, DOM tipleri olmayan ayrı tsconfig ile derlenir; `ui` import edemez | ✅ |
| III. Her Kuralın Testi | FR-001–015, 021, 022, 024 otomatik; ekran maddeleri quickstart ile denenir | ✅ |
| IV. Tekrarlanabilirlik | Tek rastgelelik kaynağı seed'li üreteç; tam sayı ms; kararlar tur numarasıyla saklanır | ✅ |
| V. Herkes Anlar | Bütün metinler [arayüz sözleşmesinde](./contracts/ui.md) sabit | ✅ |
| VI. Basitlik | Çalışma zamanı bağımlılığı yok; geliştirme araçlarının gerekçesi research.md'de | ✅ |
| VII. Adil Robot | Robot fonksiyonu seed'i, gelecekteki güvenlik aracını ve kullanıcının kararlarını parametre olarak almaz; yalnızca başlangıçta takılı lastiği bilir (FR-029) | ✅ |
| VIII. Açıklanabilir Sonuç | Nedenler, planları hesaplayan aynı fonksiyondan üretilir | ✅ |

## Project Structure

### Documentation (this feature)

```text
specs/001-pit-strategy-race/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── sim-api.md
│   └── ui.md
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks ile oluşur
```

### Source Code (repository root)

```text
index.html
package.json
tsconfig.json            # bütün proje
tsconfig.core.json       # sim + strategy, DOM tipi yok
src/
├── sim/
│   ├── config.ts        # bütün sayılar tek yerde
│   ├── types.ts
│   ├── rng.ts           # seed'li üreteç
│   ├── rules.ts         # tur süresi, değişim kaybı, geçerlilik, kazanan
│   └── race.ts          # canlı yarış durumu ve ilerletme
├── strategy/
│   ├── plans.ts         # planları üretme ve süre hesabı
│   ├── robot.ts         # Kolay/Orta/Zor seçim, yeniden hesap, neden
│   ├── drivers.ts       # sürücü adları ve sürüş tarzları
│   └── explain.ts       # sonuç nedeni ve karşılaştırma
└── ui/
    ├── main.ts          # ekran geçişleri ve oynatma döngüsü
    ├── track.ts         # Canvas pist ve araç çizimi
    ├── panels.ts        # göstergeler, düğmeler, sonuç kartı
    └── style.css
tests/
├── rules.test.ts
├── race.test.ts
├── robot.test.ts
├── explain.test.ts
└── balance.test.ts
```

**Structure Decision**: Tek proje. Bağımlılık yönü tek taraflıdır: `ui → strategy → sim`.
`race.ts` robotu import etmez; robotun karar fonksiyonunu parametre olarak alır.

## Uygulama Sırası

1. `sim` ve testleri
2. `strategy` ve testleri, denge testi dahil
3. Arayüz: açılış, yarış, sonuç
4. Görsel cila: iz, pit yolu, sarı kenar

**Süre yetmezse kesme sırası**: görsel cila (T022), karşılaştırma tablosu (T021), sonra güvenlik aracı
(US3). Testler kesilmez. Kesilen özellik önce spec'te işaretlenir.
