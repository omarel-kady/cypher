import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { DollarSign, CheckCircle, XCircle, TrendingUp, Users } from 'lucide-react'
import { adminApi } from '../../api/index'
import { PageHeader, LoadingSpinner, EmptyState, StatusBadge, StatCard } from '../../components/common'
import { toast } from 'react-toastify'

export default function Finance() {
  const [period, setPeriod] = useState(30)
  const [tab, setTab] = useState('invoices')
  const [page, setPage] = useState(1)
  const qc = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['admin-finance', period, page],
    queryFn: () => adminApi.getFinance({ period, page, page_size: 20 }),
  })

  const finance = data?.data ?? {}
  const summary = finance.summary ?? {}
  const invoices = finance.invoices?.items ?? []
  const withdrawals = finance.withdrawals?.items ?? []
  const topOrgs = finance.top_orgs ?? []
  const topResearchers = finance.top_researchers ?? []

  const withdrawalMutation = useMutation({
    mutationFn: ({ id, approved }) => adminApi.setWithdrawalStatus(id, { approved }),
    onSuccess: (_, { approved }) => {
      toast.success(approved ? 'Withdrawal approved' : 'Withdrawal rejected')
      qc.invalidateQueries(['admin-finance'])
    },
    onError: err => toast.error(err.response?.data?.detail || 'Action failed'),
  })

  return (
    <div className="space-y-6">
      <PageHeader
        title="Financial Overview"
        actions={
          <select className="input" value={period} onChange={e => setPeriod(Number(e.target.value))}>
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
            <option value={365}>Last year</option>
          </select>
        }
      />

      {/* Summary strip */}
      {isLoading ? (
        <div className="flex justify-center py-8"><LoadingSpinner size="lg" /></div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard title="Total Revenue" value={`$${summary.total_revenue?.toLocaleString() ?? 0}`} icon={DollarSign} color="green" />
            <StatCard title="Platform Fees" value={`$${summary.platform_fees?.toLocaleString() ?? 0}`} icon={TrendingUp} color="indigo" />
            <StatCard title="Pending Withdrawals" value={`$${summary.pending_withdrawals_amount?.toLocaleString() ?? 0}`} icon={DollarSign} color="yellow" />
            <StatCard title="Active Wallets" value={summary.active_wallets ?? 0} icon={Users} color="blue" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Main content */}
            <div className="lg:col-span-3 space-y-4">
              {/* Tabs */}
              <div className="flex gap-2 border-b border-white/10">
                {['invoices', 'withdrawals'].map(t => (
                  <button
                    key={t}
                    onClick={() => { setTab(t); setPage(1) }}
                    className={`px-4 py-2 text-sm font-medium capitalize rounded-t transition-colors ${
                      tab === t ? 'bg-indigo-600 text-white' : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>

              <div className="card overflow-x-auto">
                {tab === 'invoices' ? (
                  invoices.length === 0 ? (
                    <EmptyState icon={DollarSign} title="No invoices" description="No invoices in this period." />
                  ) : (
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-white/10 text-left text-gray-400">
                          <th className="pb-3 pr-4">Organization</th>
                          <th className="pb-3 pr-4">Program</th>
                          <th className="pb-3 pr-4">Amount</th>
                          <th className="pb-3 pr-4">Status</th>
                          <th className="pb-3 pr-4">Issued</th>
                          <th className="pb-3">Paid</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {invoices.map(inv => (
                          <tr key={inv.invoice_id} className="hover:bg-white/5">
                            <td className="py-3 pr-4 text-white font-medium">{inv.org_name}</td>
                            <td className="py-3 pr-4 text-gray-400 text-xs">{inv.program_title}</td>
                            <td className="py-3 pr-4 text-green-400 font-medium">${inv.amount.toLocaleString()}</td>
                            <td className="py-3 pr-4"><StatusBadge status={inv.status} /></td>
                            <td className="py-3 pr-4 text-gray-500 text-xs">{new Date(inv.issued_at).toLocaleDateString()}</td>
                            <td className="py-3 text-gray-500 text-xs">{inv.paid_at ? new Date(inv.paid_at).toLocaleDateString() : '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )
                ) : (
                  withdrawals.length === 0 ? (
                    <EmptyState icon={DollarSign} title="No withdrawals" description="No withdrawal requests found." />
                  ) : (
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-white/10 text-left text-gray-400">
                          <th className="pb-3 pr-4">Researcher</th>
                          <th className="pb-3 pr-4">Amount</th>
                          <th className="pb-3 pr-4">Method</th>
                          <th className="pb-3 pr-4">Status</th>
                          <th className="pb-3 pr-4">Requested</th>
                          <th className="pb-3">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {withdrawals.map(w => (
                          <tr key={w.withdrawal_id} className="hover:bg-white/5">
                            <td className="py-3 pr-4 text-white font-medium">{w.researcher_name ?? '—'}</td>
                            <td className="py-3 pr-4 text-yellow-400 font-medium">${w.amount.toLocaleString()} {w.currency}</td>
                            <td className="py-3 pr-4 text-gray-400 text-xs">{w.method}</td>
                            <td className="py-3 pr-4"><StatusBadge status={w.status} /></td>
                            <td className="py-3 pr-4 text-gray-500 text-xs">{new Date(w.created_at).toLocaleDateString()}</td>
                            <td className="py-3">
                              {w.status === 'PENDING' && (
                                <div className="flex gap-2">
                                  <button
                                    className="btn-primary text-xs flex items-center gap-1"
                                    disabled={withdrawalMutation.isPending}
                                    onClick={() => withdrawalMutation.mutate({ id: w.withdrawal_id, approved: true })}
                                  >
                                    <CheckCircle className="h-3 w-3" /> Approve
                                  </button>
                                  <button
                                    className="btn-danger text-xs flex items-center gap-1"
                                    disabled={withdrawalMutation.isPending}
                                    onClick={() => withdrawalMutation.mutate({ id: w.withdrawal_id, approved: false })}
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
                  )
                )}
              </div>
            </div>

            {/* Leaderboard sidebar */}
            <div className="space-y-4">
              <div className="card">
                <h3 className="text-white font-semibold text-sm mb-3">Top Organizations</h3>
                <div className="space-y-2">
                  {topOrgs.length === 0 ? (
                    <p className="text-gray-500 text-xs">No data</p>
                  ) : topOrgs.map((o, i) => (
                    <div key={i} className="flex justify-between items-center text-sm">
                      <span className="text-gray-300 truncate max-w-[120px]">{o.org_name}</span>
                      <span className="text-green-400 font-medium">${o.total_paid.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="card">
                <h3 className="text-white font-semibold text-sm mb-3">Top Researchers</h3>
                <div className="space-y-2">
                  {topResearchers.length === 0 ? (
                    <p className="text-gray-500 text-xs">No data</p>
                  ) : topResearchers.map((r, i) => (
                    <div key={i} className="flex justify-between items-center text-sm">
                      <span className="text-gray-300 truncate max-w-[120px]">{r.alias}</span>
                      <span className="text-indigo-400 font-medium">${r.total_earned.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
