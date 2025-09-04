# Beauty Salon Management System

Bayan kuaförü salonu işletmesi için kapsamlı bir web uygulaması ve API sistemi. Bu sistem, online/telefon randevu sistemi, müşteri yönetimi, personel yönetimi, hizmet yönetimi, ödeme işlemleri, çalışma saatleri yönetimi, indirim sistemi, galeri yönetimi ve müşteri değerlendirme sistemi içeren tam entegre bir çözüm sunar.

## 🚀 Özellikler

### 👥 Kullanıcı Yönetimi

- **Müşteriler**: Online randevu alma, takip, galeri görüntüleme, değerlendirme yapma
- **Çalışanlar**: Günlük randevu yönetimi, müşteri bilgileri, müsaitlik yönetimi
- **Yöneticiler**: Tam sistem kontrolü, kullanıcı yönetimi, iş analitiği

### 📅 Randevu Sistemi

- Online ve telefon ile randevu alma
- Gerçek zamanlı müsaitlik kontrolü
- Çakışma tespiti ve onay sistemi
- Randevu değişiklik ve iptal işlemleri

### 💳 Ödeme Yönetimi

- Entegre ödeme sistemi
- İndirim yönetimi
- Ödeme geçmişi takibi

### 🎨 Galeri ve Değerlendirmeler

- Resim ve video galerisi
- Müşteri değerlendirme sistemi
- Moderasyon özellikleri

### 🔔 Gerçek Zamanlı Bildirimler

- WebSocket tabanlı canlı güncellemeler
- SMS/Email bildirimleri
- Bildirim tercihleri yönetimi

## 🛠 Teknoloji Stack

### Frontend

- **Next.js 15+**: React framework with App Router, Server Components
- **TypeScript**: Type safety
- **ShadCN/UI**: Modern UI component library
- **TailwindCSS**: Utility-first CSS framework
- **Zustand**: Client state management
- **TanStack Query**: Server state management
- **Socket.io Client**: Real-time communication

### Backend

- **NestJS**: Progressive Node.js framework
- **PostgreSQL**: Primary database
- **Prisma ORM**: Type-safe database client
- **Redis**: Caching and session storage
- **JWT**: Authentication
- **Socket.io**: WebSocket server
- **Swagger**: API documentation

## 🐳 Docker ile Geliştirme Ortamı

### Ön Gereksinimler

