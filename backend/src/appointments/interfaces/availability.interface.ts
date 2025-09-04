/**
 * Zaman dilimi interface'i
 * Müsait randevu saatlerini temsil eder
 */
export interface TimeSlot {
  /** Başlangıç saati (HH:mm formatında) */
  startTime: string;

  /** Bitiş saati (HH:mm formatında) */
  endTime: string;

  /** Çalışan ID'si (eğer belirli bir çalışan için ise) */
  staffId?: number;

  /** Çalışan bilgileri */
  staff?: {
    id: number;
    user: {
      firstName: string;
      lastName: string;
    };
    specialization?: string | null;
  };

  /** Bu slot'un müsait olup olmadığı */
  isAvailable: boolean;

  /** Müsait değilse nedeni */
  unavailableReason?: string;
}

/**
 * Günlük müsaitlik interface'i
 * Bir günün tüm müsait saatlerini içerir
 */
export interface DayAvailability {
  /** Tarih (YYYY-MM-DD formatında) */
  date: string;

  /** Müsait zaman dilimleri */
  timeSlots: TimeSlot[];

  /** Bu günün çalışma günü olup olmadığı */
  isWorkingDay: boolean;

  /** Çalışma günü değilse nedeni */
  nonWorkingReason?: string;
}

/**
 * Çalışan kapasitesi interface'i
 * Çalışan bazında kapasite yönetimi için
 */
export interface StaffCapacity {
  /** Çalışan ID'si */
  staffId: number;

  /** Çalışan bilgileri */
  staff: {
    id: number;
    user: {
      firstName: string;
      lastName: string;
    };
    specialization?: string | null;
    isActive: boolean;
  };

  /** Toplam kapasite (dakika cinsinden) */
  totalCapacity: number;

  /** Kullanılan kapasite (dakika cinsinden) */
  usedCapacity: number;

  /** Kalan kapasite (dakika cinsinden) */
  remainingCapacity: number;

  /** Kapasite kullanım oranı (0-1 arası) */
  utilizationRate: number;
}

/**
 * Çakışma bilgisi interface'i
 * Randevu çakışmalarını detaylandırır
 */
export interface ConflictInfo {
  /** Çakışan randevu ID'si */
  appointmentId: number;

  /** Çakışma başlangıç saati */
  conflictStart: string;

  /** Çakışma bitiş saati */
  conflictEnd: string;

  /** Çakışma türü */
  conflictType: 'STAFF_BUSY' | 'TIME_OVERLAP' | 'CAPACITY_FULL';

  /** Çakışma açıklaması */
  description: string;
}
