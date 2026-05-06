import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { walletApi } from '../../../api';
import { PageHeader, EmptyState, ErrorMsg } from '../../../components/common';
import {
    Wallet, ArrowUpRight, ArrowDownLeft, DollarSign, Loader2, ArrowRight,
    ShieldCheck, Zap, History, TrendingUp,
    Receipt, Percent, Trophy, ChevronLeft, ChevronRight, Activity,
    Landmark, Smartphone, X
} from 'lucide-react';
import { toast } from 'react-toastify';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { PremiumStatBox, PremiumShimmer, PremiumCard } from '../../../components/PremiumUI';
import { motion, AnimatePresence } from 'framer-motion';
import { StaggerChildren, ScrollReveal } from '../../../components/animation';

/* ── Reference type config ─────────────────────────────────────── */
const REF_TYPE_MAP = {
    BOUNTY_PAYOUT:  { icon: Trophy,       label: 'Bounty',   color: '#10b981', bg: 'rgba(16,185,129,0.08)',  border: 'rgba(16,185,129,0.2)',  glow: 'rgba(16,185,129,0.12)' },
    WITHDRAWAL:     { icon: ArrowUpRight,  label: 'Withdraw', color: '#ef4444', bg: 'rgba(239,68,68,0.08)',   border: 'rgba(239,68,68,0.2)',   glow: 'rgba(239,68,68,0.12)' },
    DEPOSIT:        { icon: ArrowDownLeft, label: 'Deposit',  color: '#3b82f6', bg: 'rgba(59,130,246,0.08)',  border: 'rgba(59,130,246,0.2)',  glow: 'rgba(59,130,246,0.12)' },
    PLATFORM_FEE:   { icon: Percent,       label: 'Fee',      color: '#f59e0b', bg: 'rgba(245,158,11,0.08)',  border: 'rgba(245,158,11,0.2)',  glow: 'rgba(245,158,11,0.12)' },
};

/* ── Withdrawal schema ─────────────────────────────────────────── */
const withdrawSchema = z.object({
    amount: z.coerce.number().min(0.01, 'Amount must be at least $0.01'),
    method: z.enum(['BANK_TRANSFER', 'MOBILE_WALLET']),
    account_name: z.string().min(3, 'Account holder name is required'),
    bank_name: z.string().optional(),
    iban: z.string().optional(),
    provider: z.string().optional(),
    mobile_number: z.string().optional(),
}).refine((data) => {
    if (data.method === 'BANK_TRANSFER') {
        return !!data.bank_name && !!data.iban;
    }
    return !!data.provider && !!data.mobile_number;
}, {
    message: "Missing required account details",
    path: ['account_name'],
});

/* ── Summary action box ────────────────────────────────────────── */
function ActionBox({ icon: Icon, label, value, color, bgColor, borderColor }) {
    return (
        <div className={`relative w-full text-left p-5 rounded-[24px] border ${borderColor} ${bgColor} transition-all group overflow-hidden hover:scale-[1.02]`}>
            <div className={`h-10 w-10 rounded-2xl flex items-center justify-center mb-3 ${bgColor} border ${borderColor}`}>
                <Icon size={18} style={{ color }} />
            </div>
            <div className="text-2xl font-semibold text-white mb-1 tracking-tighter">{value}</div>
            <div className="text-xs font-semibold text-gray-500 uppercase tracking-widest">{label}</div>
        </div>
    );
}

