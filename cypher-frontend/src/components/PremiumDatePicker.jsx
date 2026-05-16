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

    const renderHeader = () => (
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/5 bg-white/[0.02]">
            <button type="button" onClick={prevMonth}
                className="p-1 hover:bg-white/10 rounded-lg text-gray-400 hover:text-white transition-colors">
                <ChevronLeft size={16} />
            </button>
            <span className="text-xs font-semibold uppercase tracking-widest text-white">
                {format(currentMonth, 'MMMM yyyy')}
            </span>
            <button type="button" onClick={nextMonth}
                className="p-1 hover:bg-white/10 rounded-lg text-gray-400 hover:text-white transition-colors">
                <ChevronRight size={16} />
            </button>
        </div>
    );

    const renderDays = () => (
        <div className="grid grid-cols-7 mb-2 px-2">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d, i) => (
                <div key={i} className="text-xs font-semibold text-gray-600 uppercase tracking-widest text-center py-2">
                    {d}
                </div>
            ))}
        </div>
    );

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
                            relative h-9 w-9 flex items-center justify-center rounded-xl text-xs transition-all
                            ${!isCurrentMonth ? 'text-gray-700' : ''}
                            ${isCurrentMonth && !isSelected && !isPast ? 'text-gray-400 hover:bg-white/5 hover:text-white' : ''}
                            ${isSelected ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30' : ''}
                            ${isPast ? 'opacity-20 cursor-not-allowed hover:bg-transparent' : 'cursor-pointer'}
                            ${isToday && !isSelected ? 'border border-indigo-500/30' : ''}
                        `}
                    >
                        <span className="relative z-10">{format(day, 'd')}</span>
                        {isSelected && (
                            <motion.div
                                layoutId="activeDay"
                                className="absolute inset-0 bg-indigo-600 rounded-xl"
                                transition={{ type: 'spring', bounce: 0.2, duration: 0.6 }}
                            />
                        )}
                    </button>
                );
                day = addDays(day, 1);
            }
            rows.push(
                <div className="grid grid-cols-7 gap-1 px-2 mb-1" key={day.toString()}>
                    {days}
                </div>
            );
            days = [];
        }
        return <div className="pb-2">{rows}</div>;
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
                    className="bg-[#0a0a0c] border border-white/10 rounded-[24px] shadow-2xl overflow-hidden backdrop-blur-xl"
                >
                    {renderHeader()}
                    {renderDays()}
                    {renderCells()}

                    <div className="p-3 border-t border-white/5 flex justify-between gap-2">
                        <button type="button"
                            onClick={() => onDateClick(startOfToday())}
                            className="flex-1 py-2 bg-white/5 hover:bg-white/10 text-xs font-semibold text-gray-400 hover:text-white uppercase tracking-widest rounded-xl transition-all">
                            Today
                        </button>
                        {value && (
                            <button type="button"
                                onClick={() => { onChange(''); setIsOpen(false); }}
                                className="flex-1 py-2 bg-white/5 hover:bg-white/10 text-xs font-semibold text-gray-400 hover:text-white uppercase tracking-widest rounded-xl transition-all">
                                Clear
                            </button>
                        )}
                        <button type="button"
                            onClick={() => setIsOpen(false)}
                            className="flex-1 py-2 bg-white/5 hover:bg-white/10 text-xs font-semibold text-gray-400 hover:text-white uppercase tracking-widest rounded-xl transition-all">
                            Close
                        </button>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );

    return (
        <div className="relative w-full" ref={triggerRef}>
            {label && (
                <label className="block text-xs font-semibold text-gray-300 uppercase tracking-widest mb-2">
                    {label}
                </label>
            )}

            <div className="relative group">
                <CalendarIcon size={14} className={`absolute left-4 top-1/2 -translate-y-1/2 transition-colors ${isOpen ? 'text-indigo-400' : 'text-gray-500'}`} />
                <button
                    type="button"
                    onClick={() => setIsOpen(prev => !prev)}
                    className={`
                        w-full bg-black/50 border rounded-2xl pl-11 pr-10 py-3.5 text-sm text-left transition-all outline-none
                        ${isOpen ? 'border-indigo-500/60 bg-black/70' : 'border-white/10 hover:border-white/20'}
                        ${value ? 'text-white font-bold' : 'text-gray-500'}
                    `}
                >
                    {value ? format(new Date(value), 'PPP') : placeholder}
                </button>
                {value && (
                    <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); onChange(''); }}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-600 hover:text-white transition-colors"
                    >
                        <X size={14} />
                    </button>
                )}
            </div>

            {createPortal(dropdown, document.body)}
        </div>
    );
}
