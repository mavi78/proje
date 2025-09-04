/**
 * Animated Div Component
 * Framer Motion ile animasyonlu div wrapper
 * Salon temasına özel animasyon desteği
 */

"use client";

import { motion, HTMLMotionProps } from "framer-motion";
import { forwardRef } from "react";
import { cn } from "@/lib/utils";

interface AnimatedDivProps extends HTMLMotionProps<"div"> {
  /**
   * Animasyon preset'i
   */
  preset?: "entrance" | "hover" | "reveal" | "stagger" | "none";

  /**
   * Reduced motion desteği
   */
  respectReducedMotion?: boolean;
}

/**
 * Animated Div Component
 * Önceden tanımlanmış animasyon preset'leri ile div element
 *
 * @param preset - Kullanılacak animasyon preset'i
 * @param respectReducedMotion - Reduced motion ayarlarına uyulup uyulmayacağı
 * @param className - CSS class'ları
 * @param children - Child element'ler
 * @param props - Diğer motion props
 */
export const AnimatedDiv = forwardRef<HTMLDivElement, AnimatedDivProps>(
  (
    {
      preset = "none",
      respectReducedMotion = true,
      className,
      children,
      ...props
    },
    ref
  ) => {
    // Preset animasyonları
    const presetVariants = {
      entrance: {
        initial: { opacity: 0, y: 30, scale: 0.95 },
        animate: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: { duration: 0.8, ease: [0.25, 0.46, 0.45, 0.94] },
        },
        exit: {
          opacity: 0,
          y: -20,
          scale: 0.98,
          transition: { duration: 0.5, ease: [0.4, 0, 0.2, 1] },
        },
      },
      hover: {
        initial: { scale: 1, y: 0 },
        hover: {
          scale: 1.03,
          y: -5,
          transition: { duration: 0.3, ease: [0.23, 1, 0.32, 1] },
        },
        tap: {
          scale: 0.98,
          transition: { duration: 0.1, ease: [0.4, 0, 0.2, 1] },
        },
      },
      reveal: {
        initial: { opacity: 0, rotateY: -15, scale: 0.9 },
        animate: {
          opacity: 1,
          rotateY: 0,
          scale: 1,
          transition: { duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] },
        },
        hover: {
          rotateY: 5,
          scale: 1.02,
          transition: { duration: 0.3, ease: [0.23, 1, 0.32, 1] },
        },
      },
      stagger: {
        initial: { opacity: 0, y: 20, scale: 0.95 },
        animate: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: { duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] },
        },
        exit: {
          opacity: 0,
          y: -10,
          scale: 0.98,
          transition: { duration: 0.3, ease: [0.4, 0, 0.2, 1] },
        },
      },
      none: {},
    };

    // Reduced motion için basitleştirilmiş animasyonlar
    const reducedMotionVariants = {
      entrance: {
        initial: { opacity: 0 },
        animate: { opacity: 1, transition: { duration: 0.01 } },
        exit: { opacity: 0, transition: { duration: 0.01 } },
      },
      hover: {
        initial: {},
        hover: {},
        tap: {},
      },
      reveal: {
        initial: { opacity: 0 },
        animate: { opacity: 1, transition: { duration: 0.01 } },
        hover: {},
      },
      stagger: {
        initial: { opacity: 0 },
        animate: { opacity: 1, transition: { duration: 0.01 } },
        exit: { opacity: 0, transition: { duration: 0.01 } },
      },
      none: {},
    };

    // Preset'e göre animasyon props'larını belirle
    const getAnimationProps = () => {
      if (preset === "none") return {};

      const variants = respectReducedMotion
        ? reducedMotionVariants[preset]
        : presetVariants[preset];

      switch (preset) {
        case "entrance":
          return {
            variants,
            initial: "initial",
            animate: "animate",
            exit: "exit",
          };
        case "hover":
          return {
            variants,
            initial: "initial",
            whileHover: "hover",
            whileTap: "tap",
          };
        case "reveal":
          return {
            variants,
            initial: "initial",
            animate: "animate",
            whileHover: "hover",
          };
        case "stagger":
          return {
            variants,
            initial: "initial",
            animate: "animate",
            exit: "exit",
          };
        default:
          return {};
      }
    };

    const animationProps = getAnimationProps();

    return (
      <motion.div
        ref={ref}
        className={cn(className)}
        {...animationProps}
        {...props}
      >
        {children}
      </motion.div>
    );
  }
);

AnimatedDiv.displayName = "AnimatedDiv";
