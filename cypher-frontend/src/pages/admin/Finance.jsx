import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { DollarSign, CheckCircle, XCircle, TrendingUp, Users, Wallet, ArrowUpRight, ArrowDownLeft, ShieldCheck, Zap, Globe, Calendar } from 'lucide-react'
import { adminApi } from '../../api/index'
import { PageHeader, EmptyState, StatusBadge } from '../../components/common'
import { PremiumStatBox, PremiumShimmer, PremiumCard } from '../../components/PremiumUI'
import { toast } from 'react-toastify'
import { motion, AnimatePresence } from 'framer-motion'
import { ScrollReveal } from '../../components/animation'
import { formatMoney } from '../../utils/money'

export default function Finance() {
  const [period, setPeriod] = useState(30)
  const [tab, setTab] = useState('invoices')
  const [page, setPage] = useState(1)
  const qc = useQueryClient()

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-finance', period, page],
    queryFn: () => adminApi.getFinance({ period, page, page_size: 20 }),
    retry: false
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

  if (isError) {
    return (
      <div className="pb-20 space-y-6">
        <PageHeader title="Treasury Sync Offline" subtitle="The platform financial registry could not be synchronized." />
        <EmptyState
          icon={Wallet}
          title="Handshake failure"
          description="The decentralized ledger is currently unreachable. Please verify administrative clearance."
          action={<button onClick={() => refetch()} className="btn btn-primary flex items-center gap-2 text-xs">Retry Connection</button>}
        />
      </div>
    );
  }

  return (
    <div className="pb-20 space-y-6 leading-none">
      <ScrollReveal once={false} delay={0.05} distance={20}>
      <PageHeader
        title="Protocol Treasury"
        subtitle="Manage cross-platform capital movement, automated invoicing, and liquidity streams."
        actions={
          <div className="flex items-center gap-4 bg-black/40 border border-white/5 rounded-2xl p-2">
            <Calendar size={16} className="text-gray-600 ml-2" />
            <select className="bg-transparent border-none outline-none text-xs font-semibold text-white uppercase tracking-widest cursor-pointer pr-4" value={period} onChange={e => setPeriod(Number(e.target.value))}>
                <option value={7} className="bg-black">Last 7 Cycles</option>
                <option value={30} className="bg-black">Last 30 Cycles</option>
                <option value={90} className="bg-black">Quarterly Log</option>
                <option value={365} className="bg-black">Annual Overview</option>
            </select>
          </div>
        }
      />
      </ScrollReveal>

      {isLoading ? (
        <div className="space-y-6">
            <div className="grid grid-cols-4 gap-6 h-48">
                {Array(4).fill(0).map((_, i) => <PremiumShimmer key={i} className="rounded-2xl" />)}
            </div>
            <div className="grid grid-cols-4 gap-6 h-[500px]">
                <div className="col-span-3"><PremiumShimmer className="rounded-2xl" /></div>
                <div><PremiumShimmer className="rounded-2xl" /></div>
            </div>
        </div>
      ) : (
        <>
          <ScrollReveal once={false} delay={0.1} distance={20}>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <PremiumStatBox title="Total Revenue" value={formatMoney(summary.total_revenue)} icon={DollarSign} color="green" trend="STABLE" />
            <PremiumStatBox title="Platform Fees" value={formatMoney(summary.platform_fees)} icon={TrendingUp} color="indigo" trend="+12%" />
            <PremiumStatBox title="Pending Outflow" value={formatMoney(summary.pending_withdrawals_amount)} icon={ArrowUpRight} color="red" trend="URGENT" />
            <PremiumStatBox title="Active Wallets" value={summary.active_wallets ?? 0} icon={ShieldCheck} color="blue" trend="VERIFIED" />
          </div>
          </ScrollReveal>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Main content */}
            <div className="lg:col-span-3 space-y-6">
              <div className="flex gap-2 p-2 bg-black/40 border border-white/5 rounded-2xl w-fit">
                {['invoices', 'withdrawals'].map(t => (
                  <button
                    key={t}
                    onClick={() => { setTab(t); setPage(1) }}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                        tab === t ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' : 'text-zinc-500 hover:text-white'
                    }`}
                  >
                    {t === 'invoices' ? <Globe size={13} /> : <ArrowDownLeft size={13} />}
                    {t === 'invoices' ? 'Incoming' : 'Outgoing'}
                  </button>
                ))}
              </div>

              <PremiumCard title={tab === 'invoices' ? 'Global Revenue Stream' : 'Liquidity Disbursement Log'} icon={Zap}>
                <AnimatePresence mode="wait">
                  {tab === 'invoices' ? (
                    invoices.length === 0 ? (
                      <EmptyState icon={DollarSign} title="No activity" description="The revenue stream is currently silent in this period." />
                    ) : (
                      <div className="space-y-4">
                        {invoices.map(inv => (
                          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} key={inv.invoice_id} className="p-4 bg-white/[0.02] border border-white/5 rounded-2xl hover:border-emerald-500/20 transition-all flex items-center justify-between group">
                            <div className="flex items-center gap-4">
                                <div className="w-9 h-9 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-500 font-semibold text-xs group-hover:rotate-12 transition-all">INV</div>
                                <div>
                                    <div className="text-sm font-semibold text-white">{inv.org_name}</div>
                                    <div className="text-xs text-gray-500">{inv.program_title}</div>
                                </div>
                            </div>
                            <div className="flex items-center gap-6">
                                <div className="text-right">
                                    <div className="text-sm font-semibold text-emerald-400">{formatMoney(inv.amount)}</div>
                                    <div className="text-xs text-gray-500">{new Date(inv.issued_at).toLocaleDateString()}</div>
                                </div>
                                <StatusBadge status={inv.status} />
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    )
                  ) : (
                    withdrawals.length === 0 ? (
                      <EmptyState icon={DollarSign} title="No disbursements" description="Execution queue is currently clear." />
                    ) : (
                      <div className="space-y-4">
                        {withdrawals.map(w => (
                          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} key={w.withdrawal_id} className="p-4 bg-white/[0.02] border border-white/5 rounded-2xl hover:border-amber-500/20 transition-all flex items-center justify-between group">
                            <div className="flex items-center gap-4">
                                <div className="w-9 h-9 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-500 font-semibold text-xs group-hover:rotate-12 transition-transform">WDR</div>
                                <div>
                                    <div className="text-sm font-semibold text-white">{w.researcher_name ?? 'Node Agent'}</div>
                                    <div className="text-xs text-gray-500">{w.method} transfer</div>
                                </div>
                            </div>
                            <div className="flex items-center gap-6">
                                <div className="text-right">
                                    <div className="text-sm font-semibold text-amber-500">{formatMoney(w.amount)}</div>
                                    <div className="text-xs text-gray-500">{new Date(w.created_at).toLocaleDateString()}</div>
                                </div>
                                {w.status === 'PENDING' ? (
                                    <div className="flex gap-2">
                                        <button onClick={() => withdrawalMutation.mutate({ id: w.withdrawal_id, approved: true })} className="p-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 rounded-xl hover:bg-emerald-500 hover:text-white transition-all"><CheckCircle size={16} /></button>
                                        <button onClick={() => withdrawalMutation.mutate({ id: w.withdrawal_id, approved: false })} className="p-2 bg-red-500/10 border border-red-500/20 text-red-500 rounded-xl hover:bg-red-500 hover:text-white transition-all"><XCircle size={16} /></button>
                                    </div>
                                ) : <StatusBadge status={w.status} />}
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    )
                  )}
                </AnimatePresence>
              </PremiumCard>
            </div>

            {/* Leaderboard sidebar */}
            <div className="space-y-6">
              <PremiumCard 
                title="Top Organizations" 
                icon={TrendingUp}
                className="!p-4 sm:!p-6"
                titleClassName="!text-sm lg:!text-xs xl:!text-base"
              >
                <div className="space-y-6">
                  {topOrgs.length === 0 ? (
                    <div className="opacity-10 py-10 text-center"><DollarSign size={40} className="mx-auto" /></div>
                  ) : topOrgs.map((o, i) => (
                    <div key={i} className="flex justify-between items-center bg-white/[0.02] border border-white/5 rounded-2xl p-4 hover:border-emerald-500/20 transition-all gap-2 min-w-0">
                      <span className="text-xs font-semibold text-zinc-300 uppercase tracking-tighter truncate min-w-0 flex-1">{o.org_name}</span>
                      <span className="text-xs font-semibold text-emerald-400 tracking-tighter shrink-0">{formatMoney(o.total_paid)}</span>
                    </div>
                  ))}
                </div>
              </PremiumCard>

              <PremiumCard 
                title="High-Earning Agents" 
                icon={Users}
                className="!p-4 sm:!p-6"
                titleClassName="!text-sm lg:!text-xs xl:!text-base"
              >
                <div className="space-y-6">
                  {topResearchers.length === 0 ? (
                    <div className="opacity-10 py-10 text-center"><Users size={40} className="mx-auto" /></div>
                  ) : topResearchers.map((r, i) => (
                    <div key={i} className="flex justify-between items-center bg-white/[0.02] border border-white/5 rounded-2xl p-4 hover:border-indigo-500/20 transition-all gap-2 min-w-0">
                      <span className="text-xs font-semibold text-zinc-300 uppercase tracking-tighter truncate min-w-0 flex-1">{r.username || r.alias}</span>
                      <span className="text-xs font-semibold text-indigo-400 tracking-tighter shrink-0">{formatMoney(r.total_earned)}</span>
                    </div>
                  ))}
                </div>
              </PremiumCard>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
