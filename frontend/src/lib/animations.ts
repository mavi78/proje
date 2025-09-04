/**
 * Beauty Salon Animation System
 * Framer Motion animasyon varyantları ve konfigürasyonları
 * Lüks ve zarif salon temasına uygun animasyonlar
 */

import { Variants } from "framer-motion";

/**
 * Salon temasına özel easing fonksiyonları
 * Zarif ve lüks hissiyat veren easing curves
 */
export const salonEasing = {
  elegant: [0.25, 0.46, 0.45, 0.94] as const,
  luxury: [0.23, 1, 0.32, 1] as const,
  gentle: [0.4, 0, 0.2, 1] as const,
  bounce: [0.68, -0.55, 0.265, 1.55] as const,
  sharp: [0.4, 0, 0.6, 1] as const,
} as const;

/**
 * Zarif giriş animasyonu
 * Sayfa ve component'ler için kullanılır
 */
export const elegantEntrance: Variants = {
  initial: {
    opacity: 0,
    y: 30,
    scale: 0.95,
  },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.8,
      ease: salonEasing.elegant,
    },
  },
  exit: {
    opacity: 0,
    y: -20,
    scale: 0.98,
    transition: {
      duration: 0.5,
      ease: salonEasing.gentle,
    },
  },
};

/**
 * Lüks hover efekti
 * Card'lar ve butonlar için kullanılır
 */
export const luxuryHover: Variants = {
  initial: {
    scale: 1,
    y: 0,
    boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1)",
  },
  hover: {
    scale: 1.03,
    y: -5,
    boxShadow:
      "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)",
    transition: {
      duration: 0.3,
      ease: salonEasing.luxury,
    },
  },
  tap: {
    scale: 0.98,
    y: 0,
    transition: {
      duration: 0.1,
      ease: salonEasing.gentle,
    },
  },
};

/**
 * Hizmet kartları için özel reveal animasyonu
 * 3D efekti ile lüks görünüm
 */
export const serviceCardReveal: Variants = {
  initial: {
    opacity: 0,
    rotateY: -15,
    scale: 0.9,
  },
  animate: {
    opacity: 1,
    rotateY: 0,
    scale: 1,
    transition: {
      duration: 0.6,
      ease: salonEasing.elegant,
    },
  },
  hover: {
    rotateY: 5,
    scale: 1.02,
    transition: {
      duration: 0.3,
      ease: salonEasing.luxury,
    },
  },
};

/**
 * Sayfa geçiş animasyonları
 * Next.js App Router ile uyumlu
 */
export const pageTransition: Variants = {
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
    },
  },
  exit: {
    opacity: 0,
    y: -20,
    transition: {
      duration: 0.4,
      ease: salonEasing.gentle,
    },
  },
};

/**
 * Stagger animasyonu için container
 * Liste ve grid elementleri için kullanılır
 */
export const staggerContainer: Variants = {
  initial: {},
  animate: {
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.2,
    },
  },
  exit: {
    transition: {
      staggerChildren: 0.05,
      staggerDirection: -1,
    },
  },
};

/**
 * Stagger animasyonu için child elementler
 */
export const staggerChild: Variants = {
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
      duration: 0.5,
      ease: salonEasing.elegant,
    },
  },
  exit: {
    opacity: 0,
    y: -10,
    scale: 0.98,
    transition: {
      duration: 0.3,
      ease: salonEasing.gentle,
    },
  },
};

/**
 * Form elementleri için özel animasyonlar
 */
export const formElementAnimation: Variants = {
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
  focus: {
    scale: 1.02,
    transition: {
      duration: 0.2,
      ease: salonEasing.luxury,
    },
  },
};

/**
 * Modal ve dialog animasyonları
 */
export const modalAnimation: Variants = {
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
      duration: 0.3,
      ease: salonEasing.luxury,
    },
  },
  exit: {
    opacity: 0,
    scale: 0.95,
    y: 10,
    transition: {
      duration: 0.2,
      ease: salonEasing.gentle,
    },
  },
};

/**
 * Loading ve skeleton animasyonları
 */
export const loadingAnimation: Variants = {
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
};

/**
 * Micro-interaction animasyonları
 * Buton ve küçük elementler için
 */
export const microInteraction = {
  tap: {
    scale: 0.95,
    transition: {
      duration: 0.1,
      ease: salonEasing.gentle,
    },
  },
  hover: {
    scale: 1.05,
    transition: {
      duration: 0.2,
      ease: salonEasing.luxury,
    },
  },
};

/**
 * Scroll-triggered animasyonlar için viewport konfigürasyonu
 */
export const scrollViewport = {
  once: true,
  margin: "-100px",
  amount: 0.3,
} as const;

/**
 * Reduced motion desteği
 * Accessibility için önemli
 */
export const getReducedMotionVariants = (variants: Variants): Variants => {
  const reducedVariants: Variants = {};

  Object.keys(variants).forEach(key => {
    const variant = variants[key];
    if (typeof variant === "object" && variant !== null) {
      reducedVariants[key] = {
        ...variant,
        transition: {
          duration: 0.01,
          ease: "linear",
        },
      };
    }
  });

  return reducedVariants;
};

/**
 * Animation presets for common use cases
 */
export const animationPresets = {
  // Sayfa giriş animasyonu
  pageEnter: {
    initial: "initial",
    animate: "animate",
    exit: "exit",
    variants: pageTransition,
  },

  // Card hover efekti
  cardHover: {
    initial: "initial",
    whileHover: "hover",
    whileTap: "tap",
    variants: luxuryHover,
  },

  // Liste animasyonu
  listAnimation: {
    initial: "initial",
    animate: "animate",
    exit: "exit",
    variants: staggerContainer,
  },

  // Form animasyonu
  formAnimation: {
    initial: "initial",
    animate: "animate",
    whileFocus: "focus",
    variants: formElementAnimation,
  },
} as const;
