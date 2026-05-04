import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { testingApi } from '../../../api';
import { PageHeader } from '../../../components/common';
import { Activity, Clock, TrendingUp, BarChart3, ArrowLeft, Shield, Loader2, Zap } from 'lucide-react';
import { toast } from 'react-toastify';
import { PremiumCard, PremiumStatBox, PremiumShimmer } from '../../../components/PremiumUI';
import { StaggerChildren, ScrollReveal } from '../../../components/animation';
import { motion } from 'framer-motion';

export default function ProgramActivity() {
    const { id: programId } = useParams();
    const navigate = useNavigate();
    const qc = useQueryClient();

    const { data, isLoading, error } = useQuery({
        queryKey: ['programActivity', programId],
        queryFn: async () => {
            const res = await testingApi.getProgramActivity(programId);
            return res.data;
        },
        enabled: !!programId,
    });

    const provisionMutation = useMutation({
        mutationFn: () => testingApi.setupTesting(programId),
        onSuccess: (res) => {
            const count = res.data?.provisioned ?? 0;
            toast.success(`VPN provisioned for ${count} researcher(s).`);
            qc.invalidateQueries(['programActivity', programId]);
        },
        onError: (err) =>
            toast.error(err?.response?.data?.detail || 'VPN provisioning failed.'),
    });

    if (isLoading) {
        return (
            <div className="space-y-10">
                <div className="h-10 w-64 bg-white/5 rounded-lg" />
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {Array(3).fill(0).map((_, i) => <PremiumShimmer key={i} h="140px" className="rounded-3xl" />)}
                </div>
                <PremiumShimmer h="600px" className="rounded-[40px]" />
            </div>
        );
    }

    if (error) {
        return (
            <div className="max-w-4xl mx-auto py-20 text-center">
                 <div className="w-20 h-20 bg-red-500/10 rounded-full flex items-center justify-center mx-auto mb-6 border border-red-500/20">
                    <Shield className="text-red-500" size={32} />
                 </div>
                <h3 className="text-xl font-semibold text-white uppercase tracking-tighter italic mb-2">Telemetry Failure</h3>
                <p className="text-sm text-red-400 font-semibold uppercase tracking-widest opacity-60">Failed to establish connection with activity monitors.</p>
                <button onClick={() => navigate(-1)} className="mt-8 px-10 py-4 bg-white/5 text-white rounded-2xl text-xs font-semibold uppercase tracking-widest border border-white/5">ABORT & RETURN</button>
            </div>
        );
    }

    const days = data?.days || [];
    const totalHours = data?.total_hours_last_14_days ?? 0;
    const maxHours = Math.max(...days.map((d) => d.total_active_hours), 0.1);
    const sessionCount = days.reduce((sum, d) => sum + d.session_count, 0);

    return (
        <div className="pb-20 space-y-10 leading-none">
            <div className="flex items-center justify-between gap-6">
                <button
                    onClick={() => navigate(-1)}
                    className="group flex items-center gap-2 text-xs font-semibold text-zinc-500 hover:text-white uppercase tracking-widest transition-all"
                >
                    <ArrowLeft size={14} className="group-hover:-translate-x-1 transition-transform" /> BACK_TO_DASHBOARD
                </button>
            </div>

            <PageHeader
                title="Researcher Activity Monitor"
                subtitle="Anonymized daily activity for this program. Researcher identities and methods are never disclosed."
                actions={
                    <button
                        onClick={() => provisionMutation.mutate()}
                        disabled={provisionMutation.isPending}
                        className="px-8 py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-xs font-semibold uppercase tracking-widest shadow-xl shadow-indigo-600/30 transition-all flex items-center gap-3 disabled:opacity-50 group"
                    >
                        {provisionMutation.isPending ? <Loader2 size={16} className="animate-spin" /> : <Shield size={16} className="group-hover:rotate-12 transition-transform" />}
                        <span>PROVISION_VPN_ACCESS</span>
                    </button>
                }
            />

            <ScrollReveal delay={0.05}>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
                    <PremiumStatBox
                        title="Active Research"
                        value={`${totalHours}h`}
                        icon={Clock}
                        color="indigo"
                        trend="SYNCHRONIZED"
                        description="Total cumulative hours in last 14 days."
                    />
                    <PremiumStatBox
                        title="Ops Sessions"
                        value={sessionCount}
                        icon={Zap}
                        color="amber"
                        trend="VIBRANT"
                        description="Distinct researcher testing sessions recorded."
                    />
                    <PremiumStatBox
                        title="Engagement Density"
                        value={`${days.length > 0 ? (totalHours / days.length).toFixed(1) : 0}h`}
                        icon={TrendingUp}
                        color="emerald"
                        trend="STABLE"
                        description="Average operational hours per active day."
                    />
                </div>
            </ScrollReveal>

            <ScrollReveal delay={0.15}>
            <PremiumCard title="Daily Operational Intensity — Last 14 Days" icon={BarChart3}>
                <div className="px-4 py-6">
                    {days.length === 0 ? (
                        <div className="text-center py-20 opacity-20">
                            <Activity size={64} className="mx-auto mb-6 text-zinc-500" />
                            <div className="font-semibold text-[12px] uppercase tracking-[0.3em] text-zinc-400 font-mono">Zero telemetry detected in the specified cycle</div>
                        </div>
                    ) : (
                        <StaggerChildren className="space-y-6">
                            {days.map((day, idx) => {
                                const barPct = (day.total_active_hours / maxHours) * 100;
                                const date = new Date(day.date + 'T00:00:00Z');
                                const label = date.toLocaleDateString('en-US', {
                                    weekday: 'short',
                                    month: 'short',
                                    day: 'numeric',
                                    timeZone: 'UTC',
                                }).toUpperCase();
                                
                                return (
                                    <div 
                                        key={day.date}
                                        className="flex items-center gap-6 group"
                                    >
                                        <div className="w-24 text-xs font-semibold text-zinc-500 text-right shrink-0 uppercase tracking-widest">{label}</div>
                                        <div className="flex-1 bg-white/[0.03] rounded-full h-8 relative overflow-hidden border border-white/5 group-hover:border-white/10 transition-all shadow-inner">
                                            <motion.div
                                                initial={{ width: 0 }}
                                                animate={{ width: `${barPct}%` }}
                                                transition={{ duration: 1, ease: 'easeOut' }}
                                                className="h-full rounded-full bg-gradient-to-r from-indigo-600 via-indigo-500 to-cyan-400 relative"
                                            >
                                                <div className="absolute inset-0 bg-[linear-gradient(45deg,rgba(255,255,255,0.1)_25%,transparent_25%,transparent_50%,rgba(255,255,255,0.1)_50%,rgba(255,255,255,0.1)_75%,transparent_75%,transparent)] bg-[length:20px_20px] animate-shimmer opacity-20" />
                                            </motion.div>
                                        </div>
                                        <div className="w-20 text-right shrink-0">
                                            <div className="text-sm font-semibold text-white tracking-tighter">{day.total_active_hours}h</div>
                                            <div className="text-xs text-zinc-600 font-semibold uppercase tracking-widest">({day.session_count} SESS)</div>
                                        </div>
                                    </div>
                                );
                            })}
                        </StaggerChildren>
                    )}

                    <div className="mt-12 flex items-start gap-4 p-6 bg-white/[0.02] border border-white/5 rounded-3xl">
                        <Shield className="text-zinc-600 shrink-0" size={16} />
                        <p className="text-xs text-zinc-500 font-semibold uppercase leading-relaxed tracking-widest italic">
                            Activity is measured by secure VPN session duration. Researcher identities,
                            source IPs, and specific payloads are never disclosed to preserve program integrity.
                            Session counts provided in parentheses for intensity scaling.
                        </p>
                    </div>
                </div>
            </PremiumCard>
            </ScrollReveal>
        </div>
    );
}
