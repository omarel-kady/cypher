import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { Building2, CheckCircle, XCircle, Search, Globe, ShieldCheck, Zap, ArrowRight, Loader2, Clock, Users } from 'lucide-react'
import { adminApi, orgsApi } from '../../api/index'
import { PageHeader, EmptyState, StatusBadge } from '../../components/common'
import { PremiumCard, PremiumStatBox, PremiumShimmer } from '../../components/PremiumUI'
import { toast } from 'react-toastify'
import { ScrollReveal, StaggerChildren } from '../../components/animation';
import { motion, AnimatePresence } from 'framer-motion'

const STATUS_TABS = [
    { label: 'All Organizations', value: 'All' },
    { label: 'Pending Verification', value: 'SUBMITTED' },
    { label: 'Verified Organizations', value: 'VERIFIED' },
    { label: 'Rejected Organizations', value: 'REJECTED' },
]

function PremiumOrgCard({ org, onVerify, onReject, isPending }) {
    const navigate = useNavigate();
    
    return (
        <motion.div
            whileHover={{ y: -3, scale: 1.01 }}
            onClick={() => navigate(`/admin/organizations/${org.org_id}`)}
            className="group relative bg-[#111214] border border-white/5 p-6 rounded-[32px] overflow-hidden transition-all hover:border-indigo-500/30 hover:shadow-[0_15px_40px_rgba(0,0,0,0.5)] flex flex-col h-full cursor-pointer"
        >
            <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 blur-[40px] group-hover:bg-indigo-500/10 transition-all pointer-events-none" />
            
            <div className="flex justify-between items-start mb-6 relative z-10">
                <div className="w-12 h-12 rounded-[20px] overflow-hidden bg-black/40 border border-white/5 flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                    {org.logo_url ? <img src={org.logo_url} alt="" className="w-full h-full object-cover" /> : <div className="text-xl font-semibold text-indigo-400">{org.name[0]}</div>}
                </div>
                <div className="flex flex-col gap-1.5 items-end">
                    <StatusBadge status={org.verified_status} />
                    <div className="text-xs font-semibold text-zinc-500 uppercase tracking-widest leading-none">{org.industry || 'OTHER'}</div>
                </div>
            </div>

            <div className="relative z-10 mb-6">
                <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-lg font-semibold text-white tracking-tighter uppercase group-hover:text-indigo-400 transition-colors leading-none truncate">{org.name}</h3>
                    {org.verified_status === 'VERIFIED' && <ShieldCheck size={14} className="text-emerald-500" />}
                </div>
                <div className="text-xs text-zinc-500 font-semibold uppercase tracking-widest truncate">ID: {org.org_id.substring(0, 8)}</div>
            </div>

            <div className="space-y-3 relative z-10 mb-6">
                <div className="flex justify-between items-center py-2.5 border-b border-white/5 gap-2">
                    <span className="text-xs font-semibold text-zinc-500 uppercase tracking-widest flex items-center gap-2 min-w-0 flex-shrink truncate"><Users size={12} className="flex-shrink-0" /> <span className="truncate">Owner</span></span>
                    <span className="text-xs font-semibold text-zinc-100 tracking-tight uppercase truncate flex-shrink-0">{org.owner_name}</span>
                </div>
                <div className="flex justify-between items-center py-2.5 border-b border-white/5 gap-2">
                    <span className="text-xs font-semibold text-zinc-500 uppercase tracking-widest flex items-center gap-2 min-w-0 flex-shrink truncate"><Zap size={12} className="flex-shrink-0" /> <span className="truncate">Programs</span></span>
                    <span className="text-sm font-semibold text-indigo-400 flex-shrink-0">{org.program_count}</span>
                </div>
                <div className="flex justify-between items-center py-2.5 border-b border-white/5 gap-2 overflow-hidden">
                    <span className="text-xs font-semibold text-zinc-500 uppercase tracking-widest flex items-center gap-2 min-w-0 flex-shrink truncate"><Globe size={12} className="flex-shrink-0" /> <span className="truncate">Researchers</span></span>
                    <span className="text-xs font-semibold text-zinc-300 uppercase tracking-tight flex-shrink-0 ml-auto">CONNECTED</span>
                </div>
            </div>

            <div className="mt-auto relative z-10">
                {org.verified_status === 'SUBMITTED' ? (
                    <div className="grid grid-cols-2 gap-2">
                        <button onClick={(e) => { e.stopPropagation(); onVerify(org); }} className="py-3 bg-emerald-500/10 hover:bg-emerald-600 text-emerald-500 hover:text-white border border-emerald-500/20 rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/5"><CheckCircle size={14} /> <span className="text-xs font-semibold uppercase tracking-widest leading-none">Verify</span></button>
                        <button onClick={(e) => { e.stopPropagation(); onReject(org); }} className="py-3 bg-red-500/10 hover:bg-red-600 text-red-500 hover:text-white border border-red-500/20 rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-red-500/5"><XCircle size={14} /> <span className="text-xs font-semibold uppercase tracking-widest leading-none">Reject</span></button>
                    </div>
                ) : (
                    <div className="w-full py-3.5 px-4 bg-white/5 border border-white/5 rounded-xl text-xs font-semibold text-zinc-400 uppercase tracking-widest flex items-center justify-between group-hover:border-indigo-500/20 transition-all">
                        <span>VERIFIED</span>
                        <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform text-indigo-400" />
                    </div>
                )}
            </div>
        </motion.div>
    );
}

