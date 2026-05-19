import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { programsApi, paymentsApi } from '../../../api';
import { PageHeader, StatusBadge } from '../../../components/common';
import { Wallet, CheckCircle, Clock, AlertCircle, CreditCard, Shield, Zap, ArrowRight, FileText } from 'lucide-react';
import { PremiumStatBox, PremiumShimmer } from '../../../components/PremiumUI';
import { formatMoney } from '../../../utils/money';

function getResearcherDisplay(escrow) {
    if (escrow?.identity_revealed && escrow?.researcher_username) {
        return `@${escrow.researcher_username}`;
    }
    return escrow?.researcher_alias || 'Anonymous Researcher';
}

export default function OrgPayments() {
    const navigate = useNavigate();
    const [activeFilter, setActiveFilter] = useState('ALL');

    const { data: programsData, isLoading: isProgramsLoading } = useQuery({
        queryKey: ['orgPrograms', 1],
        queryFn: async () => {
            const res = await programsApi.list({ page: 1, page_size: 100 });
            return res.data;
        },
    });

    const {
        data: pendingEscrows,
        isLoading: isEscrowsLoading,
        isError: isEscrowsError,
        error: pendingEscrowsError,
    } = useQuery({
        queryKey: ['pendingEscrows'],
        queryFn: async () => {
            const res = await paymentsApi.pendingEscrows();
            return res.data;
        },
    });

    const {
        data: reportInvoices,
        isLoading: isReportInvoicesLoading,
        isError: isReportInvoicesError,
    } = useQuery({
        queryKey: ['reportInvoices'],
        queryFn: async () => {
            const res = await paymentsApi.reportInvoices();
            return res.data;
        },
    });

    const pendingProgramIds = new Set((pendingEscrows || []).map((escrow) => escrow.program_id));
    const programs = (programsData?.items || []).filter((program) => {
        if (activeFilter === 'ALL') return true;
        if (activeFilter === 'PENDING') return pendingProgramIds.has(program.program_id);
        if (activeFilter === 'FUNDED') return !pendingProgramIds.has(program.program_id);
        return true;
    });

    if (isProgramsLoading) {
        return (
            <div className="space-y-6">
                <PremiumShimmer h="80px" className="rounded-2xl" />
                <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                    {Array(3).fill(0).map((_, index) => <PremiumShimmer key={index} h="160px" className="rounded-2xl" />)}
                </div>
                <PremiumShimmer h="400px" className="rounded-2xl" />
            </div>
        );
    }

    return (
        <div className="pb-10 space-y-6">
            <PageHeader
                title="Payments & Billing"
                subtitle="Manage escrow funding, authorizations, and program payment readiness from a single control surface."
                variant="premium"
                actions={
                    <Link to="/org/wallet" className="btn btn-secondary rounded-xl px-5 py-3 text-xs font-semibold uppercase tracking-widest">
                        <Wallet size={16} /> View Wallet
                    </Link>
                }
            />

            <section className="relative overflow-hidden rounded-[24px] border border-indigo-500/20 bg-[radial-gradient(circle_at_top_left,rgba(99,102,241,0.22),transparent_36%),linear-gradient(135deg,rgba(12,18,31,0.96),rgba(9,11,18,0.98))] p-6 sm:p-8">
                <div className="absolute inset-y-0 right-0 hidden w-1/3 bg-[radial-gradient(circle_at_center,rgba(129,140,248,0.14),transparent_60%)] lg:block" />
                <div className="relative grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-end">
                    <div className="space-y-4">
                        <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/20 bg-indigo-500/10 px-3 py-1 text-xs font-medium uppercase tracking-wider text-indigo-200">
                            <Shield size={14} /> Escrow Control Center
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold text-white sm:text-3xl">Review invoices and complete payments from one secure flow</h1>
                            <p className="mt-3 max-w-2xl text-sm leading-7 text-gray-300 sm:text-base">
                                Open each pending invoice, review the total amount due, and complete payment with your approved card details.
                            </p>
                        </div>
                    </div>
                    <div className="rounded-[24px] border border-white/10 bg-black/20 p-5 backdrop-blur-sm">
                        <p className="text-xs font-medium uppercase tracking-wider text-gray-500">Operational Note</p>
                        <ul className="mt-4 space-y-3 text-sm leading-6 text-gray-200">
                            <li>Each pending item includes the invoice amount due before payment.</li>
                            <li>Only Visa cards are supported in the current payment simulation.</li>
                            <li>Payment completion updates the engagement automatically.</li>
                        </ul>
                    </div>
                </div>
            </section>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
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
                    value={(programsData?.items?.length || 0) - pendingProgramIds.size}
                    icon={Clock}
                    color="amber"
                    trend="NO_BLOCKERS"
                    onClick={() => setActiveFilter('FUNDED')}
                />
            </div>

            <div className="space-y-4">
                <div className="flex items-center gap-3 px-2 py-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-amber-500/20 bg-amber-500/10">
                        <Clock size={18} className="text-amber-400" />
                    </div>
                    <div>
                        <h3 className="text-sm font-semibold text-white">Pending Payments</h3>
                        <p className="text-xs text-gray-500">Review invoice totals and complete payment from the dedicated flow.</p>
                    </div>
                    {pendingEscrows?.length > 0 && (
                        <span className="ml-auto flex items-center gap-1.5 rounded-full border border-red-500/20 bg-red-500/10 px-3 py-1 text-[10px] font-black uppercase tracking-[0.1em] text-red-400 animate-pulse">
                            <AlertCircle size={10} /> {pendingEscrows.length} Action Required
                        </span>
                    )}
                </div>

                {isEscrowsLoading ? (
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                        {Array(3).fill(0).map((_, index) => <PremiumShimmer key={index} className="h-48 rounded-2xl" />)}
                    </div>
                ) : isEscrowsError ? (
                    <div className="flex items-center gap-4 rounded-2xl border border-red-500/15 bg-red-500/5 p-6">
                        <AlertCircle size={20} className="shrink-0 text-red-400" />
                        <div>
                            <div className="mb-0.5 text-xs font-bold uppercase tracking-widest text-red-400">Connection Error</div>
                            <div className="text-[10px] uppercase tracking-widest text-red-400/60">{pendingEscrowsError?.response?.data?.detail || 'Failed to load payments'}</div>
                        </div>
                    </div>
                ) : (!pendingEscrows || pendingEscrows.length === 0) ? (
                    <div className="rounded-2xl border border-white/5 bg-[#111214] py-16 text-center">
                        <CheckCircle size={32} className="mx-auto mb-4 text-emerald-400/30" />
                        <div className="text-xs font-bold uppercase tracking-widest text-white/30 italic">All pending payments cleared</div>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2 lg:grid-cols-3">
                        {pendingEscrows.map((escrow) => (
                            <div
                                key={escrow.invoice_id}
                                className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-white/5 bg-[#111214] p-6 transition-all hover:border-indigo-500/30 hover:shadow-[0_15px_40px_rgba(0,0,0,0.5)]"
                            >
                                <div className="relative z-10 mb-6 flex items-start justify-between">
                                    <div className="flex h-12 w-12 items-center justify-center rounded-[20px] border border-amber-500/20 bg-amber-500/10">
                                        <CreditCard size={20} className="text-amber-400" />
                                    </div>
                                    <div className="flex items-center gap-2 rounded-full border border-amber-500/20 bg-amber-500/10 px-3 py-1.5">
                                        <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" />
                                        <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-amber-400">Due</span>
                                    </div>
                                </div>

                                <div className="relative z-10 mb-6 flex-1 min-w-0">
                                    <h3 className="mb-3 text-sm font-semibold leading-6 text-white transition-colors group-hover:text-amber-400 break-words">
                                        {escrow.program_title}
                                    </h3>
                                    <div className="space-y-2">
                                        <span className="inline-flex max-w-full items-center rounded-lg border border-indigo-500/15 bg-indigo-500/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-indigo-300/70">
                                            {getResearcherDisplay(escrow)}
                                        </span>
                                        <p className="text-[10px] font-mono uppercase tracking-widest text-gray-500">
                                            Invoice {escrow.invoice_id.slice(0, 8).toUpperCase()}
                                        </p>
                                        <p className="text-xs leading-5 text-gray-500">
                                            Identity remains hidden until escrow funding is completed.
                                        </p>
                                    </div>
                                </div>

                                <div className="relative z-10 mb-6 border-y border-white/5 py-4">
                                    <div className="mb-1 text-xs text-gray-500">Total Amount Due</div>
                                    <div className="text-3xl font-black italic tracking-tighter text-white font-mono">
                                        {formatMoney(escrow.amount, { minimumFractionDigits: 2 })}
                                    </div>
                                </div>

                                <button
                                    onClick={() => navigate(`/org/payments/invoices/${escrow.invoice_id}`)}
                                    className="relative z-10 flex w-full items-center justify-center gap-3 overflow-hidden rounded-2xl bg-indigo-600 py-4 text-xs font-black uppercase tracking-widest text-white shadow-lg shadow-indigo-600/20 transition-all hover:bg-indigo-500"
                                >
                                    Review & Pay <ArrowRight size={14} />
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <div className="space-y-4">
                <div className="flex items-center gap-3 px-2 py-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-indigo-500/20 bg-indigo-500/10">
                        <FileText size={18} className="text-indigo-400" />
                    </div>
                    <div>
                        <h3 className="text-sm font-semibold text-white">Accepted Report Invoices</h3>
                        <p className="text-xs text-gray-500">Track accepted-report payments and open the invoice tied to each finding summary.</p>
                    </div>
                </div>

                {isReportInvoicesLoading ? (
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                        {Array(3).fill(0).map((_, index) => <PremiumShimmer key={index} className="h-48 rounded-2xl" />)}
                    </div>
                ) : isReportInvoicesError ? (
                    <div className="flex items-center gap-4 rounded-2xl border border-red-500/15 bg-red-500/5 p-6">
                        <AlertCircle size={20} className="shrink-0 text-red-400" />
                        <div>
                            <div className="mb-0.5 text-xs font-bold uppercase tracking-widest text-red-400">Connection Error</div>
                            <div className="text-[10px] uppercase tracking-widest text-red-400/60">Failed to load report invoices</div>
                        </div>
                    </div>
                ) : (!reportInvoices || reportInvoices.length === 0) ? (
                    <div className="rounded-2xl border border-white/5 bg-[#111214] py-16 text-center">
                        <CheckCircle size={32} className="mx-auto mb-4 text-emerald-400/30" />
                        <div className="text-xs font-bold uppercase tracking-widest text-white/30 italic">No accepted-report invoices yet</div>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2 lg:grid-cols-3">
                        {reportInvoices.map((invoice) => (
                            <div
                                key={invoice.invoice_id}
                                className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-white/5 bg-[#111214] p-6 transition-all hover:border-indigo-500/30 hover:shadow-[0_15px_40px_rgba(0,0,0,0.5)]"
                            >
                                <div className="relative z-10 mb-6 flex items-start justify-between gap-4">
                                    <div className="flex h-12 w-12 items-center justify-center rounded-[20px] border border-indigo-500/20 bg-indigo-500/10">
                                        <FileText size={20} className="text-indigo-400" />
                                    </div>
                                    <StatusBadge status={invoice.status} />
                                </div>

                                <div className="relative z-10 mb-6 flex-1 min-w-0">
                                    <h3 className="mb-2 text-sm font-semibold leading-6 text-white transition-colors group-hover:text-indigo-400 break-words">
                                        {invoice.report_title}
                                    </h3>
                                    <p className="text-xs text-gray-500">{invoice.program_title}</p>
                                    <div className="mt-3 flex flex-wrap gap-2">
                                        <span className="inline-flex items-center rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-gray-300">
                                            {invoice.accepted_bug_count ?? 0} accepted bugs
                                        </span>
                                        <span className="inline-flex items-center rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-gray-300">
                                            Invoice {invoice.invoice_id.slice(0, 8).toUpperCase()}
                                        </span>
                                    </div>
                                </div>

                                <div className="relative z-10 mb-6 border-y border-white/5 py-4">
                                    <div className="mb-1 text-xs text-gray-500">Amount</div>
                                    <div className="text-3xl font-black italic tracking-tighter text-white font-mono">
                                        {formatMoney(invoice.amount, { minimumFractionDigits: 2 })}
                                    </div>
                                </div>

                                <button
                                    onClick={() => navigate(`/org/payments/invoices/${invoice.invoice_id}`)}
                                    className="relative z-10 flex w-full items-center justify-center gap-3 overflow-hidden rounded-2xl bg-indigo-600 py-4 text-xs font-black uppercase tracking-widest text-white shadow-lg shadow-indigo-600/20 transition-all hover:bg-indigo-500"
                                >
                                    {invoice.is_payable ? 'Review & Pay' : 'Open Invoice'} <ArrowRight size={14} />
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <div className="space-y-4">
                <div className="flex items-center gap-3 px-2 py-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-indigo-500/20 bg-indigo-500/10">
                        <Shield size={18} className="text-indigo-400" />
                    </div>
                    <div>
                        <h3 className="text-sm font-semibold text-white">Program Budgets</h3>
                        <p className="text-xs text-gray-500">Financial health and funding status of your active bug bounties.</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {programs.map((program) => (
                        <div key={program.program_id} className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-white/5 bg-[#111214] p-5 transition-all hover:border-indigo-500/30">
                            <div className="mb-4 flex items-center justify-between">
                                <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-indigo-500/20 bg-indigo-500/10 shrink-0">
                                    <Shield size={15} className="text-indigo-400" />
                                </div>
                                <StatusBadge status={program.status} />
                            </div>

                            <div className="mb-4 flex-1">
                                <h4 className="mb-1 line-clamp-1 text-xs font-bold uppercase tracking-tight text-white transition-colors group-hover:text-indigo-400">
                                    {program.title}
                                </h4>
                                <p className="text-xs text-gray-500">Active Program</p>
                            </div>

                            <div className="border-t border-white/5 pt-4">
                                {pendingProgramIds.has(program.program_id) ? (
                                    <span className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-amber-500/20 bg-amber-500/10 py-2 text-[10px] font-black uppercase tracking-[0.1em] text-amber-400 animate-pulse">
                                        <AlertCircle size={11} /> Action Required
                                    </span>
                                ) : (
                                    <span className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-emerald-500/20 bg-emerald-500/10 py-2 text-[10px] font-black uppercase tracking-[0.1em] text-emerald-400">
                                        <CheckCircle size={11} /> Fully Funded
                                    </span>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
