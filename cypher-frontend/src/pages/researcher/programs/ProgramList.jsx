import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { programsApi } from '../../../api';
import { PageHeader, EmptyState, StatusBadge } from '../../../components/common';
import { PremiumStatBox, PremiumShimmer } from '../../../components/PremiumUI';
import {
    Activity, ArrowRight, Bug, CheckCircle2, ChevronLeft, ChevronRight,
    Cloud, Code2, Filter, Globe, Lock, Search, Shield, Smartphone, Tag,
    Unlock, Wifi, X, Zap,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ScrollReveal, StaggerChildren } from '../../../components/animation';

const PROGRAM_TYPE_ICONS = {
    WEB:     { icon: Globe,      color: 'text-sky-400',    bg: 'bg-sky-500/10',    border: 'border-sky-500/20' },
    API:     { icon: Code2,      color: 'text-indigo-400', bg: 'bg-indigo-500/10', border: 'border-indigo-500/20' },
    MOBILE:  { icon: Smartphone, color: 'text-violet-400', bg: 'bg-violet-500/10', border: 'border-violet-500/20' },
    NETWORK: { icon: Wifi,       color: 'text-amber-400',  bg: 'bg-amber-500/10',  border: 'border-amber-500/20' },
    CLOUD:   { icon: Cloud,      color: 'text-cyan-400',   bg: 'bg-cyan-500/10',   border: 'border-cyan-500/20' },
    OTHER:   { icon: Bug,        color: 'text-zinc-400',   bg: 'bg-zinc-500/10',   border: 'border-white/10' },
};

const FILTER_TABS = [
    { label: 'All Programs', value: 'ALL' },
    { label: 'Public', value: 'PUBLIC' },
    { label: 'Invite Only', value: 'PRIVATE' },
];

function ProgramAccessPill({ visibility }) {
    const isPrivate = visibility === 'PRIVATE';
    return (
        <div className={`flex items-center gap-2 px-3 py-1 rounded-full border text-[8px] font-black uppercase tracking-widest ${isPrivate ? 'text-amber-400 bg-amber-500/10 border-amber-500/20' : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'}`}>
            {isPrivate ? <Lock size={10} /> : <Unlock size={10} />}
            {isPrivate ? 'Invite Only' : 'Open Apply'}
        </div>
    );
}

function ProgramCard({ prog }) {
    const navigate = useNavigate();
    const typeInfo = PROGRAM_TYPE_ICONS[prog.program_type] || PROGRAM_TYPE_ICONS.OTHER;
    const TypeIcon = typeInfo.icon;
    const tags = prog.tags || [];
    const maxBounty = prog.max_bounty ? Number(prog.max_bounty) : null;

    return (
        <motion.div
            whileHover={{ y: -3, scale: 1.01 }}
            onClick={() => navigate(`/programs/${prog.program_id}`)}
            className="group relative bg-[#111214] border border-white/5 p-6 rounded-[32px] overflow-hidden transition-all hover:border-indigo-500/30 hover:shadow-[0_15px_40px_rgba(0,0,0,0.5)] flex flex-col h-full cursor-pointer"
        >
            <div className="absolute top-0 right-0 w-28 h-28 bg-indigo-500/5 blur-[44px] group-hover:bg-indigo-500/10 transition-all pointer-events-none" />

            <div className="flex justify-between items-start mb-6 relative z-10">
                <div className={`w-12 h-12 rounded-[20px] flex items-center justify-center border shadow-lg ${typeInfo.bg} ${typeInfo.border}`}>
                    <TypeIcon size={20} className={typeInfo.color} />
                </div>
                <div className="flex flex-col gap-2 items-end">
                    <StatusBadge status={prog.status || 'PUBLISHED'} />
                    <ProgramAccessPill visibility={prog.visibility} />
                </div>
            </div>

            <div className="relative z-10 mb-5 min-w-0">
                <h3 className="text-lg font-black text-white tracking-tighter uppercase group-hover:text-indigo-400 transition-colors leading-tight mb-2 line-clamp-2">
                    {prog.title}
                </h3>
                <p className="text-[11px] text-zinc-500 font-bold leading-relaxed line-clamp-2">
                    {prog.description || 'No program description provided.'}
                </p>
            </div>

            <div className="relative z-10 mb-6 min-h-[58px]">
                {tags.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                        {tags.slice(0, 5).map((tag) => (
                            <span key={tag} className="flex items-center gap-1 bg-white/5 border border-white/10 text-zinc-400 text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded-lg">
                                <Tag size={8} /> {tag}
                            </span>
                        ))}
                        {tags.length > 5 && <span className="text-[9px] font-black text-zinc-600 px-2 py-1">+{tags.length - 5}</span>}
                    </div>
                ) : (
                    <div className="flex items-center gap-2 text-[9px] font-black text-zinc-700 uppercase tracking-widest pt-1">
                        <Tag size={10} /> No organization tags
                    </div>
                )}
            </div>

            <div className="space-y-3 relative z-10 mb-6">
                <div className="flex justify-between items-center py-3 border-b border-white/5 gap-3">
                    <span className="text-[9px] font-black text-zinc-400 uppercase tracking-widest flex items-center gap-2"><Zap size={12} /> Max Bounty</span>
                    <span className="text-[9px] font-black text-indigo-300 uppercase font-mono">{maxBounty ? `$${maxBounty.toLocaleString()}` : 'TBD'}</span>
                </div>
                <div className="flex justify-between items-center py-3 border-b border-white/5 gap-3">
                    <span className="text-[9px] font-black text-zinc-400 uppercase tracking-widest flex items-center gap-2"><Activity size={12} /> Program Type</span>
                    <span className="text-[9px] font-black text-zinc-300 uppercase">{prog.program_type || 'OTHER'}</span>
                </div>
            </div>

            <div className="mt-auto relative z-10">
                <button className="w-full py-3.5 rounded-2xl bg-white/5 hover:bg-indigo-600 border border-white/5 hover:border-indigo-500 text-[9px] font-black uppercase tracking-widest text-zinc-400 hover:text-white transition-all flex items-center justify-center gap-3">
                    View Program <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                </button>
            </div>
        </motion.div>
    );
}

