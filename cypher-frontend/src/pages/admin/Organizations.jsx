import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Building2, CheckCircle, XCircle, Search, Globe, ShieldCheck, Zap, ArrowRight, Loader2, Clock, Users } from 'lucide-react'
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

function PremiumOrgCard({ org, onVerify, onReject, isPending }) {
    return (
        <motion.div
            whileHover={{ y: -5, scale: 1.02 }}
            className="group relative bg-[#111214] border border-white/5 p-8 rounded-[40px] overflow-hidden transition-all hover:border-indigo-500/30 hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)] flex flex-col h-full cursor-pointer"
        >
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 blur-[50px] group-hover:bg-indigo-500/10 transition-all pointer-events-none" />
            
            <div className="flex justify-between items-start mb-8 relative z-10">
                <div className="w-16 h-16 rounded-[24px] overflow-hidden bg-black/40 border border-white/5 flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                    {org.logo_url ? <img src={org.logo_url} alt="" className="w-full h-full object-cover" /> : <div className="text-2xl font-black text-indigo-400">{org.name[0]}</div>}
                </div>
                <div className="flex flex-col gap-2 items-end">
                    <StatusBadge status={org.verified_status} />
                    <div className="text-[9px] font-black text-gray-700 uppercase tracking-widest">{org.industry || 'GENERIC_ENTITY'}</div>
                </div>
            </div>

            <div className="relative z-10 mb-8">
                <h3 className="text-xl font-black text-white tracking-tighter uppercase group-hover:text-indigo-400 transition-colors leading-none mb-1">{org.name}</h3>
                <div className="text-[10px] text-gray-600 font-black uppercase tracking-widest">ORG_ID_{org.org_id.substring(0, 8)}</div>
            </div>

            <div className="space-y-4 relative z-10 mb-10">
                <div className="flex justify-between items-center py-4 border-b border-white/5">
                    <span className="text-[10px] font-black text-gray-600 uppercase tracking-widest flex items-center gap-2"><Users size={14} /> Owner Node</span>
                    <span className="text-sm font-black text-white tracking-tight uppercase">{org.owner_name}</span>
                </div>
                <div className="flex justify-between items-center py-4 border-b border-white/5">
                    <span className="text-[10px] font-black text-gray-600 uppercase tracking-widest flex items-center gap-2"><Zap size={14} /> Protocols</span>
                    <span className="text-base font-black text-indigo-400">{org.program_count}</span>
                </div>
                <div className="flex justify-between items-center py-4 border-b border-white/5">
                    <span className="text-[10px] font-black text-gray-600 uppercase tracking-widest flex items-center gap-2"><Clock size={14} /> Registered</span>
                    <span className="text-[10px] font-black text-gray-500 uppercase">{new Date(org.created_at).toLocaleDateString()}</span>
                </div>
            </div>

            <div className="mt-auto relative z-10">
                {org.verified_status === 'SUBMITTED' ? (
                    <div className="grid grid-cols-2 gap-3">
                        <button onClick={(e) => { e.stopPropagation(); onVerify(org); }} className="py-4 bg-emerald-500/10 hover:bg-emerald-600 text-emerald-500 hover:text-white border border-emerald-500/20 rounded-2xl transition-all flex items-center justify-center gap-2"><CheckCircle size={16} /> <span className="text-[9px] font-black uppercase tracking-widest">Verify</span></button>
                        <button onClick={(e) => { e.stopPropagation(); onReject(org); }} className="py-4 bg-red-500/10 hover:bg-red-600 text-red-500 hover:text-white border border-red-500/20 rounded-2xl transition-all flex items-center justify-center gap-2"><XCircle size={16} /> <span className="text-[9px] font-black uppercase tracking-widest">Reject</span></button>
                    </div>
                ) : (
                    <button className="w-full py-4 bg-white/5 hover:bg-white/10 text-gray-500 hover:text-white rounded-2xl transition-all border border-white/5 text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-3">
                        Manage Entity <ArrowRight size={14} />
                    </button>
                )}
            </div>
        </motion.div>
    );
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
                <div className="grid grid-cols-3 gap-10">
                    {Array(6).fill(0).map((_, i) => <PremiumShimmer key={i} h="400px" className="rounded-[48px]" />)}
                </div>
            </div>
        );
    }

    return (
        <div className="pb-20 space-y-10 leading-none">
            <PageHeader title="Sovereign Organization Registry" subtitle="Oversee platform-wide structural organizational entities and corporate nodes." />

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <PremiumStatBox title="Total Entities" value={total} icon={Building2} color="indigo" trend="SYNCED" />
                <PremiumStatBox title="Pending Validation" value={orgs.filter(o => o.verified_status === 'SUBMITTED').length} icon={Zap} color="amber" trend="URGENT" />
                <PremiumStatBox title="Authorized Orgs" value={orgs.filter(o => o.verified_status === 'VERIFIED').length} icon={ShieldCheck} color="emerald" trend="+4" />
                <PremiumStatBox title="Global Footprint" value="SYNC" icon={Globe} color="blue" trend="LIVE" />
            </div>

            <div className="flex flex-col lg:flex-row justify-between items-center gap-6">
                <div className="flex gap-2 p-2 bg-black/40 border border-white/5 rounded-[32px] w-fit overflow-x-auto no-scrollbar">
                    {STATUS_TABS.map(tab => (
                        <button
                            key={tab.value}
                            onClick={() => { setActiveTab(tab.value); setPage(1) }}
                            className={`flex items-center gap-3 px-8 py-4 rounded-full text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap ${
                                activeTab === tab.value
                                    ? 'bg-indigo-600 text-white shadow-xl shadow-indigo-600/20'
                                    : 'text-gray-500 hover:text-white'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
                
                <div className="relative group w-full lg:w-96">
                    <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-700 group-focus-within:text-indigo-400 transition-colors" size={18} />
                    <input 
                        type="text" 
                        placeholder="FILTER_REGISTRY..." 
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="bg-black/60 border border-white/5 rounded-2xl pl-14 pr-8 py-4 text-[10px] font-black uppercase tracking-[0.2em] outline-none focus:border-indigo-500/50 transition-all w-full placeholder-gray-800 text-white shadow-2xl"
                    />
                </div>
            </div>

            {orgs.length === 0 ? (
                <EmptyState icon={Building2} title="No nodes found" description="Adjust filters to synchronize with the organizational registry." />
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
                    {orgs.map((org) => (
                        <PremiumOrgCard 
                            key={org.org_id} 
                            org={org} 
                            onVerify={(o) => setModal({ org: o, action: 'verify' })}
                            onReject={(o) => setModal({ org: o, action: 'reject' })}
                            isPending={reviewMutation.isPending}
                        />
                    ))}
                </div>
            )}

            {pages > 1 && (
                <div className="flex items-center justify-center gap-8 pt-10 border-t border-white/5">
                    <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="p-5 bg-white/5 hover:bg-white/10 disabled:opacity-20 rounded-2xl border border-white/10 transition-all"><ArrowRight size={24} className="text-white rotate-180" /></button>
                    <div className="text-[12px] font-black text-gray-500 uppercase tracking-[0.3em]">Registry Segment {page} of {pages}</div>
                    <button onClick={() => setPage(p => Math.min(pages, p + 1))} disabled={page === pages} className="p-5 bg-white/5 hover:bg-white/10 disabled:opacity-20 rounded-2xl border border-white/10 transition-all"><ArrowRight size={24} className="text-white" /></button>
                </div>
            )}

            <AnimatePresence>
                {modal && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-xl p-4">
                        <motion.div initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} className="bg-[#111214] border border-white/10 rounded-[48px] p-12 max-w-lg w-full shadow-2xl relative overflow-hidden">
                            <div className={`absolute top-0 right-0 w-80 h-80 ${modal.action === 'verify' ? 'bg-emerald-500/5' : 'bg-red-500/5'} blur-[100px] pointer-events-none`} />
                            
                            <h3 className="text-3xl font-black text-white tracking-tighter uppercase mb-2 text-center">Protocol Authorization</h3>
                            <p className="text-sm text-gray-400 font-medium leading-relaxed mb-10 text-center">
                                {modal.action === 'verify' ? `Authorize high-level participation for "${modal.org.name}"?` : `Restrict entry for "${modal.org.name}" from the sovereign registry?`}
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
                                <button onClick={() => { setModal(null); setFeedback('') }} className="w-full py-5 bg-white/5 hover:bg-white/10 text-gray-500 hover:text-white rounded-[24px] text-[10px] font-black uppercase tracking-widest border border-white/5 transition-all text-center">ABORT_SESSION</button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    )
}
