import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { walletApi } from '../../../api';
import { PageHeader, StatusBadge, LoadingSpinner, EmptyState, StatCard } from '../../../components/common';
import { Wallet, ArrowDownRight, ArrowUpRight, DollarSign, Loader2, ArrowRight } from 'lucide-react';
import { toast } from 'react-toastify';
import { useForm } from 'react-hook-form';

export default function ResearcherWallet() {
    const [isWithdrawModalOpen, setIsWithdrawModalOpen] = useState(false);
    const [isWithdrawing, setIsWithdrawing] = useState(false);
    const [page, setPage] = useState(1);

    const { register, handleSubmit, reset, formState: { errors } } = useForm();

    // Fetch Wallet Balance
    const { data: walletData, isLoading: isWalletLoading, refetch: refetchWallet } = useQuery({
        queryKey: ['myWallet'],
        queryFn: async () => {
            const res = await walletApi.get();
            return res.data;
        }
    });

    // Fetch Paginated Ledger History
    const { data: historyData, isLoading: isHistoryLoading, refetch: refetchHistory } = useQuery({
        queryKey: ['myLedger', page],
        queryFn: async () => {
            const res = await walletApi.history({ page, page_size: 15 });
            return res.data;
        }
    });

    const onWithdrawSubmit = async (data) => {
        try {
            setIsWithdrawing(true);

            const payload = {
                amount: Number(data.amount),
                currency: 'USD',
                withdrawal_method: data.method,
                destination_details: {
                    account: data.account_number,
                    routing: data.routing_number, // Only needed for wire, but safe to include
                    paypal_email: data.paypal_email
                }
            };

            await walletApi.withdraw(payload);
            toast.success(`Withdrawal request for $${data.amount} submitted successfully.`);
            setIsWithdrawModalOpen(false);
            reset();
            refetchWallet();
            refetchHistory();
        } catch (err) {
            toast.error(err.userMessage || 'Withdrawal failed');
        } finally {
            setIsWithdrawing(false);
        }
    };

    if (isWalletLoading) {
        return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;
    }

    const balance = walletData?.balance || 0;
    const totalEarned = walletData?.total_earned || 0;
    const ledgerEntries = historyData?.items || [];

    return (
        <div className="max-w-5xl mx-auto pb-12">
            <PageHeader
                title="My Wallet & Earnings"
                subtitle="Manage your bounty payouts, view ledger history, and request withdrawals."
            />

            {/* Stats Row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <div className="card p-6 bg-gradient-to-br from-indigo-900/40 to-gray-900 border-indigo-500/30 relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-4 opacity-10">
                        <DollarSign className="h-24 w-24 text-indigo-400" />
                    </div>
                    <div className="relative z-10">
                        <h3 className="text-sm font-medium text-indigo-300 mb-2 uppercase tracking-wider">Available Balance</h3>
                        <div className="text-4xl font-black text-white mb-6 tracking-tight">
                            ${balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </div>
                        <button
                            onClick={() => setIsWithdrawModalOpen(true)}
                            className="w-full btn-primary justify-center py-2.5 shadow-[0_0_15px_rgba(99,102,241,0.3)]"
                            disabled={balance <= 0}
                        >
                            <ArrowUpRight className="h-4 w-4 mr-2" /> Request Withdrawal
                        </button>
                    </div>
                </div>

                <StatCard title="Total Lifetime Earnings" value={`$${totalEarned.toLocaleString()}`} icon={Wallet} color="green" />
                <StatCard title="Pending Clearing" value="$0.00" icon={ArrowRight} color="yellow" />
            </div>

            {/* Ledger History */}
            <div className="card overflow-hidden">
                <div className="p-5 border-b border-gray-800 bg-gray-900/50">
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                        <Wallet className="h-5 w-5 text-gray-400" /> Transaction Ledger
                    </h3>
                </div>

                {isHistoryLoading ? (
                    <div className="p-8 flex justify-center"><LoadingSpinner /></div>
                ) : ledgerEntries.length === 0 ? (
                    <EmptyState
                        icon={ArrowDownRight}
                        title="No transactions yet"
                        description="Your ledger is empty. Start finding bugs to earn bounties!"
                    />
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm whitespace-nowrap">
                            <thead className="bg-gray-800/50 text-gray-400 border-b border-gray-800">
                                <tr>
                                    <th className="px-6 py-4 font-medium">Date</th>
                                    <th className="px-6 py-4 font-medium">Description</th>
                                    <th className="px-6 py-4 font-medium">Type</th>
                                    <th className="px-6 py-4 font-medium text-right">Amount</th>
                                    <th className="px-6 py-4 font-medium text-right">Running Balance</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-800">
                                {ledgerEntries.map((entry) => (
                                    <tr key={entry.entry_id} className="hover:bg-gray-800/20 transition-colors">
                                        <td className="px-6 py-4 text-gray-400">{new Date(entry.created_at).toLocaleString()}</td>
                                        <td className="px-6 py-4 font-medium text-gray-300">{entry.description}</td>
                                        <td className="px-6 py-4">
                                            <span className={`px-2 py-0.5 rounded text-xs font-bold ${entry.entry_type === 'CREDIT' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                                                    'bg-red-500/10 text-red-400 border border-red-500/20'
                                                }`}>
                                                {entry.entry_type}
                                            </span>
                                        </td>
                                        <td className={`px-6 py-4 text-right font-bold ${entry.amount >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                                            {entry.amount >= 0 ? '+' : '-'}${Math.abs(entry.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                        </td>
                                        <td className="px-6 py-4 text-right text-white font-mono">
                                            ${entry.running_balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Withdrawal Modal */}
            {isWithdrawModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                    <div className="bg-gray-900 border border-gray-700 rounded-xl shadow-2xl max-w-md w-full overflow-hidden animate-fadeIn">
                        <div className="px-6 py-4 border-b border-gray-800 flex justify-between items-center bg-gray-800/50">
                            <h3 className="text-lg font-bold text-white">Request Withdrawal</h3>
                            <button onClick={() => setIsWithdrawModalOpen(false)} className="text-gray-400 hover:text-white">&times;</button>
                        </div>

                        <form onSubmit={handleSubmit(onWithdrawSubmit)} className="p-6 space-y-4">
                            <div className="bg-indigo-900/20 border border-indigo-500/30 rounded-lg p-3 text-sm text-indigo-300 flex justify-between items-center mb-6">
                                <span>Available to withdraw:</span>
                                <span className="font-bold font-mono tracking-wider">${balance.toLocaleString()}</span>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-1">Amount (USD)</label>
                                <div className="relative">
                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">$</span>
                                    <input
                                        type="number"
                                        step="0.01"
                                        {...register('amount', {
                                            required: 'Amount is required',
                                            min: { value: 50, message: 'Minimum withdrawal is $50' },
                                            max: { value: balance, message: 'Exceeds available balance' }
                                        })}
                                        className="input pl-8 font-mono text-lg"
                                        placeholder="0.00"
                                    />
                                </div>
                                {errors.amount && <p className="mt-1 text-sm text-red-500">{errors.amount.message}</p>}
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-1">Transfer Method</label>
                                <select {...register('method')} className="input">
                                    <option value="WIRE_TRANSFER">Wire Transfer</option>
                                    <option value="PAYPAL">PayPal</option>
                                    <option value="CRYPTO">Crypto (USDC)</option>
                                </select>
                            </div>

                            <div className="space-y-3 pt-3 border-t border-gray-800 mt-2">
                                <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Destination Details</h4>
                                <div>
                                    <input {...register('account_number', { required: true })} className="input text-sm" placeholder="Account Number / Wallet Address" />
                                </div>
                                <div>
                                    <input {...register('routing_number')} className="input text-sm" placeholder="Routing Number (if Wire)" />
                                </div>
                            </div>

                            <div className="flex gap-3 pt-4">
                                <button type="button" onClick={() => setIsWithdrawModalOpen(false)} className="btn-secondary flex-1 justify-center">Cancel</button>
                                <button type="submit" disabled={isWithdrawing} className="btn-primary flex-1 justify-center bg-indigo-600">
                                    {isWithdrawing ? <Loader2 className="animate-spin h-5 w-5" /> : 'Confirm Transfer'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

        </div>
    );
}
