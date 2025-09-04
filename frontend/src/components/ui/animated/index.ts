/**
 * Animated Components Index
 * Tüm animasyonlu component'lerin export dosyası
 */

// Core animated components
export { AnimatedDiv } from "./AnimatedDiv";

// Animation provider (commented out until implemented)
// export {
//   AnimationProvider,
//   withAnimation,
// } from "../../providers/AnimationProvider";

// Re-export animation hooks
export * from "@/hooks/useAnimations";

// Re-export animation utilities
export * from "@/lib/animations";
export {
  shouldReduceMotion,
  optimizeForReducedMotion,
  calculateStaggerDelay,
  getResponsiveDuration,
  createScrollTrigger,
  createAnimationPreset,
  createAnimationSequence,
  createInViewAnimation,
  getAnimationPriority,
  getWillChangeProperties,
  logAnimationPerformance,
} from "@/lib/animation-utils";
