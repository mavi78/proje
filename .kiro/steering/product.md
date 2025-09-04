---
inclusion: always
---

# Product Overview

## Beauty Salon Management System

A comprehensive web application and API system for beauty salon operations, designed to streamline appointment booking, customer management, staff coordination, and business operations.

**Dual-Spec Architecture:**

- **beauty-salon-management**: Backend API ve business logic
- **beauty-salon-frontend**: Frontend UI ve user experience

### Core Features

- **Online & Phone Appointment Booking**: Customers can book appointments online or via phone with real-time availability checking
- **Appointment Management**: Staff approval workflow, conflict detection, and modification capabilities
- **User Management**: Role-based access (Admin, Staff, Customer) with secure authentication
- **Payment Processing**: Integrated payment system with discount management
- **Staff Dashboard**: Daily schedules, customer information, and availability management
- **Admin Dashboard**: Complete business oversight with statistics and management tools
- **Customer Notes**: Staff can maintain private notes about customers for better service
- **Gallery Management**: Showcase salon work with image and video galleries
- **Review System**: Customer feedback with moderation capabilities
- **Real-time Notifications**: WebSocket-based live updates for appointment changes

### Target Users

- **Customers**: Book appointments, track status, view gallery, leave reviews
- **Staff**: Manage daily appointments, view customer info, block availability
- **Administrators**: Full system control, user management, business analytics

### Business Value

Modernizes salon operations by replacing manual booking systems with automated, efficient digital workflows that improve customer experience and operational efficiency.

## Spec-Specific Features

### Backend Spec (beauty-salon-management)

**Core Capabilities:**

- RESTful API endpoints for all business operations
- PostgreSQL database with Prisma ORM
- JWT-based authentication and authorization
- Real-time WebSocket notifications
- Redis caching for performance optimization
- Comprehensive business logic and validation

**Key Modules:**

- Authentication & User Management
- Appointment Booking & Management
- Staff & Service Management
- Payment Processing
- Gallery & Review Systems
- Real-time Notifications

### Frontend Spec (beauty-salon-frontend)

**Core Capabilities:**

- Modern responsive web application
- Next.js 15 with App Router architecture
- ShadCN/UI component library
- Tailwind CSS v4 with @theme system
- TanStack Query for server state management
- Zustand for client state management

**Key Features:**

- Customer appointment booking interface
- Staff dashboard for daily operations
- Admin panel for business management
- Gallery showcase and review system
- Real-time notifications and updates
- Mobile-responsive design
