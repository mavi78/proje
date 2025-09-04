---
inclusion: always
---

# Documentation Research Protocol

**Spec-Aware Documentation Research:**

Bu protokol her iki spec için de uygulanacak:

- **beauty-salon-management** (Backend): NestJS, Prisma, PostgreSQL teknolojileri
- **beauty-salon-frontend** (Frontend): Next.js, ShadCN/UI, Tailwind CSS teknolojileri

**Context7 MCP Server Kullanımı:**

- Herhangi bir teknoloji, kütüphane veya framework kullanmadan önce **Context7 MCP server** ile dokümantasyon araştırması yapılacak
- **Backend Spec Araştırma Gereksinimleri (beauty-salon-management):**

  - NestJS modül yapısı ve dependency injection
  - Prisma ORM ile PostgreSQL entegrasyonu
  - JWT authentication ve Passport.js
  - Socket.io ile real-time communication
  - Redis caching stratejileri

- **Frontend Spec Araştırma Gereksinimleri (beauty-salon-frontend):**
  - Next.js 15 App Router ve Server Components
  - Tailwind CSS v4 için @theme direktifi ve OKLCH renk sistemi
  - ShadCN/UI component customization
  - TanStack Query ile server state management
  - Zustand ile client state management
  - Framer Motion için modern animation patterns
- Eğer Context7'de ilgili dokümantasyon **bulunamazsa**:
  1. Kullanıcıya durum bildirilecek
  2. Alternatif yaklaşımlar açıklanacak (resmi dokümantasyon, GitHub, Stack Overflow vb.)
  3. Kullanıcıdan onay alınacak
  4. Onay alındıktan sonra işleme devam edilecek

**Araştırma Süreci:**

```
1. Context7 MCP server ile teknoloji araştırması
2. Dokümantasyon bulundu mu?
   ✅ Evet → Dokümantasyonu kullanarak devam et
   ❌ Hayır → Kullanıcıya bildir ve alternatif öner
3. Kullanıcı onayı al
4. İşleme devam et
```

**Görsel İçerik Araştırması (Frontend Spec için):**

- **Web Search MCP Server** ile salon temasına uygun görseller aranacak
- **Image Downloader MCP** ile bulunan görseller optimize edilerek indirilecek
- Görsel araştırma terimleri: "luxury beauty salon", "elegant hair salon design", "beauty treatment room" vb.
- Tüm görseller WebP formatında optimize edilecek

**Spec-Specific Documentation Priorities:**

**Backend Spec (beauty-salon-management):**

- API design patterns ve best practices
- Database schema design ve migration strategies
- Security implementation (JWT, bcrypt, CORS)
- Performance optimization (caching, indexing)

**Frontend Spec (beauty-salon-frontend):**

- Component architecture ve reusability
- Responsive design patterns
- Form handling ve validation
- State management patterns
- Animation ve user experience
