import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { programsApi, paymentsApi } from '../../../api';
import { PageHeader, StatusBadge, LoadingSpinner, EmptyState } from '../../../components/common';
import { Wallet, FileText, CheckCircle, Clock, AlertCircle, CreditCard } from 'lucide-react';
import { toast } from 'react-toastify';
import { Link } from 'react-router-dom';

const DEFAULT_FUNDING_FORM = {
    cardholder_name: '',
    card_number: '',
    expiry_month: '',
    expiry_year: '',
    cvv: '',
};

function detectCardType(cardNumber) {
    const digits = String(cardNumber || '').replace(/\D/g, '');
    if (/^4/.test(digits)) return 'VISA';
    if (/^(5[1-5]\d{14}|2(2[2-9]\d{12}|[3-6]\d{13}|7[01]\d{12}|720\d{12}))$/.test(digits)) return 'MASTERCARD';
    return null;
}

export default function OrgPayments() {
    const queryClient = useQueryClient();
    const [showFundModal, setShowFundModal] = useState(false);
    const [fundingEscrow, setFundingEscrow] = useState(null); // The pending escrow objective
    const [isProcessing, setIsProcessing] = useState(false);
    const [fundingForm, setFundingForm] = useState({ ...DEFAULT_FUNDING_FORM });

    // Fetch org programs
    const { data: programsData, isLoading: isProgramsLoading } = useQuery({
        queryKey: ['orgPrograms', 1],
        queryFn: async () => {
            const res = await programsApi.list({ page: 1, page_size: 100 });
            return res.data;
        }
    });

    const {
        data: pendingEscrows,
        isLoading: isEscrowsLoading,
        isError: isEscrowsError,
        error: pendingEscrowsError,
        refetch: refetchEscrows
    } = useQuery({
        queryKey: ['pendingEscrows'],
        queryFn: async () => {
            const res = await paymentsApi.pendingEscrows();
            return res.data;
        }
    });

    const programs = programsData?.items || [];
    const pendingEscrowProgramIds = new Set((pendingEscrows || []).map((escrow) => escrow.program_id));

    const updateFundingForm = (field, value) => {
        setFundingForm((prev) => ({ ...prev, [field]: value }));
    };

    const openFundModal = (escrow) => {
        setFundingEscrow(escrow);
        setFundingForm({ ...DEFAULT_FUNDING_FORM });
        setShowFundModal(true);
    };

    const handleFundPool = async (e) => {
        e.preventDefault();
        try {
            const payload = {
                invoice_id: fundingEscrow.invoice_id,
                payment_method: 'CREDIT_CARD',
            };

            const cardType = detectCardType(fundingForm.card_number);
            if (!cardType) {
                toast.error('Enter a valid Visa or Mastercard number.');
                return;
            }
            if (!fundingForm.cardholder_name || !fundingForm.card_number || !fundingForm.expiry_month || !fundingForm.expiry_year || !fundingForm.cvv) {
                toast.error('Complete all card details before authorizing the hold.');
                return;
            }
            Object.assign(payload, {
                card_type: cardType,
                cardholder_name: fundingForm.cardholder_name.trim(),
                card_number: fundingForm.card_number,
                expiry_month: Number(fundingForm.expiry_month),
                expiry_year: Number(fundingForm.expiry_year),
                cvv: fundingForm.cvv,
            });

            setIsProcessing(true);
            await paymentsApi.holdEscrow(payload);
            toast.success('Escrow funded. The researcher has been notified and activated.');
            setShowFundModal(false);
            setFundingEscrow(null);
            setFundingForm({ ...DEFAULT_FUNDING_FORM });
            refetchEscrows();
            queryClient.invalidateQueries({ queryKey: ['myWallet'] });
            queryClient.invalidateQueries({ queryKey: ['wallet'] });
            queryClient.invalidateQueries({ queryKey: ['walletHistory'] });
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
                actions={
                    <Link to="/org/wallet" className="btn-secondary">
                        <Wallet className="h-4 w-4" /> View Wallet
                    </Link>
                }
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
                                            <td className={`px-6 py-4 text-right font-mono font-bold ${pendingEscrowProgramIds.has(prog.program_id) ? 'text-indigo-400' : 'text-gray-400'}`}>
                                                {pendingEscrowProgramIds.has(prog.program_id) ? 'Funding Required' : 'No Pending Hold'}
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

                    {isEscrowsLoading ? (
                        <div className="flex justify-center py-16"><LoadingSpinner size="md" /></div>
                    ) : isEscrowsError ? (
                        <div className="p-6">
                            <div className="rounded-xl border border-red-500/30 bg-red-900/10 p-4 text-sm text-red-200 flex items-start gap-3">
                                <AlertCircle className="h-5 w-5 mt-0.5 flex-shrink-0 text-red-400" />
                                <div>
                                    Failed to load pending escrow holds.
                                    <div className="mt-1 text-xs text-red-300/80">{pendingEscrowsError?.response?.data?.detail || pendingEscrowsError?.message || 'Unknown error'}</div>
                                </div>
                            </div>
                        </div>
                    ) : (!pendingEscrows || pendingEscrows.length === 0) ? (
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
                                            <td className="px-6 py-4 text-indigo-400 font-bold">${Number(escrow.amount).toFixed(2)} USD</td>
                                            <td className="px-6 py-4 text-right">
                                                <button
                                                    onClick={() => openFundModal(escrow)}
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
                                <span className="text-xl font-mono font-bold text-white">${Number(fundingEscrow?.amount || 0).toFixed(2)}</span>
                            </div>

                            <div>
                                <div className="flex justify-between items-center mb-1">
                                    <label className="block text-sm font-medium text-gray-300">Payment Method</label>
                                    {import.meta.env.DEV && (
                                        <button 
                                            type="button"
                                            onClick={() => setFundingForm({
                                                cardholder_name: 'Test Account',
                                                card_number: '4242 4242 4242 4242',
                                                expiry_month: '12',
                                                expiry_year: '2028',
                                                cvv: '123'
                                            })}
                                            className="text-[10px] text-indigo-400 hover:text-indigo-300 font-bold uppercase tracking-widest bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20"
                                        >
                                            Use Test Card
                                        </button>
                                    )}
                                </div>
                                <div className="input mb-2 flex items-center gap-2 text-sm text-white">
                                    <CreditCard className="h-4 w-4 text-indigo-300" />
                                    Visa / Mastercard
                                </div>
                                <p className="mt-1 text-xs text-gray-500 flex items-center gap-1">
                                    <Clock className="h-3 w-3" /> Escrow holds are processed instantly.
                                </p>
                            </div>

                            <div className="space-y-3 pt-3 border-t border-gray-800">
                                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
                                    <CreditCard className="h-3.5 w-3.5" /> Card Details
                                </div>
                                <input
                                    className="input text-sm"
                                    placeholder="Cardholder Name"
                                    value={fundingForm.cardholder_name}
                                    onChange={(e) => updateFundingForm('cardholder_name', e.target.value)}
                                />
                                <input
                                    className="input text-sm font-mono"
                                    placeholder="Card Number"
                                    inputMode="numeric"
                                    value={fundingForm.card_number}
                                    onChange={(e) => updateFundingForm('card_number', e.target.value)}
                                />
                                <div className="grid grid-cols-3 gap-3">
                                    <input
                                        className="input text-sm"
                                        placeholder="MM"
                                        inputMode="numeric"
                                        maxLength={2}
                                        value={fundingForm.expiry_month}
                                        onChange={(e) => updateFundingForm('expiry_month', e.target.value)}
                                    />
                                    <input
                                        className="input text-sm"
                                        placeholder="YYYY"
                                        inputMode="numeric"
                                        maxLength={4}
                                        value={fundingForm.expiry_year}
                                        onChange={(e) => updateFundingForm('expiry_year', e.target.value)}
                                    />
                                    <input
                                        className="input text-sm font-mono"
                                        placeholder="CVV"
                                        inputMode="numeric"
                                        maxLength={4}
                                        value={fundingForm.cvv}
                                        onChange={(e) => updateFundingForm('cvv', e.target.value)}
                                    />
                                </div>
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
