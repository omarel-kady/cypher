import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, ArrowLeft, CheckCircle, ChevronDown, ChevronUp, Download, FileText, Loader2, Lock, Printer, ShieldAlert, Wallet } from 'lucide-react';
import { toast } from 'react-toastify';
import { applicationsApi } from '../../../api';
import { EmptyState, LoadingSpinner, PageHeader, StatusBadge } from '../../../components/common';
import { formatMoney } from '../../../utils/money';

function BountyRow({ label, color, range }) {
    if (!range) return null;

    return (
        <div className="flex items-center justify-between gap-4 rounded-2xl border border-white/8 bg-white/[0.03] px-4 py-3">
            <span className={`text-sm font-semibold ${color}`}>{label}</span>
            <span className="text-sm font-mono text-white">{formatMoney(range[0])} - {formatMoney(range[1])}</span>
        </div>
    );
}

function SummaryItem({ label, value }) {
    return (
        <div className="flex items-start justify-between gap-4">
            <span className="text-xs font-medium uppercase tracking-wider text-gray-500">{label}</span>
            <div className="text-right text-sm text-gray-200">{value}</div>
        </div>
    );
}

function SectionCard({ title, subtitle, icon, accentClass, open, onToggle, children, actions }) {
    const SectionIcon = icon;

    return (
        <section className="bg-[#0b0d14] border border-white/10 rounded-[24px] overflow-hidden">
            <div className="flex items-center justify-between gap-4 px-6 py-5 transition-colors hover:bg-white/[0.02]">
                <div className="flex items-center gap-4">
                    <div className={`rounded-2xl p-3 ${accentClass}`}>
                        <SectionIcon className="h-5 w-5" />
                    </div>
                    <div>
                        <h2 className="text-base font-bold text-white">{title}</h2>
                        <p className="mt-1 text-sm text-gray-400">{subtitle}</p>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    {actions}
                    <button
                        type="button"
                        onClick={onToggle}
                        className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm font-medium text-gray-200 transition-colors hover:bg-white/[0.08]"
                    >
                        {open ? 'Collapse' : 'Expand'}
                        {open ? <ChevronUp className="h-4 w-4 text-gray-400" /> : <ChevronDown className="h-4 w-4 text-gray-400" />}
                    </button>
                </div>
            </div>
            {open && <div className="border-t border-white/8 px-6 py-6">{children}</div>}
        </section>
    );
}

