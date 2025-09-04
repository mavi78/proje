# Frontend Design Document

## Code Quality Standards

### JSDoc Türkçe Yorum Zorunluluğu

**ZORUNLU:** Tüm fonksiyonlar, bileşenler ve sınıflar için JSDoc Türkçe yorumlar kullanılacaktır.

```typescript
/**
 * Kullanıcı giriş formu bileşeni
 * React Hook Form ve Zod validasyonu ile giriş işlemini yönetir
 * @param onSuccess - Giriş başarılı olduğunda çağrılacak fonksiyon
 * @param onError - Giriş başarısız olduğunda çağrılacak fonksiyon
 * @returns Giriş formu bileşeni
 */
export function LoginForm({
  onSuccess,
  onError
}: LoginFormProps) {
  // Implementation
}
```

**JSDoc Format Kuralları:**
- `@param` - Parametre açıklamaları
- `@returns` - Dönüş değeri açıklamaları
- `@throws` - Hata durumları
- Tüm açıklamalar Türkçe olmalıdır
- Her public fonksiyon için zorunludur

## Cross-Spec Kuralları ve Uyumluluk

**ZORUNLU:** Frontend ve backend specs'leri arasında tam uyumluluk sağlanacaktır.

### Shared Types Kullanımı
- **Zorunlu:** `shared/types/` dizinindeki ortak tipler kullanılacaktır
- **API Response Format:** Tüm API yanıtları aşağıdaki formatta olacaktır:
```typescript
interface ApiResponse<T> {
  data?: T;
  message?: string;
  _metadata: { version: string; timestamp: string; };
}
```

### API Contracts Tutarlılığı
- **Endpoint'ler:** Backend specs'indeki endpoint'lerle %100 uyumlu olacaktır
- **Request/Response:** Shared types kullanılarak tutarlı olacaktır
- **Authentication:** JWT tabanlı kimlik doğrulama zorunludur

### Zod Validation Zorunluluğu
- **Form Validasyon:** Tüm formlar için Zod schema kullanılacaktır
- **API Validasyon:** Request/response validasyonu için Zod kullanılacaktır
- **Type Safety:** Full TypeScript + Zod kombinasyonu zorunludur

### HTML Tag Yasağı
**YASAK:** HTML tag kullanımı kesinlikle yasaktır
```
<button> → <Button> (ShadCN/UI)
<input> → <Input> (ShadCN/UI)
<form> → <Form> (ShadCN/UI)
<table> → <Table> (ShadCN/UI)
```

**İzin Verilen HTML:**
- Semantic: `<main>`, `<section>`, `<header>`, `<footer>`
- Layout: `<div>`, `<span>`
- Typography: `<h1>`, `<h2>`, `<p>`

## Overview

Bu tasarım belgesi, beauty salon management sisteminin frontend kısmını detaylandırmaktadır. Modern web teknolojileri kullanarak güvenli, ölçeklenebilir ve kullanıcı dostu bir çözüm sunacaktır. Sistem, mevcut NestJS backend API'si ile tam entegre çalışacak ve bayan kuaför salonu için lüks, şık ve profesyonel bir arayüz sağlayacaktır.

### Backend Integration Overview

**Backend Teknoloji Stack:**

- **NestJS**: Progressive Node.js framework with TypeScript, decorators, modules
- **PostgreSQL**: Primary relational database
- **Prisma ORM**: Next-generation ORM with type safety, auto-generated client, and performance optimization
- **Prisma Accelerate**: Global connection pooling and caching layer for enhanced performance
- **Redis**: Advanced caching, session storage, and real-time data management
- **NestJS Cache Manager**: Built-in caching with Redis integration for improved response times
- **Passport.js**: Authentication middleware with JWT strategy
- **JWT**: Stateless authentication tokens
- **bcrypt**: Password hashing with salt
- **Socket.io**: WebSocket implementation for real-time features
- **Swagger**: Auto-generated API documentation
- **Helmet**: Security headers middleware
- **CORS**: Cross-origin resource sharing configuration
- **CSRF**: Cross-site request forgery protection

**API Endpoints Structure (Backend Specs ile %100 Uyumlu):**

**Authentication:**
- `POST /api/v1/auth/login` - Kullanıcı girişi
- `POST /api/v1/auth/register` - Kullanıcı kaydı
- `GET /api/v1/auth/refresh` - Token yenileme

