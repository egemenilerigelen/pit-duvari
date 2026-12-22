# Pit Duvarı Constitution

Pit Duvarı, tarayıcıda çalışan bir yarış stratejisi simülasyonudur.

## Core Principles

### I. Önce Spec

- Davranış değişecekse önce spec, sonra kod değişmek ZORUNDADIR (MUST).
- Spec'te karşılığı olmayan davranış koda eklenemez (MUST NOT).

**Gerekçe**: Spec tek doğru kaynaktır; kod ile niyetin ayrışmasını önler.

### II. Ekrandan Bağımsız Simülasyon

- Yarış kuralları ve strateji hesabı, arayüz olmadan çalışmak ve test edilmek ZORUNDADIR (MUST).
- Simülasyon kodu arayüz koduna veya tarayıcıya bağımlı olamaz (MUST NOT).
- Arayüz yalnızca simülasyonun durumunu gösterir ve kullanıcı kararlarını iletir; yarış kuralı
  içeremez (MUST NOT).

**Gerekçe**: Aynı kurallar canlı yarışta, robotun plan denemelerinde ve testlerde kullanılır.

### III. Her Kuralın Testi Vardır

- Spec'teki her simülasyon kuralını doğrulayan en az bir otomatik test bulunmak ZORUNDADIR (MUST).
- Bütün testler geçmeden hiçbir iş bitmiş sayılamaz (MUST NOT).
- Geçmeyen bir test, geçsin diye silinemez veya gevşetilemez (MUST NOT); kural yanlışsa I. ilke
  uygulanır.

**Gerekçe**: Kodu yapay zeka yazdığında doğruluğun kanıtı testlerdir.

### IV. Tekrarlanabilirlik

- Aynı seed ve aynı kararlar her zaman aynı sonucu vermek ZORUNDADIR (MUST).
- Simülasyondaki her rastgelelik seed'den türetilir (MUST).
- Yarış sonucu gerçek saate, ekran hızına veya cihaz performansına bağlı olamaz (MUST NOT).

**Gerekçe**: Testler güvenilir olur ve stratejiler adil biçimde karşılaştırılır.

### V. Herkes Anlar

- F1 bilmeyen biri, sözlü açıklama almadan 30 saniye içinde ilk kararını verebilmek
  ZORUNDADIR (MUST).
- Arayüz metinleri, aşağıdaki istisna dışında Türkçe olmak ZORUNDADIR (MUST).
- Arayüzde teknik yarış terimi kullanılamaz (MUST NOT). İstisna: Soft, Medium, Hard
  lastik adları ve "güvenlik aracı" kullanılabilir; ne anlama geldikleri ekranda kısaca
  açıklanır (MUST).

**Gerekçe**: Demoyu izleyenlerin hepsi yarış veya yazılım bilgisine sahip değildir.

### VI. Basitlik

- Sunucu, veritabanı ve hesap sistemi kullanılamaz (MUST NOT).
- Bir kütüphane ancak spec'teki bir ihtiyacı karşılıyorsa ve gerekçesi planda yazılıysa
  eklenebilir (MUST).
- Spec'in kapsamı dışında özellik eklenemez (MUST NOT).

**Gerekçe**: Süre 1 saattir; çalışan küçük bir ürün, yarım kalan büyük bir üründen iyidir.

### VII. Adil Robot

- Robot, kullanıcının göremediği hiçbir bilgiyi kullanamaz (MUST NOT). Gelecekteki olayları ve
  kullanıcının henüz uygulanmamış kararlarını bilemez.
- Robot ve kullanıcı aynı yarış kurallarına tabidir (MUST).

**Gerekçe**: Robotun üstünlüğü hileden değil, hesaptan gelir.

### VIII. Açıklanabilir Sonuç

- Robotun her lastik kararı, kullanıcıya kısa bir nedenle gösterilmek ZORUNDADIR (MUST).
- Yarış sonucu, kazandıran veya kaybettiren nedenle birlikte gösterilmek ZORUNDADIR (MUST).
- Gösterilen neden simülasyonun gerçek hesabından gelir, uydurma metin olamaz (MUST NOT).

**Gerekçe**: Kullanıcı sonucu anlar, izleyen de arkada gerçek bir hesap olduğunu görür.

## Kapsam ve Kısıtlar

- Proje 1 saatlik bir bootcamp oturumunda tamamlanacak şekilde planlanır (MUST).
- Uygulama yerel bilgisayarda, tarayıcıda çalışır; çalışırken internet gerektirmez (MUST).
- Süre yetmezse testler değil, kapsam azaltılır (MUST).

## Geliştirme Akışı

1. Sıra şudur: spec, netleştirme, plan, görevler, uygulama, doğrulama.
2. Önce simülasyon kuralları ve testleri, sonra arayüz tamamlanır (MUST).
3. Her aşamanın sonunda bütün testler çalıştırılır ve uygulama tarayıcıda denenir (MUST).

## Governance

- Bu belge projedeki diğer bütün uygulamalardan üstündür.
- **Değişiklik**: Değişiklik gerekçesiyle önerilir, proje sahibi onaylar, sürüm ve tarih güncellenir.
- **Sürümleme**: İlke kaldırma veya bağdaşmayan değişiklik MAJOR, yeni ilke veya bölüm MINOR,
  ifade düzeltmesi PATCH artırır.
- **Uyum denetimi**: Her plan, uygulamaya geçmeden önce bu ilkelere göre denetlenir (MUST).
  İlkelerden sapma varsa plan düzeltilir veya önce bu belge değiştirilir.

**Version**: 1.2.1 | **Ratified**: 2026-12-22 | **Last Amended**: 2026-12-22
