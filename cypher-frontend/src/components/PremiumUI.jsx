import { AreaChart, Area, ResponsiveContainer } from 'recharts';
import { ArrowRight, ChevronDown, Check } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';

const genSpark = () => Array(10).fill(0).map((_, i) => ({ v: Math.random() * 20 + i }));

export function PremiumShimmer({ className = "" }) {
    return (
        <div className={`relative overflow-hidden bg-gray-900/40 border border-white/5 ${className}`}>
            <div
                className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent animate-shimmer"
                style={{ width: '200%' }}
            />
        </div>
    );
}

export function PremiumStatBox({ title, value, icon: Icon, color = 'indigo', trend, onClick }) {
    const spark = genSpark();

    // Explicit mappings for Tailwind safelisting
    const colorMaps = {
        indigo: { bg: 'bg-indigo-500/10', text: 'text-indigo-400', border: 'border-indigo-500/20', hoverBorder: 'hover:border-indigo-500/30', glow: 'bg-indigo-500/5', hoverGlow: 'group-hover:bg-indigo-500/10', stroke: '#6366f1' },
        sky: { bg: 'bg-sky-500/10', text: 'text-sky-400', border: 'border-sky-500/20', hoverBorder: 'hover:border-sky-500/30', glow: 'bg-sky-500/5', hoverGlow: 'group-hover:bg-sky-500/10', stroke: '#0ea5e9' },
        emerald: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/20', hoverBorder: 'hover:border-emerald-500/30', glow: 'bg-emerald-500/5', hoverGlow: 'group-hover:bg-emerald-500/10', stroke: '#10b981' },
        amber: { bg: 'bg-amber-500/10', text: 'text-amber-400', border: 'border-amber-500/20', hoverBorder: 'hover:border-amber-500/30', glow: 'bg-amber-500/5', hoverGlow: 'group-hover:bg-amber-500/10', stroke: '#f59e0b' },
        red: { bg: 'bg-red-500/10', text: 'text-red-400', border: 'border-red-500/20', hoverBorder: 'hover:border-red-500/30', glow: 'bg-red-500/5', hoverGlow: 'group-hover:bg-red-500/10', stroke: '#ef4444' },
        gray: { bg: 'bg-gray-500/10', text: 'text-gray-400', border: 'border-gray-500/20', hoverBorder: 'hover:border-gray-500/30', glow: 'bg-gray-500/5', hoverGlow: 'group-hover:bg-gray-500/10', stroke: '#6b7280' },
        purple: { bg: 'bg-purple-500/10', text: 'text-purple-400', border: 'border-purple-500/20', hoverBorder: 'hover:border-purple-500/30', glow: 'bg-purple-500/5', hoverGlow: 'group-hover:bg-purple-500/10', stroke: '#a855f7' }
    };

    const theme = colorMaps[color] || colorMaps.indigo;

    return (
        <div
            onClick={onClick}
            className={`group relative bg-[#111214] border border-white/5 p-3.5 sm:p-4 rounded-[20px] sm:rounded-[24px] overflow-hidden transition-all ${theme.hoverBorder} hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)] hover:-translate-y-1 flex flex-col h-36 sm:h-40 ${onClick ? 'cursor-pointer' : 'cursor-default'}`}
        >
            <div className={`absolute -top-10 -right-10 w-32 h-32 ${theme.glow} blur-[60px] rounded-full ${theme.hoverGlow} transition-all duration-700`} />
            <div className="relative flex justify-between items-start mb-3">
                <div className={`w-8 h-8 rounded-xl ${theme.bg} flex items-center justify-center border ${theme.border} group-hover:scale-110 transition-transform shrink-0`}>
                    <Icon className={`w-4 h-4 ${theme.text}`} />
                </div>
                {trend && (
                    <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-md border shadow-md shrink-0 uppercase tracking-wider ${color === 'emerald' ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20 shadow-emerald-500/5' :
                            color === 'red' ? 'text-red-400 bg-red-500/10 border-red-500/20 shadow-red-500/5' :
                                color === 'amber' ? 'text-amber-400 bg-amber-500/10 border-amber-500/20 shadow-amber-500/5' :
                                    'text-indigo-400 bg-indigo-500/10 border-indigo-500/20 shadow-indigo-500/5'
                        }`}>
                        {trend}
                    </span>
                )}
            </div>
            <div className="mb-2">
                <h3 className="text-indigo-400 font-extrabold text-[10px] uppercase tracking-[0.12em] mb-1 leading-tight whitespace-normal line-clamp-2">{title}</h3>
                <div className="text-xl sm:text-2xl lg:text-[22px] xl:text-3xl font-black text-white tracking-tighter uppercase group-hover:text-indigo-200 transition-colors drop-shadow-lg leading-none">{value}</div>
            </div>
            <div className="mt-auto h-8 opacity-20 group-hover:opacity-100 transition-opacity">
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={spark}>
                        <Area
                            type="monotone"
                            dataKey="v"
                            stroke={theme.stroke}
                            fill="transparent"
                            strokeWidth={2}
                            dot={false}
                            isAnimationActive={false}
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </div>
            <div className="absolute bottom-4 right-6 opacity-0 group-hover:opacity-100 transition-all translate-x-2 group-hover:translate-x-0">
                <ArrowRight size={14} className="text-gray-400" />
            </div>
        </div>
    );
}

export function PremiumCard({ children, className = "", title, icon: Icon, actions, titleClassName = "" }) {
    return (
        <div className={`bg-[#111214] border border-white/5 p-4 sm:p-6 lg:p-8 rounded-[32px] sm:rounded-[48px] overflow-hidden relative group ${className}`}>
            <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/5 blur-[100px] pointer-events-none group-hover:bg-indigo-500/10 transition-all duration-1000" />
            {(title || actions) && (
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-8 sm:mb-10 relative z-20 flex-wrap">
                    <h3 className={`text-white font-semibold text-lg sm:text-2xl flex items-center gap-3 sm:gap-4 tracking-tighter uppercase ${titleClassName}`}>
                        {Icon && <Icon className="text-indigo-400 w-6 h-6 sm:w-8 sm:h-8 shrink-0" />}
                        <span>{title}</span>
                    </h3>
                    {actions && <div className="flex flex-wrap items-center gap-2.5 min-w-0 max-w-full">{actions}</div>}
                </div>
            )}
            <div className="relative z-10">
                {children}
            </div>
        </div>
    );
}

export function PremiumDropdown({ options, value, onChange, placeholder, icon: Icon, className = "", buttonClassName = "", disabled = false, hasError = false }) {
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
        <div className={`relative ${className} ${isOpen ? 'z-[100]' : 'z-10'}`} ref={containerRef}>
            <button
                type="button"
                onClick={() => {
                    if (!disabled) {
                        setIsOpen(!isOpen);
                    }
                }}
                disabled={disabled}
                className={`w-full flex items-center justify-between px-5 py-4 bg-[#0a0a0b] border rounded-2xl text-xs font-semibold text-white transition-all outline-none focus:ring-2 uppercase tracking-widest ${hasError
                        ? 'border-red-500/50 focus:ring-red-500/20'
                        : 'border-white/10 hover:border-indigo-500/50 focus:ring-indigo-500/20'
                    } ${disabled ? 'cursor-not-allowed opacity-60' : 'hover:bg-white/[0.02]'} ${buttonClassName}`}
            >
                <div className="flex items-center gap-4 min-w-0">
                    {Icon && <Icon size={14} className="text-indigo-500 shrink-0" />}
                    <span className="truncate">{selectedOption ? selectedOption.label : placeholder}</span>
                </div>
                <ChevronDown size={14} className={`transition-transform duration-300 ${hasError ? 'text-red-400' : 'text-zinc-600'} ${isOpen ? 'rotate-180' : ''}`} />
            </button>

            {isOpen && !disabled && (
                <div
                    className="absolute z-[100] left-0 right-0 mt-3 bg-[#0a0a0c]/95 backdrop-blur-2xl border border-white/10 rounded-[24px] shadow-[0_20px_50px_rgba(0,0,0,0.8)] overflow-hidden animate-fade-in-up"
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
                                className={`w-full flex items-center justify-between px-5 py-4 rounded-xl text-xs font-semibold uppercase tracking-widest text-left transition-all mb-1 last:mb-0 ${value === option.value
                                        ? 'bg-indigo-600/20 text-indigo-400 border border-indigo-500/30'
                                        : 'text-gray-500 hover:bg-white/5 hover:text-white'
                                    }`}
                            >
                                <span>{option.label}</span>
                                {value === option.value && <Check size={14} className="text-indigo-400" />}
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
