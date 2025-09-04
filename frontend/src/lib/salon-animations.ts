/**
 * Salon-Specific Animation Variants
 * Beauty salon temasına özel animasyon varyantları
 * Lüks ve zarif salon deneyimi için tasarlanmış
 */

import { Variants } from "framer-motion";
import { salonEasing } from "./animations";

/**
 * Hero section animasyonları
 * Ana sayfa için etkileyici giriş efektleri
 */
export const heroAnimations = {
  // Ana başlık animasyonu
  title: {
    initial: {
      opacity: 0,
      y: 50,
      scale: 0.9,
    },
    animate: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        duration: 1.2,
        ease: salonEasing.luxury,
        delay: 0.2,
      },
    },
  } as Variants,

  // Alt başlık animasyonu
  subtitle: {
    initial: {
      opacity: 0,
      y: 30,
    },
    animate: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.8,
        ease: salonEasing.elegant,
        delay: 0.6,
      },
    },
  } as Variants,

  // CTA buton animasyonu
  cta: {
    initial: {
      opacity: 0,
      scale: 0.8,
    },
    animate: {
      opacity: 1,
      scale: 1,
      transition: {
        duration: 0.6,
        ease: salonEasing.bounce,
        delay: 1.0,
      },
    },
    hover: {
      scale: 1.05,
      y: -2,
      boxShadow: "0 10px 25px rgba(236, 72, 153, 0.3)",
      transition: {
        duration: 0.3,
        ease: salonEasing.luxury,
      },
    },
    tap: {
      scale: 0.98,
      transition: {
        duration: 0.1,
      },
    },
  } as Variants,

  // Hero görsel animasyonu
  image: {
    initial: {
      opacity: 0,
      scale: 1.1,
      filter: "blur(10px)",
    },
    animate: {
      opacity: 1,
      scale: 1,
      filter: "blur(0px)",
      transition: {
        duration: 1.5,
        ease: salonEasing.elegant,
        delay: 0.4,
      },
    },
  } as Variants,
};

/**
 * Service card animasyonları
 * Hizmet kartları için özel efektler
 */
export const serviceAnimations = {
  // Kart container animasyonu
  card: {
    initial: {
      opacity: 0,
      y: 60,
      rotateX: -15,
    },
    animate: {
      opacity: 1,
      y: 0,
      rotateX: 0,
      transition: {
        duration: 0.8,
        ease: salonEasing.elegant,
      },
    },
    hover: {
      y: -10,
      rotateX: 5,
      scale: 1.02,
      boxShadow: "0 25px 50px rgba(0, 0, 0, 0.15)",
      transition: {
        duration: 0.4,
        ease: salonEasing.luxury,
      },
    },
  } as Variants,

  // Kart görseli animasyonu
  image: {
    initial: {
      scale: 1.2,
      opacity: 0,
    },
    animate: {
      scale: 1,
      opacity: 1,
      transition: {
        duration: 1.0,
        ease: salonEasing.gentle,
      },
    },
    hover: {
      scale: 1.1,
      transition: {
        duration: 0.6,
        ease: salonEasing.luxury,
      },
    },
  } as Variants,

  // Kart içerik animasyonu
  content: {
    initial: {
      opacity: 0,
      y: 20,
    },
    animate: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.6,
        ease: salonEasing.elegant,
        delay: 0.2,
      },
    },
  } as Variants,

  // Fiyat badge animasyonu
  price: {
    initial: {
      opacity: 0,
      scale: 0,
      rotate: -10,
    },
    animate: {
      opacity: 1,
      scale: 1,
      rotate: 0,
      transition: {
        duration: 0.5,
        ease: salonEasing.bounce,
        delay: 0.4,
      },
    },
    hover: {
      scale: 1.1,
      rotate: 5,
      transition: {
        duration: 0.3,
      },
    },
  } as Variants,
};

/**
 * Gallery animasyonları
 * Galeri görselleri için özel efektler
 */
