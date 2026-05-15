import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { programsApi, paymentsApi } from '../../../api';
import { PageHeader, StatusBadge } from '../../../components/common';
import { Wallet, CheckCircle, Clock, AlertCircle, CreditCard, ShieldCheck, ArrowRight, Loader2, Shield, Zap, X } from 'lucide-react';
import { toast } from 'react-toastify';
import { Link } from 'react-router-dom';
import { PremiumStatBox, PremiumShimmer } from '../../../components/PremiumUI';
import { ScrollReveal } from '../../../components/animation';
import { formatMoney } from '../../../utils/money';

const DEFAULT_FUNDING_FORM = {
    payment_method: 'CREDIT_CARD',
    cardholder_name: '',
    bank_name: '',
    card_number: '',
    expiry_month: '',
    expiry_year: '',
    cvv: '',
};

const PAYMENT_METHODS = [
    { value: 'CREDIT_CARD', label: 'Visa Card', icon: CreditCard },
];

function formatPreviewCardNumber(value) {
    const digits = String(value || '').replace(/\D/g, '').slice(0, 16);
    const padded = `${digits}${'•'.repeat(Math.max(0, 16 - digits.length))}`;
    return padded.match(/.{1,4}/g)?.join(' ') || '•••• •••• •••• ••••';
}

function formatPreviewExpiry(month, year) {
    const cleanMonth = String(month || '').replace(/\D/g, '').slice(0, 2);
    const cleanYear = String(year || '').replace(/\D/g, '').slice(-2);
    const mm = cleanMonth || 'MM';
    const yy = cleanYear || 'YY';
    return `${mm}/${yy}`;
}

function formatPreviewName(value) {
    const name = String(value || '').trim().toUpperCase();
    return name || 'CARDHOLDER NAME';
}

function PaymentCardPreview({ cardholderName, bankName, cardNumber, expiryMonth, expiryYear, cvv }) {
    return (
        <div className="payment-card-preview mx-auto lg:mx-0">
            <div className="payment-card-preview__inner">
                <div className="payment-card-preview__face payment-card-preview__face--front">
                    <div className="payment-card-preview__glow" />
                    <div className="payment-card-preview__front-top">
                        <div>
                            <p className="payment-card-preview__label">Cypher Pay</p>
                            <p className="payment-card-preview__brand">VISA</p>
                        </div>
                        <div className="payment-card-preview__contactless" aria-hidden="true">
                            <span />
                            <span />
                            <span />
                        </div>
                    </div>

                    <div className="payment-card-preview__chip" aria-hidden="true">
                        <span />
                        <span />
                    </div>

                    <div className="payment-card-preview__number">
                        {formatPreviewCardNumber(cardNumber)}
                    </div>

                    <div className="payment-card-preview__front-bottom">
                        <div>
                            <p className="payment-card-preview__micro-label">Card Holder</p>
                            <p className="payment-card-preview__name">{formatPreviewName(cardholderName)}</p>
                        </div>
                        <div className="text-right">
                            <p className="payment-card-preview__micro-label">Valid Thru</p>
                            <p className="payment-card-preview__expiry">{formatPreviewExpiry(expiryMonth, expiryYear)}</p>
                        </div>
                    </div>
                    <p className="payment-card-preview__issuer">{String(bankName || '').trim() || 'ISSUING BANK'}</p>
                </div>

                <div className="payment-card-preview__face payment-card-preview__face--back">
                    <div className="payment-card-preview__stripe" />
                    <div className="payment-card-preview__signature-row">
                        <div className="payment-card-preview__signature" />
                        <div className="payment-card-preview__cvv">{String(cvv || '').slice(0, 4) || '***'}</div>
                    </div>
                    <p className="payment-card-preview__back-note">
                        Secure escrow funding processed through Visa only.
                    </p>
                </div>
            </div>
        </div>
    );
}

function isLuhnValid(cardNumber) {
    const digits = String(cardNumber || '').replace(/\D/g, '');
    if (digits.length < 13 || digits.length > 19) return false;
    let total = 0;
    let shouldDouble = false;
    for (let i = digits.length - 1; i >= 0; i -= 1) {
        let digit = Number(digits[i]);
        if (shouldDouble) {
            digit *= 2;
            if (digit > 9) digit -= 9;
        }
        total += digit;
        shouldDouble = !shouldDouble;
    }
    return total % 10 === 0;
}