**Appointments:**
- `POST /api/v1/appointments` - Randevu oluştur
- `GET /api/v1/appointments` - Randevu listesi
- `PATCH /api/v1/appointments/{id}/approve` - Randevu onaylama

**Services:**
- `GET /api/v1/services` - Hizmet listesi
- `POST /api/v1/services` - Hizmet oluştur
- `PUT /api/v1/services/{id}` - Hizmet güncelle
- `DELETE /api/v1/services/{id}` - Hizmet sil

**Staff:**
- `GET /api/v1/staff` - Çalışan listesi
- `POST /api/v1/staff` - Çalışan oluştur
- `PUT /api/v1/staff/{id}` - Çalışan güncelle

**Payments:**
- `POST /api/v1/payments` - Ödeme işlemleri
- `GET /api/v1/payments` - Ödeme geçmişi

**Gallery:**
- `GET /api/v1/gallery` - Galeri içeriği
- `POST /api/v1/gallery` - Medya yükleme

**Reviews:**
- `POST /api/v1/reviews` - Değerlendirme oluştur
- `GET /api/v1/reviews` - Değerlendirme listesi

### Teknoloji Stack

**Core Framework:**

- **Next.js 15+**: App Router, Server Components, SSR/SSG, optimized performance
- **TypeScript**: Strict mode enabled for type safety
- **React 19**: Latest React features with concurrent rendering

**Styling & UI:**

- **Tailwind CSS v4**: @theme directive, OKLCH colors, modern utility-first CSS
- **ShadCN/UI**: Modern component library built on Radix UI with CLI installation
- **Framer Motion**: Production-ready motion library for salon-themed animations
- **Lucide React**: Icon library for consistent iconography

**State Management:**

- **Zustand**: Lightweight client state management
- **TanStack Query (React Query)**: Server state management, caching, synchronization
- **React Hook Form + Zod**: Form handling with schema validation

**Data & Communication:**

- **Axios**: HTTP client with interceptors and request/response transformation
- **Socket.io Client**: Real-time WebSocket communication
- **date-fns**: Modern date manipulation library

**Development & Build:**

- **ESLint + Prettier**: Code quality and formatting
- **Husky**: Git hooks for code quality
- **TypeScript**: Strict type checking

## Architecture

### System Architecture

```mermaid
graph TB
    Client[Next.js 15 Client] --> API[NestJS Backend API]
    Client --> WS[WebSocket Server]

    subgraph "Frontend Architecture"
        Pages[App Router Pages] --> Components[ShadCN/UI Components]
        Pages --> Hooks[Custom Hooks]
        Components --> Store[Zustand Store]
        Components --> Query[TanStack Query]
        Components --> Motion[Framer Motion]
        Store --> API
        Query --> API
    end

    subgraph "Styling System"
        Tailwind[Tailwind CSS v4] --> Theme[@theme directive]
        Theme --> Colors[OKLCH Colors]
        Theme --> Animations[Motion Variants]
    end
```

### Beauty Salon Design System

#### Color Palette - OKLCH Format

**Primary Colors - Rose Gold:**

```css
@theme {
  --color-primary-50: oklch(0.98 0.02 30.5);
  --color-primary-100: oklch(0.95 0.04 30.5);
  --color-primary-200: oklch(0.9 0.08 30.5);
  --color-primary-300: oklch(0.82 0.12 30.5);
  --color-primary-400: oklch(0.73 0.16 30.5);
  --color-primary-500: oklch(0.65 0.185 30.5);
  --color-primary-600: oklch(0.58 0.2 30.5);
  --color-primary-700: oklch(0.5 0.18 30.5);
  --color-primary-800: oklch(0.42 0.15 30.5);
  --color-primary-900: oklch(0.35 0.12 30.5);
}
```

**Secondary Colors - Lavender:**

```css
--color-secondary-50: oklch(0.98 0.02 325.8);
--color-secondary-100: oklch(0.95 0.04 325.8);
--color-secondary-200: oklch(0.9 0.08 325.8);
--color-secondary-300: oklch(0.82 0.12 325.8);
--color-secondary-400: oklch(0.73 0.16 325.8);
--color-secondary-500: oklch(0.63 0.195 325.8);
--color-secondary-600: oklch(0.56 0.21 325.8);
--color-secondary-700: oklch(0.48 0.19 325.8);
--color-secondary-800: oklch(0.4 0.16 325.8);
--color-secondary-900: oklch(0.33 0.13 325.8);
```

