# Quickstart: Pit Duvarı

Gereken: Node.js ve kurulum için bir kez internet.

```bash
npm install
npm test
npm run dev
```

Beklenen: bütün testler geçer; `npm run dev` bir localhost adresi yazar.

## Elle doğrulama

| # | Yapılan | Beklenen | Spec |
|---|---|---|---|
| 1 | Medium ile başla, 11. turda Soft tak | Tur sonunda duruş, lastik %100, uyarı kalkar | US1 |
| 2 | Hiçbir şey yapma | Yarış biter, kural nedeniyle kaybettiğin yazar | Edge |
| 3 | Robotun değişimini izle | Kısa nedeni görünür | US2 |
| 4 | Güvenlik aracı çıkan bir yarış numarası gir | Araç, sarı kenar ve yazı 3 tur görünür | US3 |
| 5 | Kaybet, öneriyi aynı numarayla uygula | Söylenen sırayı ve farkı alırsın | US4 |
| 6 | Sekme değiştir, geri dön | Yarış kaldığı yerden sürer | Edge |
| 7 | Duraklat, lastik seç, devam et | Araçlar durur, seçim tur sonunda uygulanır | FR-026 |
| 8 | Üç lastiğin her biriyle başla | En güçlü rakip farklı lastikle başlar; sıralama canlı değişir | FR-029, FR-031 |
| 9 | Üç ekranı dikey telefon boyutunda aç | Kesilen veya dışarıda kalan bir şey yok | FR-030 |
| 10 | F1 bilmeyen birine oynat | 30 saniyede ilk kararını verir | SC-001 |

## Demo yarışı: 4

Kolay seviye, Medium başlangıç. Güvenlik aracı 9. turda çıkar.

- 9. turda Soft tak: 13,0 saniyeyle kazanırsın.
- Güvenlik aracını kaçırıp 15. turda Soft tak: 11,4 saniye geride 9. olursun, kart 11. turu önerir.

Ayrıntılar: [veri modeli](./data-model.md), [hesap sözleşmesi](./contracts/sim-api.md), [arayüz sözleşmesi](./contracts/ui.md)
