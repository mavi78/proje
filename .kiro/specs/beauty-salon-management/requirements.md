# Requirements Document

## Introduction

Bu proje, bayan kuaförü salonu işletmesi için kapsamlı bir web uygulaması ve API sistemi geliştirmeyi amaçlamaktadır. Sistem, online/telefon randevu sistemi, müşteri yönetimi, personel yönetimi, hizmet yönetimi, ödeme işlemleri, çalışma saatleri yönetimi, indirim sistemi, galeri yönetimi ve müşteri değerlendirme sistemi içeren tam entegre bir çözüm sunacaktır. Web uygulaması Next.js ile geliştirilecek ve NestJS tabanlı API ile haberleşecektir.

## Requirements

### Requirement 1

**User Story:** Kayıtlı/kayıtsız müşteri olarak, online randevu alabilmek istiyorum, böylece salon saatlerinde aramak zorunda kalmam.

#### Acceptance Criteria

1. WHEN müşteri randevu sayfasını açtığında THEN sistem hizmetleri ve salon çalışma saatleri içinde mevcut tarih/saatleri gösterecektir
2. WHEN müşteri hizmet, tarih ve saat seçtiğinde THEN sistem çakışma kontrolü yapmadan randevuyu "beklemede" olarak kaydedecektir
3. WHEN randevu kaydedildiğinde THEN sistem müşteriye onay isteyecek ve onaylandığında takip numarası verecektir
4. IF müşteri kayıtlı ise THEN profil sayfasında randevu geçmişini ve durumunu görebilecektir
5. IF müşteri kayıtsız ise THEN takip numarası ile randevusunu takip edebilecektir

### Requirement 2

**User Story:** Kayıtlı/kayıtsız müşteri olarak, telefonla randevu alabilmek istiyorum, böylece farklı kanallardan hizmet alabilirim.

#### Acceptance Criteria

1. WHEN müşteri telefonla aradığında THEN yönetici/çalışan ad, soyad ve telefon numarasını girecektir
2. IF müşteri kayıtlı ise THEN sistem müşteri bilgilerini otomatik getirecek ve randevuyu oluşturacaktır
3. IF müşteri kayıtsız ise THEN sistem üye olmadan randevu oluşturmasına izin verecektir
4. WHEN randevu oluşturulduktan sonra THEN sistem randevuyu "onaylandı" olarak kaydedecektir
5. IF bildirim gönder seçilirse THEN sistem takip numarasını SMS/email ile gönderecektir

### Requirement 3

**User Story:** Yönetici/çalışan olarak, randevu onay sistemini yönetebilmek istiyorum, böylece salon kapasitesini kontrol edebilirim.

#### Acceptance Criteria

1. WHEN müşteri online randevu oluşturduğunda THEN sistem veriyi "beklemede" olarak kaydedecek ve yönetici/çalışana SMS/email/WebSocket ile bildirim gönderecektir
2. WHEN yönetici/çalışan randevular sayfasına gittiğinde THEN sistem günlük, haftalık, aylık randevuları gösterecektir
3. WHEN beklemede randevu varsa THEN sistem randevu tarih, saat, hizmet, müşteri ad/soyad/telefon bilgilerini gösterecektir
4. IF tarih, saat ve hizmet uygunsa THEN yönetici/çalışan randevuyu onaylayabilecektir
5. IF çakışma varsa THEN sistem uyarı verecek ancak yönetici/çalışan yine de onaylayabilecektir

### Requirement 4

**User Story:** Yönetici/çalışan olarak, randevu değişikliklerini yönetebilmek istiyorum, böylece esnek hizmet sunabilirim.

#### Acceptance Criteria

1. WHEN yönetici/çalışan randevu tarih/saat değişikliği yaptığında THEN sistem müşteriye SMS/email/WebSocket ile bildirim gönderecektir
2. WHEN randevuya personel atanması gerektiğinde THEN yönetici/çalışan personeli atayabilecektir
3. WHEN sistem kullanıldığında THEN tek takvim uygulaması olacaktır
4. WHEN randevu iptal edildiğinde THEN sistem müşteriyi otomatik bilgilendirecektir
5. WHEN randevu durumu değiştiğinde THEN sistem gerçek zamanlı güncelleme yapacaktır

### Requirement 5

**User Story:** Yönetici olarak, salon işletmesini yönetebilmek istiyorum, böylece operasyonel kontrolü sağlayabilirim.

#### Acceptance Criteria

1. WHEN yönetici giriş yaptığında THEN sistem yönetici dashboard'unu gösterecektir
2. WHEN çalışma saatleri belirlendiğinde THEN yönetici gün ve saat aralığı girebilecektir (örn: Pazartesi 09:00-19:00)
3. WHEN özel günler için çalışma saati belirlendiğinde THEN yönetici özel tarih ve saat aralığı girebilecektir (örn: 14.02.2025 09:00-23:30)
4. WHEN indirim yönetimi gerektiğinde THEN yönetici indirimleri oluşturabilir, düzenleyebilir ve silebilecektir
5. WHEN müşteri bilgileri yönetimi gerektiğinde THEN yönetici müşteri ekleme, güncelleme ve silme işlemlerini yapabilecektir

### Requirement 6

**User Story:** Çalışan olarak, kendi çalışma alanımı yönetebilmek istiyorum, böylece verimli çalışabilirim.

#### Acceptance Criteria

1. WHEN çalışan giriş yaptığında THEN sistem çalışan dashboard'unu gösterecektir
2. WHEN çalışan randevularını kontrol ettiğinde THEN sistem o günkü randevularını kronolojik sırada gösterecektir
3. WHEN çalışan müşteri bilgilerine eriştiğinde THEN sistem müşteri bilgilerini sadece görüntüleme modunda sunacaktır
4. WHEN çalışan müşteri bilgilerini değiştirmek istediğinde THEN sistem buna izin vermeyecektir
5. WHEN çalışan müsait olmadığında THEN sistem randevu takviminde o zamanları bloke edebilecektir

