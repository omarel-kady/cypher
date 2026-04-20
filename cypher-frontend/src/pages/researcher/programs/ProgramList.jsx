import { useState, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { programsApi } from '../../../api';
import { PageHeader, EmptyState } from '../../../components/common';
import { PremiumShimmer } from '../../../components/PremiumUI';
import {
    Shield, Search, X, Globe, Code2, Smartphone, Wifi, Cloud, Bug, Zap,
    ArrowRight, Lock, ChevronLeft, ChevronRight, Tag
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

const PROGRAM_TYPE_ICONS = {
    WEB:     { icon: Globe,       color: 'text-sky-400',    bg: 'bg-sky-500/10',    border: 'border-sky-500/20'    },
    API:     { icon: Code2,       color: 'text-indigo-400', bg: 'bg-indigo-500/10', border: 'border-indigo-500/20' },
    MOBILE:  { icon: Smartphone,  color: 'text-violet-400', bg: 'bg-violet-500/10', border: 'border-violet-500/20' },
    NETWORK: { icon: Wifi,        color: 'text-amber-400',  bg: 'bg-amber-500/10',  border: 'border-amber-500/20'  },
    CLOUD:   { icon: Cloud,       color: 'text-cyan-400',   bg: 'bg-cyan-500/10',   border: 'border-cyan-500/20'   },
    OTHER:   { icon: Bug,         color: 'text-gray-400',   bg: 'bg-gray-500/10',   border: 'border-gray-500/20'   },
};

function ProgramCard({ prog }) {
    const typeInfo = PROGRAM_TYPE_ICONS[prog.program_type] || PROGRAM_TYPE_ICONS.OTHER;
    const TypeIcon = typeInfo.icon;
    const maxBounty = prog.max_bounty;
    const tags = prog.tags || [];

    return (
        <Link
            to={`/programs/${prog.program_id}`}
            className="group relative bg-[#0b0d14] border border-white/10 rounded-[28px] p-6 flex flex-col gap-4 overflow-hidden transition-all duration-300 hover:border-indigo-500/50 hover:shadow-2xl hover:shadow-indigo-500/10 hover:-translate-y-1"
        >
            {/* Ambient Base Glow (Always visible, expands on hover) */}
            <div className={`absolute -top-10 -right-10 w-48 h-48 ${typeInfo.bg} opacity-20 blur-[60px] pointer-events-none transition-all duration-500 group-hover:opacity-40 group-hover:scale-150`} />

            {/* Header */}
            <div className="flex items-start justify-between gap-4 relative z-10">
                <div className={`h-12 w-12 rounded-2xl flex items-center justify-center shrink-0 border ${typeInfo.bg} ${typeInfo.border} shadow-lg transition-transform group-hover:scale-110 duration-300`}>
                    <TypeIcon size={20} className={typeInfo.color} />
                </div>
                <div className="flex items-center gap-2">
                    {prog.visibility === 'PRIVATE' && (
                        <span className="flex items-center gap-1 text-[9px] font-black text-amber-300 bg-amber-500/20 border border-amber-500/30 px-2.5 py-1 rounded-full uppercase tracking-widest shadow-sm">
                            <Lock size={8} /> Private
                        </span>
                    )}
                    <span className="flex items-center gap-1 text-[9px] font-black text-emerald-300 bg-emerald-500/20 border border-emerald-500/30 px-2.5 py-1 rounded-full uppercase tracking-widest shadow-sm">
                        Active
                    </span>
                </div>
            </div>

            {/* Title & description */}
            <div className="flex-1 relative z-10 mt-2">
                <h3 className="font-black text-white text-lg sm:text-xl tracking-tight leading-snug group-hover:text-indigo-300 transition-colors line-clamp-2 mb-2 drop-shadow-sm">
                    {prog.title}
                </h3>
                <p className="text-sm text-gray-400 line-clamp-2 leading-relaxed font-medium">
                    {prog.description || 'No description provided.'}
                </p>

                {/* Tags */}
                {tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-4">
                        {tags.slice(0, 3).map((t, i) => (
                            <span key={i} className="flex items-center gap-1 bg-white/10 border border-white/20 text-gray-300 text-[9px] font-black uppercase tracking-wider px-2 py-1 rounded-lg">
                                <Tag size={8} />{t}
                            </span>
                        ))}
                        {tags.length > 3 && (
                            <span className="text-[9px] font-black text-gray-500 uppercase tracking-wider px-2 py-1">+{tags.length - 3}</span>
                        )}
                    </div>
                )}
            </div>

            {/* Footer */}
            <div className="pt-4 mt-2 border-t border-white/10 flex items-center justify-between relative z-10">
                <div className="flex items-center gap-1.5">
                    <Zap size={14} className="text-indigo-400 drop-shadow-md" />
                    <span className="text-sm font-black text-indigo-300">
                        {maxBounty ? `Up to $${Number(maxBounty).toLocaleString()}` : 'Bounty TBD'}
                    </span>
                </div>
                <div className="flex items-center gap-1 text-[10px] font-black text-gray-400 group-hover:text-indigo-400 uppercase tracking-widest transition-colors bg-white/5 px-3 py-1.5 rounded-full border border-white/10 group-hover:border-indigo-500/30">
                    View <ArrowRight size={10} className="group-hover:translate-x-1 transition-transform" />
                </div>
            </div>
        </Link>
    );
}

export default function ResearcherProgramList() {
    const [page, setPage] = useState(1);
    const [searchInput, setSearchInput] = useState('');
    const [search, setSearch] = useState('');
    const [minBounty, setMinBounty] = useState('');
    const [maxBounty, setMaxBounty] = useState('');

    const searchTimer = { current: null };
    const handleSearchChange = (val) => {
        setSearchInput(val);
        clearTimeout(searchTimer.current);
        searchTimer.current = setTimeout(() => { setSearch(val); setPage(1); }, 400);
    };

    const hasFilters = searchInput || minBounty || maxBounty;
    const clearFilters = () => {
        setSearchInput(''); setSearch('');
        setMinBounty(''); setMaxBounty('');
        setPage(1);
    };

    const { data, isLoading } = useQuery({
        queryKey: ['publicPrograms', page, search, minBounty, maxBounty],
        queryFn: async () => {
            const params = { page, page_size: 12 };
            if (search) params.search = search;
            if (minBounty) params.min_bounty = Number(minBounty);
            if (maxBounty) params.max_bounty = Number(maxBounty);
            const res = await programsApi.list(params);
            return res.data;
        },
        keepPreviousData: true,
    });

    const programs = data?.items || [];
    const totalPages = data?.pages || 1;

    return (
        <div className="pb-20 space-y-8 leading-none">
            <PageHeader
                title="Program Discovery"
                subtitle="Find active bug bounty programs and submit your application to start hunting."
            />

            {/* Filter Bar */}
            <div className="flex flex-col sm:flex-row gap-4 p-4 bg-white/[0.02] border border-white/5 rounded-[28px]">
                <div className="relative group flex-1">
                    <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-600 group-focus-within:text-indigo-400 transition-colors" size={16} />
                    <input
                        type="text"
                        placeholder="SEARCH PROGRAMS..."
                        value={searchInput}
                        onChange={e => handleSearchChange(e.target.value)}
                        className="w-full bg-black/50 border border-white/5 rounded-2xl pl-12 pr-5 py-3.5 text-[10px] font-black uppercase tracking-[0.2em] outline-none focus:border-indigo-500/40 transition-all placeholder-zinc-600 text-white"
                    />
                </div>
                <div className="relative group">
                    <span className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-600 text-sm font-bold">$</span>
                    <input
                        type="number"
                        placeholder="MIN BOUNTY"
                        value={minBounty}
                        onChange={e => { setMinBounty(e.target.value); setPage(1); }}
                        className="w-full sm:w-36 bg-black/50 border border-white/5 rounded-2xl pl-10 pr-5 py-3.5 text-[10px] font-black uppercase tracking-[0.2em] outline-none focus:border-indigo-500/40 transition-all placeholder-zinc-600 text-white"
                    />
                </div>
                <div className="relative group">
                    <span className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-600 text-sm font-bold">$</span>
                    <input
                        type="number"
                        placeholder="MAX BOUNTY"
                        value={maxBounty}
                        onChange={e => { setMaxBounty(e.target.value); setPage(1); }}
                        className="w-full sm:w-36 bg-black/50 border border-white/5 rounded-2xl pl-10 pr-5 py-3.5 text-[10px] font-black uppercase tracking-[0.2em] outline-none focus:border-indigo-500/40 transition-all placeholder-zinc-600 text-white"
                    />
                </div>
                {hasFilters && (
                    <button onClick={clearFilters}
                        className="flex items-center gap-2 bg-white/5 hover:bg-red-500/10 text-gray-500 hover:text-red-400 border border-white/8 rounded-2xl px-5 py-3.5 text-[10px] font-black uppercase tracking-widest transition-all">
                        <X size={13} /> CLEAR
                    </button>
                )}
            </div>

            {isLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {Array(6).fill(0).map((_, i) => (
                        <PremiumShimmer key={i} className="h-64 rounded-[28px]" />
                    ))}
                </div>
            ) : programs.length === 0 ? (
                <div className="bg-[#0b0d14] border border-white/8 rounded-[28px] p-16">
                    <EmptyState
                        icon={Shield}
                        title="NO PROGRAMS FOUND"
                        description={hasFilters
                            ? "No programs match your filters. Try adjusting them."
                            : "There are currently no active public programs available."}
                        action={hasFilters && (
                            <button onClick={clearFilters}
                                className="mt-6 px-10 py-4 bg-indigo-600 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all hover:bg-indigo-500">
                                CLEAR FILTERS
                            </button>
                        )}
                    />
                </div>
            ) : (
                <>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {programs.map((prog, i) => (
                            <motion.div
                                key={prog.program_id}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: i * 0.05 }}
                            >
                                <ProgramCard prog={prog} />
                            </motion.div>
                        ))}
                    </div>

                    {totalPages > 1 && (
                        <div className="flex justify-center items-center gap-4 pt-4">
                            <button
                                onClick={() => setPage(p => Math.max(1, p - 1))}
                                disabled={page === 1}
                                className="flex items-center gap-2 px-6 py-3 bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white border border-white/8 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all disabled:opacity-30"
                            >
                                <ChevronLeft size={14} /> PREV
                            </button>
                            <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest">
                                PAGE {page} / {totalPages}
                            </span>
                            <button
                                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                                disabled={page === totalPages}
                                className="flex items-center gap-2 px-6 py-3 bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white border border-white/8 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all disabled:opacity-30"
                            >
                                NEXT <ChevronRight size={14} />
                            </button>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
