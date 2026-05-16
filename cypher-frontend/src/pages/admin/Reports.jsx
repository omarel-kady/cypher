import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
    FileText, Search, ArrowRight, ChevronDown, ChevronUp,
    ShieldAlert, Zap,
} from 'lucide-react';
import { adminApi } from '../../api/index';
import { PageHeader, EmptyState, StatusBadge, SeverityBadge } from '../../components/common';
import { PremiumShimmer } from '../../components/PremiumUI';
import { ScrollReveal, StaggerChildren } from '../../components/animation';

// ── Constants ──────────────────────────────────────────────────────────────
const STATUS_TABS = [
    { key: 'All',        label: 'All',        color: 'indigo' },
    { key: 'SUBMITTED',  label: 'Submitted',  color: 'blue' },
    { key: 'IN_REVIEW',  label: 'In Review',  color: 'sky' },
    { key: 'ACCEPTED',   label: 'Accepted',   color: 'emerald' },
    { key: 'REJECTED',   label: 'Rejected',   color: 'red' },
    { key: 'RESOLVED',   label: 'Resolved',   color: 'purple' },
];

const STATUS_ACTIVE_CLASS = {
    indigo:  'bg-indigo-600 text-white border-indigo-500/50',
    blue:    'bg-blue-600 text-white border-blue-500/50',
    sky:     'bg-sky-600 text-white border-sky-500/50',
    emerald: 'bg-emerald-600 text-white border-emerald-500/50',
    red:     'bg-red-600 text-white border-red-500/50',
    purple:  'bg-purple-600 text-white border-purple-500/50',
};

const SEVERITY_DOT = {
    CRITICAL: { color: '#ef4444', letter: 'C' },
    HIGH:     { color: '#f97316', letter: 'H' },
    MEDIUM:   { color: '#f59e0b', letter: 'M' },
    LOW:      { color: '#3b82f6', letter: 'L' },
    NONE:     { color: '#6b7280', letter: 'N' },
};

const SEVERITIES = ['', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];

