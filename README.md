# ACURARE – Yapay Zeka Çağında Germline Varyant Analizi

Acıbadem Mehmet Ali Aydınlar Üniversitesi Nadir Hastalıklar ve Yetim İlaçlar Uygulama ve Araştırma Merkezi (ACURARE) tarafından 26-28 Mart 2027'de düzenlenen üç günlük, yüz yüze kursun web sitesi.

## İçerik

| Yol | Açıklama |
| --- | --- |
| `dist/index.html` | Ana sayfa: kurs tanıtımı, günlük program, kurs ekibi, kayıt ve fatura bilgileri |
| `dist/sss.html` | Sıkça sorulan sorular |
| `dist/bursiyer.html` | Bursiyer başvuru formu |
| `dist/iletisim.html` | İletişim ve kampüs adresi |
| `dist/style.css`, `dist/site.js`, `dist/bursiyer.js` | Stil ve etkileşimler (harici bağımlılık yok) |
| `dist/assets/` | Logolar, görseller ve indirilebilir kurs programı (PDF) |
| `server.py` | Siteyi yerelde sunan ve bursiyer başvurularını kaydeden Flask sunucusu |

Site, derleme adımı gerektirmeyen statik HTML/CSS/JavaScript dosyalarından oluşur.

## Yerelde çalıştırma

```bash
python3 -m pip install -r requirements.txt
python3 server.py
```

Ardından <http://127.0.0.1:8764> adresini açın.

## Bursiyer başvuru formu hakkında

`dist/` klasörü herhangi bir statik barındırma hizmetinde yayınlanabilir; ancak bursiyer başvuru formu belgeleri `/api/bursiyer` adresine gönderir ve bu adres yalnızca `server.py` çalışırken yanıt verir. Sunucu yalnızca `localhost` üzerinden gelen istekleri kabul eder ve başvuruları depoya dahil edilmeyen `basvurular/` klasörüne kaydeder.

## İletişim

acurare@acibadem.edu.tr
