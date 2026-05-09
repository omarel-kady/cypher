import { memo } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { motion } from 'framer-motion';

const COLORS = ['#6366f1', '#ffffff10'];

function GaugeWidget({ value, label, sublabel, size = 160 }) {
  const data = [
    { name: 'value', v: Math.max(0, Math.min(100, value)) },
    { name: 'rest', v: Math.max(0, 100 - Math.max(0, Math.min(100, value))) },
  ];

  return (
    <div className="flex flex-col items-center justify-center">
      <div style={{ width: size, height: size * 0.6 }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="100%"
              startAngle={180}
              endAngle={0}
              innerRadius={size * 0.35}
              outerRadius={size * 0.5}
              stroke="none"
              dataKey="v"
              paddingAngle={2}
            >
              <Cell fill={COLORS[0]} />
              <Cell fill={COLORS[1]} />
            </Pie>
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="text-center -mt-2">
        <motion.div
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="text-3xl font-semibold text-white tracking-tighter"
        >
          {value}%
        </motion.div>
        <div className="text-[10px] text-gray-500 font-bold uppercase tracking-widest mt-1">{label}</div>
        {sublabel && <div className="text-[10px] text-gray-600 mt-0.5">{sublabel}</div>}
      </div>
    </div>
  );
}

export default memo(GaugeWidget);