export const galleryAnimations = {
  // Grid container animasyonu
  grid: {
    initial: {},
    animate: {
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.2,
      },
    },
  } as Variants,

  // Galeri item animasyonu
  item: {
    initial: {
      opacity: 0,
      scale: 0.8,
      filter: "blur(5px)",
    },
    animate: {
      opacity: 1,
      scale: 1,
      filter: "blur(0px)",
      transition: {
        duration: 0.6,
        ease: salonEasing.elegant,
      },
    },
    hover: {
      scale: 1.05,
      zIndex: 10,
      boxShadow: "0 20px 40px rgba(0, 0, 0, 0.2)",
      transition: {
        duration: 0.3,
        ease: salonEasing.luxury,
      },
    },
  } as Variants,

  // Overlay animasyonu
  overlay: {
    initial: {
      opacity: 0,
    },
    hover: {
      opacity: 1,
      transition: {
        duration: 0.3,
      },
    },
  } as Variants,
};

/**
 * Appointment booking animasyonları
 * Randevu formu için özel efektler
 */
export const appointmentAnimations = {
  // Form step animasyonu
  step: {
    initial: {
      opacity: 0,
      x: 50,
    },
    animate: {
      opacity: 1,
      x: 0,
      transition: {
        duration: 0.5,
        ease: salonEasing.elegant,
      },
    },
    exit: {
      opacity: 0,
      x: -50,
      transition: {
        duration: 0.3,
        ease: salonEasing.gentle,
      },
    },
  } as Variants,

  // Progress bar animasyonu
  progress: {
    initial: {
      scaleX: 0,
    },
    animate: {
      scaleX: 1,
      transition: {
        duration: 0.8,
        ease: salonEasing.luxury,
      },
    },
  } as Variants,

  // Service selection animasyonu
  serviceOption: {
    initial: {
      opacity: 0,
      y: 20,
      scale: 0.95,
    },
    animate: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        duration: 0.4,
        ease: salonEasing.gentle,
      },
    },
    selected: {
      scale: 1.02,
      borderColor: "rgb(236, 72, 153)",
      boxShadow: "0 0 0 2px rgba(236, 72, 153, 0.2)",
      transition: {
        duration: 0.2,
        ease: salonEasing.luxury,
      },
    },
    hover: {
      scale: 1.01,
      y: -2,
      transition: {
        duration: 0.2,
      },
    },
  } as Variants,

  // Date picker animasyonu
  calendar: {
    initial: {
      opacity: 0,
      scale: 0.9,
      y: 20,
    },
    animate: {
      opacity: 1,
      scale: 1,
      y: 0,
      transition: {
        duration: 0.4,
        ease: salonEasing.elegant,
      },
    },
  } as Variants,
};

/**
 * Staff dashboard animasyonları
 * Çalışan paneli için özel efektler
 */
export const dashboardAnimations = {
  // Stat card animasyonu
  statCard: {
    initial: {
      opacity: 0,
      y: 30,
      scale: 0.9,
    },
    animate: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        duration: 0.6,
        ease: salonEasing.elegant,
      },
    },
    hover: {
      y: -5,
      scale: 1.02,
      boxShadow: "0 15px 30px rgba(0, 0, 0, 0.1)",
      transition: {
        duration: 0.3,
        ease: salonEasing.luxury,
      },
    },
  } as Variants,

  // Chart animasyonu
  chart: {
    initial: {
      opacity: 0,
      scale: 0.8,
    },
    animate: {
      opacity: 1,
      scale: 1,
      transition: {
        duration: 0.8,
        ease: salonEasing.elegant,
        delay: 0.2,
      },
    },
  } as Variants,

  // Table row animasyonu
  tableRow: {
    initial: {
      opacity: 0,
      x: -20,
    },
    animate: {
      opacity: 1,
      x: 0,
      transition: {
        duration: 0.4,
        ease: salonEasing.gentle,
      },
    },
    hover: {
      backgroundColor: "rgba(236, 72, 153, 0.05)",
      transition: {
        duration: 0.2,
      },
    },
  } as Variants,
};

/**
 * Navigation animasyonları
 * Menü ve navigasyon için özel efektler
 */
