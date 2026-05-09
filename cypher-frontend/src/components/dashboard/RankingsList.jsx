import { memo } from 'react';
import { motion } from 'framer-motion';

function RankingsList({ items, valueFormatter, maxValue, color = 'indigo' }) {
  const computedMax = maxValue || Math.max(...items.map(i => i.value || 0), 1);

  return (
    <div className="space-y-4">
      {items.map((item, idx) => {
        const pct = (item.value / computedMax) * 100;
        return (
          <motion.div
            key={item.label || idx}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: idx * 0.05 }}
            className="group"
          >
            <div className="flex justify-between items-end mb-1.5">
              <span className="text-xs text-gray-300 font-medium truncate max-w-[70%]">{item.label}</span>
              <span className="text-xs text-white font-semibold">{valueFormatter ? valueFormatter(item.value) : item.value}</span>
            </div>
            <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${pct}%` }}
                transition={{ duration: 0.8, delay: 0.2 + idx * 0.05, ease: 'circOut' }}
                className={`h-full rounded-full bg-gradient-to-r from-${color}-600 to-${color}-400`}
              />
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}

export default memo(RankingsList);
