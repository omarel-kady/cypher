import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { programsApi, applicationsApi } from '../../../api';
import { PageHeader, LoadingSpinner, EmptyState, StatusBadge } from '../../../components/common';
import { Shield, CheckCircle, ShieldAlert, Loader2, Mail, Lock } from 'lucide-react';
import { toast } from 'react-toastify';
import { useAuthStore } from '../../../store/authStore';

function InvitationsPanel({ programId }) {
    const [email, setEmail] = useState('');
    const [isSending, setIsSending] = useState(false);
    const queryClient = useQueryClient();

    const { data: invitations = [] } = useQuery({
        queryKey: ['programInvitations', programId],
        queryFn: async () => {
            const res = await programsApi.listInvitations(programId);
            return res.data;
        },
    });

    const handleSend = async () => {
        if (!email.trim()) return;
        try {
            setIsSending(true);
            await programsApi.sendInvitation(programId, { researcher_email: email });
            toast.success(`Invitation sent to ${email}`);
            setEmail('');
            queryClient.invalidateQueries({ queryKey: ['programInvitations', programId] });
        } catch (err) {
            toast.error(err.userMessage || 'Failed to send invitation');
        } finally {
            setIsSending(false);
        }
    };

    return (
        <div className="card p-6 space-y-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Lock className="h-5 w-5 text-amber-400" />
                Private Program Invitations
            </h3>
            <p className="text-sm text-indigo-400/60 font-medium">Invite researchers by email. They'll receive a notification to apply.</p>

            <div className="flex gap-2">
                <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                    placeholder="researcher@example.com"
                    className="input flex-1"
                />
                <button onClick={handleSend} disabled={isSending || !email.trim()} className="btn-primary px-4 flex items-center gap-1.5">
                    {isSending ? <Loader2 className="animate-spin h-4 w-4" /> : <Mail className="h-4 w-4" />}
                    Invite
                </button>
            </div>

            {invitations.length > 0 && (
                <div className="space-y-2 pt-2">
                    {invitations.map((inv) => (
                        <div key={inv.invitation_id} className="flex items-center justify-between text-sm py-2 px-3 rounded-lg bg-gray-800/50">
                            <span className="text-gray-300 font-mono">{inv.invited_email}</span>
                            <StatusBadge status={inv.status} />
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

export default function ProgramDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuthStore();
    const [isApplying, setIsApplying] = useState(false);
    const [coverLetter, setCoverLetter] = useState('');

    const { data: program, isLoading } = useQuery({
        queryKey: ['program', id],
        queryFn: async () => {
            const res = await programsApi.get(id);
            return res.data;
        }
    });

    const { data: scopes, isLoading: isScopeLoading } = useQuery({
        queryKey: ['programScope', id],
        queryFn: async () => {
            try {
                const res = await programsApi.getScope(id);
                return res.data;
            } catch (e) {
                // Researcher might not have access to scope if not applied/active
                return [];
            }
        },
        retry: false
    });

    if (isLoading) {
        return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;
    }

    if (!program) {
        return <EmptyState title="Program Not Found" description="The requested program does not exist or you do not have permission to view it." />;
    }

    const handleApply = async (e) => {
        e.preventDefault();
        if (user?.user_type !== 'RESEARCHER') {
            toast.error('Only researchers can apply to programs');
            return;
        }

        try {
            setIsApplying(true);
            await applicationsApi.apply(id, { cover_letter: coverLetter });
            toast.success('Your application has been submitted successfully.');
            navigate('/researcher/applications');
        } catch (err) {
            toast.error(err.userMessage || 'Failed to submit application');
        } finally {
            setIsApplying(false);
        }
    };

    return (
        <div className="max-w-5xl mx-auto space-y-6">
            <div className="card p-6 sm:p-10 bg-gradient-to-br from-gray-900 to-[#12182B] border-indigo-900/30 rounded-[32px] sm:rounded-[48px]">
                <PageHeader
                    title={program.title}
                    subtitle="Review program rules, scopes, and rewards before testing."
                />

                <div className="prose prose-invert max-w-none mt-6">
                    <p className="text-slate-300 whitespace-pre-wrap font-mono text-xs sm:text-sm leading-relaxed p-4 sm:p-6 bg-black/20 rounded-2xl border border-white/5">
                        {program.description || 'No detailed description provided.'}
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-6">
                    {/* Rewards Module */}
                    <div className="card p-6 sm:p-8 rounded-[32px]">
                        <h3 className="text-lg font-black text-white mb-6 flex items-center gap-3 uppercase tracking-tighter">
                            <ShieldAlert className="h-5 w-5 text-indigo-400" />
                            Bounty Rewards (USD)
                        </h3>

                        {program.reward_config ? (
                            <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-4 gap-4">
                                <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/5 text-center group hover:bg-white/[0.04] transition-all">
                                    <div className="text-[9px] font-black text-blue-400 mb-2 uppercase tracking-[0.2em]">Low</div>
                                    <div className="text-base sm:text-lg font-black text-white tracking-tight">${program.reward_config.low[0]} - ${program.reward_config.low[1]}</div>
                                </div>
                                <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/5 text-center group hover:bg-white/[0.04] transition-all">
                                    <div className="text-[9px] font-black text-yellow-400 mb-2 uppercase tracking-[0.2em]">Medium</div>
                                    <div className="text-base sm:text-lg font-black text-white tracking-tight">${program.reward_config.medium[0]} - ${program.reward_config.medium[1]}</div>
                                </div>
                                <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/5 text-center group hover:bg-white/[0.04] transition-all">
                                    <div className="text-[9px] font-black text-orange-400 mb-2 uppercase tracking-[0.2em]">High</div>
                                    <div className="text-base sm:text-lg font-black text-white tracking-tight">${program.reward_config.high[0]} - ${program.reward_config.high[1]}</div>
                                </div>
                                <div className="p-5 rounded-2xl bg-red-500/5 border border-red-500/20 text-center relative overflow-hidden group hover:bg-red-500/10 transition-all">
                                    <div className="text-[9px] font-black text-red-500 mb-2 uppercase tracking-[0.2em] relative z-10">Critical</div>
                                    <div className="text-base sm:text-lg font-black text-white tracking-tight relative z-10">${program.reward_config.critical[0]} - ${program.reward_config.critical[1]}</div>
                                </div>
                            </div>
                        ) : (
                            <p className="text-xs font-black text-gray-600 uppercase tracking-widest">Reward configuration pending synchronization.</p>
                        )}
                    </div>

                    {/* Scopes Module */}
                    <div className="card p-6">
                        <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                            <CheckCircle className="h-5 w-5 text-emerald-400" />
                            In Scope Targets
                        </h3>

                        {!isScopeLoading && scopes?.length > 0 ? (
                            <ul className="space-y-3">
                                {scopes.filter(s => s.is_in_scope).map((scope, idx) => (
                                    <li key={idx} className="flex flex-col p-3 rounded-lg border border-gray-800 bg-gray-800/30">
                                        <span className="font-mono text-sm text-emerald-300 font-bold tracking-wide">{scope.asset_identifier}</span>
                                        {scope.instruction_notes && <span className="text-xs text-indigo-400/60 mt-1 font-medium italic">{scope.instruction_notes}</span>}
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <div className="p-4 border border-orange-500/20 bg-orange-500/5 rounded-lg">
                                <p className="text-sm text-orange-400">Detailed scope is hidden and requires an approved application and NDA signature to view.</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Sidebar: Apply CTA for researchers, Invitations for org */}
                <div>
                    {user?.user_type === 'ORG_MEMBER' && program.visibility === 'PRIVATE' && (
                        <InvitationsPanel programId={id} />
                    )}
                    {user?.user_type === 'RESEARCHER' && (
                        <div className="card p-6 sticky top-6">
                            <h3 className="text-lg font-bold text-white mb-4">Apply to Test</h3>
                            <p className="text-sm text-gray-400 mb-4">
                                Submit an application to receive an NDA. Once signed, you'll be granted dedicated secure VPN access to test the assets.
                            </p>

                            <form onSubmit={handleApply} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-1">Cover Letter (Optional)</label>
                                    <textarea
                                        value={coverLetter}
                                        onChange={(e) => setCoverLetter(e.target.value)}
                                        rows={4}
                                        className="input text-sm"
                                        placeholder="Briefly state your experience..."
                                    ></textarea>
                                </div>

                                <button
                                    type="submit"
                                    disabled={isApplying}
                                    className="w-full btn-primary py-2.5 justify-center mt-2 group bg-indigo-600 hover:bg-indigo-500 shadow-[0_0_15px_rgba(99,102,241,0.3)]"
                                >
                                    {isApplying ? <Loader2 className="animate-spin h-5 w-5" /> : 'Submit Application'}
                                </button>
                            </form>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