export default function OrgPayments() {
    const queryClient = useQueryClient();
    const [showFundModal, setShowFundModal] = useState(false);
    const [fundingEscrow, setFundingEscrow] = useState(null);
    const [isProcessing, setIsProcessing] = useState(false);
    const [fundingForm, setFundingForm] = useState({ ...DEFAULT_FUNDING_FORM });

    const [activeFilter, setActiveFilter] = useState('ALL');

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

    const programs = (programsData?.items || []).filter(p => {
        if (activeFilter === 'ALL') return true;
        if (activeFilter === 'PENDING') return (new Set((pendingEscrows || []).map(e => e.program_id))).has(p.program_id);
        if (activeFilter === 'FUNDED') return !(new Set((pendingEscrows || []).map(e => e.program_id))).has(p.program_id);
        return true;
    });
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
                payment_method: fundingForm.payment_method,
            };

            if (!isLuhnValid(fundingForm.card_number)) {
                toast.error('Enter a valid Visa card number.');
                return;
            }
            if (!String(fundingForm.card_number || '').replace(/\D/g, '').startsWith('4')) {
                toast.error('Only Visa cards are supported.');
                return;
            }
            if (!fundingForm.cardholder_name || !fundingForm.bank_name || !fundingForm.card_number || !fundingForm.expiry_month || !fundingForm.expiry_year || !fundingForm.cvv) {
                toast.error('Complete all Visa card and bank details before authorizing the hold.');
                return;
            }

            Object.assign(payload, {
                cardholder_name: fundingForm.cardholder_name.trim(),
                bank_name: fundingForm.bank_name.trim(),
                card_number: fundingForm.card_number,
                expiry_month: Number(fundingForm.expiry_month),
                expiry_year: Number(fundingForm.expiry_year),
                cvv: fundingForm.cvv,
                card_type: 'VISA',
            });

            setIsProcessing(true);
            await paymentsApi.holdEscrow(payload);
            toast.success('Funds authorized. The researcher has been notified.');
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
        return (
            <div className="space-y-6">
                <PremiumShimmer h="80px" className="rounded-2xl" />
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {Array(3).fill(0).map((_, i) => <PremiumShimmer key={i} h="160px" className="rounded-2xl" />)}
                </div>
                <PremiumShimmer h="400px" className="rounded-2xl" />
            </div>
        );
    }

    return (
        <div className="pb-10 space-y-6 leading-none">
            <div className="reveal-up">
                <PageHeader
                    title="Payments & Billing"
                    subtitle="Manage your program budgets, payment authorizations, and account history."
                    variant="premium"
                    actions={
                        <Link to="/org/wallet" className="px-6 py-3 bg-white/5 hover:bg-indigo-600 text-white hover:text-white rounded-xl text-xs font-semibold uppercase tracking-widest border border-white/5 hover:border-indigo-500 hover:shadow-[0_0_20px_rgba(79,70,229,0.3)] transition-all flex items-center gap-3 shrink-0">
                            <Wallet size={16} /> VIEW WALLET
                        </Link>
                    }
                />
            </div>

            <div className="reveal-up">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                    <PremiumStatBox
                        title="Active Payments"
                        value={pendingEscrows?.length || 0}
                        icon={Shield}
                        color="indigo"
                        trend="MONITORED"
                        onClick={() => setActiveFilter('ALL')}
                    />
                    <PremiumStatBox
                        title="Action Required"
                        value={pendingEscrows?.length || 0}
                        icon={Zap}
                        color="emerald"
                        trend="URGENT"
                        onClick={() => setActiveFilter('PENDING')}
                    />
                    <PremiumStatBox
                        title="Fully Funded"
                        value={programsData?.items?.length - pendingEscrowProgramIds.size}
                        icon={Clock}
                        color="amber"
                        trend="NO_BLOCKERS"
                        onClick={() => setActiveFilter('FUNDED')}
                    />
                </div>
            </div>

            {/* ── Program Budgets ── */}
            <div className="reveal-up bg-[#111214] border border-white/5 rounded-2xl overflow-hidden">
                <div className="flex items-center gap-3 px-7 py-5 border-b border-white/5">
                    <div className="w-9 h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
                        <Wallet size={15} className="text-indigo-400" />
                    </div>
                    <span className="text-sm font-semibold text-white">Program Budgets</span>
                </div>

                {/* Table header */}
                <div className="hidden lg:grid grid-cols-12 px-7 py-3 border-b border-white/5">
                    <div className="col-span-5 text-xs text-gray-500">Program</div>
                    <div className="col-span-3 text-center text-xs text-gray-500">Status</div>
                    <div className="col-span-4 text-right text-xs text-gray-500">Payment Status</div>
                </div>

                <div className="divide-y divide-white/5">
                    {programs.map((prog) => (
                        <div key={prog.program_id}
                            className="flex flex-col lg:grid lg:grid-cols-12 items-start lg:items-center gap-3 lg:gap-0 px-7 py-4 hover:bg-white/[0.03] transition-all group">
                            <div className="lg:col-span-5 flex items-center gap-3 min-w-0">
                                <div className="w-9 h-9 rounded-[12px] bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center shrink-0">
                                    <Shield size={14} className="text-indigo-400" />
                                </div>
                                <span className="text-xs font-semibold text-white uppercase tracking-tight group-hover:text-indigo-400 transition-colors truncate">
                                    {prog.title}
                                </span>
                            </div>
                            <div className="lg:col-span-3 flex lg:justify-center">
                                <StatusBadge status={prog.status} />
                            </div>
                            <div className="lg:col-span-4 flex lg:justify-end">
                                {pendingEscrowProgramIds.has(prog.program_id) ? (
                                    <span className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-xl text-[10px] font-black uppercase tracking-[0.1em] animate-pulse">
                                        <AlertCircle size={11} /> Needs Funding
                                    </span>
                                ) : (
                                    <span className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-xl text-[10px] font-black uppercase tracking-[0.1em]">
                                        <CheckCircle size={11} /> Funded
                                    </span>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* ── Pending Authorizations ── */}
            <div className="reveal-up space-y-4">
                <div className="flex items-center gap-3 px-2 py-2">
                    <div className="w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
                        <Clock size={18} className="text-amber-400" />
                    </div>
                    <div>
                        <h3 className="text-sm font-semibold text-white">Pending Authorizations</h3>
                        <p className="text-xs text-gray-500">Immediate funding required for researchers to proceed</p>
                    </div>
                    {pendingEscrows?.length > 0 && (
                        <span className="ml-auto flex items-center gap-1.5 px-3 py-1 bg-red-500/10 border border-red-500/20 rounded-full text-[10px] font-black uppercase tracking-[0.1em] text-red-400 animate-pulse">
                            <AlertCircle size={10} /> {pendingEscrows.length} Action Required
                        </span>
                    )}
                </div>

                {isEscrowsLoading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {Array(3).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-48 rounded-2xl" />)}
                    </div>
                ) : isEscrowsError ? (
                    <div className="flex items-center gap-4 p-6 bg-red-500/5 border border-red-500/15 rounded-2xl">
                        <AlertCircle size={20} className="text-red-400 shrink-0" />
                        <div>
                            <div className="text-xs font-bold uppercase tracking-widest text-red-400 mb-0.5">Connection Error</div>
                            <div className="text-[10px] text-red-400/60 uppercase tracking-widest">{pendingEscrowsError?.response?.data?.detail || 'Failed to load payments'}</div>
                        </div>
                    </div>
                ) : (!pendingEscrows || pendingEscrows.length === 0) ? (
                    <div className="py-16 text-center bg-[#111214] border border-white/5 rounded-2xl">
                        <CheckCircle size={32} className="text-emerald-400/30 mx-auto mb-4" />
                        <div className="text-xs font-bold uppercase tracking-widest text-white/30 italic">All pending payments cleared</div>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                        {pendingEscrows.map((escrow) => (
                            <div key={escrow.invoice_id}
                                className="reveal-up group relative bg-[#111214] border border-white/5 p-6 rounded-2xl overflow-hidden transition-all hover:border-indigo-500/30 hover:shadow-[0_15px_40px_rgba(0,0,0,0.5)] flex flex-col h-full">
                                <div className="flex justify-between items-start mb-6 relative z-10">
                                    <div className="w-12 h-12 rounded-[20px] bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
                                        <CreditCard size={20} className="text-amber-400" />
                                    </div>
                                    <div className="px-3 py-1.5 bg-amber-500/10 border border-amber-500/20 rounded-full flex items-center gap-2">
                                        <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" />
                                        <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-amber-400">URGENT</span>
                                    </div>
                                </div>

                                <div className="mb-6 relative z-10 flex-1">
                                    <h3 className="text-sm font-semibold text-white group-hover:text-amber-400 transition-colors leading-none mb-2 truncate">
                                        {escrow.program_title}
                                    </h3>
                                    <div className="flex items-center gap-2">
                                        <span className="text-[10px] font-bold font-mono text-indigo-300/70 bg-indigo-500/10 px-2.5 py-1 rounded-lg border border-indigo-500/15">
                                            @{escrow.researcher_username}
                                        </span>
                                    </div>
                                </div>

                                <div className="py-4 border-y border-white/5 mb-6 relative z-10">
                                    <div className="text-xs text-gray-500 mb-1">Invoice Amount</div>
                                    <div className="text-3xl font-black text-white font-mono tracking-tighter italic">
                                        {formatMoney(escrow.amount, { minimumFractionDigits: 2 })}
                                    </div>
                                </div>

                                <button onClick={() => openFundModal(escrow)}
                                    className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-xs font-black uppercase tracking-widest shadow-lg shadow-indigo-600/20 transition-all flex items-center justify-center gap-3 relative z-10 group/btn overflow-hidden">
                                    <div className="absolute inset-0 bg-white/10 translate-y-full group-hover/btn:translate-y-0 transition-transform duration-300" />
                                    <span className="relative flex items-center gap-2">
                                        AUTHORIZE PAYMENT <ArrowRight size={14} className="group-hover/btn:translate-x-1 transition-transform" />
                                    </span>
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* ── Program Budgets ── */}
            <div className="reveal-up space-y-4">
                <div className="flex items-center gap-3 px-2 py-2">
                    <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
                        <Shield size={18} className="text-indigo-400" />
                    </div>
                    <div>
                        <h3 className="text-sm font-semibold text-white">Program Budgets</h3>
                        <p className="text-xs text-gray-500">Financial health and funding status of your active bug bounties</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {programs.map((prog) => (
                        <div key={prog.program_id}
                            className="group relative bg-[#111214] border border-white/5 p-5 rounded-2xl hover:border-indigo-500/30 transition-all overflow-hidden flex flex-col h-full">
                            <div className="flex items-center justify-between mb-4">
                                <div className="w-9 h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center shrink-0">
                                    <Shield size={15} className="text-indigo-400" />
                                </div>
                                <StatusBadge status={prog.status} />
                            </div>

                            <div className="mb-4 flex-1">
                                <h4 className="text-xs font-bold text-white uppercase tracking-tight group-hover:text-indigo-400 transition-colors line-clamp-1 mb-1">
                                    {prog.title}
                                </h4>
                                <p className="text-xs text-gray-500">Active Program</p>
                            </div>

                            <div className="pt-4 border-t border-white/5">
                                {pendingEscrowProgramIds.has(prog.program_id) ? (
                                    <span className="flex items-center justify-center gap-1.5 w-full py-2 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-xl text-[10px] font-black uppercase tracking-[0.1em] animate-pulse">
                                        <AlertCircle size={11} /> Action Required
                                    </span>
                                ) : (
                                    <span className="flex items-center justify-center gap-1.5 w-full py-2 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-xl text-[10px] font-black uppercase tracking-[0.1em]">
                                        <CheckCircle size={11} /> Fully Funded
                                    </span>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {showFundModal && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-xl p-3 sm:p-5 overflow-y-auto">
                    <div className="bg-[#0a0a0c] border border-white/10 rounded-[28px] max-w-3xl w-full shadow-[0_30px_80px_rgba(0,0,0,0.55)] relative overflow-hidden max-h-[92vh]">
                        <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_top,rgba(99,102,241,0.12),transparent_35%),radial-gradient(circle_at_bottom_left,rgba(56,189,248,0.08),transparent_30%)]" />
                        <div className="relative z-10 flex flex-col max-h-[92vh]">
                            <div className="flex items-center justify-between px-5 sm:px-6 pt-5 pb-4 border-b border-white/5 shrink-0">
                                <div>
                                    <h3 className="text-lg font-semibold text-white mb-1">Authorize Escrow</h3>
                                    <p className="text-sm text-indigo-300/70">End-to-end encrypted transaction</p>
                                </div>
                                <button onClick={() => setShowFundModal(false)} className="p-3 hover:bg-white/5 rounded-2xl text-gray-500 hover:text-white transition-all">
                                    <X size={20} />
                                </button>
                            </div>

                            <form onSubmit={handleFundPool} className="grid grid-cols-1 lg:grid-cols-[minmax(0,0.86fr)_minmax(0,1.14fr)] min-h-0">
                                <div className="p-4 sm:p-5 lg:border-r lg:border-white/5 bg-gradient-to-br from-indigo-500/5 via-transparent to-sky-500/5 overflow-y-auto">
                                    <div className="p-4 bg-indigo-600/10 border border-indigo-500/30 rounded-2xl flex items-center justify-between shadow-inner">
                                        <div>
                                            <div className="text-xs text-gray-500 mb-1">Transaction Value</div>
                                            <div className="text-xl sm:text-2xl font-black text-white font-mono italic tracking-widest">{formatMoney(fundingEscrow?.amount || 0, { minimumFractionDigits: 2 })}</div>
                                        </div>
                                        <div className="text-right pl-4">
                                            <div className="text-xs text-gray-500 mb-1">Payable To</div>
                                            <div className="text-xs font-mono font-bold text-indigo-300 break-all">@{fundingEscrow?.researcher_username}</div>
                                        </div>
                                    </div>

                                    <div className="mt-4 rounded-[28px] border border-white/5 bg-white/[0.02] p-4 sm:p-5">
                                        <div className="flex items-center justify-between gap-4 mb-4">
                                            <div>
                                                <p className="text-xs font-semibold uppercase tracking-widest text-indigo-300/70">Live Card Preview</p>
                                                <p className="mt-1 text-sm text-gray-400">A focused Visa preview matched to the escrow form.</p>
                                            </div>
                                            <div className="hidden sm:flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-widest text-emerald-300">
                                                <ShieldCheck size={12} /> Encrypted
                                            </div>
                                        </div>

                                        <PaymentCardPreview
                                            cardholderName={fundingForm.cardholder_name}
                                            bankName={fundingForm.bank_name}
                                            cardNumber={fundingForm.card_number}
                                            expiryMonth={fundingForm.expiry_month}
                                            expiryYear={fundingForm.expiry_year}
                                            cvv={fundingForm.cvv}
                                        />
                                        <div className="mt-4 rounded-2xl border border-white/5 bg-black/20 px-4 py-3">
                                            <p className="text-[10px] font-semibold uppercase tracking-widest text-gray-500">Issuer Note</p>
                                            <p className="mt-1 text-sm text-gray-300 leading-relaxed">Use the exact issuing bank name shown in your finance records to avoid settlement mismatches.</p>
                                        </div>
                                    </div>
                                </div>

                                <div className="min-h-0 overflow-y-auto p-4 sm:p-5 flex flex-col">
                                <div className="space-y-5 flex-1">
                                    <div className="flex items-center justify-between px-1">
                                        <label className="text-xs text-gray-500 flex items-center gap-1.5 ml-1">
                                            <ShieldCheck size={13} /> Secure Channel
                                        </label>
                                        {import.meta.env.DEV && (
                                            <button
                                                type="button"
                                                onClick={() => setFundingForm({
                                                    payment_method: 'CREDIT_CARD',
                                                    cardholder_name: 'CYPHER_TEST_ACCOUNT',
                                                    bank_name: 'NATIONAL BANK OF EGYPT',
                                                    card_number: '4242 4242 4242 4242',
                                                    expiry_month: '12',
                                                    expiry_year: '2028',
                                                    cvv: '123',
                                                })}
                                                className="text-[9px] text-emerald-400 hover:text-emerald-300 font-black uppercase tracking-widest bg-emerald-500/10 px-3 py-1 rounded-lg border border-emerald-500/20 transition-all"
                                            >
                                                AUTO-FILL TEST
                                            </button>
                                        )}
                                    </div>

                                    <div className="grid grid-cols-1 gap-2">
                                        {PAYMENT_METHODS.map(({ value, label, icon: Icon }) => (
                                            <button
                                                key={value}
                                                type="button"
                                                onClick={() => updateFundingForm('payment_method', value)}
                                                className={`flex items-center justify-center gap-2 px-3 py-3 rounded-2xl border text-[10px] font-black uppercase tracking-widest transition-all ${
                                                    fundingForm.payment_method === value
                                                        ? 'bg-indigo-600/20 border-indigo-500/50 text-white shadow-[0_0_0_1px_rgba(99,102,241,0.2)]'
                                                        : 'bg-black/40 border-white/5 text-zinc-500 hover:text-white hover:border-white/15'
                                                }`}
                                            >
                                                <Icon size={13} /> {label}
                                            </button>
                                        ))}
                                    </div>

                                    <div className="rounded-[24px] border border-white/5 bg-white/[0.02] p-4 sm:p-5 space-y-4">
                                        <div>
                                            <p className="text-xs font-semibold uppercase tracking-widest text-white">Payment Details</p>
                                            <p className="mt-1 text-sm text-gray-500">Use the exact cardholder and issuing bank details associated with the Visa card.</p>
                                        </div>

                                        <div className="relative">
                                            <input
                                                className="input w-full"
                                                placeholder="Visa cardholder name"
                                                value={fundingForm.cardholder_name}
                                                onChange={(e) => updateFundingForm('cardholder_name', e.target.value)}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <input
                                                className="input w-full"
                                                placeholder="Issuing bank name"
                                                value={fundingForm.bank_name}
                                                onChange={(e) => updateFundingForm('bank_name', e.target.value)}
                                            />
                                            <p className="px-1 text-xs text-gray-500">Example: National Bank of Egypt, Banque Misr, CIB.</p>
                                        </div>
                                        <div className="relative">
                                            <input
                                                className="input w-full font-mono"
                                                placeholder="4000 0000 0000 0000"
                                                value={fundingForm.card_number}
                                                onChange={(e) => updateFundingForm('card_number', e.target.value)}
                                            />
                                            <CreditCard className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-700" size={16} />
                                        </div>
                                        <div className="grid grid-cols-3 gap-3">
                                            <input
                                                className="input w-full text-center"
                                                placeholder="MM"
                                                maxLength={2}
                                                value={fundingForm.expiry_month}
                                                onChange={(e) => updateFundingForm('expiry_month', e.target.value)}
                                            />
                                            <input
                                                className="input w-full text-center"
                                                placeholder="YYYY"
                                                maxLength={4}
                                                value={fundingForm.expiry_year}
                                                onChange={(e) => updateFundingForm('expiry_year', e.target.value)}
                                            />
                                            <input
                                                className="input w-full font-mono text-center"
                                                placeholder="CVV"
                                                maxLength={4}
                                                value={fundingForm.cvv}
                                                onChange={(e) => updateFundingForm('cvv', e.target.value)}
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div className="flex flex-col gap-3 mt-4 pt-4 border-t border-white/5 sticky bottom-0 bg-[#0a0a0c]">
                                    <button
                                        type="submit"
                                        disabled={isProcessing}
                                        className="btn btn-primary w-full flex items-center justify-center gap-2 text-xs rounded-2xl py-3.5"
                                    >
                                        {isProcessing ? (
                                            <Loader2 className="animate-spin" size={16} />
                                        ) : (
                                            <>
                                                <ShieldCheck size={16} />
                                                <span>Authorize Escrow</span>
                                            </>
                                        )}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setShowFundModal(false)}
                                        className="btn btn-secondary w-full text-xs rounded-2xl py-3.5"
                                    >
                                        Cancel
                                    </button>
                                </div>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </div>

    );
}
