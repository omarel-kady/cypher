import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { programsApi } from '../../../api';
import { EmptyState, StatusBadge } from '../../../components/common';
import { PremiumShimmer } from '../../../components/PremiumUI';
import {
    Activity, ArrowRight, Bug, CheckCircle2, ChevronLeft, ChevronRight,
    Cloud, Code2, Filter, Globe, Lock, Search, Shield, Smartphone, Tag,
    TrendingUp, Unlock, Wifi, X, Zap,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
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
        <div className={`flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-semibold uppercase tracking-widest ${isPrivate ? 'text-amber-400 bg-amber-500/10 border-amber-500/20' : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'}`}>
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
    const isPrivate = prog.visibility === 'PRIVATE';

    return (
        <div
            onClick={() => navigate(`/programs/${prog.program_id}`)}
            className="group relative flex h-full cursor-pointer flex-col overflow-hidden rounded-[32px] border border-white/8 bg-[#111214] p-6 transition-all duration-200 hover:-translate-y-1 hover:scale-[1.01] hover:border-indigo-500/30 hover:shadow-[0_15px_40px_rgba(0,0,0,0.5)]"
        >
            <div className="absolute top-0 right-0 w-28 h-28 bg-indigo-500/5 blur-[44px] group-hover:bg-indigo-500/10 transition-all pointer-events-none" />

            <div className="relative z-10 mb-6 flex items-start justify-between">
                <div className={`w-12 h-12 rounded-[20px] flex items-center justify-center border shadow-lg ${typeInfo.bg} ${typeInfo.border}`}>
                    <TypeIcon size={20} className={typeInfo.color} />
                </div>
                <div className="flex flex-col gap-2 items-end">
                    <StatusBadge status={prog.status || 'PUBLISHED'} />
                    <ProgramAccessPill visibility={prog.visibility} />
                </div>
            </div>

            <div className="relative z-10 mb-5 min-w-0">
                <div className="mb-3 flex flex-wrap gap-2">
                    <span className={`rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-widest ${typeInfo.bg} ${typeInfo.border} ${typeInfo.color}`}>
                        {prog.program_type || 'OTHER'}
                    </span>
                    <span className={`rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-widest ${isPrivate ? 'border-amber-500/20 bg-amber-500/10 text-amber-300' : 'border-emerald-500/20 bg-emerald-500/10 text-emerald-300'}`}>
                        {isPrivate ? 'Invitation required' : 'Open for applications'}
                    </span>
                </div>

                <h3 className="mb-2 line-clamp-2 text-lg font-semibold uppercase leading-tight tracking-tighter text-white transition-colors group-hover:text-indigo-400">
                    {prog.title}
                </h3>
                <p className="line-clamp-3 text-xs font-bold leading-relaxed text-zinc-500">
                    {prog.description || 'No program description provided.'}
                </p>
            </div>

            <div className="relative z-10 mb-6 rounded-[24px] border border-white/6 bg-black/20 p-4">
                <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-zinc-400">
                    <Tag size={10} />
                    Organization Tags
                </div>
                {tags.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                        {tags.slice(0, 5).map((tag) => (
                            <span key={tag} className="flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-xs font-semibold uppercase tracking-widest text-zinc-300">
                                <Tag size={8} /> {tag}
                            </span>
                        ))}
                        {tags.length > 5 && <span className="px-2 py-1 text-xs font-semibold text-zinc-600">+{tags.length - 5}</span>}
                    </div>
                ) : (
                    <div className="flex items-center gap-2 pt-1 text-xs font-semibold uppercase tracking-widest text-zinc-700">
                        <Tag size={10} /> No tags added by organization
                    </div>
                )}
            </div>

            <div className="relative z-10 mb-6 space-y-3">
                <div className="flex items-center justify-between gap-3 border-b border-white/5 py-3">
                    <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-zinc-400"><Zap size={12} /> Max Bounty</span>
                    <span className="font-mono text-xs font-semibold uppercase text-indigo-300">{maxBounty ? `$${maxBounty.toLocaleString()}` : 'TBD'}</span>
                </div>
                <div className="flex items-center justify-between gap-3 border-b border-white/5 py-3">
                    <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-zinc-400"><Activity size={12} /> Access</span>
                    <span className={`text-xs font-semibold uppercase ${isPrivate ? 'text-amber-300' : 'text-emerald-300'}`}>
                        {isPrivate ? 'Requires invitation' : 'Apply now'}
                    </span>
                </div>
            </div>

            <div className="mt-auto relative z-10">
                <button className="flex w-full items-center justify-center gap-3 rounded-2xl border border-white/5 bg-white/5 py-3.5 text-xs font-semibold uppercase tracking-widest text-zinc-400 transition-all hover:border-indigo-500 hover:bg-indigo-600 hover:text-white">
                    Review & Apply <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
                </button>
            </div>
        </div>
    );
}

