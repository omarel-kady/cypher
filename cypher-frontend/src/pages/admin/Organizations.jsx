import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Building2, CheckCircle, XCircle } from 'lucide-react'
import { adminApi, orgsApi } from '../../api/index'
import { PageHeader, LoadingSpinner, EmptyState, StatusBadge } from '../../components/common'
import { toast } from 'react-toastify'

const STATUS_TABS = ['All', 'PENDING', 'SUBMITTED', 'VERIFIED', 'REJECTED']

export default function Organizations() {
  const [activeTab, setActiveTab] = useState('All')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [modal, setModal] = useState(null) // { org, action: 'verify'|'reject' }
  const [feedback, setFeedback] = useState('')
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

  const orgs = data?.data?.items ?? []
  const total = data?.data?.total ?? 0
  const pages = data?.data?.pages ?? 1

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
    <div className="space-y-6">
      <PageHeader title="Organization Management" subtitle={`${total} total organizations`} />

      {/* Tabs */}
      <div className="flex gap-1 border-b border-white/10">
        {STATUS_TABS.map(tab => (
          <button
            key={tab}
            onClick={() => { setActiveTab(tab); setPage(1) }}
            className={`px-4 py-2 text-sm font-medium rounded-t transition-colors ${
              activeTab === tab ? 'bg-indigo-600 text-white' : 'text-gray-400 hover:text-white'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Search */}
      <input
        className="input w-full max-w-md"
        placeholder="Search by name or owner email…"
        value={search}
        onChange={e => { setSearch(e.target.value); setPage(1) }}
      />

      {/* Table */}
      <div className="card overflow-x-auto">
        {isLoading ? (
          <div className="flex justify-center py-12"><LoadingSpinner size="lg" /></div>
        ) : orgs.length === 0 ? (
          <EmptyState icon={Building2} title="No organizations found" description="Adjust filters to see organizations." />
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 text-left text-gray-400">
                <th className="pb-3 pr-4">Organization</th>
                <th className="pb-3 pr-4">Owner</th>
                <th className="pb-3 pr-4">Industry</th>
                <th className="pb-3 pr-4">Status</th>
                <th className="pb-3 pr-4">Programs</th>
                <th className="pb-3 pr-4">Joined</th>
                <th className="pb-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {orgs.map(org => (
                <tr key={org.org_id} className="hover:bg-white/5">
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-2">
                      {org.logo_url
                        ? <img src={org.logo_url} alt="" className="h-7 w-7 rounded object-cover" />
                        : <div className="h-7 w-7 rounded bg-indigo-600/30 flex items-center justify-center text-indigo-400 text-xs font-bold">{org.name[0]}</div>
                      }
                      <span className="text-white font-medium">{org.name}</span>
                    </div>
                  </td>
                  <td className="py-3 pr-4">
                    <div className="text-gray-300 text-xs">{org.owner_name}</div>
                    <div className="text-gray-500 text-xs">{org.owner_email}</div>
                  </td>
                  <td className="py-3 pr-4 text-gray-400 text-xs">{org.industry ?? '—'}</td>
                  <td className="py-3 pr-4"><StatusBadge status={org.verified_status} /></td>
                  <td className="py-3 pr-4 text-gray-400 text-center">{org.program_count}</td>
                  <td className="py-3 pr-4 text-gray-500 text-xs">
                    {new Date(org.created_at).toLocaleDateString()}
                  </td>
                  <td className="py-3">
                    {org.verified_status === 'SUBMITTED' && (
                      <div className="flex gap-2">
                        <button
                          className="btn-primary text-xs flex items-center gap-1"
                          onClick={() => setModal({ org, action: 'verify' })}
                        >
                          <CheckCircle className="h-3 w-3" /> Verify
                        </button>
                        <button
                          className="btn-danger text-xs flex items-center gap-1"
                          onClick={() => setModal({ org, action: 'reject' })}
                        >
                          <XCircle className="h-3 w-3" /> Reject
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {pages > 1 && (
        <div className="flex justify-center gap-2">
          <button className="btn-secondary" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
          <span className="text-gray-400 text-sm self-center">Page {page} of {pages}</span>
          <button className="btn-secondary" disabled={page >= pages} onClick={() => setPage(p => p + 1)}>Next</button>
        </div>
      )}

      {/* Confirmation Modal */}
      {modal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="card max-w-md w-full mx-4 space-y-4">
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
                onClick={() => reviewMutation.mutate({
                  orgId: modal.org.org_id,
                  approved: modal.action === 'verify',
                  feedback,
                })}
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
