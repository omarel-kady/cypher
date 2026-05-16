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
import { PremiumStatBox, PremiumShimmer, PremiumCard, PremiumDropdown } from '../../../components/PremiumUI';
import { motion, AnimatePresence } from 'framer-motion';
import { StaggerChildren, ScrollReveal } from '../../../components/animation';
import { formatMoney } from '../../../utils/money';

const MotionDiv = motion.div;

/* ── Reference type config ─────────────────────────────────────── */
const REF_TYPE_MAP = {
    BOUNTY_PAYOUT:  { icon: Trophy,       label: 'Bounty',   color: '#10b981', bg: 'rgba(16,185,129,0.08)',  border: 'rgba(16,185,129,0.2)',  glow: 'rgba(16,185,129,0.12)' },
    WITHDRAWAL:     { icon: ArrowUpRight,  label: 'Withdraw', color: '#ef4444', bg: 'rgba(239,68,68,0.08)',   border: 'rgba(239,68,68,0.2)',   glow: 'rgba(239,68,68,0.12)' },
    DEPOSIT:        { icon: ArrowDownLeft, label: 'Deposit',  color: '#3b82f6', bg: 'rgba(59,130,246,0.08)',  border: 'rgba(59,130,246,0.2)',  glow: 'rgba(59,130,246,0.12)' },
    PLATFORM_FEE:   { icon: Percent,       label: 'Fee',      color: '#f59e0b', bg: 'rgba(245,158,11,0.08)',  border: 'rgba(245,158,11,0.2)',  glow: 'rgba(245,158,11,0.12)' },
};

const WITHDRAW_METHOD_OPTIONS = [
    { value: 'BANK_TRANSFER', label: 'Bank Transfer' },
    { value: 'MOBILE_WALLET', label: 'Mobile Wallet' },
];

const MOBILE_WALLET_PROVIDER_OPTIONS = [
    { value: 'Vodafone Cash', label: 'Vodafone Cash' },
    { value: 'Orange Cash', label: 'Orange Cash' },
    { value: 'Etisalat Cash', label: 'Etisalat Cash' },
    { value: 'WE Pay', label: 'WE Pay' },
];

const EGYPT_MOBILE_PREFIX = '+20';

function detectEgyptianWalletProvider(raw) {
    const digitsOnly = String(raw || '').replace(/\D/g, '');
    const normalizedLocal = digitsOnly.startsWith('0')
        ? digitsOnly
        : `0${digitsOnly}`;
    const prefix = normalizedLocal.slice(0, 3);

    if (prefix === '010') return 'Vodafone Cash';
    if (prefix === '011') return 'Etisalat Cash';
    if (prefix === '012') return 'Orange Cash';
    if (prefix === '015') return 'WE Pay';
    return '';
}

function isValidEgyptianWalletLocalNumber(raw) {
    const digitsOnly = String(raw || '').replace(/\D/g, '');
    return /^1[0125]\d{8}$/.test(digitsOnly) || /^01[0125]\d{8}$/.test(digitsOnly);
}

function normalizeEgyptianMobileNumber(raw) {
    const digitsOnly = String(raw || '').replace(/\D/g, '');
    if (!isValidEgyptianWalletLocalNumber(digitsOnly)) return '';
    const normalizedDigits = digitsOnly.startsWith('0') ? digitsOnly.slice(1) : digitsOnly;
    return `${EGYPT_MOBILE_PREFIX}${normalizedDigits}`;
}

/* ── Withdrawal schema ─────────────────────────────────────────── */
const withdrawSchema = z.object({
    amount: z.coerce.number().min(1, 'Amount must be at least 1 EGP'),
    method: z.enum(['BANK_TRANSFER', 'MOBILE_WALLET']),
    account_name: z.string().trim().min(3, 'Account holder name is required'),
    bank_name: z.string().optional(),
    iban: z.string().optional(),
    provider: z.string().optional(),
    mobile_number: z.string().optional(),
}).superRefine((data, ctx) => {
    if (data.method === 'BANK_TRANSFER') {
        const bankName = data.bank_name?.trim() || '';
        const iban = data.iban?.replace(/\s+/g, '').toUpperCase() || '';

        if (!bankName) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: 'Egyptian bank name is required',
                path: ['bank_name'],
            });
        }

        if (!iban) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: 'Egyptian IBAN or local account number is required',
                path: ['iban'],
            });
        }

        }
    if (data.method === 'MOBILE_WALLET') {
        const detectedProvider = detectEgyptianWalletProvider(data.mobile_number);

        if (!detectedProvider) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: 'Enter a valid Egyptian mobile number starting with 10, 11, 12, or 15 after +20',
                path: ['mobile_number'],
            });
        }

        if (!isValidEgyptianWalletLocalNumber(data.mobile_number)) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: 'Enter a valid Egyptian mobile number starting with 10, 11, 12, or 15 after +20',
                path: ['mobile_number'],
            });
        }

        if ((data.provider || '') !== detectedProvider) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: 'Wallet provider is detected automatically from the mobile number',
                path: ['provider'],
            });
        }
    }
});

