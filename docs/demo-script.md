# Cloud Study Planner · Demo Recording Script

**Hedef** · 9 dakika 30 saniye. Video üst sınırı 10 dakika. Yeni frontend sürümünü ve GA4 Realtime olayını çekimden önce doğrula.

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

- **Ekran** · Üretim SWA → **Documents** → önce **Allow browser analytics**, sonra **Upload file**. AWS S3 → proje belge bucket’ı → **Permissions** ve **Properties → Event notifications**. CloudWatch → processor log grubu.
- **Kriter ve kanıt** · Başarılı yükleme, public access block, ObjectCreated → Lambda, CloudWatch işlem sonucu, `READY` ve **Download**. Nesne anahtarını veya imzalı bağlantıyı gösterme.
- **Anlatım** · “Uygulama kısa süre geçerli bir yükleme izni oluşturuyor. Tarayıcı dosyayı doğrudan özel S3 bucket’ına gönderiyor. S3 nesne oluşunca processor Lambda’yı çağırıyor. İşleyici dosya boyutunu, türünü ve başlık baytlarını kontrol edip durumu DynamoDB’ye yazıyor. READY olduğunda kullanıcı aynı yetkili oturumdan dosyayı indirebiliyor.”
- **Alternatif** · Yeni dosya gecikirse **Check document status** ile yenile. Önceden yüklenmiş sentetik bir dosyanın gerçek `READY` durumu, ilgili logu ve indirmesiyle akışı göster. Yeni yüklemenin durumunu doğru söyle.

## 04:00–04:45 · Tarayıcı GA4 olayı

- **Ekran** · GA4 → **Reports → Realtime → Event count by Event name**. `document_upload_completed` satırını göster. Süre kalırsa aynı kartta `task_created` ve `task_completed` olaylarını göster.
- **Kriter ve kanıt** · Başarılı S3 yüklemesi sonrası tarayıcının ürettiği özel olay.
- **Anlatım** · “Tarayıcıda isteğe bağlı analitiği açtım. S3 başarılı yanıt verdikten sonra Google etiketi bu özel olayı gönderiyor. Olay, dosya adını veya Entra kimliğini içermiyor. Görev olayları ayrı olarak Lambda’dan Measurement Protocol üzerinden geliyor.”
- **Alternatif** · GA4 gecikirse altyapı bölümüne geç ve kapanıştan önce tekrar bak. Daha önce doğrulanmış gerçek Realtime kaydını kullanabilirsin. Yalnız istemci olayı görülüyorsa, Realtime kanıtının beklemede olduğunu açıkça belirt ve çekim sonrası doğrulanmış bölümü yeniden kaydet.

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

- **Ekran** · Redakte edilmiş AWS Cost Explorer ve Azure Cost Analysis görüntüleri, AWS ve Azure bütçe ayarları, README → Known Limitations.
- **Kriter ve kanıt** · Tarih aralığıyla gerçek harcama, AWS/Azure bütçeleri, düşük maliyet tasarımı ve iyileştirme.
- **Anlatım** · “Bu iki görüntü proje döneminin gerçekleşen maliyetini gösteriyor. İki bulutta da 5 dolarlık aylık bildirim bütçesi var. Statik hosting ve olayla çalışan Lambda iş yükü sürekli çalışan altyapı gerektirmiyor. Bir sonraki iyileştirmede indirilen nesneyi doğrulanmış sürüme bağlarım. Kaydı ve kanıtları sakladıktan sonra onaylı temizlik sürecini uygularız.”
- **Alternatif** · Faturalandırma gecikirse tarihli bütçe göstergelerini ayrı sun ve dönem toplamının henüz kapanmadığını söyle. Gerçek maliyet ekranlarını edinince kapanış bölümünü güncelle.

Videoyu 10 dakikayı aşmadan dışa aktar. Yetkili YouTube unlisted, OneDrive veya Google Drive bağlantısını test et ve README’deki video yer tutucusunu değiştir.
