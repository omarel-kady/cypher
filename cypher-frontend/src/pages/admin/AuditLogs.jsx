import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ChevronDown, ChevronRight, ScrollText } from 'lucide-react'
import { adminApi } from '../../api/index'
import { PageHeader, LoadingSpinner, EmptyState } from '../../components/common'

export default function AuditLogs() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [expanded, setExpanded] = useState(null)

  const { data, isLoading } = useQuery({
    queryKey: ['admin-audit-logs', page, search, dateFrom, dateTo],
    queryFn: () => adminApi.getAuditLogs({
      page,
      page_size: 50,
      search: search || undefined,
      date_from: dateFrom || undefined,
      date_to: dateTo || undefined,
    }),
  })

  const logs = data?.data?.items ?? []
  const total = data?.data?.total ?? 0
  const pages = data?.data?.pages ?? 1

  return (
    <div className="space-y-6">
      <PageHeader title="Audit Log Explorer" subtitle={`${total} total events`} />

      {/* Filters */}
      <div className="card flex flex-wrap gap-3 items-end">
        <div className="flex-1 min-w-[180px]">
          <label className="block text-xs text-gray-400 mb-1">Search action</label>
          <input
            className="input w-full"
            placeholder="e.g. TRIAGE_ACCEPTED"
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1) }}
          />
        </div>
        <div>
          <label className="block text-xs text-gray-400 mb-1">From</label>
          <input type="date" className="input" value={dateFrom}
            onChange={e => { setDateFrom(e.target.value); setPage(1) }} />
        </div>
        <div>
          <label className="block text-xs text-gray-400 mb-1">To</label>
          <input type="date" className="input" value={dateTo}
            onChange={e => { setDateTo(e.target.value); setPage(1) }} />
        </div>
        <button className="btn-secondary" onClick={() => { setSearch(''); setDateFrom(''); setDateTo(''); setPage(1) }}>
          Clear
        </button>
      </div>

      {/* Table */}
      <div className="card overflow-x-auto">
        {isLoading ? (
          <div className="flex justify-center py-12"><LoadingSpinner size="lg" /></div>
        ) : logs.length === 0 ? (
          <EmptyState icon={ScrollText} title="No audit events" description="No events match your filters." />
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 text-left text-gray-400">
                <th className="pb-3 pr-4 w-6"></th>
                <th className="pb-3 pr-4">Timestamp</th>
                <th className="pb-3 pr-4">User</th>
                <th className="pb-3 pr-4">Action</th>
                <th className="pb-3 pr-4">Target</th>
                <th className="pb-3">IP Address</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {logs.map(log => (
                <>
                  <tr
                    key={log.log_id}
                    className="hover:bg-white/5 cursor-pointer"
                    onClick={() => setExpanded(expanded === log.log_id ? null : log.log_id)}
                  >
                    <td className="py-3 pr-4 text-gray-500">
                      {expanded === log.log_id
                        ? <ChevronDown className="h-4 w-4" />
                        : <ChevronRight className="h-4 w-4" />}
                    </td>
                    <td className="py-3 pr-4 text-gray-300 whitespace-nowrap">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td className="py-3 pr-4">
                      {log.full_name ? (
                        <div>
                          <div className="text-white text-xs font-medium">{log.full_name}</div>
                          <div className="text-gray-500 text-xs">{log.email}</div>
                        </div>
                      ) : (
                        <span className="text-gray-500">System</span>
                      )}
                    </td>
                    <td className="py-3 pr-4">
                      <code className="text-indigo-400 text-xs bg-indigo-500/10 px-2 py-0.5 rounded">
                        {log.action}
                      </code>
                    </td>
                    <td className="py-3 pr-4 text-gray-400 text-xs">
                      {log.target_entity && (
                        <span>{log.target_entity}{log.target_entity_id ? ` · ${log.target_entity_id.slice(0, 8)}…` : ''}</span>
                      )}
                    </td>
                    <td className="py-3 text-gray-500 text-xs font-mono">{log.ip_address ?? '—'}</td>
                  </tr>
                  {expanded === log.log_id && (
                    <tr key={`${log.log_id}-detail`} className="bg-white/3">
                      <td colSpan={6} className="px-6 py-4">
                        <div className="grid grid-cols-2 gap-4 text-xs">
                          <div>
                            <div className="text-gray-400 mb-1 font-medium">Before</div>
                            <pre className="bg-black/30 rounded p-3 text-gray-300 overflow-x-auto max-h-48">
                              {log.old_payload ? JSON.stringify(log.old_payload, null, 2) : 'null'}
                            </pre>
                          </div>
                          <div>
                            <div className="text-gray-400 mb-1 font-medium">After</div>
                            <pre className="bg-black/30 rounded p-3 text-gray-300 overflow-x-auto max-h-48">
                              {log.new_payload ? JSON.stringify(log.new_payload, null, 2) : 'null'}
                            </pre>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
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
