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
| 5 | Kaybet, öneriyi aynı numarayla uygula | Söylenen farkla kazanırsın | US4 |
| 6 | Sekme değiştir, geri dön | Yarış kaldığı yerden sürer | Edge |
| 7 | Duraklat, lastik seç, devam et | Araçlar durur, seçim tur sonunda uygulanır | FR-026 |
| 8 | Üç lastiğin her biriyle başla | Rakip hep farklı lastikle başlar | FR-029 |
| 9 | Üç ekranı dikey telefon boyutunda aç | Kesilen veya dışarıda kalan bir şey yok | FR-030 |
| 10 | F1 bilmeyen birine oynat | 30 saniyede ilk kararını verir | SC-001 |

## Demo yarışı: 37

Kolay robot, Medium başlangıç. Rakip Halden, Hard ile başlar. Güvenlik aracı 9. turda çıkar.

- 9. turda Soft tak: 16,6 saniyeyle kazanırsın.
- Güvenlik aracını kaçırıp 14. turda Soft tak: 0,5 saniyeyle kaybedersin, kart 11. turu önerir.

Ayrıntılar: [veri modeli](./data-model.md), [hesap sözleşmesi](./contracts/sim-api.md), [arayüz sözleşmesi](./contracts/ui.md)