export default function ResearcherProgramList() {
    const [page, setPage] = useState(1);
    const [searchInput, setSearchInput] = useState('');
    const [search, setSearch] = useState('');
    const [minBounty, setMinBounty] = useState('');
    const [maxBounty, setMaxBounty] = useState('');
    const [visibilityFilter, setVisibilityFilter] = useState('ALL');
    const isSearchMode = Boolean(search);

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
            const baseParams = {};
            if (search) baseParams.search = search;
            if (minBounty) baseParams.min_bounty = Number(minBounty);
            if (maxBounty) baseParams.max_bounty = Number(maxBounty);
            if (visibilityFilter !== 'ALL') baseParams.visibility = visibilityFilter;

            if (!isSearchMode) {
                const res = await programsApi.list({ ...baseParams, page, page_size: 12 });
                return res.data;
            }

            const firstRes = await programsApi.list({ ...baseParams, page: 1, page_size: 100 });
            const firstData = firstRes.data;

            if ((firstData.pages || 1) <= 1) {
                return firstData;
            }

            const pageRequests = [];
            for (let currentPage = 2; currentPage <= firstData.pages; currentPage += 1) {
                pageRequests.push(programsApi.list({ ...baseParams, page: currentPage, page_size: 100 }));
            }

            const extraResponses = await Promise.all(pageRequests);
            return {
                ...firstData,
                items: [
                    ...(firstData.items || []),
                    ...extraResponses.flatMap((response) => response.data?.items || []),
                ],
                page: 1,
                page_size: Math.max(firstData.total || 0, (firstData.items || []).length),
                pages: 1,
            };
        },
        keepPreviousData: true,
    });

    const programs = data?.items || [];
    const totalPages = data?.pages || 1;
    if (isLoading) {
        return (
            <div className="space-y-10">
                <PremiumShimmer className="h-56 rounded-[32px]" />
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {Array(8).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-80 rounded-[32px]" />)}
                </div>
            </div>
        );
    }

    return (
        <div className="pb-20 space-y-10 leading-none">
            <ScrollReveal once={false} delay={0.05} distance={20}>
                <div className="relative overflow-hidden rounded-[48px] border border-white/5 bg-[#0d0e10]">
                    <div className="absolute right-0 top-0 h-[520px] w-[520px] rounded-full bg-indigo-600/5 blur-[120px]" />
                    <div className="absolute bottom-0 left-0 h-[320px] w-[320px] rounded-full bg-purple-600/5 blur-[100px]" />
                    <div className="absolute inset-y-0 right-[20%] w-px bg-gradient-to-b from-transparent via-white/5 to-transparent hidden xl:block" />

                    <div className="relative p-8 md:p-12">
                        <div className="flex flex-col gap-10 xl:flex-row xl:items-stretch xl:justify-between">
                            <div className="max-w-3xl space-y-8">
                                <div className="space-y-4">
                                    <div className="flex flex-wrap items-center gap-3">
                                        <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-semibold uppercase tracking-widest italic text-indigo-400">
                                            <Activity size={12} className="animate-pulse" />
                                            Application Grid Active
                                        </div>
                                        <div className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-emerald-400">
                                            Researcher Mode
                                        </div>
                                    </div>

                                    <h1 className="text-4xl font-semibold uppercase italic leading-none tracking-tighter text-white sm:text-5xl lg:text-6xl">
                                        Apply To
                                        <br />
                                        <span className="inline-block bg-gradient-to-r from-indigo-500 via-purple-400 to-indigo-500 bg-clip-text pr-4 pb-2 text-transparent">
                                            Security Programs
                                        </span>
                                    </h1>

                                    <p className="max-w-xl text-sm font-medium italic leading-relaxed text-gray-500 sm:text-[15px]">
                                        Browse active programs, inspect organization tags, and move straight into the programs that fit your testing profile.
                                    </p>
                                </div>

                                <div className="flex flex-wrap items-center gap-8 pt-2">
                                    <div className="space-y-1">
                                        <div className="text-xs font-semibold uppercase tracking-widest text-zinc-600">Open catalog</div>
                                        <div className="text-sm font-semibold italic text-white">{data?.total ?? programs.length} Programs Available</div>
                                    </div>
                                    <div className="h-8 w-px bg-white/5" />
                                    <div className="space-y-1">
                                        <div className="text-xs font-semibold uppercase tracking-widest text-zinc-600">Search signal</div>
                                        <div className="text-sm font-semibold italic uppercase tracking-tight text-white">{isSearchMode ? 'Full result scan enabled' : 'Browse by access and bounty'}</div>
                                    </div>
                                    <div className="h-8 w-px bg-white/5 hidden sm:block" />
                                    <div className="space-y-1 hidden sm:block">
                                        <div className="text-xs font-semibold uppercase tracking-widest text-zinc-600">Flow</div>
                                        <div className="text-sm font-semibold italic uppercase tracking-tight text-white">Review Tags / Open Program / Apply</div>
                                    </div>
                                </div>
                            </div>

                            <div className="flex flex-col justify-between gap-6 xl:w-80 xl:items-end">
                                <div className="w-full rounded-3xl border border-white/5 bg-white/[0.02] p-6 backdrop-blur-md">
                                    <div className="mb-4 flex items-center justify-between">
                                        <div className="text-xs font-semibold uppercase tracking-widest italic text-indigo-400">Program Signature</div>
                                        <TrendingUp size={14} className="text-indigo-400" />
                                    </div>
                                    <div className="mb-4 text-5xl font-semibold italic tracking-tighter text-white">
                                        {String(data?.total ?? programs.length).padStart(2, '0')}
                                    </div>
                                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/5">
                                        <div
                                            className="h-full bg-gradient-to-r from-indigo-600 to-purple-600 shadow-[0_0_10px_rgba(94,106,210,0.3)] transition-all duration-1000"
                                            style={{ width: `${Math.min(100, ((data?.total ?? programs.length) / 20) * 100)}%` }}
                                        />
                                    </div>
                                    <div className="mt-3 text-xs font-semibold uppercase tracking-widest text-zinc-500">
                                        {isSearchMode ? 'Search mode active' : 'Application route prepared'}
                                    </div>
                                </div>

                                <div className="flex w-full flex-col gap-3">
                                    <div className="flex w-full items-center justify-center gap-3 rounded-2xl bg-white px-8 py-4 text-xs font-semibold uppercase tracking-widest text-black shadow-xl shadow-white/5 transition-all">
                                        <Shield size={15} /> Inspect Programs
                                    </div>
                                    <div className="flex w-full items-center justify-center gap-3 rounded-2xl border border-white/5 bg-white/5 px-8 py-4 text-xs font-semibold uppercase tracking-widest text-gray-400 transition-all">
                                        <Tag size={14} /> Organization Tags Visible
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </ScrollReveal>

            <div className="rounded-[36px] border border-white/5 bg-[#0d0e10] p-4 sm:p-5">
                <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
                <div className="flex gap-2 overflow-x-auto rounded-[24px] border border-white/5 bg-black/40 p-2 no-scrollbar w-fit max-w-full">
                    {FILTER_TABS.map(tab => (
                        <button
                            key={tab.value}
                            onClick={() => { setVisibilityFilter(tab.value); setPage(1); }}
                            className={`flex items-center gap-3 rounded-full px-6 py-3.5 text-xs font-semibold uppercase tracking-widest transition-all whitespace-nowrap ${visibilityFilter === tab.value ? 'bg-indigo-600 text-white shadow-xl shadow-indigo-600/20' : 'text-zinc-400 hover:bg-white/5 hover:text-white'}`}
                        >
                            {tab.value === 'PRIVATE' ? <Lock size={13} /> : tab.value === 'PUBLIC' ? <Unlock size={13} /> : <CheckCircle2 size={13} />}
                            {tab.label}
                        </button>
                    ))}
                </div>

                <div className="flex w-full flex-col gap-3 sm:flex-row xl:w-auto">
                    <div className="relative group flex-1 xl:w-[360px]">
                        <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-zinc-500 transition-colors group-focus-within:text-indigo-400" size={18} />
                        <input
                            type="text"
                            placeholder="SEARCH PROGRAMS OR TAGS..."
                            value={searchInput}
                            onChange={(e) => setSearchInput(e.target.value)}
                            className="w-full rounded-2xl border border-white/5 bg-black/60 py-4 pl-14 pr-8 text-xs font-semibold uppercase tracking-widest text-white shadow-2xl outline-none transition-all placeholder-zinc-500 focus:border-indigo-500/50"
                        />
                    </div>
                    <input type="number" placeholder="MIN $" value={minBounty} onChange={e => { setMinBounty(e.target.value); setPage(1); }} className="w-full rounded-2xl border border-white/5 bg-black/60 px-5 py-4 text-xs font-semibold uppercase tracking-widest text-white outline-none transition-all placeholder-zinc-500 focus:border-indigo-500/50 sm:w-32" />
                    <input type="number" placeholder="MAX $" value={maxBounty} onChange={e => { setMaxBounty(e.target.value); setPage(1); }} className="w-full rounded-2xl border border-white/5 bg-black/60 px-5 py-4 text-xs font-semibold uppercase tracking-widest text-white outline-none transition-all placeholder-zinc-500 focus:border-indigo-500/50 sm:w-32" />
                    {hasFilters ? (
                        <button onClick={clearFilters} className="flex items-center justify-center gap-2 rounded-2xl border border-red-500/20 bg-red-500/5 px-5 py-4 text-xs font-semibold uppercase tracking-widest text-red-400 transition-all hover:bg-red-500/10">
                            <X size={14} /> Clear
                        </button>
                    ) : (
                        <div className="hidden items-center gap-2 rounded-2xl border border-white/5 px-5 py-4 text-xs font-semibold uppercase tracking-widest text-zinc-600 sm:flex">
                            <Filter size={14} /> Filters
                        </div>
                    )}
                </div>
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
                        <p className="text-xs text-zinc-500 font-semibold uppercase tracking-widest">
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

                    {totalPages > 1 && !isSearchMode && (
                        <div className="flex items-center justify-center gap-8 pt-10 border-t border-white/5">
                            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="p-4 bg-white/5 hover:bg-white/10 disabled:opacity-20 rounded-xl border border-white/10 transition-all"><ChevronLeft size={20} className="text-white" /></button>
                            <div className="text-xs font-semibold text-gray-500 uppercase tracking-[0.3em]">Page {page} of {totalPages}</div>
                            <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="p-4 bg-white/5 hover:bg-white/10 disabled:opacity-20 rounded-xl border border-white/10 transition-all"><ChevronRight size={20} className="text-white" /></button>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