**Accent Colors - Champagne Gold:**

```css
--color-accent-50: oklch(0.98 0.02 100.5);
--color-accent-100: oklch(0.95 0.04 100.5);
--color-accent-200: oklch(0.9 0.08 100.5);
--color-accent-300: oklch(0.82 0.12 100.5);
--color-accent-400: oklch(0.75 0.16 100.5);
--color-accent-500: oklch(0.68 0.185 100.5);
--color-accent-600: oklch(0.61 0.2 100.5);
--color-accent-700: oklch(0.53 0.18 100.5);
--color-accent-800: oklch(0.45 0.15 100.5);
--color-accent-900: oklch(0.38 0.12 100.5);
```

#### Typography System

```css
@theme {
  --font-family-heading: "Playfair Display", serif;
  --font-family-body: "Inter", sans-serif;
  --font-family-luxury: "Cinzel", serif;

  --font-size-xs: 0.75rem;
  --font-size-sm: 0.875rem;
  --font-size-base: 1rem;
  --font-size-lg: 1.125rem;
  --font-size-xl: 1.25rem;
  --font-size-2xl: 1.5rem;
  --font-size-3xl: 1.875rem;
  --font-size-4xl: 2.25rem;
  --font-size-5xl: 3rem;
}
```

#### Animation System - Framer Motion

```typescript
const salonAnimations = {
  elegantEntrance: {
    initial: { opacity: 0, y: 30, scale: 0.95 },
    animate: { opacity: 1, y: 0, scale: 1 },
    transition: { duration: 0.8, ease: [0.25, 0.46, 0.45, 0.94] },
  },
  luxuryHover: {
    whileHover: { scale: 1.03, y: -5, boxShadow: "var(--shadow-luxury)" },
    whileTap: { scale: 0.98 },
  },
  serviceCardReveal: {
    initial: { opacity: 0, rotateY: -15 },
    animate: { opacity: 1, rotateY: 0 },
    transition: { duration: 0.6 },
  },
  pageTransition: {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -20 },
  },
};
```

## Components and Interfaces

### Monorepo Project Structure

**ZORUNLU:** Proje aşağıdaki monorepo yapısına göre organize edilecektir:

```
./
├── frontend/ (Next.js 15)
│   ├── app/                    # Next.js App Router
│   │   ├── layout.tsx         # Root layout with providers
│   │   ├── page.tsx           # Home page
│   │   ├── globals.css        # Global styles with @theme
│   │   ├── (auth)/            # Authentication routes
│   │   │   ├── login/
│   │   │   └── register/
│   │   ├── (dashboard)/       # Protected dashboard routes
│   │   │   ├── admin/
│   │   │   ├── staff/
│   │   │   └── customer/
│   │   ├── appointments/      # Public appointment routes
│   │   ├── services/          # Public services page
│   │   ├── gallery/           # Public gallery page
│   │   └── about/             # Public about page
│   ├── components/            # Reusable components
│   │   ├── ui/               # ShadCN/UI components
│   │   ├── layout/           # Layout components
│   │   ├── forms/            # Form components
│   │   └── features/         # Feature-specific components
│   ├── lib/                  # Utility libraries
│   │   ├── utils/            # Helper functions
│   │   ├── hooks/            # Custom hooks
│   │   ├── stores/           # Zustand stores
│   │   └── validations/      # Zod schemas
│   ├── types/                # TypeScript type definitions
│   └── styles/               # Additional styles
├── backend/ (NestJS)
│   ├── src/
│   │   ├── modules/          # Feature modules
│   │   ├── common/           # Shared utilities
│   │   ├── config/           # Configuration files
│   │   └── main.ts           # Application entry point
│   └── test/                 # Test files
├── shared/ (Ortak Tipler)
│   ├── types/               # Shared TypeScript interfaces
│   ├── schemas/             # Shared Zod validation schemas
│   └── constants/           # Shared constants
└── .kilocode/specs/         # Project specifications
    ├── beauty-salon-frontend/
    └── beauty-salon-management/
```

### Page Structure (Next.js 15 App Router)

