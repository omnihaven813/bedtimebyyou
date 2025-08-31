import { useReducedMotion } from "framer-motion";
import { ReactNode } from "react";

interface PerformanceWrapperProps {
  children: ReactNode;
  fallback?: ReactNode;
  enableOnMobile?: boolean;
}

export function PerformanceWrapper({ 
  children, 
  fallback, 
  enableOnMobile = false 
}: PerformanceWrapperProps) {
  const shouldReduceMotion = useReducedMotion();
  
  // Check if user is on mobile device
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
  
  // Disable animations if user prefers reduced motion or on mobile (unless explicitly enabled)
  if (shouldReduceMotion || (isMobile && !enableOnMobile)) {
    return <>{fallback || children}</>;
  }
  
  return <>{children}</>;
}

// Hook for checking animation preferences
export function useAnimationEnabled(): boolean {
  const shouldReduceMotion = useReducedMotion();
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
  
  return !shouldReduceMotion && !isMobile;
}

// Optimized animation variants for better performance
export const optimizedVariants = {
  slideUp: {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.4, ease: "easeOut" }
  },
  fadeIn: {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    transition: { duration: 0.3 }
  },
  scaleIn: {
    initial: { opacity: 0, scale: 0.95 },
    animate: { opacity: 1, scale: 1 },
    transition: { duration: 0.3, ease: "easeOut" }
  }
};