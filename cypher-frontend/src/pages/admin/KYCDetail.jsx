import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '../../api';
import { PageHeader, LoadingSpinner, EmptyState } from '../../components/common.jsx';
import {
    ChevronLeft, CheckCircle, XCircle, AlertTriangle,
    User, Mail, Calendar, ZoomIn, ZoomOut, Maximize2,
    X, Bot, Shield, FileText, Check,
    Loader2, Fingerprint, BrainCircuit,
    ScanFace, Eye, ShieldCheck, ShieldAlert, ArrowLeft
} from 'lucide-react';
import { toast } from 'react-toastify';
import { ScrollReveal } from '../../components/animation';

const BASE_URL = 'http://localhost:8000';

function ImageViewer({ src, alt, onClose }) {
    const [scale, setScale] = useState(1);
    const [isDragging, setIsDragging] = useState(false);
    const [position, setPosition] = useState({ x: 0, y: 0 });
    const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
    const containerRef = useRef(null);

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', handleKeyDown);
        document.body.style.overflow = 'hidden';
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            document.body.style.overflow = '';
        };
    }, [onClose]);

    const handleWheel = (e) => {
        e.preventDefault();
        const delta = e.deltaY * -0.005;
        const newScale = Math.min(Math.max(0.3, scale + delta), 6);
        setScale(newScale);
    };

    const handleMouseDown = (e) => {
        setIsDragging(true);
        setDragStart({
            x: e.clientX - position.x,
            y: e.clientY - position.y
        });
    };

    const handleMouseMove = (e) => {
        if (!isDragging) return;
        setPosition({
            x: e.clientX - dragStart.x,
            y: e.clientY - dragStart.y
        });
    };

    const handleMouseUp = () => setIsDragging(false);

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 backdrop-blur-md">
            <button
                onClick={onClose}
                className="absolute top-5 right-5 z-50 rounded-full border border-white/10 bg-white/10 p-2.5 text-white transition-colors hover:bg-white/20"
            >
                <X className="h-5 w-5" />
            </button>

            <div className="absolute bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-full border border-white/10 bg-white/10 px-5 py-2.5 backdrop-blur-md">
                <button onClick={() => setScale((s) => Math.max(0.3, s - 0.2))} className="p-2 text-gray-300 transition-colors hover:text-white">
                    <ZoomOut className="h-5 w-5" />
                </button>
                <span className="min-w-[3.5rem] text-center text-sm font-bold text-white">{Math.round(scale * 100)}%</span>
                <button onClick={() => setScale((s) => Math.min(6, s + 0.2))} className="p-2 text-gray-300 transition-colors hover:text-white">
                    <ZoomIn className="h-5 w-5" />
                </button>
                <div className="mx-1 h-5 w-px bg-white/20" />
                <button onClick={() => { setScale(1); setPosition({ x: 0, y: 0 }); }} className="px-2 text-xs font-bold uppercase tracking-wider text-gray-300 hover:text-white">
                    Reset
                </button>
            </div>

            <div
                ref={containerRef}
                className="flex h-full w-full cursor-grab items-center justify-center overflow-hidden active:cursor-grabbing"
                onWheel={handleWheel}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
            >
                <img
                    src={src}
                    alt={alt}
                    draggable={false}
                    style={{
                        transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
                        transition: isDragging ? 'none' : 'transform 0.15s ease-out'
                    }}
                    className="max-h-[90vh] max-w-[90vw] select-none rounded-lg object-contain shadow-2xl"
                />
            </div>
        </div>
    );
}