```
frontend/app/
├── layout.tsx                 # Root layout with providers
├── page.tsx                   # Home page
├── globals.css                # Global styles with @theme
├── (auth)/
│   ├── login/
│   │   └── page.tsx          # Login page
│   └── register/
│       └── page.tsx          # Register page
├── (dashboard)/
│   ├── admin/
│   │   ├── page.tsx          # Admin dashboard
│   │   ├── appointments/
│   │   ├── users/
│   │   ├── services/
│   │   └── settings/
│   ├── staff/
│   │   ├── page.tsx          # Staff dashboard
│   │   ├── appointments/
│   │   └── schedule/
│   └── customer/
│       ├── page.tsx          # Customer dashboard
│       ├── appointments/
│       └── profile/
├── appointments/
│   ├── book/
│   │   └── page.tsx          # Appointment booking
│   └── track/
│       └── page.tsx          # Appointment tracking
├── services/
│   └── page.tsx              # Services showcase
├── gallery/
│   └── page.tsx              # Gallery page
└── about/
    └── page.tsx              # About page
```

### Component Architecture

#### Core Components

```typescript
// components/ui/ - ShadCN/UI Base Components
export { Button } from "./button";
export { Input } from "./input";
export { Card, CardContent, CardHeader, CardTitle } from "./card";
export {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "./form";
export {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./dialog";
export {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./table";
export { Badge } from "./badge";
export { Avatar, AvatarFallback, AvatarImage } from "./avatar";
export { Skeleton } from "./skeleton";
export { Toast, ToastProvider, ToastViewport } from "./toast";

// components/layout/ - Layout Components
export { Header } from "./header";
export { Footer } from "./footer";
export { Sidebar } from "./sidebar";
export { Navigation } from "./navigation";

// components/forms/ - Form Components
export { AppointmentBookingForm } from "./appointment-booking-form";
export { LoginForm } from "./login-form";
export { RegisterForm } from "./register-form";
export { ContactForm } from "./contact-form";

// components/features/ - Feature-specific Components
export { AppointmentCard } from "./appointment-card";
export { ServiceCard } from "./service-card";
export { StaffCard } from "./staff-card";
export { GalleryGrid } from "./gallery-grid";
export { ReviewCard } from "./review-card";
export { DashboardStats } from "./dashboard-stats";
```

#### Authentication Components

```typescript
// components/auth/LoginForm.tsx
/**
 * Kullanıcı giriş formu bileşeni
 * React Hook Form ve Zod validasyonu ile güvenli giriş işlemi
 */
interface LoginFormData {
  email: string;
  password: string;
}

/**
 * Giriş formu validasyon şeması
 * Email formatı ve şifre uzunluğu kontrolü
 */
const loginSchema = z.object({
  email: z.string().email("Geçerli bir email adresi giriniz"),
  password: z.string().min(6, "Şifre en az 6 karakter olmalıdır"),
});

/**
 * Kullanıcı giriş formu bileşeni
 * JWT tabanlı kimlik doğrulama ile giriş işlemini yönetir
 * @returns Giriş formu bileşeni
 */
export function LoginForm() {
  const form = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  const loginMutation = useMutation({
    mutationFn: authApi.login,
    onSuccess: (data) => {
      toast.success("Giriş başarılı!");
      router.push(getDashboardRoute(data.user.role));
    },
    onError: () => {
      toast.error("Giriş başarısız. Bilgilerinizi kontrol ediniz.");
    },
  });

  return (
    <motion.div
      initial="initial"
      animate="animate"
      variants={salonAnimations.elegantEntrance}
    >
      <Card className="w-full max-w-md mx-auto">
        <CardHeader>
          <CardTitle className="text-center font-luxury">Giriş Yap</CardTitle>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(loginMutation.mutate)}
              className="space-y-4"
            >
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input placeholder="email@example.com" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Şifre</FormLabel>
                    <FormControl>
                      <Input
                        type="password"
                        placeholder="••••••••"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button
                type="submit"
                className="w-full"
                disabled={loginMutation.isPending}
              >
                {loginMutation.isPending ? "Giriş yapılıyor..." : "Giriş Yap"}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </motion.div>
  );
}
```

#### Appointment Booking Components

