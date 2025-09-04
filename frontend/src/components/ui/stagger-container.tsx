/**
 * Stagger Container Component
 * Liste ve grid elementleri için stagger animasyon sistemi
 * Salon temasına uygun zarif görünüm efektleri
 */

"use client";

import { motion, MotionProps } from "framer-motion";
import { forwardRef, ReactNode } from "react";
import { cn } from "@/lib/utils";
import {
  useAccessibleAnimation,
  useInViewAnimation,
} from "@/hooks/useReducedMotion";
import { salonEasing } from "@/lib/animations";

interface StaggerContainerProps extends Omit<MotionProps, "children"> {
  children: ReactNode;
  staggerDelay?: number;
  delayChildren?: number;
  direction?: "normal" | "reverse";
  triggerOnView?: boolean;
  viewportOptions?: {
    threshold?: number;
    rootMargin?: string;
    triggerOnce?: boolean;
  };
  className?: string;
}

interface StaggerItemProps extends Omit<MotionProps, "children"> {
  children: ReactNode;
  variant?: "default" | "slide" | "scale" | "rotate" | "fade";
  className?: string;
}

/**
 * Container animasyon varyantları
 */
const containerVariants = {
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
 * Item animasyon varyantları - Default
 */
const defaultItemVariants = {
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
      duration: 0.6,
      ease: salonEasing.elegant,
    },
  },
  exit: {
    opacity: 0,
    y: -20,
    scale: 0.98,
    transition: {
      duration: 0.4,
      ease: salonEasing.gentle,
    },
  },
};

/**
 * Item animasyon varyantları - Slide
 */
const slideItemVariants = {
  initial: {
    opacity: 0,
    x: -50,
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
    x: 50,
    transition: {
      duration: 0.3,
      ease: salonEasing.gentle,
    },
  },
};

/**
 * Item animasyon varyantları - Scale
 */
const scaleItemVariants = {
  initial: {
    opacity: 0,
    scale: 0.3,
  },
  animate: {
    opacity: 1,
    scale: 1,
    transition: {
      duration: 0.5,
      ease: salonEasing.bounce,
    },
  },
  exit: {
    opacity: 0,
    scale: 0.8,
    transition: {
      duration: 0.3,
      ease: salonEasing.gentle,
    },
  },
};

/**
 * Item animasyon varyantları - Rotate
 */
const rotateItemVariants = {
  initial: {
    opacity: 0,
    rotate: -10,
    scale: 0.9,
  },
  animate: {
    opacity: 1,
    rotate: 0,
    scale: 1,
    transition: {
      duration: 0.6,
      ease: salonEasing.luxury,
    },
  },
  exit: {
    opacity: 0,
    rotate: 10,
    scale: 0.9,
    transition: {
      duration: 0.4,
      ease: salonEasing.gentle,
    },
  },
};

/**
 * Item animasyon varyantları - Fade
 */
const fadeItemVariants = {
  initial: {
    opacity: 0,
  },
  animate: {
    opacity: 1,
    transition: {
      duration: 0.8,
      ease: salonEasing.gentle,
    },
  },
  exit: {
    opacity: 0,
    transition: {
      duration: 0.4,
      ease: salonEasing.gentle,
    },
  },
};

/**
 * Variant'a göre item varyantlarını döndürür
 */
const getItemVariants = (variant: StaggerItemProps["variant"]) => {
  switch (variant) {
    case "slide":
      return slideItemVariants;
    case "scale":
      return scaleItemVariants;
    case "rotate":
      return rotateItemVariants;
    case "fade":
      return fadeItemVariants;
    default:
      return defaultItemVariants;
  }
};

/**
 * Stagger Container Component
 */
export const StaggerContainer = forwardRef<
  HTMLDivElement,
  StaggerContainerProps
>(
  (
    {
      children,
      staggerDelay = 0.1,
      delayChildren = 0.2,
      direction = "normal",
      triggerOnView = true,
      viewportOptions = {},
      className,
      ...motionProps
    },
    ref
  ) => {
    // Viewport animasyonu için hook
    const { ref: viewRef, isInView } = useInViewAnimation({
      threshold: 0.2,
      rootMargin: "-50px",
      triggerOnce: true,
      ...viewportOptions,
    });

    // Container varyantlarını oluştur
    const variants = useAccessibleAnimation({
      ...containerVariants,
      animate: {
        transition: {
          staggerChildren: staggerDelay,
          delayChildren,
          staggerDirection: direction === "reverse" ? -1 : 1,
        },
      },
    });

    // Ref'leri birleştir
    const setRefs = (element: HTMLDivElement | null) => {
      if (ref) {
        if (typeof ref === "function") {
          ref(element);
        } else {
          ref.current = element;
        }
      }
      if (triggerOnView) {
        viewRef(element);
      }
    };

    return (
      <motion.div
        ref={setRefs}
        className={className}
        variants={variants}
        initial="initial"
        animate={triggerOnView ? (isInView ? "animate" : "initial") : "animate"}
        exit="exit"
        {...motionProps}
      >
        {children}
      </motion.div>
    );
  }
);

