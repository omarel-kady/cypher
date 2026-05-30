import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '../../api';
import api from '../../api/axios';
import { LoadingSpinner } from '../../components/common.jsx';
import {
    X, Check, Loader2, ShieldCheck, ShieldAlert, ArrowLeft,
    Maximize2, ZoomIn, ZoomOut, BrainCircuit, User
} from 'lucide-react';
import { toast } from 'react-toastify';

function ImageViewer({ src, alt, onClose }) {
    const [scale, setScale] = useState(1);
    const [isDragging, setIsDragging] = useState(false);
    const [position, setPosition] = useState({ x: 0, y: 0 });
    const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [onClose]);

    const handleMouseDown = (e) => {
        setIsDragging(true);
        setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y });
    };

    const handleMouseMove = (e) => {
        if (!isDragging) return;
        setPosition({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
    };

    const handleMouseUp = () => setIsDragging(false);

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/98 backdrop-blur-xl">
            <button onClick={onClose} className="absolute top-6 right-6 z-[110] rounded-full bg-white/10 p-3 text-white transition-all hover:bg-white/20 hover:scale-110">
                <X className="h-6 w-6" />
            </button>
            <div className="absolute bottom-10 left-1/2 z-[110] flex -translate-x-1/2 items-center gap-4 rounded-full bg-white/10 px-6 py-3 backdrop-blur-md border border-white/10">
                <button onClick={() => setScale(s => Math.max(0.3, s - 0.2))} className="p-1 hover:text-white text-gray-400"><ZoomOut size={20}/></button>
                <span className="min-w-[3rem] text-center font-bold text-white text-sm">{Math.round(scale * 100)}%</span>
                <button onClick={() => setScale(s => Math.min(5, s + 0.2))} className="p-1 hover:text-white text-gray-400"><ZoomIn size={20}/></button>
            </div>
            <div 
                className="h-full w-full flex items-center justify-center overflow-hidden cursor-grab active:cursor-grabbing"
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
            >
                <img
                    src={src}
                    alt={alt}
                    draggable={false}
                    style={{ transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`, transition: isDragging ? 'none' : 'transform 0.1s ease-out' }}
                    className="max-h-[90vh] max-w-[90vw] object-contain shadow-2xl rounded-sm"
                />
            </div>
        </div>
    );
}

function KYCImageCard({ image, onOpen }) {
    const [objectUrl, setObjectUrl] = useState(null);
    const [loadError, setLoadError] = useState(false);

    useEffect(() => {
        let active = true;
        let nextObjectUrl = null;

        if (!image.url) return undefined;

        api.get(image.url, { responseType: 'blob' })
            .then((response) => {
                if (!active) return;
                nextObjectUrl = URL.createObjectURL(response.data);
                setObjectUrl(nextObjectUrl);
            })
            .catch(() => {
                if (active) setLoadError(true);
            });

        return () => {
            active = false;
            if (nextObjectUrl) URL.revokeObjectURL(nextObjectUrl);
        };
    }, [image.url]);

    const canOpen = Boolean(objectUrl);

    return (
        <div
            onClick={() => canOpen && onOpen({ src: objectUrl, alt: image.label })}
            className={`relative group aspect-[16/9] bg-black rounded-xl border border-white/5 overflow-hidden transition-all shadow-lg ${
                canOpen ? 'cursor-pointer hover:border-indigo-500/50' : 'cursor-default'
            }`}
        >
            {objectUrl ? (
                <img src={objectUrl} className="h-full w-full object-cover opacity-60 group-hover:opacity-100 transition-opacity" alt={image.label}/>
            ) : (
                <div className="h-full w-full flex items-center justify-center text-[10px] text-gray-700 uppercase italic">
                    {loadError ? `Unable to load ${image.label}` : image.url ? `Loading ${image.label}` : `Missing ${image.label}`}
                </div>
            )}
            <div className="absolute top-2 left-2 bg-black/60 px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-widest text-white backdrop-blur-sm border border-white/10">
                {image.label}
            </div>
        </div>
    );
}

export default function KYCDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const [viewerImage, setViewerImage] = useState(null);
    const [adminFeedback, setAdminFeedback] = useState('');

    const { data: report, isLoading } = useQuery({
        queryKey: ['kyc-report', id],
        queryFn: () => adminApi.getKYCReport(id).then((r) => r.data),
        enabled: !!id,
        refetchInterval: (query) => {
            const status = query.state.data?.overall_status;
            return status === 'PROCESSING' ? 3000 : false;
        }
    });

    const retriggerMutation = useMutation({
        mutationFn: (engine) => adminApi.retriggerKYCAnalysis(id, engine),
        onSuccess: () => {
            queryClient.invalidateQueries(['kyc-report', id]);
            toast.success('AI analysis retriggered. Please wait a few moments.');
        },
        onError: (err) => toast.error(`Retrigger failed: ${err.message}`)
    });

    const reviewMutation = useMutation({
        mutationFn: ({ approved, feedback }) => adminApi.reviewKYCReport(id, { approved, admin_feedback: feedback }),
        onSuccess: () => {
            queryClient.invalidateQueries(['kyc-report', id]);
            queryClient.invalidateQueries(['kyc-queue']);
            toast.success('KYC review submitted successfully.');
            navigate('/admin/documents');
        },
        onError: (err) => toast.error(`Review failed: ${err.message}`)
    });

    if (isLoading) return <div className="flex h-96 items-center justify-center"><LoadingSpinner size="lg" /></div>;
    if (!report) return <div className="p-10 text-center text-white">Report not found</div>;

    const isFinalized = report.overall_status === 'APPROVED' || report.overall_status === 'REJECTED';
    const validationResults = report.validation_results || [];

    return (
        <div className="flex h-[calc(100vh-140px)] flex-col bg-[#0a0b0d] text-gray-300 font-sans overflow-hidden rounded-2xl border border-white/5 shadow-2xl">
            {viewerImage && <ImageViewer src={viewerImage.src} alt={viewerImage.alt} onClose={() => setViewerImage(null)} />}

            {/* Sub-Header / Breadcrumb Area */}
            <div className="flex shrink-0 items-center justify-between border-b border-white/5 bg-[#0d0e12] px-6 py-4">
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => navigate('/admin/documents')}
                        className="flex items-center gap-2 rounded-xl bg-white/5 px-4 py-2 text-sm font-medium text-gray-300 transition-all hover:bg-white/10"
                    >
                        <ArrowLeft size={16} /> Back to Queue
                    </button>
                    <button
                        onClick={() => retriggerMutation.mutate('local')}
                        disabled={retriggerMutation.isPending || report.overall_status === 'PROCESSING'}
                        className="flex items-center gap-2 rounded-xl bg-indigo-500/10 border border-indigo-500/20 px-4 py-2 text-sm font-medium text-indigo-400 transition-all hover:bg-indigo-500/20 disabled:opacity-50"
                    >
                        {retriggerMutation.isPending || report.overall_status === 'PROCESSING' ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                            <BrainCircuit size={16} />
                        )}
                        Retrigger Local OCR
                    </button>
                    <button
                        onClick={() => retriggerMutation.mutate('nvidia')}
                        disabled={retriggerMutation.isPending || report.overall_status === 'PROCESSING'}
                        className="flex items-center gap-2 rounded-xl bg-amber-500/10 border border-amber-500/20 px-4 py-2 text-sm font-medium text-amber-400 transition-all hover:bg-amber-500/20 disabled:opacity-50"
                    >
                        {retriggerMutation.isPending || report.overall_status === 'PROCESSING' ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                            <BrainCircuit size={16} />
                        )}
                        Retrigger with NVIDIA NIM
                    </button>
                    <div className="h-4 w-px bg-white/10" />
                    <div>
                        <h1 className="text-sm font-bold text-white leading-none">{report.user_full_name}</h1>
                        <p className="mt-1 text-[10px] uppercase tracking-widest text-gray-500 font-black">Verification Case</p>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <div className={`rounded-full px-4 py-1.5 text-xs font-black tracking-widest uppercase border-2 ${
                        report.ai_summary === 'ACCEPTED' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/40 shadow-[0_0_15px_rgba(16,185,129,0.1)]' :
                        report.ai_summary === 'REJECTED' ? 'bg-red-500/10 text-red-400 border-red-500/40 shadow-[0_0_15px_rgba(239,68,68,0.1)]' : 
                        'bg-amber-500/10 text-amber-400 border-amber-500/40'
                    }`}>
                        {report.ai_summary || report.overall_status}
                    </div>
                    <div className={`rounded-full px-3 py-1 text-[10px] font-black tracking-tighter uppercase ${
                        report.risk_level === 'LOW' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                        report.risk_level === 'MEDIUM' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                        'bg-red-500/10 text-red-400 border border-red-500/20'
                    }`}>
                        {report.risk_level} Risk
                    </div>
                </div>
            </div>

            {/* Main Dashboard Content */}
            <div className="flex flex-1 min-h-0 overflow-hidden">
                {/* Left: Comparison Table & Summary */}
                <div className="flex-1 overflow-y-auto p-6 bg-[#0a0b0d] custom-scrollbar flex flex-col gap-6">
                    {/* Stats summary */}
                    <div className="grid grid-cols-2 gap-4 shrink-0">
                        <div className="bg-[#0d0e12] border border-white/5 rounded-xl p-4 flex items-center justify-between">
                            <span className="text-[10px] font-black uppercase text-gray-500">Field Matches</span>
                            <div className="flex items-center gap-3">
                                <div className="flex flex-col items-end">
                                    <span className="text-emerald-400 font-black text-lg leading-none">
                                        {validationResults.filter(v => v.status === 'PASS').length}
                                    </span>
                                    <span className="text-[8px] text-gray-600 uppercase font-bold">YES</span>
                                </div>
                                <div className="h-6 w-px bg-white/10" />
                                <div className="flex flex-col items-end">
                                    <span className="text-red-400 font-black text-lg leading-none">
                                        {validationResults.filter(v => v.status === 'FAIL').length}
                                    </span>
                                    <span className="text-[8px] text-gray-600 uppercase font-bold">NO</span>
                                </div>
                            </div>
                        </div>
                        <div className="bg-[#0d0e12] border border-white/5 rounded-xl p-4 flex items-center justify-between">
                            <span className="text-[10px] font-black uppercase text-gray-500">Overall Assessment</span>
                            <span className={`font-black text-xs tracking-widest ${
                                report.ai_summary === 'ACCEPTED' ? 'text-emerald-400' :
                                report.ai_summary === 'SUSPICIOUS' ? 'text-amber-400' : 'text-red-400'
                            }`}>
                                {report.ai_summary === 'ACCEPTED' ? '✓ SYSTEM ACCEPTED' :
                                 report.ai_summary === 'SUSPICIOUS' ? '⚠ SYSTEM SUSPICIOUS' : '✕ SYSTEM REJECTED'}
                            </span>
                        </div>
                    </div>

                    {/* Table */}
                    <div className="rounded-xl border border-white/5 bg-[#0d0e12] overflow-hidden shadow-sm shrink-0">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-white/5 bg-white/[0.02]">
                                    <th className="px-4 py-3 text-[10px] font-black uppercase tracking-wider text-gray-500">Field</th>
                                    <th className="px-4 py-3 text-[10px] font-black uppercase tracking-wider text-gray-500">User Entered</th>
                                    <th className="px-4 py-3 text-[10px] font-black uppercase tracking-wider text-gray-500">
                                        ID Extracted
                                        <span className={`ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-[8px] font-extrabold uppercase tracking-widest ${
                                            (report.ocr_extracted_data?.ocr_engine_used || 'navida') === 'ocr'
                                                ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                                                : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                        }`}>
                                            {(report.ocr_extracted_data?.ocr_engine_used || 'navida') === 'ocr' ? 'ocr' : 'navida'}
                                        </span>
                                    </th>
                                    <th className="px-4 py-3 text-center text-[10px] font-black uppercase tracking-wider text-gray-500">Match</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                                {validationResults.length > 0 ? (
                                    validationResults.map((v, i) => {
                                        const isIdNumber = v.field?.toLowerCase().includes('id number') || v.field?.toLowerCase().includes('id_number') || v.field?.toLowerCase().includes('national id');
                                        const isFacialMatch = v.field?.toLowerCase().includes('facial match');

                                        // Parse facial score from strings like "72.5%" → 72.5
                                        const parseFacialScore = (val) => {
                                            if (!val) return null;
                                            const num = parseFloat(String(val).replace('%', ''));
                                            return isNaN(num) ? null : num;
                                        };
                                        
                                        const renderValue = (val, isFacial = false) => {
                                            if (!val) return <span className="text-gray-700 italic">No data</span>;
                                            if (isFacial) {
                                                const score = parseFacialScore(val);
                                                if (score !== null) {
                                                    const color = score >= 70 ? 'emerald' : score >= 40 ? 'amber' : 'red';
                                                    const colorMap = {
                                                        emerald: { text: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30', bar: 'bg-emerald-500' },
                                                        amber:   { text: 'text-amber-400',   bg: 'bg-amber-500/10',   border: 'border-amber-500/30',   bar: 'bg-amber-500'   },
                                                        red:     { text: 'text-red-400',      bg: 'bg-red-500/10',      border: 'border-red-500/30',      bar: 'bg-red-500'     },
                                                    };
                                                    const c = colorMap[color];
                                                    return (
                                                        <div className={`inline-flex flex-col gap-1 px-3 py-1.5 rounded-lg border ${c.bg} ${c.border}`}>
                                                            <span className={`text-base font-black leading-none tabular-nums ${c.text}`}>
                                                                {score.toFixed(1)}%
                                                            </span>
                                                            <div className="w-20 h-1.5 bg-white/10 rounded-full overflow-hidden">
                                                                <div
                                                                    className={`h-full rounded-full transition-all ${c.bar}`}
                                                                    style={{ width: `${Math.min(score, 100)}%` }}
                                                                />
                                                            </div>
                                                        </div>
                                                    );
                                                }
                                            }
                                            const strVal = (typeof val === 'string' || typeof val === 'number') ? String(val) : '';
                                            if (isIdNumber && strVal.length === 14) {
                                                return (
                                                    <span className="font-mono text-sm tracking-[0.2em] bg-white/[0.03] border border-white/10 px-3 py-1.5 rounded-lg text-indigo-400 font-bold shadow-inner inline-block">
                                                        {strVal}
                                                    </span>
                                                );
                                            }
                                            return val;
                                        };

                                        return (
                                            <tr key={i} className="hover:bg-white/[0.01] transition-colors group">
                                                <td className="px-4 py-3 text-xs font-bold text-gray-400 uppercase tracking-tight">{v.field?.replace(/_/g, ' ')}</td>
                                                <td className="px-4 py-3 text-sm font-medium text-gray-300">
                                                    {renderValue(v.user_value)}
                                                </td>
                                                <td className="px-4 py-3 text-sm font-medium text-gray-300">
                                                    {renderValue(v.ocr_value, isFacialMatch)}
                                                </td>
                                                <td className="px-4 py-3 text-center">
                                                    {v.status === 'PASS' ? (
                                                        <div className="flex items-center justify-center gap-1.5">
                                                            <Check className="text-emerald-500" size={14} />
                                                            <span className="text-[10px] font-black text-emerald-500 uppercase">YES</span>
                                                        </div>
                                                    ) : v.status === 'FAIL' ? (
                                                        <div className="flex items-center justify-center gap-1.5">
                                                            <X className="text-red-500" size={14} />
                                                            <span className="text-[10px] font-black text-red-500 uppercase">NO</span>
                                                        </div>
                                                    ) : (
                                                        <div className="flex items-center justify-center gap-1.5">
                                                            <span className="text-amber-500 text-lg">!</span>
                                                            <span className="text-[10px] font-black text-amber-500 uppercase">?</span>
                                                        </div>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })
                                ) : (
                                    <tr>
                                        <td colSpan="4" className="px-4 py-10 text-center text-xs text-gray-600 italic">No automated validation data available for this report.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* AI Summary and Actions */}
                    <div className="space-y-6 shrink-0 mt-auto pt-6 border-t border-white/5">
                        <div className="space-y-3">
                            <h3 className="text-[10px] font-black uppercase tracking-widest text-gray-500 flex items-center gap-2 pl-1">
                                <BrainCircuit size={12} className="text-indigo-400"/> AI Assessment Notes
                            </h3>
                            <div className="bg-[#0d0e12] border border-white/5 rounded-xl p-5 font-mono text-[11px] leading-relaxed text-gray-400 max-h-40 overflow-y-auto custom-scrollbar shadow-sm">
                                {report.ai_notes || report.detailed_reasoning || "No assessment notes available."}
                            </div>
                        </div>

                        {/* Actions */}
                        <div className="bg-white/[0.01] rounded-xl border border-white/5 p-5">
                            {!isFinalized ? (
                                <div className="space-y-4">
                                    <textarea
                                        value={adminFeedback}
                                        onChange={(e) => setAdminFeedback(e.target.value)}
                                        placeholder="Rejection reason (required for reject)..."
                                        className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-xs text-white focus:border-indigo-500 focus:outline-none min-h-[60px] transition-colors placeholder:text-gray-600"
                                    />
                                    <div className="grid grid-cols-2 gap-3">
                                        <button
                                            onClick={() => reviewMutation.mutate({ approved: true, feedback: 'Identity verified manually.' })}
                                            disabled={reviewMutation.isPending}
                                            className="flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-[10px] uppercase tracking-widest py-3 rounded-xl transition-all disabled:opacity-50 shadow-lg shadow-emerald-900/10"
                                        >
                                            {reviewMutation.isPending ? <Loader2 size={16} className="animate-spin"/> : <Check size={16}/>}
                                            Approve
                                        </button>
                                        <button
                                            onClick={() => {
                                                if (!adminFeedback.trim()) return toast.warning('Please provide a reason for rejection.');
                                                reviewMutation.mutate({ approved: false, feedback: adminFeedback });
                                            }}
                                            disabled={reviewMutation.isPending}
                                            className="flex items-center justify-center gap-2 bg-red-600 hover:bg-red-500 text-white font-black text-[10px] uppercase tracking-widest py-3 rounded-xl transition-all disabled:opacity-50 shadow-lg shadow-red-900/10"
                                        >
                                            {reviewMutation.isPending ? <Loader2 size={16} className="animate-spin"/> : <X size={16}/>}
                                            Reject
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div className={`p-4 rounded-xl border flex items-center gap-3 ${
                                    report.overall_status === 'APPROVED' ? 'border-emerald-500/20 bg-emerald-500/5 text-emerald-400' : 'border-red-500/20 bg-red-500/5 text-red-400'
                                }`}>
                                    {report.overall_status === 'APPROVED' ? <ShieldCheck size={20}/> : <ShieldAlert size={20}/>}
                                    <div className="text-xs font-black uppercase tracking-widest">Case {report.overall_status}</div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Right Side: Visuals ONLY */}
                <div className="w-[450px] shrink-0 border-l border-white/5 bg-[#0d0e12] flex flex-col overflow-hidden">
                    <div className="flex-1 overflow-y-auto p-5 space-y-6 custom-scrollbar">
                        {/* Images */}
                        <div className="space-y-4">
                            <h3 className="text-[10px] font-black uppercase tracking-widest text-gray-500 flex items-center gap-2">
                                <Maximize2 size={12}/> Identity Documents
                            </h3>
                            <div className="grid grid-cols-1 gap-4">
                                {[
                                    { id: 'selfie', url: report.selfie_url, label: 'Live Selfie' },
                                    { id: 'front', url: report.id_front_url, label: 'ID Front' },
                                    { id: 'back', url: report.id_back_url, label: 'ID Back' }
                                ].map(img => (
                                    <KYCImageCard key={`${img.id}:${img.url || 'missing'}`} image={img} onOpen={setViewerImage} />
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