```typescript
// components/appointments/AppointmentBookingForm.tsx
/**
 * Randevu oluşturma formu için veri arayüzü
 */
interface AppointmentFormData {
  serviceId: number;
  staffId?: number;
  appointmentDate: Date;
  notes?: string;
  customerInfo?: {
    firstName: string;
    lastName: string;
    phone: string;
    email?: string;
  };
}

/**
 * Çok adımlı randevu oluşturma formu bileşeni
 * Hizmet seçimi, tarih/saat seçimi ve müşteri bilgileri aşamalarından oluşur
 * @returns Randevu oluşturma formu bileşeni
 */
export function AppointmentBookingForm() {
  const [step, setStep] = useState(1);
  const form = useForm<AppointmentFormData>({
    resolver: zodResolver(appointmentSchema),
  });

  // Optimized queries with proper caching
  const { data: services } = useQuery({
    queryKey: ["services", "active"],
    queryFn: () => servicesApi.getActive(),
    staleTime: 30 * 60 * 1000, // 30 minutes
  });

  const { data: availableSlots } = useQuery({
    queryKey: ["slots", form.watch("serviceId"), form.watch("appointmentDate")],
    queryFn: () =>
      appointmentsApi.getAvailableSlots({
        serviceId: form.watch("serviceId"),
        date: form.watch("appointmentDate"),
      }),
    enabled: !!(form.watch("serviceId") && form.watch("appointmentDate")),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const createMutation = useMutation({
    mutationFn: appointmentsApi.create,
    onSuccess: (data) => {
      toast.success(`Randevu oluşturuldu! Takip No: ${data.trackingNumber}`);
      queryClient.invalidateQueries({ queryKey: ["appointments"] });
    },
  });

  return (
    <motion.div
      initial="initial"
      animate="animate"
      variants={salonAnimations.elegantEntrance}
    >
      <Card className="max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle className="font-luxury">Randevu Rezervasyonu</CardTitle>
          <div className="flex space-x-2">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className={`h-2 flex-1 rounded ${
                  i <= step ? "bg-primary-500" : "bg-gray-200"
                }`}
              />
            ))}
          </div>
        </CardHeader>
        <CardContent>
          <AnimatePresence mode="wait">
            {step === 1 && (
              <ServiceSelection
                services={services}
                onNext={(serviceId) => {
                  form.setValue("serviceId", serviceId);
                  setStep(2);
                }}
              />
            )}
            {step === 2 && (
              <DateTimeSelection
                availableSlots={availableSlots}
                onNext={(date) => {
                  form.setValue("appointmentDate", date);
                  setStep(3);
                }}
                onBack={() => setStep(1)}
              />
            )}
            {step === 3 && (
              <CustomerInfoForm
                form={form}
                onSubmit={createMutation.mutate}
                onBack={() => setStep(2)}
                isLoading={createMutation.isPending}
              />
            )}
          </AnimatePresence>
        </CardContent>
      </Card>
    </motion.div>
  );
}
```

### State Management Architecture

#### Zustand Stores

```typescript
// stores/authStore.ts
interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => void;
  refreshToken: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: null,
  isAuthenticated: false,

  login: async (credentials) => {
    const response = await authApi.login(credentials);
    set({
      user: response.user,
      token: response.accessToken,
      isAuthenticated: true,
    });
    localStorage.setItem("token", response.accessToken);
    localStorage.setItem("refreshToken", response.refreshToken);
  },

  logout: () => {
    set({ user: null, token: null, isAuthenticated: false });
    localStorage.removeItem("token");
    localStorage.removeItem("refreshToken");
  },

  refreshToken: async () => {
    const refreshToken = localStorage.getItem("refreshToken");
    if (!refreshToken) throw new Error("No refresh token");

    const response = await authApi.refresh({ refreshToken });
    set({ token: response.accessToken });
    localStorage.setItem("token", response.accessToken);
  },
}));

// stores/appointmentStore.ts
interface AppointmentState {
  appointments: Appointment[];
  selectedAppointment: Appointment | null;
  filters: AppointmentFilters;
  setAppointments: (appointments: Appointment[]) => void;
  addAppointment: (appointment: Appointment) => void;
  updateAppointment: (id: number, updates: Partial<Appointment>) => void;
  setFilters: (filters: Partial<AppointmentFilters>) => void;
}

export const useAppointmentStore = create<AppointmentState>((set, get) => ({
  appointments: [],
  selectedAppointment: null,
  filters: { status: "all", dateRange: "today" },

  setAppointments: (appointments) => set({ appointments }),

  addAppointment: (appointment) =>
    set((state) => ({
      appointments: [...state.appointments, appointment],
    })),

  updateAppointment: (id, updates) =>
    set((state) => ({
      appointments: state.appointments.map((apt) =>
        apt.id === id ? { ...apt, ...updates } : apt
      ),
    })),

  setFilters: (filters) =>
    set((state) => ({
      filters: { ...state.filters, ...filters },
    })),
}));
```

