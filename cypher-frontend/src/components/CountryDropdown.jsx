import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, Search, Check, MapPin } from 'lucide-react';

const COUNTRY_NAMES = [
    'Afghanistan','Albania','Algeria','Angola','Argentina','Armenia','Australia','Austria','Azerbaijan',
    'Bahrain','Bangladesh','Belarus','Belgium','Bolivia','Bosnia and Herzegovina','Brazil','Bulgaria',
    'Cambodia','Cameroon','Canada','Chile','China','Colombia','Congo','Costa Rica','Croatia','Cuba','Czech Republic',
    'Denmark','Dominican Republic','Ecuador','Egypt','El Salvador','Estonia','Ethiopia',
    'Finland','France','Georgia','Germany','Ghana','Greece','Guatemala','Honduras','Hungary',
    'India','Indonesia','Iran','Iraq','Ireland','Israel','Italy','Ivory Coast',
    'Jamaica','Japan','Jordan','Kazakhstan','Kenya','Kuwait','Kyrgyzstan',
    'Latvia','Lebanon','Libya','Lithuania','Luxembourg',
    'Malaysia','Mexico','Moldova','Morocco','Mozambique','Myanmar',
    'Nepal','Netherlands','New Zealand','Nicaragua','Nigeria','North Korea','Norway',
    'Oman','Pakistan','Panama','Paraguay','Peru','Philippines','Poland','Portugal',
    'Qatar','Romania','Russia','Rwanda','Saudi Arabia','Senegal','Serbia','Singapore',
    'Slovakia','Slovenia','Somalia','South Africa','South Korea','Spain','Sri Lanka','Sudan','Sweden','Switzerland','Syria',
    'Taiwan','Tajikistan','Tanzania','Thailand','Tunisia','Turkey','Turkmenistan',
    'Uganda','Ukraine','United Arab Emirates','United Kingdom','United States','Uruguay','Uzbekistan',
    'Venezuela','Vietnam','Yemen','Zambia','Zimbabwe',
];

export default function CountryDropdown({ value, onChange, className = '', placeholder = 'Select country...' }) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [coords, setCoords] = useState({ top: 0, left: 0, width: 0, openUp: false });
    const btnRef = useRef(null);
    const searchRef = useRef(null);

    const filtered = query.trim()
        ? COUNTRY_NAMES.filter(c => c.toLowerCase().includes(query.toLowerCase()))
        : COUNTRY_NAMES;

    const updateCoords = () => {
        if (!btnRef.current) return;
        const rect = btnRef.current.getBoundingClientRect();
        const spaceBelow = window.innerHeight - rect.bottom;
        const panelH = 300;
        const openUp = spaceBelow < panelH && rect.top > panelH;
        setCoords({
            top: openUp ? rect.top - panelH - 8 : rect.bottom + 8,
            left: rect.left,
            width: rect.width,
            openUp,
        });
    };

    const openDropdown = () => {
        updateCoords();
        setOpen(true);
    };

    useEffect(() => {
        if (open) {
            setTimeout(() => searchRef.current?.focus(), 50);
            window.addEventListener('scroll', updateCoords, true);
            window.addEventListener('resize', updateCoords);
        }
        return () => {
            window.removeEventListener('scroll', updateCoords, true);
            window.removeEventListener('resize', updateCoords);
        };
    }, [open]);

    useEffect(() => {
        if (!open) return;
        const close = (e) => {
            if (btnRef.current && !btnRef.current.contains(e.target)) {
                setOpen(false);
                setQuery('');
            }
        };
        document.addEventListener('mousedown', close);
        return () => document.removeEventListener('mousedown', close);
    }, [open]);

    const select = (country) => {
        onChange(country);
        setOpen(false);
        setQuery('');
    };

    const panel = (
        <AnimatePresence>
            {open && (
                <motion.div
                    initial={{ opacity: 0, y: coords.openUp ? 6 : -6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.97 }}
                    transition={{ duration: 0.15 }}
                    onMouseDown={e => e.stopPropagation()}
                    style={{
                        position: 'fixed',
                        top: coords.top,
                        left: coords.left,
                        width: coords.width,
                        zIndex: 9999,
                    }}
                    className="bg-[#0a0a0c] border border-white/10 rounded-[28px] shadow-[0_30px_90px_rgba(0,0,0,0.9)] overflow-hidden backdrop-blur-2xl"
                >
                    {/* Search */}
                    <div className="p-4 border-b border-white/5">
                        <div className="relative">
                            <Search size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-indigo-500/50 pointer-events-none" />
                            <input
                                ref={searchRef}
                                type="text"
                                value={query}
                                onChange={e => setQuery(e.target.value)}
                                placeholder="Search country..."
                                className="w-full bg-black/40 border border-white/5 rounded-2xl pl-11 pr-4 py-3.5 text-sm text-white placeholder:text-zinc-700 outline-none focus:border-indigo-500/50 transition-all font-semibold"
                            />
                        </div>
                    </div>

                    {/* List */}
                    <div className="max-h-64 overflow-y-auto py-2 custom-scrollbar">
                        {filtered.length === 0 ? (
                            <div className="px-4 py-6 text-center text-xs text-zinc-600">No countries found</div>
                        ) : (
                            filtered.map(country => (
                                <button
                                    key={country}
                                    type="button"
                                    onMouseDown={() => select(country)}
                                    className={`w-full flex items-center justify-between px-6 py-4 text-xs font-bold uppercase tracking-widest text-left transition-all mb-0.5 last:mb-0 ${
                                        value === country
                                            ? 'bg-indigo-600/20 text-indigo-400 border-l-2 border-indigo-500'
                                            : 'text-zinc-500 hover:bg-white/5 hover:text-white'
                                    }`}
                                >
                                    {country}
                                    {value === country && <Check size={14} className="text-indigo-400 shrink-0" />}
                                </button>
                            ))
                        )}
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );

    return (
        <div className={`relative ${className}`}>
            <button
                ref={btnRef}
                type="button"
                onClick={() => open ? (setOpen(false), setQuery('')) : openDropdown()}
                className="w-full flex items-center justify-between px-6 py-5 bg-black/60 border border-white/10 rounded-3xl text-sm font-semibold text-white hover:border-indigo-500/50 transition-all outline-none focus:ring-4 focus:ring-indigo-500/10"
            >
                <div className="flex items-center gap-3 min-w-0">
                    <MapPin size={15} className="text-indigo-500/60 shrink-0" />
                    <span className={`truncate ${value ? 'text-white' : 'text-zinc-600'}`}>
                        {value || placeholder}
                    </span>
                </div>
                <ChevronDown
                    size={15}
                    className={`text-zinc-600 shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
                />
            </button>

            {createPortal(panel, document.body)}
        </div>
    );
}
