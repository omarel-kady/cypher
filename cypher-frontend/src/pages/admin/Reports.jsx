import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { FileText, ExternalLink } from 'lucide-react'
import { adminApi } from '../../api/index'
import { PageHeader, LoadingSpinner, EmptyState, StatusBadge, SeverityBadge } from '../../components/common'
import { toast } from 'react-toastify'

const STATUS_TABS = ['All', 'SUBMITTED', 'IN_REVIEW', 'ACCEPTED', 'REJECTED', 'RESOLVED']
const SEVERITIES = ['', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'NONE']

export default function Reports() {
  const [activeTab, setActiveTab] = useState('All')
  const [severity, setSeverity] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const navigate = useNavigate()
  const qc = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['admin-reports', activeTab, severity, search, page],
    queryFn: () => adminApi.getReports({
      page,
      page_size: 20,
      status: activeTab === 'All' ? undefined : activeTab,
      severity: severity || undefined,
      search: search || undefined,
    }),
  })

  const reports = data?.data?.items ?? []
  const total = data?.data?.total ?? 0
  const pages = data?.data?.pages ?? 1

  return (
    <div className="space-y-6">
      <PageHeader title="Report Management" subtitle={`${total} total reports`} />

      {/* Tabs */}
      <div className="flex gap-1 border-b border-white/10 pb-0">
        {STATUS_TABS.map(tab => (
          <button
            key={tab}
            onClick={() => { setActiveTab(tab); setPage(1) }}
            className={`px-4 py-2 text-sm font-medium rounded-t transition-colors ${
              activeTab === tab
                ? 'bg-indigo-600 text-white'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            {tab === 'All' ? 'All' : tab.replace('_', ' ')}
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <input
          className="input flex-1 min-w-[200px]"
          placeholder="Search by title or program…"
          value={search}
          onChange={e => { setSearch(e.target.value); setPage(1) }}
        />
        <select className="input" value={severity} onChange={e => { setSeverity(e.target.value); setPage(1) }}>
          <option value="">All Severities</option>
          {SEVERITIES.filter(Boolean).map(s => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="card overflow-x-auto">
        {isLoading ? (
          <div className="flex justify-center py-12"><LoadingSpinner size="lg" /></div>
        ) : reports.length === 0 ? (
          <EmptyState icon={FileText} title="No reports found" description="Adjust your filters to see reports." />
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 text-left text-gray-400">
                <th className="pb-3 pr-4">Report</th>
                <th className="pb-3 pr-4">Program</th>
                <th className="pb-3 pr-4">Researcher</th>
                <th className="pb-3 pr-4">Status</th>
                <th className="pb-3 pr-4">Triage</th>
                <th className="pb-3 pr-4">Bugs</th>
                <th className="pb-3 pr-4">Submitted</th>
                <th className="pb-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {reports.map(r => (
                <tr key={r.report_id} className="hover:bg-white/5">
                  <td className="py-3 pr-4">
                    <div className="text-white font-medium max-w-[200px] truncate">{r.title}</div>
                    {r.is_locked && (
                      <span className="text-xs text-red-400 font-medium">Locked</span>
                    )}
                  </td>
                  <td className="py-3 pr-4 text-gray-400 text-xs max-w-[140px] truncate">{r.program_title}</td>
                  <td className="py-3 pr-4">
                    <div className="text-gray-300 text-xs">{r.researcher_name}</div>
                    <div className="text-gray-500 text-xs">{r.researcher_alias}</div>
                  </td>
                  <td className="py-3 pr-4"><StatusBadge status={r.status} /></td>
                  <td className="py-3 pr-4">
                    {r.triage_decision
                      ? <StatusBadge status={r.triage_decision} />
                      : <span className="text-gray-600 text-xs">—</span>}
                  </td>
                  <td className="py-3 pr-4 text-gray-400 text-center">{r.total_bugs}</td>
                  <td className="py-3 pr-4 text-gray-500 text-xs">
                    {r.submitted_at ? new Date(r.submitted_at).toLocaleDateString() : '—'}
                  </td>
                  <td className="py-3">
                    <button
                      className="btn-secondary text-xs flex items-center gap-1"
                      onClick={() => navigate(`/triage/reports/${r.report_id}`)}
                    >
                      <ExternalLink className="h-3 w-3" /> View
                    </button>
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
    </div>
  )
}
