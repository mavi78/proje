/**
 * Cache key constants - Uygulama genelinde kullanılan cache key'leri
 * Bu dosya cache key'lerini merkezi olarak yönetmek için kullanılır
 */

export const CACHE_KEYS = {
  // User cache keys
  USER: {
    BY_ID: (id: number) => `user:${id}`,
    BY_EMAIL: (email: string) => `user:email:${email}`,
    PROFILE: (id: number) => `user:profile:${id}`,
    ALL: 'users:all',
  },

  // Service cache keys
  SERVICE: {
    BY_ID: (id: number) => `service:${id}`,
    ALL_ACTIVE: 'services:active',
    ALL: 'services:all',
    BY_CATEGORY: (category: string) => `services:category:${category}`,
  },

  // Appointment cache keys
  APPOINTMENT: {
    BY_ID: (id: number) => `appointment:${id}`,
    BY_USER: (userId: number) => `appointments:user:${userId}`,
    BY_STAFF: (staffId: number) => `appointments:staff:${staffId}`,
    BY_DATE: (date: string) => `appointments:date:${date}`,
    AVAILABLE_SLOTS: (serviceId: number, date: string, staffId?: number) =>
      `slots:${serviceId}:${date}:${staffId || 'any'}`,
    TODAY: 'appointments:today',
    PENDING: 'appointments:pending',
  },

  // Staff cache keys
  STAFF: {
    BY_ID: (id: number) => `staff:${id}`,
    ALL_ACTIVE: 'staff:active',
    WORKING_HOURS: (staffId: number) => `staff:working-hours:${staffId}`,
    AVAILABILITY: (staffId: number, date: string) =>
      `staff:availability:${staffId}:${date}`,
  },

  // Working hours cache keys
  WORKING_HOURS: {
    BY_STAFF: (staffId: number) => `working-hours:staff:${staffId}`,
    BY_DATE: (date: string) => `working-hours:date:${date}`,
    SPECIAL_DAYS: 'working-hours:special-days',
  },

  // Payment cache keys
  PAYMENT: {
    BY_ID: (id: number) => `payment:${id}`,
    BY_APPOINTMENT: (appointmentId: number) =>
      `payment:appointment:${appointmentId}`,
    STATS: 'payments:stats',
  },

  // Discount cache keys
  DISCOUNT: {
    BY_ID: (id: number) => `discount:${id}`,
    BY_CODE: (code: string) => `discount:code:${code}`,
    ALL_ACTIVE: 'discounts:active',
  },

  // Gallery cache keys
  GALLERY: {
    BY_ID: (id: number) => `gallery:${id}`,
    ALL_ACTIVE: 'gallery:active',
    BY_TYPE: (type: string) => `gallery:type:${type}`,
    IMAGES: 'gallery:images',
    VIDEOS: 'gallery:videos',
  },

  // Review cache keys
  REVIEW: {
    BY_ID: (id: number) => `review:${id}`,
    BY_USER: (userId: number) => `reviews:user:${userId}`,
    BY_APPOINTMENT: (appointmentId: number) =>
      `review:appointment:${appointmentId}`,
    APPROVED: 'reviews:approved',
    STATS: 'reviews:stats',
  },

  // Customer notes cache keys
  CUSTOMER_NOTE: {
    BY_ID: (id: number) => `customer-note:${id}`,
    BY_USER: (userId: number) => `customer-notes:user:${userId}`,
    BY_STAFF: (staffId: number) => `customer-notes:staff:${staffId}`,
  },

  // Dashboard cache keys
  DASHBOARD: {
    ADMIN_STATS: 'dashboard:admin:stats',
    STAFF_STATS: (staffId: number) => `dashboard:staff:${staffId}:stats`,
    TODAY_APPOINTMENTS: 'dashboard:today:appointments',
    WEEKLY_STATS: 'dashboard:weekly:stats',
    MONTHLY_STATS: 'dashboard:monthly:stats',
  },

  // System cache keys
  SYSTEM: {
    CONFIG: 'system:config',
    HEALTH: 'system:health',
    STATS: 'system:stats',
  },
} as const;

/**
 * Cache TTL constants (milliseconds)
 */
export const CACHE_TTL = {
  SHORT: 60 * 1000, // 1 dakika
  MEDIUM: 5 * 60 * 1000, // 5 dakika
  LONG: 30 * 60 * 1000, // 30 dakika
  VERY_LONG: 60 * 60 * 1000, // 1 saat
  DAILY: 24 * 60 * 60 * 1000, // 1 gün
} as const;

/**
 * Cache invalidation patterns
 */
export const CACHE_INVALIDATION_PATTERNS = {
  // User related invalidations
  USER_UPDATED: (userId: number) => [
    CACHE_KEYS.USER.BY_ID(userId),
    CACHE_KEYS.USER.ALL,
    `appointments:user:${userId}`,
  ],

  // Service related invalidations
  SERVICE_UPDATED: (serviceId: number) => [
    CACHE_KEYS.SERVICE.BY_ID(serviceId),
    CACHE_KEYS.SERVICE.ALL,
    CACHE_KEYS.SERVICE.ALL_ACTIVE,
    'slots:*', // Tüm available slots cache'ini temizle
  ],

  // Appointment related invalidations
  APPOINTMENT_CREATED: (userId?: number, staffId?: number) => [
    CACHE_KEYS.APPOINTMENT.TODAY,
    CACHE_KEYS.APPOINTMENT.PENDING,
    CACHE_KEYS.DASHBOARD.ADMIN_STATS,
    ...(userId ? [CACHE_KEYS.APPOINTMENT.BY_USER(userId)] : []),
    ...(staffId
      ? [
          CACHE_KEYS.APPOINTMENT.BY_STAFF(staffId),
          CACHE_KEYS.DASHBOARD.STAFF_STATS(staffId),
        ]
      : []),
    'slots:*', // Tüm available slots cache'ini temizle
  ],

  // Staff related invalidations
  STAFF_UPDATED: (staffId: number) => [
    CACHE_KEYS.STAFF.BY_ID(staffId),
    CACHE_KEYS.STAFF.ALL_ACTIVE,
    CACHE_KEYS.STAFF.WORKING_HOURS(staffId),
    `staff:availability:${staffId}:*`,
  ],

  // Working hours related invalidations
  WORKING_HOURS_UPDATED: (staffId: number) => [
    CACHE_KEYS.WORKING_HOURS.BY_STAFF(staffId),
    CACHE_KEYS.STAFF.WORKING_HOURS(staffId),
    `staff:availability:${staffId}:*`,
    'slots:*', // Tüm available slots cache'ini temizle
  ],
} as const;