/* ── Summary action box ────────────────────────────────────────── */
function ActionBox({ icon, label, value, color, bgColor, borderColor }) {
    const Icon = icon;

    return (
        <div className={`relative w-full text-left p-5 rounded-[24px] border ${borderColor} ${bgColor} transition-all group overflow-hidden hover:scale-[1.02]`}>
            <div className={`h-10 w-10 rounded-2xl flex items-center justify-center mb-3 ${bgColor} border ${borderColor}`}>
                <Icon size={18} style={{ color }} />
            </div>
            <div className="text-2xl font-semibold text-white mb-1 tracking-tighter">{value}</div>
            <div className="text-xs text-gray-500">{label}</div>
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
        <MotionDiv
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
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold border"
                                style={{
                                    color: isCredit ? '#34d399' : '#f87171',
                                    background: isCredit ? 'rgba(52,211,153,0.08)' : 'rgba(248,113,113,0.08)',
                                    borderColor: isCredit ? 'rgba(52,211,153,0.2)' : 'rgba(248,113,113,0.2)',
                                }}>
                                {isCredit ? 'Credit' : 'Debit'}
                            </span>
                            <span className="text-xs text-gray-500">
                                {refType.label}
                            </span>
                            <span className="text-xs text-gray-600 hidden sm:inline">
                                {date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Amount + Balance */}
                <div className="flex items-center gap-6 sm:gap-10 text-right flex-shrink-0">
                    <div>
                        <div className="text-xs text-gray-500 mb-1">Amount</div>
                        <div className={`text-base font-bold tracking-tighter ${isCredit ? 'text-emerald-400' : 'text-red-400'}`}>
                            {isCredit ? '+' : '-'}{formatMoney(Math.abs(entry.amount), { minimumFractionDigits: 2 })}
                        </div>
                    </div>
                    <div className="hidden sm:block">
                        <div className="text-xs text-gray-500 mb-1">Balance</div>
                        <div className="text-base font-bold text-white tracking-tighter font-mono">
                            {formatMoney(entry.running_balance, { minimumFractionDigits: 2 })}
                        </div>
                    </div>
                </div>
            </div>
        </MotionDiv>
    );
}

