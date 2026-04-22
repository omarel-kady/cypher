import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { programsApi } from '../../../api';
import { PageHeader, EmptyState } from '../../../components/common';
import { PremiumShimmer } from '../../../components/PremiumUI';
import {
    Shield, Search, X, Globe, Code2, Smartphone, Wifi, Cloud, Bug, Zap,
    ArrowRight, Lock, ChevronLeft, ChevronRight, Tag, Filter,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
    staggerContainer, staggerItem, fadeUp, fadeIn, scaleIn, viewportOnce,
} from '../../../utils/motionVariants';
import { ScrollReveal, FadeIn } from '../../../components/animation';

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
            className="group relative bg-[#0b0d14] border border-white/10 rounded-[24px] p-6 flex flex-col gap-4 overflow-hidden transition-all duration-300 hover:border-indigo-500/40 hover:shadow-2xl hover:shadow-indigo-500/8 hover:-translate-y-1"
        >
            {/* Ambient glow */}
            <div className={`absolute -top-10 -right-10 w-48 h-48 ${typeInfo.bg} opacity-20 blur-[60px] pointer-events-none transition-all duration-500 group-hover:opacity-35 group-hover:scale-125`} />

            {/* Header */}
            <div className="flex items-start justify-between gap-4 relative z-10">
                <div className={`h-11 w-11 rounded-xl flex items-center justify-center shrink-0 border ${typeInfo.bg} ${typeInfo.border} transition-transform group-hover:scale-110 duration-300`}>
                    <TypeIcon size={19} className={typeInfo.color} />
                </div>
                <div className="flex items-center gap-2">
                    {prog.visibility === 'PRIVATE' && (
                        <span className="flex items-center gap-1 text-[10px] font-semibold text-amber-300 bg-amber-500/15 border border-amber-500/25 px-2.5 py-1 rounded-full">
                            <Lock size={8} /> Private
                        </span>
                    )}
                    <span className="flex items-center gap-1 text-[10px] font-semibold text-emerald-300 bg-emerald-500/15 border border-emerald-500/25 px-2.5 py-1 rounded-full">
                        Active
                    </span>
                </div>
            </div>

            {/* Title & description */}
            <div className="flex-1 relative z-10">
                <h3 className="font-bold text-white text-base leading-snug group-hover:text-indigo-300 transition-colors line-clamp-2 mb-2">
                    {prog.title}
                </h3>
                <p className="text-sm text-gray-400 line-clamp-2 leading-relaxed">
                    {prog.description || 'No description provided.'}
                </p>

                {/* Tags */}
                {tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-3">
                        {tags.slice(0, 3).map((t, i) => (
                            <span key={i} className="flex items-center gap-1 bg-white/8 border border-white/12 text-gray-400 text-[10px] font-medium px-2 py-0.5 rounded-lg">
                                <Tag size={8} />{t}
                            </span>
                        ))}
                        {tags.length > 3 && (
                            <span className="text-[10px] text-gray-600 px-2 py-0.5">+{tags.length - 3}</span>
                        )}
                    </div>
                )}
            </div>

            {/* Footer */}
            <div className="pt-4 border-t border-white/8 flex items-center justify-between relative z-10">
                <div className="flex items-center gap-1.5">
                    <Zap size={13} className="text-indigo-400" />
                    <span className="text-sm font-semibold text-indigo-300">
                        {maxBounty ? `Up to $${Number(maxBounty).toLocaleString()}` : 'Bounty TBD'}
                    </span>
                </div>
                <span className="flex items-center gap-1 text-xs font-medium text-gray-500 group-hover:text-indigo-400 transition-colors">
                    View details <ArrowRight size={11} className="group-hover:translate-x-0.5 transition-transform" />
                </span>
            </div>
        </Link>
    );
}