StaggerContainer.displayName = "StaggerContainer";

/**
 * Stagger Item Component
 */
export const StaggerItem = forwardRef<HTMLDivElement, StaggerItemProps>(
  ({ children, variant = "default", className, ...motionProps }, ref) => {
    // Item varyantlarını al
    const variants = useAccessibleAnimation(getItemVariants(variant));

    return (
      <motion.div
        ref={ref}
        className={className}
        variants={variants}
        {...motionProps}
      >
        {children}
      </motion.div>
    );
  }
);

StaggerItem.displayName = "StaggerItem";

/**
 * Service Grid - Hizmet kartları için özelleştirilmiş stagger container
 */
export const ServiceGrid = forwardRef<
  HTMLDivElement,
  Omit<StaggerContainerProps, "staggerDelay" | "delayChildren">
>(({ children, className, ...props }, ref) => {
  return (
    <StaggerContainer
      ref={ref}
      staggerDelay={0.15}
      delayChildren={0.3}
      className={cn(
        "grid gap-6",
        "grid-cols-1 md:grid-cols-2 lg:grid-cols-3",
        className
      )}
      {...props}
    >
      {children}
    </StaggerContainer>
  );
});

ServiceGrid.displayName = "ServiceGrid";

/**
 * Gallery Grid - Galeri öğeleri için özelleştirilmiş stagger container
 */
export const GalleryGrid = forwardRef<
  HTMLDivElement,
  Omit<StaggerContainerProps, "staggerDelay" | "delayChildren">
>(({ children, className, ...props }, ref) => {
  return (
    <StaggerContainer
      ref={ref}
      staggerDelay={0.1}
      delayChildren={0.2}
      className={cn(
        "grid gap-4",
        "grid-cols-2 md:grid-cols-3 lg:grid-cols-4",
        "masonry-grid", // Custom masonry layout
        className
      )}
      {...props}
    >
      {children}
    </StaggerContainer>
  );
});

GalleryGrid.displayName = "GalleryGrid";

/**
 * Feature List - Özellik listesi için özelleştirilmiş stagger container
 */
export const FeatureList = forwardRef<
  HTMLDivElement,
  Omit<StaggerContainerProps, "staggerDelay" | "delayChildren">
>(({ children, className, ...props }, ref) => {
  return (
    <StaggerContainer
      ref={ref}
      staggerDelay={0.2}
      delayChildren={0.4}
      className={cn("space-y-6", className)}
      {...props}
    >
      {children}
    </StaggerContainer>
  );
});

FeatureList.displayName = "FeatureList";

/**
 * Testimonial Carousel - Müşteri yorumları için özelleştirilmiş stagger container
 */
export const TestimonialCarousel = forwardRef<
  HTMLDivElement,
  Omit<StaggerContainerProps, "staggerDelay" | "delayChildren">
>(({ children, className, ...props }, ref) => {
  return (
    <StaggerContainer
      ref={ref}
      staggerDelay={0.3}
      delayChildren={0.5}
      className={cn(
        "flex space-x-6 overflow-x-auto pb-4",
        "snap-x snap-mandatory",
        className
      )}
      {...props}
    >
      {children}
    </StaggerContainer>
  );
});

TestimonialCarousel.displayName = "TestimonialCarousel";

/**
 * Stats Grid - İstatistik kartları için özelleştirilmiş stagger container
 */
export const StatsGrid = forwardRef<
  HTMLDivElement,
  Omit<StaggerContainerProps, "staggerDelay" | "delayChildren">
>(({ children, className, ...props }, ref) => {
  return (
    <StaggerContainer
      ref={ref}
      staggerDelay={0.1}
      delayChildren={0.2}
      className={cn("grid gap-4", "grid-cols-2 lg:grid-cols-4", className)}
      {...props}
    >
      {children}
    </StaggerContainer>
  );
});

StatsGrid.displayName = "StatsGrid";

/**
 * Navigation Menu - Navigasyon menüsü için özelleştirilmiş stagger container
 */
export const NavigationMenu = forwardRef<
  HTMLDivElement,
  Omit<
    StaggerContainerProps,
    "staggerDelay" | "delayChildren" | "triggerOnView"
  >
>(({ children, className, ...props }, ref) => {
  return (
    <StaggerContainer
      ref={ref}
      staggerDelay={0.05}
      delayChildren={0.1}
      triggerOnView={false}
      className={cn("flex flex-col space-y-2", className)}
      {...props}
    >
      {children}
    </StaggerContainer>
  );
});

NavigationMenu.displayName = "NavigationMenu";

export default StaggerContainer;