/* ── Main Component ────────────────────────────────────────────── */
export default function ResearcherWallet() {
    const queryClient = useQueryClient();
    const [isWithdrawModalOpen, setIsWithdrawModalOpen] = useState(false);
    const [isWithdrawing, setIsWithdrawing] = useState(false);
    const [page, setPage] = useState(1);

    const { register, handleSubmit, watch, reset, setValue, setError, clearErrors, formState: { errors } } = useForm({
        resolver: zodResolver(withdrawSchema),
        defaultValues: {
            method: 'BANK_TRANSFER',
            account_name: '',
            bank_name: '',
            iban: '',
            provider: '',
            mobile_number: '',
        },
        mode: 'onBlur',
        reValidateMode: 'onChange',
    });

    const withdrawMethod = watch('method', 'BANK_TRANSFER');
    const selectedProvider = watch('provider', '');
    const mobileNumber = watch('mobile_number', '');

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
            clearErrors('amount');

            if (Number(data.amount) > balance) {
                setError('amount', { type: 'manual', message: 'Amount cannot exceed your available balance' });
                return;
            }

            const accountDetails = data.method === 'BANK_TRANSFER'
                ? JSON.stringify({
                    account_name: data.account_name?.trim(),
                    bank_name: data.bank_name?.trim(),
                    iban: data.iban?.replace(/\s+/g, '').toUpperCase(),
                })
                : JSON.stringify({
                    account_name: data.account_name?.trim(),
                    provider: data.provider?.trim(),
                    mobile_number: normalizeEgyptianMobileNumber(data.mobile_number),
                });

            const payload = {
                amount: Number(data.amount),
                method: data.method,
                account_details: accountDetails,
            };

            await walletApi.withdraw(payload);
            toast.success(`Capital disbursement initiated: ${formatMoney(data.amount)}`);
            setIsWithdrawModalOpen(false);
            reset({
                method: 'BANK_TRANSFER',
                account_name: '',
                bank_name: '',
                iban: '',
                provider: '',
                mobile_number: '',
            });
            queryClient.invalidateQueries({ queryKey: ['wallet'] });
            queryClient.invalidateQueries({ queryKey: ['walletHistory'] });
        } catch (err) {
            toast.error(err.userMessage || err.response?.data?.detail || 'Withdrawal request failed');
        } finally {
            setIsWithdrawing(false);
        }
    };

    const handleMethodChange = (method) => {
        setValue('method', method, { shouldDirty: true, shouldValidate: true });

        if (method === 'BANK_TRANSFER') {
            setValue('provider', '', { shouldDirty: true, shouldValidate: false });
            setValue('mobile_number', '', { shouldDirty: true, shouldValidate: false });
            clearErrors(['provider', 'mobile_number']);
            return;
        }

        setValue('bank_name', '', { shouldDirty: true, shouldValidate: false });
        setValue('iban', '', { shouldDirty: true, shouldValidate: false });
        clearErrors(['bank_name', 'iban']);
    };

    const handleMobileNumberChange = (e) => {
        const rawDigits = String(e.target.value || '').replace(/\D/g, '');
        const nextValue = rawDigits.startsWith('0') ? rawDigits.slice(1, 11) : rawDigits.slice(0, 10);
        const detectedProvider = detectEgyptianWalletProvider(nextValue);

        setValue('mobile_number', nextValue, { shouldDirty: true, shouldValidate: true });
        setValue('provider', detectedProvider, { shouldDirty: true, shouldValidate: true });

        if (detectedProvider) {
            clearErrors('provider');
        }
    };

    if (isWalletLoading) {
        return (
            <div className="pb-20 space-y-6">
                <div className="h-10 w-64 bg-white/5 rounded-lg" />
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {Array(4).fill(0).map((_, i) => <PremiumShimmer key={i} className="rounded-2xl h-32" />)}
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-64">
                    {Array(3).fill(0).map((_, i) => <PremiumShimmer key={i} className="rounded-2xl" />)}
                </div>
                <div className="h-[400px] bg-white/5 rounded-2xl animate-pulse" />
            </div>
        );
    }

    if (isWalletError) {
        return (
            <div className="pb-20 space-y-6">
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
        <div className="pb-20 space-y-6 leading-none">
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
                        value={formatMoney(balance, { minimumFractionDigits: 2 })}
                        color="#6366f1"
                        bgColor="bg-indigo-500/5"
                        borderColor="border-indigo-500/10"
                    />
                </StaggerChildren.Item>
                <StaggerChildren.Item>
                    <ActionBox
                        icon={TrendingUp}
                        label="Lifetime Earnings"
                        value={formatMoney(totalEarned, { minimumFractionDigits: 2 })}
                        color="#10b981"
                        bgColor="bg-emerald-500/5"
                        borderColor="border-emerald-500/10"
                    />
                </StaggerChildren.Item>
                <StaggerChildren.Item>
                    <ActionBox
                        icon={Activity}
                        label="Pending / Held"
                        value={formatMoney(pendingClearing, { minimumFractionDigits: 2 })}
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
                    <div className="p-5 bg-gradient-to-br from-indigo-600 via-indigo-700 to-indigo-900 rounded-[24px] shadow-2xl shadow-indigo-600/20 relative overflow-hidden group h-full flex flex-col">
                        <div className="relative z-10 flex-1 flex flex-col">
                            <div className="flex items-center justify-between mb-4">
                                <div className="p-3 bg-white/10 backdrop-blur-md rounded-2xl border border-white/20">
                                    <Wallet className="text-white" size={24} />
                                </div>
                                <div className="text-xs text-indigo-200">Active Balance</div>
                            </div>
                            <div className="text-xs text-indigo-300 mb-2">Available to Withdraw</div>
                            <div className="text-3xl font-semibold text-white tracking-tighter mb-6">
                                {formatMoney(balance, { minimumFractionDigits: 2 })}
                            </div>
                            <div className="mt-auto space-y-3">
                                <button
                                    onClick={() => setIsWithdrawModalOpen(true)}
                                    disabled={!canWithdraw || balance <= 0}
                                    className="btn btn-primary w-full flex items-center justify-center gap-2 text-xs disabled:opacity-30"
                                >
                                    <ArrowUpRight size={16} /> Initiate Withdrawal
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
                            value={formatMoney(totalEarned)}
                            icon={Zap}
                            color="green"
                            trend="EARNED"
                        />
                    </ScrollReveal>
                    <ScrollReveal>
                        <PremiumStatBox
                            title="Pending Clearing"
                            value={formatMoney(pendingClearing)}
                            icon={History}
                            color="amber"
                            trend="HOLD"
                        />
                    </ScrollReveal>
                    <ScrollReveal className="md:col-span-2">
                        <PremiumCard title="Withdrawal Status" icon={ShieldCheck}>
                            <div className="flex items-center gap-4 sm:gap-6">
                                <div className="flex-1 p-4 bg-white/[0.02] border border-white/5 rounded-2xl flex items-center justify-between">
                                    <div>
                                        <div className="text-xs text-gray-500 mb-1">State</div>
                                        <div className="text-xs font-bold text-emerald-400 uppercase tracking-tight">Active</div>
                                    </div>
                                    <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)] animate-pulse" />
                                </div>
                                <div className="flex-1 p-4 bg-white/[0.02] border border-white/5 rounded-2xl flex items-center justify-between">
                                    <div>
                                        <div className="text-xs text-gray-500 mb-1">Method</div>
                                        <div className="text-xs font-bold text-indigo-400 uppercase tracking-tight">Direct Disbursement</div>
                                    </div>
                                    <ArrowRight size={16} className="text-gray-700" />
                                </div>
                                <div className="flex-1 p-4 bg-white/[0.02] border border-white/5 rounded-2xl flex items-center justify-between">
                                    <div>
                                        <div className="text-xs text-gray-500 mb-1">Currency</div>
                                        <div className="text-xs font-bold text-white uppercase tracking-tight">{walletData?.currency_code || 'EGP'}</div>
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
                            <div className="text-xs text-gray-500 px-3 py-1 rounded-full border border-white/10 bg-white/5">
                                {totalItems} Entries
                            </div>
                        </div>
                    }
                >
                    {isHistoryLoading ? (
                        <div className="space-y-3">
                            {Array(5).fill(0).map((_, i) => (
                                <PremiumShimmer key={i} className="rounded-2xl h-20" />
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
                            <div className="text-xs text-gray-500">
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
                    <MotionDiv
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-md"
                        onClick={(e) => { if (e.target === e.currentTarget) setIsWithdrawModalOpen(false); }}
                    >
                        <MotionDiv
                            initial={{ opacity: 0, scale: 0.95, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 20 }}
                            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                            className="bg-[#0f1012] border border-white/10 rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl relative max-h-[90vh] flex flex-col"
                        >

                            {/* Header */}
                            <div className="p-5 border-b border-white/5 bg-white/[0.02] flex items-start justify-between relative z-10">
                                <div>
                                    <h3 className="text-sm font-semibold text-white">Request Withdrawal</h3>
                                    <p className="text-xs text-gray-500 mt-1">Secure disbursement to your account</p>
                                </div>
                                <button
                                    onClick={() => setIsWithdrawModalOpen(false)}
                                    className="p-2 bg-white/5 border border-white/5 rounded-xl text-gray-500 hover:text-white hover:bg-white/10 transition-all"
                                >
                                    <X size={16} />
                                </button>
                            </div>

                            {/* Balance preview */}
                            <div className="px-5 pt-4 relative z-10">
                                <div className="p-4 bg-indigo-600/10 border border-indigo-500/20 rounded-2xl flex justify-between items-center">
                                    <span className="text-xs text-gray-500">Available</span>
                                    <span className="text-sm font-semibold text-white font-mono">{formatMoney(balance, { minimumFractionDigits: 2 })}</span>
                                </div>
                            </div>

                            {/* Form */}
                            <form onSubmit={handleSubmit(onWithdrawSubmit)} className="p-5 space-y-6 overflow-y-auto custom-scrollbar relative z-10">
                                <div className="space-y-6">
                                    {/* Amount */}
                                    <div>
                                        <label className="block text-xs text-gray-500 mb-2 ml-1">Amount (EGP)</label>
                                        <div className="relative">
                                            <input
                                                {...register('amount')}
                                                type="number"
                                                step="0.01"
                                                min="1"
                                                max={Math.max(balance, 0)}
                                                className="input w-full pr-14"
                                                placeholder="0.00"
                                            />
                                            <div className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 text-xs">EGP</div>
                                        </div>
                                        <ErrorMsg message={errors.amount?.message} />
                                    </div>

                                    {/* Method toggle */}
                                    <div>
                                        <label className="block text-xs text-gray-500 mb-2 ml-1">Channel</label>
                                        <PremiumDropdown
                                            options={WITHDRAW_METHOD_OPTIONS}
                                            value={withdrawMethod}
                                            onChange={handleMethodChange}
                                            placeholder="Select withdrawal channel"
                                            icon={withdrawMethod === 'MOBILE_WALLET' ? Smartphone : Landmark}
                                        />
                                    </div>
                                </div>

                                {/* Account details */}
                                <div className="space-y-4 pt-4 border-t border-white/5">
                                    <label className="block text-xs text-gray-500 mb-1 ml-1">Account Details</label>
                                     <input
                                         {...register('account_name')}
                                         className="input w-full"
                                         placeholder="Account holder full name"
                                     />
                                     <ErrorMsg message={errors.account_name?.message} />

                                     {withdrawMethod === 'BANK_TRANSFER' ? (
                                         <div className="space-y-4">
                                             <input
                                                 {...register('bank_name')}
                                                 className="input w-full"
                                                 placeholder="Egyptian bank name"
                                             />
                                             <ErrorMsg message={errors.bank_name?.message} />
                                             <input
                                                 {...register('iban')}
                                                 className="input w-full"
                                                 placeholder="EG IBAN or local account number"
                                             />
                                             <ErrorMsg message={errors.iban?.message} />
                                         </div>
                                     ) : (
                                         <div className="space-y-4">
                                             <input type="hidden" {...register('provider')} />
                                             <div>
                                                 <label className="block text-xs text-gray-500 mb-2 ml-1">Detected Provider</label>
                                                 <div className={`input w-full flex items-center justify-between ${errors.provider ? 'border-red-500/50' : ''}`}>
                                                     <div className="flex items-center gap-3 min-w-0">
                                                         <div className="h-8 w-8 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 shrink-0">
                                                             <Smartphone size={14} />
                                                         </div>
                                                         <span className={`text-sm font-semibold ${selectedProvider ? 'text-white' : 'text-gray-500'}`}>
                                                             {selectedProvider || 'Provider will be detected automatically'}
                                                         </span>
                                                     </div>
                                                     {selectedProvider && <span className="text-[11px] font-semibold uppercase tracking-widest text-emerald-400">Auto</span>}
                                                 </div>
                                                 <ErrorMsg message={errors.provider?.message} />
                                             </div>
                                             <div>
                                                 <label className="block text-xs text-gray-500 mb-2 ml-1">Egyptian Mobile Number</label>
                                                 <div className={`flex items-center rounded-md border bg-[var(--surface)] ${errors.mobile_number ? 'border-red-500/50' : 'border-[var(--border)]'} focus-within:border-indigo-500/50`}>
                                                     <div className="flex items-center gap-2 px-4 py-3 border-r border-white/5 text-sm font-semibold text-white shrink-0">
                                                         <span>🇪🇬</span>
                                                         <span>{EGYPT_MOBILE_PREFIX}</span>
                                                     </div>
                                                     <input
                                                         {...register('mobile_number')}
                                                         value={mobileNumber}
                                                         onChange={handleMobileNumberChange}
                                                         inputMode="numeric"
                                                         className="w-full bg-transparent px-4 py-3 text-sm text-white placeholder:text-zinc-700 outline-none"
                                                         placeholder="01012345678"
                                                     />
                                                 </div>
                                             </div>
                                             <p className="text-[11px] text-gray-500 px-1">Enter the number after `+20` starting with `10`, `11`, `12`, or `15`. If you type `010...`, the leading `0` is removed automatically.</p>
                                             <ErrorMsg message={errors.mobile_number?.message} />
                                         </div>
                                     )}
                                 </div>

                                {/* Actions */}
                                <div className="flex gap-3 pt-4">
                                    <button
                                        type="button"
                                        onClick={() => setIsWithdrawModalOpen(false)}
                                        className="flex-1 py-2.5 bg-white/5 hover:bg-white/10 rounded-2xl text-xs font-semibold text-gray-500 transition-all"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={isWithdrawing}
                                        className="btn btn-primary flex-1 flex items-center justify-center gap-2 text-xs"
                                    >
                                        {isWithdrawing ? <Loader2 className="animate-spin" size={16} /> : <><ShieldCheck size={16} /> Confirm</>}
                                    </button>
                                </div>
                            </form>
                        </MotionDiv>
                    </MotionDiv>
                )}
            </AnimatePresence>
        </div>
    );
}
