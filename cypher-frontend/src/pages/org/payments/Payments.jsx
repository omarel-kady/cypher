import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { programsApi, paymentsApi } from '../../../api';
import { PageHeader, StatusBadge, EmptyState } from '../../../components/common';
import { Wallet, FileText, CheckCircle, Clock, AlertCircle, CreditCard, ShieldCheck, ArrowRight, Loader2, DollarSign, History, Shield, Zap, X } from 'lucide-react';
import { toast } from 'react-toastify';
import { Link } from 'react-router-dom';
import { PremiumCard, PremiumStatBox, PremiumShimmer } from '../../../components/PremiumUI';
import { motion, AnimatePresence } from 'framer-motion';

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
    const [fundingEscrow, setFundingEscrow] = useState(null); 
    const [isProcessing, setIsProcessing] = useState(false);
    const [fundingForm, setFundingForm] = useState({ ...DEFAULT_FUNDING_FORM });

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
        <div className="pb-20 space-y-10 leading-none">
            <PageHeader
                title="Treasury Command & Escrow"
                subtitle="Oversee structural funding pools, manage escrow authorizations, and audit financial telemetry."
                actions={
                    <Link to="/org/wallet" className="px-8 py-4 bg-white/5 hover:bg-white/10 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest border border-white/5 transition-all flex items-center gap-3">
                        <Wallet size={16} /> VIEW TREASURY
                    </Link>
                }
            />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <PremiumStatBox title="Active Escrows" value={pendingEscrows?.length || 0} icon={Shield} color="indigo" trend="MONITORED" />
                <PremiumStatBox title="Structural Solvency" value="OPTIMAL" icon={Zap} color="emerald" trend="STABLE" />
                <PremiumStatBox title="Pending Settlements" value="0" icon={Clock} color="amber" trend="NO_BLOCKERS" />
            </div>

            <div className="grid grid-cols-1 gap-10">
                <PremiumCard title="Program Funding Pools" icon={Wallet}>
                    <div className="space-y-4">
                        <div className="grid grid-cols-12 px-8 py-4 text-[10px] font-black text-indigo-400 uppercase tracking-widest border-b border-white/5 mb-4">
                            <div className="col-span-5">Protocol Designation</div>
                            <div className="col-span-3 text-center">Deployment Status</div>
                            <div className="col-span-4 text-right">Escrow Integrity</div>
                        </div>
                        
                        <div className="space-y-3">
                            {programs.map((prog) => (
                                <motion.div 
                                    key={prog.program_id}
                                    initial={{ opacity: 0, x: -10 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    className="grid grid-cols-12 items-center px-8 py-6 bg-white/[0.02] hover:bg-white/[0.05] border border-white/5 rounded-3xl transition-all group"
                                >
                                    <div className="col-span-5 flex items-center gap-4">
                                        <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-2xl border border-indigo-500/20">
                                            <Shield size={18} />
                                        </div>
                                        <div className="text-sm font-black text-white tracking-tight uppercase group-hover:text-indigo-400 transition-colors">{prog.title}</div>
                                    </div>
                                    <div className="col-span-3 flex justify-center">
                                        <StatusBadge status={prog.status} />
                                    </div>
                                    <div className={`col-span-4 text-right text-[11px] font-black uppercase tracking-widest ${pendingEscrowProgramIds.has(prog.program_id) ? 'text-amber-400 animate-pulse' : 'text-gray-600'}`}>
                                        {pendingEscrowProgramIds.has(prog.program_id) ? 'FUNDING_REQUIRED' : 'PROTOCOL_STABLE'}
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    </div>
                </PremiumCard>

                <PremiumCard title="Escrow Authorization Queue" icon={Clock}>
                    {isEscrowsLoading ? (
                        <div className="space-y-4">
                            {Array(2).fill(0).map((_, i) => <PremiumShimmer key={i} h="80px" className="rounded-2xl" />)}
                        </div>
                    ) : isEscrowsError ? (
                        <div className="p-10 bg-red-500/5 border border-red-500/10 rounded-[32px] flex items-center gap-6">
                            <AlertCircle className="text-red-400" size={32} />
                            <div>
                                <h4 className="text-sm font-black text-white uppercase tracking-tight">Telemetry Interruption</h4>
                                <p className="text-xs text-red-400/70 font-medium mt-1 uppercase tracking-widest">{pendingEscrowsError?.response?.data?.detail || 'Structural sync failure'}</p>
                            </div>
                        </div>
                    ) : (!pendingEscrows || pendingEscrows.length === 0) ? (
                        <EmptyState icon={CheckCircle} title="Registry Clear" description="No structural escrow holds are currently awaiting authorization." />
                    ) : (
                        <div className="space-y-4">
                            <div className="grid grid-cols-12 px-8 py-4 text-[10px] font-black text-indigo-400 uppercase tracking-widest border-b border-white/5 mb-4">
                                <div className="col-span-4">Target Protocol</div>
                                <div className="col-span-3 text-center">Research Node</div>
                                <div className="col-span-2 text-center">Hold Value</div>
                                <div className="col-span-3 text-right">Strategic Action</div>
                            </div>
                            
                            <div className="space-y-3">
                                {pendingEscrows.map((escrow) => (
                                    <motion.div 
                                        key={escrow.invoice_id}
                                        initial={{ opacity: 0, scale: 0.98 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        className="grid grid-cols-12 items-center px-8 py-6 bg-indigo-500/5 hover:bg-indigo-500/10 border border-indigo-500/20 rounded-3xl transition-all group shadow-lg shadow-indigo-600/5"
                                    >
                                        <div className="col-span-4 text-sm font-black text-white uppercase tracking-tight">{escrow.program_title}</div>
                                        <div className="col-span-3 flex justify-center">
                                            <span className="text-[10px] font-mono font-black text-indigo-300 bg-indigo-500/10 px-3 py-1 rounded-lg border border-indigo-500/20">@{escrow.researcher_username}</span>
                                        </div>
                                        <div className="col-span-2 text-center">
                                            <span className="text-lg font-black text-white tracking-widest">${Number(escrow.amount).toFixed(2)}</span>
                                        </div>
                                        <div className="col-span-3 text-right">
                                            <button
                                                onClick={() => openFundModal(escrow)}
                                                className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-[9px] font-black uppercase tracking-widest shadow-xl shadow-indigo-600/20 transition-all flex items-center justify-center gap-2 ml-auto"
                                            >
                                                SECURE ESCROW <ArrowRight size={14} />
                                            </button>
                                        </div>
                                    </motion.div>
                                ))}
                            </div>
                        </div>
                    )}
                </PremiumCard>

                <PremiumCard title="Strategic Finance Audits" icon={History}>
                    <EmptyState
                        icon={FileText}
                        title="Audit Log Depleted"
                        description="Historical settlement invoices will materialize here once structural payouts are finalized."
                    />
                </PremiumCard>
            </div>

            <AnimatePresence>
                {showFundModal && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-xl p-4">
                        <motion.div 
                            initial={{ opacity: 0, scale: 0.9, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.9, y: 20 }}
                            className="bg-[#0a0a0c] border border-white/10 rounded-[56px] p-12 max-w-lg w-full shadow-2xl relative overflow-hidden"
                        >
                            <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/5 blur-[100px] pointer-events-none" />
                            
                            <div className="relative z-10">
                                <div className="flex items-center justify-between mb-10">
                                    <div>
                                        <h3 className="text-2xl font-black text-white tracking-tighter uppercase mb-1">Escrow Authorization</h3>
                                        <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Structural metadata hold protocol </p>
                                    </div>
                                    <button onClick={() => setShowFundModal(false)} className="p-3 hover:bg-white/5 rounded-2xl text-gray-500 hover:text-white transition-all">
                                        <X size={20} />
                                    </button>
                                </div>

                                <form onSubmit={handleFundPool} className="space-y-8">
                                    <div className="p-8 bg-indigo-600/10 border border-indigo-500/30 rounded-[32px] flex items-center justify-between shadow-inner">
                                        <div>
                                            <div className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-1">Authorization Value</div>
                                            <div className="text-3xl font-black text-white tracking-widest">${Number(fundingEscrow?.amount || 0).toFixed(2)}</div>
                                        </div>
                                        <div className="text-right">
                                            <div className="text-[9px] font-black text-gray-600 uppercase tracking-widest mb-1">Target Node</div>
                                            <div className="text-xs font-mono font-black text-indigo-200">@{fundingEscrow?.researcher_username}</div>
                                        </div>
                                    </div>

                                    <div className="space-y-6">
                                        <div className="flex items-center justify-between px-2">
                                            <label className="text-[10px] font-black text-indigo-400 uppercase tracking-widest flex items-center gap-2">
                                                <CreditCard size={14} /> SECURITY PAYLOAD DETAILS
                                            </label>
                                            {import.meta.env.DEV && (
                                                <button 
                                                    type="button"
                                                    onClick={() => setFundingForm({
                                                        cardholder_name: 'CYPHER_TEST_ACCOUNT',
                                                        card_number: '4242 4242 4242 4242',
                                                        expiry_month: '12',
                                                        expiry_year: '2028',
                                                        cvv: '123'
                                                    })}
                                                    className="text-[9px] text-emerald-400 hover:text-emerald-300 font-black uppercase tracking-widest bg-emerald-500/10 px-3 py-1 rounded-lg border border-emerald-500/20 transition-all"
                                                >
                                                    MOCK_PAYLOAD
                                                </button>
                                            )}
                                        </div>

                                        <div className="space-y-4">
                                            <input
                                                className="w-full bg-black/60 border border-white/5 rounded-2xl p-5 text-sm text-white font-black outline-none focus:border-indigo-500/50 transition-all placeholder-gray-800"
                                                placeholder="CARDHOLDER IDENTITY"
                                                value={fundingForm.cardholder_name}
                                                onChange={(e) => updateFundingForm('cardholder_name', e.target.value)}
                                            />
                                            <input
                                                className="w-full bg-black/60 border border-white/5 rounded-2xl p-5 text-sm text-white font-mono tracking-widest outline-none focus:border-indigo-500/50 transition-all placeholder-gray-800"
                                                placeholder="0000 0000 0000 0000"
                                                value={fundingForm.card_number}
                                                onChange={(e) => updateFundingForm('card_number', e.target.value)}
                                            />
                                            <div className="grid grid-cols-3 gap-4">
                                                <input
                                                    className="w-full bg-black/60 border border-white/5 rounded-2xl p-5 text-sm text-white font-black text-center outline-none focus:border-indigo-500/50 transition-all placeholder-gray-800"
                                                    placeholder="MM"
                                                    maxLength={2}
                                                    value={fundingForm.expiry_month}
                                                    onChange={(e) => updateFundingForm('expiry_month', e.target.value)}
                                                />
                                                <input
                                                    className="w-full bg-black/60 border border-white/5 rounded-2xl p-5 text-sm text-white font-black text-center outline-none focus:border-indigo-500/50 transition-all placeholder-gray-800"
                                                    placeholder="YYYY"
                                                    maxLength={4}
                                                    value={fundingForm.expiry_year}
                                                    onChange={(e) => updateFundingForm('expiry_year', e.target.value)}
                                                />
                                                <input
                                                    className="w-full bg-black/60 border border-white/5 rounded-2xl p-5 text-sm text-white font-mono font-black text-center outline-none focus:border-indigo-500/50 transition-all placeholder-gray-800"
                                                    placeholder="CVV"
                                                    maxLength={4}
                                                    value={fundingForm.cvv}
                                                    onChange={(e) => updateFundingForm('cvv', e.target.value)}
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex flex-col gap-4 mt-12 pt-10 border-t border-white/5">
                                        <button 
                                            type="submit" 
                                            disabled={isProcessing} 
                                            className="w-full py-6 bg-indigo-600 hover:bg-indigo-500 text-white rounded-[32px] text-[10px] font-black uppercase tracking-[0.2em] shadow-2xl shadow-indigo-600/40 transition-all flex items-center justify-center gap-4 group"
                                        >
                                            {isProcessing ? <Loader2 className="animate-spin" size={20} /> : <><ShieldCheck size={20} className="group-hover:scale-110 transition-transform" /> AUTHORIZE STRATEGIC HOLD</>}
                                        </button>
                                        <button 
                                            type="button" 
                                            onClick={() => setShowFundModal(false)} 
                                            className="w-full py-5 bg-white/5 hover:bg-white/10 text-gray-500 hover:text-white rounded-[24px] text-[10px] font-black uppercase tracking-widest border border-white/5 transition-all"
                                        >
                                            ABORT SESSION
                                        </button>
                                    </div>
                                </form>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}
