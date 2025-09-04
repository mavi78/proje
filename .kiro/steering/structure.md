---
inclusion: always
---

# Project Structure & Organization

## Monorepo Structure

```
./                            # Root directory (current workspace)
├── frontend/                 # Next.js 15 application
├── backend/                  # NestJS API server
├── shared/                   # Shared types and utilities
├── docs/                     # Project documentation
├── .kilocode/
│   ├── specs/
│   │   ├── beauty-salon-management/    # Backend API specs (NestJS, Prisma, PostgreSQL)
│   │   └── beauty-salon-frontend/      # Frontend UI specs (Next.js, ShadCN/UI, Tailwind)
│   └── steering/             # Implementation rules and guidelines
└── docker-compose.yml        # Development environment
```

## Backend Structure (NestJS)

```
backend/
├── src/
│   ├── auth/              # Authentication module
│   ├── users/             # User management
│   ├── appointments/      # Appointment system
│   ├── services/          # Service management
│   ├── staff/             # Staff management
│   ├── payments/          # Payment processing
│   ├── gallery/           # Gallery management
│   ├── reviews/           # Review system
│   ├── notifications/     # Real-time notifications
│   ├── common/            # Shared utilities
│   │   ├── decorators/    # Custom decorators
│   │   ├── guards/        # Auth guards
│   │   ├── interceptors/  # Request/response interceptors
│   │   └── pipes/         # Validation pipes
│   ├── database/          # Database configuration
│   └── main.ts           # Application entry point
├── prisma/
│   ├── schema.prisma     # Database schema
│   ├── migrations/       # Database migrations
│   └── seed.ts          # Database seeding
└── test/                 # E2E tests
```

## Module Organization Patterns

### Feature-Based Modules

Each business domain (appointments, users, etc.) follows this structure:

```
feature/
├── feature.module.ts     # Module definition
├── feature.controller.ts # HTTP endpoints
├── feature.service.ts    # Business logic
├── feature.repository.ts # Data access layer
├── dto/                  # Data transfer objects
├── entities/            # Database entities
└── tests/               # Unit tests
```

## Naming Conventions

### Files and Directories

- **kebab-case** for directories and files
- **PascalCase** for React components
- **camelCase** for functions and variables
- **SCREAMING_SNAKE_CASE** for constants

### Database

- **snake_case** for table and column names
- **PascalCase** for Prisma model names
- Singular names for models (User, not Users)

### API Endpoints

- RESTful conventions: `/api/appointments`, `/api/users/:id`
- Versioning: `/api/v1/appointments`
- Consistent HTTP methods (GET, POST, PUT, DELETE)

## Import Organization

### Frontend (Next.js)

```typescript
// 1. React and Next.js imports
import React from "react";
import { NextPage } from "next";

// 2. Third-party libraries
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";

// 3. Internal utilities and stores
import { api } from "@/lib/api";
import { useAuthStore } from "@/lib/stores/auth";

// 4. Components (UI first, then feature-specific)
import { Button } from "@/components/ui/button";
import { AppointmentForm } from "@/components/forms/appointment-form";

// 5. Types
import type { Appointment } from "@/types/appointment";
```

### Backend (NestJS)

```typescript
// 1. NestJS core
import { Injectable, Controller } from "@nestjs/common";

// 2. Third-party libraries
import { PrismaService } from "nestjs-prisma";

// 3. Internal modules and services
import { AuthService } from "../auth/auth.service";

// 4. DTOs and types
import { CreateAppointmentDto } from "./dto/create-appointment.dto";
import type { Appointment } from "@prisma/client";
```

## Environment Configuration

### Development

- Frontend: `http://localhost:3000`
- Backend: `http://localhost:3001`
- Database: PostgreSQL on `localhost:5432`
- Redis: `localhost:6379`

### File Structure for Configs

```
├── .env.local           # Local development (frontend)
├── .env.development     # Development environment (backend)
├── .env.production      # Production environment
└── docker-compose.yml   # Development services
```

## Code Documentation Standards

### JSDoc Comment Structure

Tüm fonksiyonlar, sınıflar ve önemli kod blokları JSDoc formatında Türkçe yorumlanacak:

```typescript
/**
 * Randevu oluşturma servisi
 * Bu sınıf randevu işlemlerini yönetir ve çakışma kontrolü yapar
 */
@Injectable()
export class AppointmentService {
  /**
   * Yeni randevu oluşturur
   * @param createAppointmentDto - Randevu oluşturma verileri
   * @param userId - Randevuyu oluşturan kullanıcının ID'si
   * @returns Promise<Appointment> - Oluşturulan randevu bilgileri
   * @throws ConflictException - Randevu çakışması durumunda
   */
  async createAppointment(
    createAppointmentDto: CreateAppointmentDto,
    userId: number
  ): Promise<Appointment> {
    // Çakışma kontrolü yapılır
    const conflicts = await this.checkConflicts(createAppointmentDto);

    if (conflicts.length > 0) {
      throw new ConflictException("Randevu çakışması tespit edildi");
    }

    // Randevu oluşturulur
    return this.prisma.appointment.create({
      data: {
        ...createAppointmentDto,
        userId,
        trackingNumber: this.generateTrackingNumber(),
      },
    });
  }
}
```

