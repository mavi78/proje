/**
 * Animated Button Component
 * Salon temasına özel animasyonlu buton bileşeni
 * Micro-interactions ve luxury feel için tasarlanmış
 */

"use client";

import { motion, MotionProps } from "framer-motion";
import { forwardRef, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useAccessibleAnimation } from "@/hooks/useReducedMotion";
import { salonEasing } from "@/lib/animations";

interface AnimatedButtonProps extends Omit<MotionProps, "children"> {
  children: ReactNode;
  variant?: "primary" | "secondary" | "outline" | "ghost" | "luxury";
  size?: "sm" | "md" | "lg" | "xl";
  disabled?: boolean;
  loading?: boolean;
  ripple?: boolean;
  className?: string;
  onClick?: () => void;
}

/**
 * Buton animasyon varyantları
 * Salon temasına uygun lüks hissiyat
 */
const buttonVariants = {
  initial: {
    scale: 1,
    boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1)",
  },
  hover: {
    scale: 1.02,
    y: -2,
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
  disabled: {
    scale: 1,
    opacity: 0.6,
    cursor: "not-allowed",
  },
};

/**
 * Luxury variant için özel animasyon
 */
const luxuryVariants = {
  initial: {
    scale: 1,
    background: "linear-gradient(135deg, #ec4899 0%, #be185d 100%)",
    boxShadow: "0 4px 15px rgba(236, 72, 153, 0.3)",
  },
  hover: {
    scale: 1.05,
    y: -3,
    background: "linear-gradient(135deg, #f472b6 0%, #ec4899 100%)",
    boxShadow: "0 25px 50px rgba(236, 72, 153, 0.4)",
    transition: {
      duration: 0.3,
      ease: salonEasing.luxury,
    },
  },
  tap: {
    scale: 0.95,
    y: -1,
    transition: {
      duration: 0.1,
    },
  },
};

/**
 * Loading spinner animasyonu
 */
const spinnerVariants = {
  animate: {
    rotate: 360,
    transition: {
      duration: 1,
      repeat: Infinity,
      ease: "linear" as const,
    },
  },
};

/**
 * Ripple efekti animasyonu
 */
const rippleVariants = {
  initial: {
    scale: 0,
    opacity: 0.8,
  },
  animate: {
    scale: 4,
    opacity: 0,
    transition: {
      duration: 0.6,
      ease: [0.4, 0, 0.2, 1] as [number, number, number, number],
    },
  },
};

/**
 * Animated Button Component
 */
export const AnimatedButton = forwardRef<
  HTMLButtonElement,
  AnimatedButtonProps
>(
  (
    {
      children,
      variant = "primary",
      size = "md",
      disabled = false,
      loading = false,
      ripple = true,
      className,
      onClick,
      ...motionProps
    },
    ref
  ) => {
    // Accessibility için animasyonları optimize et
    const variants = useAccessibleAnimation(
      variant === "luxury" ? luxuryVariants : buttonVariants
    );

    // Variant'a göre CSS sınıfları
    const variantClasses = {
      primary:
        "bg-gradient-to-r from-rose-500 to-pink-600 text-white border-transparent",
      secondary:
        "bg-gradient-to-r from-purple-500 to-indigo-600 text-white border-transparent",
      outline:
        "border-2 border-rose-500 text-rose-600 bg-transparent hover:bg-rose-50",
      ghost: "text-rose-600 bg-transparent hover:bg-rose-50",
      luxury: "text-white border-transparent", // Background gradient animasyonda
    };

    // Size'a göre CSS sınıfları
    const sizeClasses = {
      sm: "px-3 py-1.5 text-sm",
      md: "px-4 py-2 text-base",
      lg: "px-6 py-3 text-lg",
      xl: "px-8 py-4 text-xl",
    };

    const baseClasses = cn(
      // Base styles
      "relative overflow-hidden rounded-lg font-medium transition-colors",
      "focus:outline-none focus:ring-2 focus:ring-rose-500 focus:ring-offset-2",
      "disabled:pointer-events-none disabled:opacity-50",
      // Variant classes
      variantClasses[variant],
      // Size classes
      sizeClasses[size],
      // Custom classes
      className
    );

    const handleClick = () => {
      if (!disabled && !loading && onClick) {
        onClick();
      }
    };

    return (
      <motion.button
        ref={ref}
        className={baseClasses}
        variants={variants}
        initial="initial"
        whileHover={!disabled && !loading ? "hover" : undefined}
        whileTap={!disabled && !loading ? "tap" : undefined}
        animate={disabled ? "disabled" : "initial"}
        onClick={handleClick}
        disabled={disabled || loading}
        style={
          variant === "luxury"
            ? {
                background: "linear-gradient(135deg, #ec4899 0%, #be185d 100%)",
              }
            : undefined
        }
        {...motionProps}
      >
        {/* Ripple efekti */}
        {ripple && (
          <motion.span
            className="absolute inset-0 rounded-lg bg-white"
            variants={rippleVariants}
            initial="initial"
            animate="animate"
            style={{ pointerEvents: "none" }}
          />
        )}

        {/* Button içeriği */}
        <span className="relative flex items-center justify-center space-x-2">
          {loading && (
            <motion.div
              className="h-4 w-4 rounded-full border-2 border-current border-t-transparent"
              variants={spinnerVariants}
              animate="animate"
            />
          )}
          <span>{children}</span>
        </span>

        {/* Luxury variant için ekstra efektler */}
        {variant === "luxury" && (
          <>
            {/* Gradient overlay */}
            <motion.div
              className="absolute inset-0 rounded-lg bg-gradient-to-r from-transparent via-white to-transparent opacity-0"
              whileHover={{
                opacity: 0.1,
                x: ["-100%", "100%"],
                transition: { duration: 0.6, ease: "easeInOut" },
              }}
            />

            {/* Glow efekti */}
            <motion.div
              className="absolute -inset-1 rounded-lg bg-gradient-to-r from-rose-400 to-pink-600 opacity-0 blur-lg"
              whileHover={{
                opacity: 0.3,
                transition: { duration: 0.3 },
              }}
              style={{ zIndex: -1 }}
            />
          </>
        )}
      </motion.button>
    );
  }
);

AnimatedButton.displayName = "AnimatedButton";

/**
 * Floating Action Button (FAB) variant
 */
export const FloatingActionButton = forwardRef<
  HTMLButtonElement,
  Omit<AnimatedButtonProps, "variant" | "size">
>(({ children, className, ...props }, ref) => {
  const fabVariants = useAccessibleAnimation({
    initial: {
      scale: 1,
      boxShadow: "0 10px 25px rgba(236, 72, 153, 0.3)",
    },
    hover: {
      scale: 1.1,
      y: -5,
      boxShadow: "0 20px 40px rgba(236, 72, 153, 0.4)",
      transition: {
        duration: 0.3,
        ease: salonEasing.luxury,
      },
    },
    tap: {
      scale: 0.9,
      transition: {
        duration: 0.1,
      },
    },
  });

  return (
    <motion.button
      ref={ref}
      className={cn(
        "fixed right-6 bottom-6 z-50",
        "h-14 w-14 rounded-full",
        "bg-gradient-to-r from-rose-500 to-pink-600",
        "text-white shadow-lg",
        "flex items-center justify-center",
        "focus:ring-2 focus:ring-rose-500 focus:ring-offset-2 focus:outline-none",
        className
      )}
      variants={fabVariants}
      initial="initial"
      whileHover="hover"
      whileTap="tap"
      {...props}
    >
      {children}
    </motion.button>
  );
});

FloatingActionButton.displayName = "FloatingActionButton";

export default AnimatedButton;