- [Docker Desktop](https://www.docker.com/products/docker-desktop/)
- [Git](https://git-scm.com/)

### Hızlı Başlangıç

1. **Repository'yi klonlayın:**

   ```bash
   git clone <repository-url>
   cd beauty-salon-management
   ```

2. **Geliştirme ortamını başlatın:**

   **Windows (PowerShell):**

   ```powershell
   .\scripts\docker-dev.ps1 start
   ```

   **Linux/macOS:**

   ```bash
   ./scripts/docker-dev.sh start
   ```

3. **Uygulamaya erişin:**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:3001
   - API Dokümantasyonu: http://localhost:3001/api/docs

### Geliştirme Araçları ile Başlatma

Prisma Studio ve pgAdmin gibi geliştirme araçlarını da başlatmak için:

**Windows:**

```powershell
.\scripts\docker-dev.ps1 start-tools
```

**Linux/macOS:**

```bash
./scripts/docker-dev.sh start-tools
```

**Ek Araçlar:**

- Prisma Studio: http://localhost:5555
- pgAdmin: http://localhost:8080

## 📋 Kullanılabilir Komutlar

### Docker Yönetimi

| Komut            | Açıklama                                       |
| ---------------- | ---------------------------------------------- |
| `start`          | Temel servisleri başlat                        |
| `start-tools`    | Tüm servisleri ve geliştirme araçlarını başlat |
| `stop`           | Tüm servisleri durdur                          |
| `restart`        | Servisleri yeniden başlat                      |
| `status`         | Servis durumlarını göster                      |
| `logs [service]` | Logları görüntüle                              |
| `cleanup`        | Docker kaynaklarını temizle                    |

### Veritabanı Yönetimi

| Komut      | Açıklama                                   |
| ---------- | ------------------------------------------ |
| `migrate`  | Veritabanı migration'larını çalıştır       |
| `seed`     | Veritabanını örnek verilerle doldur        |
| `reset-db` | Veritabanını sıfırla (⚠️ Tüm veri silinir) |

### Örnek Kullanım

```powershell
# Geliştirme ortamını başlat
.\scripts\docker-dev.ps1 start

# Backend loglarını izle
.\scripts\docker-dev.ps1 logs backend

# Veritabanı migration'larını çalıştır
.\scripts\docker-dev.ps1 migrate

# Servislerin durumunu kontrol et
.\scripts\docker-dev.ps1 status
```

## 🏗 Proje Yapısı

```
./
├── frontend/                 # Next.js 15 uygulaması
├── backend/                  # NestJS API serveri
├── shared/                   # Paylaşılan tipler ve yardımcılar
├── docs/                     # Proje dokümantasyonu
├── docker/                   # Docker yapılandırma dosyaları
├── scripts/                  # Yardımcı script'ler
├── docker-compose.yml        # Docker Compose yapılandırması
└── .env.development         # Geliştirme ortamı değişkenleri
```

## 🔧 Yapılandırma

### Environment Variables

Geliştirme ortamı için tüm gerekli environment variable'lar `.env.development` dosyasında tanımlanmıştır. Production için ayrı bir `.env.production` dosyası oluşturulmalıdır.

### Port Yapılandırması

| Servis        | Port   | Açıklama                   |
| ------------- | ------ | -------------------------- |
| Frontend      | 3000   | Next.js development server |
| Backend       | 3001   | NestJS API server          |
| PostgreSQL    | 5432   | Veritabanı                 |
| Redis         | 6379   | Cache ve session store     |
| Prisma Studio | 5555   | Veritabanı yönetim arayüzü |
| pgAdmin       | 8080   | PostgreSQL yönetim arayüzü |
| Nginx         | 80/443 | Reverse proxy (production) |

## 🚀 Production Deployment

Production ortamı için:

1. **Environment dosyasını oluşturun:**

   ```bash
   cp .env.development .env.production
   # Güvenlik ayarlarını production için güncelleyin
   ```

2. **Production profili ile başlatın:**
   ```bash
   docker compose --profile production up -d
   ```

## 📚 API Dokümantasyonu

API dokümantasyonu Swagger ile otomatik olarak oluşturulur ve şu adreste erişilebilir:

- Development: http://localhost:3001/api/docs
- Production: https://yourdomain.com/api/docs

## 🧪 Test Etme

```bash
# Backend testleri
docker compose exec backend npm run test

# E2E testleri
docker compose exec backend npm run test:e2e

# Frontend testleri
docker compose exec frontend npm run test
```

## 🔒 Güvenlik

- JWT tabanlı kimlik doğrulama
- HTTPS zorunluluğu (production)
- CSRF koruması
- Rate limiting
- Input validation
- SQL injection koruması (Prisma ORM)
- Password hashing (bcrypt)

## 📖 Geliştirme Rehberi

### Yeni Özellik Ekleme

1. **Spec dosyalarını güncelleyin** (`.kiro/specs/beauty-salon-management/`)
2. **Backend'de modül oluşturun** (`backend/src/`)
3. **Frontend'de component'ler ekleyin** (`frontend/components/`)
4. **Test'leri yazın**
5. **Dokümantasyonu güncelleyin**

### Code Style

- **JSDoc yorumları**: Türkçe
- **Değişken isimleri**: İngilizce (camelCase)
- **Commit mesajları**: Türkçe
- **TypeScript**: Strict mode aktif

## 🤝 Katkıda Bulunma

1. Fork edin
2. Feature branch oluşturun (`git checkout -b feature/amazing-feature`)
3. Değişikliklerinizi commit edin (`git commit -m 'feat: harika özellik eklendi'`)
4. Branch'inizi push edin (`git push origin feature/amazing-feature`)
5. Pull Request oluşturun

## 📄 Lisans

Bu proje MIT lisansı altında lisanslanmıştır. Detaylar için [LICENSE](LICENSE) dosyasına bakın.

## 🆘 Destek

Sorunlar için:

1. [Issues](../../issues) sayfasını kontrol edin
2. Yeni issue oluşturun
3. Detaylı açıklama ve log'ları ekleyin

## 📞 İletişim

- **Proje Sahibi**: [İsim](mailto:email@example.com)
- **Dokümantasyon**: [Wiki](../../wiki)
- **Changelog**: [CHANGELOG.md](CHANGELOG.md)