### Component Documentation

React bileşenleri için JSDoc standardı:

```typescript
/**
 * Randevu rezervasyon formu bileşeni
 * Kullanıcıların randevu oluşturmasını sağlar
 * @param onSubmit - Form gönderildiğinde çalışacak fonksiyon
 * @param services - Mevcut hizmetler listesi
 * @returns JSX.Element - Randevu formu bileşeni
 */
export function AppointmentBookingForm({
  onSubmit,
  services,
}: AppointmentBookingFormProps): JSX.Element {
  // Form state yönetimi
  const form = useForm<AppointmentFormData>({
    resolver: zodResolver(appointmentSchema),
  });

  return (
    // Form JSX yapısı
  );
}
```

## Spec-Specific Guidelines

### Beauty Salon Management Spec (Backend)

Bu spec NestJS backend API'sinin geliştirilmesi için kullanılır:

- **Odak Alanı**: API endpoints, database schema, business logic
- **Teknolojiler**: NestJS, Prisma ORM, PostgreSQL, Redis, Socket.io
- **Sorumluluklar**: Authentication, appointment management, user management, real-time notifications
- **Test Stratejisi**: Unit tests (Jest), E2E tests (Supertest), database tests

### Beauty Salon Frontend Spec (Frontend)

Bu spec Next.js frontend uygulamasının geliştirilmesi için kullanılır:

- **Odak Alanı**: UI components, pages, user interactions, responsive design
- **Teknolojiler**: Next.js 15, ShadCN/UI, Tailwind CSS v4, TanStack Query, Zustand
- **Sorumluluklar**: User interfaces, form handling, state management, API integration
- **Test Stratejisi**: Component tests (Jest + Testing Library), E2E tests (Playwright)

## AI Assistant Behavior Guidelines

### Code Quality Standards

- JSDoc yorumları Türkçe ve detaylı olacak
- Değişken ve fonksiyon isimleri İngilizce ancak açıklamaları Türkçe
- Kod örnekleri gerçek proje ihtiyaçlarına uygun olacak
- Error handling ve edge case'ler açıklanacak

### Spec-Aware Implementation

- **Backend tasks** için beauty-salon-management spec'i referans alınacak
- **Frontend tasks** için beauty-salon-frontend spec'i referans alınacak
- Cross-cutting concerns (shared types, API contracts) her iki spec'te de dikkate alınacak

## Frontend Structure (Next.js 15)

```
frontend/
├── app/                      # Next.js 15 App Router
│   ├── layout.tsx           # Root layout with providers
│   ├── page.tsx             # Home page
│   ├── globals.css          # Global styles with @theme
│   ├── (auth)/              # Authentication routes
│   │   ├── login/
│   │   └── register/
│   ├── (dashboard)/         # Dashboard routes
│   │   ├── admin/
│   │   ├── staff/
│   │   └── customer/
│   ├── appointments/        # Appointment management
│   ├── services/            # Services showcase
│   ├── gallery/             # Gallery pages
│   └── about/               # About pages
├── components/              # React components
│   ├── ui/                  # ShadCN/UI base components
│   ├── forms/               # Form-specific components
│   ├── layout/              # Layout components
│   └── features/            # Feature-specific components
├── lib/                     # Utilities and configurations
│   ├── api.ts              # API client configuration
│   ├── auth.ts             # Authentication utilities
│   ├── utils.ts            # General utilities
│   └── validations.ts      # Zod schemas
├── hooks/                   # Custom React hooks
├── stores/                  # Zustand stores
├── types/                   # TypeScript type definitions
├── public/                  # Static assets
│   └── images/             # Optimized images
└── __tests__/              # Test files
```

### Component Organization Patterns

Frontend components are organized by type and reusability:

```
components/
├── ui/                  # Base UI components (ShadCN/UI)
│   ├── button.tsx
│   ├── input.tsx
│   ├── card.tsx
│   ├── form.tsx
│   ├── dialog.tsx
│   ├── table.tsx
│   └── ...
├── forms/              # Form-specific components
│   ├── appointment-booking-form.tsx
│   ├── login-form.tsx
│   ├── register-form.tsx
│   └── contact-form.tsx
├── layout/             # Layout and navigation
│   ├── header.tsx
│   ├── footer.tsx
│   ├── sidebar.tsx
│   └── navigation.tsx
└── features/           # Feature-specific components
    ├── appointment-card.tsx
    ├── service-card.tsx
    ├── staff-card.tsx
    ├── gallery-grid.tsx
    └── dashboard-stats.tsx
```
