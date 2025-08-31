import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { SparklesIcon, HeartIcon, StarIcon, WandIcon, ShieldIcon } from "lucide-react";

interface MagicalButtonProps {
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
  variant?: "primary" | "secondary" | "outline";
  disabled?: boolean;
  "data-testid"?: string;
}

export function MagicalButton({ 
  children, 
  onClick, 
  className = "", 
  variant = "primary",
  disabled = false,
  "data-testid": testId
}: MagicalButtonProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [isPressed, setIsPressed] = useState(false);

  const baseClasses = "relative overflow-hidden font-medium transition-all duration-300 transform-gpu";
  const variantClasses = {
    primary: "bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg",
    secondary: "bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg",
    outline: "border-2 border-white/20 text-white bg-white/10 backdrop-blur-sm"
  };

  return (
    <motion.button
      className={`${baseClasses} ${variantClasses[variant]} ${className}`}
      disabled={disabled}
      onClick={onClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onMouseDown={() => setIsPressed(true)}
      onMouseUp={() => setIsPressed(false)}
      whileHover={{ scale: disabled ? 1 : 1.02 }}
      whileTap={{ scale: disabled ? 1 : 0.98 }}
      data-testid={testId}
    >
      {/* Magical shimmer effect */}
      <motion.div
        className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
        initial={{ x: -100 }}
        animate={isHovered ? { x: 300 } : { x: -100 }}
        transition={{ duration: 0.8, ease: "easeInOut" }}
      />
      
      {/* Button content */}
      <span className="relative z-10 flex items-center justify-center gap-2">
        {children}
      </span>
      
      {/* Magical particles on hover */}
      <AnimatePresence>
        {isHovered && !disabled && (
          <div className="absolute inset-0 pointer-events-none">
            {[...Array(3)].map((_, i) => (
              <motion.div
                key={i}
                className="absolute"
                style={{
                  left: `${20 + (i * 30)}%`,
                  top: `${30 + (i % 2) * 40}%`,
                }}
                initial={{ scale: 0, opacity: 0 }}
                animate={{ 
                  scale: [0, 1, 0],
                  opacity: [0, 1, 0],
                  y: [-10, -30, -50]
                }}
                exit={{ opacity: 0 }}
                transition={{
                  duration: 1.5,
                  delay: i * 0.2,
                  repeat: Infinity,
                  repeatType: "loop"
                }}
              >
                <SparklesIcon className="w-3 h-3 text-yellow-300" />
              </motion.div>
            ))}
          </div>
        )}
      </AnimatePresence>
    </motion.button>
  );
}

interface InteractiveIconProps {
  icon: React.ComponentType<any>;
  color?: string;
  size?: string;
  animation?: "bounce" | "spin" | "pulse" | "wiggle";
  delay?: number;
}

export function InteractiveIcon({ 
  icon: Icon, 
  color = "text-purple-400", 
  size = "w-5 h-5",
  animation = "bounce",
  delay = 0
}: InteractiveIconProps) {
  const animations = {
    bounce: {
      y: [-5, 5, -5],
      transition: { duration: 2, repeat: Infinity, delay }
    },
    spin: {
      rotate: [0, 360],
      transition: { duration: 3, repeat: Infinity, ease: "linear", delay }
    },
    pulse: {
      scale: [1, 1.1, 1],
      transition: { duration: 1.5, repeat: Infinity, delay }
    },
    wiggle: {
      rotate: [-5, 5, -5],
      transition: { duration: 1, repeat: Infinity, delay }
    }
  };

  return (
    <motion.div
      animate={animations[animation]}
      className={`${size} ${color}`}
      data-testid="interactive-icon"
    >
      <Icon className="w-full h-full" />
    </motion.div>
  );
}

interface FloatingElementProps {
  children: React.ReactNode;
  delay?: number;
  floatRange?: number;
  duration?: number;
}

export function FloatingElement({ 
  children, 
  delay = 0, 
  floatRange = 15,
  duration = 4
}: FloatingElementProps) {
  return (
    <motion.div
      initial={{ y: 0 }}
      animate={{
        y: [-floatRange, floatRange, -floatRange],
      }}
      transition={{
        duration,
        delay,
        repeat: Infinity,
        ease: "easeInOut"
      }}
      data-testid="floating-element"
    >
      {children}
    </motion.div>
  );
}

interface ClickableHotspotProps {
  x: number; // Percentage position from left
  y: number; // Percentage position from top
  onClick: () => void;
  icon?: React.ComponentType<any>;
  tooltip?: string;
  size?: number;
}

export function ClickableHotspot({ 
  x, 
  y, 
  onClick, 
  icon: Icon = StarIcon,
  tooltip,
  size = 40
}: ClickableHotspotProps) {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <motion.div
      className="absolute cursor-pointer z-10"
      style={{ 
        left: `${x}%`, 
        top: `${y}%`,
        transform: `translate(-50%, -50%)`,
        width: `${size}px`,
        height: `${size}px`
      }}
      onClick={onClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      whileHover={{ scale: 1.2 }}
      whileTap={{ scale: 0.9 }}
      data-testid="clickable-hotspot"
    >
      {/* Pulsing background */}
      <motion.div
        className="absolute inset-0 bg-yellow-400/30 rounded-full"
        animate={{
          scale: [1, 1.5, 1],
          opacity: [0.3, 0.6, 0.3]
        }}
        transition={{
          duration: 2,
          repeat: Infinity,
          ease: "easeInOut"
        }}
      />
      
      {/* Icon */}
      <div className="absolute inset-0 flex items-center justify-center">
        <motion.div
          animate={{ rotate: [0, 360] }}
          transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
        >
          <Icon className="w-6 h-6 text-yellow-300" />
        </motion.div>
      </div>
      
      {/* Tooltip */}
      <AnimatePresence>
        {isHovered && tooltip && (
          <motion.div
            className="absolute -top-10 left-1/2 transform -translate-x-1/2 bg-black/80 text-white text-xs px-2 py-1 rounded whitespace-nowrap"
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 5 }}
            transition={{ duration: 0.2 }}
          >
            {tooltip}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

interface CharacterSpotlightProps {
  isActive: boolean;
  onClose: () => void;
  characterName: string;
  characterImage?: string;
  characterDescription: string;
}

export function CharacterSpotlight({ 
  isActive, 
  onClose, 
  characterName,
  characterImage,
  characterDescription 
}: CharacterSpotlightProps) {
  return (
    <AnimatePresence>
      {isActive && (
        <motion.div
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          data-testid="character-spotlight"
        >
          <motion.div
            className="bg-gradient-to-br from-purple-900/90 to-pink-900/90 rounded-2xl p-8 max-w-md mx-auto backdrop-blur-sm border border-white/20"
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.5, opacity: 0 }}
            transition={{ type: "spring", duration: 0.5 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Character image */}
            {characterImage && (
              <motion.div
                className="mb-6 relative"
                initial={{ y: -20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.2 }}
              >
                <img 
                  src={characterImage} 
                  alt={characterName}
                  className="w-32 h-32 rounded-full mx-auto object-cover border-4 border-white/20"
                />
                <motion.div
                  className="absolute -inset-2 rounded-full border-2 border-yellow-400/50"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
                />
              </motion.div>
            )}
            
            {/* Character info */}
            <motion.h3 
              className="text-2xl font-bold text-white text-center mb-4"
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.3 }}
            >
              <AnimatedText 
                text={characterName}
                duration={1}
                showCursor={false}
                className="gradient-text"
              />
            </motion.h3>
            
            <motion.p 
              className="text-white/80 text-center leading-relaxed mb-6"
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.4 }}
            >
              {characterDescription}
            </motion.p>
            
            {/* Close button */}
            <motion.div
              className="text-center"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
            >
              <MagicalButton 
                onClick={onClose}
                variant="outline"
                data-testid="close-spotlight-button"
              >
                Close
              </MagicalButton>
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// Export AnimatedText here to avoid circular dependency
export { AnimatedText } from "./animated-text";