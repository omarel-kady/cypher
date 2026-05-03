import { motion } from 'framer-motion';
import { ShieldCheck, TrendingUp, Zap, Clock, Star, AlertCircle } from 'lucide-react';
import { PremiumCard } from '../PremiumUI';

export default function BenchmarkCard({ benchmark, isLoading }) {
    if (isLoading) {
        return (
            <PremiumCard title="Security Benchmark" icon={ShieldCheck} className="animate-pulse">
                <div className="h-40 bg-white/5 rounded-3xl" />
            </PremiumCard>
        );
    }

    if (!benchmark) return null;

    const {
        grade,
        overall_score,
        mttr_score,
        program_count_score,
        bounty_pool_score,
        researcher_satisfaction_score,
    } = benchmark;

    const factors = [
        { label: 'MTTR Speed', score: mttr_score, icon: Clock, color: 'text-indigo-400' },
        { label: 'Program Growth', score: program_count_score, icon: TrendingUp, color: 'text-emerald-400' },
        { label: 'Bounty Health', score: bounty_pool_score, icon: Zap, color: 'text-amber-400' },
        { label: 'Researcher Joy', score: researcher_satisfaction_score, icon: Star, color: 'text-purple-400' },
    ];

    const getGradeColor = (g) => {
        switch (g) {
            case 'A': return 'text-emerald-400 from-emerald-500/20';
            case 'B': return 'text-blue-400 from-blue-500/20';
            case 'C': return 'text-amber-400 from-amber-500/20';
            default: return 'text-red-400 from-red-500/20';
        }
    };

    return (
        <PremiumCard 
            title="Security Maturity Index" 
            icon={ShieldCheck}
            actions={
                <div className="px-3 py-1 bg-white/5 rounded-full text-xs font-semibold text-zinc-500 uppercase tracking-widest italic">
                    Monthly Analysis Active
                </div>
            }
        >
            <div className="flex flex-col md:flex-row items-center gap-10">
                {/* Grade Display */}
                <div className="relative shrink-0">
                    <div className={`absolute inset-0 bg-gradient-to-br ${getGradeColor(grade)} to-transparent blur-[40px] opacity-30 rounded-full`} />
                    <div className="relative w-32 h-32 rounded-full border-2 border-white/5 bg-[#0d0e10] flex items-center justify-center">
                        <div className="text-center">
                            <div className={`text-6xl font-semibold italic tracking-tighter ${getGradeColor(grade).split(' ')[0]}`}>{grade}</div>
                            <div className="text-xs font-semibold text-zinc-600 uppercase tracking-widest mt-1">Grade</div>
                        </div>
                    </div>
                    {/* Overall Score ring could be here, but let's keep it clean */}
                </div>

                <div className="flex-1 w-full space-y-6">
                    <div className="flex justify-between items-end">
                        <div className="space-y-1">
                            <div className="text-xs font-semibold text-zinc-500 uppercase tracking-widest">Aggregate Maturity Score</div>
                            <div className="text-3xl font-semibold text-white italic tracking-tight">{overall_score.toFixed(1)}<span className="text-sm text-zinc-600 ml-1">/ 100</span></div>
                        </div>
                        <div className="text-right">
                            <div className={`text-xs font-semibold uppercase tracking-widest ${overall_score > 70 ? 'text-emerald-400' : 'text-amber-400'}`}>
                                {overall_score > 80 ? 'ELITE POSTURE' : overall_score > 60 ? 'OPTIMIZED' : 'EVOLVING'}
                            </div>
                        </div>
                    </div>

                    <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                        <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: `${overall_score}%` }}
                            transition={{ duration: 1.5, ease: "easeOut" }}
                            className="h-full bg-gradient-to-r from-indigo-600 to-purple-600 shadow-[0_0_15px_rgba(94,106,210,0.4)]"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        {factors.map((f, i) => (
                            <div key={i} className="p-4 bg-white/[0.02] border border-white/5 rounded-2xl hover:bg-white/[0.04] transition-all">
                                <div className="flex items-center justify-between mb-2">
                                    <f.icon size={14} className={f.color} />
                                    <div className="text-xs font-semibold text-white italic">{f.score.toFixed(1)}</div>
                                </div>
                                <div className="text-xs font-semibold text-zinc-600 uppercase tracking-[0.15em]">{f.label}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            <div className="mt-8 p-4 bg-indigo-500/5 border border-indigo-500/10 rounded-2xl flex items-start gap-4">
                <AlertCircle size={16} className="text-indigo-400 shrink-0 mt-0.5" />
                <div className="text-xs font-medium text-indigo-300/70 leading-relaxed italic">
                    Your <span className="text-indigo-400 font-semibold">Maturity Index</span> is calculated based on historical triage speed, researcher feedback loops, and bounty pool consistency. High grades unlock advanced recruitment tools and platform-wide credibility badges.
                </div>
            </div>
        </PremiumCard>
    );
}
