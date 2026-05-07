import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
    ArrowLeftRight, Lock, ShieldCheck, Wallet,
    Zap, FileBox, ArrowUpRight, ArrowDownLeft, Clock
} from 'lucide-react';
import { walletApi } from '../../../api';
import { PageHeader } from '../../../components/common';
import { PremiumStatBox, PremiumShimmer } from '../../../components/PremiumUI';
import { formatMoney } from '../../../utils/money';

function TxRow({ entry }) {
    const isCredit = entry.entry_type === 'CREDIT';
    return (
        <div className="group flex items-center gap-4 px-6 py-4 hover:bg-white/[0.03] transition-all border-b border-white/5 last:border-b-0">
            {/* Icon */}
            <div className={`w-10 h-10 rounded-[14px] flex items-center justify-center border shrink-0 transition-transform group-hover:scale-105 ${
                isCredit
                    ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                    : 'bg-red-500/10 border-red-500/20 text-red-400'
            }`}>
                {isCredit ? <ArrowUpRight size={16} /> : <ArrowDownLeft size={16} />}
            </div>

            {/* Description + date */}
            <div className="flex-1 min-w-0">
                <div className="text-xs font-semibold text-white uppercase tracking-tight truncate mb-1 group-hover:text-indigo-400 transition-colors">
                    {entry.description}
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                    <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.1em] text-indigo-300/60">
                        <Clock size={9} />{new Date(entry.created_at).toLocaleString()}
                    </span>
                    <span className={`px-2 py-0.5 rounded-md border text-[9px] font-black uppercase tracking-[0.1em] ${
                        isCredit
                            ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                            : 'bg-red-500/10 border-red-500/20 text-red-400'
                    }`}>
                        {entry.entry_type}
                    </span>
                </div>
            </div>

            {/* Delta + Balance */}
            <div className="flex items-center gap-6 shrink-0 text-right">
                <div>
                    <div className="text-[9px] font-black uppercase tracking-[0.15em] text-white/30 mb-0.5">Delta</div>
                    <div className={`text-sm font-black font-mono ${isCredit ? 'text-emerald-400' : 'text-red-400'}`}>
                        {isCredit ? '+' : '-'}{formatMoney(Math.abs(entry.amount), { minimumFractionDigits: 2 })}
                    </div>
                </div>
                <div className="w-px h-8 bg-white/5" />
                <div>
                    <div className="text-[9px] font-black uppercase tracking-[0.15em] text-white/30 mb-0.5">Balance</div>
                    <div className="text-sm font-black font-mono text-white">
                        {formatMoney(entry.running_balance, { minimumFractionDigits: 2 })}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default function OrgWallet() {
    const [ledgerFilter, setLedgerFilter] = useState('ALL');

    const { data: walletData, isLoading: isWalletLoading } = useQuery({
        queryKey: ['wallet'],
        queryFn: async () => (await walletApi.get()).data,
    });

    const { data: historyData, isLoading: isHistoryLoading } = useQuery({
        queryKey: ['walletHistory', 1],
        queryFn: async () => (await walletApi.history({ page: 1, page_size: 50 })).data,
    });

    if (isWalletLoading) return (
        <div className="space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {Array(3).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-36 rounded-[24px]" />)}
            </div>
            <PremiumShimmer className="h-[500px] rounded-[32px]" />
        </div>
    );

    const ownerLabel   = walletData?.owner_label || 'Organization';
    const heldBalance  = Number(walletData?.held_balance || 0);
    const balance      = Number(walletData?.balance || 0);
    const activeHolds  = Number(walletData?.active_escrow_holds || 0);

    const ledgerEntries = (historyData?.items || []).filter(e =>
        ledgerFilter === 'ALL' || e.entry_type === ledgerFilter
    );

    const FILTERS = ['ALL', 'CREDIT', 'DEBIT'];

    return (
        <div className="pb-20 space-y-8 leading-none">
            <div className="reveal-up">
                <PageHeader
                    title="Financial Wallet"
                    subtitle="Track your escrow funds and payment holds."
                    variant="premium"
                    actions={
                        <Link to="/org/payments"
                            className="flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-xs font-black uppercase tracking-widest shadow-xl shadow-indigo-600/30 transition-all">
                            <ArrowLeftRight size={15} /> Manage Payments
                        </Link>
                    }
                />
            </div>

            {/* Stats */}
            <div className="reveal-up grid grid-cols-1 sm:grid-cols-3 gap-4">
                <PremiumStatBox title="Total Held"        value={formatMoney(heldBalance, { minimumFractionDigits: 2 })} icon={Lock}       color="indigo"  trend="SECURED"  onClick={() => setLedgerFilter('ALL')}    />
                <PremiumStatBox title="Active Holds"      value={activeHolds}                    icon={ShieldCheck} color="emerald" trend="VERIFIED" onClick={() => setLedgerFilter('DEBIT')}  />
                <PremiumStatBox title="Available Balance" value={formatMoney(0, { minimumFractionDigits: 2 })}                          icon={Zap}        color="red"     trend="LOCKED"   onClick={() => setLedgerFilter('CREDIT')} />
            </div>

            {/* Transaction history card */}
            <div className="reveal-up bg-[#111214] border border-white/5 rounded-[32px] overflow-hidden">

                {/* Card header */}
                <div className="flex items-center justify-between px-7 py-5 border-b border-white/5">
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
                            <FileBox size={15} className="text-indigo-400" />
                        </div>
                        <span className="text-xs font-black uppercase tracking-[0.15em] text-white">Transaction History</span>
                    </div>
                    {/* Filter tabs */}
                    <div className="flex items-center gap-1.5">
                        {FILTERS.map(f => (
                            <button key={f} onClick={() => setLedgerFilter(f)}
                                className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-[0.1em] transition-all ${
                                    ledgerFilter === f
                                        ? 'bg-indigo-500/20 border border-indigo-500/30 text-indigo-400'
                                        : 'text-white/50 hover:text-white border border-transparent'
                                }`}>
                                {f}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Global ledger balance banner */}
                <div className="mx-6 mt-5 mb-4 flex items-center justify-between px-6 py-4 bg-indigo-500/10 border border-indigo-500/20 rounded-2xl">
                    <div className="flex items-center gap-3">
                        <Wallet size={18} className="text-indigo-400 shrink-0" />
                        <div>
                            <div className="text-[10px] font-black uppercase tracking-[0.15em] text-indigo-300/70 mb-0.5">Global Ledger Balance</div>
                            <div className="text-lg font-black text-white font-mono">{formatMoney(balance, { minimumFractionDigits: 2 })}</div>
                        </div>
                    </div>
                    <span className="px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-[10px] font-black uppercase tracking-[0.1em] text-emerald-400">
                        Active
                    </span>
                </div>

                {/* Entries */}
                {isHistoryLoading ? (
                    <div className="p-6 space-y-3">
                        {Array(5).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-16 rounded-2xl" />)}
                    </div>
                ) : ledgerEntries.length === 0 ? (
                    <div className="py-20 text-center">
                        <Wallet size={32} className="text-white/10 mx-auto mb-4" />
                        <div className="text-xs font-bold uppercase tracking-widest text-white/25">No transactions yet</div>
                    </div>
                ) : (
                    <div className="pb-2">
                        {ledgerEntries.map(entry => <TxRow key={entry.entry_id} entry={entry} />)}
                    </div>
                )}
            </div>
        </div>
    );
}
