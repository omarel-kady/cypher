import { useState, useRef, useEffect } from 'react';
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
    parse
} from 'date-fns';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, X } from 'lucide-react';

export default function PremiumDatePicker({ value, onChange, placeholder = "Select Date", label, minDate }) {
    const [isOpen, setIsOpen] = useState(false);
    const [currentMonth, setCurrentMonth] = useState(value ? new Date(value) : new Date());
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

    const onDateClick = (day) => {
        if (minDate && isBefore(day, new Date(minDate)) && !isSameDay(day, new Date(minDate))) return;
        onChange(format(day, 'yyyy-MM-dd'));
        setIsOpen(false);
    };

    const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));
    const prevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));

    const renderHeader = () => {
        return (
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/5 bg-white/[0.02]">
                <button type="button" onClick={prevMonth} className="p-1 hover:bg-white/10 rounded-lg text-gray-400 hover:text-white transition-colors">
                    <ChevronLeft size={16} />
                </button>
                <span className="text-xs font-black uppercase tracking-widest text-white">
                    {format(currentMonth, 'MMMM yyyy')}
                </span>
                <button type="button" onClick={nextMonth} className="p-1 hover:bg-white/10 rounded-lg text-gray-400 hover:text-white transition-colors">
                    <ChevronRight size={16} />
                </button>
            </div>
        );
    };

    const renderDays = () => {
        const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        return (
            <div className="grid grid-cols-7 mb-2 px-2">
                {days.map((day, i) => (
                    <div key={i} className="text-[10px] font-black text-gray-600 uppercase tracking-widest text-center py-2">
                        {day}
                    </div>
                ))}
            </div>
        );
    };

    const renderCells = () => {
        const monthStart = startOfMonth(currentMonth);
        const monthEnd = endOfMonth(monthStart);
        const startDate = startOfWeek(monthStart);
        const endDate = endOfWeek(monthEnd);

        const rows = [];
        let days = [];
        let day = startDate;
        let formattedDate = "";

        while (day <= endDate) {
            for (let i = 0; i < 7; i++) {
                formattedDate = format(day, "d");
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
                            ${!isCurrentMonth ? 'text-gray-700' : isSelected ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30' : 'text-gray-400 hover:bg-white/5 hover:text-white'}
                            ${isPast ? 'opacity-20 cursor-not-allowed hover:bg-transparent' : 'cursor-pointer'}
                            ${isToday && !isSelected ? 'border border-indigo-500/30' : ''}
                        `}
                    >
                        <span className="relative z-10">{formattedDate}</span>
                        {isSelected && (
                            <motion.div 
                                layoutId="activeDay"
                                className="absolute inset-0 bg-indigo-600 rounded-xl"
                                transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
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

    return (
        <div className="relative" ref={containerRef}>
            {label && <label className="block text-[10px] font-black text-gray-300 uppercase tracking-widest mb-2">{label}</label>}
            
            <div className="relative group">
                <CalendarIcon size={14} className={`absolute left-4 top-1/2 -translate-y-1/2 transition-colors ${isOpen ? 'text-indigo-400' : 'text-gray-500'}`} />
                <button
                    type="button"
                    onClick={() => setIsOpen(!isOpen)}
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

            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                        className={`absolute z-[9999] w-80 bg-[#0a0a0c] border border-white/10 rounded-[24px] shadow-2xl overflow-hidden backdrop-blur-xl ${
                            label && label.toLowerCase().includes('end') ? 'bottom-full mb-4' : 'mt-2'
                        }`}
                    >
                        {renderHeader()}
                        {renderDays()}
                        {renderCells()}
                        
                        <div className="p-3 border-t border-white/5 flex justify-between gap-2">
                            <button 
                                type="button"
                                onClick={() => { onDateClick(startOfToday()); }}
                                className="flex-1 py-2 bg-white/5 hover:bg-white/10 text-[10px] font-black text-gray-400 hover:text-white uppercase tracking-widest rounded-xl transition-all"
                            >
                                Today
                            </button>
                            <button 
                                type="button"
                                onClick={() => setIsOpen(false)}
                                className="flex-1 py-2 bg-white/5 hover:bg-white/10 text-[10px] font-black text-gray-400 hover:text-white uppercase tracking-widest rounded-xl transition-all"
                            >
                                Close
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
