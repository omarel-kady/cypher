import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    format,
    addMonths,
    subMonths,
    startOfMonth,
    endOfMonth,
    startOfWeek,
    endOfWeek,
    isSameMonth,
    isSameDay,
    addDays,
    isBefore,
    startOfToday,
} from 'date-fns';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, X } from 'lucide-react';

export default function PremiumDatePicker({ value, onChange, placeholder = 'Select Date', label, minDate }) {
    const [isOpen, setIsOpen] = useState(false);
    const [currentMonth, setCurrentMonth] = useState(value ? new Date(value) : new Date());
    const [dropdownStyle, setDropdownStyle] = useState({});
    const triggerRef = useRef(null);
    const dropdownRef = useRef(null);

    /* ── Close on outside click ── */
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (
                triggerRef.current && !triggerRef.current.contains(e.target) &&
                dropdownRef.current && !dropdownRef.current.contains(e.target)
            ) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    /* ── Calculate portal position when opening ── */
    useEffect(() => {
        if (!isOpen || !triggerRef.current) return;

        const rect = triggerRef.current.getBoundingClientRect();
        const DROPDOWN_HEIGHT = 380; // estimated height
        const DROPDOWN_WIDTH = 320;
        const viewportHeight = window.innerHeight;
        const viewportWidth = window.innerWidth;

        // decide vertical: prefer below, fallback above
        const spaceBelow = viewportHeight - rect.bottom;
        const spaceAbove = rect.top;
        const goUp = spaceBelow < DROPDOWN_HEIGHT && spaceAbove > DROPDOWN_HEIGHT;

        // decide horizontal: prefer left-aligned, clamp to viewport
        let left = rect.left;
        if (left + DROPDOWN_WIDTH > viewportWidth - 16) {
            left = viewportWidth - DROPDOWN_WIDTH - 16;
        }
        left = Math.max(16, left);

        setDropdownStyle({
            position: 'fixed',
            left,
            width: Math.min(DROPDOWN_WIDTH, viewportWidth - 32),
            zIndex: 99999,
            ...(goUp
                ? { bottom: viewportHeight - rect.top + 8 }
                : { top: rect.bottom + 8 }),
        });
    }, [isOpen]);

    const onDateClick = (day) => {
        if (minDate && isBefore(day, new Date(minDate)) && !isSameDay(day, new Date(minDate))) return;
        onChange(format(day, 'yyyy-MM-dd'));
        setIsOpen(false);
    };

    const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));
    const prevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));

    /* ── Header ── */
    const renderHeader = () => (
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/5">
            <button type="button" onClick={prevMonth}
                className="p-2 hover:bg-white/10 rounded-xl text-gray-500 hover:text-white transition-all">
                <ChevronLeft size={15} />
            </button>
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-white">
                {format(currentMonth, 'MMMM yyyy')}
            </span>
            <button type="button" onClick={nextMonth}
                className="p-2 hover:bg-white/10 rounded-xl text-gray-500 hover:text-white transition-all">
                <ChevronRight size={15} />
            </button>
        </div>
    );

    /* ── Day names ── */
    const renderDays = () => (
        <div className="grid grid-cols-7 px-3 pt-3 pb-1">
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                <div key={i} className="text-[10px] font-bold text-gray-600 uppercase tracking-widest text-center py-1">
                    {d}
                </div>
            ))}
        </div>
    );

    /* ── Date cells ── */
    const renderCells = () => {
        const monthStart = startOfMonth(currentMonth);
        const monthEnd = endOfMonth(monthStart);
        const startDate = startOfWeek(monthStart);
        const endDate = endOfWeek(monthEnd);

        const rows = [];
        let days = [];
        let day = startDate;

        while (day <= endDate) {
            for (let i = 0; i < 7; i++) {
                const cloneDay = day;
                const isSelected = value && isSameDay(day, new Date(value));
                const isCurrentMonth = isSameMonth(day, monthStart);
                const isPast = minDate && isBefore(day, new Date(minDate)) && !isSameDay(day, new Date(minDate));
                const isToday = isSameDay(day, startOfToday());

                days.push(
                    <button
                        key={day.toString()}
                        type="button"
                        onClick={() => onDateClick(cloneDay)}
                        disabled={isPast}
                        className={`
                            relative h-9 w-full flex items-center justify-center rounded-xl text-xs font-semibold transition-all
                            ${!isCurrentMonth ? 'text-gray-800 pointer-events-none' : ''}
                            ${isCurrentMonth && !isSelected && !isPast ? 'text-gray-400 hover:bg-indigo-500/10 hover:text-indigo-300' : ''}
                            ${isSelected ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30' : ''}
                            ${isPast ? 'opacity-20 cursor-not-allowed' : ''}
                            ${isToday && !isSelected ? 'ring-1 ring-indigo-500/40 text-indigo-400' : ''}
                        `}
                    >
                        {format(day, 'd')}
                    </button>
                );
                day = addDays(day, 1);
            }
            rows.push(
                <div className="grid grid-cols-7 gap-0.5 px-3 mb-0.5" key={day.toString()}>
                    {days}
                </div>
            );
            days = [];
        }
        return <div className="pb-1">{rows}</div>;
    };

    /* ── Dropdown via portal ── */
    const dropdown = (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    ref={dropdownRef}
                    initial={{ opacity: 0, y: 8, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.97 }}
                    transition={{ duration: 0.18, ease: 'easeOut' }}
                    style={dropdownStyle}
                    className="bg-[#0c0c0f] border border-white/10 rounded-[24px] shadow-[0_24px_60px_rgba(0,0,0,0.9)] overflow-hidden backdrop-blur-2xl"
                >
                    {renderHeader()}
                    {renderDays()}
                    {renderCells()}

                    {/* Quick actions */}
                    <div className="flex gap-2 p-3 pt-2 border-t border-white/5">
                        <button type="button"
                            onClick={() => onDateClick(startOfToday())}
                            className="flex-1 py-2.5 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 text-[10px] font-bold uppercase tracking-widest rounded-xl transition-all border border-indigo-500/10">
                            Today
                        </button>
                        {value && (
                            <button type="button"
                                onClick={() => { onChange(''); setIsOpen(false); }}
                                className="flex-1 py-2.5 bg-white/5 hover:bg-white/10 text-gray-500 hover:text-white text-[10px] font-bold uppercase tracking-widest rounded-xl transition-all">
                                Clear
                            </button>
                        )}
                        <button type="button"
                            onClick={() => setIsOpen(false)}
                            className="flex-1 py-2.5 bg-white/5 hover:bg-white/10 text-gray-500 hover:text-white text-[10px] font-bold uppercase tracking-widest rounded-xl transition-all">
                            Done
                        </button>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );

    return (
        <div className="relative w-full" ref={triggerRef}>
            {label && (
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-[0.15em] mb-2">
                    {label}
                </label>
            )}

            <button
                type="button"
                onClick={() => setIsOpen(prev => !prev)}
                className={`
                    w-full flex items-center gap-3 px-4 py-4 rounded-2xl border text-left transition-all duration-200 outline-none group
                    ${isOpen
                        ? 'border-indigo-500/60 bg-indigo-500/5 shadow-[0_0_0_3px_rgba(99,102,241,0.08)]'
                        : 'border-white/8 bg-white/[0.02] hover:border-white/15 hover:bg-white/[0.04]'
                    }
                `}
            >
                <CalendarIcon
                    size={15}
                    className={`shrink-0 transition-colors ${isOpen ? 'text-indigo-400' : 'text-gray-600 group-hover:text-gray-400'}`}
                />
                <span className={`flex-1 truncate text-sm font-semibold ${value ? 'text-white' : 'text-gray-600'}`}>
                    {value ? format(new Date(value), 'MMM d, yyyy') : placeholder}
                </span>
                {value && (
                    <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); onChange(''); }}
                        className="shrink-0 p-0.5 text-gray-700 hover:text-gray-300 transition-colors rounded-md"
                    >
                        <X size={12} />
                    </button>
                )}
            </button>

            {createPortal(dropdown, document.body)}
        </div>
    );
}
