# Cloud Study Planner · Demo Recording Script

**Hedef** · 9 dakika 30 saniye. Video üst sınırı 10 dakika. 13 Aralık 2026 doğrulamasını çekim sırasında oluşan yeni olaylardan ayrı anlat.

## Çekim hazırlığı

- Erişimine izin verilmiş demo hesabını ve gerçek kişisel veri içermeyen küçük bir PDF veya PNG dosyasını hazırla. İki hesapla izolasyonu ayrıca prova et.
- [Üretim uygulaması](https://calm-cliff-042126f0f.3.azurestaticapps.net/), README diyagramı, GA4 Realtime, S3, CloudWatch, GitHub Actions ve gerçek maliyet ekran görüntülerini ayrı sekmelerde sıraya koy.
- Giriş ekranında yalnız güvenli, maskelenmiş bölümü kaydet. Parola, onay kodu, e-posta, abonelik bilgisi, Terraform state içeriği, secret değeri ve imzalı URL görünmesin. Herhangi bir kayıt gecikirse aşağıdaki gerçek kanıtı kullan. Başarı gözlenmediyse bunu belirt.

## 00:00–00:55 · Fikir ve mimari

- **Ekran** · GitHub README → Architecture Diagram. Azure, AWS ve GA4 sınırlarını göster.
- **Kriter ve kanıt** · İki bulutta çalışan bileşenler, tarayıcıdan AWS API’ye bağlantı ve S3 olay yolu.
- **Anlatım** · “Cloud Study Planner, öğrencilerin ders görevlerini ve dosyalarını tek yerde tutan küçük bir uygulama. Azure Static Web Apps tarayıcı arayüzünü sunuyor. Entra ID kullanıcı girişini sağlıyor. Tarayıcı aldığı erişim belirteciyle AWS API’yi çağırıyor. Görevler DynamoDB’de kalıyor. Dosyalar özel S3 bucket’ına yükleniyor. Dosya oluşunca ayrı bir Lambda çalışıyor.”
- **Alternatif** · Mermaid işlemeyi bekliyorsa README’deki servis tablosu ve önceden kaydedilmiş gerçek diyagram görüntüsü ile aynı bağlantıları göster.

## 00:55–02:20 · Entra girişi ve kalıcı görev

- **Ekran** · Üretim SWA → **Sign in** → çalışma alanı → görev listesi.
- **Kriter ve kanıt** · Entra oturumu, API ve veritabanı. “Demo study task” adlı sentetik görevi oluştur, sayfayı yenile ve görevi tamamla. Yenileme sonrasında görevin hâlâ listede olduğunu göster.
- **Anlatım** · “Entra oturumundan sonra uygulama API için kapsamlı bir token alıyor. API Gateway bu belirteci ve erişim kapsamını doğruluyor. Bir görev oluşturuyorum. Sayfayı yenilediğimde görev DynamoDB’den tekrar geliyor. Şimdi tamamlandı olarak işaretliyorum.”
- **Alternatif** · MFA gecikirse daha önce aynı hesapla başarıyla tamamlanmış girişin güvenli bölümünü göster, ardından açık demo oturumunda canlı görevi oluştur. Erişim yoksa yetkili provanın gerçek kaydını kullan.

## 02:20–04:00 · Özel yükleme, S3 olayı ve indirme

- **Ekran** · Üretim SWA → **Study files** → önce **Allow browser analytics**, sonra **Upload file**. AWS S3 → proje belge bucket’ı → **Permissions** ve **Properties → Event notifications**. CloudWatch → processor log grubu.
- **Kriter ve kanıt** · Başarılı yükleme, public access block, ObjectCreated → Lambda, CloudWatch işlem sonucu, `READY` ve **Download**. Nesne anahtarını veya imzalı bağlantıyı gösterme.
- **Anlatım** · “Uygulama kısa süre geçerli bir yükleme izni oluşturuyor. Tarayıcı dosyayı doğrudan özel S3 bucket’ına gönderiyor. S3 nesne oluşunca processor Lambda’yı çağırıyor. İşleyici dosya boyutunu, türünü ve başlık baytlarını kontrol edip durumu DynamoDB’ye yazıyor. READY olduğunda kullanıcı aynı yetkili oturumdan dosyayı indirebiliyor.”
- **Alternatif** · Yeni dosya gecikirse **Check document status** ile yenile. Önceden yüklenmiş sentetik bir dosyanın gerçek `READY` durumu, ilgili logu ve indirmesiyle akışı göster. Yeni yüklemenin durumunu doğru söyle.

## 04:00–04:45 · Tarayıcı GA4 olayı

- **Ekran** · GA4 → **Reports → Realtime → Event count by Event name**. `document_upload_completed` satırını göster. Süre kalırsa aynı kartta `task_created` ve `task_completed` olaylarını göster.
- **Kriter ve kanıt** · 13 Aralık 2026’da GA4 Realtime ekranında tarayıcıdan gelen `document_upload_completed` sayısı 1 olarak görüldü. Backend kaynaklı `task_created` ve `task_completed` olayları da görüntülendi.
- **Anlatım** · “Tarayıcı analitiğine izin verdim. S3 yüklemeyi kabul edince tarayıcı document_upload_completed olayını gönderiyor. Bu olay yüklemenin başarılı olduğunu gösteriyor. READY durumunu ayrıca Lambda belirliyor. Görev oluşturma ve tamamlama olayları ise backend üzerinden geliyor.”
- **Alternatif** · Realtime gecikirse kapanıştan önce tekrar kontrol et. Gerekirse [13 Aralık tarihli GA4 görüntüsünü](evidence/ga4-realtime.png) tarihiyle göster. Görüntü elinde yoksa yeni olay rapora ulaştığında bu bölümü tekrar kaydet.

## 04:45–06:10 · Terraform, bulutlar ve remote state

- **Ekran** · GitHub → `infra/bootstrap`, `infra/azure`, `infra/aws`, `infra/cicd` ve `backend.tf` dosyaları. Azure Portal → proje SWA **Overview**. AWS S3 → state bucket **Properties** ve **Permissions**.
- **Kriter ve kanıt** · Terraform kapsamı, iki bulut, uzaktan state, şifreleme, sürümleme ve kilit yapılandırması.
- **Anlatım** · “Dört Terraform kökü state, AWS, Azure ve CI/CD kimliklerini yönetiyor. S3 state bucket’ı ayrı, sürümlü ve şifreli. Terraform her stack için ayrı bir nesne anahtarı ve kilit dosyası kullanıyor. Azure altyapı değişiklikleri yetkili operatörce Terraform ile uygulanıyor. Azure uygulama yayını ise merge sonrasında otomatik.”
- **Alternatif** · Konsol gecikirse Terraform tanımlarını ve önceden alınmış gerçek bucket ayarlarını göster. State nesnesini açma.

## 06:10–07:55 · PR Plan, merge dağıtımı ve OIDC

- **Ekran** · GitHub → PR Checks → reviewed SHA için başarılı AWS Plan özeti → **Actions → Production Deployment** → AWS Plan, plan gate, Apply ve Azure deploy adımları. **Multi-Cloud OIDC Verification** sonuçlarını göster.
- **Kriter ve kanıt** · PR’da kontroller ve gerçek Plan, merge sonrasında yayın, iki buluta OIDC.
- **Anlatım** · “Pull request’te frontend, backend ve Terraform kontrolleri çalışıyor. Depo sahibi incelediği commit için AWS Plan’ı istiyor. Merge sonrasında workflow AWS’ye OIDC ile bağlanıyor. Kaydedilen plan yalnız izin verilen Lambda kod değişiklikleri için uygulanıyor. Azure OIDC oturumundan sonra frontend yayınlanıyor ve üretim uçları kontrol ediliyor.”
- **Alternatif** · Güncel çalıştırma gecikirse [PR #2 Plan](https://github.com/altunberg/cloud-study-planner/actions/runs/47661873104), [üretim dağıtımı](https://github.com/altunberg/cloud-study-planner/actions/runs/47662091701) ve [OIDC](https://github.com/altunberg/cloud-study-planner/actions/runs/47662091754) kanıtlarını önceki sürüm olarak tanıt. Güncel SHA ile karıştırma.

## 07:55–08:35 · Secrets Manager ve API koruması

- **Ekran** · AWS → Secrets Manager → proje analytics secret **Overview**. Değer ekranını açma. Uygunsa terminalde yalnız durum kodunu göster.
- **Komut** · `curl -sS -o /dev/null -w '%{http_code}\n' '<api-url>/tasks'`
- **Kriter ve kanıt** · Secret varlığı, çalışma anında erişim ve oturumsuz istek için HTTP 401.
- **Anlatım** · “Terraform secret kabını oluşturuyor. Lambda, Measurement Protocol kimlik bilgisini çalışma anında Secrets Manager’dan okuyup kısa süre saklıyor. Tarayıcı yalnız herkese açık Measurement ID’yi kullanıyor. Belirteçsiz görev isteği 401 dönüyor.”
- **Alternatif** · Terminal adımını kısaltmak için gerçek workflow smoke sonucunu göster.

## 08:35–09:30 · Maliyet, sınırlamalar ve kapanış

- **Ekran** · 1–13 Aralık 2026 tarihli [AWS Cost Explorer](evidence/aws-cost-explorer.png) ve [Azure Cost Analysis](evidence/azure-cost-analysis.png) görüntülerinde tarih aralığını ve sonuçları göster. Aylık bütçe uyarılarını ve README → Known Limitations bölümünü aç.
- **Kriter ve kanıt** · Tarih aralığıyla gerçek harcama, AWS/Azure bütçeleri, düşük maliyet tasarımı ve iyileştirme.
- **Anlatım** · “1–13 Aralık 2026 için AWS Cost Explorer’da on servisin toplam net tutarını yuvarlanmış olarak sıfır dolar gördüm. Bu ekrandan brüt harcama ve kredi miktarı ayrı ayrı hesaplanamıyor. Azure dönem için maliyet bildirmedi. Ödenecek tutar ve kullanılan kredi sıfır, kalan kredi 200 dolardı. 13 Aralık itibarıyla iki hesapta raporlanan toplam net tutar sıfır dolar. Nihai fatura henüz kesinleşmedi. İki sağlayıcıda da aylık 5 dolarlık bütçe uyarısı var. Bir sonraki geliştirmede indirmeyi dosyanın doğrulanmış sürümüne bağlarım. Kayıttan sonra onayla kaynakları temizleyeceğim.”
- **Alternatif** · Güncel tutarlar değişmişse yeni tarih ve kapsamı belirt. 13 Aralık verilerini tarihli görüntülerle ayrı göster. Görüntüler eksikse gerçek raporları açıp hassas alanları gizleyerek kaydet.

Videoyu 10 dakikayı aşmadan dışa aktar. Yetkili YouTube unlisted, OneDrive veya Google Drive bağlantısını test et ve README’deki video yer tutucusunu değiştir.
