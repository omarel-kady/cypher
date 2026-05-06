import { useRef, useState, useEffect } from "react";
import { Lock } from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";

const CYCLES_PER_LETTER = 2;
const SHUFFLE_TIME = 50;
const CHARS = "!@#$%^&*():{};|,.<>/?";

export default function EncryptButton({ 
  targetText = "Encrypt data", 
  to, 
  className = "", 
  style = {}, 
  isLoading = false, 
  type = "button", 
  disabled = false,
  icon: Icon = Lock,
  onClick,
  ...props 
}) {
  const intervalRef = useRef(null);
  const [text, setText] = useState(targetText);

  // Sync text with targetText prop
  useEffect(() => {
    setText(targetText);
  }, [targetText]);

  const scramble = () => {
    if (disabled || isLoading) return;
    let pos = 0;
    clearInterval(intervalRef.current);

    intervalRef.current = setInterval(() => {
      const scrambled = targetText.split("")
        .map((char, index) => {
          if (pos / CYCLES_PER_LETTER > index) {
            return char;
          }
          const randomCharIndex = Math.floor(Math.random() * CHARS.length);
          return CHARS[randomCharIndex];
        })
        .join("");

      setText(scrambled);
      pos++;

      if (pos >= targetText.length * CYCLES_PER_LETTER) {
        stopScramble();
      }
    }, SHUFFLE_TIME);
  };

  const stopScramble = () => {
    clearInterval(intervalRef.current);
    setText(targetText);
  };

  const buttonContent = (
    <motion.button
      whileHover={{ scale: (disabled || isLoading) ? 1 : 1.025 }}
      whileTap={{ scale: (disabled || isLoading) ? 1 : 0.975 }}
      onMouseEnter={scramble}
      onMouseLeave={stopScramble}
      onClick={onClick}
      type={type}
      disabled={disabled || isLoading}
      className={`group relative overflow-hidden rounded-lg border-[1px] border-neutral-500 bg-neutral-700 px-4 py-2 font-mono font-medium uppercase text-neutral-300 transition-colors hover:text-indigo-300 disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
      style={style}
      {...props}
    >
      <div className="relative z-10 flex items-center gap-2 justify-center">
        {isLoading ? (
          <div className="animate-spin h-4 w-4 border-2 border-indigo-400 border-t-transparent rounded-full" />
        ) : (
          Icon && <Icon className="shrink-0" />
        )}
        <span>{text}</span>
      </div>
      <motion.div
        initial={{ y: "100%" }}
        animate={{ y: "-100%" }}
        transition={{
          repeat: Infinity,
          repeatType: "mirror",
          duration: 1,
          ease: "linear",
        }}
        className="duration-300 absolute inset-0 z-0 bg-gradient-to-t from-indigo-400/0 from-40% via-indigo-400/100 to-indigo-400/0 to-60% opacity-0 transition-opacity group-hover:opacity-100"
      />
    </motion.button>
  );

  if (to) {
    return <Link to={to} className="inline-block">{buttonContent}</Link>;
  }

  return buttonContent;
}