#### TanStack Query Configuration

```typescript
// lib/queryClient.ts
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes
      cacheTime: 10 * 60 * 1000, // 10 minutes
      retry: (failureCount, error) => {
        if (error?.status === 404) return false;
        return failureCount < 3;
      },
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: 1,
    },
  },
});

// hooks/useAppointments.ts
export function useAppointments(filters?: AppointmentFilters) {
  return useQuery({
    queryKey: ["appointments", filters],
    queryFn: () => appointmentsApi.getAll(filters),
    staleTime: 2 * 60 * 1000, // 2 minutes for real-time data
  });
}

export function useCreateAppointment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: appointmentsApi.create,
    onSuccess: (newAppointment) => {
      // Optimistic update
      queryClient.setQueryData(["appointments"], (old: Appointment[] = []) => [
        ...old,
        newAppointment,
      ]);

      // Invalidate related queries
      queryClient.invalidateQueries({ queryKey: ["appointments"] });
      queryClient.invalidateQueries({ queryKey: ["slots"] });
    },
  });
}
```

### Real-time Communication

#### WebSocket Integration

```typescript
// hooks/useWebSocket.ts
export function useWebSocket() {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const [socket, setSocket] = useState<Socket | null>(null);

  useEffect(() => {
    if (!user) return;

    const newSocket = io(process.env.NEXT_PUBLIC_WS_URL!, {
      auth: { token: localStorage.getItem("token") },
      transports: ["websocket"],
    });

    newSocket.on("connect", () => {
      console.log("WebSocket connected");
    });

    newSocket.on("appointment-created", (appointment: Appointment) => {
      toast.info(`Yeni randevu: ${appointment.trackingNumber}`);
      queryClient.invalidateQueries({ queryKey: ["appointments"] });
    });

    newSocket.on("appointment-updated", (appointment: Appointment) => {
      toast.info(`Randevu güncellendi: ${appointment.trackingNumber}`);
      queryClient.setQueryData(["appointments", appointment.id], appointment);
    });

    newSocket.on("appointment-status-changed", ({ appointmentId, status }) => {
      queryClient.setQueryData(["appointments"], (old: Appointment[] = []) =>
        old.map((apt) => (apt.id === appointmentId ? { ...apt, status } : apt))
      );
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, [user, queryClient]);

  return socket;
}
```

## Data Models

### TypeScript Interfaces

```typescript
// types/auth.ts
export interface User {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}

export enum UserRole {
  ADMIN = "ADMIN",
  STAFF = "STAFF",
  CUSTOMER = "CUSTOMER",
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
}

// types/appointment.ts
export interface Appointment {
  id: number;
  userId: number;
  serviceId: number;
  staffId?: number;
  appointmentDate: string;
  status: AppointmentStatus;
  trackingNumber: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  user: User;
  service: Service;
  staff?: Staff;
}

export enum AppointmentStatus {
  PENDING = "PENDING",
  CONFIRMED = "CONFIRMED",
  COMPLETED = "COMPLETED",
  CANCELLED = "CANCELLED",
}

export interface CreateAppointmentDto {
  serviceId: number;
  staffId?: number;
  appointmentDate: string;
  notes?: string;
  customerInfo?: {
    firstName: string;
    lastName: string;
    phone: string;
    email?: string;
  };
}

// types/service.ts
export interface Service {
  id: number;
  name: string;
  description: string;
  price: number;
  duration: number;
  categoryId?: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  category?: ServiceCategory;
}

export interface ServiceCategory {
  id: number;
  name: string;
  description?: string;
  isActive: boolean;
  services: Service[];
}

// types/staff.ts
export interface Staff {
  id: number;
  userId: number;
  specialization?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  user: User;
  workingHours: WorkingHours[];
}

export interface WorkingHours {
  id: number;
  staffId: number;
  dayOfWeek?: DayOfWeek;
  startTime: string;
  endTime: string;
  specificDate?: string;
  isSpecialDay: boolean;
}

export enum DayOfWeek {
  MONDAY = "MONDAY",
  TUESDAY = "TUESDAY",
  WEDNESDAY = "WEDNESDAY",
  THURSDAY = "THURSDAY",
  FRIDAY = "FRIDAY",
  SATURDAY = "SATURDAY",
  SUNDAY = "SUNDAY",
}
```

