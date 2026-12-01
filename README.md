# ACURARE – Yapay Zeka Çağında Germline Varyant Analizi

Acıbadem Mehmet Ali Aydınlar Üniversitesi Nadir Hastalıklar ve Yetim İlaçlar Uygulama ve Araştırma Merkezi (ACURARE) tarafından 26-28 Mart 2027'de düzenlenen üç günlük, yüz yüze kursun web sitesi.

**Canlı site:** <https://grllgrll.github.io/acurare-kurs-web/>

## İçerik

| Yol | Açıklama |
| --- | --- |
| `dist/index.html` | Ana sayfa: kurs tanıtımı, günlük program, kurs ekibi, kayıt ve fatura bilgileri |
| `dist/sss.html` | Sıkça sorulan sorular |
| `dist/bursiyer.html` | Bursiyer başvuru formu |
| `dist/ulasim-konaklama.html` | Kampüse ulaşım, çevredeki oteller ve gezilecek yerler |
| `dist/iletisim.html` | İletişim ve kampüs adresi |
| `dist/style.css`, `dist/ulasim.css`, `dist/site.js`, `dist/bursiyer.js` | Stil ve etkileşimler (harici bağımlılık yok) |
| `dist/assets/` | Logolar, görseller, harita ve indirilebilir kurs programı (PDF) |
| `server.py` | Siteyi yerelde sunan ve bursiyer başvurularını kaydeden Flask sunucusu |
| `.github/workflows/pages.yml` | `dist/` klasörünü GitHub Pages'e yayınlayan iş akışı |

Site, derleme adımı gerektirmeyen statik HTML/CSS/JavaScript dosyalarından oluşur.

## Yayınlama

`main` dalına yapılan her gönderimde `dist/` klasörü GitHub Pages'e otomatik olarak yayınlanır.

## Yerelde çalıştırma

```bash
python3 -m pip install -r requirements.txt
python3 server.py
```

Ardından <http://127.0.0.1:8764> adresini açın.

## Bursiyer başvuru formu hakkında

Form, açıldığı adrese göre iki şekilde çalışır (`dist/bursiyer.js`):

- **Canlı sitede** başvuru e-posta ile yapılır. Form, bilgileri içeren bir e-posta taslağını `acurare@acibadem.edu.tr` adresine açar; başvuran özgeçmişini ve motivasyon mektubunu bu e-postaya ekleyip gönderir.
- **Yerelde** (`localhost`, `server.py` çalışırken) belgeler `/api/bursiyer` adresine yüklenir ve depoya dahil edilmeyen `basvurular/` klasörüne kaydedilir. Sunucu yalnızca `localhost` üzerinden gelen istekleri kabul eder.

## İletişim

acurare@acibadem.edu.tr
