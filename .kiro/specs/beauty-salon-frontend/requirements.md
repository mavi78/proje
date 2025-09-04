# Frontend Requirements Document

## Introduction

Bu proje, beauty salon management sisteminin frontend kısmını Next.js 15, Tailwind CSS v4, ShadCN/UI ve Framer Motion kullanarak geliştirmeyi amaçlamaktadır. Modern, şık ve kullanıcı dostu bir arayüz ile bayan kuaförü salonu için kapsamlı bir web uygulaması oluşturulacaktır. Sistem, mevcut NestJS backend API'si ile tam entegre çalışacak ve responsive tasarım ile tüm cihazlarda mükemmel performans sunacaktır.

## Requirements

### Requirement 1

**User Story:** Müşteri olarak, modern ve şık bir web sitesi arayüzü görmek istiyorum, böylece salon hakkında güven duyabilirim.

#### Acceptance Criteria

1. WHEN müşteri web sitesini ziyaret ettiğinde THEN sistem rose gold, lavender ve champagne gold renk paletini kullanarak lüks bir tasarım sunacaktır
2. WHEN sayfa yüklendiğinde THEN sistem Framer Motion ile zarif giriş animasyonları gösterecektir
3. WHEN müşteri sayfada gezindiğinde THEN sistem responsive tasarım ile tüm cihazlarda (mobil, tablet, desktop) uyumlu görünüm sağlayacaktır
4. WHEN müşteri etkileşimde bulunduğunda THEN sistem ShadCN/UI componentleri ile tutarlı ve erişilebilir arayüz elementleri sunacaktır
5. WHEN sayfa içeriği yüklendiğinde THEN sistem Next.js 15 Server Components ile optimize edilmiş performans sağlayacaktır

### Requirement 2

**User Story:** Kayıtlı/kayıtsız müşteri olarak, online randevu alabilmek istiyorum, böylece salon saatlerinde aramak zorunda kalmam.

#### Acceptance Criteria

1. WHEN müşteri randevu sayfasını açtığında THEN sistem hizmetleri ve salon çalışma saatleri içinde mevcut tarih/saatleri gösterecektir
2. WHEN müşteri hizmet, tarih ve saat seçtiğinde THEN sistem React Hook Form ve Zod ile form validasyonu yapacaktır
3. WHEN randevu kaydedildiğinde THEN sistem müşteriye onay isteyecek ve onaylandığında takip numarası gösterecektir
4. IF müşteri kayıtlı ise THEN profil sayfasında randevu geçmişini ve durumunu görebilecektir
5. IF müşteri kayıtsız ise THEN takip numarası ile randevusunu takip edebilecektir

### Requirement 3

**User Story:** Yönetici/çalışan olarak, randevu onay sistemini yönetebilmek istiyorum, böylece salon kapasitesini kontrol edebilirim.

#### Acceptance Criteria

1. WHEN müşteri online randevu oluşturduğunda THEN sistem veriyi "beklemede" olarak kaydedecek ve yönetici/çalışana gerçek zamanlı bildirim gösterecektir
2. WHEN yönetici/çalışan randevular sayfasına gittiğinde THEN sistem günlük, haftalık, aylık randevuları TanStack Table ile gösterecektir
3. WHEN beklemede randevu varsa THEN sistem randevu tarih, saat, hizmet, müşteri bilgilerini gösterecektir
4. IF tarih, saat ve hizmet uygunsa THEN yönetici/çalışan randevuyu onaylayabilecektir
5. IF çakışma varsa THEN sistem uyarı verecek ancak yönetici/çalışan yine de onaylayabilecektir

### Requirement 4

**User Story:** Yönetici/çalışan olarak, randevu değişikliklerini yönetebilmek istiyorum, böylece esnek hizmet sunabilirim.

#### Acceptance Criteria

1. WHEN yönetici/çalışan randevu tarih/saat değişikliği yaptığında THEN sistem müşteriye gerçek zamanlı bildirim gösterecektir
2. WHEN randevuya personel atanması gerektiğinde THEN yönetici/çalışan personeli atayabilecektir
3. WHEN sistem kullanıldığında THEN tek takvim uygulaması olacaktır
4. WHEN randevu iptal edildiğinde THEN sistem müşteriyi otomatik bilgilendirecektir
5. WHEN randevu durumu değiştiğinde THEN sistem gerçek zamanlı güncelleme yapacaktır

### Requirement 5

**User Story:** Yönetici olarak, salon işletmesini yönetebilmek istiyorum, böylece operasyonel kontrolü sağlayabilirim.

#### Acceptance Criteria

1. WHEN yönetici giriş yaptığında THEN sistem yönetici dashboard'unu gösterecektir
2. WHEN çalışma saatleri belirlendiğinde THEN yönetici gün ve saat aralığı girebilecektir (örn: Pazartesi 09:00-19:00)
3. WHEN özel günler için çalışma saati belirlendiğinde THEN yönetici özel tarih ve saat aralığı girebilecektir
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

**User Story:** Kullanıcı olarak, güvenli ve performanslı bir platform kullanabilmek istiyorum, böylece verilerim korunmuş olsun ve hızlı deneyim yaşayabilirim.

#### Acceptance Criteria

1. WHEN kullanıcı giriş yaptığında THEN sistem JWT tabanlı kimlik doğrulama ve yetkilendirme uygulayacaktır
2. WHEN hassas veriler işlendiğinde THEN sistem HTTPS, CSRF koruması ve güvenli header'lar kullanacaktır
3. WHEN sayfa yüklendiğinde THEN sistem 3 saniye içinde First Contentful Paint gerçekleştirecektir
4. WHEN kullanıcı navigasyon yaptığında THEN sistem client-side routing ile anında geçiş sağlayacaktır
5. WHEN veriler yüklendiğinde THEN sistem TanStack Query ile cache stratejisi uygulayacaktır

### Requirement 12

**User Story:** Sistem yöneticisi olarak, güvenli ve ölçeklenebilir bir platform istiyorum, böylece müşteri verilerini koruyabilir ve sistem performansını garanti edebilirim.

#### Acceptance Criteria

1. WHEN kullanıcı giriş yaptığında THEN sistem JWT tabanlı kimlik doğrulama ve yetkilendirme uygulayacaktır
2. WHEN hassas veriler işlendiğinde THEN sistem HTTPS, CSRF koruması ve güvenli header'lar kullanacaktır
3. WHEN sayfa yüklendiğinde THEN sistem 3 saniye içinde First Contentful Paint gerçekleştirecektir
4. WHEN kullanıcı navigasyon yaptığında THEN sistem client-side routing ile anında geçiş sağlayacaktır
5. WHEN veriler yüklendiğinde THEN sistem TanStack Query ile cache stratejisi uygulayacaktır

### Requirement 13

**User Story:** Kullanıcı olarak, gerçek zamanlı bildirimler almak istiyorum, böylece randevu durumum hakkında anında haberdar olabilirim.

#### Acceptance Criteria

1. WHEN randevu durumu değiştiğinde THEN sistem WebSocket ile gerçek zamanlı bildirim gönderecektir
2. WHEN bildirim geldiğinde THEN sistem toast notification gösterecektir
3. WHEN sistem yoğunluğu değiştiğinde THEN kullanıcılar gerçek zamanlı güncelleme alacaktır
4. WHEN bağlantı sorunu olduğunda THEN sistem otomatik yeniden bağlanma deneyecektir
5. WHEN bildirim tercihleri değiştirildiğinde THEN sistem kullanıcı tercihlerini saklayacaktır
