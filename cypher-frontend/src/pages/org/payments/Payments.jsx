import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { programsApi, paymentsApi } from '../../../api';
import { PageHeader, StatusBadge } from '../../../components/common';
import { Wallet, CheckCircle, Clock, AlertCircle, CreditCard, ShieldCheck, ArrowRight, Loader2, Shield, Zap, X, Landmark } from 'lucide-react';
import { toast } from 'react-toastify';
import { Link } from 'react-router-dom';
import { PremiumStatBox, PremiumShimmer } from '../../../components/PremiumUI';
import { ScrollReveal } from '../../../components/animation';
import { formatMoney } from '../../../utils/money';

const DEFAULT_FUNDING_FORM = {
    payment_method: 'MEEZA_CARD',
    cardholder_name: '',
    card_number: '',
    expiry_month: '',
    expiry_year: '',
    cvv: '',
    gateway_reference: '',
    bank_name: '',
    bank_reference: '',
};

const PAYMENT_METHODS = [
    { value: 'MEEZA_CARD', label: 'Meeza Card', icon: CreditCard },
    { value: 'LOCAL_BANK_GATEWAY', label: 'Local Gateway', icon: ShieldCheck },
    { value: 'BANK_TRANSFER', label: 'Bank Transfer', icon: Landmark },
];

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

            if (fundingForm.payment_method === 'MEEZA_CARD') {
                if (!isLuhnValid(fundingForm.card_number)) {
                    toast.error('Enter a valid Meeza card number.');
                    return;
                }
                if (!fundingForm.cardholder_name || !fundingForm.card_number || !fundingForm.expiry_month || !fundingForm.expiry_year || !fundingForm.cvv) {
                    toast.error('Complete all Meeza card details before authorizing the hold.');
                    return;
                }
                Object.assign(payload, {
                    cardholder_name: fundingForm.cardholder_name.trim(),
                    card_number: fundingForm.card_number,
                    expiry_month: Number(fundingForm.expiry_month),
                    expiry_year: Number(fundingForm.expiry_year),
                    cvv: fundingForm.cvv,
                });
            }

            if (fundingForm.payment_method === 'LOCAL_BANK_GATEWAY') {
                if (!fundingForm.gateway_reference.trim()) {
                    toast.error('Enter the local bank gateway reference.');
                    return;
                }
                payload.gateway_reference = fundingForm.gateway_reference.trim();
            }

            if (fundingForm.payment_method === 'BANK_TRANSFER') {
                if (!fundingForm.bank_name.trim() || !fundingForm.bank_reference.trim()) {
                    toast.error('Enter the Egyptian bank name and transfer reference.');
                    return;
                }
                payload.bank_name = fundingForm.bank_name.trim();
                payload.bank_reference = fundingForm.bank_reference.trim();
            }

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
            <div className="space-y-10">
                <PremiumShimmer h="80px" className="rounded-2xl" />
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {Array(3).fill(0).map((_, i) => <PremiumShimmer key={i} h="160px" className="rounded-[32px]" />)}
                </div>
                <PremiumShimmer h="400px" className="rounded-[48px]" />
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
            <div className="reveal-up bg-[#111214] border border-white/5 rounded-[32px] overflow-hidden">
                <div className="flex items-center gap-3 px-7 py-5 border-b border-white/5">
                    <div className="w-9 h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
                        <Wallet size={15} className="text-indigo-400" />
                    </div>
                    <span className="text-xs font-black uppercase tracking-[0.15em] text-white">Program Budgets</span>
                </div>

                {/* Table header */}
                <div className="hidden lg:grid grid-cols-12 px-7 py-3 border-b border-white/5">
                    <div className="col-span-5 text-[10px] font-black uppercase tracking-[0.15em] text-indigo-400">Program</div>
                    <div className="col-span-3 text-center text-[10px] font-black uppercase tracking-[0.15em] text-indigo-400">Status</div>
                    <div className="col-span-4 text-right text-[10px] font-black uppercase tracking-[0.15em] text-indigo-400">Payment Status</div>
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
                        <h3 className="text-sm font-black uppercase tracking-[0.15em] text-white">Pending Authorizations</h3>
                        <p className="text-[10px] text-gray-500 uppercase tracking-widest font-semibold">Immediate funding required for researchers to proceed</p>
                    </div>
                    {pendingEscrows?.length > 0 && (
                        <span className="ml-auto flex items-center gap-1.5 px-3 py-1 bg-red-500/10 border border-red-500/20 rounded-full text-[10px] font-black uppercase tracking-[0.1em] text-red-400 animate-pulse">
                            <AlertCircle size={10} /> {pendingEscrows.length} Action Required
                        </span>
                    )}
                </div>

                {isEscrowsLoading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {Array(3).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-48 rounded-[32px]" />)}
                    </div>
                ) : isEscrowsError ? (
                    <div className="flex items-center gap-4 p-6 bg-red-500/5 border border-red-500/15 rounded-[32px]">
                        <AlertCircle size={20} className="text-red-400 shrink-0" />
                        <div>
                            <div className="text-xs font-bold uppercase tracking-widest text-red-400 mb-0.5">Connection Error</div>
                            <div className="text-[10px] text-red-400/60 uppercase tracking-widest">{pendingEscrowsError?.response?.data?.detail || 'Failed to load payments'}</div>
                        </div>
                    </div>
                ) : (!pendingEscrows || pendingEscrows.length === 0) ? (
                    <div className="py-16 text-center bg-[#111214] border border-white/5 rounded-[32px]">
                        <CheckCircle size={32} className="text-emerald-400/30 mx-auto mb-4" />
                        <div className="text-xs font-bold uppercase tracking-widest text-white/30 italic">All pending payments cleared</div>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                        {pendingEscrows.map((escrow) => (
                            <div key={escrow.invoice_id}
                                className="reveal-up group relative bg-[#111214] border border-white/5 p-6 rounded-[32px] overflow-hidden transition-all hover:border-indigo-500/30 hover:shadow-[0_15px_40px_rgba(0,0,0,0.5)] flex flex-col h-full">
                                <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/5 blur-[40px] group-hover:bg-amber-500/10 transition-all pointer-events-none" />
                                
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
                                    <h3 className="text-lg font-semibold text-white tracking-tighter uppercase group-hover:text-amber-400 transition-colors leading-none mb-2 truncate">
                                        {escrow.program_title}
                                    </h3>
                                    <div className="flex items-center gap-2">
                                        <span className="text-[10px] font-bold font-mono text-indigo-300/70 bg-indigo-500/10 px-2.5 py-1 rounded-lg border border-indigo-500/15">
                                            @{escrow.researcher_username}
                                        </span>
                                    </div>
                                </div>

                                <div className="py-4 border-y border-white/5 mb-6 relative z-10">
                                    <div className="text-[9px] font-bold uppercase tracking-[0.15em] text-gray-500 mb-1">Invoice Amount</div>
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
                        <h3 className="text-sm font-black uppercase tracking-[0.15em] text-white">Program Budgets</h3>
                        <p className="text-[10px] text-gray-500 uppercase tracking-widest font-semibold">Financial health and funding status of your active bug bounties</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {programs.map((prog) => (
                        <div key={prog.program_id}
                            className="group relative bg-[#111214] border border-white/5 p-5 rounded-[28px] hover:border-indigo-500/30 transition-all overflow-hidden flex flex-col h-full">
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
                                <p className="text-[10px] text-gray-500 uppercase font-semibold tracking-widest">Active Program</p>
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
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-xl p-4">
                    <div className="bg-[#0a0a0c] border border-white/10 rounded-[40px] p-8 max-w-lg w-full shadow-2xl relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/5 blur-[100px] pointer-events-none" />

                        <div className="relative z-10">
                            <div className="flex items-center justify-between mb-8">
                                <div>
                                    <h3 className="text-2xl font-black text-white tracking-tighter uppercase italic mb-1">Authorize Escrow</h3>
                                    <p className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest">End-to-end encrypted transaction </p>
                                </div>
                                <button onClick={() => setShowFundModal(false)} className="p-3 hover:bg-white/5 rounded-2xl text-gray-500 hover:text-white transition-all">
                                    <X size={20} />
                                </button>
                            </div>

                            <form onSubmit={handleFundPool} className="space-y-8">
                                <div className="p-6 bg-indigo-600/10 border border-indigo-500/30 rounded-3xl flex items-center justify-between shadow-inner">
                                    <div>
                                        <div className="text-[9px] font-bold text-indigo-400 uppercase tracking-widest mb-1">Transaction Value</div>
                                        <div className="text-3xl font-black text-white font-mono italic tracking-widest">{formatMoney(fundingEscrow?.amount || 0, { minimumFractionDigits: 2 })}</div>
                                    </div>
                                    <div className="text-right">
                                        <div className="text-[9px] font-bold text-gray-600 uppercase tracking-widest mb-1">Payable To</div>
                                        <div className="text-xs font-mono font-bold text-indigo-300">@{fundingEscrow?.researcher_username}</div>
                                    </div>
                                </div>

                                <div className="space-y-6">
                                    <div className="flex items-center justify-between px-2">
                                        <label className="text-[10px] font-black text-indigo-400 uppercase tracking-widest flex items-center gap-2 italic">
                                            <ShieldCheck size={14} /> SECURE CHANNEL
                                        </label>
                                        {import.meta.env.DEV && (
                                            <button
                                                type="button"
                                                onClick={() => setFundingForm({
                                                    payment_method: 'MEEZA_CARD',
                                                    cardholder_name: 'CYPHER_TEST_ACCOUNT',
                                                    card_number: '4242 4242 4242 4242',
                                                    expiry_month: '12',
                                                    expiry_year: '2028',
                                                    cvv: '123',
                                                    gateway_reference: '',
                                                    bank_name: '',
                                                    bank_reference: '',
                                                })}
                                                className="text-[9px] text-emerald-400 hover:text-emerald-300 font-black uppercase tracking-widest bg-emerald-500/10 px-3 py-1 rounded-lg border border-emerald-500/20 transition-all"
                                            >
                                                AUTO-FILL TEST
                                            </button>
                                        )}
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                        {PAYMENT_METHODS.map(({ value, label, icon: Icon }) => (
                                            <button
                                                key={value}
                                                type="button"
                                                onClick={() => updateFundingForm('payment_method', value)}
                                                className={`flex items-center justify-center gap-2 px-3 py-3 rounded-2xl border text-[10px] font-black uppercase tracking-widest transition-all ${
                                                    fundingForm.payment_method === value
                                                        ? 'bg-indigo-600/20 border-indigo-500/50 text-white'
                                                        : 'bg-black/40 border-white/5 text-zinc-500 hover:text-white hover:border-white/15'
                                                }`}
                                            >
                                                <Icon size={13} /> {label}
                                            </button>
                                        ))}
                                    </div>

                                    {fundingForm.payment_method === 'MEEZA_CARD' && (
                                        <div className="space-y-4">
                                            <div className="group relative">
                                                <input
                                                    className="w-full bg-black/60 border border-white/5 rounded-2xl p-5 text-sm text-white font-semibold outline-none focus:border-indigo-500/50 transition-all placeholder-zinc-700"
                                                    placeholder="MEEZA CARDHOLDER NAME"
                                                    value={fundingForm.cardholder_name}
                                                    onChange={(e) => updateFundingForm('cardholder_name', e.target.value)}
                                                />
                                            </div>
                                            <div className="group relative">
                                                <input
                                                    className="w-full bg-black/60 border border-white/5 rounded-2xl p-5 text-sm text-white font-mono tracking-widest outline-none focus:border-indigo-500/50 transition-all placeholder-zinc-700"
                                                    placeholder="0000 0000 0000 0000"
                                                    value={fundingForm.card_number}
                                                    onChange={(e) => updateFundingForm('card_number', e.target.value)}
                                                />
                                                <CreditCard className="absolute right-5 top-1/2 -translate-y-1/2 text-zinc-700" size={18} />
                                            </div>
                                            <div className="grid grid-cols-3 gap-4">
                                                <input
                                                    className="w-full bg-black/60 border border-white/5 rounded-2xl p-5 text-sm text-white font-semibold text-center outline-none focus:border-indigo-500/50 transition-all placeholder-zinc-700"
                                                    placeholder="MM"
                                                    maxLength={2}
                                                    value={fundingForm.expiry_month}
                                                    onChange={(e) => updateFundingForm('expiry_month', e.target.value)}
                                                />
                                                <input
                                                    className="w-full bg-black/60 border border-white/5 rounded-2xl p-5 text-sm text-white font-semibold text-center outline-none focus:border-indigo-500/50 transition-all placeholder-zinc-700"
                                                    placeholder="YYYY"
                                                    maxLength={4}
                                                    value={fundingForm.expiry_year}
                                                    onChange={(e) => updateFundingForm('expiry_year', e.target.value)}
                                                />
                                                <input
                                                    className="w-full bg-black/60 border border-white/5 rounded-2xl p-5 text-sm text-white font-mono font-semibold text-center outline-none focus:border-indigo-500/50 transition-all placeholder-zinc-700"
                                                    placeholder="CVV"
                                                    maxLength={4}
                                                    value={fundingForm.cvv}
                                                    onChange={(e) => updateFundingForm('cvv', e.target.value)}
                                                />
                                            </div>
                                        </div>
                                    )}

                                    {fundingForm.payment_method === 'LOCAL_BANK_GATEWAY' && (
                                        <input
                                            className="w-full bg-black/60 border border-white/5 rounded-2xl p-5 text-sm text-white font-mono tracking-widest outline-none focus:border-indigo-500/50 transition-all placeholder-zinc-700"
                                            placeholder="LOCAL GATEWAY REFERENCE"
                                            value={fundingForm.gateway_reference}
                                            onChange={(e) => updateFundingForm('gateway_reference', e.target.value)}
                                        />
                                    )}

                                    {fundingForm.payment_method === 'BANK_TRANSFER' && (
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <input
                                                className="w-full bg-black/60 border border-white/5 rounded-2xl p-5 text-sm text-white font-semibold outline-none focus:border-indigo-500/50 transition-all placeholder-zinc-700"
                                                placeholder="EGYPTIAN BANK NAME"
                                                value={fundingForm.bank_name}
                                                onChange={(e) => updateFundingForm('bank_name', e.target.value)}
                                            />
                                            <input
                                                className="w-full bg-black/60 border border-white/5 rounded-2xl p-5 text-sm text-white font-mono tracking-widest outline-none focus:border-indigo-500/50 transition-all placeholder-zinc-700"
                                                placeholder="TRANSFER REFERENCE"
                                                value={fundingForm.bank_reference}
                                                onChange={(e) => updateFundingForm('bank_reference', e.target.value)}
                                            />
                                        </div>
                                    )}
                                </div>

                                <div className="flex flex-col gap-4 mt-8 pt-8 border-t border-white/5">
                                    <button
                                        type="submit"
                                        disabled={isProcessing}
                                        className="w-full py-5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-[24px] text-xs font-black uppercase tracking-[0.2em] shadow-2xl shadow-indigo-600/40 transition-all flex items-center justify-center gap-4 group relative overflow-hidden"
                                    >
                                        {isProcessing ? (
                                            <Loader2 className="animate-spin" size={20} />
                                        ) : (
                                            <>
                                                <ShieldCheck size={20} className="group-hover:scale-110 transition-transform" />
                                                <span>AUTHORIZE ESCROW</span>
                                            </>
                                        )}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setShowFundModal(false)}
                                        className="w-full py-4 bg-white/5 hover:bg-white/10 text-gray-500 hover:text-red-400 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] border border-white/5 transition-all"
                                    >
                                        ABORT TRANSACTION
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </div>

    );
}