export default function ResearcherProgramList() {
    const [page, setPage] = useState(1);
    const [searchInput, setSearchInput] = useState('');
    const [search, setSearch] = useState('');
    const [minBounty, setMinBounty] = useState('');
    const [maxBounty, setMaxBounty] = useState('');
    const [visibilityFilter, setVisibilityFilter] = useState('ALL');

    useEffect(() => {
        const timer = setTimeout(() => {
            setSearch(searchInput.trim());
            setPage(1);
        }, 350);
        return () => clearTimeout(timer);
    }, [searchInput]);

    const hasFilters = searchInput || minBounty || maxBounty || visibilityFilter !== 'ALL';
    const clearFilters = () => {
        setSearchInput('');
        setSearch('');
        setMinBounty('');
        setMaxBounty('');
        setVisibilityFilter('ALL');
        setPage(1);
    };

    const { data, isLoading } = useQuery({
        queryKey: ['publicPrograms', page, search, minBounty, maxBounty, visibilityFilter],
        queryFn: async () => {
            const params = { page, page_size: 12 };
            if (search) params.search = search;
            if (minBounty) params.min_bounty = Number(minBounty);
            if (maxBounty) params.max_bounty = Number(maxBounty);
            if (visibilityFilter !== 'ALL') params.visibility = visibilityFilter;
            const res = await programsApi.list(params);
            return res.data;
        },
        keepPreviousData: true,
    });

    const programs = data?.items || [];
    const totalPages = data?.pages || 1;
    const publicCount = useMemo(() => programs.filter(p => p.visibility === 'PUBLIC').length, [programs]);
    const privateCount = useMemo(() => programs.filter(p => p.visibility === 'PRIVATE').length, [programs]);
    const taggedCount = useMemo(() => programs.filter(p => (p.tags || []).length > 0).length, [programs]);

    if (isLoading) {
        return (
            <div className="space-y-10">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    {Array(4).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-32 rounded-3xl" />)}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {Array(8).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-80 rounded-[32px]" />)}
                </div>
            </div>
        );
    }

    return (
        <div className="pb-20 space-y-10 leading-none">
            <ScrollReveal once={false} delay={0.05} distance={20}>
                <PageHeader title="Program Discovery" subtitle="Find active programs, inspect organization tags, and apply where your access is unlocked." />
            </ScrollReveal>

            <ScrollReveal once={false} delay={0.1} distance={20}>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <PremiumStatBox title="Visible Programs" value={data?.total ?? programs.length} icon={Shield} color="indigo" trend="DISCOVERY" />
                    <PremiumStatBox title="Open Apply" value={publicCount} icon={Unlock} color="emerald" trend="PUBLIC" />
                    <PremiumStatBox title="Invite Only" value={privateCount} icon={Lock} color="amber" trend="LOCKED" />
                    <PremiumStatBox title="Tagged" value={taggedCount} icon={Tag} color="blue" trend="ORG META" />
                </div>
            </ScrollReveal>

            <div className="flex flex-col xl:flex-row justify-between items-stretch xl:items-center gap-5">
                <div className="flex gap-2 p-2 bg-black/40 border border-white/5 rounded-[24px] w-fit max-w-full overflow-x-auto no-scrollbar">
                    {FILTER_TABS.map(tab => (
                        <button
                            key={tab.value}
                            onClick={() => { setVisibilityFilter(tab.value); setPage(1); }}
                            className={`flex items-center gap-3 px-6 py-3.5 rounded-full text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap ${visibilityFilter === tab.value ? 'bg-indigo-600 text-white shadow-xl shadow-indigo-600/20' : 'text-zinc-400 hover:text-white'}`}
                        >
                            {tab.value === 'PRIVATE' ? <Lock size={13} /> : tab.value === 'PUBLIC' ? <Unlock size={13} /> : <CheckCircle2 size={13} />}
                            {tab.label}
                        </button>
                    ))}
                </div>

                <div className="flex flex-col sm:flex-row gap-3 w-full xl:w-auto">
                    <div className="relative group flex-1 xl:w-80">
                        <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-zinc-500 group-focus-within:text-indigo-400 transition-colors" size={18} />
                        <input
                            type="text"
                            placeholder="SEARCH PROGRAMS OR TAGS..."
                            value={searchInput}
                            onChange={(e) => setSearchInput(e.target.value)}
                            className="bg-black/60 border border-white/5 rounded-2xl pl-14 pr-8 py-4 text-[10px] font-black uppercase tracking-[0.2em] outline-none focus:border-indigo-500/50 transition-all w-full placeholder-zinc-500 text-white shadow-2xl"
                        />
                    </div>
                    <input type="number" placeholder="MIN $" value={minBounty} onChange={e => { setMinBounty(e.target.value); setPage(1); }} className="bg-black/60 border border-white/5 rounded-2xl px-5 py-4 text-[10px] font-black uppercase tracking-[0.2em] outline-none focus:border-indigo-500/50 transition-all w-full sm:w-32 placeholder-zinc-500 text-white" />
                    <input type="number" placeholder="MAX $" value={maxBounty} onChange={e => { setMaxBounty(e.target.value); setPage(1); }} className="bg-black/60 border border-white/5 rounded-2xl px-5 py-4 text-[10px] font-black uppercase tracking-[0.2em] outline-none focus:border-indigo-500/50 transition-all w-full sm:w-32 placeholder-zinc-500 text-white" />
                    {hasFilters ? (
                        <button onClick={clearFilters} className="flex items-center justify-center gap-2 px-5 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest text-red-400 border border-red-500/20 bg-red-500/5 hover:bg-red-500/10 transition-all">
                            <X size={14} /> Clear
                        </button>
                    ) : (
                        <div className="hidden sm:flex items-center gap-2 px-5 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest text-zinc-600 border border-white/5">
                            <Filter size={14} /> Filters
                        </div>
                    )}
                </div>
            </div>

            {programs.length === 0 ? (
                <div className="rounded-[32px] p-16 bg-white/[0.02] border border-white/5">
                    <EmptyState
                        icon={Shield}
                        title="No programs found"
                        description={hasFilters ? 'No programs match your current filters.' : 'There are no visible programs right now.'}
                        action={hasFilters && <button onClick={clearFilters} className="mt-5 btn btn-primary">Clear filters</button>}
                    />
                </div>
            ) : (
                <>
                    <div className="flex items-center justify-between border-t border-white/5 pt-5">
                        <p className="text-[10px] text-zinc-500 font-black uppercase tracking-widest">
                            {programs.length} program{programs.length !== 1 ? 's' : ''} loaded{hasFilters ? ' - filtered' : ''}
                        </p>
                    </div>

                    <StaggerChildren className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                        {programs.map((prog) => (
                            <StaggerChildren.Item key={prog.program_id} className="h-full">
                                <ProgramCard prog={prog} />
                            </StaggerChildren.Item>
                        ))}
                    </StaggerChildren>

                    {totalPages > 1 && (
                        <div className="flex items-center justify-center gap-8 pt-10 border-t border-white/5">
                            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="p-4 bg-white/5 hover:bg-white/10 disabled:opacity-20 rounded-xl border border-white/10 transition-all"><ChevronLeft size={20} className="text-white" /></button>
                            <div className="text-[11px] font-black text-gray-500 uppercase tracking-[0.3em]">Page {page} of {totalPages}</div>
                            <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="p-4 bg-white/5 hover:bg-white/10 disabled:opacity-20 rounded-xl border border-white/10 transition-all"><ChevronRight size={20} className="text-white" /></button>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
