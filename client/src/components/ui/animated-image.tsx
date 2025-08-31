import { useState, useMemo } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { SparklesIcon } from "lucide-react";

interface AnimatedImageProps {
  src: string;
  alt: string;
  className?: string;
  delay?: number;
  showSparkles?: boolean;
  onClick?: () => void;
  "data-testid"?: string;
}

export function AnimatedImage({ 
  src, 
  alt, 
  className = "", 
  delay = 0,
  showSparkles = true,
  onClick,
  "data-testid": testId
}: AnimatedImageProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: imageLoaded ? 1 : 0, scale: imageLoaded ? 1 : 0.8 }}
      transition={{ 
        duration: 0.8, 
        delay,
        ease: "easeOut"
      }}
      className={`relative overflow-hidden rounded-lg ${onClick ? 'cursor-pointer' : ''} ${className}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={onClick}
      data-testid={testId}
    >
      <motion.img
        src={src}
        alt={alt}
        className="w-full h-auto transition-transform duration-300"
        animate={{ 
          scale: isHovered ? 1.05 : 1,
          filter: isHovered ? "brightness(1.1)" : "brightness(1)"
        }}
        onLoad={() => setImageLoaded(true)}
        data-testid="animated-image-content"
      />
      
      {/* Magical sparkle overlay */}
      {showSparkles && (
        <motion.div
          className="absolute inset-0 pointer-events-none"
          initial={{ opacity: 0 }}
          animate={{ opacity: isHovered ? 1 : 0 }}
          transition={{ duration: 0.3 }}
        >
          {[...Array(6)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute"
              style={{
                left: `${20 + (i * 15)}%`,
                top: `${10 + (i % 2) * 60}%`,
              }}
              animate={{
                scale: [0, 1, 0],
                rotate: [0, 180, 360],
                opacity: [0, 1, 0]
              }}
              transition={{
                duration: 2,
                delay: i * 0.2,
                repeat: Infinity,
                repeatType: "loop"
              }}
            >
              <SparklesIcon className="w-4 h-4 text-yellow-300" />
            </motion.div>
          ))}
        </motion.div>
      )}

      {/* Shimmer loading effect */}
      {!imageLoaded && (
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent">
          <motion.div
            className="w-full h-full bg-gradient-to-r from-transparent via-white/30 to-transparent"
            animate={{ x: [-100, 200] }}
            transition={{
              duration: 1.5,
              repeat: Infinity,
              ease: "linear"
            }}
          />
        </div>
      )}
    </motion.div>
  );
}

interface FloatingImageProps {
  src: string;
  alt: string;
  className?: string;
  delay?: number;
  floatIntensity?: number;
  "data-testid"?: string;
}

export function FloatingImage({ 
  src, 
  alt, 
  className = "", 
  delay = 0,
  floatIntensity = 10,
  "data-testid": testId
}: FloatingImageProps) {
  const shouldReduceMotion = useReducedMotion();
  
  return (
    <motion.div
      initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: shouldReduceMotion ? 0.1 : 0.8, delay: shouldReduceMotion ? 0 : delay }}
      className={className}
      data-testid={testId}
    >
      <motion.img
        src={src}
        alt={alt}
        className="w-full h-auto rounded-lg shadow-lg"
        animate={shouldReduceMotion ? {} : {
          y: [-floatIntensity, floatIntensity, -floatIntensity],
        }}
        transition={shouldReduceMotion ? {} : {
          duration: 4,
          repeat: Infinity,
          ease: "easeInOut"
        }}
        data-testid="floating-image-content"
      />
    </motion.div>
  );
}