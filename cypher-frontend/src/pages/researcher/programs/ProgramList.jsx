import { useEffect, useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { programsApi } from '../../../api';
import { useAuthStore } from '../../../store/authStore';
import { EmptyState, StatusBadge } from '../../../components/common';
import { PremiumShimmer } from '../../../components/PremiumUI';
import {
    ArrowRight, Bug, ChevronLeft, ChevronRight,
    Cloud, Code2, Globe, Lock, Search, Shield, Smartphone,
    Unlock, Wifi, X, Zap, Star, Flame, TrendingUp, Filter, Sparkles,
} from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ScrollReveal } from '../../../components/animation';
import { formatMoney } from '../../../utils/money';
import { useThemeStore } from '../../../store/themeStore';

/* ── Program type config ─────────────────────────────────────── */
const TYPE_MAP = {
    WEB:     { icon: Globe,      label: 'Web',     color: '#38bdf8', bg: 'rgba(56,189,248,0.08)',  border: 'rgba(56,189,248,0.2)',  glow: 'rgba(56,189,248,0.15)' },
    API:     { icon: Code2,      label: 'API',     color: '#818cf8', bg: 'rgba(129,140,248,0.08)', border: 'rgba(129,140,248,0.2)', glow: 'rgba(129,140,248,0.15)' },
    MOBILE:  { icon: Smartphone, label: 'Mobile',  color: '#a78bfa', bg: 'rgba(167,139,250,0.08)', border: 'rgba(167,139,250,0.2)', glow: 'rgba(167,139,250,0.15)' },
    NETWORK: { icon: Wifi,       label: 'Network', color: '#fbbf24', bg: 'rgba(251,191,36,0.08)',  border: 'rgba(251,191,36,0.2)',  glow: 'rgba(251,191,36,0.15)' },
    CLOUD:   { icon: Cloud,      label: 'Cloud',   color: '#22d3ee', bg: 'rgba(34,211,238,0.08)',  border: 'rgba(34,211,238,0.2)',  glow: 'rgba(34,211,238,0.15)' },
    OTHER:   { icon: Bug,        label: 'Other',   color: '#94a3b8', bg: 'rgba(148,163,184,0.08)', border: 'rgba(148,163,184,0.15)', glow: 'rgba(148,163,184,0.1)' },
};

const TYPE_MAP_LIGHT = {
    WEB:     { icon: Globe,      label: 'Web',     color: '#0284c7', bg: 'rgba(2,132,199,0.06)',  border: 'rgba(2,132,199,0.15)', glow: 'rgba(2,132,199,0.08)' },
    API:     { icon: Code2,      label: 'API',     color: '#4f46e5', bg: 'rgba(79,70,229,0.06)',  border: 'rgba(79,70,229,0.15)', glow: 'rgba(79,70,229,0.08)' },
    MOBILE:  { icon: Smartphone, label: 'Mobile',  color: '#7c3aed', bg: 'rgba(124,58,237,0.06)', border: 'rgba(124,58,237,0.15)', glow: 'rgba(124,58,237,0.08)' },
    NETWORK: { icon: Wifi,       label: 'Network', color: '#d97706', bg: 'rgba(217,119,6,0.06)',  border: 'rgba(217,119,6,0.15)',  glow: 'rgba(217,119,6,0.08)' },
    CLOUD:   { icon: Cloud,      label: 'Cloud',   color: '#0891b2', bg: 'rgba(8,145,178,0.06)',  border: 'rgba(8,145,178,0.15)', glow: 'rgba(8,145,178,0.08)' },
    OTHER:   { icon: Bug,        label: 'Other',   color: '#475569', bg: 'rgba(71,85,105,0.06)',  border: 'rgba(71,85,105,0.15)', glow: 'rgba(71,85,105,0.08)' },
};