## Error Handling

### Error Boundary Components

```typescript
// components/ErrorBoundary.tsx
interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<
  PropsWithChildren<{}>,
  ErrorBoundaryState
> {
  constructor(props: PropsWithChildren<{}>) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Error caught by boundary:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[400px] p-8">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">
              Bir şeyler ters gitti
            </h2>
            <p className="text-gray-600 mb-6">
              Sayfa yüklenirken bir hata oluştu. Lütfen sayfayı yenileyin.
            </p>
            <Button onClick={() => window.location.reload()}>
              Sayfayı Yenile
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

// Global error handling
export function GlobalErrorHandler() {
  useEffect(() => {
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      console.error("Unhandled promise rejection:", event.reason);
      toast.error("Beklenmeyen bir hata oluştu");
    };

    window.addEventListener("unhandledrejection", handleUnhandledRejection);

    return () => {
      window.removeEventListener(
        "unhandledrejection",
        handleUnhandledRejection
      );
    };
  }, []);

  return null;
}
```

## Testing Strategy

### Testing Architecture

```typescript
// __tests__/components/AppointmentBookingForm.test.tsx
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AppointmentBookingForm } from "@/components/appointments/AppointmentBookingForm";

const createTestQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

const TestWrapper = ({ children }: { children: React.ReactNode }) => {
  const queryClient = createTestQueryClient();
  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};

describe("AppointmentBookingForm", () => {
  it("should render service selection step initially", () => {
    render(
      <TestWrapper>
        <AppointmentBookingForm />
      </TestWrapper>
    );

    expect(screen.getByText("Hizmet Seçimi")).toBeInTheDocument();
  });

  it("should proceed to date selection after service selection", async () => {
    render(
      <TestWrapper>
        <AppointmentBookingForm />
      </TestWrapper>
    );

    const serviceButton = screen.getByText("Saç Kesimi");
    fireEvent.click(serviceButton);

    await waitFor(() => {
      expect(screen.getByText("Tarih ve Saat Seçimi")).toBeInTheDocument();
    });
  });
});

// __tests__/hooks/useAppointments.test.ts
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useAppointments } from "@/hooks/useAppointments";

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};

describe("useAppointments", () => {
  it("should fetch appointments successfully", async () => {
    const { result } = renderHook(() => useAppointments(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(result.current.data).toBeDefined();
  });
});
```

### E2E Testing with Playwright

```typescript
// e2e/appointment-booking.spec.ts
import { test, expect } from "@playwright/test";

test.describe("Appointment Booking Flow", () => {
  test("should complete appointment booking successfully", async ({ page }) => {
    await page.goto("/appointments/book");

    // Step 1: Service Selection
    await expect(page.getByText("Hizmet Seçimi")).toBeVisible();
    await page.getByText("Saç Kesimi").click();
    await page.getByRole("button", { name: "Devam" }).click();

    // Step 2: Date and Time Selection
    await expect(page.getByText("Tarih ve Saat Seçimi")).toBeVisible();
    await page.getByText("Bugün").click();
    await page.getByText("14:00").click();
    await page.getByRole("button", { name: "Devam" }).click();

    // Step 3: Customer Information
    await expect(page.getByText("Müşteri Bilgileri")).toBeVisible();
    await page.getByPlaceholder("Ad").fill("Test");
    await page.getByPlaceholder("Soyad").fill("User");
    await page.getByPlaceholder("Telefon").fill("5551234567");
    await page.getByRole("button", { name: "Randevu Oluştur" }).click();

    // Success
    await expect(page.getByText("Randevu oluşturuldu!")).toBeVisible();
    await expect(page.getByText(/Takip No:/)).toBeVisible();
  });
});
```

## Performance Optimization

### Next.js 15 Optimizations

