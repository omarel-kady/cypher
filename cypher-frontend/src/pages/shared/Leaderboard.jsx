import { useState, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { usersApi } from '../../api'
import { useAuthStore } from '../../store/authStore'
import { PageHeader, LoadingSpinner } from '../../components/common'
import { PremiumShimmer } from '../../components/PremiumUI'
import { motion } from 'framer-motion'
import {
    Trophy, Medal, Star, TrendingUp, Shield, Globe,
    Zap, Crown, ChevronUp, Target, Loader2
} from 'lucide-react'
import { staggerContainer, staggerItem } from '../../utils/motionVariants'

const BADGE_TIERS = ['All', 'Platinum', 'Gold', 'Silver', 'Bronze']
const BADGE_COLORS = {
    Platinum: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/25',
    Gold: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/25',
    Silver: 'text-zinc-300 bg-zinc-400/10 border-zinc-400/30',
    Bronze: 'text-amber-600 bg-amber-600/10 border-amber-600/30',
}

const TIER_CONFIG = [
    { min: 5000, label: 'Cypher Master', icon: Crown,   color: 'text-yellow-400',  bg: 'bg-yellow-500/10 border-yellow-500/25' },
    { min: 2000, label: 'Elite',         icon: Star,    color: 'text-purple-400',  bg: 'bg-purple-500/10 border-purple-500/25' },
    { min: 1000, label: 'Specialist',    icon: Shield,  color: 'text-indigo-400',  bg: 'bg-indigo-500/10 border-indigo-500/25' },
    { min: 300,  label: 'Hunter',        icon: Target,  color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/25' },
    { min: 0,    label: 'Explorer',      icon: Globe,   color: 'text-zinc-400',    bg: 'bg-white/5 border-white/10' },
]

function getTier(score) {
    return TIER_CONFIG.find(t => score >= t.min) || TIER_CONFIG[TIER_CONFIG.length - 1]
}

function RankBadge({ rank }) {
    if (rank === 1) return (
        <div className="w-10 h-10 rounded-xl bg-yellow-500/20 border border-yellow-500/40 flex items-center justify-center">
            <Trophy className="h-5 w-5 text-yellow-400" />
        </div>
    )
    if (rank === 2) return (
        <div className="w-10 h-10 rounded-xl bg-zinc-400/10 border border-zinc-400/30 flex items-center justify-center">
            <Medal className="h-5 w-5 text-zinc-300" />
        </div>
    )
    if (rank === 3) return (
        <div className="w-10 h-10 rounded-xl bg-amber-600/10 border border-amber-600/30 flex items-center justify-center">
            <Medal className="h-5 w-5 text-amber-600" />
        </div>
    )
    return (
        <div className="w-10 h-10 rounded-xl bg-white/[0.03] border border-white/5 flex items-center justify-center">
            <span className="text-[11px] font-black text-zinc-500 tabular-nums">#{rank}</span>
        </div>
    )
}

export default function Leaderboard() {
    const { user } = useAuthStore()
    const PAGE_SIZE = 25
    const [offset, setOffset] = useState(0)
    const [allEntries, setAllEntries] = useState([])
    const [period, setPeriod] = useState('all_time')
    const [tierFilter, setTierFilter] = useState('All')

    useEffect(() => { setOffset(0) }, [period])

    const { data, isLoading, isFetching } = useQuery({
        queryKey: ['leaderboard', offset, period],
        queryFn: () => usersApi.getLeaderboardPeriod(PAGE_SIZE, offset, period).then(r => r.data),
        staleTime: 60_000,
        keepPreviousData: true,
    })

    // Append new page results rather than replace
    const pageEntries = data?.leaderboard ?? []
    const total = data?.total ?? 0
    const hasMore = offset + PAGE_SIZE < total

    const { data: myScore } = useQuery({
        queryKey: ['myScore'],
        queryFn: () => usersApi.getMyScore().then(r => r.data),
        enabled: user?.user_type === 'RESEARCHER',
        staleTime: 60_000,
    })

    const rawEntries = offset === 0 ? pageEntries : [...allEntries, ...pageEntries.filter(e => !allEntries.find(a => a.rank === e.rank))]
    const entries = tierFilter === 'All' ? rawEntries : rawEntries.filter(e => e.badge_tier === tierFilter)
    const maxScore = (data?.leaderboard?.[0]?.reputation_score) || (rawEntries[0]?.reputation_score) || 1

    return (
        <div className="pb-20 space-y-10">
            <PageHeader
                title="Hall of Fame"
                subtitle="Top security researchers ranked by multi-dimensional reputation score."
            />

            {/* Period Filter */}
            <div className="flex gap-2 flex-wrap">
                {['all_time', 'quarterly', 'monthly'].map(p => (
                    <button
                        key={p}
                        onClick={() => setPeriod(p)}
                        className={`px-4 py-2 rounded-xl border text-[9px] font-black uppercase tracking-widest transition-all
                            ${period === p
                                ? 'bg-indigo-500/20 border-indigo-500/40 text-indigo-400'
                                : 'bg-white/[0.03] border-white/5 text-zinc-500 hover:border-white/10'}`}
                    >
                        {p === 'all_time' ? 'All Time' : p === 'quarterly' ? 'Quarterly' : 'Monthly'}
                    </button>
                ))}
            </div>

            {/* Badge Tier Filter */}
            <div className="flex gap-2 flex-wrap">
                {BADGE_TIERS.map(t => (
                    <button
                        key={t}
                        onClick={() => setTierFilter(t)}
                        className={`px-4 py-2 rounded-xl border text-[9px] font-black uppercase tracking-widest transition-all
                            ${tierFilter === t
                                ? t === 'All'
                                    ? 'bg-indigo-500/20 border-indigo-500/40 text-indigo-400'
                                    : `border ${BADGE_COLORS[t]}`
                                : 'bg-white/[0.03] border-white/5 text-zinc-500 hover:border-white/10'}`}
                    >
                        {t}
                    </button>
                ))}
            </div>

            {/* My score card (researcher only) */}
            {myScore && (
                <div className="bg-[#0b0d14] border border-indigo-500/20 rounded-[24px] p-6">
                    <div className="flex flex-wrap items-center gap-6 justify-between">
                        <div className="flex items-center gap-4">
                            <div className="h-12 w-12 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-300 font-black text-lg">
                                {user?.full_name?.[0]?.toUpperCase() || '?'}
                            </div>
                            <div>
                                <div className="text-white font-black text-sm uppercase tracking-tight">Your Score</div>
                                <div className="text-[10px] text-zinc-500 font-bold mt-0.5">
                                    {myScore.total_accepted} accepted / {myScore.total_submitted} submitted
                                </div>
                            </div>
                        </div>
                        <div className="flex flex-wrap gap-4">
                            <div className="text-center">
                                <div className="text-2xl font-black text-indigo-400 tabular-nums">{myScore.reputation_score.toLocaleString()}</div>
                                <div className="text-[8px] font-black text-zinc-600 uppercase tracking-widest">Reputation</div>
                            </div>
                            <div className="text-center">
                                <div className="text-2xl font-black text-emerald-400 tabular-nums">{myScore.accuracy_rate}%</div>
                                <div className="text-[8px] font-black text-zinc-600 uppercase tracking-widest">Accuracy</div>
                            </div>
                            <div className="text-center">
                                <div className="text-2xl font-black text-amber-400 tabular-nums">{myScore.streak_weeks}w</div>
                                <div className="text-[8px] font-black text-zinc-600 uppercase tracking-widest">Streak</div>
                            </div>
                        </div>
                        {(() => {
                            const tier = getTier(myScore.reputation_score)
                            const TierIcon = tier.icon
                            return (
                                <span className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-[9px] font-black uppercase tracking-widest ${tier.bg} ${tier.color}`}>
                                    <TierIcon className="h-3.5 w-3.5" /> {tier.label}
                                </span>
                            )
                        })()}
                    </div>
                </div>
            )}

            {/* Leaderboard table */}
            <div className="bg-[#0b0d14] border border-white/10 rounded-[24px] overflow-hidden">
                {/* Header */}
                <div className="hidden md:grid grid-cols-13 px-8 py-4 text-[9px] font-black text-indigo-400/60 uppercase tracking-widest border-b border-white/5" style={{ gridTemplateColumns: '2.5rem 1fr 7rem 6rem 7rem 5rem 4rem' }}>
                    <div>Rank</div>
                    <div>Researcher</div>
                    <div className="text-center">Tier</div>
                    <div className="text-center">Badge</div>
                    <div className="text-center">Score</div>
                    <div className="text-center">Progress</div>
                    <div className="text-right">Streak</div>
                </div>

                {isLoading ? (
                    <div className="p-6 space-y-3">
                        {Array(10).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-16 rounded-2xl" />)}
                    </div>
                ) : entries.length === 0 ? (
                    <div className="py-24 text-center">
                        <Trophy className="h-12 w-12 text-zinc-700 mx-auto mb-4" />
                        <p className="text-zinc-600 font-black text-sm uppercase">No entries yet</p>
                    </div>
                ) : (
                    <motion.div
                        variants={staggerContainer}
                        initial="hidden"
                        animate="visible"
                        className="divide-y divide-white/[0.03]"
                    >
                        {entries.map((entry) => {
                            const tier = getTier(entry.reputation_score)
                            const TierIcon = tier.icon
                            const pct = Math.min((entry.reputation_score / maxScore) * 100, 100)
                            const isMe = user?.username === entry.username

                            return (
                                <motion.div
                                    key={entry.researcher_id}
                                    variants={staggerItem}
                                    className={`hidden md:grid items-center px-8 py-5 transition-colors hover:bg-white/[0.02] ${isMe ? 'bg-indigo-500/[0.04] border-l-2 border-indigo-500' : ''}`}
                                    style={{ gridTemplateColumns: '2.5rem 1fr 7rem 6rem 7rem 5rem 4rem' }}
                                >
                                    {/* Rank */}
                                    <div>
                                        <RankBadge rank={entry.rank} />
                                    </div>

                                    {/* Researcher */}
                                    <div className="flex items-center gap-3 min-w-0">
                                        <div className="h-9 w-9 rounded-xl bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center text-indigo-300 font-black text-sm shrink-0">
                                            {entry.full_name?.[0]?.toUpperCase() || '?'}
                                        </div>
                                        <div className="min-w-0">
                                            <div className={`text-sm font-black truncate uppercase tracking-tight ${isMe ? 'text-indigo-400' : 'text-white'}`}>
                                                {entry.full_name}
                                                {isMe && <span className="ml-2 text-[8px] font-black text-indigo-400 bg-indigo-500/10 px-1.5 py-0.5 rounded-md border border-indigo-500/20">YOU</span>}
                                            </div>
                                            <div className="text-[9px] text-zinc-600 font-black mt-0.5 flex items-center gap-1">
                                                {entry.country && <span>{entry.country}</span>}
                                                {entry.country && <span>·</span>}
                                                <span>@{entry.username}</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Reputation Tier */}
                                    <div className="flex justify-center">
                                        <span className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[8px] font-black uppercase tracking-widest ${tier.bg} ${tier.color}`}>
                                            <TierIcon className="h-3 w-3" /> {tier.label}
                                        </span>
                                    </div>

                                    {/* Badge Tier */}
                                    <div className="flex justify-center">
                                        {entry.badge_tier ? (
                                            <span className={`px-2.5 py-1 rounded-lg border text-[8px] font-black uppercase tracking-widest ${BADGE_COLORS[entry.badge_tier] || 'text-zinc-500 bg-white/5 border-white/10'}`}>
                                                {entry.badge_tier}
                                            </span>
                                        ) : (
                                            <span className="text-[9px] font-black text-zinc-700">—</span>
                                        )}
                                    </div>

                                    {/* Score */}
                                    <div className="text-center">
                                        <div className="text-base font-black text-white tabular-nums">
                                            {entry.reputation_score.toLocaleString()}
                                        </div>
                                        <div className="text-[8px] font-black text-zinc-600 uppercase">pts</div>
                                    </div>

                                    {/* Progress bar */}
                                    <div className="px-2">
                                        <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                                            <div
                                                className={`h-full rounded-full ${entry.rank === 1 ? 'bg-yellow-400' : 'bg-indigo-500'}`}
                                                style={{ width: `${pct}%` }}
                                            />
                                        </div>
                                    </div>

                                    {/* Streak */}
                                    <div className="flex justify-end items-center gap-1">
                                        {entry.streak_weeks > 0 ? (
                                            <span className="flex items-center gap-1 text-[9px] font-black text-amber-400">
                                                <Zap className="h-3 w-3" /> {entry.streak_weeks}w
                                            </span>
                                        ) : (
                                            <span className="text-[9px] font-black text-zinc-700">—</span>
                                        )}
                                    </div>
                                </motion.div>
                            )
                        })}
                    </motion.div>
                )}

                {/* Load more */}
                {!isLoading && hasMore && (
                    <div className="p-6 border-t border-white/5 text-center">
                        <button
                            onClick={() => { setAllEntries(rawEntries); setOffset(o => o + PAGE_SIZE) }}
                            disabled={isFetching}
                            className="flex items-center gap-2 mx-auto px-8 py-3 bg-white/5 hover:bg-indigo-500/10 border border-white/5 hover:border-indigo-500/25 rounded-2xl text-[9px] font-black uppercase tracking-widest text-zinc-400 hover:text-indigo-400 transition-all disabled:opacity-50"
                        >
                            {isFetching && <Loader2 className="h-3 w-3 animate-spin" />}
                            Load More ({total - rawEntries.length} remaining)
                        </button>
                    </div>
                )}
            </div>
        </div>
    )
}
