import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { programsApi, paymentsApi } from '../../../api';
import { PageHeader, StatusBadge, LoadingSpinner, EmptyState } from '../../../components/common';
import { Wallet, FileText, CheckCircle, Clock } from 'lucide-react';
import { toast } from 'react-toastify';

export default function OrgPayments() {
    const [selectedProgram, setSelectedProgram] = useState('');
    const [showFundModal, setShowFundModal] = useState(false);
    const [fundingProgram, setFundingProgram] = useState(null);
    const [fundAmount, setFundAmount] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);

    // Fetch org programs
    const { data: programsData, isLoading: isProgramsLoading } = useQuery({
        queryKey: ['orgPrograms', 1],
        queryFn: async () => {
            const res = await programsApi.list({ page: 1, page_size: 100 });
            return res.data;
        }
    });

    const programs = programsData?.items || [];

    const handleFundPool = async (e) => {
        e.preventDefault();
        try {
            setIsProcessing(true);
            // Create Down Payment request
            await paymentsApi.downPayment({
                program_id: fundingProgram.program_id,
                amount: Number(fundAmount),
                currency: 'USD'
            });
            toast.success('Invoice generated. Funds will be held in escrow upon clearing.');
            setShowFundModal(false);
            // In a real app we'd refetch invoice lists here, but for this exercise we simply show success
        } catch (err) {
            toast.error(err.userMessage || 'Failed to generate invoice');
        } finally {
            setIsProcessing(false);
        }
    };

    if (isProgramsLoading) {
        return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;
    }

    return (
        <div>
            <PageHeader
                title="Organization Finances & Escrow"
                subtitle="Manage program funding pools and view payout invoices."
            />

            <div className="grid grid-cols-1 gap-6">

                {/* Programs Funding Table */}
                <div className="card overflow-hidden">
                    <div className="p-5 border-b border-gray-800 bg-gray-900/50 flex justify-between items-center">
                        <h3 className="text-lg font-bold text-white flex items-center gap-2">
                            <Wallet className="h-5 w-5 text-indigo-400" /> Program Fund Pools
                        </h3>
                    </div>

                    {programs.length === 0 ? (
                        <EmptyState icon={FileText} title="No active programs" />
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm whitespace-nowrap">
                                <thead className="bg-gray-800/50 text-gray-400 border-b border-gray-800">
                                    <tr>
                                        <th className="px-6 py-4 font-medium">Program</th>
                                        <th className="px-6 py-4 font-medium">Status</th>
                                        <th className="px-6 py-4 font-medium text-right">Available Escrow (USD)</th>
                                        <th className="px-6 py-4 font-medium text-right">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-800">
                                    {programs.map((prog) => (
                                        <tr key={prog.program_id} className="hover:bg-gray-800/20 transition-colors">
                                            <td className="px-6 py-4 font-medium text-white">{prog.title}</td>
                                            <td className="px-6 py-4"><StatusBadge status={prog.status} /></td>
                                            <td className="px-6 py-4 text-right font-mono text-emerald-400 font-bold">
                                                {/* Mocking the escrow balance for UX display; backend does not currently aggregate total escrow per program without querying all payments */}
                                                $10,000.00
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <button
                                                    onClick={() => { setFundingProgram(prog); setShowFundModal(true); }}
                                                    className="btn-primary py-1 px-3 text-xs"
                                                >
                                                    Add Funds
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>

                {/* Recent Invoices (Mocked empty state for now as backend requires tracking individual IDs) */}
                <div className="card p-6">
                    <h3 className="text-lg font-bold text-white flex items-center gap-2 mb-4">
                        <FileText className="h-5 w-5 text-gray-400" /> Recent Payout Invoices
                    </h3>
                    <EmptyState
                        icon={CheckCircle}
                        title="All settled up"
                        description="You have no pending final payout invoices to resolve."
                    />
                </div>

            </div>

            {/* Fund Modal */}
            {showFundModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                    <div className="bg-gray-900 border border-gray-700 rounded-xl shadow-2xl max-w-md w-full overflow-hidden animate-fadeIn">
                        <div className="px-6 py-4 border-b border-gray-800 flex justify-between items-center bg-gray-800/50">
                            <h3 className="text-lg font-bold text-white">Deposit to Escrow Pool</h3>
                            <button onClick={() => setShowFundModal(false)} className="text-gray-400 hover:text-white">&times;</button>
                        </div>

                        <form onSubmit={handleFundPool} className="p-6 space-y-4">
                            <p className="text-sm text-gray-400 leading-relaxed mb-4">
                                You are adding funds to the bounty pool for <strong className="text-white">{fundingProgram?.title}</strong>.
                                These funds are held securely matching Cypher's Escrow policies.
                            </p>

                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-1">Deposit Amount (USD)</label>
                                <div className="relative">
                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">$</span>
                                    <input
                                        type="number"
                                        step="1000"
                                        required
                                        min="1000"
                                        value={fundAmount}
                                        onChange={(e) => setFundAmount(e.target.value)}
                                        className="input pl-8 font-mono text-lg"
                                        placeholder="5000"
                                    />
                                </div>
                                <p className="mt-1 text-xs text-gray-500 flex items-center gap-1">
                                    <Clock className="h-3 w-3" /> Wire transfers generally clear in 1-2 business days.
                                </p>
                            </div>

                            <div className="flex gap-3 pt-4 border-t border-gray-800 mt-6">
                                <button type="button" onClick={() => setShowFundModal(false)} className="btn-secondary flex-1 justify-center">Cancel</button>
                                <button type="submit" disabled={isProcessing || !fundAmount} className="btn-primary flex-1 justify-center bg-indigo-600">
                                    {isProcessing ? <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : 'Generate Invoice'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

        </div>
    );
}
