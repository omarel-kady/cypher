import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle, ArrowLeft, ArrowRight, Bug, CreditCard, FileText, ShieldCheck } from 'lucide-react';
import { paymentsApi } from '../../../api';
import { EmptyState, LoadingSpinner, PageHeader } from '../../../components/common';
import { formatMoney } from '../../../utils/money';

function getResearcherDisplay(invoice) {
    if (invoice?.identity_revealed && invoice?.researcher_username) {
        return `@${invoice.researcher_username}`;
    }
    return invoice?.researcher_alias || 'Anonymous Researcher';
}

function getInvoiceMeta(invoice) {
    if (invoice?.payment_type === 'REPORT_BOUNTY') {
        return {
            badge: 'Bug Bounty Invoice',
            title: invoice.payment_title || 'Bug Bounty Invoice',
            subtitle: 'Review the invoice breakdown and total amount due before continuing to payment.',
            amountLabel: 'Total Bounty Due',
        };
    }

    return {
        badge: 'Program Funding Invoice',
        title: invoice?.payment_title || 'Program Funding Invoice',
        subtitle: 'Review the invoice details and confirm the amount due before opening the payment form.',
        amountLabel: 'Total Amount Due',
    };
}

function DetailRow({ label, value, strong = false, mono = false }) {
    return (
        <div className="grid grid-cols-[110px_minmax(0,1fr)] items-start gap-4">
            <span className="text-xs font-medium uppercase tracking-wider text-gray-500">{label}</span>
            <span className={`min-w-0 break-words text-right text-sm leading-6 ${strong ? 'font-semibold text-white' : 'text-gray-200'} ${mono ? 'font-mono' : ''}`}>
                {value}
            </span>
        </div>
    );
}

