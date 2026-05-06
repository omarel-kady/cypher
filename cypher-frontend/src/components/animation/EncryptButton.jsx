import { useRef, useState, useEffect } from "react";
import { Lock } from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";

const CYCLES_PER_LETTER = 2;
const SHUFFLE_TIME = 50;
const CHARS = "!@#$%^&*():{};|,.<>/?";

export default function EncryptButton({ targetText, to, className, icon: Icon = Lock, isLoading, ...props }) {
  const intervalRef = useRef(null);
  const [text, setText] = useState(targetText);

  // Update target text if props change (e.g. language switch)
  useEffect(() => {
    setText(targetText);
  }, [targetText]);

  const scramble = () => {
    if (props.disabled || isLoading) return;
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
    clearInterval(intervalRef.current || undefined);
    setText(targetText);
  };

  const buttonContent = (
    <motion.button
      whileHover={{ scale: (props.disabled || isLoading) ? 1 : 1.025 }}
      whileTap={{ scale: (props.disabled || isLoading) ? 1 : 0.975 }}
      onMouseEnter={scramble}
      onMouseLeave={stopScramble}
      className={`group relative overflow-hidden rounded-xl border border-white/10 bg-black/40 px-4 py-2 font-mono font-medium text-gray-300 transition-colors hover:text-indigo-400 hover:border-indigo-500/50 hover:bg-indigo-500/10 hover:shadow-[0_0_15px_rgba(99,102,241,0.15)] disabled:opacity-50 disabled:cursor-not-allowed ${className || ''}`}
      {...props}
    >
      <div className="relative z-10 flex items-center gap-2 justify-center w-full">
        {isLoading ? <div className="animate-spin h-4 w-4 border-2 border-current border-t-transparent rounded-full" /> : (Icon && <Icon size={16} />)}
        <span className="text-sm tracking-widest uppercase">{text}</span>
      </div>
      {!(props.disabled || isLoading) && (
        <motion.span
          initial={{ y: "100%" }}
          animate={{ y: "-100%" }}
          transition={{ repeat: Infinity, repeatType: "mirror", duration: 1, ease: "linear" }}
          className="duration-300 absolute inset-0 z-0 scale-125 bg-gradient-to-t from-indigo-400/0 from-40% via-indigo-400/20 to-indigo-400/0 to-60% opacity-0 transition-opacity group-hover:opacity-100"
        />
      )}
    </motion.button>
  );

  if (to) {
      return <Link to={to}>{buttonContent}</Link>;
  }
  
  return buttonContent;
}