/* ── Tag color palette (cycles by index) ─────────────────────── */
const TAG_PALETTE = [
    { text: '#60a5fa', bg: 'rgba(96,165,250,0.1)',   border: 'rgba(96,165,250,0.25)' },
    { text: '#34d399', bg: 'rgba(52,211,153,0.1)',   border: 'rgba(52,211,153,0.25)' },
    { text: '#f472b6', bg: 'rgba(244,114,182,0.1)',  border: 'rgba(244,114,182,0.25)' },
    { text: '#fbbf24', bg: 'rgba(251,191,36,0.1)',   border: 'rgba(251,191,36,0.25)' },
    { text: '#a78bfa', bg: 'rgba(167,139,250,0.1)',  border: 'rgba(167,139,250,0.25)' },
    { text: '#22d3ee', bg: 'rgba(34,211,238,0.1)',   border: 'rgba(34,211,238,0.25)' },
    { text: '#fb923c', bg: 'rgba(251,146,60,0.1)',   border: 'rgba(251,146,60,0.25)' },
];

const TAG_PALETTE_LIGHT = [
    { text: '#1d4ed8', bg: 'rgba(29,78,216,0.06)',  border: 'rgba(29,78,216,0.15)' }, // blue
    { text: '#047857', bg: 'rgba(4,120,87,0.06)',   border: 'rgba(4,120,87,0.15)' },  // emerald
    { text: '#be185d', bg: 'rgba(190,24,93,0.06)',  border: 'rgba(190,24,93,0.15)' },  // pink
    { text: '#b45309', bg: 'rgba(180,83,9,0.06)',   border: 'rgba(180,83,9,0.15)' },   // amber
    { text: '#6d28d9', bg: 'rgba(109,40,217,0.06)', border: 'rgba(109,40,217,0.15)' }, // purple
    { text: '#0369a1', bg: 'rgba(3,105,161,0.06)',  border: 'rgba(3,105,161,0.15)' },  // sky
    { text: '#c2410c', bg: 'rgba(194,65,12,0.06)',  border: 'rgba(194,65,12,0.15)' },  // orange
];

function tagColor(tag, isLight = false) {
    let hash = 0;
    for (let i = 0; i < tag.length; i++) hash = tag.charCodeAt(i) + ((hash << 5) - hash);
    const palette = isLight ? TAG_PALETTE_LIGHT : TAG_PALETTE;
    return palette[Math.abs(hash) % palette.length];
}

const TYPE_TABS = [
    { label: 'All', value: 'ALL' },
    { label: 'Web', value: 'WEB' },
    { label: 'API', value: 'API' },
    { label: 'Mobile', value: 'MOBILE' },
    { label: 'Network', value: 'NETWORK' },
    { label: 'Cloud', value: 'CLOUD' },
];

const VISIBILITY_TABS = [
    { label: 'All', value: 'ALL', icon: Shield },
    { label: 'Open', value: 'PUBLIC', icon: Unlock },
    { label: 'Invite', value: 'PRIVATE', icon: Lock },
];