export const navigationAnimations = {
  // Mobile menu animasyonu
  mobileMenu: {
    initial: {
      opacity: 0,
      height: 0,
    },
    animate: {
      opacity: 1,
      height: "auto",
      transition: {
        duration: 0.4,
        ease: salonEasing.elegant,
        height: {
          duration: 0.4,
        },
        opacity: {
          duration: 0.3,
          delay: 0.1,
        },
      },
    },
    exit: {
      opacity: 0,
      height: 0,
      transition: {
        duration: 0.3,
        ease: salonEasing.gentle,
        height: {
          duration: 0.3,
          delay: 0.1,
        },
        opacity: {
          duration: 0.2,
        },
      },
    },
  } as Variants,

  // Menu item animasyonu
  menuItem: {
    initial: {
      opacity: 0,
      x: -20,
    },
    animate: {
      opacity: 1,
      x: 0,
      transition: {
        duration: 0.3,
        ease: salonEasing.gentle,
      },
    },
    hover: {
      x: 5,
      color: "rgb(236, 72, 153)",
      transition: {
        duration: 0.2,
      },
    },
  } as Variants,

  // Breadcrumb animasyonu
  breadcrumb: {
    initial: {
      opacity: 0,
      y: -10,
    },
    animate: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.4,
        ease: salonEasing.gentle,
      },
    },
  } as Variants,
};

/**
 * Notification animasyonları
 * Toast ve alert'ler için özel efektler
 */
export const notificationAnimations = {
  // Toast animasyonu
  toast: {
    initial: {
      opacity: 0,
      y: 50,
      scale: 0.3,
    },
    animate: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        duration: 0.4,
        ease: salonEasing.bounce,
      },
    },
    exit: {
      opacity: 0,
      y: 20,
      scale: 0.95,
      transition: {
        duration: 0.3,
        ease: salonEasing.gentle,
      },
    },
  } as Variants,

  // Success notification
  success: {
    initial: {
      opacity: 0,
      scale: 0,
      rotate: -180,
    },
    animate: {
      opacity: 1,
      scale: 1,
      rotate: 0,
      transition: {
        duration: 0.6,
        ease: salonEasing.bounce,
      },
    },
  } as Variants,

  // Error notification
  error: {
    initial: {
      opacity: 0,
      x: 100,
    },
    animate: {
      opacity: 1,
      x: 0,
      transition: {
        duration: 0.4,
        ease: salonEasing.sharp,
      },
    },
  } as Variants,
};

/**
 * Loading animasyonları
 * Skeleton ve spinner'lar için özel efektler
 */
export const loadingAnimations = {
  // Skeleton shimmer efekti
  skeleton: {
    initial: {
      backgroundPosition: "-200px 0",
    },
    animate: {
      backgroundPosition: "calc(200px + 100%) 0",
      transition: {
        duration: 1.5,
        ease: "linear",
        repeat: Infinity,
      },
    },
  } as Variants,

  // Pulse efekti
  pulse: {
    initial: {
      opacity: 0.6,
    },
    animate: {
      opacity: [0.6, 1, 0.6],
      transition: {
        duration: 1.5,
        repeat: Infinity,
        ease: "easeInOut",
      },
    },
  } as Variants,

  // Spinner animasyonu
  spinner: {
    animate: {
      rotate: 360,
      transition: {
        duration: 1,
        repeat: Infinity,
        ease: "linear",
      },
    },
  } as Variants,
};

/**
 * Micro-interaction animasyonları
 * Küçük UI elementleri için
 */
export const microInteractions = {
  // Button ripple efekti
  ripple: {
    initial: {
      scale: 0,
      opacity: 1,
    },
    animate: {
      scale: 4,
      opacity: 0,
      transition: {
        duration: 0.6,
        ease: "easeOut",
      },
    },
  } as Variants,

  // Heart beat efekti
  heartbeat: {
    animate: {
      scale: [1, 1.2, 1],
      transition: {
        duration: 0.8,
        repeat: Infinity,
        ease: "easeInOut",
      },
    },
  } as Variants,

  // Shake efekti (error için)
  shake: {
    animate: {
      x: [0, -10, 10, -10, 10, 0],
      transition: {
        duration: 0.4,
        ease: "easeInOut",
      },
    },
  } as Variants,

  // Bounce efekti
  bounce: {
    animate: {
      y: [0, -10, 0],
      transition: {
        duration: 0.6,
        repeat: Infinity,
        ease: "easeInOut",
      },
    },
  } as Variants,
};

/**
 * Tüm salon animasyonlarını export eden obje
 */
export const salonAnimations = {
  hero: heroAnimations,
  service: serviceAnimations,
  gallery: galleryAnimations,
  appointment: appointmentAnimations,
  dashboard: dashboardAnimations,
  navigation: navigationAnimations,
  notification: notificationAnimations,
  loading: loadingAnimations,
  micro: microInteractions,
} as const;
