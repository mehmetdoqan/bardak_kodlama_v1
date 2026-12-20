# Bardak Robotu 5x5

Bu dalda (`robot-5x5`) bardaklarla kodlamanın yeni bir oyunu var. 5x5 karelik matta tekerlekli, kaldıraçlı bir robot gezer (2.5D: mat eğik, bardaklar üç boyutlu); çocukların yazdığı koda göre bardağın olduğu kareye gider, bardağı alır, yıldızlı hedef kareye taşır ve bırakır. Halkalı mat ve robot kollu ilk oyun `main` dalında duruyor: https://mehmetdoqan.github.io/bardak_kodlama_v1/

- **Oynamak:** `index.html` dosyasını Chrome veya Edge ile aç. İnternet gerekmez.
- **Komutlar:** İleri, Sola dön, Sağa dön (Doc robotu gibi) ya da Ayarlar'dan Yön okları (Yukarı, Aşağı, Sola, Sağa); ayrıca Al, Bırak ve Tekrar (×2-9).
- **Bölümler:** 30 bölüm, 6 grup: Düz git, Bir kez dön, Dönüşler, İki bardak, Kayalar, Kule.
- **Kod şeridi:** Komutlar dokunarak ya da sürükleyerek eklenir; satırlar sürüklenerek taşınır, şeridin dışına bırakılınca silinir.
- **Modlar:** Bölümler (kod yaz ya da Kumanda) ve Serbest (bardak, hedef, kaya ve robotu kendin yerleştir).
- **Eğitmen bölümü:** açık bölümün en kısa örnek çözümünü yükler.

Ayrıntılı kullanım: `OKU.txt`.

## Kaynak

`python3 kaynak/build.py` parçaları birleştirip `index.html` dosyasını yeniden yazar.

- `src/logic.js`: kurallar (hareket, alma, bırakma, kule, en kısa çözümü bulan arama)
- `src/scene.js`: 2.5D sahne (perspektifli mat, bardaklar, kayalar, hedef tabelaları, kaldıraçlı robot)
- `src/render.js`: küçük kule simgeleri ve renkler
- `src/icons.js`: komut simgeleri
- `src/levels.js`: 30 bölüm ve örnek çözümleri (`node kaynak/tools/gen.js` ile üretilir)
- `src/app.js`, `src/index.tpl.html`: ekran ve düğmeler
- `test/bolumler_test.js`: `node kaynak/test/bolumler_test.js` her bölümün örnek çözümünü denetler
- `test/ekran_test.js`: `node kaynak/test/ekran_test.js index.html` sayfayı sahte bir tarayıcıda oynatır

Yazı tipi: Baloo 2 (SIL Open Font License), sayfaya gömülü.
