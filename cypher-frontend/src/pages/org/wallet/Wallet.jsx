import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowLeftRight, Lock, ShieldCheck, Wallet, Zap, FileBox, ArrowUpRight, Clock } from 'lucide-react';
import { walletApi } from '../../../api';
import { EmptyState, PageHeader } from '../../../components/common';
import { PremiumCard, PremiumStatBox, PremiumShimmer } from '../../../components/PremiumUI';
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
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {Array(3).fill(0).map((_, i) => <PremiumShimmer key={i} h="160px" />)}
                </div>
                <PremiumShimmer h="500px" />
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
        <div className="pb-20 space-y-10 leading-none">
            <PageHeader
                title={`${ownerLabel} Treasury Nexus`}
                subtitle="High-fidelity tracking of capital assets currently secured within the Cypher escrow protocol."
                actions={
                    <Link to="/org/payments" className="px-8 py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-xl shadow-indigo-600/30 transition-all flex items-center gap-3">
                        <ArrowLeftRight size={16} /> MANAGE ESCROW ASSETS
                    </Link>
                }
            />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <PremiumStatBox 
                    title="Total Escrow Held" 
                    value={`$${formatMoney(heldBalance)}`} 
                    icon={Lock} 
                    color="indigo" 
                    trend="SECURED" 
                    description="Assets currently locked in protocol arbitration."
                    onClick={() => setLedgerFilter('ALL')}
                />
                <PremiumStatBox 
                    title="Active Protocol Holds" 
                    value={activeHolds} 
                    icon={ShieldCheck} 
                    color="emerald" 
                    trend="VERIFIED" 
                    description="Successfully authorized escrow instances."
                    onClick={() => setLedgerFilter('DEBIT')}
                />
                <PremiumStatBox 
                    title="Withdrawable Liquidity" 
                    value="$0.00" 
                    icon={Zap} 
                    color="red" 
                    trend="LOCKED" 
                    description="Withdrawal pipelines currently offline."
                    onClick={() => setLedgerFilter('CREDIT')}
                />
            </div>

            <PremiumCard title="Escrow Hold Ledger" icon={FileBox}>
                <div className="space-y-6">
                    <div className="p-8 bg-indigo-500/5 border border-indigo-500/10 rounded-[32px] flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <div className="p-3 bg-indigo-500/10 rounded-2xl text-indigo-400 border border-indigo-500/20">
                                <Wallet size={20} />
                            </div>
                            <div>
                                <div className="text-[10px] font-black text-indigo-400/80 uppercase tracking-widest mb-1">Global Ledger Balance</div>
                                <div className="text-xl font-black text-white tracking-tighter">${formatMoney(balance)}</div>
                            </div>
                        </div>
                        <div className="text-[10px] font-bold text-indigo-400 bg-indigo-500/10 px-4 py-2 rounded-full border border-indigo-500/20 uppercase tracking-[0.2em]">SYNCHRONIZED_ACTIVE</div>
                    </div>

                    <AnimatePresence mode="wait">
                        {isHistoryLoading ? (
                            <div className="space-y-4">
                                {Array(5).fill(0).map((_, i) => <PremiumShimmer key={i} h="100px" />)}
                            </div>
                        ) : ledgerEntries.length === 0 ? (
                            <div className="p-20 flex flex-col items-center justify-center text-gray-700">
                                <Wallet size={48} className="mb-6 opacity-20" />
                                <span className="text-xs font-black uppercase tracking-widest opacity-50">No hold signatures detected in matrix</span>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {ledgerEntries.map((entry, idx) => (
                                    <motion.div 
                                        initial={{ opacity: 0, x: -10 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: idx * 0.05 }}
                                        key={entry.entry_id} 
                                        className="p-8 bg-black/40 border border-white/5 rounded-[40px] hover:border-white/10 transition-all group flex flex-col md:flex-row md:items-center justify-between gap-6"
                                    >
                                        <div className="flex items-center gap-6">
                                            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center border transition-all ${
                                                entry.entry_type === 'CREDIT' 
                                                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500 group-hover:rotate-12' 
                                                : 'bg-red-500/10 border-red-500/20 text-red-500 group-hover:-rotate-12'
                                            }`}>
                                                {entry.entry_type === 'CREDIT' ? <ArrowUpRight size={24} /> : <ArrowLeftRight size={24} />}
                                            </div>
                                            <div>
                                                <div className="text-base font-black text-white tracking-tight uppercase leading-none mb-2">{entry.description}</div>
                                                <div className="flex items-center gap-4">
                                                    <div className="flex items-center gap-2 text-[10px] font-bold text-indigo-400/80 uppercase tracking-widest">
                                                        <Clock size={12} className="text-indigo-400/60" /> {new Date(entry.created_at).toLocaleString()}
                                                    </div>
                                                    <div className={`text-[9px] font-black uppercase tracking-[0.2em] px-2 py-0.5 rounded border ${
                                                        entry.entry_type === 'CREDIT' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' : 'bg-red-500/10 text-red-400 border-red-500/20'
                                                    }`}>
                                                        {entry.entry_type}_TRANSMISSION
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                        
                                        <div className="flex items-center gap-10 bg-white/[0.02] border border-white/5 p-4 rounded-3xl group-hover:bg-white/[0.05] transition-all">
                                            <div className="text-right">
                                                <div className="text-[10px] font-black text-indigo-400/80 uppercase tracking-widest mb-1">Delta</div>
                                                <div className={`text-xl font-black tracking-tighter ${entry.amount >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                                                    {entry.amount >= 0 ? '+' : '-'}${formatMoney(Math.abs(entry.amount))}
                                                </div>
                                            </div>
                                            <div className="w-px h-10 bg-white/5" />
                                            <div className="text-right">
                                                <div className="text-[10px] font-black text-indigo-400/80 uppercase tracking-widest mb-1">State_Balance</div>
                                                <div className="text-xl font-black text-white tracking-tighter font-mono">
                                                    ${formatMoney(entry.running_balance)}
                                                </div>
                                            </div>
                                        </div>
                                    </motion.div>
                                ))}
                            </div>
                        )}
                    </AnimatePresence>
                </div>
            </PremiumCard>
        </div>
    );
}
