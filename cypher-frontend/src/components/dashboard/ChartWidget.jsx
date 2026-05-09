import { memo } from 'react';
import { motion } from 'framer-motion';

const variantClasses = {
  large: 'lg:col-span-2',
  medium: 'lg:col-span-1',
  small: 'lg:col-span-1',
  full: 'lg:col-span-3',
};

function ChartWidget({ title, icon: Icon, children, variant = 'medium', actions, className = '' }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className={`relative bg-[#111214] border border-white/5 rounded-[32px] p-6 sm:p-8 overflow-hidden group ${variantClasses[variant] || ''} ${className}`}
    >
      <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-white/5 to-transparent" />
      <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/5 blur-[100px] pointer-events-none group-hover:bg-indigo-500/10 transition-all duration-1000" />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 relative z-10">
        <h3 className="text-white font-semibold text-lg flex items-center gap-3 tracking-tighter uppercase">
          {Icon && <Icon className="text-indigo-400 w-5 h-5" />}
          {title}
        </h3>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </div>

      <div className="relative z-10 h-full">
        {children}
      </div>
    </motion.div>
  );
}

export default memo(ChartWidget);
