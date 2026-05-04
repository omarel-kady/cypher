import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { DollarSign, CheckCircle, XCircle, TrendingUp, Users, Wallet, ArrowUpRight, ArrowDownLeft, ShieldCheck, Zap, Globe, Calendar } from 'lucide-react'
import { adminApi } from '../../api/index'
import { PageHeader, EmptyState, StatusBadge } from '../../components/common'
import { PremiumStatBox, PremiumShimmer, PremiumCard } from '../../components/PremiumUI'
import { toast } from 'react-toastify'
import { motion, AnimatePresence } from 'framer-motion'
import { ScrollReveal } from '../../components/animation'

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
      <div className="pb-20 space-y-10">
        <PageHeader title="Treasury Sync Offline" subtitle="The platform financial registry could not be synchronized." />
        <EmptyState 
          icon={Wallet} 
          title="Handshake failure" 
          description="The decentralized ledger is currently unreachable. Please verify administrative clearance."
          action={<button onClick={() => refetch()} className="px-6 py-2 bg-indigo-600 text-white rounded-xl font-semibold text-xs uppercase tracking-widest">Retry Connection</button>}
        />
      </div>
    );
  }

  return (
    <div className="pb-20 space-y-10 leading-none">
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
        <div className="space-y-10">
            <div className="grid grid-cols-4 gap-6 h-48">
                {Array(4).fill(0).map((_, i) => <PremiumShimmer key={i} className="rounded-3xl" />)}
            </div>
            <div className="grid grid-cols-4 gap-6 h-[500px]">
                <div className="col-span-3"><PremiumShimmer className="rounded-[48px]" /></div>
                <div><PremiumShimmer className="rounded-[48px]" /></div>
            </div>
        </div>
      ) : (
        <>
          <ScrollReveal once={false} delay={0.1} distance={20}>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <PremiumStatBox title="Total Revenue" value={`$${summary.total_revenue?.toLocaleString() ?? 0}`} icon={DollarSign} color="green" trend="STABLE" />
            <PremiumStatBox title="Platform Fees" value={`$${summary.platform_fees?.toLocaleString() ?? 0}`} icon={TrendingUp} color="indigo" trend="+12%" />
            <PremiumStatBox title="Pending Outflow" value={`$${summary.pending_withdrawals_amount?.toLocaleString() ?? 0}`} icon={ArrowUpRight} color="red" trend="URGENT" />
            <PremiumStatBox title="Active Wallets" value={summary.active_wallets ?? 0} icon={ShieldCheck} color="blue" trend="VERIFIED" />
          </div>
          </ScrollReveal>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-10">
            {/* Main content */}
            <div className="lg:col-span-3 space-y-10">
              <div className="flex gap-4 p-2 bg-black/40 border border-white/5 rounded-[32px] w-fit">
                {['invoices', 'withdrawals'].map(t => (
                  <button
                    key={t}
                    onClick={() => { setTab(t); setPage(1) }}
                    className={`flex items-center gap-3 px-8 py-4 rounded-full text-xs font-semibold uppercase tracking-widest transition-all ${
                        tab === t ? 'bg-indigo-600 text-white shadow-xl shadow-indigo-600/20' : 'text-zinc-500 hover:text-white'
                    }`}
                  >
                    {t === 'invoices' ? <Globe size={16} /> : <ArrowDownLeft size={16} />}
                    {t === 'invoices' ? 'INCOMING SIGNALS' : 'OUTGOING TRANSFERS'}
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
                          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} key={inv.invoice_id} className="p-6 bg-white/[0.02] border border-white/5 rounded-[32px] hover:border-emerald-500/20 transition-all flex items-center justify-between group">
                            <div className="flex items-center gap-6">
                                <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-500 font-semibold text-xs group-hover:rotate-12 transition-all">INV</div>
                                <div>
                                    <div className="text-sm font-semibold text-white tracking-tight uppercase leading-none mb-1">{inv.org_name}</div>
                                    <div className="text-xs text-indigo-400/80 font-semibold uppercase tracking-widest">{inv.program_title}</div>
                                </div>
                            </div>
                            <div className="flex items-center gap-10">
                                <div className="text-right">
                                    <div className="text-base font-semibold text-emerald-400 tracking-tighter">${inv.amount.toLocaleString()}</div>
                                    <div className="text-xs text-zinc-500 font-bold uppercase">{new Date(inv.issued_at).toLocaleDateString()}</div>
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
                          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} key={w.withdrawal_id} className="p-6 bg-white/[0.02] border border-white/5 rounded-[32px] hover:border-amber-500/20 transition-all flex items-center justify-between group">
                            <div className="flex items-center gap-6">
                                <div className="w-12 h-12 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-500 font-semibold text-xs group-hover:rotate-12 transition-transform">WDR</div>
                                <div>
                                    <div className="text-sm font-semibold text-white tracking-tight uppercase leading-none mb-1">{w.researcher_name ?? 'NODE AGENT'}</div>
                                    <div className="text-xs text-indigo-400/80 font-semibold uppercase tracking-widest">{w.method} Handshake</div>
                                </div>
                            </div>
                            <div className="flex items-center gap-10">
                                <div className="text-right">
                                    <div className="text-base font-semibold text-amber-500 tracking-tighter">${w.amount.toLocaleString()} {w.currency}</div>
                                    <div className="text-xs text-zinc-500 font-bold uppercase">{new Date(w.created_at).toLocaleDateString()}</div>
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
            <div className="space-y-10">
              <PremiumCard title="Top Organizations" icon={TrendingUp}>
                <div className="space-y-6">
                  {topOrgs.length === 0 ? (
                    <div className="opacity-10 py-10 text-center"><DollarSign size={40} className="mx-auto" /></div>
                  ) : topOrgs.map((o, i) => (
                    <div key={i} className="flex justify-between items-center bg-white/[0.02] border border-white/5 rounded-2xl p-4 hover:border-emerald-500/20 transition-all">
                      <span className="text-xs font-semibold text-zinc-300 uppercase tracking-tighter truncate max-w-[120px]">{o.org_name}</span>
                      <span className="text-xs font-semibold text-emerald-400 tracking-tighter">${o.total_paid.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </PremiumCard>

              <PremiumCard title="High-Earning Agents" icon={Users}>
                <div className="space-y-6">
                  {topResearchers.length === 0 ? (
                    <div className="opacity-10 py-10 text-center"><Users size={40} className="mx-auto" /></div>
                  ) : topResearchers.map((r, i) => (
                    <div key={i} className="flex justify-between items-center bg-white/[0.02] border border-white/5 rounded-2xl p-4 hover:border-indigo-500/20 transition-all">
                      <span className="text-xs font-semibold text-zinc-300 uppercase tracking-tighter truncate max-w-[120px]">{r.username || r.alias}</span>
                      <span className="text-xs font-semibold text-indigo-400 tracking-tighter">${r.total_earned.toLocaleString()}</span>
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