```typescript
// app/layout.tsx - Root Layout with Performance Optimizations
import { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    template: "%s | Beauty Salon",
    default: "Beauty Salon - Profesyonel Güzellik Hizmetleri",
  },
  description: "Modern ve lüks bayan kuaför salonu",
  keywords: ["kuaför", "güzellik", "saç", "bakım"],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="tr" className={`${inter.variable} ${playfair.variable}`}>
      <body className="font-body antialiased">
        <Providers>
          <ErrorBoundary>
            <GlobalErrorHandler />
            {children}
          </ErrorBoundary>
        </Providers>
      </body>
    </html>
  );
}

// components/Providers.tsx - Optimized Providers
("use client");

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "next-themes";
import { useState } from "react";

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 5 * 60 * 1000,
            cacheTime: 10 * 60 * 1000,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider
        attribute="class"
        defaultTheme="light"
        enableSystem
        disableTransitionOnChange
      >
        {children}
        <Toaster />
      </ThemeProvider>
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}
```

### Görsel İçerik Yönetimi ve Optimizasyon

**ZORUNLU:** Görsel içerik yönetimi aşağıdaki kurallara göre yapılacaktır:

#### Görsel İçerik Kuralları
1. **Web Search MCP** ile salon temasına uygun görseller ara
2. **Image Downloader MCP** ile bulunan görselleri indir ve optimize et
3. **WebP format** optimizasyonu zorunlu
4. **Next.js Image component** ile responsive optimizasyon

**Arama Terimleri:**
- "luxury beauty salon interior"
- "elegant hair salon design"
- "beauty treatment room"

#### Image Optimization Strategy

```typescript
// components/OptimizedImage.tsx
import Image from "next/image";
import { useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Optimize edilmiş görsel bileşeni
 * WebP format ve responsive optimizasyon zorunlu
 * @param src - Görsel kaynağı
 * @param alt - Alternatif metin
 * @param width - Görsel genişliği
 * @param height - Görsel yüksekliği
 * @param className - CSS sınıf adı
 * @param priority - Öncelikli yükleme
 * @returns Optimize edilmiş görsel bileşeni
 */
export function OptimizedImage({
  src,
  alt,
  width,
  height,
  className,
  priority = false,
}: OptimizedImageProps) {
  const [isLoading, setIsLoading] = useState(true);

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {isLoading && <Skeleton className="absolute inset-0 w-full h-full" />}
      <Image
        src={src}
        alt={alt}
        width={width}
        height={height}
        priority={priority}
        className={`transition-opacity duration-300 ${
          isLoading ? "opacity-0" : "opacity-100"
        }`}
        onLoad={() => setIsLoading(false)}
        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
      />
    </div>
  );
}

// lib/imageLoader.ts - Custom Image Loader
/**
 * Özel görsel yükleyici
 * WebP format optimizasyonu için kullanılır
 * @param src - Görsel kaynağı
 * @param width - İstenen genişlik
 * @param quality - Kalite ayarı (varsayılan: 75)
 * @returns Optimize edilmiş görsel URL'i
 */
export default function imageLoader({
  src,
  width,
  quality,
}: {
  src: string;
  width: number;
  quality?: number;
}) {
  return `${src}?w=${width}&q=${quality || 75}`;
}
```

### Bundle Optimization

```typescript
// next.config.js
/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    optimizePackageImports: ["@radix-ui/react-icons", "lucide-react"],
  },
  images: {
    formats: ["image/webp", "image/avif"],
    loader: "custom",
    loaderFile: "./lib/imageLoader.ts",
  },
  webpack: (config, { dev, isServer }) => {
    if (!dev && !isServer) {
      config.optimization.splitChunks.chunks = "all";
      config.optimization.splitChunks.cacheGroups = {
        ...config.optimization.splitChunks.cacheGroups,
        vendor: {
          test: /[\\/]node_modules[\\/]/,
          name: "vendors",
          chunks: "all",
        },
      };
    }
    return config;
  },
};

module.exports = nextConfig;
```

Bu design dokümanı, beauty salon frontend projesinin tüm teknik detaylarını, modern teknolojilerin entegrasyonunu ve performans optimizasyonlarını kapsamaktadır. Sistem, kullanıcı deneyimini ön planda tutarak lüks ve profesyonel bir salon arayüzü sunacaktır.