export default function ResearcherProgramList() {
    const [page, setPage]           = useState(1);
    const [searchInput, setSearchInput] = useState('');
    const [search, setSearch]       = useState('');
    const [minBounty, setMinBounty] = useState('');
    const [maxBounty, setMaxBounty] = useState('');

    // Debounce search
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
            if (search)    params.search     = search;
            if (minBounty) params.min_bounty = Number(minBounty);
            if (maxBounty) params.max_bounty = Number(maxBounty);
            const res = await programsApi.list(params);
            return res.data;
        },
        keepPreviousData: true,
    });

    const programs   = data?.items || [];
    const totalPages = data?.pages || 1;

    return (
        <div className="pb-16 space-y-6">
            <motion.div
                variants={fadeUp}
                initial="hidden"
                animate="visible"
            >
                <PageHeader
                    title="Program Discovery"
                    subtitle="Find active bug bounty programs and submit your application to start hunting."
                />
            </motion.div>

            {/* ── Filter Bar ── */}
            <motion.div
                variants={fadeUp}
                initial="hidden"
                animate="visible"
                transition={{ delay: 0.08 }}
                className="flex flex-col sm:flex-row gap-3 p-4 rounded-2xl"
                style={{
                    background: 'rgba(255,255,255,0.02)',
                    border: '1px solid rgba(255,255,255,0.06)',
                }}
            >
                {/* Search */}
                <div className="relative flex-1">
                    <Search
                        size={15}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-600 pointer-events-none"
                    />
                    <input
                        type="text"
                        placeholder="Search programs..."
                        value={searchInput}
                        onChange={e => handleSearchChange(e.target.value)}
                        className="input w-full pl-10"
                    />
                </div>

                {/* Min bounty */}
                <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 text-sm pointer-events-none">$</span>
                    <input
                        type="number"
                        placeholder="Min bounty"
                        value={minBounty}
                        onChange={e => { setMinBounty(e.target.value); setPage(1); }}
                        className="input w-full sm:w-36 pl-8"
                    />
                </div>

                {/* Max bounty */}
                <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 text-sm pointer-events-none">$</span>
                    <input
                        type="number"
                        placeholder="Max bounty"
                        value={maxBounty}
                        onChange={e => { setMaxBounty(e.target.value); setPage(1); }}
                        className="input w-full sm:w-36 pl-8"
                    />
                </div>

                {/* Filter indicator */}
                {hasFilters ? (
                    <button
                        onClick={clearFilters}
                        className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-red-400 hover:text-red-300 border border-red-500/20 hover:border-red-500/40 bg-red-500/5 hover:bg-red-500/10 transition-all"
                    >
                        <X size={14} /> Clear
                    </button>
                ) : (
                    <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm text-gray-600 border border-white/5">
                        <Filter size={14} /> Filters
                    </div>
                )}
            </motion.div>

            {/* ── Content ── */}
            {isLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {Array(6).fill(0).map((_, i) => (
                        <PremiumShimmer key={i} className="h-60 rounded-[24px]" />
                    ))}
                </div>
            ) : programs.length === 0 ? (
                <motion.div
                    variants={scaleIn}
                    initial="hidden"
                    animate="visible"
                    className="rounded-2xl p-16"
                    style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)' }}
                >
                    <EmptyState
                        icon={Shield}
                        title="No programs found"
                        description={hasFilters
                            ? 'No programs match your current filters. Try adjusting them.'
                            : 'There are no active public programs available right now.'}
                        action={hasFilters && (
                            <button
                                onClick={clearFilters}
                                className="mt-5 btn btn-primary"
                            >
                                Clear filters
                            </button>
                        )}
                    />
                </motion.div>
            ) : (
                <>
                    {/* Results count */}
                    <motion.p
                        variants={fadeIn}
                        initial="hidden"
                        animate="visible"
                        className="text-xs text-gray-500 font-medium"
                    >
                        {programs.length} program{programs.length !== 1 ? 's' : ''} found
                        {hasFilters && ' · filtered'}
                    </motion.p>

                    {/* Cards grid with scroll-driven reveals */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                        {programs.map((prog, i) => (
                            <ScrollReveal
                                key={prog.program_id}
                                direction="up"
                                delay={i < 6 ? i * 0.06 : 0}
                                distance={40}
                                duration={0.6}
                                once={false}
                            >
                                <ProgramCard prog={prog} />
                            </ScrollReveal>
                        ))}
                    </div>

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <motion.div
                            variants={fadeUp}
                            initial="hidden"
                            whileInView="visible"
                            viewport={viewportOnce}
                            className="flex justify-center items-center gap-3 pt-2"
                        >
                            <button
                                onClick={() => setPage(p => Math.max(1, p - 1))}
                                disabled={page === 1}
                                className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-gray-400 hover:text-white border border-white/8 hover:border-white/15 bg-white/3 hover:bg-white/6 transition-all disabled:opacity-30"
                            >
                                <ChevronLeft size={14} /> Previous
                            </button>
                            <span className="text-sm text-gray-500 font-medium px-2">
                                Page {page} of {totalPages}
                            </span>
                            <button
                                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                                disabled={page === totalPages}
                                className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-gray-400 hover:text-white border border-white/8 hover:border-white/15 bg-white/3 hover:bg-white/6 transition-all disabled:opacity-30"
                            >
                                Next <ChevronRight size={14} />
                            </button>
                        </motion.div>
                    )}
                </>
            )}
        </div>
    );
}
