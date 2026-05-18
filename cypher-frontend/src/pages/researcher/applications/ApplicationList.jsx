import { useState, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { applicationsApi } from '../../../api';
import { PageHeader, StatusBadge, LoadingSpinner, EmptyState } from '../../../components/common';
import { Send, FileText, CheckCircle, XCircle, AlertCircle, Loader2, Search, Filter, X, Calendar } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { PremiumDropdown } from '../../../components/PremiumUI';
import { fuzzyFilter } from '../../../utils/fuzzySearch';

const ALL_STATUSES = ['PENDING', 'SELECTED', 'ACCEPTED', 'ACTIVE', 'PENDING_ESCROW', 'WITHDRAWN', 'REJECTED'];

// ---------------------------------------------------------------------------
// Modal: Researcher has been SELECTED — accept or decline
// ---------------------------------------------------------------------------
function SelectionDecisionModal({ app, onAccepted, onDeclined, onClose }) {
    const [loading, setLoading] = useState(null);

    const handleAccept = async () => {
        setLoading('accept');
        try {
            await applicationsApi.accept(app.application_id);
            toast.success('Selection accepted! Review the NDA below before signing.');
            onAccepted();
        } catch (err) {
            toast.error(err.response?.data?.detail || 'Failed to accept selection');
        } finally {
            setLoading(null);
        }
    };

    const handleDecline = async () => {
        setLoading('decline');
        try {
            await applicationsApi.reject(app.application_id);
            toast.info('Selection declined. The organisation has been notified.');
            onDeclined();
        } catch (err) {
            toast.error(err.response?.data?.detail || 'Failed to decline selection');
        } finally {
            setLoading(null);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
            <div className="bg-[#0f1623] border border-indigo-900/40 rounded-2xl shadow-2xl w-full max-w-md p-5 space-y-6">
                <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-indigo-500/20 flex items-center justify-center">
                        <AlertCircle className="h-5 w-5 text-indigo-400" />
                    </div>
                    <div>
                        <h2 className="text-lg font-bold text-white">You've Been Selected!</h2>
                        <p className="text-sm text-gray-400">
                            An organisation wants you for <span className="text-indigo-300 font-medium">{app.program_title}</span>
                        </p>
                    </div>
                </div>

                <p className="text-sm text-gray-300 leading-relaxed">
                    This is a paid security engagement. If you accept, you'll be asked to review and sign
                    a Non-Disclosure Agreement before testing begins. You can decline if you're not available.
                </p>

                <div className="flex gap-3 pt-2">
                    <button
                        onClick={handleDecline}
                        disabled={!!loading}
                        className="flex-1 py-2.5 rounded-lg border border-red-500/40 text-red-400 hover:bg-red-500/10 transition-colors text-sm font-medium flex items-center justify-center gap-2"
                    >
                        {loading === 'decline' ? <Loader2 className="h-4 w-4 animate-spin" /> : <XCircle className="h-4 w-4" />}
                        Decline
                    </button>
                    <button
                        onClick={handleAccept}
                        disabled={!!loading}
                        className="flex-1 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white transition-colors text-sm font-medium flex items-center justify-center gap-2"
                    >
                        {loading === 'accept' ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle className="h-4 w-4" />}
                        Accept
                    </button>
                </div>

                <button onClick={onClose} className="w-full text-xs text-gray-500 hover:text-gray-300 transition-colors">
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
        <div className="bg-gray-900/60 border border-gray-800 rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap gap-3 items-center">
                {/* Program search */}
                <div className="relative flex-1 min-w-[180px]">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500 pointer-events-none" />
                    <input
                        type="text"
                        placeholder="Search program…"
                        value={filters.search}
                        onChange={e => onChange({ ...filters, search: e.target.value })}
                        className="w-full pl-9 pr-4 py-2 bg-gray-800/60 border border-gray-700 rounded-xl text-sm text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 transition-colors"
                    />
                </div>

                {/* Status filter */}
                <PremiumDropdown
                    placeholder="All Statuses"
                    icon={Filter}
                    className="min-w-[180px]"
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

                {/* Date from */}
                <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500 pointer-events-none" />
                    <input
                        type="date"
                        value={filters.dateFrom}
                        onChange={e => onChange({ ...filters, dateFrom: e.target.value })}
                        className="pl-9 pr-3 py-2 bg-gray-800/60 border border-gray-700 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors [color-scheme:dark]"
                    />
                </div>

                <span className="text-gray-600 text-sm hidden sm:block">→</span>

                {/* Date to */}
                <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500 pointer-events-none" />
                    <input
                        type="date"
                        value={filters.dateTo}
                        onChange={e => onChange({ ...filters, dateTo: e.target.value })}
                        className="pl-9 pr-3 py-2 bg-gray-800/60 border border-gray-700 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors [color-scheme:dark]"
                    />
                </div>

                {hasActive && (
                    <button
                        onClick={clear}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition-colors text-sm"
                    >
                        <X className="h-3.5 w-3.5" /> Clear
                    </button>
                )}
            </div>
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
            />

            {applications?.some(app => app.status === 'PENDING_ESCROW') && (
                <div className="p-4 rounded-xl bg-indigo-500/10 border border-indigo-500/30 flex items-start gap-3">
                    <AlertCircle className="h-5 w-5 text-indigo-400 mt-0.5 flex-shrink-0" />
                    <p className="text-sm text-indigo-200">
                        <strong>NDA Signed Successfully!</strong> Your identity has been revealed to the Organization. We are now waiting for the Organization to secure the bounty escrow funds. Access to the environment will be granted automatically once funds are held.
                    </p>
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

            <div className="card overflow-hidden">
                {(!applications || applications.length === 0) ? (
                    <EmptyState
                        icon={Send}
                        title="No applications found"
                        description="You haven't applied to any bug bounty programs yet."
                        action={<Link to="/programs" className="btn-primary mt-2">Discover Programs</Link>}
                    />
                ) : filtered.length === 0 ? (
                    <div className="py-16 flex flex-col items-center gap-3 text-center">
                        <Search className="h-10 w-10 text-gray-600" />
                        <p className="text-gray-400 font-medium">No applications match your filters</p>
                        <p className="text-gray-600 text-sm">Try adjusting or clearing your filters</p>
                    </div>
                ) : (
                    <>
                        {hasFilters && (
                            <div className="px-6 py-3 border-b border-gray-800 bg-gray-900/40">
                                <span className="text-xs text-gray-500">
                                    Showing <span className="text-indigo-400 font-semibold">{filtered.length}</span> of{' '}
                                    <span className="text-white font-semibold">{applications.length}</span> applications
                                </span>
                            </div>
                        )}
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-[#111214] text-xs text-gray-500">
                                    <tr>
                                        <th className="px-6 py-4">Program</th>
                                        <th className="px-6 py-4">Status</th>
                                        <th className="px-6 py-4">Applied On</th>
                                        <th className="px-6 py-4 text-right">Next Step</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-white/5">
                                    {filtered.map((app) => (
                                        <tr key={app.application_id} className="hover:bg-white/[0.02] transition-colors border-l-2 border-transparent hover:border-indigo-500">
                                            <td className="px-6 py-5 font-semibold text-white font-mono uppercase tracking-tight">
                                                {app.program_title || `PROGRAM_${app.program_id?.substring(0, 8).toUpperCase()}`}
                                            </td>
                                            <td className="px-6 py-5"><StatusBadge status={app.status} /></td>
                                            <td className="px-6 py-5 text-xs text-gray-300 font-bold">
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
            </div>
        </div>
    );
}

function ActionCell({ app, onReviewSelection, onSignNda }) {
    switch (app.status) {
        case 'SELECTED':
            return (
                <button
                    onClick={onReviewSelection}
                    className="btn-primary py-1.5 px-3 text-xs flex items-center gap-1.5 ml-auto animate-pulse"
                >
                    <AlertCircle className="h-3.5 w-3.5" /> Review Selection
                </button>
            );
        case 'ACCEPTED':
            return (
                <button
                    onClick={onSignNda}
                    className="py-1.5 px-3 rounded-lg bg-amber-600/20 border border-amber-500/40 text-amber-300 hover:bg-amber-600/30 transition-colors text-xs flex items-center gap-1.5 ml-auto"
                >
                    <FileText className="h-3.5 w-3.5" /> Sign NDA
                </button>
            );
        case 'ACTIVE':
            return (
                <span className="inline-flex items-center text-emerald-400 text-xs font-medium gap-1">
                    <CheckCircle className="h-4 w-4" /> Active — NDA Signed
                </span>
            );
        case 'PENDING_ESCROW':
            return (
                <span className="inline-flex items-center text-indigo-400 text-xs font-medium gap-1 animate-pulse">
                    <AlertCircle className="h-4 w-4" /> Awaiting Escrow
                </span>
            );
        case 'WITHDRAWN':
        case 'REJECTED':
            return (
                <span className="inline-flex items-center text-gray-500 text-xs gap-1">
                    <XCircle className="h-4 w-4" /> Closed
                </span>
            );
        default:
            return <span className="text-gray-500 text-xs">Awaiting Review</span>;
    }
}
