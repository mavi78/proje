/**
 * Page Transition Provider
 * Next.js 15 App Router ile uyumlu sayfa geçiş animasyonları
 * Salon temasına özel transition efektleri
 */

"use client";

import { AnimatePresence, motion } from "framer-motion";
import { usePathname } from "next/navigation";
import { ReactNode } from "react";
import { salonEasing } from "@/lib/animations";

interface PageTransitionProviderProps {
  children: ReactNode;
}

/**
 * Sayfa geçiş animasyonları
 * Route değişikliklerinde kullanılır
 */
const pageVariants = {
  initial: {
    opacity: 0,
    y: 20,
    scale: 0.98,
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
  exit: {
    opacity: 0,
    y: -20,
    scale: 1.02,
    transition: {
      duration: 0.4,
      ease: salonEasing.gentle,
    },
  },
};

/**
 * Özel sayfa geçiş animasyonları
 * Farklı route'lar için özelleştirilmiş
 */
const getPageVariants = (pathname: string) => {
  // Ana sayfa için özel animasyon
  if (pathname === "/") {
    return {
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
          duration: 1.0,
          ease: salonEasing.luxury,
        },
      },
      exit: {
        opacity: 0,
        scale: 0.9,
        filter: "blur(5px)",
        transition: {
          duration: 0.5,
          ease: salonEasing.gentle,
        },
      },
    };
  }

  // Randevu sayfaları için özel animasyon
  if (pathname.includes("/appointments")) {
    return {
      initial: {
        opacity: 0,
        x: 50,
        rotateY: -10,
      },
      animate: {
        opacity: 1,
        x: 0,
        rotateY: 0,
        transition: {
          duration: 0.7,
          ease: salonEasing.elegant,
        },
      },
      exit: {
        opacity: 0,
        x: -50,
        rotateY: 10,
        transition: {
          duration: 0.4,
          ease: salonEasing.gentle,
        },
      },
    };
  }

  // Galeri sayfası için özel animasyon
  if (pathname.includes("/gallery")) {
    return {
      initial: {
        opacity: 0,
        scale: 0.8,
        filter: "blur(20px)",
      },
      animate: {
        opacity: 1,
        scale: 1,
        filter: "blur(0px)",
        transition: {
          duration: 0.8,
          ease: salonEasing.luxury,
        },
      },
      exit: {
        opacity: 0,
        scale: 1.2,
        filter: "blur(10px)",
        transition: {
          duration: 0.5,
          ease: salonEasing.gentle,
        },
      },
    };
  }

  // Dashboard sayfaları için özel animasyon
  if (pathname.includes("/dashboard")) {
    return {
      initial: {
        opacity: 0,
        y: 30,
        rotateX: -5,
      },
      animate: {
        opacity: 1,
        y: 0,
        rotateX: 0,
        transition: {
          duration: 0.6,
          ease: salonEasing.elegant,
        },
      },
      exit: {
        opacity: 0,
        y: -30,
        rotateX: 5,
        transition: {
          duration: 0.4,
          ease: salonEasing.gentle,
        },
      },
    };
  }

  // Auth sayfaları için özel animasyon
  if (
    pathname.includes("/auth") ||
    pathname.includes("/login") ||
    pathname.includes("/register")
  ) {
    return {
      initial: {
        opacity: 0,
        scale: 0.9,
        y: 50,
      },
      animate: {
        opacity: 1,
        scale: 1,
        y: 0,
        transition: {
          duration: 0.5,
          ease: salonEasing.bounce,
        },
      },
      exit: {
        opacity: 0,
        scale: 1.1,
        y: -50,
        transition: {
          duration: 0.3,
          ease: salonEasing.gentle,
        },
      },
    };
  }

  // Varsayılan animasyon
  return pageVariants;
};

/**
 * Loading overlay animasyonu
 * Sayfa geçişleri sırasında gösterilir
 */
export const LoadingOverlay = () => (
  <motion.div
    className="fixed inset-0 z-50 flex items-center justify-center bg-gradient-to-br from-rose-50 to-purple-50"
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    transition={{ duration: 0.3 }}
  >
    <motion.div
      className="flex flex-col items-center space-y-4"
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ delay: 0.1, duration: 0.4 }}
    >
      {/* Salon logo/spinner */}
      <motion.div
        className="h-12 w-12 rounded-full border-4 border-rose-200 border-t-rose-500"
        animate={{ rotate: 360 }}
        transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
      />
      <motion.p
        className="text-sm font-medium text-rose-600"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.3 }}
      >
        Yükleniyor...
      </motion.p>
    </motion.div>
  </motion.div>
);

/**
 * Page Transition Provider Component
 * Tüm sayfa geçişlerini yönetir
 */
export function PageTransitionProvider({
  children,
}: PageTransitionProviderProps) {
  const pathname = usePathname();

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={pathname}
        variants={getPageVariants(pathname)}
        initial="initial"
        animate="animate"
        exit="exit"
        className="min-h-screen"
        style={{
          // Hardware acceleration için
          willChange: "transform, opacity",
          backfaceVisibility: "hidden",
          perspective: 1000,
        }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}

/**
 * Route-specific transition hook
 * Belirli route'lar için özel animasyonlar
 */
export function useRouteTransition() {
  const pathname = usePathname();

  const getTransitionConfig = () => {
    const config = {
      duration: 0.6,
      ease: salonEasing.elegant,
    };

    // Hızlı geçiş gerektiren sayfalar
    if (pathname.includes("/dashboard") || pathname.includes("/admin")) {
      return { ...config, duration: 0.4 };
    }

    // Yavaş ve etkileyici geçiş gerektiren sayfalar
    if (pathname === "/" || pathname.includes("/gallery")) {
      return { ...config, duration: 0.8 };
    }

    return config;
  };

  return {
    config: getTransitionConfig(),
    variants: getPageVariants(pathname),
  };
}

/**
 * Scroll restoration için hook
 * Sayfa geçişlerinde scroll pozisyonunu yönetir
 */
export function useScrollRestoration() {
  const pathname = usePathname();

  // Sayfa değiştiğinde scroll'u en üste al
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Belirli sayfalar için scroll pozisyonunu koru
  const shouldPreserveScroll = (path: string) => {
    const preserveScrollPaths = ["/gallery", "/services"];
    return preserveScrollPaths.some(p => path.includes(p));
  };

  return {
    scrollToTop,
    shouldPreserveScroll: shouldPreserveScroll(pathname),
  };
}

/**
 * Page transition wrapper component
 * Layout'larda kullanılmak üzere
 */
export function PageWrapper({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.main
      className={`relative ${className}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
    >
      {children}
    </motion.main>
  );
}

export default PageTransitionProvider;
