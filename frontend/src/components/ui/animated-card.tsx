/**
 * Animated Card Component
 * Salon temasına özel animasyonlu kart bileşeni
 * Service cards, gallery items ve diğer içerik kartları için
 */

"use client";

import { motion, MotionProps } from "framer-motion";
import { forwardRef, ReactNode } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { useAccessibleAnimation } from "@/hooks/useReducedMotion";
import { salonEasing } from "@/lib/animations";

interface AnimatedCardProps extends Omit<MotionProps, "children"> {
  children: ReactNode;
  variant?: "default" | "service" | "gallery" | "testimonial" | "luxury";
  hover?: boolean;
  reveal?: boolean;
  className?: string;
  onClick?: () => void;
}

/**
 * Varsayılan kart animasyon varyantları
 */
const defaultCardVariants = {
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
  hover: {
    y: -8,
    scale: 1.02,
    boxShadow: "0 25px 50px rgba(0, 0, 0, 0.15)",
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
};

/**
 * Service card için özel animasyon varyantları
 */
const serviceCardVariants = {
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
    y: -12,
    rotateX: 5,
    scale: 1.03,
    boxShadow: "0 30px 60px rgba(236, 72, 153, 0.2)",
    transition: {
      duration: 0.4,
      ease: salonEasing.luxury,
    },
  },
};

/**
 * Gallery card için özel animasyon varyantları
 */
const galleryCardVariants = {
  initial: {
    opacity: 0,
    scale: 0.8,
    filter: "blur(10px)",
  },
  animate: {
    opacity: 1,
    scale: 1,
    filter: "blur(0px)",
    transition: {
      duration: 0.7,
      ease: salonEasing.elegant,
    },
  },
  hover: {
    scale: 1.05,
    zIndex: 10,
    boxShadow: "0 25px 50px rgba(0, 0, 0, 0.25)",
    transition: {
      duration: 0.3,
      ease: salonEasing.luxury,
    },
  },
};

/**
 * Testimonial card için özel animasyon varyantları
 */
const testimonialCardVariants = {
  initial: {
    opacity: 0,
    x: -50,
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
  hover: {
    rotateY: 2,
    x: 5,
    boxShadow: "0 20px 40px rgba(147, 51, 234, 0.15)",
    transition: {
      duration: 0.3,
      ease: salonEasing.luxury,
    },
  },
};

/**
 * Luxury card için özel animasyon varyantları
 */
const luxuryCardVariants = {
  initial: {
    opacity: 0,
    y: 40,
    scale: 0.9,
    rotateX: -10,
  },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    rotateX: 0,
    transition: {
      duration: 1.0,
      ease: salonEasing.luxury,
    },
  },
  hover: {
    y: -15,
    scale: 1.05,
    rotateX: 5,
    boxShadow: "0 40px 80px rgba(236, 72, 153, 0.3)",
    transition: {
      duration: 0.4,
      ease: salonEasing.luxury,
    },
  },
};

/**
 * Variant'a göre animasyon varyantlarını döndürür
 */
const getVariants = (variant: AnimatedCardProps["variant"]) => {
  switch (variant) {
    case "service":
      return serviceCardVariants;
    case "gallery":
      return galleryCardVariants;
    case "testimonial":
      return testimonialCardVariants;
    case "luxury":
      return luxuryCardVariants;
    default:
      return defaultCardVariants;
  }
};

/**
 * Variant'a göre CSS sınıflarını döndürür
 */
const getVariantClasses = (variant: AnimatedCardProps["variant"]) => {
  const baseClasses = "rounded-xl overflow-hidden bg-white shadow-lg";

  switch (variant) {
    case "service":
      return cn(
        baseClasses,
        "border border-rose-100 hover:border-rose-200",
        "bg-gradient-to-br from-white to-rose-50"
      );
    case "gallery":
      return cn(
        baseClasses,
        "border-0 shadow-xl",
        "bg-gradient-to-br from-white to-purple-50"
      );
    case "testimonial":
      return cn(
        baseClasses,
        "border border-purple-100 hover:border-purple-200",
        "bg-gradient-to-br from-white to-indigo-50"
      );
    case "luxury":
      return cn(
        baseClasses,
        "border-2 border-gradient-to-r from-rose-200 to-purple-200",
        "bg-gradient-to-br from-white via-rose-50 to-purple-50",
        "shadow-2xl"
      );
    default:
      return cn(baseClasses, "border border-gray-200 hover:border-gray-300");
  }
};

/**
 * Animated Card Component
 */
