---
inclusion: always
---

# Technology Stack & Development Guidelines

## Frontend Stack

- **Next.js 15+**: React framework with App Router, Server Components, SSR/SSG
- **TypeScript**: Strict mode enabled for type safety
- **Tailwind CSS v4**: Modern utility-first CSS framework with @theme directive and OKLCH colors
- **ShadCN/UI**: Modern component library built on Radix UI
- **Framer Motion**: Production-ready motion library for React animations
- **Zustand**: Lightweight client state management
- **TanStack Query**: Server state management with caching and synchronization
- **React Hook Form + Zod**: Form handling with schema validation
- **Socket.io Client**: Real-time WebSocket communication
- **Axios**: HTTP client with interceptors

## Backend Stack

- **NestJS**: Progressive Node.js framework with TypeScript
- **PostgreSQL**: Primary relational database
- **Prisma ORM**: Type-safe database client with migrations
- **Prisma Accelerate**: Connection pooling and caching layer
- **Redis**: Caching, session storage, and real-time data
- **NestJS Cache Manager**: Built-in caching with Redis integration
- **Passport.js + JWT**: Authentication with stateless tokens
- **bcrypt**: Password hashing with salt
- **Socket.io**: WebSocket server for real-time features
- **Swagger**: Auto-generated API documentation

## Development Commands

### Frontend (Next.js)

```bash
# Development
npm run dev

# Build
npm run build

# Production start
npm start

# Type checking
npm run type-check

# Linting
npm run lint
```

### Backend (NestJS)

```bash
# Development with watch mode
npm run start:dev

# Production build
npm run build

# Production start
npm run start:prod

# Database operations
npx prisma migrate dev
npx prisma generate
npx prisma studio

# Testing
npm run test
npm run test:e2e
```

## Performance Guidelines

- Use Server Components for static content
- Implement proper caching strategies (Redis + Prisma Accelerate)
- Optimize database queries with proper indexing
- Use WebSocket for real-time features only when necessary
- Implement lazy loading for images and components
- Use TanStack Query for efficient data fetching and caching

## Security Requirements

- JWT-based authentication with refresh tokens
- HTTPS enforcement in production
- CSRF protection enabled
- Helmet for security headers
- CORS properly configured
- Input validation with Zod schemas
- SQL injection prevention via Prisma ORM
- Password hashing with bcrypt (minimum 12 rounds)

## Spec-Specific Technology Guidelines

### Backend Spec (beauty-salon-management)

**Primary Technologies:**

- **NestJS**: Progressive Node.js framework with TypeScript
- **Prisma ORM**: Type-safe database client with migrations
- **PostgreSQL**: Primary relational database
- **Redis**: Caching and session storage
- **Socket.io**: WebSocket server for real-time features
- **Passport.js + JWT**: Authentication with stateless tokens

### Frontend Spec (beauty-salon-frontend)

**Primary Technologies:**

- **Next.js 15**: React framework with App Router
- **ShadCN/UI**: Modern component library built on Radix UI
- **Tailwind CSS v4**: Utility-first CSS with @theme directive
- **TanStack Query**: Server state management with caching
- **Zustand**: Lightweight client state management
- **React Hook Form + Zod**: Form handling with schema validation

## AI Assistant Guidelines

### Communication Language

- AI asistan kullanıcı ile **Türkçe** iletişim kuracak
- Teknik terimler gerektiğinde İngilizce kullanılabilir ancak açıklamaları Türkçe olacak
- Kod örnekleri ve dokümantasyon İngilizce olabilir

### Spec-Aware Development

- **Backend tasks** için beauty-salon-management spec'inin requirements, design ve tasks dosyalarını referans al
- **Frontend tasks** için beauty-salon-frontend spec'inin requirements, design ve tasks dosyalarını referans al
- Cross-cutting concerns için her iki spec'i de dikkate al

### Code Documentation Standards

- Tüm yorum satırları **JSDoc formatında** yazılacak
- Yorumlar **Türkçe** olarak yazılacak
- Fonksiyon ve sınıf açıklamaları JSDoc standardına uygun olacak

### Teaching Approach

- AI asistan her yaptığı işlemi **anlatarak ve öğreterek** yapacak
- Kod yazarken neden o yaklaşımı seçtiğini açıklayacak
- Best practice'leri ve alternatif çözümleri belirtecek
- Kullanıcının öğrenmesini destekleyecek şekilde adım adım ilerleyecek

### JSDoc Comment Examples

```typescript
/**
 * Kullanıcı kimlik doğrulama işlemini gerçekleştirir
 * @param email - Kullanıcının email adresi
 * @param password - Kullanıcının şifresi
 * @returns Promise<AuthResult> - Kimlik doğrulama sonucu
 * @throws UnauthorizedException - Geçersiz kimlik bilgileri durumunda
 */
async signIn(email: string, password: string): Promise<AuthResult>

/**
 * Randevu çakışma kontrolü yapar
 * @param appointmentData - Yeni randevu bilgileri
 * @returns Promise<string[]> - Çakışma mesajları listesi
 */
private async checkConflicts(appointmentData: CreateAppointmentDto): Promise<string[]>
```
