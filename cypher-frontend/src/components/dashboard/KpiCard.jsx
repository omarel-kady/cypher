import { memo } from 'react';
import { motion } from 'framer-motion';
import { AreaChart, Area, ResponsiveContainer } from 'recharts';
import { TrendingUp, TrendingDown } from 'lucide-react';

const COLOR_MAP = {
  indigo: { bg: 'bg-indigo-500', text: 'text-indigo-400', border: 'border-indigo-500/20', glow: 'group-hover:bg-indigo-500/15', fill: '#6366f1' },
  emerald: { bg: 'bg-emerald-500', text: 'text-emerald-400', border: 'border-emerald-500/20', glow: 'group-hover:bg-emerald-500/15', fill: '#10b981' },
  amber: { bg: 'bg-amber-500', text: 'text-amber-400', border: 'border-amber-500/20', glow: 'group-hover:bg-amber-500/15', fill: '#f59e0b' },
  rose: { bg: 'bg-rose-500', text: 'text-rose-400', border: 'border-rose-500/20', glow: 'group-hover:bg-rose-500/15', fill: '#f43f5e' },
  blue: { bg: 'bg-blue-500', text: 'text-blue-400', border: 'border-blue-500/20', glow: 'group-hover:bg-blue-500/15', fill: '#3b82f6' },
};

const genSpark = () => Array(10).fill(0).map((_, i) => ({ v: Math.random() * 20 + 5 + i * 2 }));

function KpiCard({ title, value, icon: Icon, color = 'indigo', trend, subtitle, sparkData, onClick }) {
  const c = COLOR_MAP[color] || COLOR_MAP.indigo;
  const spark = sparkData || genSpark();
  const isPositive = trend && !String(trend).startsWith('-');

  return (
    <motion.div
      whileHover={{ scale: 1.02, y: -4 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={`group relative overflow-hidden rounded-[24px] border border-white/5 bg-[#111214] p-5 cursor-pointer transition-all hover:border-${color}-500/30 hover:shadow-[0_20px_60px_rgba(0,0,0,0.4)] h-44 flex flex-col`}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-white/[0.03] to-transparent pointer-events-none" />
      <div className={`absolute -top-10 -right-10 w-40 h-40 rounded-full blur-[80px] bg-${color}-500/5 ${c.glow} transition-all duration-700`} />

      <div className="relative flex-1 flex flex-col">
        <div className="flex justify-between items-start mb-3">
          <div className={`w-10 h-10 rounded-2xl bg-${color}-500/10 flex items-center justify-center border ${c.border} group-hover:scale-110 group-hover:rotate-6 transition-all duration-300`}>
            {Icon && <Icon className={`w-5 h-5 ${c.text}`} />}
          </div>
          {trend !== undefined && trend !== null && (
            <span className={`flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-lg border ${isPositive ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border-rose-500/20'}`}>
              {isPositive ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
              {trend}
            </span>
          )}
        </div>

        <div className="mb-1">
          <h3 className="text-gray-500 font-bold text-[10px] uppercase tracking-widest">{title}</h3>
          <div className="text-2xl font-semibold text-white tracking-tight group-hover:text-indigo-200 uppercase">{value}</div>
        </div>

        <div className="h-10 w-full mt-auto opacity-30 group-hover:opacity-100 transition-opacity duration-500">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={spark}>
              <defs>
                <linearGradient id={`grad-spark-${color}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={c.fill} stopOpacity={0.4} />
                  <stop offset="100%" stopColor={c.fill} stopOpacity={0} />
                </linearGradient>
              </defs>
              <Area type="monotone" dataKey="v" stroke={c.fill} fill={`url(#grad-spark-${color})`} strokeWidth={2} dot={false} isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {subtitle && (
          <div className="text-[10px] text-gray-600 font-bold mt-2 truncate">{subtitle}</div>
        )}
      </div>
    </motion.div>
  );
}

export default memo(KpiCard);
