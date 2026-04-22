import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { FileText, ExternalLink, Search, Filter, ShieldCheck, Zap, ArrowRight } from 'lucide-react'
import { adminApi } from '../../api/index'
import { PageHeader, LoadingSpinner, EmptyState, StatusBadge, SeverityBadge } from '../../components/common'
import { PremiumCard, PremiumShimmer } from '../../components/PremiumUI'
import { ScrollReveal } from '../../components/animation'

const STATUS_TABS = ['All', 'SUBMITTED', 'IN_REVIEW', 'ACCEPTED', 'REJECTED', 'RESOLVED']
const SEVERITIES = ['', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'NONE']

export default function Reports() {
  const [activeTab, setActiveTab] = useState('All')
  const [severity, setSeverity] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const navigate = useNavigate()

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
    <div className="pb-20 space-y-10 leading-none">
      <ScrollReveal once={false} delay={0.05} distance={20}>
      <PageHeader 
        title="Protocol Reports" 
        subtitle={`${total} classified vulnerability submissions in the system.`} 
      />
      </ScrollReveal>

      <ScrollReveal once={false} delay={0.1} distance={20}>
      <PremiumCard title="Operational Intelligence" icon={ShieldCheck}>
        <div className="flex flex-col gap-8">
            {/* Tabs & Search */}
            <div className="flex flex-col md:flex-row justify-between gap-6 border-b border-white/5 pb-8">
                <div className="flex gap-2 p-1 bg-black/40 border border-white/5 rounded-2xl overflow-x-auto no-scrollbar">
                    {STATUS_TABS.map(tab => (
                        <button
                            key={tab}
                            onClick={() => { setActiveTab(tab); setPage(1) }}
                            className={`px-5 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all whitespace-nowrap ${
                                activeTab === tab ? 'bg-indigo-600 text-white shadow-lg' : 'text-gray-500 hover:text-white'
                            }`}
                        >
                            {tab === 'All' ? 'ALL STREAMS' : tab.replace('_', ' ')}
                        </button>
                    ))}
                </div>
                <div className="flex items-center gap-4 bg-black/40 border border-white/5 rounded-2xl px-5 py-2 group focus-within:border-indigo-500/50 transition-colors">
                    <Search size={16} className="text-gray-600 group-focus-within:text-indigo-400" />
                    <input
                        className="bg-transparent border-none outline-none text-xs text-white placeholder-gray-600 w-full font-bold"
                        placeholder="IDENTIFY BY TITLE OR HASH..."
                        value={search}
                        onChange={e => { setSearch(e.target.value); setPage(1) }}
                    />
                </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
                {isLoading ? (
                    <div className="space-y-4">
                        {Array(5).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-16 rounded-2xl" />)}
                    </div>
                ) : reports.length === 0 ? (
                    <div className="py-40 text-center opacity-10"><Zap size={80} className="mx-auto mb-6" /><div className="font-black text-xl uppercase tracking-tighter">No Active Signals Detected</div></div>
                ) : (
                    <table className="w-full">
                        <thead>
                            <tr className="text-left">
                                <th className="pb-6 text-[10px] font-black text-gray-600 uppercase tracking-widest">Classification</th>
                                <th className="pb-6 text-[10px] font-black text-gray-600 uppercase tracking-widest">Asset</th>
                                <th className="pb-6 text-[10px] font-black text-gray-600 uppercase tracking-widest">Agent</th>
                                <th className="pb-6 text-[10px] font-black text-gray-600 uppercase tracking-widest text-center">Protocol Status</th>
                                <th className="pb-6 text-right text-[10px] font-black text-gray-600 uppercase tracking-widest">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                            {reports.map(r => (
                                <tr key={r.report_id} className="group hover:bg-white/[0.02] transition-colors">
                                    <td className="py-6">
                                        <div className="flex items-center gap-4">
                                            <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 shadow-[0_0_10px_rgba(94,106,210,0.5)]" />
                                            <div>
                                                <div className="text-sm font-black text-white tracking-tight group-hover:text-indigo-400 transition-colors">{r.title}</div>
                                                <div className="text-[9px] text-gray-600 font-extrabold mt-1.5 uppercase tracking-widest">{new Date(r.submitted_at).toLocaleDateString()}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="py-6 text-xs font-bold text-gray-400 uppercase tracking-tighter max-w-[150px] truncate">{r.program_title}</td>
                                    <td className="py-6">
                                        <div className="flex flex-col">
                                            <span className="text-xs font-black text-gray-300 tracking-tight">{r.researcher_alias}</span>
                                            <span className="text-[9px] text-gray-600 font-black uppercase mt-0.5 tracking-widest">{r.researcher_name}</span>
                                        </div>
                                    </td>
                                    <td className="py-6 text-center">
                                        <div className="inline-flex justify-center scale-90"><StatusBadge status={r.status} /></div>
                                    </td>
                                    <td className="py-6 text-right">
                                        <button
                                            className="px-6 py-2 bg-white/5 border border-white/10 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-white/10 transition-all hover:border-white/20"
                                            onClick={() => navigate(`/triage/reports/${r.report_id}`)}
                                        >
                                            IDENTIFY
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            {/* Pagination */}
            {pages > 1 && (
                <div className="flex justify-center items-center gap-8 border-t border-white/5 pt-10 mt-6">
                    <button className="p-3 bg-white/5 rounded-2xl border border-white/10 hover:bg-white/10 transition-all disabled:opacity-20" disabled={page <= 1} onClick={() => setPage(p => p - 1)}><ArrowRight size={18} className="rotate-180" /></button>
                    <span className="text-[11px] font-black text-gray-500 uppercase tracking-[0.3em]">Sector {page} of {pages}</span>
                    <button className="p-3 bg-white/5 rounded-2xl border border-white/10 hover:bg-white/10 transition-all disabled:opacity-20" disabled={page >= pages} onClick={() => setPage(p => p + 1)}><ArrowRight size={18} /></button>
                </div>
            )}
        </div>
      </PremiumCard>
      </ScrollReveal>
    </div>
  )
}
