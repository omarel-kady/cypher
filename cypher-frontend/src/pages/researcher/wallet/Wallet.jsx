import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { walletApi } from '../../../api';
import { PageHeader, EmptyState } from '../../../components/common';
import { Wallet, ArrowDownRight, ArrowUpRight, DollarSign, Loader2, ArrowRight, ShieldCheck, Zap, History, Globe, CreditCard } from 'lucide-react';
import { toast } from 'react-toastify';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { PremiumStatBox, PremiumShimmer, PremiumCard } from '../../../components/PremiumUI';
import { ErrorMsg } from '../../../components/common';
import { motion, AnimatePresence } from 'framer-motion';
import { formatMoney } from '../../../utils/money';


const withdrawSchema = z.object({
    amount: z.coerce.number().min(1, 'Amount must be at least 1 EGP'),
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

export default function ResearcherWallet() {
    const queryClient = useQueryClient();
    const [isWithdrawModalOpen, setIsWithdrawModalOpen] = useState(false);
    const [isWithdrawing, setIsWithdrawing] = useState(false);
    const [page, setPage] = useState(1);

    const { register, handleSubmit, watch, reset, formState: { errors } } = useForm({
        resolver: zodResolver(withdrawSchema),
        defaultValues: {
            method: 'BANK_TRANSFER',
        }
    });

    // Fetch Wallet Balance
    const { data: walletData, isLoading: isWalletLoading, isError: isWalletError, refetch: refetchWallet } = useQuery({
        queryKey: ['wallet'],
        queryFn: async () => {
            const res = await walletApi.get();
            return res.data;
        },
        retry: false
    });

    const balance = Number(walletData?.available_to_withdraw ?? walletData?.balance ?? 0);
    const withdrawMethod = watch('method', 'BANK_TRANSFER');

    // Fetch Paginated Ledger History
    const { data: historyData, isLoading: isHistoryLoading } = useQuery({
        queryKey: ['walletHistory', page],
        queryFn: async () => {
            const res = await walletApi.history({ page, page_size: 15 });
            return res.data;
        }
    });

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
            toast.success(`Capital disbursement initiated: ${formatMoney(data.amount)}`);
            setIsWithdrawModalOpen(false);
            reset();
            queryClient.invalidateQueries({ queryKey: ['wallet'] });
            queryClient.invalidateQueries({ queryKey: ['walletHistory'] });
        } catch (err) {
            toast.error(err.response?.data?.detail || 'Handshake failed');
        } finally {
            setIsWithdrawing(false);
        }
    };

    if (isWalletLoading) {
        return (
            <div className="space-y-10">
                <div className="h-10 w-64 bg-white/5 rounded-lg" />
                <div className="grid grid-cols-3 gap-6 h-48">
                    {Array(3).fill(0).map((_, i) => <PremiumShimmer key={i} className="rounded-3xl" />)}
                </div>
                <div className="h-[600px] bg-white/5 rounded-[48px] animate-pulse" />
            </div>
        );
    }

    if (isWalletError) {
        return (
            <div className="pb-20 space-y-10">
                <PageHeader title="Wallet Interface Offline" subtitle="Could not synchronize with the decentralized reward ledger." />
                <EmptyState 
                    icon={ShieldCheck} 
                    title="Protocol Sync Failure" 
                    description="The financial node is currently unreachable. Please verify your authentication state."
                    action={<button onClick={() => refetchWallet()} className="px-6 py-2 bg-indigo-600 text-white rounded-xl font-semibold text-xs uppercase tracking-widest">Retry Protocol</button>}
                />
            </div>
        );
    }

    const totalEarned = Number(walletData?.total_earned || 0);
    const pendingClearing = Number(walletData?.held_balance || 0);
    const canWithdraw = walletData?.can_withdraw !== false;
    const ledgerEntries = historyData?.items || [];

    return (
        <div className="pb-20 space-y-10 leading-none">
            <PageHeader
                title="Capital Management"
                subtitle="High-fidelity overview of bounty disbursements, rewards ledger, and withdrawal protocols."
            />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                <div className="lg:col-span-1">
                    <div className="p-10 bg-gradient-to-br from-indigo-600 via-indigo-700 to-indigo-900 rounded-[48px] shadow-2xl shadow-indigo-600/20 relative overflow-hidden group">
                        <div className="absolute top-0 right-0 w-80 h-80 bg-white/10 blur-[100px] -mr-40 -mt-40 group-hover:-mr-20 group-hover:-mt-20 transition-all duration-700" />
                        <div className="relative z-10">
                            <div className="flex items-center justify-between mb-12">
                                <div className="p-3 bg-white/10 backdrop-blur-md rounded-2xl border border-white/20"><Wallet className="text-white" size={24} /></div>
                                <div className="text-xs font-semibold text-indigo-200 uppercase tracking-widest">Active Balance Node</div>
                            </div>
                            <div className="text-xs font-semibold text-indigo-300 uppercase tracking-widest mb-2">Available Capital</div>
                            <div className="text-5xl font-semibold text-white tracking-tighter mb-12">
                                {formatMoney(balance, { minimumFractionDigits: 2 })}
                            </div>
                            <button
                                onClick={() => setIsWithdrawModalOpen(true)}
                                className="w-full bg-white text-indigo-700 py-4 rounded-3xl font-semibold text-xs uppercase tracking-widest hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-3 disabled:opacity-30 shadow-xl shadow-black/20"
                                disabled={!canWithdraw || balance <= 0}
                            >
                                <ArrowUpRight size={18} /> Initiate Withdrawal
                            </button>
                        </div>
                    </div>
                </div>
                
                <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
                    <PremiumStatBox title="Lifetime Intelligence" value={formatMoney(totalEarned)} icon={Zap} color="green" trend="AUTHENTICATED" />
                    <PremiumStatBox title="Pending Clearing" value={formatMoney(pendingClearing)} icon={History} color="amber" trend="IN SYNC" />
                    <div className="md:col-span-2">
                        <PremiumCard title="Withdrawal Protocol Ready" icon={ShieldCheck}>
                           <div className="flex items-center gap-6">
                               <div className="flex-1 p-6 bg-white/[0.02] border border-white/5 rounded-3xl flex items-center justify-between">
                                   <div>
                                       <div className="text-xs font-semibold text-gray-600 uppercase tracking-widest leading-none mb-1">State</div>
                                       <div className="text-xs font-semibold text-emerald-400 uppercase tracking-tight">Active Connection</div>
                                   </div>
                                   <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)] animate-pulse" />
                               </div>
                               <div className="flex-1 p-6 bg-white/[0.02] border border-white/5 rounded-3xl flex items-center justify-between">
                                   <div>
                                       <div className="text-xs font-semibold text-gray-600 uppercase tracking-widest leading-none mb-1">Method</div>
                                       <div className="text-xs font-semibold text-indigo-400 uppercase tracking-tight">Direct Disbursement</div>
                                   </div>
                                   <ArrowRight size={16} className="text-gray-700" />
                               </div>
                           </div>
                        </PremiumCard>
                    </div>
                </div>
            </div>

            <PremiumCard title="Capital Ledger History" icon={History} actions={<div className="text-xs font-semibold text-indigo-400 bg-indigo-500/10 px-4 py-2 rounded-full border border-indigo-500/20 uppercase tracking-widest">TRANSACTION LOGS</div>}>
                <AnimatePresence mode="wait">
                    {ledgerEntries.length === 0 ? (
                        <EmptyState
                            icon={ArrowDownRight}
                            title="Ledger Neutral"
                            description="No transactional records detected on this protocol node."
                        />
                    ) : (
                        <div className="space-y-4">
                            {ledgerEntries.map((entry, idx) => (
                                <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: idx * 0.05 }} key={entry.entry_id} className="p-6 bg-white/[0.02] border border-white/5 rounded-[32px] hover:bg-white/[0.04] transition-all group flex items-center justify-between">
                                    <div className="flex items-center gap-6">
                                        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-semibold text-xs group-hover:rotate-12 transition-all ${entry.entry_type === 'CREDIT' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
                                            {entry.entry_type === 'CREDIT' ? 'CR' : 'DR'}
                                        </div>
                                        <div>
                                            <div className="text-sm font-semibold text-white tracking-tight uppercase leading-none mb-1">{entry.description}</div>
                                            <div className="text-xs text-gray-600 font-bold uppercase tracking-widest">{new Date(entry.created_at).toLocaleString()}</div>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-12 text-right">
                                        <div>
                                             <div className="text-xs font-semibold text-gray-600 uppercase tracking-widest mb-1">Amount</div>
                                             <div className={`text-base font-semibold tracking-tighter ${entry.amount >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                                                {entry.amount >= 0 ? '+' : '-'}{formatMoney(Math.abs(entry.amount), { minimumFractionDigits: 2 })}
                                             </div>
                                        </div>
                                        <div>
                                             <div className="text-xs font-semibold text-gray-600 uppercase tracking-widest mb-1">Balance</div>
                                             <div className="text-base font-semibold text-white tracking-tighter font-mono">
                                                {formatMoney(entry.running_balance, { minimumFractionDigits: 2 })}
                                             </div>
                                        </div>
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    )}
                </AnimatePresence>
            </PremiumCard>

            <AnimatePresence>
                {isWithdrawModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/80 backdrop-blur-md">
                        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-[#0f1012] border border-white/10 rounded-[48px] max-w-lg w-full overflow-hidden shadow-2xl relative">
                            <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/5 blur-[100px] pointer-events-none" />
                            <div className="p-10 border-b border-white/5 bg-white/[0.02]">
                                <h3 className="text-3xl font-semibold text-white tracking-tighter uppercase">Request Withdrawal</h3>
                                <div className="mt-6 p-6 bg-indigo-600/10 border border-indigo-500/20 rounded-3xl flex justify-between items-center">
                                    <span className="text-xs font-semibold text-indigo-300 uppercase tracking-widest">Available to withdraw</span>
                                    <span className="text-xl font-semibold text-white font-mono tracking-tighter">{formatMoney(balance)}</span>
                                </div>
                            </div>

                            <form onSubmit={handleSubmit(onWithdrawSubmit)} className="p-10 space-y-8">
                                <div className="grid grid-cols-2 gap-6">
                                    <div className="col-span-2">
                                        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-widest mb-4 ml-2">Amount (EGP)</label>
                                        <div className="relative">
                                            <input
                                                {...register('amount')}
                                                type="number"
                                                step="0.01"
                                                className="w-full bg-black/40 border border-white/5 rounded-3xl p-6 pr-20 text-2xl text-white font-semibold outline-none focus:border-indigo-500/50 transition-colors font-mono tracking-tighter placeholder-gray-800"
                                                placeholder="0.00"
                                            />
                                            <div className="absolute right-6 top-1/2 -translate-y-1/2 text-gray-500 font-semibold text-sm">EGP</div>
                                        </div>
                                        <ErrorMsg message={errors.amount?.message} />
                                    </div>

                                    <div className="col-span-2">
                                        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-widest mb-4 ml-2">Protocol Channel</label>
                                        <div className="grid grid-cols-2 gap-4">
                                            <button type="button" onClick={() => reset({ ...watch(), method: 'BANK_TRANSFER' })} className={`p-4 rounded-2xl border transition-all text-xs font-semibold uppercase tracking-widest flex items-center justify-center gap-3 ${withdrawMethod === 'BANK_TRANSFER' ? 'bg-indigo-600 border-indigo-500 text-white' : 'bg-white/5 border-white/5 text-gray-500'}`}>
                                                <Globe size={16} /> BANK
                                            </button>
                                            <button type="button" onClick={() => reset({ ...watch(), method: 'MOBILE_WALLET' })} className={`p-4 rounded-2xl border transition-all text-xs font-semibold uppercase tracking-widest flex items-center justify-center gap-3 ${withdrawMethod === 'MOBILE_WALLET' ? 'bg-indigo-600 border-indigo-500 text-white' : 'bg-white/5 border-white/5 text-gray-500'}`}>
                                                <Zap size={16} /> WALLET
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-4 pt-4 border-t border-white/5">
                                    <label className="block text-xs font-semibold text-gray-600 uppercase tracking-widest mb-2 ml-2">Account Credentialing</label>
                                    <input
                                        {...register('account_name')}
                                        className="w-full bg-black/40 border border-white/5 rounded-2xl p-4 text-xs text-white font-semibold outline-none focus:border-indigo-500/50 transition-colors placeholder-gray-800"
                                        placeholder="ACCOUNT HOLDER NAME"
                                    />
                                    <ErrorMsg message={errors.account_name?.message} />
                                    {withdrawMethod === 'BANK_TRANSFER' ? (
                                        <div className="space-y-4">
                                            <input
                                                {...register('bank_name')}
                                                className="w-full bg-black/40 border border-white/5 rounded-2xl p-4 text-xs text-white font-semibold outline-none focus:border-indigo-500/50 transition-colors placeholder-gray-800"
                                                placeholder="EGYPTIAN BANK NAME"
                                            />
                                            <input
                                                {...register('iban')}
                                                className="w-full bg-black/40 border border-white/5 rounded-2xl p-4 text-xs text-white font-semibold outline-none focus:border-indigo-500/50 transition-colors placeholder-gray-800 font-mono tracking-widest"
                                                placeholder="EG IBAN OR LOCAL ACCOUNT NUMBER"
                                            />
                                        </div>
                                    ) : (
                                        <div className="space-y-4">
                                            <input
                                                {...register('provider')}
                                                className="w-full bg-black/40 border border-white/5 rounded-2xl p-4 text-xs text-white font-semibold outline-none focus:border-indigo-500/50 transition-colors placeholder-gray-800"
                                                placeholder="Vodafone Cash, Orange Cash, Etisalat Cash, or WE Pay"
                                            />
                                            <input
                                                {...register('mobile_number')}
                                                className="w-full bg-black/40 border border-white/5 rounded-2xl p-4 text-xs text-white font-semibold outline-none focus:border-indigo-500/50 transition-colors placeholder-gray-800 font-mono tracking-widest"
                                                placeholder="EGYPTIAN MOBILE WALLET NUMBER"
                                            />
                                        </div>
                                    )}
                                </div>

                                <div className="flex gap-4 pt-6">
                                    <button type="button" onClick={() => setIsWithdrawModalOpen(false)} className="flex-1 py-4 bg-white/5 hover:bg-white/10 rounded-2xl text-xs font-semibold text-gray-500 uppercase tracking-widest transition-all">Abort</button>
                                    <button type="submit" disabled={isWithdrawing} className="flex-1 py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-xs font-semibold uppercase tracking-widest shadow-xl shadow-indigo-600/30 transition-all flex items-center justify-center gap-3">
                                        {isWithdrawing ? <Loader2 className="animate-spin" size={18} /> : <><ShieldCheck size={18} /> Confirm Handshake</>}
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}