export const AnimatedCard = forwardRef<HTMLDivElement, AnimatedCardProps>(
  (
    {
      children,
      variant = "default",
      hover = true,
      reveal = true,
      className,
      onClick,
      ...motionProps
    },
    ref
  ) => {
    // Accessibility için animasyonları optimize et
    const variants = useAccessibleAnimation(getVariants(variant));

    // CSS sınıflarını oluştur
    const cardClasses = cn(
      getVariantClasses(variant),
      onClick && "cursor-pointer",
      className
    );

    return (
      <motion.div
        ref={ref}
        className={cardClasses}
        variants={variants}
        initial={reveal ? "initial" : false}
        animate={reveal ? "animate" : false}
        whileHover={hover ? "hover" : undefined}
        whileTap={onClick ? "tap" : undefined}
        onClick={onClick}
        style={{
          // Hardware acceleration için
          willChange: "transform",
          backfaceVisibility: "hidden",
        }}
        {...motionProps}
      >
        {children}

        {/* Luxury variant için ekstra efektler */}
        {variant === "luxury" && (
          <>
            {/* Gradient border efekti */}
            <motion.div
              className="absolute inset-0 rounded-xl bg-gradient-to-r from-rose-400 via-purple-400 to-indigo-400 opacity-0"
              whileHover={{
                opacity: 0.1,
                transition: { duration: 0.3 },
              }}
              style={{ zIndex: -1 }}
            />

            {/* Shimmer efekti */}
            <motion.div
              className="absolute inset-0 bg-gradient-to-r from-transparent via-white to-transparent opacity-0"
              whileHover={{
                opacity: 0.1,
                x: ["-100%", "100%"],
                transition: { duration: 1, ease: "easeInOut" },
              }}
            />
          </>
        )}
      </motion.div>
    );
  }
);

AnimatedCard.displayName = "AnimatedCard";

/**
 * Service Card - Hizmet kartları için özelleştirilmiş
 */
export const ServiceCard = forwardRef<
  HTMLDivElement,
  Omit<AnimatedCardProps, "variant">
>(({ children, className, ...props }, ref) => {
  return (
    <AnimatedCard
      ref={ref}
      variant="service"
      className={cn("p-6", className)}
      {...props}
    >
      {children}
    </AnimatedCard>
  );
});

ServiceCard.displayName = "ServiceCard";

/**
 * Gallery Card - Galeri öğeleri için özelleştirilmiş
 */
export const GalleryCard = forwardRef<
  HTMLDivElement,
  Omit<AnimatedCardProps, "variant"> & {
    imageUrl?: string;
    alt?: string;
  }
>(({ children, imageUrl, alt, className, ...props }, ref) => {
  return (
    <AnimatedCard
      ref={ref}
      variant="gallery"
      className={cn("group relative", className)}
      {...props}
    >
      {imageUrl && (
        <motion.div
          className="aspect-square overflow-hidden"
          whileHover={{ scale: 1.1 }}
          transition={{ duration: 0.6, ease: salonEasing.luxury }}
        >
          <Image
            src={imageUrl}
            alt={alt || "Gallery image"}
            fill
            className="object-cover"
          />
        </motion.div>
      )}

      {/* Overlay content */}
      <motion.div
        className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100"
        transition={{ duration: 0.3 }}
      >
        <div className="absolute right-4 bottom-4 left-4 text-white">
          {children}
        </div>
      </motion.div>
    </AnimatedCard>
  );
});

GalleryCard.displayName = "GalleryCard";

/**
 * Testimonial Card - Müşteri yorumları için özelleştirilmiş
 */
export const TestimonialCard = forwardRef<
  HTMLDivElement,
  Omit<AnimatedCardProps, "variant">
>(({ children, className, ...props }, ref) => {
  return (
    <AnimatedCard
      ref={ref}
      variant="testimonial"
      className={cn("relative p-6", className)}
      {...props}
    >
      {/* Quote icon */}
      <motion.div
        className="absolute -top-2 -left-2 flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-r from-purple-500 to-indigo-600 text-sm text-white"
        initial={{ scale: 0, rotate: -180 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ delay: 0.3, duration: 0.5, ease: salonEasing.bounce }}
      >
        &ldquo;
      </motion.div>

      {children}
    </AnimatedCard>
  );
});

TestimonialCard.displayName = "TestimonialCard";

/**
 * Luxury Card - Premium içerik için özelleştirilmiş
 */
export const LuxuryCard = forwardRef<
  HTMLDivElement,
  Omit<AnimatedCardProps, "variant">
>(({ children, className, ...props }, ref) => {
  return (
    <AnimatedCard
      ref={ref}
      variant="luxury"
      className={cn("relative p-8", className)}
      {...props}
    >
      {children}
    </AnimatedCard>
  );
});

LuxuryCard.displayName = "LuxuryCard";

export default AnimatedCard;