/* ── Transaction card ──────────────────────────────────────────── */
function TransactionCard({ entry, index }) {
    const refType = REF_TYPE_MAP[entry.reference_type] || REF_TYPE_MAP.DEPOSIT;
    const TypeIcon = refType.icon;
    const isCredit = entry.entry_type === 'CREDIT';
    const date = new Date(entry.created_at);

    return (
        <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: Math.min(index * 0.04, 0.4), duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="group relative bg-[#111214] border border-white/5 rounded-[24px] overflow-hidden transition-all hover:border-white/10 hover:shadow-[0_15px_40px_rgba(0,0,0,0.5)] hover:-translate-y-0.5"
        >
            {/* Type color accent line at top */}
            <div className="h-0.5 w-full" style={{ background: `linear-gradient(90deg, ${refType.color}40, ${refType.color}00)` }} />

            {/* Subtle glow on hover */}
            <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
                style={{ background: `radial-gradient(ellipse at 50% 0%, ${refType.glow}, transparent 60%)` }} />

            <div className="relative z-10 p-5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0">
                    {/* Icon circle */}
                    <div className="w-12 h-12 rounded-2xl flex items-center justify-center border flex-shrink-0 transition-all group-hover:scale-110"
                        style={{ background: refType.bg, borderColor: refType.border }}>
                        <TypeIcon size={18} style={{ color: refType.color }} />
                    </div>

                    {/* Description + meta */}
                    <div className="min-w-0">
                        <div className="text-sm font-bold text-white tracking-tight truncate group-hover:text-indigo-300 transition-colors">
                            {entry.description}
                        </div>
                        <div className="flex items-center gap-3 mt-1.5">
                            <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-widest border"
                                style={{
                                    color: isCredit ? '#34d399' : '#f87171',
                                    background: isCredit ? 'rgba(52,211,153,0.08)' : 'rgba(248,113,113,0.08)',
                                    borderColor: isCredit ? 'rgba(52,211,153,0.2)' : 'rgba(248,113,113,0.2)',
                                }}>
                                {isCredit ? 'Credit' : 'Debit'}
                            </span>
                            <span className="text-[10px] font-bold text-gray-600 uppercase tracking-widest">
                                {refType.label}
                            </span>
                            <span className="text-[10px] font-bold text-gray-700 uppercase tracking-widest hidden sm:inline">
                                {date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Amount + Balance */}
                <div className="flex items-center gap-6 sm:gap-10 text-right flex-shrink-0">
                    <div>
                        <div className="text-[9px] font-bold text-gray-600 uppercase tracking-[0.15em] mb-1">Amount</div>
                        <div className={`text-base font-bold tracking-tighter ${isCredit ? 'text-emerald-400' : 'text-red-400'}`}>
                            {isCredit ? '+' : '-'}${Math.abs(entry.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </div>
                    </div>
                    <div className="hidden sm:block">
                        <div className="text-[9px] font-bold text-gray-600 uppercase tracking-[0.15em] mb-1">Balance</div>
                        <div className="text-base font-bold text-white tracking-tighter font-mono">
                            ${entry.running_balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </div>
                    </div>
                </div>
            </div>
        </motion.div>
    );
}

/* ── Main Component ────────────────────────────────────────────── */
export default function ResearcherWallet() {
    const queryClient = useQueryClient();
    const [isWithdrawModalOpen, setIsWithdrawModalOpen] = useState(false);
    const [isWithdrawing, setIsWithdrawing] = useState(false);
    const [page, setPage] = useState(1);

    const { register, handleSubmit, watch, reset, formState: { errors } } = useForm({
        resolver: zodResolver(withdrawSchema),
        defaultValues: { method: 'BANK_TRANSFER' }
    });

    const withdrawMethod = watch('method', 'BANK_TRANSFER');

    // Fetch Wallet
    const { data: walletData, isLoading: isWalletLoading, isError: isWalletError, refetch: refetchWallet } = useQuery({
        queryKey: ['wallet'],
        queryFn: async () => {
            const res = await walletApi.get();
            return res.data;
        },
        retry: false
    });

    const balance = Number(walletData?.available_to_withdraw ?? walletData?.balance ?? 0);
    const totalEarned = Number(walletData?.total_earned || 0);
    const pendingClearing = Number(walletData?.held_balance || 0);
    const canWithdraw = walletData?.can_withdraw !== false;

    // Fetch History
    const { data: historyData, isLoading: isHistoryLoading } = useQuery({
        queryKey: ['walletHistory', page],
        queryFn: async () => {
            const res = await walletApi.history({ page, page_size: 15 });
            return res.data;
        }
    });

    const ledgerEntries = historyData?.items || [];
    const totalPages = historyData?.pages || 1;
    const totalItems = historyData?.total || 0;

    const onWithdrawSubmit = async (data) => {
        try {
            setIsWithdrawing(true);
            const accountDetails = data.method === 'BANK_TRANSFER'
                ? JSON.stringify({
                    account_name: data.account_name?.trim(),
                    bank_name: data.bank_name?.trim(),
                    iban: data.iban?.trim(),
                })
                : JSON.stringify({
                    account_name: data.account_name?.trim(),
                    provider: data.provider?.trim(),
                    mobile_number: data.mobile_number?.trim(),
                });

            const payload = {
                amount: Number(data.amount),
                method: data.method,
                account_details: accountDetails,
            };

            await walletApi.withdraw(payload);
            toast.success(`Withdrawal of $${Number(data.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })} initiated successfully`);
            setIsWithdrawModalOpen(false);
            reset();
            queryClient.invalidateQueries({ queryKey: ['wallet'] });
            queryClient.invalidateQueries({ queryKey: ['walletHistory'] });
        } catch (err) {
            toast.error(err.response?.data?.detail || 'Withdrawal request failed');
        } finally {
            setIsWithdrawing(false);
        }
    };

    if (isWalletLoading) {
        return (
            <div className="pb-20 space-y-10">
                <div className="h-10 w-64 bg-white/5 rounded-lg" />
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {Array(4).fill(0).map((_, i) => <PremiumShimmer key={i} className="rounded-3xl h-32" />)}
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-64">
                    {Array(3).fill(0).map((_, i) => <PremiumShimmer key={i} className="rounded-3xl" />)}
                </div>
                <div className="h-[400px] bg-white/5 rounded-[48px] animate-pulse" />
            </div>
        );
    }

    if (isWalletError) {
        return (
            <div className="pb-20 space-y-10">
                <PageHeader title="Wallet Unavailable" subtitle="Could not synchronize with the financial ledger." />
                <EmptyState
                    icon={ShieldCheck}
                    title="Sync Failed"
                    description="Unable to reach your wallet data. Please verify your connection and try again."
                    action={
                        <button onClick={() => refetchWallet()}
                            className="px-6 py-2 bg-indigo-600 text-white rounded-xl font-semibold text-xs uppercase tracking-widest hover:bg-indigo-500 transition-all">
                            Retry
                        </button>
                    }
                />
            </div>
        );
    }

    return (
        <div className="pb-20 space-y-10 leading-none">
            <PageHeader
                title="Wallet"
                subtitle="Manage your earnings, track transactions, and withdraw your bounty rewards."
                actions={
                    <button
                        onClick={() => setIsWithdrawModalOpen(true)}
                        disabled={!canWithdraw || balance <= 0}
                        className="flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-[24px] font-semibold text-xs uppercase tracking-widest hover:bg-indigo-500 transition-all shadow-xl shadow-indigo-600/20 disabled:opacity-30 disabled:shadow-none"
                    >
                        <ArrowUpRight size={16} /> Withdraw
                    </button>
                }
            />

            {/* Summary Stats */}
            <StaggerChildren staggerDelay={0.07} className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
                <StaggerChildren.Item>
                    <ActionBox
                        icon={Wallet}
                        label="Available Balance"
                        value={`$${balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
                        color="#6366f1"
                        bgColor="bg-indigo-500/5"
                        borderColor="border-indigo-500/10"
                    />
                </StaggerChildren.Item>
                <StaggerChildren.Item>
                    <ActionBox
                        icon={TrendingUp}
                        label="Lifetime Earnings"
                        value={`$${totalEarned.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
                        color="#10b981"
                        bgColor="bg-emerald-500/5"
                        borderColor="border-emerald-500/10"
                    />
                </StaggerChildren.Item>
                <StaggerChildren.Item>
                    <ActionBox
                        icon={Activity}
                        label="Pending / Held"
                        value={`$${pendingClearing.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
                        color="#f59e0b"
                        bgColor="bg-amber-500/5"
                        borderColor="border-amber-500/10"
                    />
                </StaggerChildren.Item>
                <StaggerChildren.Item>
                    <ActionBox
                        icon={Receipt}
                        label="Transactions"
                        value={totalItems}
                        color="#94a3b8"
                        bgColor="bg-white/[0.02]"
                        borderColor="border-white/5"
                    />
                </StaggerChildren.Item>
            </StaggerChildren>

            {/* Balance & Details Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Main Balance Card */}
                <ScrollReveal className="lg:col-span-1">
                    <div className="p-8 sm:p-10 bg-gradient-to-br from-indigo-600 via-indigo-700 to-indigo-900 rounded-[48px] shadow-2xl shadow-indigo-600/20 relative overflow-hidden group h-full flex flex-col">
                        <div className="absolute top-0 right-0 w-80 h-80 bg-white/10 blur-[100px] -mr-40 -mt-40 group-hover:-mr-20 group-hover:-mt-20 transition-all duration-700" />
                        <div className="relative z-10 flex-1 flex flex-col">
                            <div className="flex items-center justify-between mb-10">
                                <div className="p-3 bg-white/10 backdrop-blur-md rounded-2xl border border-white/20">
                                    <Wallet className="text-white" size={24} />
                                </div>
                                <div className="text-xs font-semibold text-indigo-200 uppercase tracking-widest">Active Balance</div>
                            </div>
                            <div className="text-xs font-semibold text-indigo-300 uppercase tracking-widest mb-2">Available to Withdraw</div>
                            <div className="text-4xl sm:text-5xl font-semibold text-white tracking-tighter mb-10">
                                ${balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                            </div>
                            <div className="mt-auto space-y-3">
                                <button
                                    onClick={() => setIsWithdrawModalOpen(true)}
                                    disabled={!canWithdraw || balance <= 0}
                                    className="w-full bg-white text-indigo-700 py-4 rounded-3xl font-semibold text-xs uppercase tracking-widest hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-3 disabled:opacity-30 shadow-xl shadow-black/20"
                                >
                                    <ArrowUpRight size={18} /> Initiate Withdrawal
                                </button>
                                {!canWithdraw && (
                                    <p className="text-[10px] text-indigo-300/70 text-center uppercase tracking-widest font-semibold">
                                        Withdrawals are currently disabled
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>
                </ScrollReveal>

                {/* Right side stats */}
                <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
                    <ScrollReveal>
                        <PremiumStatBox
                            title="Lifetime Earnings"
                            value={`$${totalEarned.toLocaleString()}`}
                            icon={Zap}
                            color="green"
                            trend="EARNED"
                        />
                    </ScrollReveal>
                    <ScrollReveal>
                        <PremiumStatBox
                            title="Pending Clearing"
                            value={`$${pendingClearing.toLocaleString()}`}
                            icon={History}
                            color="amber"
                            trend="HOLD"
                        />
                    </ScrollReveal>
                    <ScrollReveal className="md:col-span-2">
                        <PremiumCard title="Withdrawal Status" icon={ShieldCheck}>
                            <div className="flex items-center gap-4 sm:gap-6">
                                <div className="flex-1 p-5 bg-white/[0.02] border border-white/5 rounded-3xl flex items-center justify-between">
                                    <div>
                                        <div className="text-[10px] font-bold text-gray-600 uppercase tracking-widest leading-none mb-1.5">State</div>
                                        <div className="text-xs font-bold text-emerald-400 uppercase tracking-tight">Active</div>
                                    </div>
                                    <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)] animate-pulse" />
                                </div>
                                <div className="flex-1 p-5 bg-white/[0.02] border border-white/5 rounded-3xl flex items-center justify-between">
                                    <div>
                                        <div className="text-[10px] font-bold text-gray-600 uppercase tracking-widest leading-none mb-1.5">Method</div>
                                        <div className="text-xs font-bold text-indigo-400 uppercase tracking-tight">Direct Disbursement</div>
                                    </div>
                                    <ArrowRight size={16} className="text-gray-700" />
                                </div>
                                <div className="flex-1 p-5 bg-white/[0.02] border border-white/5 rounded-3xl flex items-center justify-between">
                                    <div>
                                        <div className="text-[10px] font-bold text-gray-600 uppercase tracking-widest leading-none mb-1.5">Currency</div>
                                        <div className="text-xs font-bold text-white uppercase tracking-tight">{walletData?.currency_code || 'USD'}</div>
                                    </div>
                                    <DollarSign size={16} className="text-gray-700" />
                                </div>
                            </div>
                        </PremiumCard>
                    </ScrollReveal>
                </div>
            </div>

            {/* Transaction History */}
            <ScrollReveal>
                <PremiumCard
                    title="Transaction History"
                    icon={Receipt}
                    actions={
                        <div className="flex items-center gap-3">
                            <div className="text-xs font-semibold text-indigo-400 bg-indigo-500/10 px-4 py-2 rounded-full border border-indigo-500/20 uppercase tracking-widest">
                                {totalItems} Entries
                            </div>
                        </div>
                    }
                >
                    {isHistoryLoading ? (
                        <div className="space-y-3">
                            {Array(5).fill(0).map((_, i) => (
                                <PremiumShimmer key={i} className="rounded-3xl h-20" />
                            ))}
                        </div>
                    ) : ledgerEntries.length === 0 ? (
                        <EmptyState
                            icon={Receipt}
                            title="No Transactions"
                            description="Your ledger is empty. Complete bounties or make deposits to see activity here."
                        />
                    ) : (
                        <div className="space-y-3">
                            <AnimatePresence mode="wait">
                                {ledgerEntries.map((entry, idx) => (
                                    <TransactionCard key={entry.entry_id} entry={entry} index={idx} />
                                ))}
                            </AnimatePresence>
                        </div>
                    )}

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div className="flex items-center justify-between pt-8 mt-4 border-t border-white/5">
                            <div className="text-xs font-semibold text-gray-600 uppercase tracking-widest">
                                Page {page} of {totalPages}
                            </div>
                            <div className="flex items-center gap-3">
                                <button
                                    onClick={() => setPage(p => Math.max(1, p - 1))}
                                    disabled={page <= 1}
                                    className="flex items-center gap-2 px-4 py-2.5 bg-white/5 border border-white/5 rounded-2xl text-xs font-semibold text-gray-500 uppercase tracking-widest hover:bg-white/10 hover:text-white transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                                >
                                    <ChevronLeft size={14} /> Prev
                                </button>
                                <button
                                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                                    disabled={page >= totalPages}
                                    className="flex items-center gap-2 px-4 py-2.5 bg-white/5 border border-white/5 rounded-2xl text-xs font-semibold text-gray-500 uppercase tracking-widest hover:bg-white/10 hover:text-white transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                                >
                                    Next <ChevronRight size={14} />
                                </button>
                            </div>
                        </div>
                    )}
                </PremiumCard>
            </ScrollReveal>

            {/* Withdrawal Modal */}
            <AnimatePresence>
                {isWithdrawModalOpen && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-md"
                        onClick={(e) => { if (e.target === e.currentTarget) setIsWithdrawModalOpen(false); }}
                    >
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 20 }}
                            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                            className="bg-[#0f1012] border border-white/10 rounded-[40px] max-w-lg w-full overflow-hidden shadow-2xl relative max-h-[90vh] flex flex-col"
                        >
                            <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/5 blur-[100px] pointer-events-none" />

                            {/* Header */}
                            <div className="p-8 sm:p-10 border-b border-white/5 bg-white/[0.02] flex items-start justify-between relative z-10">
                                <div>
                                    <h3 className="text-2xl sm:text-3xl font-semibold text-white tracking-tighter uppercase">Request Withdrawal</h3>
                                    <p className="text-xs text-gray-500 font-semibold uppercase tracking-widest mt-2">Secure disbursement to your account</p>
                                </div>
                                <button
                                    onClick={() => setIsWithdrawModalOpen(false)}
                                    className="p-2 bg-white/5 border border-white/5 rounded-xl text-gray-500 hover:text-white hover:bg-white/10 transition-all"
                                >
                                    <X size={16} />
                                </button>
                            </div>

                            {/* Balance preview */}
                            <div className="px-8 sm:px-10 pt-6 relative z-10">
                                <div className="p-5 bg-indigo-600/10 border border-indigo-500/20 rounded-3xl flex justify-between items-center">
                                    <span className="text-xs font-semibold text-indigo-300 uppercase tracking-widest">Available</span>
                                    <span className="text-xl font-semibold text-white font-mono tracking-tighter">${balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                                </div>
                            </div>

                            {/* Form */}
                            <form onSubmit={handleSubmit(onWithdrawSubmit)} className="p-8 sm:p-10 space-y-6 overflow-y-auto custom-scrollbar relative z-10">
                                <div className="space-y-6">
                                    {/* Amount */}
                                    <div>
                                        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-widest mb-3 ml-2">Amount (USD)</label>
                                        <div className="relative">
                                            <div className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-500 font-semibold text-lg">$</div>
                                            <input
                                                {...register('amount')}
                                                type="number"
                                                step="0.01"
                                                className="w-full bg-black/40 border border-white/5 rounded-3xl p-5 pl-10 text-xl text-white font-semibold outline-none focus:border-indigo-500/50 transition-colors font-mono tracking-tighter placeholder-gray-800"
                                                placeholder="0.00"
                                            />
                                        </div>
                                        <ErrorMsg message={errors.amount?.message} />
                                    </div>

                                    {/* Method toggle */}
                                    <div>
                                        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-widest mb-3 ml-2">Channel</label>
                                        <div className="grid grid-cols-2 gap-3">
                                            <button
                                                type="button"
                                                onClick={() => reset({ ...watch(), method: 'BANK_TRANSFER' })}
                                                className={`p-4 rounded-2xl border transition-all text-xs font-semibold uppercase tracking-widest flex items-center justify-center gap-2 ${withdrawMethod === 'BANK_TRANSFER' ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-600/20' : 'bg-white/5 border-white/5 text-gray-500 hover:bg-white/[0.07]'}`}
                                            >
                                                <Landmark size={16} /> Bank Transfer
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => reset({ ...watch(), method: 'MOBILE_WALLET' })}
                                                className={`p-4 rounded-2xl border transition-all text-xs font-semibold uppercase tracking-widest flex items-center justify-center gap-2 ${withdrawMethod === 'MOBILE_WALLET' ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-600/20' : 'bg-white/5 border-white/5 text-gray-500 hover:bg-white/[0.07]'}`}
                                            >
                                                <Smartphone size={16} /> Mobile Wallet
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                {/* Account details */}
                                <div className="space-y-4 pt-4 border-t border-white/5">
                                    <label className="block text-xs font-semibold text-gray-600 uppercase tracking-widest mb-1 ml-2">Account Details</label>
                                    <input
                                        {...register('account_name')}
                                        className="w-full bg-black/40 border border-white/5 rounded-2xl p-4 text-xs text-white font-semibold outline-none focus:border-indigo-500/50 transition-colors placeholder-gray-800"
                                        placeholder="Account holder full name"
                                    />
                                    <ErrorMsg message={errors.account_name?.message} />

                                    {withdrawMethod === 'BANK_TRANSFER' ? (
                                        <div className="space-y-4">
                                            <input
                                                {...register('bank_name')}
                                                className="w-full bg-black/40 border border-white/5 rounded-2xl p-4 text-xs text-white font-semibold outline-none focus:border-indigo-500/50 transition-colors placeholder-gray-800"
                                                placeholder="Bank name"
                                            />
                                            <input
                                                {...register('iban')}
                                                className="w-full bg-black/40 border border-white/5 rounded-2xl p-4 text-xs text-white font-semibold outline-none focus:border-indigo-500/50 transition-colors placeholder-gray-800 font-mono tracking-widest"
                                                placeholder="IBAN / Account number"
                                            />
                                        </div>
                                    ) : (
                                        <div className="space-y-4">
                                            <input
                                                {...register('provider')}
                                                className="w-full bg-black/40 border border-white/5 rounded-2xl p-4 text-xs text-white font-semibold outline-none focus:border-indigo-500/50 transition-colors placeholder-gray-800"
                                                placeholder="Wallet provider (e.g., Vodafone Cash)"
                                            />
                                            <input
                                                {...register('mobile_number')}
                                                className="w-full bg-black/40 border border-white/5 rounded-2xl p-4 text-xs text-white font-semibold outline-none focus:border-indigo-500/50 transition-colors placeholder-gray-800 font-mono tracking-widest"
                                                placeholder="Mobile number"
                                            />
                                        </div>
                                    )}
                                </div>

                                {/* Actions */}
                                <div className="flex gap-3 pt-4">
                                    <button
                                        type="button"
                                        onClick={() => setIsWithdrawModalOpen(false)}
                                        className="flex-1 py-4 bg-white/5 hover:bg-white/10 rounded-2xl text-xs font-semibold text-gray-500 uppercase tracking-widest transition-all"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={isWithdrawing}
                                        className="flex-1 py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-xs font-semibold uppercase tracking-widest shadow-xl shadow-indigo-600/30 transition-all flex items-center justify-center gap-2"
                                    >
                                        {isWithdrawing ? <Loader2 className="animate-spin" size={18} /> : <><ShieldCheck size={18} /> Confirm</>}
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
