import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { orgsApi } from '../../api';
import { toast } from 'react-toastify';
import {
    Users, Mail, Copy, RefreshCw, Trash2, X, Plus, Loader2,
    CheckCircle, Clock, UserX, Shield, Crown, Zap, ShieldCheck, Key, ArrowRight
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { formatDistanceToNow } from 'date-fns';
import { PageHeader } from '../../components/common';
import { PremiumCard, PremiumStatBox, PremiumShimmer } from '../../components/PremiumUI';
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

function RoleBadge({ isOwner }) {
    if (isOwner) return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[9px] font-black uppercase tracking-widest">
            <Crown size={12} /> OWNER
        </span>
    );
    return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-[9px] font-black uppercase tracking-widest">
            <Users size={12} /> MEMBER
        </span>
    );
}

function InviteStatusBadge({ status }) {
    const map = {
        PENDING: { color: 'text-amber-400 border-amber-500/20 bg-amber-500/10', label: 'PENDING_SIGNAL' },
        ACCEPTED: { color: 'text-emerald-400 border-emerald-500/20 bg-emerald-500/10', label: 'INTEGRATED' },
        REVOKED: { color: 'text-red-400 border-red-500/20 bg-red-500/10', label: 'TERMINATED' },
        EXPIRED: { color: 'text-gray-500 border-white/5 bg-white/5', label: 'TIMED_OUT' },
    };
    const cfg = map[status] || map.EXPIRED;
    return (
        <span className={`px-3 py-1 rounded-full border text-[9px] font-black uppercase tracking-widest ${cfg.color}`}>{cfg.label}</span>
    );
}

