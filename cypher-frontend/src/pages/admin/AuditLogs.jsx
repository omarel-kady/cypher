import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ChevronDown, ChevronRight, ScrollText, Search, Calendar } from 'lucide-react'
import { adminApi } from '../../api/index'
import { PageHeader, LoadingSpinner, EmptyState } from '../../components/common'
import { ScrollReveal } from '../../components/animation';

/* ─── Color map by action prefix ─────────────────────────── */
function actionStyle(action = '') {
  const a = action.toUpperCase()
  if (a.includes('DELETE') || a.includes('BAN') || a.includes('REJECT') || a.includes('FAIL'))
    return { from: 'rgba(239,68,68,0.25)', to: 'rgba(239,68,68,0.02)', accent: '#ff4d4d', border: 'rgba(239,68,68,0.4)' }
  if (a.includes('CREATE') || a.includes('REGISTER') || a.includes('SUBMIT') || a.includes('PUBLISH'))
    return { from: 'rgba(16,185,129,0.25)', to: 'rgba(16,185,129,0.02)', accent: '#4ade80', border: 'rgba(16,185,129,0.4)' }
  if (a.includes('UPDATE') || a.includes('EDIT') || a.includes('CHANGE') || a.includes('MODIFY'))
    return { from: 'rgba(14,165,233,0.25)', to: 'rgba(14,165,233,0.02)', accent: '#38bdf8', border: 'rgba(14,165,233,0.4)' }
  if (a.includes('LOGIN') || a.includes('AUTH') || a.includes('MFA') || a.includes('PASSWORD'))
    return { from: 'rgba(167,139,250,0.25)', to: 'rgba(167,139,250,0.02)', accent: '#a78bfa', border: 'rgba(167,139,250,0.4)' }
  if (a.includes('APPROVE') || a.includes('VERIFY') || a.includes('ACCEPT') || a.includes('RESOLVE'))
    return { from: 'rgba(251,191,36,0.22)', to: 'rgba(251,191,36,0.02)', accent: '#fbbf24', border: 'rgba(251,191,36,0.4)' }
  // default — indigo
  return { from: 'rgba(94,106,210,0.22)', to: 'rgba(94,106,210,0.02)', accent: '#828fff', border: 'rgba(94,106,210,0.3)' }
}

export default function AuditLogs() {
  const [page, setPage]       = useState(1)
  const [search, setSearch]   = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo]     = useState('')
  const [expanded, setExpanded] = useState(null)

  const { data, isLoading } = useQuery({
    queryKey: ['admin-audit-logs', page, search, dateFrom, dateTo],
    queryFn: () => adminApi.getAuditLogs({
      page, page_size: 50,
      search:    search   || undefined,
      date_from: dateFrom || undefined,
      date_to:   dateTo   || undefined,
    }),
  })

  const logs  = data?.data?.items ?? []
  const total = data?.data?.total  ?? 0
  const pages = data?.data?.pages  ?? 1

  return (
    <div className="space-y-6 pb-12">
      <ScrollReveal once={false} delay={0.05} distance={20}>
      <PageHeader title="Audit Log Explorer" subtitle={`${total} total events`} />
      </ScrollReveal>

      {/* ── Filters ─────────────────────────────────────────── */}
      <div className="flex flex-wrap gap-3 items-end">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
          <input
            className="input w-full pl-9 bg-[#111214] border-white/10"
            placeholder="Search action e.g. TRIAGE_ACCEPTED…"
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1) }}
          />
        </div>
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-zinc-300 shrink-0" />
          <input type="date" className="input text-sm bg-[#111214] border-white/10 text-white" value={dateFrom}
            onChange={e => { setDateFrom(e.target.value); setPage(1) }} />
          <span className="text-zinc-400 text-sm">—</span>
          <input type="date" className="input text-sm bg-[#111214] border-white/10 text-white" value={dateTo}
            onChange={e => { setDateTo(e.target.value); setPage(1) }} />
        </div>
        <button className="btn-secondary text-sm border-white/10" onClick={() => { setSearch(''); setDateFrom(''); setDateTo(''); setPage(1) }}>
          Clear
        </button>
      </div>

      {/* ── Log Rows ─────────────────────────────────────────── */}
      {isLoading ? (
        <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
      ) : logs.length === 0 ? (
        <EmptyState icon={ScrollText} title="No audit events" description="No events match your filters." />
      ) : (
        <div className="audit-log-list animate-fadeIn">
          {logs.map(log => {
            const s = actionStyle(log.action)
            const isOpen = expanded === log.log_id

            return (
              <div key={log.log_id} className="audit-row-wrap">
                {/* ── Main row ── */}
                <button
                  className="audit-row"
                  style={{
                    background: `linear-gradient(90deg, ${s.from} 0%, ${s.to} 55%, #111214 100%)`,
                    borderColor: s.border,
                  }}
                  onClick={() => setExpanded(isOpen ? null : log.log_id)}
                >
                  {/* Accent bar left edge */}
                  <div className="audit-row-bar" style={{ background: s.accent, width: '4px' }} />

                  {/* Chevron */}
                  <div className="text-gray-400 shrink-0">
                    {isOpen
                      ? <ChevronDown size={14} />
                      : <ChevronRight size={14} />}
                  </div>

                  {/* Action pill */}
                  <code
                    className="audit-action-pill shrink-0"
                    style={{ background: `${s.from}`, color: s.accent, border: `1px solid ${s.accent}44` }}
                  >
                    {log.action}
                  </code>

                  {/* User */}
                  <div className="min-w-0 flex-1">
                    {log.full_name ? (
                      <div>
                        <span className="text-sm font-bold text-white">{log.full_name}</span>
                        <span className="text-xs ml-2 text-zinc-400 font-semibold uppercase tracking-tight">{log.email}</span>
                      </div>
                    ) : (
                      <span className="text-sm font-bold text-gray-500">System</span>
                    )}
                  </div>

                  {/* Target */}
                  {log.target_entity && (
                    <span className="audit-meta-chip hidden md:inline-flex bg-[#1a1b1e] border-white/5 text-gray-300 font-bold">
                      {log.target_entity}
                      {log.target_entity_id ? ` · ${log.target_entity_id.slice(0, 6)}…` : ''}
                    </span>
                  )}

                  {/* IP */}
                  <span className="audit-ip hidden lg:block text-gray-400 font-medium">{log.ip_address ?? '—'}</span>

                  {/* Timestamp */}
                  <span className="audit-ts shrink-0 text-zinc-300 font-semibold uppercase tracking-tighter">{new Date(log.timestamp).toLocaleString()}</span>
                </button>

                {/* ── Expanded payload ── */}
                {isOpen && (
                  <div className="audit-detail" style={{ borderColor: s.border }}>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <div className="text-xs font-semibold mb-2" style={{ color: s.accent }}>Before</div>
                        <pre className="audit-pre">
                          {log.old_payload ? JSON.stringify(log.old_payload, null, 2) : 'null'}
                        </pre>
                      </div>
                      <div>
                        <div className="text-xs font-semibold mb-2" style={{ color: s.accent }}>After</div>
                        <pre className="audit-pre">
                          {log.new_payload ? JSON.stringify(log.new_payload, null, 2) : 'null'}
                        </pre>
                      </div>
                    </div>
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
    </div>
  )
}
