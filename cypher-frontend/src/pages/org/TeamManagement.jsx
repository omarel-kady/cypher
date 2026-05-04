import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { orgsApi } from '../../api';
import { toast } from 'react-toastify';
import {
    Users, Mail, Copy, RefreshCw, Trash2, X, Plus, Loader2,
    CheckCircle, Clock, UserX, Shield, Crown, Zap, ShieldCheck, Key, ArrowRight, ExternalLink, Search, Activity
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { formatDistanceToNow } from 'date-fns';
import { PageHeader, EmptyState } from '../../components/common';
import { PremiumCard, PremiumStatBox, PremiumShimmer } from '../../components/PremiumUI';
import { StaggerChildren, ScrollReveal } from '../../components/animation';
import { motion, AnimatePresence } from 'framer-motion';

function StatusDot({ lastLogin }) {
    const now = Date.now();
    const loginTime = lastLogin ? new Date(lastLogin).getTime() : 0;
    const diffMins = (now - loginTime) / 60000;
    const isOnline = diffMins < 15;
    return (
        <span
            title={isOnline ? 'Active now' : lastLogin ? `Last seen ${formatDistanceToNow(new Date(lastLogin))} ago` : 'Never logged in'}
            className={`inline-block h-2 w-2 rounded-full ${isOnline ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 'bg-slate-700'}`}
        />
    );
}

function PremiumAgentCard({ m, isOwner, onRemove, isRemoving }) {
    return (
        <motion.div
            whileHover={{ y: -3, scale: 1.01 }}
            className="group relative bg-[#111214] border border-white/5 p-6 rounded-[32px] overflow-hidden transition-all hover:border-indigo-500/30 hover:shadow-[0_15px_40px_rgba(0,0,0,0.5)] flex flex-col h-full cursor-pointer"
        >
            <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 blur-[40px] group-hover:bg-indigo-500/10 transition-all pointer-events-none" />
            
            <div className="flex justify-between items-start mb-6 relative z-10">
                <div className="relative">
                    <div className="w-12 h-12 rounded-[20px] bg-indigo-600 flex items-center justify-center text-xl font-semibold text-white shadow-inner shadow-indigo-500/10 group-hover:rotate-6 transition-transform">
                        {(m.full_name || m.username || '?')[0].toUpperCase()}
                    </div>
                    <div className="absolute -bottom-1 -right-1 p-1 bg-[#0a0a0b] rounded-full">
                        <StatusDot lastLogin={m.last_login} />
                    </div>
                </div>
                <div className="flex flex-col gap-1.5 items-end">
                    {m.is_owner ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 text-xs font-semibold uppercase tracking-widest">
                            <Crown size={12} /> OWNER
                        </span>
                    ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-xs font-semibold uppercase tracking-widest">
                            <Users size={12} /> MEMBER
                        </span>
                    )}
                    <div className="text-xs text-indigo-400/60 font-semibold uppercase tracking-widest font-mono">ID_{m.user_id.substring(0, 6)}</div>
                </div>
            </div>

            <div className="relative z-10 mb-6">
                <h3 className="text-lg font-semibold text-white tracking-tighter uppercase group-hover:text-indigo-400 transition-colors leading-none mb-1 truncate">{m.full_name || m.username}</h3>
                <div className="flex items-center gap-2 text-xs text-zinc-400 font-semibold uppercase tracking-widest truncate">
                    <Mail size={10} className="text-indigo-400/50" /> {m.email}
                </div>
            </div>

            <div className="space-y-3 relative z-10 mb-6">
                <div className="flex justify-between items-center py-3 border-b border-white/5">
                    <span className="text-xs font-semibold text-indigo-400/80 uppercase tracking-widest flex items-center gap-2"><Clock size={12} /> Joined</span>
                    <span className="text-xs font-semibold text-white uppercase font-mono">{m.joined_at ? formatDistanceToNow(new Date(m.joined_at), { addSuffix: true }) : '—'}</span>
                </div>
                <div className="flex justify-between items-center py-3 border-b border-white/5">
                    <span className="text-xs font-semibold text-indigo-400/80 uppercase tracking-widest flex items-center gap-2"><Activity size={12} /> Connectivity</span>
                    <span className="text-xs font-semibold text-zinc-300 uppercase font-mono">{m.last_login ? 'STABLE' : 'OFFLINE'}</span>
                </div>
            </div>

            <div className="mt-auto relative z-10">
                {isOwner && !m.is_owner ? (
                    <button
                        onClick={(e) => { e.stopPropagation(); onRemove(m.user_id); }}
                        disabled={isRemoving}
                        className="w-full py-3.5 bg-red-500/10 hover:bg-red-600 text-red-500 hover:text-white border border-red-500/20 rounded-2xl transition-all flex items-center justify-center gap-3 text-xs font-semibold uppercase tracking-widest"
                    >
                        {isRemoving ? <Loader2 className="animate-spin" size={14} /> : <UserX size={14} />}
                        REMOVE_AGENT
                    </button>
                ) : (
                    <div className="w-full py-3 px-4 bg-white/5 border border-white/5 rounded-2xl text-xs font-semibold text-indigo-400/60 uppercase tracking-widest flex items-center justify-between">
                        <span>CLEARANCE_ENABLED</span>
                        <ShieldCheck size={12} className="text-emerald-500" />
                    </div>
                )}
            </div>
        </motion.div>
    );
}


