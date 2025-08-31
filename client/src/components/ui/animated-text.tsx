import { useState, useEffect, useMemo } from "react";
import { motion, useReducedMotion } from "framer-motion";

interface AnimatedTextProps {
  text: string;
  className?: string;
  delay?: number;
  duration?: number;
  showCursor?: boolean;
  onComplete?: () => void;
}

export function AnimatedText({ 
  text, 
  className = "", 
  delay = 0, 
  duration = 2, 
  showCursor = true,
  onComplete 
}: AnimatedTextProps) {
  const [displayText, setDisplayText] = useState("");
  const [isComplete, setIsComplete] = useState(false);

  useEffect(() => {
    let timeoutId: NodeJS.Timeout;
    
    const startAnimation = () => {
      let index = 0;
      const intervalId = setInterval(() => {
        setDisplayText(text.slice(0, index + 1));
        index++;
        
        if (index >= text.length) {
          clearInterval(intervalId);
          setIsComplete(true);
          onComplete?.();
        }
      }, (duration * 1000) / text.length);

      return () => clearInterval(intervalId);
    };

    timeoutId = setTimeout(startAnimation, delay * 1000);
    
    return () => {
      clearTimeout(timeoutId);
    };
  }, [text, delay, duration, onComplete]);

  return (
    <span className={className} data-testid="animated-text">
      {displayText}
      {showCursor && !isComplete && (
        <motion.span
          animate={{ opacity: [1, 0] }}
          transition={{ duration: 0.8, repeat: Infinity, repeatType: "reverse" }}
          className="inline-block w-1 h-5 bg-current ml-1"
        />
      )}
    </span>
  );
}

interface RevealTextProps {
  children: string | React.ReactNode;
  className?: string;
  delay?: number;
}

export function RevealText({ children, className = "", delay = 0 }: RevealTextProps) {
  const shouldReduceMotion = useReducedMotion();
  
  return (
    <motion.div
      initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ 
        duration: shouldReduceMotion ? 0.1 : 0.6, 
        delay: shouldReduceMotion ? 0 : delay,
        ease: "easeOut"
      }}
      className={className}
      data-testid="reveal-text"
    >
      {children}
    </motion.div>
  );
}

interface StaggeredTextProps {
  text: string;
  className?: string;
  staggerDelay?: number;
  wordDelay?: number;
}

export function StaggeredText({ 
  text, 
  className = "", 
  staggerDelay = 0.1,
  wordDelay = 0
}: StaggeredTextProps) {
  const words = text.split(' ');

  return (
    <div className={className} data-testid="staggered-text">
      {words.map((word, index) => (
        <motion.span
          key={index}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.6,
            delay: wordDelay + (index * staggerDelay),
            ease: "easeOut"
          }}
          className="inline-block mr-1"
        >
          {word}
        </motion.span>
      ))}
    </div>
  );
}