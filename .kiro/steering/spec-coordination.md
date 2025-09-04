---
inclusion: always
---

# Spec Coordination Guidelines

Bu dosya beauty salon management sisteminin iki spec'i arasındaki koordinasyonu yönetir.

## Spec Overview

### beauty-salon-management (Backend Spec)

- **Odak**: NestJS API, Prisma ORM, PostgreSQL database
- **Sorumluluklar**: Business logic, data persistence, authentication, real-time events
- **Teknolojiler**: NestJS, Prisma, PostgreSQL, Redis, Socket.io, JWT

### beauty-salon-frontend (Frontend Spec)

- **Odak**: Next.js UI, ShadCN/UI components, Tailwind CSS styling
- **Sorumluluklar**: User interfaces, form handling, state management, API integration
- **Teknolojiler**: Next.js 15, ShadCN/UI, Tailwind CSS v4, TanStack Query, Zustand

## Development Workflow

### 1. Spec Selection Rules

**Backend Task Indicators:**

- API endpoint implementation
- Database schema changes
- Business logic development
- Authentication/authorization
- WebSocket event handling
- Server-side validation

**Frontend Task Indicators:**

- UI component development
- Page/route implementation
- Form creation and handling
- Client-side state management
- API integration
- Responsive design

### 2. Cross-Spec Dependencies

**Backend → Frontend Dependencies:**

- API endpoint definitions
- Response data structures
- Authentication tokens
- WebSocket event schemas
- Error response formats

**Frontend → Backend Dependencies:**

- Request payload structures
- User interaction patterns
- Client-side validation requirements
- Real-time update needs

### 3. Shared Resources

**Shared Types Location:** `shared/types/`

```typescript
// shared/types/api.ts
export interface ApiResponse<T> {
  data?: T;
  message?: string;
  _metadata: {
    version: string;
    timestamp: string;
  };
}

// shared/types/appointment.ts
export interface Appointment {
  id: number;
  serviceId: number;
  customerId: number;
  staffId: number;
  appointmentDate: Date;
  status: AppointmentStatus;
  notes?: string;
}
```

**Shared Validation Schemas:** `shared/validations/`

```typescript
// shared/validations/appointment.ts
import { z } from "zod";

export const appointmentSchema = z.object({
  serviceId: z.number().positive(),
  appointmentDate: z.date().min(new Date()),
  notes: z.string().optional(),
});
```

## Task Execution Guidelines

### 1. Spec Identification

**AI Assistant Behavior:**

- Task içeriğini analiz et
- Hangi spec'e ait olduğunu belirle
- İlgili spec'in requirements, design ve tasks dosyalarını oku
- Spec-specific steering rules'ları uygula

### 2. Cross-Spec Communication

**API Contract Changes:**

1. Backend spec'te API endpoint değişikliği yapıldığında
2. Shared types'ları güncelle
3. Frontend spec'te ilgili API client kodunu güncelle
4. Her iki spec'te de test'leri güncelle

**Database Schema Changes:**

1. Backend spec'te Prisma schema değişikliği
2. Migration oluştur ve uygula
3. Shared types'ları güncelle
4. Frontend spec'te ilgili TypeScript types'ları güncelle

### 3. Testing Strategy

**Backend Testing (beauty-salon-management):**

- Unit tests: Jest ile service ve controller testleri
- Integration tests: Supertest ile API endpoint testleri
- Database tests: Test database ile Prisma operations
- E2E tests: API workflow testleri

**Frontend Testing (beauty-salon-frontend):**

- Component tests: Jest + Testing Library
- Integration tests: API integration testleri
- E2E tests: Playwright ile user journey testleri
- Visual regression tests: Component görünüm testleri

**Cross-Spec Testing:**

- API contract tests: Backend ve frontend arasında
- End-to-end user flows: Tam sistem testleri
- Performance tests: Full-stack load testing

## Implementation Priority

### Phase 1: Backend Foundation

1. Database schema (beauty-salon-management)
2. Core API endpoints (beauty-salon-management)
3. Authentication system (beauty-salon-management)
4. Shared types definition

### Phase 2: Frontend Core

1. Basic UI components (beauty-salon-frontend)
2. Authentication pages (beauty-salon-frontend)
3. API client setup (beauty-salon-frontend)
4. Core page layouts (beauty-salon-frontend)

### Phase 3: Feature Integration

1. Appointment booking API (beauty-salon-management)
2. Appointment booking UI (beauty-salon-frontend)
3. Real-time notifications (both specs)
4. Testing and optimization (both specs)

## Quality Assurance

### Code Review Checklist

**Backend Spec (beauty-salon-management):**

- [ ] API endpoints follow RESTful conventions
- [ ] Database queries are optimized
- [ ] Authentication is properly implemented
- [ ] Error handling is comprehensive
- [ ] Swagger documentation is updated

**Frontend Spec (beauty-salon-frontend):**

- [ ] ShadCN/UI components are used correctly
- [ ] Tailwind CSS v4 @theme is utilized
- [ ] Forms have proper validation
- [ ] API integration handles errors gracefully
- [ ] Responsive design is implemented

**Cross-Spec Integration:**

- [ ] API contracts match between specs
- [ ] Shared types are consistent
- [ ] Error handling is coordinated
- [ ] Real-time events work correctly
- [ ] End-to-end flows are tested

## Troubleshooting

### Common Issues

**API Mismatch:**

- Backend endpoint değişti ama frontend güncel değil
- **Çözüm**: Shared types'ları kontrol et, API client'ı güncelle

**Type Inconsistency:**

- Backend ve frontend'te farklı type definitions
- **Çözüm**: Shared types'ı tek source of truth olarak kullan

**Authentication Issues:**

- Token handling backend ve frontend'te farklı
- **Çözüm**: JWT implementation'ını her iki spec'te de kontrol et

**Real-time Communication:**

- WebSocket events backend'te emit edilmiyor veya frontend'te handle edilmiyor
- **Çözüm**: Socket.io event schemas'ını shared types'ta tanımla

Bu koordinasyon kuralları beauty salon management sisteminin her iki spec'inin uyumlu çalışmasını sağlar.