/* ── Featured / Recommended card (wide horizontal) ───────────── */
function FeaturedCard({ prog, index, onTagClick }) {
    const { theme } = useThemeStore();
    const isLight = theme === 'light';
    const navigate = useNavigate();
    const t = isLight ? (TYPE_MAP_LIGHT[prog.program_type] || TYPE_MAP_LIGHT.OTHER) : (TYPE_MAP[prog.program_type] || TYPE_MAP.OTHER);
    const TypeIcon = t.icon;
    const tags = prog.tags || [];
    const rangeMax = prog.bounty_range_max ? Number(prog.bounty_range_max) : null;

    const bgGradient = isLight
        ? `linear-gradient(135deg, #ffffff 0%, ${t.bg} 100%)`
        : `linear-gradient(135deg, #0d0e10 0%, ${t.glow} 100%)`;

    return (
        <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.08, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            onClick={() => navigate(`/programs/${prog.program_id}`)}
            className="relative flex-shrink-0 w-[340px] sm:w-[420px] h-[280px] flex flex-col cursor-pointer rounded-[28px] overflow-hidden border p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl group"
            style={{ background: bgGradient, borderColor: isLight ? 'rgba(94, 106, 210, 0.16)' : t.border }}
        >
            <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                style={{ background: `radial-gradient(ellipse at 70% 20%, ${t.glow}, transparent 70%)` }} />

            <div className="relative z-10 flex items-start justify-between mb-5">
                <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl flex items-center justify-center border"
                        style={{ background: t.bg, borderColor: t.border }}>
                        <TypeIcon size={20} style={{ color: t.color }} />
                    </div>
                    <div>
                        <div className="text-[10px] font-bold uppercase tracking-widest mb-0.5" style={{ color: t.color }}>{t.label}</div>
                        <div className="flex items-center gap-1.5">
                            {prog.visibility === 'PRIVATE'
                                ? <span className="flex items-center gap-1 text-[10px] font-bold text-amber-500 uppercase tracking-widest"><Lock size={8} /> Private</span>
                                : <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-500 uppercase tracking-widest"><Unlock size={8} /> Open</span>
                            }
                        </div>
                    </div>
                </div>
                {rangeMax > 0 && (
                    <div className="text-right">
                        <div className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest mb-0.5">Max Reward</div>
                        <div className="text-xl font-bold tracking-tighter" style={{ color: t.color, fontFamily: "'Space Grotesk', sans-serif" }}>
                            {formatMoney(rangeMax)}
                        </div>
                    </div>
                )}
            </div>

            <div className="relative z-10 flex-1">
                <h3 className="text-lg font-bold text-white tracking-tight mb-2 line-clamp-1 group-hover:opacity-80 transition-opacity"
                    style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
                    {prog.title}
                </h3>
                <p className="text-sm text-zinc-500 leading-relaxed line-clamp-2 mb-4">{prog.description || 'No description provided for this program.'}</p>

                {tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                        {tags.slice(0, 3).map(tag => {
                            const c = tagColor(tag, isLight);
                            return (
                                <button
                                    key={tag}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onTagClick?.(tag);
                                    }}
                                    className="px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider border hover:scale-105 active:scale-95 transition-transform"
                                    style={{ color: c.text, background: c.bg, borderColor: c.border }}
                                >
                                    {tag}
                                </button>
                            );
                        })}
                        {tags.length > 3 && <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold text-zinc-600 border ${isLight ? 'bg-black/5 border-zinc-200' : 'bg-white/5 border-white/10'}`}>+{tags.length - 3}</span>}
                    </div>
                )}
            </div>

            <div className="relative z-10 flex items-center justify-between pt-4 mt-4 border-t border-white/5">
                <span className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest">
                    {prog.visibility === 'PRIVATE' ? 'Invitation required' : 'Apply now'}
                </span>
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest transition-all group-hover:gap-2.5"
                    style={{ color: t.color }}>
                    View Program <ArrowRight size={12} />
                </div>
            </div>
        </motion.div>
    );
}

/* ── Main program card (grid) ────────────────────────────────── */
function ProgramCard({ prog, index, onTagClick }) {
    const { theme } = useThemeStore();
    const isLight = theme === 'light';
    const navigate = useNavigate();
    const t = isLight ? (TYPE_MAP_LIGHT[prog.program_type] || TYPE_MAP_LIGHT.OTHER) : (TYPE_MAP[prog.program_type] || TYPE_MAP.OTHER);
    const TypeIcon = t.icon;
    const tags = prog.tags || [];
    const rangeMax = prog.bounty_range_max ? Number(prog.bounty_range_max) : null;
    const isPrivate = prog.visibility === 'PRIVATE';

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: Math.min(index * 0.05, 0.4), duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            onClick={() => navigate(`/programs/${prog.program_id}`)}
            className={`group relative flex flex-col h-full cursor-pointer rounded-[24px] overflow-hidden border ${isLight ? 'border-zinc-200 bg-white hover:shadow-[0_20px_50px_rgba(94,106,210,0.06)]' : 'border-white/5 bg-[#0f1012] hover:border-white/[0.12] hover:shadow-[0_20px_60px_rgba(0,0,0,0.6)]'} transition-all duration-300 hover:-translate-y-1 hover:border-indigo-500/30`}
        >
            {/* Type color accent line at top */}
            <div className="h-0.5 w-full" style={{ background: `linear-gradient(90deg, ${t.color}40, ${t.color}00)` }} />

            {/* Subtle glow on hover */}
            <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
                style={{ background: `radial-gradient(ellipse at 50% 0%, ${t.glow}, transparent 60%)` }} />

            <div className="relative z-10 p-5 flex flex-col h-full">
                {/* Header row */}
                <div className="flex items-start justify-between mb-4">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center border transition-all group-hover:scale-110"
                        style={{ background: t.bg, borderColor: t.border }}>
                        <TypeIcon size={17} style={{ color: t.color }} />
                    </div>
                    <div className="flex flex-col items-end gap-1.5">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-widest"
                            style={{ color: isPrivate ? '#d97706' : '#059669', background: isPrivate ? 'rgba(217,119,6,0.06)' : 'rgba(5,150,105,0.06)', borderColor: isPrivate ? 'rgba(217,119,6,0.15)' : 'rgba(5,150,105,0.15)' }}>
                            {isPrivate ? '🔒 Private' : '🌐 Open'}
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-widest" style={{ color: t.color }}>{t.label}</span>
                    </div>
                </div>

                {/* Title + description */}
                <div className="mb-4">
                    <h3 className="text-sm font-bold text-white tracking-tight mb-1.5 line-clamp-2 group-hover:text-indigo-600 transition-colors"
                        style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
                        {prog.title}
                    </h3>
                    <p className="text-xs text-zinc-500 leading-relaxed line-clamp-2">
                        {prog.description || 'No description provided.'}
                    </p>
                </div>

                {/* Tags */}
                {tags.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5 mb-4">
                        {tags.slice(0, 5).map(tag => {
                            const c = tagColor(tag, isLight);
                            return (
                                <button
                                    key={tag}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onTagClick?.(tag);
                                    }}
                                    className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide border hover:scale-105 active:scale-95 transition-transform"
                                    style={{ color: c.text, background: c.bg, borderColor: c.border }}
                                >
                                    {tag}
                                </button>
                            );
                        })}
                        {tags.length > 5 && (
                            <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold text-zinc-600 border ${isLight ? 'bg-black/5 border-zinc-200' : 'bg-white/[0.03] border-white/[0.06]'}`}>
                                +{tags.length - 5}
                            </span>
                        )}
                    </div>
                ) : (
                    <div className="mb-4" />
                )}

                {/* Spacer */}
                <div className="flex-1" />

                {/* Bounty Range + CTA */}
                <div className={`border-t ${isLight ? 'border-zinc-100' : 'border-white/[0.06]'} pt-4 flex items-center justify-between`}>
                    <div>
                        <div className="text-[9px] font-bold text-zinc-700 uppercase tracking-widest mb-0.5">Max Bounty</div>
                        <div className="text-base font-bold tracking-tight" style={{ color: rangeMax ? t.color : '#3f3f46', fontFamily: "'Space Grotesk', sans-serif" }}>
                            {rangeMax ? formatMoney(rangeMax) : 'TBD'}
                        </div>
                    </div>
                    <div className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-[10px] font-bold uppercase tracking-widest transition-all group-hover:border-opacity-60"
                        style={{ color: t.color, borderColor: t.border, background: t.bg }}>
                        Apply <ArrowRight size={11} className="transition-transform group-hover:translate-x-0.5" />
                    </div>
                </div>
            </div>
        </motion.div>
    );
}