### Requirement 7

**User Story:** Yönetici/çalışan olarak, ödeme işlemlerini yönetebilmek istiyorum, böylece finansal süreçleri takip edebilirim.

#### Acceptance Criteria

1. WHEN müşterinin işlemi bittiğinde THEN sistem ödeme sayfasına yönlendirecektir
2. WHEN ödeme sayfası açıldığında THEN sistem randevu oluştururken seçilen hizmetleri otomatik getirecektir
3. WHEN hizmet ekleme/çıkarma yapıldığında THEN yönetici/çalışan hizmetleri düzenleyebilecek ve toplam tutar güncellenecektir
4. WHEN indirim uygulanacağında THEN sistem önceden belirlenen indirimleri listeden seçme imkanı sunacaktır
5. WHEN ödeme tamamlandığında THEN sistem havale/EFT veya kart seçenekleri sunacak ve işlemi veri tabanına kaydedecektir

### Requirement 8

**User Story:** Yönetici/çalışan olarak, müşteri notlarını yönetebilmek istiyorum, böylece müşteri hizmet kalitesini artırabilirim.

#### Acceptance Criteria

1. WHEN randevu tamamlandığında THEN yönetici/çalışan müşteri için not ekleyebilecektir
2. WHEN müşteri notları görüntülendiğinde THEN sadece yönetici ve çalışanlar bu notları görebilecektir
3. WHEN müşteri sisteme girdiğinde THEN müşteri kendi notlarını göremeyecektir
4. WHEN müşteri geçmişi incelendiğinde THEN yönetici/çalışan önceki notları görebilecek ve yeni not ekleyebilecektir
5. WHEN not ekleme/düzenleme yapıldığında THEN sistem not tarihini ve ekleyen kişiyi kaydedecektir

### Requirement 9

**User Story:** Müşteri olarak, salon çalışmalarını görebilmek istiyorum, böylece hizmet kalitesi hakkında fikir sahibi olabilirim.

#### Acceptance Criteria

1. WHEN müşteri web sitesini ziyaret ettiğinde THEN sistem galeri sayfasını sunacaktır
2. WHEN galeri sayfası açıldığında THEN sistem resim ve video olmak üzere iki ayrı sekme gösterecektir
3. WHEN yönetici galeri yönetimi yaptığında THEN sistem resim ve video yükleme, düzenleme ve silme imkanı sunacaktır
4. WHEN galeri içeriği görüntülendiğinde THEN sistem responsive tasarım ile tüm cihazlarda uyumlu gösterecektir
5. WHEN galeri güncellendiğinde THEN sistem yeni içerikleri otomatik olarak yayınlayacaktır

### Requirement 10

**User Story:** Müşteri olarak, aldığım hizmet için değerlendirme yapabilmek istiyorum, böylece deneyimimi paylaşabilirim.

#### Acceptance Criteria

1. WHEN müşteri hizmet aldıktan sonra THEN sistem değerlendirme yapma imkanı sunacaktır
2. WHEN müşteri yorum yazacağında THEN sistem yorum metni ve puanlama (1-5 yıldız) seçenekleri sunacaktır
3. WHEN yorum yayınlandığında THEN sistem müşteri adını ve soyadını gizleyerek (örn: A**_ K_**) gösterecektir
4. WHEN yorumlar görüntülendiğinde THEN sistem onaylanmış yorumları hizmet bazında listeleyecektir
5. WHEN yorum moderasyonu gerektiğinde THEN yönetici yorumları onaylayabilir veya reddedebilecektir

### Requirement 11

**User Story:** Sistem yöneticisi olarak, güvenli ve ölçeklenebilir bir platform istiyorum, böylece müşteri verilerini koruyabilir ve sistem performansını garanti edebilirim.

#### Acceptance Criteria

1. WHEN kullanıcı giriş yaptığında THEN sistem JWT tabanlı kimlik doğrulama ve yetkilendirme uygulayacaktır
2. WHEN hassas veriler işlendiğinde THEN sistem HTTPS, CSRF koruması, Helmet ve CORS uygulayacaktır
3. WHEN veri tabanı işlemleri yapıldığında THEN sistem Prisma ORM ile SQL injection koruması sağlayacaktır
4. WHEN şifre işlemleri yapıldığında THEN sistem bcrypt ile şifreleme uygulayacaktır
5. WHEN API dokümantasyonu gerektiğinde THEN sistem Swagger entegrasyonu sunacaktır

**Performance Targets:**

- API Endpoints: < 200ms (95th percentile) for authentication, < 500ms for appointment creation
- Database: Query response time < 100ms (95th percentile)
- Cache: Hit rate > 85%
- WebSocket: Connection establishment < 500ms, message delivery < 50ms

### Requirement 12

**User Story:** Kullanıcı olarak, gerçek zamanlı bildirimler almak istiyorum, böylece randevu durumum hakkında anında haberdar olabilirim.

#### Acceptance Criteria

1. WHEN randevu durumu değiştiğinde THEN sistem WebSocket ile gerçek zamanlı bildirim gönderecektir
2. WHEN SMS/email bildirimi gönderildiğinde THEN sistem uygun formatta mesaj hazırlayacaktır
3. WHEN sistem yoğunluğu değiştiğinde THEN kullanıcılar gerçek zamanlı güncelleme alacaktır
4. WHEN bağlantı sorunu olduğunda THEN sistem otomatik yeniden bağlanma deneyecektir
5. WHEN bildirim tercihleri değiştirildiğinde THEN sistem kullanıcı tercihlerini saklayacaktır
