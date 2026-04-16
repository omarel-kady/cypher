import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Building2, CheckCircle, XCircle, Search, Globe, ShieldCheck, Zap, ArrowRight, Loader2 } from 'lucide-react'
import { adminApi, orgsApi } from '../../api/index'
import { PageHeader, EmptyState, StatusBadge } from '../../components/common'
import { PremiumCard, PremiumStatBox, PremiumShimmer } from '../../components/PremiumUI'
import { toast } from 'react-toastify'
import { motion, AnimatePresence } from 'framer-motion'

const STATUS_TABS = [
    { label: 'Total Registry', value: 'All' },
    { label: 'Verification Queue', value: 'SUBMITTED' },
    { label: 'Authorized Nodes', value: 'VERIFIED' },
    { label: 'Restricted Access', value: 'REJECTED' },
]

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
            toast.success(vars.approved ? 'Protocol authorized' : 'Protocol rejected')
            setModal(null)
            setFeedback('')
            qc.invalidateQueries(['admin-organizations'])
        },
        onError: err => toast.error(err.response?.data?.detail || 'Handshake failure'),
    })

    if (isLoading) {
        return (
            <div className="space-y-10">
                <div className="grid grid-cols-4 gap-6 h-48">
                    {Array(4).fill(0).map((_, i) => <PremiumShimmer key={i} className="rounded-3xl" />)}
                </div>
                <PremiumShimmer h="600px" className="rounded-[48px]" />
            </div>
        );
    }

    return (
        <div className="pb-20 space-y-10 leading-none">
            <PageHeader title="Sovereign Organization Registry" subtitle="Oversee platform-wide structural organizational entities, verification logs, and active corporate nodes." />

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <PremiumStatBox title="Total Entities" value={total} icon={Building2} color="indigo" trend="SYNCED" />
                <PremiumStatBox title="Pending Validation" value={orgs.filter(o => o.verified_status === 'SUBMITTED').length} icon={Zap} color="amber" trend="URGENT" />
                <PremiumStatBox title="Authorized Orgs" value={orgs.filter(o => o.verified_status === 'VERIFIED').length} icon={ShieldCheck} color="emerald" trend="+4" />
                <PremiumStatBox title="Global Footprint" value="SYNC" icon={Globe} color="blue" trend="LIVE" />
            </div>

            <div className="flex gap-4 p-2 bg-black/40 border border-white/5 rounded-[32px] w-fit">
                {STATUS_TABS.map(tab => (
                    <button
                        key={tab.value}
                        onClick={() => { setActiveTab(tab.value); setPage(1) }}
                        className={`flex items-center gap-3 px-8 py-4 rounded-full text-[10px] font-black uppercase tracking-widest transition-all ${
                            activeTab === tab.value
                                ? 'bg-indigo-600 text-white shadow-xl shadow-indigo-600/20'
                                : 'text-gray-500 hover:text-white'
                        }`}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            <PremiumCard 
                title="Structural Organization Matrix" 
                icon={Building2}
                actions={
                    <div className="relative group">
                        <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-700 group-focus-within:text-indigo-400 transition-colors" size={18} />
                        <input 
                            type="text" 
                            placeholder="FILTER_REGISTRY..." 
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="bg-black/60 border border-white/5 rounded-2xl pl-14 pr-8 py-4 text-[10px] font-black uppercase tracking-[0.2em] outline-none focus:border-indigo-500/50 transition-all w-80 placeholder-gray-800 text-white"
                        />
                    </div>
                }
            >
                {orgs.length === 0 ? (
                    <EmptyState icon={Building2} title="No nodes found" description="Adjust filters to synchronize with the organizational registry." />
                ) : (
                    <div className="space-y-4">
                        <div className="grid grid-cols-12 px-10 py-5 text-[10px] font-black text-indigo-400 uppercase tracking-[0.2em] border-b border-white/5 mb-6">
                            <div className="col-span-4">Entity Identity</div>
                            <div className="col-span-2 text-center">Protocol Status</div>
                            <div className="col-span-2 text-center">Owner Node</div>
                            <div className="col-span-2 text-center">Program Count</div>
                            <div className="col-span-2 text-right">Strategic Matrix</div>
                        </div>

                        <div className="space-y-3">
                            {orgs.map((org) => (
                                <motion.div 
                                    key={org.org_id}
                                    initial={{ opacity: 0, y: 10 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true }}
                                    className="grid grid-cols-12 items-center px-10 py-8 bg-white/[0.02] hover:bg-white/[0.04] border border-white/5 rounded-[32px] transition-all group relative overflow-hidden"
                                >
                                    <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 blur-[40px] pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity" />
                                    
                                    <div className="col-span-4 flex items-center gap-6 relative z-10">
                                        <div className="w-14 h-14 rounded-2xl overflow-hidden border border-white/5 bg-black/40 flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                                            {org.logo_url ? <img src={org.logo_url} alt="" className="w-full h-full object-cover" /> : <div className="text-xl font-black text-indigo-400">{org.name[0]}</div>}
                                        </div>
                                        <div>
                                            <div className="text-base font-black text-white tracking-tighter uppercase group-hover:text-indigo-400 transition-colors leading-none mb-2">{org.name}</div>
                                            <div className="text-[9px] text-gray-600 font-black uppercase tracking-[0.3em]">{org.industry || 'GENERIC_ENTITY'}</div>
                                        </div>
                                    </div>

                                    <div className="col-span-2 flex justify-center relative z-10">
                                        <StatusBadge status={org.verified_status} />
                                    </div>

                                    <div className="col-span-2 text-center relative z-10">
                                        <div className="text-[11px] font-black text-white tracking-tight uppercase leading-none mb-1">{org.owner_name}</div>
                                        <div className="text-[8px] text-gray-700 font-black uppercase tracking-widest italic">{new Date(org.created_at).toLocaleDateString()}</div>
                                    </div>

                                    <div className="col-span-2 flex justify-center relative z-10">
                                        <div className="px-4 py-1.5 bg-indigo-500/5 border border-indigo-500/10 rounded-full text-[10px] font-black text-indigo-400 uppercase tracking-widest">{org.program_count} PROGRAMS</div>
                                    </div>

                                    <div className="col-span-2 flex justify-end gap-3 relative z-10">
                                        {org.verified_status === 'SUBMITTED' ? (
                                            <>
                                                <button onClick={() => setModal({ org, action: 'verify' })} className="p-4 bg-emerald-500/10 hover:bg-emerald-500 text-emerald-500 hover:text-white rounded-2xl transition-all border border-emerald-500/20"><CheckCircle size={18} /></button>
                                                <button onClick={() => setModal({ org, action: 'reject' })} className="p-4 bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white rounded-2xl transition-all border border-red-500/20"><XCircle size={18} /></button>
                                            </>
                                        ) : (
                                            <button className="p-4 bg-white/5 hover:bg-white/10 text-gray-500 hover:text-white rounded-2xl transition-all border border-white/5"><ArrowRight size={18} /></button>
                                        )}
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    </div>
                )}
            </PremiumCard>

            <AnimatePresence>
                {modal && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-xl p-4">
                        <motion.div initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} className="bg-[#111214] border border-white/10 rounded-[48px] p-12 max-w-lg w-full shadow-2xl relative overflow-hidden">
                            <div className={`absolute top-0 right-0 w-80 h-80 ${modal.action === 'verify' ? 'bg-emerald-500/5' : 'bg-red-500/5'} blur-[100px] pointer-events-none`} />
                            
                            <h3 className="text-3xl font-black text-white tracking-tighter uppercase mb-2">Protocol Authorization</h3>
                            <p className="text-sm text-gray-400 font-medium leading-relaxed mb-10">
                                {modal.action === 'verify' ? `Authorize high-level participation for "${modal.org.name}" within the structural network?` : `Restrict entry for "${modal.org.name}" from the sovereign registry?`}
                            </p>

                            {modal.action === 'reject' && (
                                <textarea
                                    className="w-full h-32 bg-black/40 border border-white/5 rounded-3xl p-6 text-sm text-white placeholder-gray-800 outline-none focus:border-red-500/30 transition-all mb-10"
                                    placeholder="DETAILED_NEGATION_REASON..."
                                    value={feedback}
                                    onChange={e => setFeedback(e.target.value)}
                                />
                            )}

                            <div className="flex flex-col gap-4">
                                <button
                                    onClick={() => reviewMutation.mutate({ orgId: modal.org.org_id, approved: modal.action === 'verify', feedback })}
                                    disabled={reviewMutation.isPending}
                                    className={`w-full py-6 rounded-[32px] text-[10px] font-black uppercase tracking-[0.2em] shadow-2xl transition-all flex items-center justify-center gap-4 ${modal.action === 'verify' ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/30' : 'bg-red-600 hover:bg-red-500 text-white shadow-red-600/30'}`}
                                >
                                    {reviewMutation.isPending ? <Loader2 className="animate-spin" size={20} /> : (modal.action === 'verify' ? 'AUTHORIZE_PROTOCOL' : 'NEGATE_ENTRY')}
                                </button>
                                <button onClick={() => { setModal(null); setFeedback('') }} className="w-full py-5 bg-white/5 hover:bg-white/10 text-gray-500 hover:text-white rounded-[24px] text-[10px] font-black uppercase tracking-widest border border-white/5 transition-all">ABORT_SESSION</button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    )
}