// ── Bug row inside expanded card ───────────────────────────────────────────
function BugRow({ bug, index }) {
    const statusStyle = {
        CONFIRMED: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
        INVALID:   'text-red-400 bg-red-500/10 border-red-500/20',
        DUPLICATE: 'text-purple-400 bg-purple-500/10 border-purple-500/20',
    }[bug.status] ?? 'text-gray-500 bg-white/5 border-white/10';

    return (
        <div className="flex items-center gap-3 px-3 py-2.5 bg-white/[0.02] rounded-xl border border-white/5 hover:bg-white/[0.04] transition-colors">
            <span className="text-[10px] font-bold text-gray-600 flex-shrink-0">B-{index + 1}</span>
            <SeverityBadge severity={bug.severity} />
            <span className="text-xs font-semibold text-white flex-1 min-w-0 truncate">{bug.title || `Bug ${index + 1}`}</span>
            {bug.cvss_score != null && (
                <span className="text-[10px] font-bold text-gray-500 flex-shrink-0">
                    CVSS {bug.cvss_score.toFixed(1)}
                </span>
            )}
            {bug.status && (
                <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-lg border flex-shrink-0 ${statusStyle}`}>
                    {bug.status}
                </span>
            )}
        </div>
    );
}

// ── Report Card ────────────────────────────────────────────────────────────
function ReportCard({ report: r, onNavigate }) {
    const [expanded, setExpanded] = useState(false);

    const bugs     = r.bugs ?? [];
    const bugCount = r.bug_count ?? bugs.length ?? 0;

    // Build severity summary: {CRITICAL: 2, HIGH: 1, ...}
    const sevSummary = r.severity_summary ?? bugs.reduce((acc, b) => {
        if (b.severity) acc[b.severity] = (acc[b.severity] || 0) + 1;
        return acc;
    }, {});

    const sevDots = Object.entries(sevSummary)
        .filter(([, c]) => c > 0)
        .sort(([a], [b]) => ['CRITICAL','HIGH','MEDIUM','LOW','NONE'].indexOf(a) - ['CRITICAL','HIGH','MEDIUM','LOW','NONE'].indexOf(b));

    const aiLabel = r.ai_verdict ?? r.ai_status ?? null;
    const aiScore = r.quality_score_overall ?? r.ai_score ?? null;

    const canExpand = bugs.length > 0;

    return (
        <div className="bg-[#0b0d14] border border-white/10 rounded-[24px] overflow-hidden transition-all hover:border-white/20 group">

            {/* Main row */}
            <div className="flex items-start gap-4 p-5">

                {/* Icon */}
                <div className="w-9 h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <FileText size={15} className="text-indigo-400" />
                </div>

                {/* Title + meta */}
                <div className="flex-1 min-w-0">
                    <div className="text-sm font-bold text-white truncate group-hover:text-indigo-200 transition-colors leading-snug">
                        {r.title}
                    </div>
                    <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 mt-1">
                        <span className="text-[10px] font-bold text-indigo-400">@{r.researcher_alias}</span>
                        {r.submitted_at && <>
                            <span className="text-gray-700">·</span>
                            <span className="text-[10px] text-gray-500">
                                {new Date(r.submitted_at).toLocaleDateString('en-GB', { day:'2-digit', month:'short', year:'numeric' }).toUpperCase()}
                            </span>
                        </>}
                        {r.program_title && <>
                            <span className="text-gray-700">·</span>
                            <span className="text-[10px] text-gray-500 truncate max-w-[200px]">{r.program_title}</span>
                        </>}
                    </div>

                    {/* AI status pill */}
                    {(aiLabel || aiScore != null) && (
                        <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 bg-amber-500/10 border border-amber-500/20 rounded-lg">
                            <ShieldAlert size={10} className="text-amber-400" />
                            {aiLabel && <span className="text-[10px] font-bold text-amber-400">AI {aiLabel}</span>}
                            {aiScore != null && <span className="text-[10px] text-amber-400/60">· {typeof aiScore === 'number' ? aiScore.toFixed(1) : aiScore}</span>}
                        </div>
                    )}
                </div>

                {/* Right — status + severity + bug count */}
                <div className="flex flex-col items-end gap-2 flex-shrink-0">
                    <StatusBadge status={r.status} />

                    {(sevDots.length > 0 || bugCount > 0) && (
                        <div className="flex items-center gap-2">
                            {sevDots.map(([sev, count]) => {
                                const dot = SEVERITY_DOT[sev];
                                return dot ? (
                                    <span key={sev} className="flex items-center gap-0.5 text-[10px] font-bold"
                                        style={{ color: dot.color }}>
                                        ● {count}{dot.letter}
                                    </span>
                                ) : null;
                            })}
                            {bugCount > 0 && (
                                <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-widest">
                                    {bugCount} BUG{bugCount !== 1 ? 'S' : ''}
                                </span>
                            )}
                        </div>
                    )}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1.5 flex-shrink-0 self-center">
                    {canExpand && (
                        <button
                            onClick={() => setExpanded(e => !e)}
                            className="w-8 h-8 flex items-center justify-center rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all text-gray-500 hover:text-white"
                        >
                            {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                        </button>
                    )}
                    <button
                        onClick={() => onNavigate(r.report_id)}
                        className="w-8 h-8 flex items-center justify-center rounded-xl bg-indigo-500/10 border border-indigo-500/20 hover:bg-indigo-500/20 transition-all text-indigo-400"
                    >
                        <ArrowRight size={14} />
                    </button>
                </div>
            </div>

            {/* Expanded bug list */}
            {expanded && bugs.length > 0 && (
                <div className="border-t border-white/5 px-5 pb-4 pt-3 space-y-2">
                    {bugs.map((bug, i) => (
                        <BugRow key={bug.bug_id ?? i} bug={bug} index={i} />
                    ))}
                </div>
            )}
        </div>
    );
}

// ── Main Page ──────────────────────────────────────────────────────────────
export default function Reports() {
    const [activeTab, setActiveTab] = useState('All');
    const [severity,  setSeverity]  = useState('');
    const [search,    setSearch]    = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [page,      setPage]      = useState(1);
    const navigate = useNavigate();

    useEffect(() => {
        const timer = setTimeout(() => setDebouncedSearch(search.trim()), 250);
        return () => clearTimeout(timer);
    }, [search]);

    const { data, isLoading } = useQuery({
        queryKey: ['admin-reports', activeTab, severity, debouncedSearch, page],
        queryFn: () => adminApi.getReports({
            page,
            page_size: 20,
            status:    activeTab === 'All' ? undefined : activeTab,
            severity:  severity  || undefined,
            search:    debouncedSearch || undefined,
        }),
    });

    const reports = data?.data?.items ?? [];
    const total   = data?.data?.total ?? 0;
    const pages   = data?.data?.pages ?? 1;

    return (
        <div className="pb-20 space-y-5 min-w-0">

            <ScrollReveal>
                <PageHeader
                    title="Reports"
                    subtitle={`${total} vulnerability submission${total !== 1 ? 's' : ''} in the system`}
                />
            </ScrollReveal>

            {/* ── Filter bar — single line ── */}
            <div className="flex items-center gap-2 flex-wrap p-2 bg-[#0b0d14] border border-white/10 rounded-2xl">

                {/* Status tabs */}
                {STATUS_TABS.map(({ key, label, color }) => {
                    const isActive = activeTab === key;
                    return (
                        <button key={key}
                            onClick={() => { setActiveTab(key); setPage(1); }}
                            className={`px-3 py-1.5 rounded-xl text-xs font-semibold uppercase tracking-widest transition-all border whitespace-nowrap
                                ${isActive
                                    ? STATUS_ACTIVE_CLASS[color]
                                    : 'text-gray-500 border-transparent hover:text-white hover:bg-white/5'}`}>
                            {label}
                        </button>
                    );
                })}

                <div className="w-px h-5 bg-white/10 mx-1" />

                {/* Severity filter */}
                <select
                    value={severity}
                    onChange={e => { setSeverity(e.target.value); setPage(1); }}
                    className="bg-[#1a1b1e] border border-white/10 text-xs font-semibold text-gray-400 rounded-xl px-3 py-1.5 outline-none focus:border-indigo-500/50 transition-colors cursor-pointer appearance-none"
                >
                    <option value="">All severities</option>
                    {SEVERITIES.filter(Boolean).map(s => (
                        <option key={s} value={s}>{s}</option>
                    ))}
                </select>

                <div className="w-px h-5 bg-white/10 mx-1" />

                {/* Search */}
                <div className="flex items-center gap-2 flex-1 min-w-[180px] bg-[#1a1b1e] border border-white/10 rounded-xl px-3 py-1.5 focus-within:border-indigo-500/50 transition-colors">
                    <Search size={13} className="text-gray-600 flex-shrink-0" />
                    <input
                        className="bg-transparent outline-none text-xs text-white placeholder-gray-600 w-full"
                        placeholder="Search by title or hash…"
                        value={search}
                        onChange={e => { setSearch(e.target.value); setPage(1); }}
                    />
                    {search && (
                        <button onClick={() => { setSearch(''); setPage(1); }}
                            className="text-gray-600 hover:text-white transition-colors text-xs">✕</button>
                    )}
                </div>
            </div>

            {/* ── Report list ── */}
            {isLoading ? (
                <div className="space-y-3">
                    {Array(5).fill(0).map((_, i) => (
                        <PremiumShimmer key={i} className="h-24 rounded-[24px]" />
                    ))}
                </div>
            ) : reports.length === 0 ? (
                <EmptyState
                    icon={Zap}
                    title="No reports found"
                    description={search || severity || activeTab !== 'All'
                        ? 'Try clearing the filters.'
                        : 'No vulnerability reports have been submitted yet.'}
                    action={
                        (search || severity || activeTab !== 'All') && (
                            <button onClick={() => { setActiveTab('All'); setSeverity(''); setSearch(''); setPage(1); }}
                                className="btn-secondary text-xs px-5 py-2">
                                Clear filters
                            </button>
                        )
                    }
                />
            ) : (
                <StaggerChildren className="space-y-3">
                    {reports.map(r => (
                        <StaggerChildren.Item key={r.report_id}>
                            <ReportCard
                                report={r}
                                onNavigate={id => navigate(`/admin/reports/${id}`)}
                            />
                        </StaggerChildren.Item>
                    ))}
                </StaggerChildren>
            )}

            {/* ── Pagination ── */}
            {pages > 1 && (
                <div className="flex justify-center items-center gap-4 pt-4">
                    <button
                        disabled={page <= 1}
                        onClick={() => setPage(p => p - 1)}
                        className="px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-xs font-semibold text-gray-400 hover:bg-white/10 hover:text-white disabled:opacity-30 transition-all flex items-center gap-2">
                        <ArrowRight size={13} className="rotate-180" /> Prev
                    </button>
                    <span className="text-xs text-gray-500">Page {page} of {pages}</span>
                    <button
                        disabled={page >= pages}
                        onClick={() => setPage(p => p + 1)}
                        className="px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-xs font-semibold text-gray-400 hover:bg-white/10 hover:text-white disabled:opacity-30 transition-all flex items-center gap-2">
                        Next <ArrowRight size={13} />
                    </button>
                </div>
            )}
        </div>
    );
}
