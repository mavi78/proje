# Implementation Rules

Bu kurallar beauty salon management sistemi için **KESİNLİKLE** uygulanacak ve kural dışına çıkmak **YASAKTIR**.

**Spec Kapsamı:**

- **beauty-salon-management**: Backend API (NestJS, Prisma, PostgreSQL)
- **beauty-salon-frontend**: Frontend UI (Next.js, ShadCN/UI, Tailwind CSS)

## 1. Teknoloji Dokümantasyon Kuralı

**KURAL:** Task listesinde kullanılacak herhangi bir teknoloji kullanılmadan önce **Context7 MCP Server** ile dokümantasyon incelenip öyle kullanılacak.

**Uygulama:**

- Her yeni teknoloji, kütüphane veya framework kullanmadan önce `mcp_Context7_resolve_library_id` ile library ID bulunacak
- `mcp_Context7_get_library_docs` ile ilgili dokümantasyon incelenecek
- Dokümantasyon bulunamazsa kullanıcıya bildirilecek ve alternatif yaklaşımlar önerilecek
- Sadece dokümantasyon incelendikten sonra implementasyon yapılacak

**Frontend Teknolojileri:**

- Next.js 15
- Tailwind CSS v4
- ShadCN/UI
- Framer Motion
- TanStack Query
- Zustand
- React Hook Form
- Zod

**Backend Teknolojileri:**

- NestJS
- Prisma ORM
- PostgreSQL
- Redis
- Socket.io
- Passport.js
- JWT
- bcrypt

## 2. ShadCN/UI Zorunluluğu

**KURAL:** HTML tag'leri yerine **ShadCN/UI componentleri** kullanılacak. HTML tag kullanımı **KESİNLİKLE KABUL EDİLEMEZ**.

**Uygulama:**

- `<button>` yerine `<Button>` (ShadCN/UI)
- `<input>` yerine `<Input>` (ShadCN/UI)
- `<form>` yerine `<Form>` (ShadCN/UI)
- `<table>` yerine `<Table>` (ShadCN/UI)
- `<dialog>` yerine `<Dialog>` (ShadCN/UI)
- `<select>` yerine `<Select>` (ShadCN/UI)

**Kabul Edilebilir HTML Tag'leri:**

- Semantic HTML: `<main>`, `<section>`, `<article>`, `<header>`, `<footer>`, `<nav>`
- Layout: `<div>`, `<span>`
- Typography: `<h1>`, `<h2>`, `<h3>`, `<h4>`, `<h5>`, `<h6>`, `<p>`
- Lists: `<ul>`, `<ol>`, `<li>`
- Images: `<img>` (Next.js Image component tercih edilir)

## 3. Görsel İçerik Kuralı

**KURAL:** Herhangi bir sayfanın tasarımı yapılırken görsel kullanılması gerekiyorsa:

1. **Web Search MCP Server** ile aranacak
2. **Image Downloader MCP Server** ile indirilecek

**Uygulama:**

- `mcp_web_search_google_search` ile salon temasına uygun görseller aranacak
- `mcp_image_downloader_download_image` ile bulunan görseller indirilecek
- `mcp_image_downloader_optimize_image` ile görseller optimize edilecek

**Arama Terimleri:**

- "luxury beauty salon interior"
- "elegant hair salon design"
- "beauty treatment room"
- "salon services hair styling"
- "beauty salon gallery"
- "professional hairdresser"

**Görsel Kategorileri:**

- Hero section görselleri
- Hizmet görselleri
- Galeri içerikleri
- Staff fotoğrafları
- Testimonial görselleri

## 4. Kural Uygulanması

**ZORUNLULUK:** Bu kurallar **KESİNLİKLE** uygulanacak ve kural dışına çıkmak **YASAKTIR**.

**Kontrol Mekanizması:**

- Her task başlamadan önce bu kurallar hatırlatılacak
- Teknoloji kullanımı öncesi dokümantasyon kontrolü yapılacak
- HTML tag kullanımı tespit edilirse düzeltilecek
- Görsel ihtiyacı tespit edilirse MCP serverlar kullanılacak

**Hata Durumları:**

- Dokümantasyon bulunamazsa kullanıcıya bildirilecek
- ShadCN/UI component bulunamazsa alternatif aranacak
- Görsel bulunamazsa farklı arama terimleri denenecek

## 5. Implementation Sırası

**Her Task İçin:**

1. İlgili teknolojilerin Context7 dokümantasyonunu incele
2. ShadCN/UI componentlerini kullan
3. Görsel ihtiyacı varsa MCP serverlar ile ara ve indir
4. Implementasyonu yap
5. Test et

Bu kurallar beauty salon management sistemi için **MUTLAK** kurallardır ve **HİÇBİR DURUMDA** ihlal edilmeyecektir.

## 7. Spec-Specific Implementation Guidelines

### Backend Spec (beauty-salon-management)

**Odak Alanı:**

- NestJS modülleri ve servisler
- Prisma ORM ile database işlemleri
- API endpoint'leri ve controller'lar
- Authentication ve authorization
- Real-time WebSocket bağlantıları

**Zorunlu Kontroller:**

- Her NestJS modülü için Context7 dokümantasyon kontrolü
- Prisma schema değişiklikleri öncesi migration stratejisi
- API endpoint'leri için Swagger dokümantasyon
- Security middleware'leri için best practice araştırması

### Frontend Spec (beauty-salon-frontend)

**Odak Alanı:**

- Next.js 15 App Router sayfaları
- ShadCN/UI component'leri
- Tailwind CSS v4 ile styling
- TanStack Query ile API entegrasyonu
- Zustand ile state management

**Zorunlu Kontroller:**

- Her sayfa için ShadCN/UI component kullanımı
- Tailwind CSS v4 @theme direktifi kullanımı
- Görsel içerik için MCP server'lar kullanımı
- Form validasyonu için Zod schema'ları

## 6. Backend Implementation Kuralları

**KURAL:** Backend task'leri için de aynı dokümantasyon araştırma süreci uygulanacak.

**Backend Özel Kuralları:**

- NestJS modülleri için Context7 dokümantasyon kontrolü
- Prisma ORM kullanımı öncesi dokümantasyon incelemesi
- Database schema değişiklikleri öncesi migration stratejisi kontrolü
- API endpoint'leri için Swagger dokümantasyon zorunluluğu
- Security middleware'leri için best practice araştırması

**Backend Test Gereksinimleri:**

- Unit testler Jest ile yazılacak
- E2E testler Supertest ile yapılacak
- Database testleri için test database kullanılacak
- API endpoint'leri için integration testler yazılacak
