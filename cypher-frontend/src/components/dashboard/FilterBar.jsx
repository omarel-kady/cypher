import { useState, useRef, useEffect, memo } from 'react';
import { Search, X, ChevronDown, Calendar, Building2, User } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const PERIODS = [
  { value: 7, label: 'Last 7 Days' },
  { value: 30, label: 'Last 30 Days' },
  { value: 90, label: 'Last 90 Days' },
  { value: 365, label: 'Full Year' },
];

function SearchableDropdown({ label, icon: Icon, options, value, onChange, placeholder }) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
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

  const selected = options.find((o) => o.value === value);
  const filtered = search.trim()
    ? options.filter((o) => o.label.toLowerCase().includes(search.toLowerCase()))
    : options;

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-4 py-2.5 bg-[#1a1b1e] border border-white/5 rounded-xl text-xs font-semibold text-white hover:bg-[#25262b] transition-all uppercase tracking-widest min-w-[180px]"
      >
        {Icon && <Icon size={14} className="text-indigo-400 shrink-0" />}
        <span className="truncate">{selected ? selected.label : placeholder}</span>
        <ChevronDown size={14} className={`text-gray-500 ml-auto shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.15 }}
            className="absolute z-[100] left-0 mt-2 w-72 bg-[#0f1011]/98 backdrop-blur-2xl border border-white/10 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.8)] overflow-hidden"
          >
            <div className="p-3 border-b border-white/5">
              <div className="flex items-center gap-2 px-3 py-2 bg-white/5 rounded-xl">
                <Search size={14} className="text-gray-500" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search..."
                  className="bg-transparent text-xs text-white placeholder-gray-600 outline-none w-full"
                  autoFocus
                />
              </div>
            </div>
            <div className="max-h-60 overflow-y-auto p-2 custom-scrollbar">
              <button
                onClick={() => { onChange(''); setIsOpen(false); setSearch(''); }}
                className={`w-full text-left px-4 py-3 rounded-xl text-xs font-semibold uppercase tracking-widest transition-all mb-1 ${!value ? 'bg-indigo-600/20 text-indigo-400 border border-indigo-500/30' : 'text-gray-500 hover:bg-white/5 hover:text-white'}`}
              >
                All {label}s
              </button>
              {filtered.map((option) => (
                <button
                  key={option.value}
                  onClick={() => { onChange(option.value); setIsOpen(false); setSearch(''); }}
                  className={`w-full text-left px-4 py-3 rounded-xl text-xs font-medium transition-all mb-1 last:mb-0 ${
                    value === option.value
                      ? 'bg-indigo-600/20 text-indigo-400 border border-indigo-500/30'
                      : 'text-gray-400 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  {option.label}
                </button>
              ))}
              {filtered.length === 0 && (
                <div className="px-4 py-3 text-xs text-gray-600">No results found</div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function FilterBar({ period, onPeriodChange, orgId, onOrgChange, researcherId, onResearcherChange, organizations, researchers, onClear }) {
  const hasFilters = orgId || researcherId;

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-wrap items-center gap-3 mb-8 bg-[#111214]/80 backdrop-blur-xl border border-white/5 p-2 rounded-2xl sticky top-2 z-50"
    >
      <div className="flex items-center gap-2 px-3 py-2">
        <Calendar size={14} className="text-indigo-400" />
        <div className="flex items-center gap-1">
          {PERIODS.map((p) => (
            <button
              key={p.value}
              onClick={() => onPeriodChange(p.value)}
              className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all ${
                period === p.value
                  ? 'bg-indigo-600/20 text-indigo-400 border border-indigo-500/30'
                  : 'text-gray-500 hover:bg-white/5 hover:text-white'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="w-px h-6 bg-white/5 hidden sm:block" />

      <SearchableDropdown
        label="Organization"
        icon={Building2}
        placeholder="All Organizations"
        options={organizations}
        value={orgId}
        onChange={onOrgChange}
      />

      <SearchableDropdown
        label="Researcher"
        icon={User}
        placeholder="All Researchers"
        options={researchers}
        value={researcherId}
        onChange={onResearcherChange}
      />

      {hasFilters && (
        <motion.button
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          onClick={onClear}
          className="flex items-center gap-1.5 px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-xl hover:bg-rose-500/20 transition-all ml-auto"
        >
          <X size={12} />
          Clear Filters
        </motion.button>
      )}
    </motion.div>
  );
}

export default memo(FilterBar);
