import { motion, AnimatePresence } from 'framer-motion';
import { AreaChart, Area, ResponsiveContainer } from 'recharts';
import { ArrowRight, ChevronDown, Check } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';

const genSpark = () => Array(10).fill(0).map((_, i) => ({ v: Math.random() * 20 + i }));

export function PremiumShimmer({ className = "" }) {
    return (
        <div className={`relative overflow-hidden bg-gray-900/40 border border-white/5 ${className}`}>
            <motion.div
                className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent"
                animate={{ x: ['-100%', '100%'] }}
                transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
            />
        </div>
    );
}

export function PremiumStatBox({ title, value, icon: Icon, color, trend, onClick }) {
    const spark = genSpark();
    return (
        <motion.div
            whileHover={{ y: -5, scale: 1.01 }}
            onClick={onClick}
            className={`group relative bg-[#111214] border border-white/5 p-4 sm:p-6 rounded-[24px] sm:rounded-[32px] overflow-hidden transition-all hover:border-${color}-500/30 hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)] flex flex-col h-40 sm:h-48 cursor-pointer`}
        >
            <div className={`absolute -top-10 -right-10 w-32 h-32 bg-${color}-500/5 blur-[60px] rounded-full group-hover:bg-${color}-500/10 transition-all duration-700`} />
            <div className="relative flex justify-between items-start mb-4">
                <div className={`w-10 h-10 rounded-2xl bg-${color}-500/10 flex items-center justify-center border border-${color}-500/20 group-hover:scale-110 transition-transform`}>
                    <Icon className={`w-5 h-5 text-${color}-400`} />
                </div>
                {trend && (
                    <span className="text-[10px] font-black text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded-lg border border-emerald-500/20 shadow-lg shadow-emerald-500/5">
                        {trend}
                    </span>
                )}
            </div>
            <div className="mb-2">
                <h3 className="text-indigo-400 font-extrabold text-[9px] sm:text-[11px] uppercase tracking-[0.25em] mb-1 sm:mb-2 leading-none">{title}</h3>
                <div className="text-2xl sm:text-4xl font-black text-white tracking-tighter uppercase group-hover:text-indigo-200 transition-colors drop-shadow-lg">{value}</div>
            </div>
            <div className="mt-auto h-8 opacity-20 group-hover:opacity-100 transition-opacity">
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={spark}>
                        <Area
                            type="monotone"
                            dataKey="v"
                            stroke={color === 'green' ? '#10b981' : color === 'red' ? '#ef4444' : '#6366f1'}
                            fill="transparent"
                            strokeWidth={2}
                            dot={false}
                            isAnimationActive={false}
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </div>
            <div className="absolute bottom-4 right-6 opacity-0 group-hover:opacity-100 transition-all scale-50 group-hover:scale-100">
                <ArrowRight size={14} className="text-gray-400" />
            </div>
        </motion.div>
    );
}

export function PremiumCard({ children, className = "", title, icon: Icon, actions }) {
    return (
        <div className={`bg-[#111214] border border-white/5 p-6 sm:p-10 rounded-[32px] sm:rounded-[48px] overflow-hidden relative group ${className}`}>
            <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/5 blur-[100px] pointer-events-none group-hover:bg-indigo-500/10 transition-all duration-1000" />
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 mb-8 sm:mb-10 relative z-10">
                <h3 className="text-white font-black text-lg sm:text-2xl flex items-center gap-3 sm:gap-4 tracking-tighter uppercase">
                    {Icon && <Icon className="text-indigo-400 w-6 h-6 sm:w-8 sm:h-8" />}
                    {title}
                </h3>
                {actions && <div className="flex items-center gap-2">{actions}</div>}
            </div>
            <div className="relative z-10">
                {children}
            </div>
        </div>
    );
}

export function PremiumDropdown({ options, value, onChange, placeholder, icon: Icon, className = "", buttonClassName = "" }) {
    const [isOpen, setIsOpen] = useState(false);
    const containerRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (containerRef.current && !containerRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const selectedOption = options.find((opt) => opt.value === value);

    return (
        <div className={`relative ${className}`} ref={containerRef}>
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className={`w-full flex items-center justify-between px-5 py-4 bg-[#0a0a0b] border border-white/10 rounded-2xl text-[10px] font-black text-white hover:border-indigo-500/50 hover:bg-white/[0.02] transition-all outline-none focus:ring-2 focus:ring-indigo-500/20 uppercase tracking-[0.2em] ${buttonClassName}`}
            >
                <div className="flex items-center gap-4 min-w-0">
                    {Icon && <Icon size={14} className="text-indigo-500 shrink-0" />}
                    <span className="truncate">{selectedOption ? selectedOption.label : placeholder}</span>
                </div>
                <ChevronDown size={14} className={`text-zinc-600 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
            </button>

            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                        transition={{ duration: 0.2, ease: "easeOut" }}
                        className="absolute z-[100] left-0 right-0 mt-3 bg-[#0a0a0c]/95 backdrop-blur-2xl border border-white/10 rounded-[24px] shadow-[0_20px_50px_rgba(0,0,0,0.8)] overflow-hidden"
                    >
                        <div className="max-h-[300px] overflow-y-auto p-2 custom-scrollbar">
                            {options.map((option) => (
                                <button
                                    key={option.value}
                                    type="button"
                                    onClick={() => {
                                        onChange(option.value);
                                        setIsOpen(false);
                                    }}
                                    className={`w-full flex items-center justify-between px-5 py-4 rounded-xl text-[10px] font-black uppercase tracking-widest text-left transition-all mb-1 last:mb-0 ${
                                        value === option.value
                                            ? 'bg-indigo-600/20 text-indigo-400 border border-indigo-500/30'
                                            : 'text-gray-500 hover:bg-white/5 hover:text-white'
                                    }`}
                                >
                                    <span>{option.label}</span>
                                    {value === option.value && <Check size={14} className="text-indigo-400" />}
                                </button>
                            ))}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
