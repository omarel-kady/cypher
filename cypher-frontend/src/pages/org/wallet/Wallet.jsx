import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowLeftRight, Lock, ShieldCheck, Wallet, Zap, FileBox, ArrowUpRight, Clock } from 'lucide-react';
import { walletApi } from '../../../api';
import { EmptyState, PageHeader } from '../../../components/common';
import { PremiumCard, PremiumStatBox, PremiumShimmer } from '../../../components/PremiumUI';
import { StaggerChildren, ScrollReveal } from '../../../components/animation';
import { motion, AnimatePresence } from 'framer-motion';

function formatMoney(value) {
    return Number(value || 0).toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}

export default function OrgWallet() {
    const [page] = useState(1);
    const [ledgerFilter, setLedgerFilter] = useState('ALL');

    const { data: walletData, isLoading: isWalletLoading } = useQuery({
        queryKey: ['wallet'],
        queryFn: async () => {
            const res = await walletApi.get();
            return res.data;
        }
    });

    const { data: historyData, isLoading: isHistoryLoading } = useQuery({
        queryKey: ['walletHistory', page],
        queryFn: async () => {
            const res = await walletApi.history({ page, page_size: 20 });
            return res.data;
        }
    });

    if (isWalletLoading) {
        return (
            <div className="space-y-10">
                <div className="h-10 w-64 bg-white/5 rounded-lg" />
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                    {Array(3).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-40 rounded-3xl" />)}
                </div>
                <PremiumShimmer className="h-[500px] rounded-[48px]" />
            </div>
        );
    }

    const ownerLabel = walletData?.owner_label || 'Organization';
    const heldBalance = Number(walletData?.held_balance || 0);
    const balance = Number(walletData?.balance || 0);
    const activeHolds = Number(walletData?.active_escrow_holds || 0);
    const ledgerEntries = (historyData?.items || []).filter(e => {
        if (ledgerFilter === 'ALL') return true;
        return e.entry_type === ledgerFilter;
    });

    return (
        <div className="pb-20 space-y-8 sm:space-y-10 leading-none">
            <ScrollReveal>
                <PageHeader
                    title={`${ownerLabel} Organization Wallet`}
                    subtitle="Track your escrow funds and payment holds."
                    actions={
                        <Link to="/org/payments" className="px-6 sm:px-8 py-3 sm:py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-xs font-semibold uppercase tracking-widest shadow-xl shadow-indigo-600/30 transition-all flex items-center gap-3">
                            <ArrowLeftRight size={16} /> Manage Payments
                        </Link>
                    }
                />
            </ScrollReveal>

            <ScrollReveal delay={0.1}>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
                    <PremiumStatBox
                        title="Total Held"
                        value={`$${formatMoney(heldBalance)}`}
                        icon={Lock}
                        color="indigo"
                        trend="SECURED"
                        description="Funds held in escrow."
                        onClick={() => setLedgerFilter('ALL')}
                    />
                    <PremiumStatBox
                        title="Active Holds"
                        value={activeHolds}
                        icon={ShieldCheck}
                        color="emerald"
                        trend="VERIFIED"
                        description="Confirmed payment holds."
                        onClick={() => setLedgerFilter('DEBIT')}
                    />
                    <PremiumStatBox
                        title="Available Balance"
                        value="$0.00"
                        icon={Zap}
                        color="red"
                        trend="LOCKED"
                        description="Withdrawals currently unavailable."
                        onClick={() => setLedgerFilter('CREDIT')}
                    />
                </div>
            </ScrollReveal>

            <ScrollReveal delay={0.2}>
                <PremiumCard title="Transaction History" icon={FileBox}>
                    <div className="space-y-6">
                        <div className="p-4 sm:p-8 bg-indigo-500/5 border border-indigo-500/10 rounded-[24px] sm:rounded-[32px] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-indigo-500/10 rounded-2xl text-indigo-400 border border-indigo-500/20 shrink-0">
                                    <Wallet size={20} />
                                </div>
                                <div>
                                    <div className="text-xs font-semibold text-indigo-400/80 uppercase tracking-widest mb-1">Global Ledger Balance</div>
                                    <div className="text-xl font-semibold text-white tracking-tighter">${formatMoney(balance)}</div>
                                </div>
                            </div>
                            <div className="text-xs font-bold text-indigo-400 bg-indigo-500/10 px-4 py-2 rounded-full border border-indigo-500/20 uppercase tracking-widest self-start sm:self-auto">Active</div>
                        </div>

                        {/* Filter tabs */}
                        <div className="flex flex-wrap gap-2">
                            {['ALL', 'CREDIT', 'DEBIT'].map(f => (
                                <button
                                    key={f}
                                    onClick={() => setLedgerFilter(f)}
                                    className={`px-4 py-2 rounded-xl text-xs font-semibold uppercase tracking-widest border transition-all ${
                                        ledgerFilter === f
                                        ? 'bg-indigo-600 text-white border-indigo-500'
                                        : 'bg-white/5 text-gray-400 border-white/10 hover:bg-white/10'
                                    }`}
                                >
                                    {f}
                                </button>
                            ))}
                        </div>

                        <AnimatePresence mode="wait">
                            {isHistoryLoading ? (
                                <div className="space-y-4">
                                    {Array(5).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-24 rounded-3xl" />)}
                                </div>
                            ) : ledgerEntries.length === 0 ? (
                                <div className="p-12 sm:p-20 flex flex-col items-center justify-center text-gray-700">
                                    <Wallet size={48} className="mb-6 opacity-20" />
                                    <span className="text-xs font-semibold uppercase tracking-widest opacity-50">No transactions yet</span>
                                </div>
                            ) : (
                                <StaggerChildren className="space-y-4">
                                    {ledgerEntries.map((entry) => (
                                        <div
                                            key={entry.entry_id}
                                            className="p-4 sm:p-6 bg-black/40 border border-white/5 rounded-[24px] sm:rounded-[32px] hover:border-white/10 transition-all group flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                                        >
                                            <div className="flex items-center gap-4 min-w-0">
                                                <div className={`w-10 h-10 sm:w-12 sm:h-12 shrink-0 rounded-2xl flex items-center justify-center border transition-all ${
                                                    entry.entry_type === 'CREDIT'
                                                    ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500 group-hover:rotate-12'
                                                    : 'bg-red-500/10 border-red-500/20 text-red-500 group-hover:-rotate-12'
                                                }`}>
                                                    {entry.entry_type === 'CREDIT' ? <ArrowUpRight size={18} /> : <ArrowLeftRight size={18} />}
                                                </div>
                                                <div className="min-w-0">
                                                    <div className="text-sm font-semibold text-white tracking-tight uppercase leading-none mb-2 truncate">{entry.description}</div>
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-400/80 uppercase tracking-widest">
                                                            <Clock size={11} className="text-indigo-400/60 shrink-0" /> {new Date(entry.created_at).toLocaleString()}
                                                        </div>
                                                        <div className={`text-xs font-semibold uppercase tracking-widest px-2 py-0.5 rounded border ${
                                                            entry.entry_type === 'CREDIT' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' : 'bg-red-500/10 text-red-400 border-red-500/20'
                                                        }`}>
                                                            {entry.entry_type}_TRANSMISSION
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-4 sm:gap-8 bg-white/[0.02] border border-white/5 p-3 sm:p-4 rounded-2xl group-hover:bg-white/[0.05] transition-all shrink-0">
                                                <div>
                                                    <div className="text-xs font-semibold text-indigo-400/80 uppercase tracking-widest mb-1">Delta</div>
                                                    <div className={`text-base sm:text-lg font-semibold tracking-tighter ${entry.amount >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                                                        {entry.amount >= 0 ? '+' : '-'}${formatMoney(Math.abs(entry.amount))}
                                                    </div>
                                                </div>
                                                <div className="w-px h-8 bg-white/5" />
                                                <div>
                                                    <div className="text-xs font-semibold text-indigo-400/80 uppercase tracking-widest mb-1">Balance</div>
                                                    <div className="text-base sm:text-lg font-semibold text-white tracking-tighter font-mono">
                                                        ${formatMoney(entry.running_balance)}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </StaggerChildren>
                            )}
                        </AnimatePresence>
                    </div>
                </PremiumCard>
            </ScrollReveal>
        </div>
    );
}
