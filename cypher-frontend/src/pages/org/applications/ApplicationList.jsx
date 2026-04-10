import { useState, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { programsApi, applicationsApi, usersApi } from '../../../api';
import { PageHeader, StatusBadge, LoadingSpinner, EmptyState } from '../../../components/common';
import { Users, CheckCircle, XCircle, Star, Bug, Target, Mail, UserPlus, ChevronLeft, ChevronRight, Lock } from 'lucide-react';
import { toast } from 'react-toastify';

function StatPill({ icon: Icon, label, value, color = 'text-gray-300' }) {
    return (
        <div className="flex items-center gap-1.5 text-xs">
            <Icon className={`h-3.5 w-3.5 ${color}`} />
            <span className="text-gray-500">{label}:</span>
            <span className={`font-semibold ${color}`}>{value ?? '—'}</span>
        </div>
    );
}

function ResearcherCard({ app, onSelect, onReject, onCancelSelection }) {
    const r = app.researcher || {};
    const revealed = app.identity_revealed;

    return (
        <tr className="hover:bg-gray-800/20 transition-colors">
            {/* Anonymous alias / revealed identity */}
            <td className="px-6 py-4">
                <div className="flex items-center gap-3">
                    {revealed && r.profile_pic_url ? (
                        <img
                            src={r.profile_pic_url}
                            alt={r.real_name}
                            className="h-9 w-9 rounded-full object-cover border border-indigo-700/40 shrink-0"
                        />
                    ) : (
                        <div className="h-9 w-9 rounded-full bg-gradient-to-br from-indigo-600/40 to-purple-600/40 border border-indigo-700/40 flex items-center justify-center text-sm font-bold text-indigo-300 shrink-0">
                            {revealed ? (r.real_name?.[0] ?? '?') : '🛡'}
                        </div>
                    )}
                    <div>
                        {revealed ? (
                            <>
                                <p className="text-white font-semibold text-sm">{r.real_name}</p>
                                <p className="text-indigo-400 text-xs flex items-center gap-1">
                                    <Mail className="h-3 w-3" />{r.real_email}
                                </p>
                            </>
                        ) : (
                            <>
                                <p className="text-white font-semibold text-sm font-mono">{r.hacker_alias}</p>
                                <p className="text-gray-500 text-xs">Identity hidden until NDA signed</p>
                            </>
                        )}
                    </div>
                </div>
            </td>

            {/* Stat pills */}
            <td className="px-6 py-4">
                <div className="space-y-1.5">
                    <StatPill
                        icon={Star}
                        label="Reputation"
                        value={r.reputation_score ? `${r.reputation_score} pts` : '0 pts'}
                        color="text-amber-400"
                    />
                    <StatPill
                        icon={Bug}
                        label="Bugs Found"
                        value={r.bugs_found ?? 0}
                        color="text-emerald-400"
                    />
                    <StatPill
                        icon={Target}
                        label="Report Accuracy"
                        value={r.cvss_accuracy_pct != null ? `${r.cvss_accuracy_pct}%` : 'No data'}
                        color="text-blue-400"
                    />
                </div>
            </td>

            {/* Expertise / country */}
            <td className="px-6 py-4 text-gray-400 text-sm">
                <div className="space-y-0.5">
                    {r.expertise_area && <p className="text-gray-300 text-xs font-medium">{r.expertise_area}</p>}
                    {r.country && <p className="text-gray-500 text-xs">{r.country}</p>}
                </div>
            </td>

            <td className="px-6 py-4 text-gray-400 text-sm">
                {new Date(app.created_at).toLocaleDateString()}
            </td>

            <td className="px-6 py-4"><StatusBadge status={app.status} /></td>

            <td className="px-6 py-4 text-right space-x-2">
                {app.status === 'PENDING' && (
                    <>
                        <button
                            onClick={() => onSelect(app.application_id)}
                            className="btn-primary py-1 px-3 text-xs"
                        >
                            Select & Send NDA
                        </button>
                        <button
                            onClick={() => onReject(app.application_id)}
                            className="btn-secondary py-1 px-3 text-xs hover:bg-red-900/30 hover:text-red-400 border-red-900/50"
                        >
                            Reject
                        </button>
                    </>
                )}
                {app.status === 'SELECTED' && (
                    <div className="flex flex-col items-end gap-1.5">
                        <span className="text-amber-400 text-xs font-medium flex items-center gap-1">
                            <span className="h-2 w-2 rounded-full bg-amber-400 animate-pulse" />
                            Awaiting researcher
                        </span>
                        <button
                            onClick={() => onCancelSelection(app.application_id)}
                            className="text-xs text-red-400 hover:text-red-300 underline underline-offset-2 transition-colors"
                        >
                            Cancel selection
                        </button>
                    </div>
                )}
                {app.status === 'ACCEPTED' && (
                    <span className="text-indigo-400 text-xs font-medium flex items-center gap-1 justify-end">
                        <span className="h-2 w-2 rounded-full bg-indigo-400 animate-pulse" />
                        Signing NDA…
                    </span>
                )}
                {(app.status === 'ACTIVE' || revealed) && (
                    <span className="text-emerald-400 text-xs font-medium flex items-center gap-1 justify-end">
                        <CheckCircle className="h-4 w-4" /> Engaged
                    </span>
                )}
                {app.status === 'WITHDRAWN' && (
                    <span className="text-red-400 text-xs flex items-center gap-1 justify-end">
                        <XCircle className="h-4 w-4" /> Researcher declined
                    </span>
                )}
            </td>
        </tr>
    );
}

// ---------------------------------------------------------------------------
// Road B — VIP Fast-Track: Browse & invite top researchers for PRIVATE programs
// ---------------------------------------------------------------------------
function ResearcherBrowserModal({ programId, existingApplications, onClose, onInvited }) {
    const [page, setPage] = useState(1);
    const [invitedIds, setInvitedIds] = useState(() => {
        // Pre-populate with researchers who already have active applications
        const active = (existingApplications || [])
            .filter(a => !['REJECTED', 'WITHDRAWN'].includes(a.status))
            .map(a => a.researcher?.researcher_id)
            .filter(Boolean);
        return new Set(active);
    });
    const [inviting, setInviting] = useState(null);

    const PAGE_SIZE = 10;
    const { data, isLoading } = useQuery({
        queryKey: ['topResearchers', page],
        queryFn: async () => {
            const res = await usersApi.getTopResearchers({ page, page_size: PAGE_SIZE });
            return res.data;
        },
    });

    const researchers = data?.items || [];
    const totalPages = data?.pages || 1;

    const handleInvite = async (researcherId) => {
        setInviting(researcherId);
        try {
            await applicationsApi.directInvite(programId, researcherId);
            toast.success('Invitation sent — awaiting researcher\'s decision.');
            setInvitedIds(prev => new Set([...prev, researcherId]));
            onInvited();
        } catch (err) {
            toast.error(err.response?.data?.detail || 'Failed to send invitation');
        } finally {
            setInviting(null);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
            <div className="bg-[#0f1623] border border-indigo-900/40 rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col">
                {/* Header */}
                <div className="p-6 border-b border-gray-800 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-full bg-indigo-500/20 flex items-center justify-center">
                            <UserPlus className="h-5 w-5 text-indigo-400" />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-white">Invite Top Researchers</h2>
                            <p className="text-sm text-gray-400">Browse anonymized profiles — identities revealed after NDA signing</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-300 transition-colors text-sm">✕</button>
                </div>

                {/* Body */}
                <div className="flex-1 overflow-y-auto p-6">
                    {isLoading ? (
                        <div className="flex justify-center py-12"><LoadingSpinner /></div>
                    ) : researchers.length === 0 ? (
                        <EmptyState icon={Users} title="No researchers found" description="No researchers are registered on the platform yet." />
                    ) : (
                        <div className="space-y-3">
                            {researchers.map((r) => {
                                const alreadyInvited = invitedIds.has(r.researcher_id);
                                const isThisInviting = inviting === r.researcher_id;
                                return (
                                    <div
                                        key={r.researcher_id}
                                        className="flex items-center gap-4 p-4 rounded-xl border border-gray-800 bg-gray-900/40 hover:bg-gray-800/40 transition-colors"
                                    >
                                        {/* Avatar */}
                                        <div className="h-10 w-10 rounded-full bg-gradient-to-br from-indigo-600/40 to-purple-600/40 border border-indigo-700/40 flex items-center justify-center text-sm font-bold text-indigo-300 shrink-0">
                                            🛡
                                        </div>

                                        {/* Info */}
                                        <div className="flex-1 min-w-0">
                                            <p className="text-white font-semibold text-sm font-mono">{r.hacker_alias}</p>
                                            <div className="flex flex-wrap gap-3 mt-1.5">
                                                <StatPill icon={Star} label="Rep" value={`${r.reputation_score} pts`} color="text-amber-400" />
                                                <StatPill icon={Bug} label="Bugs" value={r.bugs_found ?? 0} color="text-emerald-400" />
                                                <StatPill icon={Target} label="Accuracy" value={r.cvss_accuracy_pct != null ? `${r.cvss_accuracy_pct}%` : 'No data'} color="text-blue-400" />
                                                {r.expertise_area && (
                                                    <span className="text-xs text-gray-400">{r.expertise_area}</span>
                                                )}
                                                {r.country && (
                                                    <span className="text-xs text-gray-500">{r.country}</span>
                                                )}
                                            </div>
                                        </div>

                                        {/* Action */}
                                        {alreadyInvited ? (
                                            <span className="text-xs text-emerald-400 font-medium flex items-center gap-1 shrink-0">
                                                <CheckCircle className="h-3.5 w-3.5" /> Invited
                                            </span>
                                        ) : (
                                            <button
                                                onClick={() => handleInvite(r.researcher_id)}
                                                disabled={isThisInviting}
                                                className="shrink-0 py-1.5 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-medium transition-colors flex items-center gap-1.5"
                                            >
                                                {isThisInviting ? (
                                                    <span className="h-3.5 w-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                                                ) : (
                                                    <UserPlus className="h-3.5 w-3.5" />
                                                )}
                                                Invite
                                            </button>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* Pagination footer */}
                {totalPages > 1 && (
                    <div className="p-4 border-t border-gray-800 flex items-center justify-between">
                        <button
                            onClick={() => setPage(p => Math.max(1, p - 1))}
                            disabled={page === 1}
                            className="flex items-center gap-1 text-sm text-gray-400 hover:text-white disabled:opacity-30 transition-colors"
                        >
                            <ChevronLeft className="h-4 w-4" /> Previous
                        </button>
                        <span className="text-xs text-gray-500">Page {page} of {totalPages}</span>
                        <button
                            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                            disabled={page === totalPages}
                            className="flex items-center gap-1 text-sm text-gray-400 hover:text-white disabled:opacity-30 transition-colors"
                        >
                            Next <ChevronRight className="h-4 w-4" />
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}

export default function OrgApplicationList() {
    const [searchParams] = useSearchParams();
    const programParam = searchParams.get('program');
    const [selectedProgram, setSelectedProgram] = useState(programParam || '');
    const [showBrowser, setShowBrowser] = useState(false);
    const queryClient = useQueryClient();

    const { data: programsData, isLoading: isProgramsLoading } = useQuery({
        queryKey: ['orgPrograms', 1],
        queryFn: async () => {
            const res = await programsApi.list({ page: 1, page_size: 100 });
            return res.data;
        }
    });

    const programs = programsData?.items || [];

    useEffect(() => {
        if (programs.length > 0 && !selectedProgram) {
            const match = programParam && programs.find(p => p.program_id === programParam);
            setSelectedProgram(match ? programParam : programs[0].program_id);
        }
    }, [programs, selectedProgram, programParam]);

    const { data: applications, isLoading: isAppsLoading } = useQuery({
        queryKey: ['orgApplications', selectedProgram],
        queryFn: async () => {
            if (!selectedProgram) return [];
            const res = await applicationsApi.listForProgram(selectedProgram);
            return res.data;
        },
        enabled: !!selectedProgram
    });

    const STATUS_MAP = { select: 'SELECTED', reject: 'REJECTED', cancelSelection: 'PENDING' };

    const applyOptimisticUpdate = (appId, action) => {
        const newStatus = STATUS_MAP[action];
        if (!newStatus) return;
        queryClient.setQueryData(['orgApplications', selectedProgram], (old) => {
            if (!Array.isArray(old)) return old;
            return old.map(app =>
                app.application_id === appId ? { ...app, status: newStatus } : app
            );
        });
    };

    const handleAction = async (appId, action) => {
        try {
            if (action === 'select') {
                await applicationsApi.select(appId);
                toast.success('Researcher selected. Notification sent — awaiting their decision.');
            } else if (action === 'reject') {
                await applicationsApi.reject(appId);
                toast.success('Application rejected.');
            } else if (action === 'cancelSelection') {
                await applicationsApi.cancelSelection(appId);
                toast.success('Selection cancelled. Application returned to pending.');
            }
            // Instantly update the UI, then sync from server in background
            applyOptimisticUpdate(appId, action);
            queryClient.invalidateQueries({ queryKey: ['orgApplications', selectedProgram] });
        } catch (err) {
            toast.error(err.response?.data?.detail || err.userMessage || `Failed to ${action} application`);
        }
    };

    if (isProgramsLoading) {
        return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;
    }

    const selectedProgramObj = programs.find(p => p.program_id === selectedProgram);
    const isPrivate = selectedProgramObj?.visibility === 'PRIVATE';

    const pending = applications?.filter(a => a.status === 'PENDING') ?? [];
    const others = applications?.filter(a => a.status !== 'PENDING') ?? [];
    const sorted = [...pending, ...others];

    return (
        <div>
            <PageHeader
                title="Researcher Applications"
                subtitle="Review anonymous applicant profiles and select researchers. Identities are hidden until NDA is signed."
            />

            {programs.length === 0 ? (
                <div className="card">
                    <EmptyState
                        icon={Users}
                        title="No programs available"
                        description="You need to create a program before receiving applications."
                    />
                </div>
            ) : (
                <div className="space-y-6">
                    <div className="card p-6">
                        <label className="block text-sm font-medium text-gray-300 mb-2">Select Program</label>
                        <div className="flex items-center gap-4 flex-wrap">
                            <select
                                value={selectedProgram}
                                onChange={(e) => setSelectedProgram(e.target.value)}
                                className="input max-w-md"
                            >
                                {programs.map(p => (
                                    <option key={p.program_id} value={p.program_id}>{p.title}</option>
                                ))}
                            </select>

                            {/* Road B: Invite button for PRIVATE programs */}
                            {isPrivate && (
                                <button
                                    onClick={() => setShowBrowser(true)}
                                    className="flex items-center gap-2 py-2 px-4 rounded-lg bg-indigo-600/20 border border-indigo-500/40 text-indigo-300 hover:bg-indigo-600/30 hover:text-indigo-200 transition-colors text-sm font-medium"
                                >
                                    <Lock className="h-4 w-4" />
                                    <UserPlus className="h-4 w-4" />
                                    Invite Researchers
                                </button>
                            )}
                        </div>

                        {isPrivate && (
                            <p className="mt-2 text-xs text-indigo-400/70 flex items-center gap-1">
                                <Lock className="h-3 w-3" />
                                Private program — researchers must be directly invited
                            </p>
                        )}
                    </div>

                    <div className="card overflow-hidden">
                        {isAppsLoading ? (
                            <div className="flex justify-center py-12"><LoadingSpinner /></div>
                        ) : (!sorted || sorted.length === 0) ? (
                            <EmptyState
                                icon={Users}
                                title="No applications yet"
                                description={isPrivate
                                    ? "Use the 'Invite Researchers' button above to directly invite top researchers."
                                    : "This program has not received any applications."}
                            />
                        ) : (
                            <div>
                                <table className="w-full text-left text-sm">
                                    <thead className="bg-gray-800/50 text-gray-400">
                                        <tr>
                                            <th className="px-6 py-4 font-medium">Anonymous Researcher</th>
                                            <th className="px-6 py-4 font-medium">Platform Stats</th>
                                            <th className="px-6 py-4 font-medium">Expertise</th>
                                            <th className="px-6 py-4 font-medium">Applied On</th>
                                            <th className="px-6 py-4 font-medium">Status</th>
                                            <th className="px-6 py-4 font-medium text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-800">
                                        {sorted.map((app) => (
                                            <ResearcherCard
                                                key={app.application_id}
                                                app={app}
                                                onSelect={(id) => handleAction(id, 'select')}
                                                onReject={(id) => handleAction(id, 'reject')}
                                                onCancelSelection={(id) => handleAction(id, 'cancelSelection')}
                                            />
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Road B Modal */}
            {showBrowser && (
                <ResearcherBrowserModal
                    programId={selectedProgram}
                    existingApplications={applications || []}
                    onClose={() => setShowBrowser(false)}
                    onInvited={() => queryClient.invalidateQueries({ queryKey: ['orgApplications', selectedProgram] })}
                />
            )}
        </div>
    );
}
