import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowRightLeft, Lock, ShieldCheck, Wallet } from 'lucide-react';
import { walletApi } from '../../../api';
import { EmptyState, LoadingSpinner, PageHeader, StatCard } from '../../../components/common';

function formatMoney(value) {
    return Number(value || 0).toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}

export default function OrgWallet() {
    const [page] = useState(1);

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
        return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;
    }

    const ownerLabel = walletData?.owner_label || 'Organization';
    const heldBalance = Number(walletData?.held_balance || 0);
    const balance = Number(walletData?.balance || 0);
    const activeHolds = Number(walletData?.active_escrow_holds || 0);
    const ledgerEntries = historyData?.items || [];

    return (
        <div className="max-w-6xl mx-auto pb-12">
            <PageHeader
                title={`${ownerLabel} Wallet`}
                subtitle="Track all funds currently locked in escrow. Withdrawals stay disabled until the escrow release flow is added."
                actions={
                    <Link to="/org/payments" className="btn-secondary">
                        <ArrowRightLeft className="h-4 w-4" /> Manage Escrows
                    </Link>
                }
            />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <div className="card p-6 bg-gradient-to-br from-indigo-900/40 to-gray-900 border-indigo-500/30 relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-4 opacity-10">
                        <Wallet className="h-24 w-24 text-indigo-400" />
                    </div>
                    <div className="relative z-10">
                        <h3 className="text-sm font-medium text-indigo-300 mb-2 uppercase tracking-wider">Total Escrow Held</h3>
                        <div className="text-4xl font-black text-white mb-4 tracking-tight">
                            ${formatMoney(heldBalance)}
                        </div>
                        <p className="text-sm text-indigo-200/80 max-w-sm">
                            These funds are locked inside Cypher escrow and cannot be withdrawn yet.
                        </p>
                    </div>
                </div>

                <StatCard title="Active Escrow Holds" value={activeHolds} icon={ShieldCheck} color="blue" />
                <StatCard title="Available to Withdraw" value="$0.00" icon={Lock} color="yellow" />
            </div>

            <div className="card p-4 mb-6 border border-indigo-500/20 bg-indigo-900/10">
                <div className="text-sm text-indigo-200">
                    Wallet ledger balance: <span className="font-mono font-bold text-white">${formatMoney(balance)}</span>
                </div>
                <div className="mt-1 text-xs text-indigo-200/70">
                    Each successful escrow hold is recorded here as a deposit entry for the matching program and researcher.
                </div>
            </div>

            <div className="card overflow-hidden">
                <div className="p-5 border-b border-gray-800 bg-gray-900/50">
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                        <Wallet className="h-5 w-5 text-gray-400" /> Escrow Hold Ledger
                    </h3>
                </div>

                {isHistoryLoading ? (
                    <div className="p-8 flex justify-center"><LoadingSpinner /></div>
                ) : ledgerEntries.length === 0 ? (
                    <EmptyState
                        icon={Wallet}
                        title="No escrow holds yet"
                        description="Once an escrow authorization succeeds, the hold will appear here."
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
                                            <span className={`px-2 py-0.5 rounded text-xs font-bold ${entry.entry_type === 'CREDIT'
                                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                                : 'bg-red-500/10 text-red-400 border border-red-500/20'
                                            }`}>
                                                {entry.entry_type}
                                            </span>
                                        </td>
                                        <td className={`px-6 py-4 text-right font-bold ${entry.amount >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                                            {entry.amount >= 0 ? '+' : '-'}${formatMoney(Math.abs(entry.amount))}
                                        </td>
                                        <td className="px-6 py-4 text-right text-white font-mono">
                                            ${formatMoney(entry.running_balance)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
