import { useState, useRef } from "react";
import { motion, useInView } from "framer-motion";
import { SparklesIcon, HeartIcon, StarIcon } from "lucide-react";

interface InteractiveStoryCardProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  glowOnHover?: boolean;
  enableParallax?: boolean;
  "data-testid"?: string;
}

export function InteractiveStoryCard({ 
  children, 
  className = "", 
  delay = 0,
  glowOnHover = true,
  enableParallax = true,
  "data-testid": testId
}: InteractiveStoryCardProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const cardRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(cardRef, { once: true, margin: "-100px" });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!enableParallax || !cardRef.current) return;
    
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left - rect.width / 2) / 10;
    const y = (e.clientY - rect.top - rect.height / 2) / 10;
    setMousePosition({ x, y });
  };

  const cardVariants = {
    hidden: { 
      opacity: 0, 
      y: 50, 
      scale: 0.95,
      rotateX: 10
    },
    visible: { 
      opacity: 1, 
      y: 0, 
      scale: 1,
      rotateX: 0,
      transition: {
        duration: 0.8,
        delay,
        ease: "easeOut"
      }
    }
  };

  return (
    <motion.div
      ref={cardRef}
      initial="hidden"
      animate={isInView ? "visible" : "hidden"}
      variants={cardVariants}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => {
        setIsHovered(false);
        setMousePosition({ x: 0, y: 0 });
      }}
      onMouseMove={handleMouseMove}
      style={{
        transform: enableParallax ? `perspective(1000px) rotateX(${mousePosition.y * 0.1}deg) rotateY(${mousePosition.x * 0.1}deg)` : undefined
      }}
      className={`relative transform-gpu transition-all duration-300 ${className}`}
      data-testid={testId}
    >
      {/* Magical glow effect */}
      {glowOnHover && (
        <motion.div
          className="absolute -inset-1 bg-gradient-to-r from-purple-600 via-pink-600 to-blue-600 rounded-xl opacity-0 blur-lg"
          animate={{ 
            opacity: isHovered ? 0.3 : 0,
          }}
          transition={{ duration: 0.3 }}
        />
      )}

      {/* Card content */}
      <div className="relative bg-white/10 backdrop-blur-sm rounded-xl border border-white/20 overflow-hidden">
        {children}
        
        {/* Floating magical elements */}
        {isHovered && (
          <div className="absolute inset-0 pointer-events-none">
            {[...Array(4)].map((_, i) => (
              <motion.div
                key={i}
                className="absolute"
                style={{
                  left: `${20 + (i * 20)}%`,
                  top: `${15 + (i % 2) * 50}%`,
                }}
                initial={{ scale: 0, opacity: 0 }}
                animate={{ 
                  scale: [0, 1, 0],
                  opacity: [0, 1, 0],
                  y: [-20, -40, -60]
                }}
                transition={{
                  duration: 2,
                  delay: i * 0.3,
                  repeat: Infinity,
                  repeatType: "loop"
                }}
              >
                {i % 3 === 0 && <SparklesIcon className="w-3 h-3 text-yellow-300" />}
                {i % 3 === 1 && <HeartIcon className="w-3 h-3 text-pink-300" />}
                {i % 3 === 2 && <StarIcon className="w-3 h-3 text-blue-300" />}
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}

interface PulsingHeartProps {
  className?: string;
  color?: string;
}

export function PulsingHeart({ className = "w-4 h-4", color = "text-pink-400" }: PulsingHeartProps) {
  return (
    <motion.div
      animate={{
        scale: [1, 1.2, 1],
      }}
      transition={{
        duration: 1.5,
        repeat: Infinity,
        ease: "easeInOut"
      }}
      className={`${className} ${color}`}
      data-testid="pulsing-heart"
    >
      <HeartIcon className="w-full h-full fill-current" />
    </motion.div>
  );
}