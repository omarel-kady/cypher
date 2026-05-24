import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { orgsApi } from '../../api';
import { toast } from 'react-toastify';
import {
    Users, Mail, Copy, RefreshCw, Trash2, X, Plus, Loader2,
    CheckCircle, Clock, UserX, Shield, Crown, Zap, ShieldCheck, Key, ArrowRight, ExternalLink, Search, Activity,
    Eye, ChevronDown
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '../../store/authStore';
import { formatDistanceToNow } from 'date-fns';
import { PageHeader, EmptyState, EncryptButton } from '../../components/common';
import { PremiumCard, PremiumStatBox, PremiumShimmer } from '../../components/PremiumUI';
import { ScrollReveal } from '../../components/animation';
import { fuzzyFilter } from '../../utils/fuzzySearch';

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
        <div className="reveal-up group relative bg-[#111214] border border-white/5 p-6 rounded-[24px] overflow-hidden transition-all hover:border-indigo-500/30 hover:shadow-[0_15px_40px_rgba(0,0,0,0.5)] flex flex-col h-full cursor-pointer">
            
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
                <h3 className="text-sm font-semibold text-white group-hover:text-indigo-400 transition-colors leading-none mb-1 truncate">{m.full_name || m.username}</h3>
                <div className="flex items-center gap-2 text-xs text-zinc-400 truncate">
                    <Mail size={10} className="text-indigo-400/50" /> {m.email}
                </div>
            </div>

            <div className="space-y-3 relative z-10 mb-6">
                <div className="flex justify-between items-center py-3 border-b border-white/5">
                    <span className="text-xs text-gray-500 flex items-center gap-2"><Clock size={12} /> Joined</span>
                    <span className="text-xs text-white font-mono">{m.joined_at ? formatDistanceToNow(new Date(m.joined_at), { addSuffix: true }) : '—'}</span>
                </div>
                <div className="flex justify-between items-center py-3 border-b border-white/5">
                    <span className="text-xs text-gray-500 flex items-center gap-2"><Activity size={12} /> Connectivity</span>
                    <span className="text-xs text-zinc-300 font-mono">{m.last_login ? 'STABLE' : 'OFFLINE'}</span>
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
        </div>
    );
}