export default function InvoiceReview() {
    const { invoiceId } = useParams();
    const navigate = useNavigate();

    const { data: invoice, isLoading, isError } = useQuery({
        queryKey: ['invoice', invoiceId],
        queryFn: async () => (await paymentsApi.getInvoice(invoiceId)).data,
        enabled: !!invoiceId,
        staleTime: 0,
        refetchOnMount: 'always',
        refetchOnWindowFocus: true,
    });

    if (isLoading) {
        return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;
    }

    if (isError || !invoice) {
        return (
            <div className="space-y-6">
                <PageHeader
                    title="Invoice Review"
                    subtitle="Review the invoice details before completing payment."
                    actions={<Link to="/org/payments" className="btn btn-secondary"><ArrowLeft className="h-4 w-4" /> Back to Payments</Link>}
                />
                <div className="card">
                    <EmptyState
                        icon={AlertCircle}
                        title="Invoice not found"
                        description="This invoice could not be loaded right now."
                        action={<button onClick={() => navigate('/org/payments')} className="btn-primary mt-2">Return to Payments</button>}
                    />
                </div>
            </div>
        );
    }

    const meta = getInvoiceMeta(invoice);
    const researcherDisplay = getResearcherDisplay(invoice);
    const amountDue = formatMoney(invoice.amount_due ?? invoice.total_bounty_amount, { minimumFractionDigits: 2 });
    const isPayable = invoice.status === 'DRAFT';

    return (
        <div className="space-y-6 pb-10">
            <PageHeader
                title="Invoice Review"
                subtitle={meta.subtitle}
                variant="premium"
                actions={<Link to="/org/payments" className="btn btn-secondary rounded-xl px-5 py-3 text-xs font-semibold uppercase tracking-widest"><ArrowLeft className="h-4 w-4" /> Back to Payments</Link>}
            />

            <section className="relative overflow-hidden rounded-[24px] border border-indigo-500/20 bg-[radial-gradient(circle_at_top_left,rgba(99,102,241,0.22),transparent_36%),linear-gradient(135deg,rgba(12,18,31,0.96),rgba(9,11,18,0.98))] p-6 sm:p-8 lg:p-10">
                <div className="absolute inset-y-0 right-0 hidden w-1/3 bg-[radial-gradient(circle_at_center,rgba(129,140,248,0.14),transparent_60%)] lg:block" />
                <div className="relative grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px] xl:items-end">
                    <div className="min-w-0 space-y-5">
                        <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/20 bg-indigo-500/10 px-3 py-1 text-xs font-medium uppercase tracking-wider text-indigo-200">
                            <FileText className="h-3.5 w-3.5" /> {meta.badge}
                        </div>
                        <div className="max-w-4xl min-w-0">
                            <h1 className="text-2xl font-bold leading-tight text-white sm:text-3xl xl:text-4xl break-words">{meta.title}</h1>
                            <p className="mt-3 max-w-3xl text-sm leading-7 text-gray-300 sm:text-base">
                                Make sure the reference, scope, and amount due are correct before continuing to the payment form.
                            </p>
                        </div>
                    </div>

                    <div className="rounded-[24px] border border-white/10 bg-black/25 p-5 backdrop-blur-sm xl:max-w-[340px]">
                        <p className="text-xs font-medium uppercase tracking-wider text-gray-500">Amount Due</p>
                        <div className="mt-4 rounded-[24px] border border-indigo-500/20 bg-indigo-500/10 px-5 py-5">
                            <p className="text-xs font-semibold uppercase tracking-widest text-indigo-200/70">{meta.amountLabel}</p>
                            <p className="mt-2 text-3xl font-bold tracking-tight text-white">{amountDue}</p>
                        </div>
                    </div>
                </div>
            </section>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
                <section className="rounded-[24px] border border-white/10 bg-[#0b0d14] p-6">
                    <div className="flex items-center gap-3">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-indigo-500/20 bg-indigo-500/10 text-indigo-300">
                            <ShieldCheck className="h-5 w-5" />
                        </div>
                        <div>
                            <h2 className="text-base font-bold text-white">Invoice Details</h2>
                            <p className="mt-1 text-sm text-gray-400">Only essential payment information is shown here before checkout.</p>
                        </div>
                    </div>

                    <div className="mt-6 space-y-4 rounded-2xl border border-white/8 bg-white/[0.03] p-5">
                        <DetailRow label="Invoice" value={invoice.invoice_id.slice(0, 8).toUpperCase()} mono />
                        <DetailRow label="Title" value={meta.title} />
                        <DetailRow label="Program" value={invoice.program_title || 'Payment Request'} />
                        <DetailRow label="Researcher" value={researcherDisplay} strong />
                        <DetailRow label="Issued" value={invoice.issued_at ? new Date(invoice.issued_at).toLocaleDateString() : 'Today'} />
                        {invoice.payment_type === 'REPORT_BOUNTY' && (
                            <>
                                <DetailRow label="Accepted Bugs" value={String(invoice.accepted_bug_count ?? 0)} />
                                <DetailRow label="Total Bugs" value={String(invoice.total_bug_count ?? 0)} />
                            </>
                        )}
                        <DetailRow label="Currency" value={invoice.currency || 'EGP'} />
                        <DetailRow label="Status" value={invoice.status} strong />
                    </div>
                </section>

                <aside className="space-y-6 xl:sticky xl:top-6">
                    <section className="rounded-[24px] border border-white/10 bg-[#0b0d14] p-6">
                        <h2 className="text-base font-bold text-white">Payment Summary</h2>
                        <div className="mt-5 space-y-4 rounded-2xl border border-white/8 bg-white/[0.03] p-5">
                            <DetailRow label="Reference" value={invoice.invoice_id.slice(0, 8).toUpperCase()} mono />
                            <DetailRow label="Type" value={meta.badge} />
                            <DetailRow label="Total Due" value={amountDue} strong />
                        </div>
                        <div className="mt-5 rounded-2xl border border-indigo-500/20 bg-indigo-500/10 p-4 text-sm text-indigo-100">
                            The payment form is shown on the next step after you confirm this invoice.
                        </div>
                        <div className="mt-5 flex flex-col gap-3">
                            {isPayable ? (
                                <button onClick={() => navigate(`/org/payments/invoices/${invoice.invoice_id}/pay`)} className="btn btn-primary justify-center rounded-2xl px-6 py-3.5 text-xs uppercase tracking-widest">
                                    Continue to Payment <ArrowRight className="h-4 w-4" />
                                </button>
                            ) : (
                                <div className="rounded-2xl border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
                                    This invoice is not currently open for payment.
                                </div>
                            )}
                            <Link to="/org/payments" className="btn btn-secondary justify-center rounded-2xl px-6 py-3 text-xs uppercase tracking-widest">
                                Back to Payments
                            </Link>
                        </div>
                    </section>

                    <section className="rounded-[24px] border border-white/10 bg-[#0b0d14] p-6">
                        <div className="flex items-center gap-3 text-gray-300">
                            <CreditCard className="h-4 w-4 text-indigo-300" />
                            <span className="text-sm">Only approved card payment is supported in the current flow.</span>
                        </div>
                        {invoice.payment_type === 'REPORT_BOUNTY' && (
                            <div className="mt-4 flex items-center gap-3 text-gray-300">
                                <Bug className="h-4 w-4 text-indigo-300" />
                                <span className="text-sm">This invoice reflects the accepted bug payout amount for the current report.</span>
                            </div>
                        )}
                    </section>
                </aside>
            </div>
        </div>
    );
}
