import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Building2, CheckCircle, XCircle, Search } from 'lucide-react'
import { adminApi, orgsApi } from '../../api/index'
import { PageHeader, LoadingSpinner, EmptyState, StatusBadge } from '../../components/common'
import { toast } from 'react-toastify'

const STATUS_TABS = ['All', 'PENDING', 'SUBMITTED', 'VERIFIED', 'REJECTED']

function statusStyle(s) {
    const map = {
        VERIFIED:  { bg: 'rgba(16,185,129,0.12)', border: 'rgba(16,185,129,0.25)', color: '#34d399' },
        SUBMITTED: { bg: 'rgba(94,106,210,0.12)', border: 'rgba(94,106,210,0.25)', color: '#828fff' },
        PENDING:   { bg: 'rgba(251,191,36,0.12)', border: 'rgba(251,191,36,0.25)', color: '#fbbf24' },
        REJECTED:  { bg: 'rgba(239,68,68,0.12)',  border: 'rgba(239,68,68,0.25)',  color: '#f87171' },
    }
    return map[s] ?? { bg: 'rgba(255,255,255,0.05)', border: 'rgba(255,255,255,0.1)', color: 'var(--text-3)' }
}

export default function Organizations() {
    const [activeTab, setActiveTab] = useState('All')
    const [search, setSearch]       = useState('')
    const [page, setPage]           = useState(1)
    const [modal, setModal]         = useState(null)
    const [feedback, setFeedback]   = useState('')
    const qc = useQueryClient()

    const { data, isLoading } = useQuery({
        queryKey: ['admin-organizations', activeTab, search, page],
        queryFn: () => adminApi.getOrganizations({
            page,
            page_size: 20,
            verified_status: activeTab === 'All' ? undefined : activeTab,
            search: search || undefined,
        }),
    })

    const orgs  = data?.data?.items ?? []
    const total = data?.data?.total  ?? 0
    const pages = data?.data?.pages  ?? 1

    const reviewMutation = useMutation({
        mutationFn: ({ orgId, approved, feedback }) =>
            orgsApi.adminVerify(orgId, { approved, admin_feedback: feedback }),
        onSuccess: (_, vars) => {
            toast.success(vars.approved ? 'Organization verified' : 'Organization rejected')
            setModal(null)
            setFeedback('')
            qc.invalidateQueries(['admin-organizations'])
        },
        onError: err => toast.error(err.response?.data?.detail || 'Action failed'),
    })

    return (
        <div className="space-y-6 pb-12">
            <PageHeader title="Organization Management" subtitle={`${total} total organizations`} />

            {/* ── Tabs ─────────────────────────────────────────────── */}
            <div className="flex gap-1 border-b border-gray-800">
                {STATUS_TABS.map(tab => (
                    <button
                        key={tab}
                        onClick={() => { setActiveTab(tab); setPage(1) }}
                        className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                            activeTab === tab
                                ? 'border-indigo-500 text-indigo-400'
                                : 'border-transparent text-gray-400 hover:text-gray-300'
                        }`}
                    >
                        {tab}
                    </button>
                ))}
            </div>

            {/* ── Search ───────────────────────────────────────────── */}
            <div className="relative max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500 pointer-events-none" />
                <input
                    className="input pl-9 w-full text-sm"
                    placeholder="Search by name or owner email…"
                    value={search}
                    onChange={e => { setSearch(e.target.value); setPage(1) }}
                />
            </div>

            {/* ── Cards ────────────────────────────────────────────── */}
            {isLoading ? (
                <div className="flex justify-center py-12"><LoadingSpinner size="lg" /></div>
            ) : orgs.length === 0 ? (
                <EmptyState icon={Building2} title="No organizations found" description="Adjust filters to see organizations." />
            ) : (
                <div className="orgs-card-grid animate-fadeIn">
                    {orgs.map(org => {
                        const st = statusStyle(org.verified_status)
                        return (
                            <div key={org.org_id} className="org-card">
                                {/* Top: logo + name */}
                                <div className="org-card-top">
                                    {org.logo_url
                                        ? <img src={org.logo_url} alt="" className="org-card-logo" />
                                        : <div className="org-card-logo-placeholder">{org.name[0]}</div>
                                    }
                                    <div style={{ minWidth: 0 }}>
                                        <div className="org-card-name">{org.name}</div>
                                        <div className="org-card-meta">{org.industry ?? '—'}</div>
                                    </div>
                                </div>

                                {/* Status badge */}
                                <div>
                                    <span
                                        style={{
                                            background: st.bg,
                                            border: `1px solid ${st.border}`,
                                            color: st.color,
                                            fontSize: 10,
                                            fontWeight: 700,
                                            padding: '2px 8px',
                                            borderRadius: 6,
                                            letterSpacing: '0.05em',
                                        }}
                                    >
                                        {org.verified_status}
                                    </span>
                                </div>

                                {/* Meta rows */}
                                <div className="org-card-row">
                                    <span style={{ color: 'var(--text-4)', fontSize: 12 }}>Owner</span>
                                    <span style={{ color: 'var(--text-3)', fontSize: 12 }}>{org.owner_name}</span>
                                </div>
                                <div className="org-card-row">
                                    <span style={{ color: 'var(--text-4)', fontSize: 12 }}>Programs</span>
                                    <span style={{ color: 'var(--text-3)', fontSize: 12, fontWeight: 600 }}>{org.program_count}</span>
                                </div>
                                <div className="org-card-row">
                                    <span style={{ color: 'var(--text-4)', fontSize: 12 }}>Joined</span>
                                    <span style={{ color: 'var(--text-4)', fontSize: 12 }}>{new Date(org.created_at).toLocaleDateString()}</span>
                                </div>

                                {/* Actions */}
                                {org.verified_status === 'SUBMITTED' && (
                                    <div className="org-card-actions">
                                        <button
                                            className="btn-primary text-xs flex-1 flex items-center justify-center gap-1"
                                            onClick={() => setModal({ org, action: 'verify' })}
                                        >
                                            <CheckCircle size={12} /> Verify
                                        </button>
                                        <button
                                            className="btn-danger text-xs flex-1 flex items-center justify-center gap-1"
                                            onClick={() => setModal({ org, action: 'reject' })}
                                        >
                                            <XCircle size={12} /> Reject
                                        </button>
                                    </div>
                                )}
                            </div>
                        )
                    })}
                </div>
            )}

            {/* ── Pagination ─────────────────────────────────────── */}
            {pages > 1 && (
                <div className="flex justify-center gap-2">
                    <button className="btn-secondary" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
                    <span className="text-gray-400 text-sm self-center">Page {page} of {pages}</span>
                    <button className="btn-secondary" disabled={page >= pages} onClick={() => setPage(p => p + 1)}>Next</button>
                </div>
            )}

            {/* ── Confirmation Modal ─────────────────────────────── */}
            {modal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="card max-w-md w-full space-y-4 p-6">
                        <h3 className="text-white font-semibold text-lg">
                            {modal.action === 'verify' ? 'Verify Organization' : 'Reject Organization'}
                        </h3>
                        <p className="text-gray-400 text-sm">
                            {modal.action === 'verify'
                                ? `Confirm verification of "${modal.org.name}".`
                                : `Reject "${modal.org.name}"? They will be notified.`}
                        </p>
                        {modal.action === 'reject' && (
                            <textarea
                                className="input w-full h-24 resize-none"
                                placeholder="Rejection reason (optional)…"
                                value={feedback}
                                onChange={e => setFeedback(e.target.value)}
                            />
                        )}
                        <div className="flex justify-end gap-3">
                            <button className="btn-secondary" onClick={() => { setModal(null); setFeedback('') }}>Cancel</button>
                            <button
                                className={modal.action === 'verify' ? 'btn-primary' : 'btn-danger'}
                                disabled={reviewMutation.isPending}
                                onClick={() => reviewMutation.mutate({ orgId: modal.org.org_id, approved: modal.action === 'verify', feedback })}
                            >
                                {reviewMutation.isPending ? 'Saving…' : (modal.action === 'verify' ? 'Verify' : 'Reject')}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