function CustomRoleDropdown({ value, onChange }) {
    const [isOpen, setIsOpen] = useState(false);
    
    const options = [
        { value: 'MEMBER', label: 'MEMBER', desc: 'Standard team member access', icon: Users },
        { value: 'ADMIN', label: 'ADMIN', desc: 'Full administrative control', icon: Shield },
        { value: 'VIEWER', label: 'VIEWER', desc: 'Read-only view access', icon: Eye },
    ];
    
    const selectedOption = options.find(opt => opt.value === value) || options[0];
    const SelectedIcon = selectedOption.icon;
    
    useEffect(() => {
        if (!isOpen) return;
        const handleOutsideClick = (e) => {
            if (!e.target.closest('.custom-role-dropdown-container')) {
                setIsOpen(false);
            }
        };
        document.addEventListener('click', handleOutsideClick);
        return () => document.removeEventListener('click', handleOutsideClick);
    }, [isOpen]);
    
    return (
        <div className="relative custom-role-dropdown-container">
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className="w-full flex items-center justify-between bg-black/45 hover:bg-black/60 border border-white/10 hover:border-indigo-500/30 rounded-xl text-xs text-white p-3 outline-none focus:border-indigo-500/50 transition-all cursor-pointer shadow-[inset_0_1px_1px_rgba(255,255,255,0.05)]"
            >
                <div className="flex items-center gap-3">
                    <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                        <SelectedIcon size={14} />
                    </div>
                    <div className="text-left">
                        <span className="font-semibold block text-white/90 leading-tight">{selectedOption.label}</span>
                    </div>
                </div>
                <ChevronDown 
                    size={14} 
                    className={`text-gray-500 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} 
                />
            </button>
            
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: -8, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -8, scale: 0.96 }}
                        transition={{ duration: 0.15, ease: 'easeOut' }}
                        className="absolute z-50 left-0 right-0 mt-2 rounded-2xl overflow-hidden border border-white/10 shadow-[0_12px_40px_rgba(0,0,0,0.6)] backdrop-blur-xl bg-[#0c0d0f]/95 p-1.5 space-y-1"
                    >
                        {options.map((opt) => {
                            const OptIcon = opt.icon;
                            const isSelected = opt.value === value;
                            return (
                                <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() => {
                                        onChange(opt.value);
                                        setIsOpen(false);
                                    }}
                                    className={`w-full flex items-center gap-3 p-2.5 rounded-xl text-left text-xs transition-all ${
                                        isSelected 
                                            ? 'bg-indigo-500/10 border border-indigo-500/20 text-white shadow-[inset_0_1px_1px_rgba(99,102,241,0.1)]' 
                                            : 'border border-transparent hover:bg-white/[0.04] text-white/60 hover:text-white'
                                    }`}
                                >
                                    <div className={`p-1.5 rounded-lg ${isSelected ? 'bg-indigo-500/20 text-indigo-400' : 'bg-white/5 text-gray-400'}`}>
                                        <OptIcon size={14} />
                                    </div>
                                    <div>
                                        <span className="font-semibold block leading-snug">{opt.label}</span>
                                        <span className="text-[10px] text-gray-500 block leading-tight mt-0.5">{opt.desc}</span>
                                    </div>
                                </button>
                            );
                        })}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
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

    useEffect(() => {
        if (showEmailModal) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
        return () => {
            document.body.style.overflow = '';
        };
    }, [showEmailModal]);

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

    const filteredMembers = fuzzyFilter(members, searchQuery, {
        keys: ['full_name', 'username', 'email'],
    });
    
    if (loadingMembers) {
        return (
            <div className="space-y-6">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6">
                    {Array(4).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-40 rounded-[24px]" />)}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                    {Array(8).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-64 sm:h-80 rounded-[24px]" />)}
                </div>
            </div>
        );
    }

    return (
        <div className="pb-20 space-y-6 leading-none">
            <div className="reveal-up">
                <PageHeader
                    title="Team Management"
                    subtitle="Manage manage your team members and invite new staff."
                    variant="premium"
                                        actions={isOwner && (
                        <div className="flex items-center gap-4">
                            <button
                                onClick={() => hexCodeMutation.mutate()}
                                disabled={hexCodeMutation.isPending}
                                className="btn btn-secondary flex items-center gap-2 text-xs"
                            >
                                {hexCodeMutation.isPending ? <Loader2 className="animate-spin" size={14} /> : <RefreshCw size={14} />}
                                Generate Invite Code
                            </button>
                            <EncryptButton
                                onClick={() => setShowEmailModal(true)}
                                targetText="Send Direct Invite"
                                icon={Plus}
                                className="btn btn-primary flex items-center gap-2 text-xs"
                            />
                        </div>
                    )}
                />
            </div>

            <div className="reveal-up">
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
            </div>

            <div className="reveal-up flex flex-col lg:flex-row justify-between items-center gap-4 sm:gap-6">
                <div className="text-xs text-gray-500 ml-1">Members</div>
                <div className="relative group w-full lg:w-96">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-600 group-focus-within:text-indigo-400 transition-colors" size={14} />
                    <input
                        type="text"
                        placeholder="Search members..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="input w-full pl-9 pr-4"
                    />
                </div>
            </div>

            <div className="reveal-up grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
                {filteredMembers.length === 0 ? (
                    <div className="col-span-full">
                        <EmptyState 
                            icon={Users} 
                            title={searchQuery ? "No matching members" : "No team members found"} 
                            description={searchQuery ? "Adjust your search parameters to locate specific registry entries." : "No team members in your organization yet."}
                            action={searchQuery && (
                                <button onClick={() => setSearchQuery('')} className="btn btn-secondary text-xs mt-4">Clear search</button>
                            )}
                        />
                    </div>
                ) : (
                    filteredMembers.map((m) => (
                        <div key={m.user_id}>
                            <PremiumAgentCard 
                                m={m} 
                                isOwner={isOwner} 
                                onRemove={removeMemberMutation.mutate}
                                isRemoving={removeMemberMutation.isPending}
                            />
                        </div>
                    ))
                )}
            </div>

            {isOwner && hexCodes.length > 0 && (
                <div className="reveal-up">
                <PremiumCard title="Invite Codes" icon={Key}>
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                        {hexCodes.map(inv => (
                            <div
                                key={inv.invitation_id}
                                className="p-4 bg-black/40 border border-white/5 rounded-[24px] hover:border-indigo-500/30 transition-all group relative overflow-hidden"
                            >
                                <div className="flex justify-between items-start mb-4 relative z-10">
                                    <div className="p-2.5 bg-indigo-500/10 text-indigo-400 rounded-xl border border-indigo-500/20 shadow-lg shadow-indigo-600/5">
                                        <RefreshCw size={18} />
                                    </div>
                                    <button onClick={() => revokeMutation.mutate(inv.invitation_id)} className="text-zinc-500 hover:text-red-400 transition-all p-2">
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                                <div className="space-y-4 relative z-10">
                                    <div>
                                        <label className="text-xs text-gray-500 mb-2 block ml-1">Invite Code</label>
                                        <div className="flex items-center gap-2 bg-white/5 p-3 rounded-xl border border-white/10 shadow-inner group-hover:border-indigo-500/30 transition-all">
                                            <code className="text-base font-mono text-white tracking-widest flex-1">{inv.hex_code}</code>
                                            <button onClick={() => copyToClipboard(inv.hex_code)} className="p-1.5 text-gray-400 hover:text-white transition-all bg-white/5 rounded-lg border border-white/10 hover:bg-indigo-600 hover:border-indigo-600">
                                                <Copy size={14} />
                                            </button>
                                        </div>
                                    </div>
                                    <div className="flex items-center justify-between px-1">
                                        <div>
                                            <div className="text-xs text-gray-500 mb-0.5">Role</div>
                                            <div className="text-xs text-indigo-300">{inv.role_assigned}</div>
                                        </div>
                                        <div className="text-right">
                                            <div className="text-xs text-gray-500 mb-0.5">Expiry</div>
                                            <div className="text-xs text-amber-500 font-mono">
                                                {inv.expires_at ? formatDistanceToNow(new Date(inv.expires_at), { addSuffix: true }) : '—'}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </PremiumCard>
                </div>
            )}

            {showEmailModal && createPortal(
                    <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/60 backdrop-blur-xl p-4">
                        <div
                            className="bg-[#111214] border border-white/10 rounded-2xl p-5 max-w-sm w-full shadow-2xl relative overflow-hidden"
                        >
                            <div className="relative z-10">
                                <div className="flex items-center justify-between mb-6">
                                    <div>
                                        <h3 className="text-sm font-semibold text-white mb-1">Send Invitation</h3>
                                        <p className="text-xs text-gray-500">Invite member</p>
                                    </div>
                                    <button onClick={() => setShowEmailModal(false)} className="p-2 hover:bg-white/5 rounded-xl text-gray-500 hover:text-white transition-all">
                                        <X size={16} />
                                    </button>
                                </div>

                                <div className="space-y-4">
                                    <div className="space-y-2">
                                        <label className="text-xs text-gray-500 ml-1">Recipient Email</label>
                                        <input
                                            type="email"
                                            value={inviteEmail}
                                            onChange={e => setInviteEmail(e.target.value)}
                                            className="input w-full"
                                            placeholder="security@node.agency"
                                            autoFocus
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs text-gray-500 ml-1">Role</label>
                                        <CustomRoleDropdown
                                            value={inviteRole}
                                            onChange={setInviteRole}
                                        />
                                    </div>
                                </div>

                                <div className="flex flex-col gap-3 mt-6 pt-5 border-t border-white/5">
                                    <button
                                        onClick={() => emailInviteMutation.mutate()}
                                        disabled={!inviteEmail || emailInviteMutation.isPending}
                                        className="btn btn-primary w-full flex items-center justify-center gap-2 text-xs disabled:opacity-50"
                                    >
                                        {emailInviteMutation.isPending ? <Loader2 className="animate-spin" size={14} /> : <><Mail size={14} /> Send Invite</>}
                                    </button>
                                    <button onClick={() => setShowEmailModal(false)} className="btn btn-secondary w-full text-xs">Cancel</button>
                                </div>
                            </div>
                        </div>
                    </div>
                , document.body)}
        </div>
    );
}
