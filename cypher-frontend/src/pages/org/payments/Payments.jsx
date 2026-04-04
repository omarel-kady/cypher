import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { programsApi, paymentsApi } from '../../../api';
import { PageHeader, StatusBadge, LoadingSpinner, EmptyState } from '../../../components/common';
import { Wallet, FileText, CheckCircle, Clock } from 'lucide-react';
import { toast } from 'react-toastify';

export default function OrgPayments() {
    const [selectedProgram, setSelectedProgram] = useState('');
    const [showFundModal, setShowFundModal] = useState(false);
    const [fundingEscrow, setFundingEscrow] = useState(null); // The pending escrow objective
    const [isProcessing, setIsProcessing] = useState(false);

    // Fetch org programs
    const { data: programsData, isLoading: isProgramsLoading } = useQuery({
        queryKey: ['orgPrograms', 1],
        queryFn: async () => {
            const res = await programsApi.list({ page: 1, page_size: 100 });
            return res.data;
        }
    });

    const { data: pendingEscrows, refetch: refetchEscrows } = useQuery({
        queryKey: ['pendingEscrows'],
        queryFn: async () => {
            const res = await paymentsApi.pendingEscrows();
            return res.data;
        }
    });

    const programs = programsData?.items || [];

    const handleFundPool = async (e) => {
        e.preventDefault();
        try {
            setIsProcessing(true);
            await paymentsApi.holdEscrow({
                invoice_id: fundingEscrow.invoice_id,
                payment_method: 'credit_card',
                card_type: 'visa'
            });
            toast.success('Escrow Funds Secured! The researcher has been activated.');
            setShowFundModal(false);
            refetchEscrows();
        } catch (err) {
            toast.error(err.response?.data?.detail || 'Failed to hold funds');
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
                                        <th className="px-6 py-4 font-medium text-right">Escrow Status</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-800">
                                    {programs.map((prog) => (
                                        <tr key={prog.program_id} className="hover:bg-gray-800/20 transition-colors">
                                            <td className="px-6 py-4 font-medium text-white">{prog.title}</td>
                                            <td className="px-6 py-4"><StatusBadge status={prog.status} /></td>
                                            <td className="px-6 py-4 text-right font-mono text-emerald-400 font-bold">
                                                Locked via Escrow
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>

                {/* Pending Escrows Table */}
                <div className="card overflow-hidden">
                    <div className="p-5 border-b border-indigo-900/50 bg-indigo-900/10 flex justify-between items-center">
                        <h3 className="text-lg font-bold text-white flex items-center gap-2">
                            <Clock className="h-5 w-5 text-indigo-400" /> Pending Escrow Holds
                        </h3>
                    </div>

                    {(!pendingEscrows || pendingEscrows.length === 0) ? (
                        <EmptyState icon={CheckCircle} title="No pending escrows" description="No researchers are currently waiting for escrow funding." />
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm whitespace-nowrap">
                                <thead className="bg-gray-800/50 text-gray-400 border-b border-gray-800">
                                    <tr>
                                        <th className="px-6 py-4 font-medium">Program</th>
                                        <th className="px-6 py-4 font-medium">Researcher</th>
                                        <th className="px-6 py-4 font-medium">Requirement</th>
                                        <th className="px-6 py-4 font-medium text-right">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-800">
                                    {pendingEscrows.map((escrow) => (
                                        <tr key={escrow.invoice_id} className="hover:bg-gray-800/20 transition-colors animate-pulse-slow">
                                            <td className="px-6 py-4 text-white font-medium">{escrow.program_title}</td>
                                            <td className="px-6 py-4 font-mono text-gray-300">@{escrow.researcher_username}</td>
                                            <td className="px-6 py-4 text-indigo-400 font-bold">${escrow.amount.toFixed(2)} USD</td>
                                            <td className="px-6 py-4 text-right">
                                                <button
                                                    onClick={() => { setFundingEscrow(escrow); setShowFundModal(true); }}
                                                    className="btn-primary py-1.5 px-4 text-xs bg-indigo-600 hover:bg-indigo-500 shadow-[0_0_15px_rgba(79,70,229,0.3)]"
                                                >
                                                    Secure Escrow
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
                                You are securing funds for the engagement on <strong className="text-white">{fundingEscrow?.program_title}</strong> by researcher <strong className="text-white">@{fundingEscrow?.researcher_username}</strong>.
                                These funds will be held securely matching Cypher's Escrow policies.
                            </p>

                            <div className="p-4 bg-indigo-900/20 border border-indigo-500/30 rounded-lg mb-4 flex items-center justify-between">
                                <span className="text-indigo-200 text-sm font-medium">Double-Average Bounty Value (Locked)</span>
                                <span className="text-xl font-mono font-bold text-white">${fundingEscrow?.amount?.toFixed(2)}</span>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-1">Payment Method</label>
                                <select className="input mb-2" defaultValue="credit_card">
                                    <option value="credit_card">Credit Card (Visa/Mastercard)</option>
                                    <option value="wire_transfer">Wire Transfer / IBAN</option>
                                </select>
                                <p className="mt-1 text-xs text-gray-500 flex items-center gap-1">
                                    <Clock className="h-3 w-3" /> Escrow holds are instantaneous via Card API.
                                </p>
                            </div>

                            <div className="flex gap-3 pt-4 border-t border-gray-800 mt-6">
                                <button type="button" onClick={() => setShowFundModal(false)} className="btn-secondary flex-1 justify-center">Cancel</button>
                                <button type="submit" disabled={isProcessing} className="btn-primary flex-1 justify-center bg-indigo-600 shadow-[0_0_15px_rgba(79,70,229,0.5)]">
                                    {isProcessing ? <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : 'Authorize Hold'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

        </div>
    );
}