export default function ApplicationNDA() {
    const { id: appId } = useParams();
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const [agreed, setAgreed] = useState(false);
    const [signing, setSigning] = useState(false);
    const [expanded, setExpanded] = useState({ policy: true, bounty: false, nda: true });

    const { data: applications = [], isLoading: loadingApplications } = useQuery({
        queryKey: ['myApplications'],
        queryFn: async () => (await applicationsApi.myApplications()).data,
    });

    const {
        data: ndaData,
        isLoading: loadingNda,
        isError: ndaError,
    } = useQuery({
        queryKey: ['applicationNdaDetails', appId],
        queryFn: async () => (await applicationsApi.getNdaDetails(appId)).data,
        enabled: !!appId,
    });

    const currentApp = useMemo(
        () => applications.find((app) => app.application_id === appId),
        [applications, appId],
    );

    const currentStatus = currentApp?.status || null;
    const isPendingEscrow = currentStatus === 'PENDING_ESCROW';
    const canSign = currentStatus === 'ACCEPTED';
    const bounty = ndaData?.bounty_structure || {};
    const policy = ndaData?.policy || {};

    const toggle = (key) => setExpanded((prev) => ({ ...prev, [key]: !prev[key] }));

    const handlePrint = () => {
        window.print();
    };

    const handleDownload = () => {
        const content = [
            `Program: ${ndaData?.program_title || 'Private Program'}`,
            '',
            'Program Policy & Testing Rules',
            '',
            `Disclosure Policy: ${policy.disclosure_policy || 'Not provided'}`,
            '',
            `Testing Limitations: ${policy.testing_limitations || 'Not provided'}`,
            '',
            `Public Disclosure Allowed: ${policy.allow_public_disclosure ? 'Yes' : 'No'}`,
            '',
            'Non-Disclosure Agreement',
            '',
            ndaData?.nda_text || 'No NDA text was provided.',
        ].join('\n');

        const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = `nda-${appId}.txt`;
        document.body.appendChild(anchor);
        anchor.click();
        document.body.removeChild(anchor);
        URL.revokeObjectURL(url);
    };

    const handleSign = async () => {
        if (!agreed || !canSign) return;

        setSigning(true);
        try {
            const res = await applicationsApi.signNda(appId);

            queryClient.setQueryData(['myApplications'], (old) => {
                if (!Array.isArray(old)) return old;
                return old.map((app) => (
                    app.application_id === appId ? { ...app, status: 'PENDING_ESCROW' } : app
                ));
            });
            queryClient.invalidateQueries({ queryKey: ['myApplications'] });

            if (res.data?.status === 'PENDING_ESCROW') {
                toast.success('NDA signed. Awaiting escrow funding from the organization.');
            } else {
                toast.success('NDA signed successfully.');
            }
        } catch (err) {
            toast.error(err.response?.data?.detail || 'Failed to sign NDA');
        } finally {
            setSigning(false);
        }
    };

    if (loadingApplications || loadingNda) {
        return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;
    }

    if (ndaError || !ndaData) {
        return (
            <div className="space-y-6">
                <PageHeader
                    title="Review & Sign NDA"
                    subtitle="Read the full legal agreement and program rules before continuing."
                    actions={
                        <Link to="/researcher/applications" className="btn btn-secondary flex items-center gap-2">
                            <ArrowLeft className="h-4 w-4" /> Back to Applications
                        </Link>
                    }
                />
                <div className="card">
                    <EmptyState
                        icon={ShieldAlert}
                        title="Unable to load NDA details"
                        description="This agreement could not be loaded right now. Please try again from your applications list."
                        action={<button onClick={() => navigate('/researcher/applications')} className="btn-primary mt-2">Return to Applications</button>}
                    />
                </div>
            </div>
        );
    }

    return (
        <div className="print-nda-page">
            <div className="print-hidden space-y-6">
                <PageHeader
                    title="Review & Sign NDA"
                    subtitle="Read the program policy, bounty terms, and legal agreement before starting your private engagement."
                    actions={
                        <div className="flex flex-wrap gap-2">
                            <button onClick={handlePrint} className="btn btn-secondary flex items-center gap-2">
                                <Printer className="h-4 w-4" /> Print
                            </button>
                            <button onClick={handleDownload} className="btn btn-secondary flex items-center gap-2">
                                <Download className="h-4 w-4" /> Download
                            </button>
                            <Link to="/researcher/applications" className="btn btn-secondary flex items-center gap-2">
                                <ArrowLeft className="h-4 w-4" /> Back to Applications
                            </Link>
                        </div>
                    }
                />

                <section className="relative overflow-hidden rounded-[24px] border border-indigo-500/20 bg-[radial-gradient(circle_at_top_left,rgba(99,102,241,0.22),transparent_36%),linear-gradient(135deg,rgba(12,18,31,0.96),rgba(9,11,18,0.98))] p-6 sm:p-8">
                <div className="absolute inset-y-0 right-0 hidden w-1/3 bg-[radial-gradient(circle_at_center,rgba(129,140,248,0.14),transparent_60%)] lg:block" />
                <div className="relative grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-end">
                    <div className="space-y-5">
                        <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/20 bg-indigo-500/10 px-3 py-1 text-xs font-medium uppercase tracking-wider text-indigo-200">
                            <Lock className="h-3.5 w-3.5" /> Private Engagement Agreement
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold text-white sm:text-3xl">{ndaData.program_title || 'Private Program NDA'}</h1>
                            <p className="mt-3 max-w-2xl text-sm leading-7 text-gray-300 sm:text-base">
                                Review the legal agreement, testing rules, and bounty structure in one place. Once you sign,
                                your application moves forward to escrow confirmation.
                            </p>
                        </div>
                        <div className="flex flex-wrap gap-3">
                            <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3">
                                <p className="text-xs font-medium uppercase tracking-wider text-gray-500">Application Status</p>
                                <div className="mt-2">{currentStatus ? <StatusBadge status={currentStatus} /> : <span className="text-sm text-gray-300">Private</span>}</div>
                            </div>
                            <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3">
                                <p className="text-xs font-medium uppercase tracking-wider text-gray-500">Disclosure</p>
                                <p className="mt-2 text-sm text-gray-200">{policy.allow_public_disclosure ? 'Allowed after approval' : 'Restricted until authorized'}</p>
                            </div>
                        </div>
                    </div>

                    <div className="rounded-[24px] border border-white/10 bg-black/20 p-5 backdrop-blur-sm">
                        <p className="text-xs font-medium uppercase tracking-wider text-gray-500">Before You Sign</p>
                        <ul className="mt-4 space-y-3 text-sm leading-6 text-gray-200">
                            <li>Read the disclosure and testing restrictions carefully.</li>
                            <li>Confirm you understand this is a legally binding NDA.</li>
                            <li>Save or print a copy for your records if needed.</li>
                        </ul>
                    </div>
                </div>
                </section>

                {isPendingEscrow && (
                    <div className="rounded-[24px] border border-indigo-500/30 bg-indigo-500/10 p-5 text-sm text-indigo-100">
                        <div className="flex items-start gap-3">
                            <CheckCircle className="mt-0.5 h-5 w-5 shrink-0 text-indigo-300" />
                            <p>
                                Your NDA is already signed. Your identity has been revealed to the organization and we are now
                                waiting for escrow funding before environment access is released.
                            </p>
                        </div>
                    </div>
                )}

                {!canSign && !isPendingEscrow && currentStatus && (
                    <div className="rounded-[24px] border border-amber-500/30 bg-amber-500/10 p-5 text-sm text-amber-100">
                        <div className="flex items-start gap-3">
                            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
                            <p>
                                This agreement is currently read-only because your application status is <strong>{currentStatus.replace('_', ' ')}</strong>.
                            </p>
                        </div>
                    </div>
                )}

                <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
                    <div className="space-y-6">
                    <SectionCard
                        title="Program Policy & Testing Rules"
                        subtitle="Read the engagement rules carefully before you begin."
                        icon={ShieldAlert}
                        accentClass="bg-indigo-500/10 text-indigo-300"
                        open={expanded.policy}
                        onToggle={() => toggle('policy')}
                    >
                        <div className="space-y-5">
                            <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-5">
                                <p className="text-xs font-medium uppercase tracking-wider text-gray-500">Disclosure Policy</p>
                                <p className="mt-3 text-sm leading-7 text-gray-200">
                                    {policy.disclosure_policy || 'No disclosure policy details were provided for this program.'}
                                </p>
                            </div>

                            <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-5">
                                <p className="text-xs font-medium uppercase tracking-wider text-gray-500">Testing Limitations</p>
                                <p className="mt-3 text-sm leading-7 text-gray-200">
                                    {policy.testing_limitations || 'No testing limitation details were provided for this program.'}
                                </p>
                            </div>
                        </div>
                    </SectionCard>

                    <SectionCard
                        title="Bounty Structure"
                        subtitle="Expected payout ranges for validated findings in this program."
                        icon={Wallet}
                        accentClass="bg-emerald-500/10 text-emerald-300"
                        open={expanded.bounty}
                        onToggle={() => toggle('bounty')}
                    >
                        {Object.keys(bounty).length ? (
                            <div className="space-y-3">
                                <BountyRow label="Low" color="text-blue-400" range={bounty.low} />
                                <BountyRow label="Medium" color="text-yellow-400" range={bounty.medium} />
                                <BountyRow label="High" color="text-orange-400" range={bounty.high} />
                                <BountyRow label="Critical" color="text-red-400" range={bounty.critical} />
                            </div>
                        ) : (
                            <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-5 text-sm text-gray-400">
                                Bounty configuration is pending from the organization.
                            </div>
                        )}
                    </SectionCard>

                    <SectionCard
                        title="Non-Disclosure Agreement"
                        subtitle="This document is legally binding once you confirm and sign."
                        icon={Lock}
                        accentClass="bg-violet-500/10 text-violet-300"
                        open={expanded.nda}
                        onToggle={() => toggle('nda')}
                        actions={
                            <div className="hidden sm:flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={(event) => {
                                        event.stopPropagation();
                                        handlePrint();
                                    }}
                                    className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-medium text-gray-200 transition-colors hover:bg-white/[0.08]"
                                >
                                    Print
                                </button>
                                <button
                                    type="button"
                                    onClick={(event) => {
                                        event.stopPropagation();
                                        handleDownload();
                                    }}
                                    className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-medium text-gray-200 transition-colors hover:bg-white/[0.08]"
                                >
                                    Download
                                </button>
                            </div>
                        }
                    >
                        <div className="rounded-2xl border border-white/8 bg-black/20 p-5">
                            <pre className="whitespace-pre-wrap text-sm leading-7 text-gray-200">
                                {ndaData.nda_text || 'No NDA text was provided.'}
                            </pre>
                        </div>
                    </SectionCard>
                    </div>

                    <aside className="xl:sticky xl:top-6">
                        <div className="bg-[#0b0d14] border border-white/10 rounded-[24px] p-6 space-y-6">
                        <div className="space-y-3">
                            <div className="inline-flex rounded-full bg-indigo-500/10 p-3 text-indigo-300">
                                <FileText className="h-5 w-5" />
                            </div>
                            <div>
                                <h2 className="text-base font-bold text-white">Agreement Summary</h2>
                                <p className="mt-2 text-sm leading-6 text-gray-400">
                                    Confirm the program rules and legal terms before your access can move forward.
                                </p>
                            </div>
                        </div>

                        <div className="space-y-4 rounded-2xl border border-white/8 bg-white/[0.03] p-5">
                            <SummaryItem label="Program" value={ndaData.program_title || 'Private Program'} />
                            <SummaryItem label="Application" value={currentStatus ? <StatusBadge status={currentStatus} /> : 'Private'} />
                            <SummaryItem label="Disclosure" value={policy.allow_public_disclosure ? 'Public disclosure allowed' : 'No public disclosure'} />
                        </div>

                        <div className="rounded-2xl border border-indigo-500/20 bg-indigo-500/10 p-4 text-sm text-indigo-100">
                            Once signed, your NDA acceptance is recorded and your application moves to the next funding step.
                        </div>

                        <label className="flex items-start gap-3 rounded-2xl border border-white/8 bg-white/[0.03] p-4 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={agreed}
                                onChange={(e) => setAgreed(e.target.checked)}
                                disabled={!canSign || isPendingEscrow}
                                className="mt-0.5 h-4 w-4 rounded border-gray-600 bg-gray-800 text-indigo-500 focus:ring-indigo-500"
                            />
                            <span className="text-sm leading-6 text-gray-200">
                                I have read and agree to all terms of the Non-Disclosure Agreement and program policy.
                                I understand this is a legally binding agreement.
                            </span>
                        </label>

                        <button
                            onClick={handleSign}
                            disabled={!agreed || signing || !canSign || isPendingEscrow}
                            className="btn btn-primary w-full justify-center gap-2 py-3 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            {signing ? <><Loader2 className="h-5 w-5 animate-spin" /> Signing...</> : <><FileText className="h-5 w-5" /> I Agree and Sign NDA</>}
                        </button>

                        <button
                            onClick={() => navigate('/researcher/applications')}
                            className="btn btn-ghost w-full justify-center gap-2 py-3"
                        >
                            <ArrowLeft className="h-4 w-4" /> Return to Applications
                        </button>
                        </div>
                    </aside>
                </div>
            </div>

            <div className="print-only print-nda-document">
                <div className="print-nda-header">
                    <p className="print-nda-kicker">Cypher Private Engagement Agreement</p>
                    <h1>{ndaData.program_title || 'Private Program NDA'}</h1>
                    <p className="print-nda-subtitle">
                        Non-Disclosure Agreement, testing rules, and bounty terms for the accepted researcher engagement.
                    </p>
                </div>

                <div className="print-nda-meta">
                    <div>
                        <span>Status</span>
                        <strong>{currentStatus ? currentStatus.replace('_', ' ') : 'Private'}</strong>
                    </div>
                    <div>
                        <span>Disclosure</span>
                        <strong>{policy.allow_public_disclosure ? 'Allowed after approval' : 'Restricted until authorized'}</strong>
                    </div>
                </div>

                <section className="print-nda-section">
                    <h2>Program Policy & Testing Rules</h2>
                    <h3>Disclosure Policy</h3>
                    <p>{policy.disclosure_policy || 'No disclosure policy details were provided for this program.'}</p>
                    <h3>Testing Limitations</h3>
                    <p>{policy.testing_limitations || 'No testing limitation details were provided for this program.'}</p>
                </section>

                <section className="print-nda-section">
                    <h2>Bounty Structure</h2>
                    {Object.keys(bounty).length ? (
                        <table className="print-nda-table">
                            <thead>
                                <tr>
                                    <th>Severity</th>
                                    <th>Payout Range</th>
                                </tr>
                            </thead>
                            <tbody>
                                {bounty.low && <tr><td>Low</td><td>{formatMoney(bounty.low[0])} - {formatMoney(bounty.low[1])}</td></tr>}
                                {bounty.medium && <tr><td>Medium</td><td>{formatMoney(bounty.medium[0])} - {formatMoney(bounty.medium[1])}</td></tr>}
                                {bounty.high && <tr><td>High</td><td>{formatMoney(bounty.high[0])} - {formatMoney(bounty.high[1])}</td></tr>}
                                {bounty.critical && <tr><td>Critical</td><td>{formatMoney(bounty.critical[0])} - {formatMoney(bounty.critical[1])}</td></tr>}
                            </tbody>
                        </table>
                    ) : (
                        <p>Bounty configuration is pending from the organization.</p>
                    )}
                </section>

                <section className="print-nda-section">
                    <h2>Non-Disclosure Agreement</h2>
                    <pre>{ndaData.nda_text || 'No NDA text was provided.'}</pre>
                </section>

                <section className="print-nda-signoff">
                    <p>
                        I have read and agree to all terms of the Non-Disclosure Agreement and program policy. I understand this is a legally binding agreement.
                    </p>
                </section>
            </div>
        </div>
    );
}
