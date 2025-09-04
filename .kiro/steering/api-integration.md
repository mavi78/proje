---
inclusion: always
---

# API Integration Guidelines

Bu kurallar beauty salon management sisteminde frontend-backend entegrasyonu için **ZORUNLU** kurallardır.

**Spec Entegrasyonu:**

- **beauty-salon-management** (Backend): API endpoint'leri ve business logic
- **beauty-salon-frontend** (Frontend): API client ve UI entegrasyonu

## 1. API Endpoint Referansı

**KURAL:** Tüm API çağrıları `api-docs.json` dosyasındaki endpoint'lere uygun olacak.

**Zorunlu Endpoint'ler:**

### Authentication Endpoints

- `POST /api/v1/auth/login` - Kullanıcı girişi
- `POST /api/v1/auth/register` - Kullanıcı kaydı
- `POST /api/v1/auth/refresh` - Token yenileme

### User Management Endpoints

- `GET /api/v1/users/profile` - Profil bilgileri
- `PUT /api/v1/users/profile` - Profil güncelleme
- `GET /api/v1/users` - Kullanıcı listesi (admin)
- `POST /api/v1/users` - Yeni kullanıcı (admin)

### Staff Management Endpoints

- `GET /api/v1/staff` - Çalışan listesi
- `GET /api/v1/staff/dashboard` - Çalışan dashboard
- `POST /api/v1/staff/{id}/block-availability` - Müsaitlik bloke
- `GET /api/v1/staff/{id}/working-hours` - Çalışma saatleri

### Appointment Endpoints

- `POST /api/v1/appointments` - Randevu oluştur
- `GET /api/v1/appointments` - Randevu listesi
- `GET /api/v1/appointments/track/{trackingNumber}` - Randevu takip
- `GET /api/v1/appointments/today` - Bugünkü randevular
- `GET /api/v1/appointments/pending` - Bekleyen randevular
- `PATCH /api/v1/appointments/{id}/approve` - Randevu onayla
- `PATCH /api/v1/appointments/{id}/cancel` - Randevu iptal
- `GET /api/v1/appointments/availability/slots` - Müsait saatler

### Service Management Endpoints

- `GET /api/v1/services` - Hizmet listesi
- `GET /api/v1/services/active` - Aktif hizmetler
- `GET /api/v1/service-categories` - Kategori listesi
- `GET /api/v1/service-categories/active` - Aktif kategoriler

## 2. API Response Format Standardı

**KURAL:** Tüm API response'ları standart format kullanacak.

**Standard Response Format:**

```typescript
interface ApiResponse<T> {
  data?: T;
  message?: string;
  _metadata: {
    version: string;
    timestamp: string;
  };
}

interface ApiError {
  message: string;
  statusCode: number;
  error?: string;
}
```

## 3. Error Handling Kuralları

**KURAL:** API hataları tutarlı şekilde handle edilecek.

**HTTP Status Code Mapping:**

- `200` - Başarılı işlem
- `201` - Başarılı oluşturma
- `400` - Geçersiz veri
- `401` - Yetkisiz erişim
- `403` - Yetersiz yetki
- `404` - Kaynak bulunamadı
- `409` - Çakışma (conflict)

**Frontend Error Handling:**

```typescript
// API client error interceptor
axios.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired, redirect to login
      useAuthStore.getState().logout();
      router.push("/login");
    }
    return Promise.reject(error);
  }
);
```

## 4. Authentication Flow

**KURAL:** JWT tabanlı authentication flow uygulanacak.

**Authentication Process:**

1. Login form ile credentials gönder
2. Backend'den accessToken ve refreshToken al
3. Token'ları güvenli şekilde sakla (localStorage)
4. Her API request'inde Authorization header ekle
5. Token expire olduğunda otomatik refresh yap

**Protected Routes:**

```typescript
// Route protection middleware
export function withAuth(Component: React.ComponentType) {
  return function AuthenticatedComponent(props: any) {
    const { isAuthenticated } = useAuthStore();

    if (!isAuthenticated) {
      redirect("/login");
    }

    return <Component {...props} />;
  };
}
```

## 5. Real-time Communication

**KURAL:** WebSocket bağlantısı authentication ile korunacak.

**WebSocket Events:**

- `appointment-created` - Yeni randevu bildirimi
- `appointment-updated` - Randevu güncelleme
- `appointment-status-changed` - Durum değişikliği
- `staff-availability-changed` - Çalışan müsaitlik değişikliği

**Connection Management:**

```typescript
const socket = io(process.env.NEXT_PUBLIC_WS_URL!, {
  auth: { token: localStorage.getItem("token") },
  transports: ["websocket"],
});
```

## 6. Data Validation

**KURAL:** Tüm form verileri Zod schema ile validate edilecek.

**Validation Schemas:**

```typescript
// Appointment booking schema
export const appointmentSchema = z.object({
  serviceId: z.number().positive("Hizmet seçimi zorunludur"),
  appointmentDate: z.date().min(new Date(), "Geçmiş tarih seçilemez"),
  notes: z.string().optional(),
  customerInfo: z
    .object({
      firstName: z.string().min(2, "Ad en az 2 karakter olmalıdır"),
      lastName: z.string().min(2, "Soyad en az 2 karakter olmalıdır"),
      phone: z.string().regex(/^5\d{9}$/, "Geçerli telefon numarası giriniz"),
      email: z.string().email("Geçerli email adresi giriniz").optional(),
    })
    .optional(),
});
```

## 7. Caching Strategy

**KURAL:** TanStack Query ile optimize edilmiş caching uygulanacak.

**Cache Durations:**

- Static data (services, categories): 30 minutes
- Dynamic data (appointments): 2 minutes
- User profile: 10 minutes
- Available slots: 5 minutes

**Cache Invalidation:**

```typescript
// Appointment oluşturulduğunda ilgili cache'leri invalidate et
queryClient.invalidateQueries({ queryKey: ["appointments"] });
queryClient.invalidateQueries({ queryKey: ["slots"] });
queryClient.invalidateQueries({ queryKey: ["dashboard"] });
```

Bu kurallar beauty salon management sisteminin tüm bileşenleri için **MUTLAK** kurallardır ve **HİÇBİR DURUMDA** ihlal edilmeyecektir.

## 8. Cross-Spec Integration Rules

### Backend-Frontend Data Flow

**KURAL:** Her iki spec arasında veri akışı tutarlı olacak.

**Backend Responsibilities (beauty-salon-management):**

- API endpoint'leri tanımlama ve implementasyon
- Database schema ve business logic
- Authentication ve authorization
- Real-time WebSocket events

**Frontend Responsibilities (beauty-salon-frontend):**

- API client konfigürasyonu
- UI component'leri ve form handling
- State management ve caching
- User experience ve responsive design

### Shared Types and Contracts

**KURAL:** Her iki spec'te de kullanılacak ortak tipler `shared/` dizininde tanımlanacak.

**Shared Components:**

- TypeScript interface'leri
- API response types
- Validation schemas (Zod)
- WebSocket event types

### Development Workflow

**KURAL:** Spec'ler arası geliştirme sırası:

1. **Backend First**: API endpoint'leri ve database schema
2. **Contract Definition**: Shared types ve API contracts
3. **Frontend Integration**: UI component'leri ve API entegrasyonu
4. **End-to-End Testing**: Her iki spec'in birlikte çalışması