export default function Organizations() {
    const [activeTab, setActiveTab] = useState('All')
    const [search, setSearch]       = useState('')
    const [debouncedSearch, setDebouncedSearch] = useState('')
    const [page, setPage]           = useState(1)
    const [modal, setModal]         = useState(null)
    const [feedback, setFeedback]   = useState('')
    const qc = useQueryClient()

    // Debounce search input to prevent UI flickering during rapid entry
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search)
            setPage(1) // Reset to first segment on search change
        }, 500)
        return () => clearTimeout(timer)
    }, [search])

    const { data, isLoading, isFetching } = useQuery({
        queryKey: ['admin-organizations', activeTab, debouncedSearch, page],
        queryFn: () => adminApi.getOrganizations({
            page,
            page_size: 20,
            verified_status: activeTab === 'All' ? undefined : activeTab,
            search: debouncedSearch || undefined,
        }),
        placeholderData: (prev) => prev, // Keep previous data during segment transitions
    })

    const orgs  = data?.data?.items ?? []
    const total = data?.data?.total  ?? 0
    const pages = data?.data?.pages  ?? 1

    const reviewMutation = useMutation({
        mutationFn: ({ orgId, approved, feedback }) =>
            orgsApi.adminVerify(orgId, { approved, admin_feedback: feedback }),
        onSuccess: (_, vars) => {
            toast.success(vars.approved ? 'Organization verified' : 'Organization rejected')
            setModal(null)
            setFeedback('')
            qc.invalidateQueries(['admin-organizations'])
        },
        onError: err => toast.error(err.response?.data?.detail || 'Verification failure'),
    })

    if (isLoading) {
        return (
            <div className="space-y-10">
                <div className="grid grid-cols-4 gap-6 h-48">
                    {Array(4).fill(0).map((_, i) => <PremiumShimmer key={i} className="rounded-3xl" />)}
                </div>
                <div className="grid grid-cols-4 gap-6">
                    {Array(8).fill(0).map((_, i) => <PremiumShimmer key={i} h="320px" className="rounded-[32px]" />)}
                </div>
            </div>
        );
    }

    return (
        <div className="pb-20 space-y-10 leading-none">
            <ScrollReveal once={false} delay={0.05} distance={20}>
            <PageHeader title="Organization Management" subtitle="Manage all platform organizations and their verification status." />
            </ScrollReveal>

            <ScrollReveal once={false} delay={0.1} distance={20}>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <PremiumStatBox title="Total Organizations" value={total} icon={Building2} color="indigo" trend="SYNCED" />
                <PremiumStatBox title="Pending Verification" value={orgs.filter(o => o.verified_status === 'SUBMITTED').length} icon={Zap} color="amber" trend="URGENT" />
                <PremiumStatBox title="Verified Orgs" value={orgs.filter(o => o.verified_status === 'VERIFIED').length} icon={ShieldCheck} color="emerald" trend="+4" />
                <PremiumStatBox title="Total Activity" value="SYNC" icon={Globe} color="blue" trend="LIVE" />
            </div>
            </ScrollReveal>

            <div className="flex flex-col lg:flex-row justify-between items-center gap-6">
                <div className="flex gap-2 p-2 bg-black/40 border border-white/5 rounded-[24px] w-fit overflow-x-auto no-scrollbar">
                    {STATUS_TABS.map(tab => (
                        <button
                            key={tab.value}
                            onClick={() => { setActiveTab(tab.value); setPage(1) }}
                            className={`flex items-center gap-3 px-6 py-3.5 rounded-full text-xs font-semibold uppercase tracking-widest transition-all whitespace-nowrap ${
                                activeTab === tab.value
                                    ? 'bg-indigo-600 text-white shadow-xl shadow-indigo-600/20'
                                    : 'text-zinc-400 hover:text-white'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
                
                <div className="relative group w-full lg:w-96">
                    <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-zinc-500 group-focus-within:text-indigo-400 transition-colors" size={18} />
                    <input 
                        type="text" 
                        placeholder="SEARCH ORGANIZATIONS..." 
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="bg-black/60 border border-white/5 rounded-2xl pl-14 pr-8 py-4 text-xs font-semibold uppercase tracking-widest outline-none focus:border-indigo-500/50 transition-all w-full placeholder-zinc-500 text-white shadow-2xl"
                    />
                </div>
            </div>

            {orgs.length === 0 ? (
                <EmptyState icon={Building2} title="No organizations found" description="Adjust filters to search for organizations." />
            ) : (
                <StaggerChildren className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {orgs.map((org) => (
                        <StaggerChildren.Item key={org.org_id} className="h-full">
                            <PremiumOrgCard 
                                org={org} 
                                onVerify={(o) => setModal({ org: o, action: 'verify' })}
                                onReject={(o) => setModal({ org: o, action: 'reject' })}
                                isPending={reviewMutation.isPending}
                            />
                        </StaggerChildren.Item>
                    ))}
                </StaggerChildren>
            )}

            {pages > 1 && (
                <div className="flex items-center justify-center gap-8 pt-10 border-t border-white/5">
                    <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="p-4 bg-white/5 hover:bg-white/10 disabled:opacity-20 rounded-xl border border-white/10 transition-all"><ArrowRight size={20} className="text-white rotate-180" /></button>
                    <div className="text-xs font-semibold text-gray-500 uppercase tracking-[0.3em]">Page {page} of {pages}</div>
                    <button onClick={() => setPage(p => Math.min(pages, p + 1))} disabled={page === pages} className="p-4 bg-white/5 hover:bg-white/10 disabled:opacity-20 rounded-xl border border-white/10 transition-all"><ArrowRight size={20} className="text-white" /></button>
                </div>
            )}

            <AnimatePresence>
                {modal && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-xl p-4">
                        <motion.div initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} className="bg-[#111214] border border-white/10 rounded-[40px] p-10 max-w-sm w-full shadow-2xl relative overflow-hidden">
                            <div className={`absolute top-0 right-0 w-64 h-64 ${modal.action === 'verify' ? 'bg-emerald-500/5' : 'bg-red-500/5'} blur-[80px] pointer-events-none`} />
                            
                            <h3 className="text-2xl font-semibold text-white tracking-tighter uppercase mb-3 text-center">Organization Verification</h3>
                            <p className="text-sm text-gray-400 font-medium leading-relaxed mb-10 text-center">
                                {modal.action === 'verify' ? `Verify the organization "${modal.org.name}"?` : `Reject the organization "${modal.org.name}"?`}
                            </p>

                            {modal.action === 'reject' && (
                                <textarea
                                    className="w-full h-24 bg-black/40 border border-white/5 rounded-2xl p-4 text-xs text-white placeholder-gray-800 outline-none focus:border-red-500/30 transition-all mb-8 font-semibold uppercase tracking-tight"
                                    placeholder="REASON FOR REJECTION..."
                                    value={feedback}
                                    onChange={e => setFeedback(e.target.value)}
                                />
                            )}

                            <div className="flex flex-col gap-3">
                                <button
                                    onClick={() => reviewMutation.mutate({ orgId: modal.org.org_id, approved: modal.action === 'verify', feedback })}
                                    disabled={reviewMutation.isPending}
                                    className={`w-full py-5 rounded-[24px] text-xs font-semibold uppercase tracking-widest shadow-2xl transition-all flex items-center justify-center gap-4 ${modal.action === 'verify' ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/30' : 'bg-red-600 hover:bg-red-500 text-white shadow-red-600/30'}`}
                                >
                                    {reviewMutation.isPending ? <Loader2 className="animate-spin" size={18} /> : (modal.action === 'verify' ? 'VERIFY ORGANIZATION' : 'REJECT')}
                                </button>
                                <button onClick={() => { setModal(null); setFeedback('') }} className="w-full py-4 bg-white/5 hover:bg-white/10 text-gray-500 hover:text-white rounded-[20px] text-xs font-semibold uppercase tracking-widest border border-white/5 transition-all text-center">CANCEL</button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    )
}
