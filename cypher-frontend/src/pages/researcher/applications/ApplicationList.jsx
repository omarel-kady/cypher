import { useState, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { applicationsApi } from '../../../api';
import { PageHeader, StatusBadge, LoadingSpinner, EmptyState } from '../../../components/common';
import { Send, FileText, CheckCircle, XCircle, AlertCircle, Loader2, Search, Filter, X, Calendar, Target } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { PremiumDropdown, PremiumCard } from '../../../components/PremiumUI';
import PremiumDatePicker from '../../../components/PremiumDatePicker';
import { fuzzyFilter } from '../../../utils/fuzzySearch';

const ALL_STATUSES = ['PENDING', 'SELECTED', 'ACCEPTED', 'ACTIVE', 'PENDING_ESCROW', 'WITHDRAWN', 'REJECTED'];

// ---------------------------------------------------------------------------
// Modal: Researcher has been SELECTED — accept or decline
// ---------------------------------------------------------------------------
function SelectionDecisionModal({ app, onAccepted, onDeclined, onClose }) {
    const [loading, setLoading] = useState(null); // 'accept' or 'decline'

    const handleAccept = async () => {
        setLoading('accept');
        try {
            await applicationsApi.accept(app.application_id);
            toast.success('Engagement invitation accepted!');
            onAccepted();
        } catch (err) {
            toast.error(err.response?.data?.detail || err.message || 'Failed to accept invitation');
        } finally {
            setLoading(null);
        }
    };

    const handleDecline = async () => {
        setLoading('decline');
        try {
            await applicationsApi.reject(app.application_id);
            toast.success('Engagement invitation declined.');
            onDeclined();
        } catch (err) {
            toast.error(err.response?.data?.detail || err.message || 'Failed to decline invitation');
        } finally {
            setLoading(null);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <div className="bg-[#0f1113] border border-white/10 rounded-[32px] shadow-2xl w-full max-w-md p-6 space-y-6 overflow-hidden relative group">
                <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 blur-[40px] pointer-events-none group-hover:bg-indigo-500/10 transition-all duration-700" />
                
                <div className="flex items-start gap-4">
                    <div className="h-11 w-11 rounded-2xl bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 shrink-0 group-hover:scale-110 transition-transform">
                        <AlertCircle className="h-5 w-5" />
                    </div>
                    <div>
                        <h2 className="text-lg font-bold text-white uppercase tracking-tight italic font-['Space_Grotesk']">You've Been Selected!</h2>
                        <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest mt-1">
                            For <span className="text-indigo-400">{app.program_title || `PROGRAM_${app.program_id?.substring(0, 8).toUpperCase()}`}</span>
                        </p>
                    </div>
                </div>

                <p className="text-xs text-zinc-400 leading-relaxed font-semibold">
                    This is a paid security engagement. If you accept, you'll be asked to review and sign
                    a Non-Disclosure Agreement before testing begins. You can decline if you're not available.
                </p>

                <div className="flex gap-3 pt-2">
                    <button
                        onClick={handleDecline}
                        disabled={!!loading}
                        className="flex-1 py-3 bg-white/5 hover:bg-red-500/10 text-red-500 hover:text-red-400 border border-white/5 rounded-xl transition-all flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-widest disabled:opacity-50"
                    >
                        {loading === 'decline' ? <Loader2 className="h-4 w-4 animate-spin" /> : <XCircle className="h-4 w-4" />}
                        Decline
                    </button>
                    <button
                        onClick={handleAccept}
                        disabled={!!loading}
                        className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold uppercase tracking-widest shadow-xl shadow-indigo-600/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                        {loading === 'accept' ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle className="h-4 w-4" />}
                        Accept
                    </button>
                </div>
                
                <button 
                    onClick={onClose} 
                    className="w-full text-center text-[10px] font-bold text-zinc-650 hover:text-zinc-400 uppercase tracking-widest transition-colors mt-2"
                >
                    Remind me later
                </button>
            </div>
        </div>
    );
}

// ---------------------------------------------------------------------------
// Filter bar
// ---------------------------------------------------------------------------
function FilterBar({ filters, onChange }) {
    const hasActive = filters.search || filters.status || filters.dateFrom || filters.dateTo;

    const clear = () => onChange({ search: '', status: '', dateFrom: '', dateTo: '' });

    return (
        <div className="relative z-30 flex flex-wrap items-center gap-3 p-4 bg-white/[0.02] border border-white/10 rounded-[24px]">
            {/* Program search */}
            <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-550 pointer-events-none" />
                <input
                    type="text"
                    placeholder="Search program…"
                    value={filters.search}
                    onChange={e => onChange({ ...filters, search: e.target.value })}
                    className="w-full pl-11 pr-4 py-3.5 bg-white/5 border border-white/5 rounded-xl text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-indigo-500/50 transition-colors"
                />
            </div>

            {/* Status filter */}
            <PremiumDropdown
                placeholder="All Statuses"
                icon={Filter}
                className="min-w-[200px]"
                buttonClassName="!py-3.5 !rounded-xl"
                options={[
                    { label: 'All Statuses', value: '' },
                    ...ALL_STATUSES.map(s => ({
                        label: s.replace('_', ' '),
                        value: s
                    }))
                ]}
                value={filters.status}
                onChange={val => onChange({ ...filters, status: val })}
            />

            {/* Date range pickers */}
            <div className="flex items-center gap-2 flex-1 min-w-[320px]">
                <PremiumDatePicker
                    placeholder="Applied From"
                    value={filters.dateFrom}
                    onChange={val => onChange({ ...filters, dateFrom: val })}
                />
                <span className="text-zinc-655 text-sm">→</span>
                <PremiumDatePicker
                    placeholder="Applied To"
                    value={filters.dateTo}
                    onChange={val => onChange({ ...filters, dateTo: val })}
                />
            </div>

            {hasActive && (
                <button
                    onClick={clear}
                    className="flex items-center gap-2 px-4 py-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition-colors text-xs font-semibold uppercase tracking-widest"
                >
                    <X className="h-3.5 w-3.5" /> Clear
                </button>
            )}
        </div>
    );
}

// ---------------------------------------------------------------------------
// Main page
// ---------------------------------------------------------------------------
export default function ResearcherApplicationList() {
    const [selectionModal, setSelectionModal] = useState(null);
    const [filters, setFilters] = useState({ search: '', status: '', dateFrom: '', dateTo: '' });
    const queryClient = useQueryClient();
    const navigate = useNavigate();

    const { data: applications, isLoading } = useQuery({
        queryKey: ['myApplications'],
        queryFn: async () => {
            const res = await applicationsApi.myApplications();
            return res.data;
        }
    });

    const filtered = useMemo(() => {
        if (!applications) return [];
        const searchMatched = fuzzyFilter(applications, filters.search, {
            keys: ['program_title', 'status', 'program_id'],
        });

        return searchMatched.filter(app => {
            if (filters.status && app.status !== filters.status) return false;
            if (filters.dateFrom) {
                const appDate = new Date(app.created_at);
                if (appDate < new Date(filters.dateFrom)) return false;
            }
            if (filters.dateTo) {
                const appDate = new Date(app.created_at);
                const toEnd = new Date(filters.dateTo);
                toEnd.setHours(23, 59, 59, 999);
                if (appDate > toEnd) return false;
            }
            return true;
        });
    }, [applications, filters]);

    const patchApp = (appId, patch) => {
        queryClient.setQueryData(['myApplications'], (old) => {
            if (!Array.isArray(old)) return old;
            return old.map(app => app.application_id === appId ? { ...app, ...patch } : app);
        });
        queryClient.invalidateQueries({ queryKey: ['myApplications'] });
    };

    const handleOpenNdaForAccepted = (app) => navigate(`/researcher/applications/${app.application_id}/nda`);

    if (isLoading) {
        return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;
    }

    const hasFilters = filters.search || filters.status || filters.dateFrom || filters.dateTo;

    return (
        <div className="space-y-6">
            <PageHeader
                title="My Applications"
                subtitle="Track program applications and complete NDA signatures"
                variant="premium"
            />

            {applications?.some(app => app.status === 'PENDING_ESCROW') && (
                <div className="p-5 rounded-[20px] bg-indigo-500/5 border border-indigo-500/20 flex items-start gap-4 backdrop-blur-sm">
                    <div className="h-10 w-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 flex-shrink-0">
                        <AlertCircle className="h-5 w-5" />
                    </div>
                    <div className="space-y-1">
                        <h4 className="text-sm font-bold text-white uppercase tracking-tight leading-none">NDA Signed Successfully!</h4>
                        <p className="text-xs font-semibold text-zinc-450 leading-relaxed">
                            Your identity has been revealed to the Organization. We are now waiting for the Organization to secure the bounty escrow funds. Access to the environment will be granted automatically once funds are held.
                        </p>
                    </div>
                </div>
            )}

            {selectionModal && (
                <SelectionDecisionModal
                    app={selectionModal}
                    onAccepted={async () => {
                        const appForNda = { ...selectionModal, status: 'ACCEPTED' };
                        patchApp(selectionModal.application_id, { status: 'ACCEPTED' });
                        setSelectionModal(null);
                        handleOpenNdaForAccepted(appForNda);
                    }}
                    onDeclined={() => {
                        patchApp(selectionModal.application_id, { status: 'WITHDRAWN' });
                        setSelectionModal(null);
                    }}
                    onClose={() => setSelectionModal(null)}
                />
            )}

            {applications && applications.length > 0 && (
                <FilterBar filters={filters} onChange={setFilters} />
            )}

            <PremiumCard className="!p-0 !rounded-[24px] overflow-hidden">
                {(!applications || applications.length === 0) ? (
                    <EmptyState
                        icon={Send}
                        title="No applications found"
                        description="You haven't applied to any bug bounty programs yet."
                        action={
                            <Link to="/programs" className="btn-primary mt-4 px-6 py-3 rounded-xl text-xs font-bold uppercase tracking-widest">
                                Discover Programs
                            </Link>
                        }
                    />
                ) : filtered.length === 0 ? (
                    <div className="py-20 flex flex-col items-center gap-4 text-center">
                        <div className="h-12 w-12 rounded-2xl bg-white/[0.02] border border-white/5 flex items-center justify-center text-zinc-500">
                            <Search className="h-6 w-6" />
                        </div>
                        <div>
                            <p className="text-white font-bold uppercase tracking-tight text-sm">No applications match your filters</p>
                            <p className="text-zinc-500 text-xs mt-1 font-semibold uppercase tracking-wider">Try adjusting or clearing your filters</p>
                        </div>
                    </div>
                ) : (
                    <>
                        {hasFilters && (
                            <div className="px-6 py-3.5 border-b border-white/5 bg-white/[0.01]">
                                <span className="text-xs text-zinc-500 font-semibold uppercase tracking-wider">
                                    Showing <span className="text-indigo-400 font-bold">{filtered.length}</span> of{' '}
                                    <span className="text-white font-bold">{applications.length}</span> applications
                                </span>
                            </div>
                        )}
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-white/[0.01] border-b border-white/5 text-[10px] font-bold uppercase tracking-widest text-zinc-500">
                                    <tr>
                                        <th className="px-6 py-4">Program</th>
                                        <th className="px-6 py-4">Status</th>
                                        <th className="px-6 py-4">Applied On</th>
                                        <th className="px-6 py-4 text-right">Next Step</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-white/5">
                                    {filtered.map((app) => (
                                        <tr key={app.application_id} className="group/row hover:bg-white/[0.02] transition-colors border-l-2 border-transparent hover:border-indigo-500">
                                            <td className="px-6 py-5">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-9 h-9 rounded-xl bg-white/[0.02] border border-white/5 flex items-center justify-center text-zinc-400 group-hover/row:text-indigo-400 transition-all shrink-0">
                                                        <Target size={16} className="text-indigo-400" />
                                                    </div>
                                                    <div>
                                                        <span className="font-semibold text-white font-mono uppercase tracking-tight text-sm">
                                                            {app.program_title || `PROGRAM_${app.program_id?.substring(0, 8).toUpperCase()}`}
                                                        </span>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-5"><StatusBadge status={app.status} /></td>
                                            <td className="px-6 py-5 text-xs text-zinc-400 font-bold tracking-wider font-mono">
                                                {new Date(app.created_at).toLocaleDateString()}
                                            </td>
                                            <td className="px-6 py-5 text-right">
                                                <ActionCell
                                                    app={app}
                                                    onReviewSelection={() => setSelectionModal(app)}
                                                    onSignNda={() => handleOpenNdaForAccepted(app)}
                                                />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </>
                )}
            </PremiumCard>
        </div>
    );
}

function ActionCell({ app, onReviewSelection, onSignNda }) {
    switch (app.status) {
        case 'SELECTED':
            return (
                <button
                    onClick={onReviewSelection}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-[10px] font-bold uppercase tracking-widest shadow-lg shadow-indigo-600/20 transition-all flex items-center gap-1.5 ml-auto animate-pulse"
                >
                    <AlertCircle className="h-3.5 w-3.5" /> Review Selection
                </button>
            );
        case 'ACCEPTED':
            return (
                <button
                    onClick={onSignNda}
                    className="px-4 py-2 rounded-xl bg-amber-600/20 border border-amber-500/40 text-amber-300 hover:bg-amber-600/30 transition-all text-[10px] font-bold uppercase tracking-widest flex items-center gap-1.5 ml-auto"
                >
                    <FileText className="h-3.5 w-3.5" /> Sign NDA
                </button>
            );
        case 'ACTIVE':
            return (
                <span className="inline-flex items-center text-emerald-400 text-[10px] font-bold uppercase tracking-widest gap-1.5 ml-auto">
                    <CheckCircle className="h-4 w-4" /> Active — NDA Signed
                </span>
            );
        case 'PENDING_ESCROW':
            return (
                <span className="inline-flex items-center text-indigo-400 text-[10px] font-bold uppercase tracking-widest gap-1.5 ml-auto animate-pulse">
                    <AlertCircle className="h-4 w-4" /> Awaiting Escrow
                </span>
            );
        case 'WITHDRAWN':
        case 'REJECTED':
            return (
                <span className="inline-flex items-center text-zinc-550 text-[10px] font-bold uppercase tracking-widest gap-1.5 ml-auto">
                    <XCircle className="h-4 w-4" /> Closed
                </span>
            );
        default:
            return (
                <span className="text-zinc-500 text-[10px] font-bold uppercase tracking-widest ml-auto inline-block">
                    Awaiting Review
                </span>
            );
    }
}
