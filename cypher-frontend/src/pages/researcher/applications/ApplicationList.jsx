import { useState, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { applicationsApi } from '../../../api';
import { PageHeader, StatusBadge, LoadingSpinner, EmptyState } from '../../../components/common';
import { Send, FileText, CheckCircle, XCircle, AlertCircle, ChevronDown, ChevronUp, Loader2, Search, Filter, X, Calendar } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { PremiumDropdown } from '../../../components/PremiumUI';
import { formatMoney } from '../../../utils/money';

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
            <div className="bg-[#0f1623] border border-indigo-900/40 rounded-2xl shadow-2xl w-full max-w-md p-8 space-y-6">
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
// Modal: Researcher is ACCEPTED — review & sign the NDA
// ---------------------------------------------------------------------------
function NDASignModal({ appId, ndaData, loading: isLoadingData, onSigned, onClose }) {
    const [expanded, setExpanded] = useState({ policy: true, bounty: true, nda: true });
    const [agreed, setAgreed] = useState(false);
    const [signing, setSigning] = useState(false);

    const toggle = (key) => setExpanded(prev => ({ ...prev, [key]: !prev[key] }));

    const handleSign = async () => {
        if (!agreed) return;
        setSigning(true);
        try {
            const res = await applicationsApi.signNda(appId);
            if (res.data?.status === 'PENDING_ESCROW') {
                toast.success('NDA Signed! Awaiting escrow funding from organization.');
            } else {
                toast.success('NDA signed! VPN credentials are now ready.');
            }
            onSigned();
        } catch (err) {
            toast.error(err.response?.data?.detail || 'Failed to sign NDA');
        } finally {
            setSigning(false);
        }
    };

    const bounty = ndaData?.bounty_structure || {};
    const policy = ndaData?.policy || {};

    const BountyRow = ({ label, color, range }) => (
        range ? (
            <div className="flex justify-between items-center py-2 px-3 rounded-lg bg-gray-800/50">
                <span className={`text-xs font-semibold ${color}`}>{label}</span>
                <span className="text-white text-sm font-mono">{formatMoney(range[0])} - {formatMoney(range[1])}</span>
            </div>
        ) : null
    );

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
            <div className="bg-[#0f1623] border border-indigo-900/40 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
                <div className="p-6 border-b border-gray-800 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <FileText className="h-5 w-5 text-indigo-400" />
                        <div>
                            <h2 className="text-lg font-bold text-white">Review & Sign NDA</h2>
                            <p className="text-sm text-gray-400">{ndaData?.program_title}</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-300 transition-colors text-sm">
                        ✕
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-6 space-y-4">
                    {isLoadingData ? (
                        <div className="space-y-3 py-4">
                            <div className="h-12 bg-white/5 rounded-xl animate-pulse" />
                            <div className="h-12 bg-white/5 rounded-xl animate-pulse" />
                            <div className="h-12 bg-white/5 rounded-xl animate-pulse" />
                            <div className="h-32 bg-white/5 rounded-xl animate-pulse mt-2" />
                        </div>
                    ) : null}
                    <div className={`space-y-4 ${isLoadingData ? 'hidden' : ''}`}>
                    <div className="border border-gray-800 rounded-xl overflow-hidden">
                        <button
                            onClick={() => toggle('policy')}
                            className="w-full flex justify-between items-center px-4 py-3 bg-gray-800/40 hover:bg-gray-800/60 transition-colors text-sm font-medium text-gray-200"
                        >
                            Program Policy & Testing Rules
                            {expanded.policy ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                        </button>
                        {expanded.policy && (
                            <div className="p-4 space-y-3 text-sm text-gray-300">
                                {policy.disclosure_policy && (
                                    <div>
                                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Disclosure Policy</p>
                                        <p className="leading-relaxed">{policy.disclosure_policy}</p>
                                    </div>
                                )}
                                {policy.testing_limitations && (
                                    <div>
                                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Testing Limitations</p>
                                        <p className="leading-relaxed">{policy.testing_limitations}</p>
                                    </div>
                                )}
                                <p className="text-xs text-gray-500">
                                    Public disclosure allowed:{' '}
                                    <span className={policy.allow_public_disclosure ? 'text-emerald-400' : 'text-red-400'}>
                                        {policy.allow_public_disclosure ? 'Yes' : 'No'}
                                    </span>
                                </p>
                            </div>
                        )}
                    </div>

                    <div className="border border-gray-800 rounded-xl overflow-hidden">
                        <button
                            onClick={() => toggle('bounty')}
                            className="w-full flex justify-between items-center px-4 py-3 bg-gray-800/40 hover:bg-gray-800/60 transition-colors text-sm font-medium text-gray-200"
                        >
                            Bounty Structure (EGP)
                            {expanded.bounty ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                        </button>
                        {expanded.bounty && (
                            <div className="p-4 space-y-2">
                                <BountyRow label="Low" color="text-blue-400" range={bounty.low} />
                                <BountyRow label="Medium" color="text-yellow-400" range={bounty.medium} />
                                <BountyRow label="High" color="text-orange-400" range={bounty.high} />
                                <BountyRow label="Critical" color="text-red-400" range={bounty.critical} />
                                {!Object.keys(bounty).length && (
                                    <p className="text-sm text-gray-500">Bounty configuration pending from organisation.</p>
                                )}
                            </div>
                        )}
                    </div>

                    <div className="border border-indigo-900/40 rounded-xl overflow-hidden">
                        <button
                            onClick={() => toggle('nda')}
                            className="w-full flex justify-between items-center px-4 py-3 bg-indigo-900/20 hover:bg-indigo-900/30 transition-colors text-sm font-medium text-indigo-200"
                        >
                            Non-Disclosure Agreement (Legal Document)
                            {expanded.nda ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                        </button>
                        {expanded.nda && (
                            <div className="p-4">
                                <pre className="text-xs text-gray-300 whitespace-pre-wrap font-mono leading-relaxed bg-black/20 p-4 rounded-lg max-h-60 overflow-y-auto">
                                    {ndaData?.nda_text}
                                </pre>
                            </div>
                        )}
                    </div>
                    </div>
                </div>

                <div className="p-6 border-t border-gray-800 space-y-4">
                    <label className="flex items-start gap-3 cursor-pointer group">
                        <input
                            type="checkbox"
                            checked={agreed}
                            onChange={(e) => setAgreed(e.target.checked)}
                            className="mt-0.5 h-4 w-4 rounded border-gray-600 bg-gray-800 text-indigo-500 focus:ring-indigo-500 cursor-pointer"
                        />
                        <span className="text-sm text-gray-300 group-hover:text-gray-100 transition-colors leading-relaxed">
                            I have read and agree to all terms of the Non-Disclosure Agreement and program policy.
                            I understand this is a legally binding agreement.
                        </span>
                    </label>

                    <button
                        onClick={handleSign}
                        disabled={!agreed || signing || isLoadingData}
                        className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold transition-colors flex items-center justify-center gap-2"
                    >
                        {signing ? (
                            <><Loader2 className="h-5 w-5 animate-spin" /> Signing…</>
                        ) : (
                            <><FileText className="h-5 w-5" /> I Agree and Sign NDA</>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
}

// ---------------------------------------------------------------------------
// Filter bar
// ---------------------------------------------------------------------------
function FilterBar({ filters, onChange, programOptions }) {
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
    const [ndaModal, setNdaModal] = useState(null);
    const [filters, setFilters] = useState({ search: '', status: '', dateFrom: '', dateTo: '' });
    const queryClient = useQueryClient();

    const { data: applications, isLoading } = useQuery({
        queryKey: ['myApplications'],
        queryFn: async () => {
            const res = await applicationsApi.myApplications();
            return res.data;
        }
    });

    const filtered = useMemo(() => {
        if (!applications) return [];
        return applications.filter(app => {
            if (filters.search) {
                const title = (app.program_title || '').toLowerCase();
                if (!title.includes(filters.search.toLowerCase())) return false;
            }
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

    const handleOpenNdaForAccepted = async (app) => {
        setNdaModal({ appId: app.application_id, ndaData: null, loading: true });
        try {
            const res = await applicationsApi.getNdaDetails(app.application_id);
            setNdaModal({ appId: app.application_id, ndaData: res.data, loading: false });
        } catch {
            toast.error('Failed to load NDA details');
            setNdaModal(null);
        }
    };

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
                        await handleOpenNdaForAccepted(appForNda);
                    }}
                    onDeclined={() => {
                        patchApp(selectionModal.application_id, { status: 'WITHDRAWN' });
                        setSelectionModal(null);
                    }}
                    onClose={() => setSelectionModal(null)}
                />
            )}
            {ndaModal && (
                <NDASignModal
                    appId={ndaModal.appId}
                    ndaData={ndaModal.ndaData}
                    loading={ndaModal.loading}
                    onSigned={() => {
                        patchApp(ndaModal.appId, { status: 'PENDING_ESCROW' });
                        setNdaModal(null);
                    }}
                    onClose={() => setNdaModal(null)}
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
                                <thead className="bg-[#111214] text-xs font-semibold text-gray-400 uppercase tracking-widest">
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
