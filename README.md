# Bardaklarla Kodlama
https://mehmetdoqan.github.io/bardak_kodlama_v1/

SİFİGU bardaklarla kodlama etkinliğinin akıllı tahta oyunu. Çocuklar oklarla kod yazar; sarı robot kol bardakları 0 halkasındaki depodan alıp 1-9 renkli halkalı matın üzerine taşır, ters çevirir ve hedef karttaki kuleyi kurar.

- **Oynamak:** `index.html` dosyasını Chrome veya Edge ile aç. İnternet gerekmez.
- **Kartlar:** 0 numaralı boş tanıtım kartı, 1-60 numaralı kartlar, 61-72 gri kule kartları (5 ve 6 katlı kuleler) ve G grup kartları: 12, 18 ve 24 bardaklık üç grup, 8'er kart (G12-1 … G24-8); kullanılmayan bardaklar 0'da durur.
- **İç içe bardaklar:** yanlarındaki küçük sayı kaç bardağın iç içe olduğunu gösterir.
- **G kartlarında robot arkadaşlar:** robot 6 bardakla başlar; bardakları bitince başka renkte bir arkadaşını getirir ve köşede bekler (12 bardakta 2, 18'de 3, 24'te 4 robot). Kart bitince ve Topla bitince robotlar yan yana gelir ve bir düğmeye basılana kadar birlikte bekler. Topla'da her robot kendi bardaklarını toplar.
- **Komutlar:** Başa dön, Al, Bırak, Çevir, Sağa ve Tekrar (×2-9).
- **Kod şeridi:** Komutlar dokunarak ya da sürükleyerek eklenir; satırlar sürüklenerek taşınır, şeridin dışına bırakılınca silinir.
- **Modlar:** Kartlar (kod yaz ya da Kumanda), Kodu oku (kodu bardaklarla yap, çıkan kartı bul), Serbest (1-15 bardak; kart alanı yok, mat büyük).
- **Topla:** robot kol bütün bardakları 0 halkasındaki depoya iç içe dizer.
- **Eğitmen bölümü:** açık kartın örnek çözümünü yükler.
- **Popstick:** üst çubuktaki düğmeyle açılan ayrı ekran. Bardaklar ve 6 renk çubuk (popstick) elle sürüklenip kule kurulur; bardağa dokununca ters döner. 3'lü, 4'lü, 5'li, 6'lı, 12'li ve 18'li gruplarda 10'ar örnek kart (3-1 … 18-10) var; Çöz düğmesi kartın kuruluşunu adım adım, yavaşça gösterir. Robot oyununa dokunmaz.

Ayrıntılı kullanım: `OKU.txt`.

## Kaynak

`kaynak/` klasöründe oyunun parçaları var. `python3 kaynak/build.py` hepsini birleştirip `index.html` dosyasını yeniden yazar.

- `logic.js`: oyun kuralları (bardak yerleşimi, devrilme, komutlar, örnek çözüm)
- `render.js`: mat, halkalar, bardaklar ve kart çizimi
- `icons.js`: komut simgeleri
- `cards.js`: 72 kartın bardak dizilimi
- `levels.js`: Kodu oku bölümleri (1-9 bardak, her biri 10 bölüm)
- `app.js`, `index.tpl.html`: ekran ve düğmeler
- `popstick.js`: Popstick ekranı (çubuk kuralları, 60 örnek kart, Çöz)
- `tools/gen_popstick.js`: Popstick kartlarını üreten betik
- `test/popstick_test.js`: her Popstick kartının elle kurulup doğru sayıldığını denetler
- `test/kartlar_test.js`: `node kaynak/test/kartlar_test.js` her kartın örnek çözümle kurulduğunu denetler

Yazı tipi: Baloo 2 (SIL Open Font License), sayfaya gömülü.