/* ── Skeleton shimmer card ───────────────────────────────────── */
function CardSkeleton() {
    return (
        <div className="rounded-[24px] overflow-hidden border border-white/5 bg-[#0f1012] p-5 space-y-4">
            <div className="flex items-start justify-between">
                <div className="w-10 h-10 rounded-xl bg-white/5 animate-pulse" />
                <div className="w-16 h-5 rounded-full bg-white/5 animate-pulse" />
            </div>
            <div className="space-y-2">
                <div className="h-4 w-3/4 rounded-lg bg-white/5 animate-pulse" />
                <div className="h-3 w-full rounded-lg bg-white/5 animate-pulse" />
                <div className="h-3 w-2/3 rounded-lg bg-white/5 animate-pulse" />
            </div>
            <div className="flex gap-1.5">
                {[60, 48, 72].map(w => (
                    <div key={w} className="h-5 rounded-md bg-white/5 animate-pulse" style={{ width: w }} />
                ))}
            </div>
            <div className="pt-3 border-t border-white/5 flex items-center justify-between">
                <div className="h-5 w-20 rounded bg-white/5 animate-pulse" />
                <div className="h-7 w-16 rounded-xl bg-white/5 animate-pulse" />
            </div>
        </div>
    );
}

/* ── Main page ───────────────────────────────────────────────── */
export default function ResearcherProgramList() {
    const { theme } = useThemeStore();
    const isLight = theme === 'light';
    const location = useLocation();
    const [page, setPage] = useState(1);
    const [searchInput, setSearchInput] = useState(location.state?.search || '');
    const [search, setSearch] = useState(location.state?.search || '');
    const [minBounty, setMinBounty] = useState('');
    const [maxBounty, setMaxBounty] = useState('');
    const [visibilityFilter, setVisibilityFilter] = useState('ALL');
    const [typeFilter, setTypeFilter] = useState('ALL');
    const [showBountyRange, setShowBountyRange] = useState(false);
    const isSearchMode = Boolean(search) || typeFilter !== 'ALL';

    useEffect(() => {
        const timer = setTimeout(() => { setSearch(searchInput.trim()); setPage(1); }, 350);
        return () => clearTimeout(timer);
    }, [searchInput]);

    const hasFilters = searchInput || minBounty || maxBounty || visibilityFilter !== 'ALL' || typeFilter !== 'ALL';

    const clearFilters = () => {
        setSearchInput(''); setSearch(''); setMinBounty(''); setMaxBounty('');
        setVisibilityFilter('ALL'); setTypeFilter('ALL'); setPage(1);
    };

    const { data, isLoading } = useQuery({
        queryKey: ['publicPrograms', page, search, minBounty, maxBounty, visibilityFilter, typeFilter],
        queryFn: async () => {
            const p = {};
            if (search) p.search = search;
            if (minBounty) p.min_bounty = Number(minBounty);
            if (maxBounty) p.max_bounty = Number(maxBounty);
            if (visibilityFilter !== 'ALL') p.visibility = visibilityFilter;
            if (typeFilter !== 'ALL') p.program_type = typeFilter;

            if (!isSearchMode) {
                const res = await programsApi.list({ ...p, page, page_size: 12 });
                return res.data;
            }
            const first = await programsApi.list({ ...p, page: 1, page_size: 100 });
            const fd = first.data;
            if ((fd.pages || 1) <= 1) return fd;
            const extras = await Promise.all(
                Array.from({ length: fd.pages - 1 }, (_, i) =>
                    programsApi.list({ ...p, page: i + 2, page_size: 100 }))
            );
            return { ...fd, items: [...(fd.items || []), ...extras.flatMap(r => r.data?.items || [])], pages: 1 };
        },
        keepPreviousData: true,
    });

    const { user } = useAuthStore();

    const programs = data?.items || [];
    const totalPages = data?.pages || 1;
    const total = data?.total ?? programs.length;

    /* Skill-match recommendations from the backend API */
    const { data: recommendedData } = useQuery({
        queryKey: ['skillRecommendedPrograms'],
        queryFn: async () => {
            try {
                const res = await programsApi.getRecommended();
                return res.data?.programs || [];
            } catch { return []; }
        },
        enabled: user?.user_type === 'RESEARCHER',
        staleTime: 60_000,
    });

    /* Use backend-recommended programs directly so pagination doesn't hide them */
    const recommended = useMemo(() => {
        const skillMatched = recommendedData || [];
        if (skillMatched.length > 0) {
            return [...skillMatched]
                .sort((a, b) => (b.match_score || 0) - (a.match_score || 0))
                .slice(0, 6);
        }
        // Fallback: top bounty programs
        const all = programs.filter(p => p.bounty_range_max && Number(p.bounty_range_max) > 0);
        return [...all].sort((a, b) => Number(b.bounty_range_max) - Number(a.bounty_range_max)).slice(0, 6);
    }, [programs, recommendedData]);

    const heroBg = isLight
        ? 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)'
        : 'linear-gradient(135deg, #0a0b0d 0%, #0d0f15 100%)';
    const heroBorder = isLight
        ? 'rgba(94, 106, 210, 0.16)'
        : 'rgba(255, 255, 255, 0.06)';
    const searchBg = isLight ? 'bg-black/5 focus:bg-black/10 text-zinc-900' : 'bg-white/[0.04] focus:bg-white/[0.06] text-white';
    const searchBorder = isLight ? 'border-zinc-200 focus:border-indigo-500/30' : 'border-white/[0.08] focus:border-indigo-500/50';
    const searchPlaceholder = isLight ? 'placeholder-zinc-400' : 'placeholder-zinc-600';
    const filterBtnBg = isLight ? 'bg-black/5 hover:bg-black/10' : 'bg-white/[0.03] hover:bg-white/[0.05]';
    const filterBtnBorder = isLight ? 'border-zinc-200' : 'border-white/[0.06]';
    const dividerBg = isLight ? 'bg-zinc-200' : 'bg-white/10';

    return (
        <div className="pb-24 space-y-10 leading-none">

            {/* ── HERO (compact) ───────────────────────────────────── */}
            <ScrollReveal delay={0} distance={16}>
                <div className="relative overflow-hidden rounded-2xl border transition-all duration-300"
                    style={{ background: heroBg, borderColor: heroBorder }}>
                    <div className="absolute inset-0 pointer-events-none">
                        <div className="absolute -top-20 -right-20 w-[300px] h-[300px] rounded-full bg-indigo-600/[0.06] blur-[80px]" />
                    </div>

                    <div className="relative z-10 px-5 py-5 md:px-8 md:py-6">
                        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
                            {/* Left: title + stats */}
                            <div className="flex items-center gap-5 flex-wrap">
                                <div className="flex items-center gap-3">
                                    <div className="h-10 w-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
                                        <Shield size={18} className="text-indigo-400" />
                                    </div>
                                    <div>
                                        <h1 className="text-2xl text-white tracking-wide uppercase" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                                            Security Programs
                                        </h1>
                                        <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider opacity-70">Browse, review scope & rewards, then apply</p>
                                    </div>
                                </div>
                                <div className={`hidden sm:block w-px h-8 ${dividerBg}`} />
                                <div className="flex items-center gap-5">
                                    {[
                                        { label: 'Active', value: total, color: isLight ? '#4f46e5' : '#818cf8' },
                                        { label: 'Open', value: programs.filter(p => p.visibility === 'PUBLIC').length, color: isLight ? '#059669' : '#34d399' },
                                        { label: 'Invite', value: programs.filter(p => p.visibility === 'PRIVATE').length, color: isLight ? '#d97706' : '#fbbf24' },
                                    ].map((s, i) => (
                                        <div key={i} className="text-center">
                                            <div className="text-xl tracking-tight" style={{ color: s.color, fontFamily: "'Bebas Neue', sans-serif" }}>
                                                {isLoading ? '—' : s.value}
                                            </div>
                                            <div className="text-[8px] font-bold uppercase tracking-[0.2em] text-zinc-600">{s.label}</div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Right: search + bounty filter */}
                            <div className="flex items-center gap-2 flex-wrap lg:flex-nowrap">
                                <div className="relative group flex-1 min-w-[220px]">
                                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-600 group-focus-within:text-indigo-400 transition-colors" />
                                    <input
                                        type="text"
                                        placeholder="Search programs or tags…"
                                        value={searchInput}
                                        onChange={e => setSearchInput(e.target.value)}
                                        className={`w-full pl-9 pr-3 py-2.5 rounded-xl ${searchBg} border ${searchBorder} text-xs ${searchPlaceholder} outline-none transition-all`}
                                    />
                                    {searchInput && (
                                        <button onClick={() => setSearchInput('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white transition-colors">
                                            <X size={12} />
                                        </button>
                                    )}
                                </div>
                                <button
                                    onClick={() => setShowBountyRange(v => !v)}
                                    className={`flex items-center gap-1.5 px-3 py-2.5 rounded-xl ${filterBtnBg} border ${filterBtnBorder} text-[10px] font-bold text-zinc-500 hover:text-zinc-300 transition-all uppercase tracking-widest whitespace-nowrap`}
                                >
                                    <span className="flex items-center gap-2"><Zap size={13} /> Bounty Range {minBounty || maxBounty ? `· ${formatMoney(minBounty || 0)} - ${maxBounty ? formatMoney(maxBounty) : '∞'}` : ''}</span>
                                    <Filter size={12} />
                                </button>
                                <AnimatePresence>
                                    {showBountyRange && (
                                        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
                                            className="flex gap-2">
                                            <input type="number" placeholder="Min EGP" value={minBounty}
                                                onChange={e => { setMinBounty(e.target.value); setPage(1); }}
                                                className={`flex-1 px-4 py-3 rounded-xl ${searchBg} border ${searchBorder} text-xs ${searchPlaceholder} outline-none transition-all`} />
                                            <input type="number" placeholder="Max EGP" value={maxBounty}
                                                onChange={e => { setMaxBounty(e.target.value); setPage(1); }}
                                                className={`flex-1 px-4 py-3 rounded-xl ${searchBg} border ${searchBorder} text-xs ${searchPlaceholder} outline-none transition-all`} />
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        </div>
                    </div>
                </div>
            </ScrollReveal>

            {/* ── FILTER BAR ────────────────────────────────────────── */}
            <ScrollReveal delay={0.05} distance={16}>
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                    {/* Type filter pills */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                        {TYPE_TABS.map(tab => {
                            const active = typeFilter === tab.value;
                            const t = active ? (isLight ? TYPE_MAP_LIGHT[tab.value] : TYPE_MAP[tab.value]) : null;
                            return (
                                <button
                                    key={tab.value}
                                    onClick={() => { setTypeFilter(tab.value); setPage(1); }}
                                    className="px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-widest transition-all border"
                                    style={active ? {
                                        background: t ? t.bg : (isLight ? 'rgba(94,106,210,0.12)' : 'rgba(99,102,241,0.15)'),
                                        borderColor: t ? t.border : (isLight ? 'rgba(94,106,210,0.25)' : 'rgba(99,102,241,0.3)'),
                                        color: t ? t.color : (isLight ? '#4c59c0' : '#818cf8'),
                                    } : {
                                        background: 'transparent',
                                        borderColor: isLight ? 'rgba(94, 106, 210, 0.12)' : 'rgba(255,255,255,0.06)',
                                        color: isLight ? 'var(--text-3)' : '#52525b',
                                    }}
                                >
                                    {tab.label}
                                </button>
                            );
                        })}
                    </div>

                    <div className={`w-px h-5 ${dividerBg} hidden sm:block`} />

                    {/* Visibility pills */}
                    <div className="flex items-center gap-1.5">
                        {VISIBILITY_TABS.map(tab => {
                            const active = visibilityFilter === tab.value;
                            const Icon = tab.icon;
                            return (
                                <button
                                    key={tab.value}
                                    onClick={() => { setVisibilityFilter(tab.value); setPage(1); }}
                                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-widest transition-all border"
                                    style={active ? {
                                        background: isLight ? 'rgba(94,106,210,0.12)' : 'rgba(99,102,241,0.12)',
                                        borderColor: isLight ? 'rgba(94,106,210,0.25)' : 'rgba(99,102,241,0.3)',
                                        color: isLight ? '#4c59c0' : '#818cf8',
                                    } : {
                                        background: 'transparent',
                                        borderColor: isLight ? 'rgba(94, 106, 210, 0.12)' : 'rgba(255,255,255,0.06)',
                                        color: isLight ? 'var(--text-3)' : '#52525b',
                                    }}
                                >
                                    <Icon size={11} /> {tab.label}
                                </button>
                            );
                        })}
                    </div>

                    {hasFilters && (
                        <button onClick={clearFilters}
                            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-widest border transition-all text-red-400 border-red-500/20 bg-red-500/5 hover:bg-red-500/10 ml-auto sm:ml-0">
                            <X size={11} /> Clear
                        </button>
                    )}

                    <div className="sm:ml-auto text-[10px] font-bold text-zinc-700 uppercase tracking-widest">
                        {isLoading ? '…' : `${programs.length} result${programs.length !== 1 ? 's' : ''}`}
                    </div>
                </div>
            </ScrollReveal>

            {isLoading ? (
                <>
                    {/* Shimmer for recommendations */}
                    <div className="space-y-3">
                        <div className="h-4 w-40 bg-white/5 rounded animate-pulse" />
                        <div className="flex gap-4 overflow-hidden">
                            {[0, 1, 2].map(i => (
                                <div key={i} className="flex-shrink-0 w-[340px] h-56 rounded-[28px] bg-white/[0.03] border border-white/5 animate-pulse" />
                            ))}
                        </div>
                    </div>
                    {/* Shimmer for grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                        {Array(8).fill(0).map((_, i) => <CardSkeleton key={i} />)}
                    </div>
                </>
            ) : programs.length === 0 ? (
                <div className="rounded-[24px] p-16 bg-white/[0.02] border border-white/5">
                    <EmptyState
                        icon={Shield}
                        title="No programs found"
                        description={hasFilters ? 'Try adjusting or clearing your filters.' : 'No programs are available right now.'}
                        action={hasFilters && (
                            <button onClick={clearFilters} className="mt-5 px-8 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold uppercase tracking-widest transition-all">
                                Clear Filters
                            </button>
                        )}
                    />
                </div>
            ) : (
                <>
                    {/* ── RECOMMENDED STRIP ─────────────────────────────── */}
                    {recommended.length > 0 && !hasFilters && (
                        <ScrollReveal delay={0.08} distance={16}>
                            <div className="space-y-4">
                                <div className="flex items-center gap-3">
                                    {recommendedData?.length > 0 ? (
                                        <>
                                            <Sparkles size={14} className="text-violet-400" />
                                            <span className="text-lg tracking-wider text-white uppercase" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>Recommended for You</span>
                                            <div className="flex-1 h-px bg-white/5" />
                                            <span className="text-[10px] font-bold text-zinc-700 uppercase tracking-widest">Based on your skills</span>
                                        </>
                                    ) : (
                                        <>
                                            <Flame size={14} className="text-orange-400" />
                                            <span className="text-lg tracking-wider text-white uppercase" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>Top Rewards</span>
                                            <div className="flex-1 h-px bg-white/5" />
                                            <span className="text-[10px] font-bold text-zinc-700 uppercase tracking-widest">Highest bounty programs</span>
                                        </>
                                    )}
                                </div>
                                <div className="flex gap-4 overflow-x-auto pb-2 no-scrollbar snap-x snap-mandatory">
                                    {recommended.map((prog, i) => (
                                        <div key={prog.program_id} className="snap-start">
                                            <FeaturedCard
                                                prog={prog}
                                                index={i}
                                                onTagClick={(tag) => {
                                                    setSearchInput(tag);
                                                    document.getElementById('all-programs')?.scrollIntoView({ behavior: 'smooth' });
                                                }}
                                            />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </ScrollReveal>
                    )}

                    {/* ── ALL PROGRAMS GRID ─────────────────────────────── */}
                    <div className="space-y-5">
                        <div className="flex items-center gap-3">
                            <TrendingUp size={14} className="text-indigo-400" />
                            <span className="text-lg tracking-wider text-white uppercase" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
                                {hasFilters ? 'Filtered Results' : 'All Programs'}
                            </span>
                            <div className="flex-1 h-px bg-white/5" />
                        </div>

                        <div id="all-programs" className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                            {programs.map((prog, i) => (
                                <ProgramCard
                                    key={prog.program_id}
                                    prog={prog}
                                    index={i}
                                    onTagClick={(tag) => {
                                        setSearchInput(tag);
                                        window.scrollTo({ top: 0, behavior: 'smooth' });
                                    }}
                                />
                            ))}
                        </div>
                    </div>

                    {/* ── PAGINATION ────────────────────────────────────── */}
                    {totalPages > 1 && !isSearchMode && (
                        <div className="flex items-center justify-center gap-4 pt-6 border-t border-white/5">
                            <button
                                onClick={() => setPage(p => Math.max(1, p - 1))}
                                disabled={page === 1}
                                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-xs font-bold text-zinc-400 hover:text-white hover:bg-white/[0.08] disabled:opacity-20 transition-all uppercase tracking-widest"
                            >
                                <ChevronLeft size={14} /> Prev
                            </button>
                            <div className="flex items-center gap-1.5">
                                {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
                                    const p = i + 1;
                                    return (
                                        <button key={p} onClick={() => setPage(p)}
                                            className="w-8 h-8 rounded-lg text-xs font-bold transition-all"
                                            style={page === p ? { background: 'rgba(99,102,241,0.2)', color: '#818cf8', border: '1px solid rgba(99,102,241,0.3)' } : { color: '#52525b', background: 'transparent', border: '1px solid transparent' }}>
                                            {p}
                                        </button>
                                    );
                                })}
                                {totalPages > 7 && <span className="text-zinc-700 text-xs font-bold px-1">…</span>}
                            </div>
                            <button
                                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                                disabled={page === totalPages}
                                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-xs font-bold text-zinc-400 hover:text-white hover:bg-white/[0.08] disabled:opacity-20 transition-all uppercase tracking-widest"
                            >
                                Next <ChevronRight size={14} />
                            </button>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
