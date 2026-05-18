import { useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
    AlertCircle,
    ArrowLeft,
    ArrowRight,
    Building2,
    CheckCircle,
    ChevronRight,
    CreditCard,
    Loader2,
    Lock,
    ShieldCheck,
    Smartphone,
    Wallet,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { paymentsApi } from '../../../api';
import { EmptyState, LoadingSpinner, PageHeader } from '../../../components/common';
import { PremiumShimmer } from '../../../components/PremiumUI';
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

const MOCK_OTP = '483921';

function getResearcherDisplay(escrow) {
    if (escrow?.identity_revealed && escrow?.researcher_username) {
        return `@${escrow.researcher_username}`;
    }
    return escrow?.researcher_alias || 'Anonymous Researcher';
}

function getPaymentMeta(paymentType, paymentTitle) {
    if (paymentType === 'REPORT_BOUNTY') {
        return {
            title: paymentTitle || 'Bug Bounty Payment',
            summaryTitle: 'Bug Bounty Payment Summary',
        };
    }

    return {
        title: paymentTitle || 'Program Funding Payment',
        summaryTitle: 'Payment Summary',
    };
}

function formatPreviewCardNumber(value) {
    const digits = String(value || '').replace(/\D/g, '').slice(0, 16);
    const padded = `${digits}${'•'.repeat(Math.max(0, 16 - digits.length))}`;
    return padded.match(/.{1,4}/g)?.join(' ') || '•••• •••• •••• ••••';
}

function formatPreviewExpiry(month, year) {
    const cleanMonth = String(month || '').replace(/\D/g, '').slice(0, 2);
    const cleanYear = String(year || '').replace(/\D/g, '').slice(-2);
    return `${cleanMonth || 'MM'}/${cleanYear || 'YY'}`;
}

function formatPreviewName(value) {
    const name = String(value || '').trim().toUpperCase();
    return name || 'CARDHOLDER NAME';
}

function maskMobile(value) {
    if (!value) return '+20 1x xxx xx78';
    return `${String(value).slice(0, -2)}78`;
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
                    </div>
                    <div className="payment-card-preview__chip" aria-hidden="true"><span /><span /></div>
                    <div className="payment-card-preview__number">{formatPreviewCardNumber(cardNumber)}</div>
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
                    <p className="payment-card-preview__back-note">Secure escrow funding processed through Visa only.</p>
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

function StepBadge({ active, complete, number, label }) {
    return (
        <div className="flex items-center gap-3">
            <div className={`flex h-9 w-9 items-center justify-center rounded-full border text-sm font-bold ${complete ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300' : active ? 'border-indigo-400/40 bg-indigo-500/15 text-indigo-200' : 'border-white/10 bg-white/[0.03] text-gray-500'}`}>
                {complete ? <CheckCircle className="h-4 w-4" /> : number}
            </div>
            <div>
                <p className="text-xs font-medium uppercase tracking-wider text-gray-500">Step {number}</p>
                <p className={`text-sm ${active || complete ? 'text-white' : 'text-gray-500'}`}>{label}</p>
            </div>
        </div>
    );
}

function SummaryRow({ label, value, valueClassName = '' }) {
    return (
        <div className="grid grid-cols-[92px_minmax(0,1fr)] items-start gap-4">
            <span className="text-xs font-medium uppercase tracking-wider text-gray-500">{label}</span>
            <span className={`min-w-0 break-words text-right text-sm leading-6 text-gray-200 ${valueClassName}`}>{value}</span>
        </div>
    );
}

export default function EscrowAuthorization() {
    const { invoiceId } = useParams();
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const otpRefs = useRef([]);
    const [step, setStep] = useState('details');
    const [fundingForm, setFundingForm] = useState({ ...DEFAULT_FUNDING_FORM });
    const [otpCode, setOtpCode] = useState(['', '', '', '', '', '']);
    const [isProcessing, setIsProcessing] = useState(false);
    const [isVerified, setIsVerified] = useState(false);

    const { data: pendingEscrows, isLoading: isPendingEscrowsLoading, isError: isPendingEscrowsError } = useQuery({
        queryKey: ['pendingEscrows'],
        queryFn: async () => (await paymentsApi.pendingEscrows()).data,
        staleTime: 0,
        refetchOnMount: 'always',
        refetchOnWindowFocus: true,
    });

    const pendingEscrow = useMemo(
        () => (pendingEscrows || []).find((item) => item.invoice_id === invoiceId),
        [pendingEscrows, invoiceId],
    );

    const {
        data: invoiceData,
        isLoading: isInvoiceLoading,
        isError: isInvoiceError,
    } = useQuery({
        queryKey: ['invoice', invoiceId],
        queryFn: async () => (await paymentsApi.getInvoice(invoiceId)).data,
        enabled: !!invoiceId,
        staleTime: 0,
        refetchOnMount: 'always',
        refetchOnWindowFocus: true,
    });

    const escrow = useMemo(() => {
        if (pendingEscrow) return pendingEscrow;
        if (!invoiceData || invoiceData.status !== 'DRAFT') return null;

        return {
            invoice_id: invoiceData.invoice_id,
            program_id: invoiceData.program_id,
            report_id: invoiceData.report_id,
            payment_type: invoiceData.payment_type,
            payment_title: invoiceData.payment_title,
            program_title: invoiceData.program_title,
            amount: invoiceData.total_bounty_amount,
            researcher_alias: invoiceData.researcher_alias,
            researcher_username: invoiceData.researcher_username,
            identity_revealed: invoiceData.identity_revealed,
            created_at: invoiceData.issued_at,
        };
    }, [pendingEscrow, invoiceData]);

    const researcherDisplay = getResearcherDisplay(escrow);
    const paymentMeta = getPaymentMeta(escrow?.payment_type, escrow?.payment_title || escrow?.program_title);

    const isLoading = (isPendingEscrowsLoading && !pendingEscrow) || (!pendingEscrow && isInvoiceLoading);
    const isError = (!pendingEscrow && isPendingEscrowsError && isInvoiceError) || (!isLoading && !escrow);

    const updateFundingForm = (field, value) => setFundingForm((prev) => ({ ...prev, [field]: value }));

    const validateFundingForm = () => {
        if (!isLuhnValid(fundingForm.card_number)) {
            toast.error('Enter a valid Visa card number.');
            return false;
        }
        if (!String(fundingForm.card_number || '').replace(/\D/g, '').startsWith('4')) {
            toast.error('Only Visa cards are supported.');
            return false;
        }
        if (!fundingForm.cardholder_name || !fundingForm.bank_name || !fundingForm.card_number || !fundingForm.expiry_month || !fundingForm.expiry_year || !fundingForm.cvv) {
            toast.error('Complete all Visa card and bank details before continuing.');
            return false;
        }
        return true;
    };

    const handleContinueToOtp = () => {
        if (!validateFundingForm()) return;
        setStep('otp');
    };

    const handleOtpChange = (index, value) => {
        const digit = value.replace(/\D/g, '').slice(-1);
        setOtpCode((prev) => {
            const next = [...prev];
            next[index] = digit;
            return next;
        });
        if (digit && otpRefs.current[index + 1]) otpRefs.current[index + 1].focus();
    };

    const handleOtpKeyDown = (index, event) => {
        if (event.key === 'Backspace' && !otpCode[index] && otpRefs.current[index - 1]) {
            otpRefs.current[index - 1].focus();
        }
    };

    const handleAuthorizeEscrow = async () => {
        if (otpCode.join('') !== MOCK_OTP) {
            toast.error('Incorrect security code. Use the local test code shown on the page.');
            return;
        }

        setIsProcessing(true);
        try {
            const paymentPayload = {
                payment_method: fundingForm.payment_method,
                cardholder_name: fundingForm.cardholder_name.trim(),
                bank_name: fundingForm.bank_name.trim(),
                card_number: fundingForm.card_number,
                expiry_month: Number(fundingForm.expiry_month),
                expiry_year: Number(fundingForm.expiry_year),
                cvv: fundingForm.cvv,
                card_type: 'VISA',
            };

            if (escrow.payment_type === 'REPORT_BOUNTY' && escrow.report_id) {
                await paymentsApi.downPayment({
                    report_id: escrow.report_id,
                    ...paymentPayload,
                });
            } else {
                await paymentsApi.holdEscrow({
                    invoice_id: escrow.invoice_id,
                    ...paymentPayload,
                });
            }

            queryClient.invalidateQueries({ queryKey: ['pendingEscrows'] });
            queryClient.invalidateQueries({ queryKey: ['orgApplicationsAll'] });
            queryClient.invalidateQueries({ queryKey: ['orgAppsAll'] });
            queryClient.invalidateQueries({ queryKey: ['invoice', invoiceId] });
            queryClient.invalidateQueries({ queryKey: ['myWallet'] });
            queryClient.invalidateQueries({ queryKey: ['wallet'] });
            queryClient.invalidateQueries({ queryKey: ['walletHistory'] });
            setIsVerified(true);
            toast.success('Payment completed successfully.');
        } catch (err) {
            toast.error(err.response?.data?.detail || 'Failed to complete payment');
        } finally {
            setIsProcessing(false);
        }
    };

    if (isLoading) {
        return (
            <div className="space-y-6">
                <PremiumShimmer h="80px" className="rounded-2xl" />
                <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
                    <PremiumShimmer h="520px" className="rounded-2xl" />
                    <PremiumShimmer h="520px" className="rounded-2xl" />
                </div>
            </div>
        );
    }

    if (isError || !escrow) {
        return (
            <div className="space-y-6">
                <PageHeader
                    title="Payment Authorization"
                    subtitle="Review the invoice and complete the payment securely."
                    actions={<Link to={`/org/payments/invoices/${invoiceId}`} className="btn btn-secondary"><ArrowLeft className="h-4 w-4" /> Back to Invoice</Link>}
                />
                <div className="card">
                    <EmptyState
                        icon={AlertCircle}
                        title="Escrow request not found"
                        description="This payment may already be funded or is no longer pending authorization."
                        action={<button onClick={() => navigate('/org/payments')} className="btn-primary mt-2">Return to Payments</button>}
                    />
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6 pb-10">
            <PageHeader
                title="Payment Authorization"
                subtitle="Review the invoice, confirm the amount due, and complete payment securely."
                variant="premium"
                actions={<Link to={`/org/payments/invoices/${invoiceId}`} className="btn btn-secondary rounded-xl px-5 py-3 text-xs font-semibold uppercase tracking-widest"><ArrowLeft className="h-4 w-4" /> Back to Invoice</Link>}
            />

            <section className="relative overflow-hidden rounded-[24px] border border-indigo-500/20 bg-[radial-gradient(circle_at_top_left,rgba(99,102,241,0.22),transparent_36%),linear-gradient(135deg,rgba(12,18,31,0.96),rgba(9,11,18,0.98))] p-6 sm:p-8 lg:p-10">
                <div className="absolute inset-y-0 right-0 hidden w-1/3 bg-[radial-gradient(circle_at_center,rgba(129,140,248,0.14),transparent_60%)] lg:block" />
                <div className="relative grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px] xl:items-end">
                    <div className="min-w-0 space-y-5">
                        <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/20 bg-indigo-500/10 px-3 py-1 text-xs font-medium uppercase tracking-wider text-indigo-200">
                            <ShieldCheck className="h-3.5 w-3.5" /> Secure Payment Flow
                        </div>
                        <div className="max-w-4xl min-w-0">
                            <h1 className="text-2xl font-bold leading-tight text-white sm:text-3xl xl:text-4xl break-words">Pay for {paymentMeta.title}</h1>
                            <p className="mt-3 max-w-3xl text-sm leading-7 text-gray-300 sm:text-base">
                                Review the invoice, confirm the amount due, and complete payment using your approved card details.
                            </p>
                        </div>
                        <div className="flex flex-wrap gap-4">
                            <StepBadge active={step === 'details'} complete={step !== 'details'} number="1" label="Invoice & payment review" />
                            <ChevronRight className="hidden self-center text-gray-600 md:block" />
                            <StepBadge active={step === 'otp'} complete={isVerified} number="2" label="Secure confirmation" />
                        </div>
                    </div>

                    <div className="rounded-[24px] border border-white/10 bg-black/25 p-5 backdrop-blur-sm xl:max-w-[360px]">
                        <p className="text-xs font-medium uppercase tracking-wider text-gray-500">Invoice Summary</p>
                        <div className="mt-4 space-y-3 text-sm text-gray-200">
                            <div className="rounded-2xl border border-indigo-500/15 bg-indigo-500/10 px-3 py-2 text-xs text-indigo-100">
                                Review the invoice first. Identity remains hidden until payment is completed.
                            </div>
                            <SummaryRow label="Invoice" value={escrow.invoice_id.slice(0, 8).toUpperCase()} valueClassName="font-mono" />
                            <SummaryRow label="Researcher" value={researcherDisplay} valueClassName="font-semibold" />
                            <SummaryRow label="Total Due" value={formatMoney(escrow.amount, { minimumFractionDigits: 2 })} valueClassName="font-semibold text-white" />
                            <SummaryRow label="Currency" value="EGP" valueClassName="font-semibold text-white" />
                        </div>
                    </div>
                </div>
            </section>

            <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
                <div className="space-y-6">
                    {!isVerified && (
                        <section className="rounded-[24px] border border-white/10 bg-[#0b0d14] p-6">
                            <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
                                <div className="min-w-0">
                                    <p className="text-xs font-semibold uppercase tracking-widest text-indigo-300/70">Invoice</p>
                                    <h2 className="mt-2 text-xl font-bold text-white break-words">{escrow.program_title || 'Payment Request'}</h2>
                                    <p className="mt-2 text-sm text-gray-400">Reference {escrow.invoice_id.slice(0, 8).toUpperCase()}</p>
                                </div>
                                <div className="rounded-[24px] border border-indigo-500/20 bg-indigo-500/10 px-5 py-4 text-left lg:min-w-[240px] lg:text-right">
                                    <p className="text-xs font-semibold uppercase tracking-widest text-indigo-200/70">Total Amount</p>
                                    <p className="mt-2 text-3xl font-bold tracking-tight text-white">{formatMoney(escrow.amount, { minimumFractionDigits: 2 })}</p>
                                </div>
                            </div>
                        </section>
                    )}

                    {!isVerified && step === 'details' && (
                        <>
                            <section className="rounded-[24px] border border-white/10 bg-[#0b0d14] p-6">
                                <div className="mb-5 flex items-center justify-between gap-4">
                                    <div>
                                        <h2 className="text-base font-bold text-white">Payment Method</h2>
                                        <p className="mt-1 text-sm text-gray-400">Enter the approved card and issuing bank details for this payment.</p>
                                    </div>
                                    {import.meta.env.DEV && (
                                        <button
                                            type="button"
                                            onClick={() => setFundingForm({
                                                payment_method: 'CREDIT_CARD',
                                                cardholder_name: 'CYPHER TEST ACCOUNT',
                                                bank_name: 'NATIONAL BANK OF EGYPT',
                                                card_number: '4242 4242 4242 4242',
                                                expiry_month: '12',
                                                expiry_year: '2028',
                                                cvv: '123',
                                            })}
                                            className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-emerald-300"
                                        >
                                            Auto-fill Test
                                        </button>
                                    )}
                                </div>

                                <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
                                    <div className="rounded-[24px] border border-white/8 bg-white/[0.03] p-5">
                                        <p className="text-xs font-semibold uppercase tracking-widest text-indigo-300/70">Live Card Preview</p>
                                        <p className="mt-1 text-sm text-gray-400">The card preview updates as you fill the form.</p>
                                        <div className="mt-5">
                                            <PaymentCardPreview
                                                cardholderName={fundingForm.cardholder_name}
                                                bankName={fundingForm.bank_name}
                                                cardNumber={fundingForm.card_number}
                                                expiryMonth={fundingForm.expiry_month}
                                                expiryYear={fundingForm.expiry_year}
                                                cvv={fundingForm.cvv}
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-4 rounded-[24px] border border-white/8 bg-white/[0.03] p-5">
                                        <div>
                                            <p className="text-xs font-semibold uppercase tracking-widest text-white">Payment Details</p>
                                            <p className="mt-1 text-sm text-gray-500">Complete the card details for the invoice shown above.</p>
                                        </div>
                                        <input className="input" placeholder="Visa cardholder name" value={fundingForm.cardholder_name} onChange={(e) => updateFundingForm('cardholder_name', e.target.value)} />
                                        <input className="input" placeholder="Issuing bank name" value={fundingForm.bank_name} onChange={(e) => updateFundingForm('bank_name', e.target.value)} />
                                        <input className="input font-mono" placeholder="4000 0000 0000 0000" value={fundingForm.card_number} onChange={(e) => updateFundingForm('card_number', e.target.value)} />
                                        <div className="grid grid-cols-3 gap-3">
                                            <input className="input text-center" placeholder="MM" maxLength={2} value={fundingForm.expiry_month} onChange={(e) => updateFundingForm('expiry_month', e.target.value)} />
                                            <input className="input text-center" placeholder="YYYY" maxLength={4} value={fundingForm.expiry_year} onChange={(e) => updateFundingForm('expiry_year', e.target.value)} />
                                            <input className="input text-center font-mono" placeholder="CVV" maxLength={4} value={fundingForm.cvv} onChange={(e) => updateFundingForm('cvv', e.target.value)} />
                                        </div>
                                        <button onClick={handleContinueToOtp} className="btn btn-primary w-full justify-center rounded-2xl py-3.5 text-xs uppercase tracking-widest">
                                            Continue <ArrowRight className="h-4 w-4" />
                                        </button>
                                    </div>
                                </div>
                            </section>
                        </>
                    )}

                    {!isVerified && step === 'otp' && (
                        <section className="overflow-hidden rounded-[24px] border border-slate-300/60 bg-white text-slate-900 shadow-[0_24px_80px_rgba(0,0,0,0.24)]">
                            <div className="border-b border-slate-200 bg-[#0f2a56] px-6 py-5 text-white">
                                <div className="flex items-center justify-between gap-4">
                                    <div>
                                        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-blue-100">Secure Payment Confirmation</p>
                                        <h2 className="mt-2 text-xl font-bold">Confirm Payment</h2>
                                    </div>
                                    <div className="rounded-2xl border border-white/15 bg-white/10 p-3">
                                        <Smartphone className="h-5 w-5" />
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-0 lg:grid-cols-[minmax(0,1fr)_280px]">
                                <div className="p-6 sm:p-8">
                                    <div className="space-y-6">
                                        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                                            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">Transaction Summary</p>
                                            <div className="mt-3 grid gap-3 sm:grid-cols-2">
                                                <div>
                                                    <p className="text-xs text-slate-500">Merchant</p>
                                                    <p className="mt-1 text-sm font-semibold text-slate-900">Cypher Escrow Services</p>
                                                </div>
                                                <div>
                                                    <p className="text-xs text-slate-500">Amount</p>
                                                    <p className="mt-1 text-sm font-semibold text-slate-900">{formatMoney(escrow.amount, { minimumFractionDigits: 2 })}</p>
                                                </div>
                                                <div>
                                                    <p className="text-xs text-slate-500">Card</p>
                                                    <p className="mt-1 text-sm font-semibold text-slate-900">{formatPreviewCardNumber(fundingForm.card_number)}</p>
                                                </div>
                                                <div>
                                                    <p className="text-xs text-slate-500">Bank</p>
                                                    <p className="mt-1 text-sm font-semibold text-slate-900">{fundingForm.bank_name || 'Issuing Bank'}</p>
                                                </div>
                                            </div>
                                        </div>

                                        <div>
                                            <p className="text-sm font-semibold text-slate-900">Enter the 6-digit security code</p>
                                            <p className="mt-2 text-sm leading-6 text-slate-600">
                                                Continue with the security code sent to your registered mobile ending in <strong>{maskMobile('+20 100 000 0078')}</strong>.
                                            </p>
                                            <div className="mt-4 flex flex-wrap justify-center gap-3 sm:justify-start">
                                                {otpCode.map((digit, index) => (
                                                    <input
                                                        key={index}
                                                        ref={(node) => { otpRefs.current[index] = node; }}
                                                        type="text"
                                                        inputMode="numeric"
                                                        maxLength={1}
                                                        value={digit}
                                                        onChange={(e) => handleOtpChange(index, e.target.value)}
                                                        onKeyDown={(e) => handleOtpKeyDown(index, e)}
                                                        className="h-14 w-12 rounded-xl border border-slate-300 bg-white text-center text-2xl font-bold text-slate-900 outline-none transition-all focus:border-[#0f2a56] focus:ring-2 focus:ring-[#0f2a56]/15"
                                                    />
                                                ))}
                                            </div>
                                        </div>

                                        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
                                            <p className="font-semibold">Security reminder</p>
                                            <p className="mt-1">Do not share this code with any person. For local testing, use <strong>{MOCK_OTP}</strong>.</p>
                                        </div>

                                        <div className="flex flex-col gap-3 sm:flex-row">
                                            <button onClick={() => setStep('details')} className="btn btn-secondary justify-center rounded-xl border-slate-300 bg-slate-100 text-slate-700 hover:bg-slate-200">
                                                <ArrowLeft className="h-4 w-4" /> Back
                                            </button>
                                            <button onClick={handleAuthorizeEscrow} disabled={isProcessing || otpCode.join('').length !== 6} className="btn w-full justify-center rounded-xl bg-[#0f2a56] py-3 text-white hover:bg-[#123166] disabled:opacity-40">
                                                {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />} Confirm Payment
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                <div className="border-t border-slate-200 bg-[#f7f9fc] p-6 lg:border-l lg:border-t-0">
                                    <div className="rounded-2xl border border-slate-200 bg-white p-5">
                                        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">Payment Details</p>
                                        <div className="mt-4 space-y-4 text-sm text-slate-700">
                                            <div className="flex items-center justify-between gap-4"><span>Reference</span><strong>{escrow.invoice_id.slice(0, 8).toUpperCase()}</strong></div>
                                            <div className="flex items-center justify-between gap-4"><span>Issued By</span><strong>{fundingForm.bank_name || 'Issuing Bank'}</strong></div>
                                            <div className="flex items-center justify-between gap-4"><span>Channel</span><strong>SMS</strong></div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </section>
                    )}

                    {isVerified && (
                        <section className="rounded-[24px] border border-emerald-500/30 bg-emerald-500/10 p-8 text-center">
                            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-emerald-400/30 bg-emerald-500/15 text-emerald-300">
                                <CheckCircle className="h-8 w-8" />
                            </div>
                            <h2 className="mt-5 text-2xl font-bold text-white">Payment Completed Successfully</h2>
                            <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-emerald-100">
                                The invoice has been paid successfully and the engagement can now move forward.
                            </p>
                            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
                                <button onClick={() => navigate('/org/payments')} className="btn btn-primary justify-center rounded-2xl px-6 py-3">Return to Payments</button>
                                <Link to="/org/wallet" className="btn btn-secondary justify-center rounded-2xl px-6 py-3">Open Wallet</Link>
                            </div>
                        </section>
                    )}
                </div>

                <aside className="min-w-0 xl:sticky xl:top-6">
                    <div className="space-y-6 rounded-[24px] border border-white/10 bg-[#0b0d14] p-6">
                        <div>
                            <h2 className="text-base font-bold text-white">{paymentMeta.summaryTitle}</h2>
                            <p className="mt-2 text-sm leading-6 text-gray-400">Review the invoice and total amount before submitting payment.</p>
                        </div>

                        <div className="space-y-4 rounded-2xl border border-white/8 bg-white/[0.03] p-5">
                            <SummaryRow label="Invoice" value={escrow.invoice_id.slice(0, 8).toUpperCase()} valueClassName="font-mono" />
                            <SummaryRow label="Program" value={escrow.program_title || 'Payment Request'} />
                            <SummaryRow label="Researcher" value={researcherDisplay} />
                            <SummaryRow label="Total Due" value={formatMoney(escrow.amount, { minimumFractionDigits: 2 })} valueClassName="font-semibold text-white" />
                        </div>

                        <div className="rounded-2xl border border-indigo-500/20 bg-indigo-500/10 p-4 text-sm text-indigo-100">
                            Payment completion updates the engagement automatically.
                        </div>

                        <div className="space-y-3 rounded-2xl border border-white/8 bg-white/[0.03] p-5 text-sm text-gray-300">
                            <div className="flex items-center gap-3"><CreditCard className="h-4 w-4 text-indigo-300" /> Visa-only mock funding</div>
                            <div className="flex items-center gap-3"><Building2 className="h-4 w-4 text-indigo-300" /> Egyptian issuing bank required</div>
                            <div className="flex items-center gap-3"><Wallet className="h-4 w-4 text-indigo-300" /> EGP settlement</div>
                        </div>
                    </div>
                </aside>
            </div>
        </div>
    );
}