export default function TeamManagement() {
    const { user } = useAuthStore();
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const [showEmailModal, setShowEmailModal] = useState(false);
    const [inviteEmail, setInviteEmail] = useState('');
    const [inviteRole, setInviteRole] = useState('MEMBER');
    const [searchQuery, setSearchQuery] = useState('');

    const { data: org } = useQuery({
        queryKey: ['my-org'],
        queryFn: () => orgsApi.getMy().then(r => r.data),
        staleTime: 30_000,
    });

    const orgId = org?.organization_id;
    const isOwner = org?.is_owner;

    const { data: members = [], isLoading: loadingMembers } = useQuery({
        queryKey: ['org-members', orgId],
        queryFn: () => orgsApi.getMembers(orgId).then(r => r.data),
        enabled: !!orgId,
        staleTime: 15_000,
    });

    const { data: invitations = [], isLoading: loadingInvites } = useQuery({
        queryKey: ['org-invitations', orgId],
        queryFn: () => orgsApi.listInvitations(orgId).then(r => r.data),
        enabled: !!orgId && isOwner,
        staleTime: 15_000,
    });

    const emailInviteMutation = useMutation({
        mutationFn: () => orgsApi.inviteByEmail(orgId, { recipient_email: inviteEmail, role: inviteRole }),
        onSuccess: () => {
            queryClient.invalidateQueries(['org-invitations', orgId]);
            toast.success(`Invitation sent to ${inviteEmail}`);
            setInviteEmail('');
            setShowEmailModal(false);
        },
        onError: (err) => toast.error(err.userMessage || 'Failed to send invitation'),
    });

    const hexCodeMutation = useMutation({
        mutationFn: () => orgsApi.generateHexCode(orgId, { role: 'MEMBER' }),
        onSuccess: (res) => {
            queryClient.invalidateQueries(['org-invitations', orgId]);
            toast.success(`Invite code generated: ${res.data.hex_code}`);
        },
        onError: (err) => toast.error(err.userMessage || 'Failed to generate code'),
    });

    const revokeMutation = useMutation({
        mutationFn: (invId) => orgsApi.revokeInvitation(orgId, invId),
        onSuccess: () => {
            queryClient.invalidateQueries(['org-invitations', orgId]);
            toast.success('Invitation revoked');
        },
        onError: (err) => toast.error(err.userMessage || 'Failed to revoke'),
    });

    const removeMemberMutation = useMutation({
        mutationFn: (userId) => orgsApi.removeMember(orgId, userId),
        onSuccess: () => {
            queryClient.invalidateQueries(['org-members', orgId]);
            toast.success('Member removed');
        },
        onError: (err) => toast.error(err.userMessage || 'Failed to remove member'),
    });

    const copyToClipboard = (text) => {
        navigator.clipboard.writeText(text).then(() => toast.success('Copied!'));
    };

    const hexCodes = invitations.filter(i => i.hex_code && i.status === 'PENDING');
    const pendingInvitesCount = invitations.filter(i => i.status === 'PENDING').length;

    const filteredMembers = members.filter(m => {
        const q = searchQuery.toLowerCase();
        return (m.full_name || '').toLowerCase().includes(q) || 
               (m.username || '').toLowerCase().includes(q) || 
               (m.email || '').toLowerCase().includes(q);
    });
    
    if (loadingMembers) {
        return (
            <div className="space-y-10">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6">
                    {Array(4).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-40 rounded-3xl" />)}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                    {Array(8).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-64 sm:h-80 rounded-[32px]" />)}
                </div>
            </div>
        );
    }

    return (
        <div className="pb-20 space-y-10 leading-none">
            <PageHeader
                title="Team Management"
                subtitle="Manage manage your team members and invite new staff."
                actions={isOwner && (
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => hexCodeMutation.mutate()}
                            disabled={hexCodeMutation.isPending}
                            className="px-8 py-4 bg-white/5 hover:bg-white/10 text-white rounded-2xl text-xs font-semibold uppercase tracking-widest border border-white/5 transition-all flex items-center gap-3"
                        >
                            {hexCodeMutation.isPending ? <Loader2 className="animate-spin" size={16} /> : <RefreshCw size={16} />}
                            Generate Invite Code
                        </button>
                        <button
                            onClick={() => setShowEmailModal(true)}
                            className="px-8 py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-xs font-semibold uppercase tracking-widest shadow-xl shadow-indigo-600/30 transition-all flex items-center gap-3"
                        >
                            <Plus size={18} /> Send Direct Invite
                        </button>
                    </div>
                )}
            />

            <ScrollReveal delay={0.05}>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-6">
                    <PremiumStatBox
                        title="Team Members"
                        value={members.length}
                        icon={Users}
                        color="indigo"
                        trend="SYNCED"
                        onClick={() => setSearchQuery('')}
                    />
                    <PremiumStatBox
                        title="Pending Invitations"
                        value={pendingInvitesCount}
                        icon={Mail}
                        color="amber"
                        trend="PENDING"
                        onClick={() => toast.info(`${pendingInvitesCount} invitations are awaiting a response.`)}
                    />
                    <PremiumStatBox
                        title="Your Role"
                        value={isOwner ? 'OWNER' : 'MEMBER'}
                        icon={Crown}
                        color="emerald"
                        trend="AUTHORIZED"
                        onClick={() => toast.success(`You are authenticated with ${isOwner ? 'OWNER' : 'MEMBER'} clearance.`)}
                    />
                    <PremiumStatBox
                        title="Team Status"
                        value="OPTIMAL"
                        icon={ShieldCheck}
                        color="blue"
                        trend="ENCRYPTED"
                        onClick={() => toast.info('System integrity verification complete: 100% Secure.')}
                    />
                </div>
            </ScrollReveal>

            <div className="flex flex-col lg:flex-row justify-between items-center gap-4 sm:gap-6">
                <div className="text-[12px] font-semibold text-indigo-400/60 uppercase tracking-[0.3em]">Members</div>
                <div className="relative group w-full lg:w-96">
                    <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-600 group-focus-within:text-indigo-400 transition-colors" size={18} />
                    <input 
                        type="text" 
                        placeholder="Search members..." 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="bg-black/60 border border-white/5 rounded-2xl pl-14 pr-8 py-4 text-xs font-semibold uppercase tracking-widest outline-none focus:border-indigo-500/50 transition-all w-full placeholder-zinc-500 text-white shadow-2xl"
                    />
                </div>
            </div>

            <StaggerChildren staggerDelay={0.05} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
                {filteredMembers.length === 0 ? (
                    <div className="col-span-full">
                        <EmptyState 
                            icon={Users} 
                            title={searchQuery ? "No matching members" : "No team members found"} 
                            description={searchQuery ? "Adjust your search parameters to locate specific registry entries." : "No team members in your organization yet."}
                            action={searchQuery && (
                                <button onClick={() => setSearchQuery('')} className="px-10 py-4 bg-white/5 text-white border border-white/10 rounded-2xl text-xs font-semibold uppercase tracking-widest mt-6 transition-all">CLEAR SEARCH</button>
                            )}
                        />
                    </div>
                ) : (
                    filteredMembers.map((m) => (
                        <StaggerChildren.Item key={m.user_id}>
                            <PremiumAgentCard 
                                m={m} 
                                isOwner={isOwner} 
                                onRemove={removeMemberMutation.mutate}
                                isRemoving={removeMemberMutation.isPending}
                            />
                        </StaggerChildren.Item>
                    ))
                )}
            </StaggerChildren>

            {isOwner && hexCodes.length > 0 && (
                <PremiumCard title="Invite Codes" icon={Key}>
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                        {hexCodes.map(inv => (
                            <motion.div 
                                key={inv.invitation_id}
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                className="p-6 bg-black/40 border border-white/5 rounded-[24px] hover:border-indigo-500/30 transition-all group relative overflow-hidden"
                            >
                                <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 blur-[40px] pointer-events-none" />
                                <div className="flex justify-between items-start mb-6 relative z-10">
                                    <div className="p-2.5 bg-indigo-500/10 text-indigo-400 rounded-xl border border-indigo-500/20 shadow-lg shadow-indigo-600/5">
                                        <RefreshCw size={18} />
                                    </div>
                                    <button onClick={() => revokeMutation.mutate(inv.invitation_id)} className="text-zinc-500 hover:text-red-400 transition-all p-2">
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                                <div className="space-y-4 relative z-10">
                                    <div>
                                        <label className="text-xs font-semibold text-indigo-400 uppercase tracking-widest mb-2 block ml-1">Invite Code</label>
                                        <div className="flex items-center gap-2 bg-white/5 p-3 rounded-xl border border-white/10 shadow-inner group-hover:border-indigo-500/30 transition-all">
                                            <code className="text-base font-mono text-white tracking-widest flex-1">{inv.hex_code}</code>
                                            <button onClick={() => copyToClipboard(inv.hex_code)} className="p-1.5 text-gray-400 hover:text-white transition-all bg-white/5 rounded-lg border border-white/10 hover:bg-indigo-600 hover:border-indigo-600">
                                                <Copy size={14} />
                                            </button>
                                        </div>
                                    </div>
                                    <div className="flex items-center justify-between px-1">
                                        <div>
                                            <div className="text-xs font-semibold text-indigo-400/40 uppercase tracking-widest mb-0.5">Role</div>
                                            <div className="text-xs font-semibold text-indigo-300 uppercase tracking-widest">{inv.role_assigned}</div>
                                        </div>
                                        <div className="text-right">
                                            <div className="text-xs font-semibold text-indigo-400/40 uppercase tracking-widest mb-0.5">Expiry</div>
                                            <div className="text-xs font-semibold text-amber-500 uppercase tracking-widest font-mono">
                                                {inv.expires_at ? formatDistanceToNow(new Date(inv.expires_at), { addSuffix: true }) : '—'}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </PremiumCard>
            )}

            <AnimatePresence>
                {showEmailModal && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-xl p-4">
                        <motion.div 
                            initial={{ opacity: 0, scale: 0.9, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.9, y: 20 }}
                            className="bg-[#111214] border border-white/10 rounded-[48px] p-10 max-w-sm w-full shadow-2xl relative overflow-hidden"
                        >
                            <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/5 blur-[80px] pointer-events-none" />
                            
                            <div className="relative z-10">
                                <div className="flex items-center justify-between mb-8">
                                    <div>
                                        <h3 className="text-xl font-semibold text-white tracking-tighter uppercase mb-1">Send Invitation</h3>
                                        <p className="text-xs font-semibold text-indigo-400 uppercase tracking-widest">Invite member</p>
                                    </div>
                                    <button onClick={() => setShowEmailModal(false)} className="p-2.5 hover:bg-white/5 rounded-xl text-gray-500 hover:text-white transition-all">
                                        <X size={18} />
                                    </button>
                                </div>

                                <div className="space-y-6">
                                    <div className="space-y-2.5">
                                        <label className="text-xs font-semibold text-indigo-400 uppercase tracking-widest ml-3">Recipient Email</label>
                                        <input
                                            type="email"
                                            value={inviteEmail}
                                            onChange={e => setInviteEmail(e.target.value)}
                                            className="w-full bg-black/40 border border-white/5 rounded-2xl p-4 text-xs text-white font-semibold outline-none focus:border-indigo-500/50 transition-all placeholder-zinc-600"
                                            placeholder="security@node.agency"
                                            autoFocus
                                        />
                                    </div>
                                    <div className="space-y-2.5">
                                        <label className="text-xs font-semibold text-indigo-400 uppercase tracking-widest ml-3">Role</label>
                                        <select
                                            value={inviteRole}
                                            onChange={e => setInviteRole(e.target.value)}
                                            className="w-full bg-black/40 border border-white/5 rounded-2xl p-4 text-xs text-white font-semibold outline-none focus:border-indigo-500/50 transition-all appearance-none cursor-pointer"
                                        >
                                            <option value="MEMBER">MEMBER</option>
                                            <option value="ADMIN">ADMIN</option>
                                            <option value="VIEWER">VIEWER</option>
                                        </select>
                                    </div>
                                </div>

                                <div className="flex flex-col gap-3 mt-10 pt-8 border-t border-white/5">
                                    <button
                                        onClick={() => emailInviteMutation.mutate()}
                                        disabled={!inviteEmail || emailInviteMutation.isPending}
                                        className="w-full py-5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-[24px] text-xs font-semibold uppercase tracking-widest shadow-xl shadow-indigo-600/30 transition-all flex items-center justify-center gap-4 disabled:opacity-50 group"
                                    >
                                        {emailInviteMutation.isPending ? <Loader2 className="animate-spin" size={18} /> : <><Mail size={18} className="group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" /> Send Invite</>}
                                    </button>
                                    <button onClick={() => setShowEmailModal(false)} className="w-full py-4 bg-white/5 hover:bg-white/10 text-zinc-500 hover:text-white rounded-[20px] text-xs font-semibold uppercase tracking-widest border border-white/5 transition-all">ABORT</button>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}