function ValidationBadge({ status }) {
    const config = {
        PASS: { icon: CheckCircle, color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' },
        WARN: { icon: AlertTriangle, color: 'text-amber-400 bg-amber-500/10 border-amber-500/20' },
        FAIL: { icon: XCircle, color: 'text-red-400 bg-red-500/10 border-red-500/20' },
        SKIPPED: { icon: Eye, color: 'text-gray-400 bg-gray-500/10 border-gray-500/20' },
    };
    const c = config[status] || config.SKIPPED;
    const Icon = c.icon;
    return (
        <span className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${c.color}`}>
            <Icon className="h-3 w-3" />
            {status}
        </span>
    );
}

function MetricCard({ label, value, tone = 'text-white' }) {
    return (
        <div className="rounded-xl bg-black/30 p-3 text-center">
            <p className="mb-1 text-[10px] uppercase tracking-wider text-gray-500">{label}</p>
            <p className={`text-lg font-black ${tone}`}>{value}</p>
        </div>
    );
}

export default function KYCDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const [viewerImage, setViewerImage] = useState(null);
    const [adminFeedback, setAdminFeedback] = useState('');
    const [activeImageTab, setActiveImageTab] = useState('selfie');

    const { data: report, isLoading } = useQuery({
        queryKey: ['kyc-report', id],
        queryFn: () => adminApi.getKYCReport(id).then((r) => r.data),
        enabled: !!id,
    });

    const reviewMutation = useMutation({
        mutationFn: ({ approved, feedback }) => adminApi.reviewKYCReport(id, { approved, admin_feedback: feedback }),
        onSuccess: () => {
            queryClient.invalidateQueries(['kyc-report', id]);
            queryClient.invalidateQueries(['kyc-queue']);
            toast.success('KYC review submitted successfully.');
            navigate('/admin/documents');
        },
        onError: (err) => {
            console.error('[KYC Review Error]', err);
            const detail = err?.response?.data?.detail;
            const status = err?.response?.status;
            const message = detail || err?.message || `HTTP ${status || 'unknown'} error`;
            toast.error(`Review failed: ${message}`);
        }
    });

    if (isLoading) {
        return <div className="flex min-h-[50vh] items-center justify-center"><LoadingSpinner size="lg" /></div>;
    }

    if (!report) {
        return (
            <div className="space-y-6">
                <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-gray-400 transition-colors hover:text-white">
                    <ChevronLeft className="h-4 w-4" /> Back to Queue
                </button>
                <EmptyState icon={AlertTriangle} title="Not Found" description="KYC Report not found or access denied." />
            </div>
        );
    }

    const mainImageUrl = activeImageTab === 'selfie' ? report.selfie_url : activeImageTab === 'front' ? report.id_front_url : report.id_back_url;
    const mainImageTitle = activeImageTab === 'selfie' ? 'Selfie / Verification Face' : activeImageTab === 'front' ? 'ID Front' : 'ID Back';
    const isFinalized = report.overall_status === 'APPROVED' || report.overall_status === 'REJECTED';
    const automatedSummaryLabel = report.ai_summary === 'GOOD'
        ? 'Strong OCR/Profile Match'
        : report.ai_summary === 'BAD'
            ? 'Weak OCR/Profile Match'
            : report.ai_summary === 'MODERATE'
                ? 'Partial OCR/Profile Match'
                : 'Pending';
    const validationResults = Array.isArray(report.validation_results) ? report.validation_results : [];
    const statusWeight = { FAIL: 0, WARN: 1, SKIPPED: 2, PASS: 3 };
    const orderedChecks = [...validationResults].sort((a, b) => {
        const diff = (statusWeight[a.status] ?? 99) - (statusWeight[b.status] ?? 99);
        if (diff !== 0) return diff;
        return (a.field || '').localeCompare(b.field || '');
    });
    const failCount = validationResults.filter((v) => v.status === 'FAIL').length;
    const warnCount = validationResults.filter((v) => v.status === 'WARN').length;
    const passCount = validationResults.filter((v) => v.status === 'PASS').length;
    const skippedCount = validationResults.filter((v) => v.status === 'SKIPPED').length;
    const pageSubtitle = isFinalized
        ? 'Final admin decision shown first. Automated checks below are supporting signals only.'
        : 'Review the documents first, then use the automated checks as supporting evidence.';

    return (
        <div className="space-y-6 pb-20">
            {viewerImage && (
                <ImageViewer
                    src={viewerImage.src}
                    alt={viewerImage.alt}
                    onClose={() => setViewerImage(null)}
                />
            )}

            <ScrollReveal once={false} delay={0.05} distance={20}>
                <div className="mb-2 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                    <button
                        onClick={() => navigate('/admin/documents')}
                        className="flex items-center gap-2 text-sm font-semibold text-indigo-400 transition-colors hover:text-indigo-300"
                    >
                        <ArrowLeft className="h-4 w-4" /> Back to Verification Queue
                    </button>
                    <div className="flex items-center gap-3">
                        <span className={`rounded-full border px-3 py-1 text-xs font-black uppercase tracking-widest ${
                            report.overall_status === 'APPROVED' ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400' :
                            report.overall_status === 'REJECTED' ? 'border-red-500/20 bg-red-500/10 text-red-400' :
                            'border-amber-500/20 bg-amber-500/10 text-amber-400'
                        }`}>
                            {report.overall_status?.replace(/_/g, ' ') || 'UNKNOWN'}
                        </span>
                        {report.risk_level && (
                            <span className={`rounded-full border px-3 py-1 text-xs font-black uppercase tracking-widest ${
                                report.risk_level === 'LOW' ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400' :
                                report.risk_level === 'MEDIUM' ? 'border-amber-500/20 bg-amber-500/10 text-amber-400' :
                                'border-red-500/20 bg-red-500/10 text-red-400'
                            }`}>
                                {report.risk_level} RISK
                            </span>
                        )}
                    </div>
                </div>
                <PageHeader title={`Review: ${report.user_full_name}`} subtitle={pageSubtitle} />
            </ScrollReveal>

            {isFinalized && (
                <ScrollReveal once={false} delay={0.08} distance={20}>
                    <div className={`rounded-2xl border p-5 ${
                        report.overall_status === 'APPROVED'
                            ? 'border-emerald-500/20 bg-emerald-950/10'
                            : 'border-red-500/20 bg-red-950/10'
                    }`}>
                        <div className="flex items-start gap-3">
                            {report.overall_status === 'APPROVED' ? (
                                <ShieldCheck className="mt-0.5 h-6 w-6 shrink-0 text-emerald-400" />
                            ) : (
                                <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-red-400" />
                            )}
                            <div className="min-w-0">
                                <h2 className={`text-base font-bold ${
                                    report.overall_status === 'APPROVED' ? 'text-emerald-400' : 'text-red-400'
                                }`}>
                                    {report.overall_status === 'APPROVED' ? 'Final Decision: Approved' : 'Final Decision: Rejected'}
                                </h2>
                                <p className="mt-1 text-sm text-gray-300">
                                    This is the platform outcome. The automated section below is reference data only.
                                </p>
                                {report.admin_feedback && (
                                    <div className="mt-3 rounded-xl border border-white/5 bg-black/20 px-4 py-3">
                                        <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">Admin Reason</p>
                                        <p className="mt-1 text-sm text-gray-200">{report.admin_feedback}</p>
                                    </div>
                                )}
                                {report.reviewed_at && (
                                    <p className="mt-3 text-xs text-gray-500">
                                        Reviewed on {new Date(report.reviewed_at).toLocaleString()}
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>
                </ScrollReveal>
            )}

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
                <div className="space-y-4 xl:col-span-5">
                    <ScrollReveal once={false} delay={0.1} distance={20}>
                        <div className="rounded-2xl border border-white/5 bg-[#111214] p-5">
                            <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-white">
                                <ScanFace className="h-5 w-5 text-indigo-400" /> Identity Documents
                            </h2>

                            <div
                                className="group relative mb-4 aspect-[4/3] cursor-pointer overflow-hidden rounded-xl border border-white/5 bg-black"
                                onClick={() => mainImageUrl && setViewerImage({ src: `${BASE_URL}${mainImageUrl}`, alt: mainImageTitle })}
                            >
                                {mainImageUrl ? (
                                    <>
                                        <img
                                            src={`${BASE_URL}${mainImageUrl}`}
                                            alt={mainImageTitle}
                                            className="h-full w-full object-cover opacity-80 transition-opacity group-hover:opacity-100"
                                            onError={(e) => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'flex'; }}
                                        />
                                        <div className="absolute inset-0 hidden items-center justify-center bg-black/40 transition-opacity group-hover:flex">
                                            <Maximize2 className="h-10 w-10 text-white drop-shadow-lg" />
                                        </div>
                                        <div className="absolute bottom-3 left-3 rounded-lg border border-white/10 bg-black/60 px-3 py-1 text-xs font-semibold text-white backdrop-blur-sm">
                                            {mainImageTitle}
                                        </div>
                                    </>
                                ) : (
                                    <div className="flex h-full w-full items-center justify-center text-sm text-gray-600">
                                        No image available
                                    </div>
                                )}
                            </div>

                            <div className="grid grid-cols-3 gap-3">
                                <button
                                    onClick={() => setActiveImageTab('selfie')}
                                    className={`relative aspect-square overflow-hidden rounded-lg border-2 transition-all ${activeImageTab === 'selfie' ? 'border-indigo-500' : 'border-white/5 hover:border-white/20'}`}
                                >
                                    {report.selfie_url ? (
                                        <img src={`${BASE_URL}${report.selfie_url}`} alt="Selfie" className="h-full w-full object-cover" />
                                    ) : (
                                        <div className="flex h-full w-full items-center justify-center bg-[#0b0d14] text-xs text-gray-600">Selfie</div>
                                    )}
                                    <div className="absolute inset-x-0 bottom-0 bg-black/60 py-1 text-center text-[10px] font-medium text-white">Selfie</div>
                                </button>
                                <button
                                    onClick={() => setActiveImageTab('front')}
                                    className={`relative aspect-square overflow-hidden rounded-lg border-2 transition-all ${activeImageTab === 'front' ? 'border-indigo-500' : 'border-white/5 hover:border-white/20'}`}
                                >
                                    {report.id_front_url ? (
                                        <img src={`${BASE_URL}${report.id_front_url}`} alt="Front" className="h-full w-full object-cover" />
                                    ) : (
                                        <div className="flex h-full w-full items-center justify-center bg-[#0b0d14] text-xs text-gray-600">Front</div>
                                    )}
                                    <div className="absolute inset-x-0 bottom-0 bg-black/60 py-1 text-center text-[10px] font-medium text-white">Front ID</div>
                                </button>
                                <button
                                    onClick={() => setActiveImageTab('back')}
                                    className={`relative aspect-square overflow-hidden rounded-lg border-2 transition-all ${activeImageTab === 'back' ? 'border-indigo-500' : 'border-white/5 hover:border-white/20'}`}
                                >
                                    {report.id_back_url ? (
                                        <img src={`${BASE_URL}${report.id_back_url}`} alt="Back" className="h-full w-full object-cover" />
                                    ) : (
                                        <div className="flex h-full w-full items-center justify-center bg-[#0b0d14] text-xs text-gray-600">Back</div>
                                    )}
                                    <div className="absolute inset-x-0 bottom-0 bg-black/60 py-1 text-center text-[10px] font-medium text-white">Back ID</div>
                                </button>
                            </div>

                            <p className="mt-3 text-center text-xs text-gray-500">
                                Click any image to open full-screen preview with zoom controls
                            </p>
                        </div>
                    </ScrollReveal>
                </div>

                <div className="space-y-4 xl:col-span-7">
                    <ScrollReveal once={false} delay={0.12} distance={20}>
                        <div className="rounded-2xl border border-white/5 bg-[#111214] p-5">
                            <h3 className="mb-4 flex items-center gap-2 text-xs font-black uppercase tracking-widest text-gray-500">
                                <User className="h-4 w-4 text-indigo-400" /> Applicant Information
                            </h3>
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.02] p-3">
                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-indigo-500/20 bg-indigo-500/10">
                                        <User className="h-5 w-5 text-indigo-400" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-bold text-white">{report.user_full_name || 'N/A'}</p>
                                        <p className="text-xs text-gray-500">Full Name</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.02] p-3">
                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-indigo-500/20 bg-indigo-500/10">
                                        <Mail className="h-5 w-5 text-indigo-400" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-bold text-white">{report.user_email || 'N/A'}</p>
                                        <p className="text-xs text-gray-500">Email Address</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.02] p-3">
                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-indigo-500/20 bg-indigo-500/10">
                                        <Calendar className="h-5 w-5 text-indigo-400" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-bold text-white">{new Date(report.submitted_at).toLocaleString()}</p>
                                        <p className="text-xs text-gray-500">Submission Date</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.02] p-3">
                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-indigo-500/20 bg-indigo-500/10">
                                        <Fingerprint className="h-5 w-5 text-indigo-400" />
                                    </div>
                                    <div>
                                        <p className="font-mono text-xs font-bold text-white">{report.report_id}</p>
                                        <p className="text-xs text-gray-500">Report ID</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </ScrollReveal>

                    <ScrollReveal once={false} delay={0.14} distance={20}>
                        <div className={`rounded-2xl border p-5 ${
                            report.risk_level === 'LOW' ? 'border-emerald-500/20 bg-emerald-950/20' :
                            report.risk_level === 'MEDIUM' ? 'border-amber-500/20 bg-amber-950/20' :
                            'border-red-500/20 bg-red-950/20'
                        }`}>
                            <div className="mb-4 flex items-start justify-between gap-3">
                                <div>
                                    <h3 className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-gray-400">
                                        <BrainCircuit className="h-4 w-4 text-indigo-400" /> Automated Review Signals
                                    </h3>
                                    <p className="mt-2 text-xs text-gray-500">
                                        OCR, face comparison, and profile matching output. Helpful context, but not the final decision.
                                    </p>
                                </div>
                                {report.ai_summary && (
                                    <span className={`shrink-0 rounded-md border px-2.5 py-1 text-xs font-bold ${
                                        report.ai_summary === 'GOOD' ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400' :
                                        report.ai_summary === 'BAD' ? 'border-red-500/20 bg-red-500/10 text-red-400' :
                                        'border-amber-500/20 bg-amber-500/10 text-amber-400'
                                    }`}>
                                        {automatedSummaryLabel}
                                    </span>
                                )}
                            </div>

                            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                                <MetricCard
                                    label="Automation Risk"
                                    value={report.risk_level || '-'}
                                    tone={report.risk_level === 'LOW' ? 'text-emerald-400' : report.risk_level === 'MEDIUM' ? 'text-amber-400' : 'text-red-400'}
                                />
                                <MetricCard label="Automation Score" value={`${report.verification_rating?.toFixed(1) || '?'} / 10`} />
                                <MetricCard
                                    label="Face Match"
                                    value={`${report.face_match_confidence?.toFixed(1) || '0.0'}%`}
                                    tone={report.face_match_confidence >= 85 ? 'text-emerald-400' : 'text-red-400'}
                                />
                                <MetricCard label="OCR Confidence" value={`${report.ai_confidence_score?.toFixed(1) || '0.0'}%`} />
                            </div>

                            <div className="mt-4">
                                <div className="mb-1.5 flex items-center justify-between text-xs text-gray-400">
                                    <span>Automation Score</span>
                                    <span>{report.verification_rating?.toFixed(1) || '0.0'}/10</span>
                                </div>
                                <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/40">
                                    <div
                                        className={`h-full rounded-full transition-all duration-1000 ${
                                            (report.verification_rating || 0) >= 8 ? 'bg-emerald-400' :
                                            (report.verification_rating || 0) >= 5 ? 'bg-amber-400' : 'bg-red-400'
                                        }`}
                                        style={{ width: `${((report.verification_rating || 0) / 10) * 100}%` }}
                                    />
                                </div>
                            </div>

                            <div className="mt-4 space-y-2">
                                <div className="flex items-center gap-2">
                                    <span className="text-xs text-gray-400">OCR/Profile Match:</span>
                                    <span className="text-xs font-semibold text-gray-200">{automatedSummaryLabel}</span>
                                </div>
                                {report.ai_notes && (
                                    <p className="rounded-lg border border-white/5 bg-black/20 p-3 text-xs text-gray-300">
                                        {report.ai_notes}
                                    </p>
                                )}
                            </div>
                        </div>
                    </ScrollReveal>

                    <ScrollReveal once={false} delay={0.18} distance={20}>
                        <div className="rounded-2xl border border-white/5 bg-[#111214] p-5">
                            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                <div>
                                    <h2 className="flex items-center gap-2 text-base font-bold text-white">
                                        <Shield className="h-5 w-5 text-indigo-400" /> Validation Checks
                                    </h2>
                                    <p className="mt-2 text-xs text-gray-500">
                                        Failed and warning checks are shown first so the problem is visible immediately.
                                    </p>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    <span className="rounded-md border border-red-500/20 bg-red-500/10 px-2 py-1 text-xs font-bold text-red-400">Fails: {failCount}</span>
                                    <span className="rounded-md border border-amber-500/20 bg-amber-500/10 px-2 py-1 text-xs font-bold text-amber-400">Warnings: {warnCount}</span>
                                    <span className="rounded-md border border-emerald-500/20 bg-emerald-500/10 px-2 py-1 text-xs font-bold text-emerald-400">Passes: {passCount}</span>
                                    {skippedCount > 0 && (
                                        <span className="rounded-md border border-gray-500/20 bg-gray-500/10 px-2 py-1 text-xs font-bold text-gray-300">Skipped: {skippedCount}</span>
                                    )}
                                </div>
                            </div>

                            {orderedChecks.length > 0 ? (
                                <div className="space-y-2">
                                    {orderedChecks.map((vr, i) => (
                                        <div key={i} className={`flex items-start gap-3 rounded-xl border p-3 ${
                                            vr.status === 'PASS' ? 'border-emerald-500/10 bg-emerald-950/20' :
                                            vr.status === 'WARN' ? 'border-amber-500/10 bg-amber-950/20' :
                                            vr.status === 'SKIPPED' ? 'border-white/5 bg-slate-900/60' :
                                            'border-red-500/10 bg-red-950/20'
                                        }`}>
                                            <div className="mt-0.5 shrink-0">
                                                {vr.status === 'PASS' ? <CheckCircle className="h-4 w-4 text-emerald-400" /> :
                                                    vr.status === 'WARN' ? <AlertTriangle className="h-4 w-4 text-amber-400" /> :
                                                    vr.status === 'SKIPPED' ? <Eye className="h-4 w-4 text-gray-400" /> :
                                                    <XCircle className="h-4 w-4 text-red-400" />}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <p className="text-sm font-bold text-white">{(vr.field || 'Unknown').replace(/_/g, ' ')}</p>
                                                    <ValidationBadge status={vr.status} />
                                                </div>
                                                {(vr.user_value || vr.ocr_value) && (
                                                    <div className="mt-1.5 grid grid-cols-2 gap-2 text-xs">
                                                        {vr.user_value && (
                                                            <div className="rounded-lg border border-white/5 bg-white/[0.03] p-2">
                                                                <span className="mb-0.5 block text-gray-500">User Value</span>
                                                                <span className="font-medium text-gray-300">{String(vr.user_value)}</span>
                                                            </div>
                                                        )}
                                                        {vr.ocr_value && (
                                                            <div className="rounded-lg border border-white/5 bg-white/[0.03] p-2">
                                                                <span className="mb-0.5 block text-gray-500">Extracted Value</span>
                                                                <span className="font-medium text-gray-300">{String(vr.ocr_value)}</span>
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                                {vr.note && (
                                                    <p className="mt-1.5 text-xs text-gray-400">{vr.note}</p>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-sm italic text-gray-500">No validation checks recorded.</p>
                            )}
                        </div>
                    </ScrollReveal>

                    {report.detailed_reasoning && (
                        <ScrollReveal once={false} delay={0.2} distance={20}>
                            <div className="rounded-2xl border border-white/5 bg-[#111214] p-5">
                                <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-white">
                                    <Bot className="h-5 w-5 text-indigo-400" /> Raw Automation Notes
                                </h2>
                                <div className="custom-scrollbar max-h-96 overflow-y-auto whitespace-pre-wrap rounded-xl border border-white/5 bg-black/30 p-4 font-mono text-xs leading-relaxed text-gray-300">
                                    {report.detailed_reasoning}
                                </div>
                            </div>
                        </ScrollReveal>
                    )}

                    {report.ocr_extracted_data && (
                        <ScrollReveal once={false} delay={0.22} distance={20}>
                            <div className="rounded-2xl border border-white/5 bg-[#111214] p-5">
                                <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-white">
                                    <FileText className="h-5 w-5 text-indigo-400" /> OCR Extracted Fields
                                </h2>
                                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                                    {Object.entries(report.ocr_extracted_data).map(([key, val]) => (
                                        val && (
                                            <div key={key} className="rounded-xl border border-white/5 bg-white/[0.02] p-3">
                                                <p className="mb-1 text-[10px] font-black uppercase tracking-wider text-gray-500">{key.replace(/_/g, ' ')}</p>
                                                <p className="truncate text-sm font-semibold text-gray-200">{String(val)}</p>
                                            </div>
                                        )
                                    ))}
                                </div>
                            </div>
                        </ScrollReveal>
                    )}

                    {report.overall_status === 'PENDING_ADMIN_REVIEW' && (
                        <ScrollReveal once={false} delay={0.24} distance={20}>
                            <div className="rounded-2xl border border-indigo-500/20 bg-indigo-950/10 p-5">
                                <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-white">
                                    <ShieldCheck className="h-5 w-5 text-indigo-400" /> Manual Decision
                                </h2>
                                <div className="space-y-4">
                                    <div>
                                        <label className="mb-2 block text-sm font-bold text-gray-300">
                                            Admin Feedback / Rejection Reason
                                        </label>
                                        <textarea
                                            value={adminFeedback}
                                            onChange={(e) => setAdminFeedback(e.target.value)}
                                            rows={3}
                                            placeholder="Explain the final decision clearly. This will be shown to the user if rejected."
                                            className="w-full resize-none rounded-xl border border-white/10 bg-[#0b0d14] px-4 py-3 text-sm text-white transition-colors placeholder:text-gray-600 focus:border-indigo-500 focus:outline-none"
                                        />
                                    </div>
                                    <div className="flex gap-3 pt-2">
                                        <button
                                            onClick={() => reviewMutation.mutate({ approved: true, feedback: adminFeedback || 'Identity verified manually.' })}
                                            disabled={reviewMutation.isPending}
                                            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 font-bold text-white transition-all hover:bg-emerald-500 disabled:opacity-50"
                                        >
                                            {reviewMutation.isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Check className="h-5 w-5" />}
                                            Approve Identity
                                        </button>
                                        <button
                                            onClick={() => {
                                                if (!adminFeedback.trim()) {
                                                    toast.warning('Please provide a reason for rejection.');
                                                    return;
                                                }
                                                reviewMutation.mutate({ approved: false, feedback: adminFeedback });
                                            }}
                                            disabled={reviewMutation.isPending}
                                            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 py-3 font-bold text-white transition-all hover:bg-red-500 disabled:opacity-50"
                                        >
                                            {reviewMutation.isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : <X className="h-5 w-5" />}
                                            Reject Identity
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </ScrollReveal>
                    )}
                </div>
            </div>
        </div>
    );
}