export default function TeamManagement() {
    const { user } = useAuthStore();
    const queryClient = useQueryClient();
    const [showEmailModal, setShowEmailModal] = useState(false);
    const [inviteEmail, setInviteEmail] = useState('');
    const [inviteRole, setInviteRole] = useState('MEMBER');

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
    const emailInvites = invitations.filter(i => i.recipient_email && !i.hex_code);

    if (loadingMembers) {
        return (
            <div className="space-y-10">
                <PremiumShimmer h="80px" className="rounded-2xl" />
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    {Array(4).fill(0).map((_, i) => <PremiumShimmer key={i} h="160px" className="rounded-[32px]" />)}
                </div>
                <PremiumShimmer h="600px" className="rounded-[48px]" />
            </div>
        );
    }

    return (
        <div className="pb-20 space-y-10 leading-none">
            <PageHeader
                title="Personnel Registry & Ops"
                subtitle="Manage organizational access vectors, peer permissions, and strategic recruitment protocols."
                actions={isOwner && (
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => hexCodeMutation.mutate()}
                            disabled={hexCodeMutation.isPending}
                            className="px-8 py-4 bg-white/5 hover:bg-white/10 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest border border-white/5 transition-all flex items-center gap-3"
                        >
                            {hexCodeMutation.isPending ? <Loader2 className="animate-spin" size={16} /> : <RefreshCw size={16} />}
                            GENERATE_HEX_NODE
                        </button>
                        <button
                            onClick={() => setShowEmailModal(true)}
                            className="px-8 py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-xl shadow-indigo-600/30 transition-all flex items-center gap-3"
                        >
                            <Plus size={18} /> INITIALIZE_DIRECT_VECT
                        </button>
                    </div>
                )}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <PremiumStatBox title="Active Agents" value={members.length} icon={Users} color="indigo" trend="SYNCED" />
                <PremiumStatBox title="Pending Signals" value={invitations.filter(i => i.status === 'PENDING').length} icon={Mail} color="amber" trend="PENDING" />
                <PremiumStatBox title="Clearance Hub" value={isOwner ? 'OWNER' : 'MEMBER'} icon={Crown} color="emerald" trend="AUTHORIZED" />
                <PremiumStatBox title="Registry Health" value="OPTIMAL" icon={ShieldCheck} color="blue" trend="ENCRYPTED" />
            </div>

            <PremiumCard title="Personnel Registry" icon={Users}>
                <div className="space-y-4">
                    <div className="grid grid-cols-12 px-8 py-4 text-[10px] font-black text-indigo-400 uppercase tracking-widest border-b border-white/5 mb-4">
                        <div className="col-span-4">Agent Identity</div>
                        <div className="col-span-3">Contact Vector</div>
                        <div className="col-span-2 text-center">Protocol Role</div>
                        <div className="col-span-2 text-center">Registry Entry</div>
                        <div className="col-span-1 text-right">Actions</div>
                    </div>
                    
                    <div className="space-y-3">
                        {members.map(m => (
                            <motion.div 
                                key={m.user_id}
                                initial={{ opacity: 0, y: 10 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                className="grid grid-cols-12 items-center px-8 py-6 bg-white/[0.02] hover:bg-white/[0.05] border border-white/5 rounded-3xl transition-all group"
                            >
                                <div className="col-span-4 flex items-center gap-4">
                                    <div className="relative">
                                        <div className="h-12 w-12 rounded-2xl bg-indigo-600 flex items-center justify-center text-white font-black text-sm border border-white/10 shadow-lg shadow-indigo-600/10 transition-transform group-hover:scale-110">
                                            {(m.full_name || m.username || '?')[0].toUpperCase()}
                                        </div>
                                        <div className="absolute -bottom-1 -right-1 p-1 bg-[#0a0a0b] rounded-full">
                                            <StatusDot lastLogin={m.last_login} />
                                        </div>
                                    </div>
                                    <div>
                                        <div className="text-sm font-black text-white tracking-tight uppercase group-hover:text-indigo-400 transition-colors mb-1">{m.full_name || m.username}</div>
                                        <div className="text-[9px] text-gray-600 font-bold uppercase tracking-widest italic">@{m.username}</div>
                                    </div>
                                </div>
                                <div className="col-span-3 text-xs font-mono text-gray-500 group-hover:text-gray-300 transition-colors">{m.email}</div>
                                <div className="col-span-2 flex justify-center">
                                    <RoleBadge isOwner={m.is_owner} />
                                </div>
                                <div className="col-span-2 text-center text-[10px] font-bold text-gray-600 uppercase tracking-widest">
                                    {m.joined_at ? formatDistanceToNow(new Date(m.joined_at), { addSuffix: true }) : '—'}
                                </div>
                                <div className="col-span-1 text-right">
                                    {isOwner && !m.is_owner && (
                                        <button
                                            onClick={() => removeMemberMutation.mutate(m.user_id)}
                                            disabled={removeMemberMutation.isPending}
                                            className="p-3 bg-white/5 hover:bg-red-500/10 text-gray-600 hover:text-red-400 rounded-xl transition-all"
                                        >
                                            <UserX size={16} />
                                        </button>
                                    )}
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </PremiumCard>

            {isOwner && hexCodes.length > 0 && (
                <PremiumCard title="Strategic Invite Vectors" icon={Key}>
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                        {hexCodes.map(inv => (
                            <motion.div 
                                key={inv.invitation_id}
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                className="p-8 bg-black/40 border border-white/5 rounded-[32px] hover:border-indigo-500/30 transition-all group relative overflow-hidden"
                            >
                                <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 blur-[40px] pointer-events-none" />
                                <div className="flex justify-between items-start mb-6 relative z-10">
                                    <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-2xl border border-indigo-500/20 shadow-lg shadow-indigo-600/5">
                                        <RefreshCw size={20} />
                                    </div>
                                    <button onClick={() => revokeMutation.mutate(inv.invitation_id)} className="text-gray-600 hover:text-red-400 transition-all p-2">
                                        <Trash2 size={18} />
                                    </button>
                                </div>
                                <div className="space-y-6 relative z-10">
                                    <div>
                                        <label className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-3 block ml-2">HEX_ACCESS_CODE</label>
                                        <div className="flex items-center gap-3 bg-white/5 p-4 rounded-2xl border border-white/10 shadow-inner group-hover:border-indigo-500/30 transition-all">
                                            <code className="text-xl font-mono text-white tracking-widest flex-1">{inv.hex_code}</code>
                                            <button onClick={() => copyToClipboard(inv.hex_code)} className="p-2 text-gray-400 hover:text-white transition-all bg-white/5 rounded-xl border border-white/10 hover:bg-indigo-600 hover:border-indigo-600">
                                                <Copy size={16} />
                                            </button>
                                        </div>
                                    </div>
                                    <div className="flex items-center justify-between px-2">
                                        <div>
                                            <div className="text-[9px] font-black text-gray-700 uppercase tracking-widest mb-1">Assigned Role</div>
                                            <div className="text-[10px] font-black text-indigo-300 uppercase tracking-widest">{inv.role_assigned}</div>
                                        </div>
                                        <div className="text-right">
                                            <div className="text-[9px] font-black text-gray-700 uppercase tracking-widest mb-1">Lifecycle</div>
                                            <div className="text-[10px] font-black text-amber-500 uppercase tracking-widest">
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
                            className="bg-[#111214] border border-white/10 rounded-[56px] p-12 max-w-lg w-full shadow-2xl relative overflow-hidden"
                        >
                            <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/5 blur-[100px] pointer-events-none" />
                            
                            <div className="relative z-10">
                                <div className="flex items-center justify-between mb-10">
                                    <div>
                                        <h3 className="text-2xl font-black text-white tracking-tighter uppercase mb-1">Direct Invite Vector</h3>
                                        <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Structural recruitment handshake</p>
                                    </div>
                                    <button onClick={() => setShowEmailModal(false)} className="p-3 hover:bg-white/5 rounded-2xl text-gray-500 hover:text-white transition-all">
                                        <X size={20} />
                                    </button>
                                </div>

                                <div className="space-y-8">
                                    <div className="space-y-3">
                                        <label className="text-[10px] font-black text-indigo-400 uppercase tracking-widest ml-4">Recipient Vector (Email)</label>
                                        <input
                                            type="email"
                                            value={inviteEmail}
                                            onChange={e => setInviteEmail(e.target.value)}
                                            className="w-full bg-black/40 border border-white/5 rounded-3xl p-5 text-sm text-white font-black outline-none focus:border-indigo-500/50 transition-all placeholder-gray-800"
                                            placeholder="security@node.agency"
                                            autoFocus
                                        />
                                    </div>
                                    <div className="space-y-3">
                                        <label className="text-[10px] font-black text-indigo-400 uppercase tracking-widest ml-4">Structural Role Clearance</label>
                                        <select
                                            value={inviteRole}
                                            onChange={e => setInviteRole(e.target.value)}
                                            className="w-full bg-black/40 border border-white/5 rounded-3xl p-5 text-sm text-white font-black outline-none focus:border-indigo-500/50 transition-all appearance-none cursor-pointer"
                                        >
                                            <option value="MEMBER">MEMBER</option>
                                            <option value="ADMIN">ADMIN</option>
                                            <option value="VIEWER">VIEWER</option>
                                        </select>
                                    </div>
                                </div>

                                <div className="flex flex-col gap-4 mt-12 pt-10 border-t border-white/5">
                                    <button
                                        onClick={() => emailInviteMutation.mutate()}
                                        disabled={!inviteEmail || emailInviteMutation.isPending}
                                        className="w-full py-6 bg-indigo-600 hover:bg-indigo-500 text-white rounded-[32px] text-[10px] font-black uppercase tracking-[0.2em] shadow-xl shadow-indigo-600/30 transition-all flex items-center justify-center gap-4 disabled:opacity-50 group"
                                    >
                                        {emailInviteMutation.isPending ? <Loader2 className="animate-spin" size={20} /> : <><Mail size={20} className="group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" /> INITIALIZE_TRANSMISSION</>}
                                    </button>
                                    <button onClick={() => setShowEmailModal(false)} className="w-full py-5 bg-white/5 hover:bg-white/10 text-gray-500 hover:text-white rounded-[24px] text-[10px] font-black uppercase tracking-widest border border-white/5 transition-all">ABORT_PROTOCOL</button>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}
