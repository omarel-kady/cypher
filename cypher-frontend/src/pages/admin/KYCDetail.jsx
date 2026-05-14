import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '../../api';
import { PageHeader, LoadingSpinner, EmptyState } from '../../components/common.jsx';
import { 
    ChevronLeft, CheckCircle, XCircle, AlertTriangle, 
    User, Mail, Calendar, ZoomIn, ZoomOut, Maximize2, 
    X, Bot, Shield, FileText, Check, AlertOctagon,
    Loader2, MapPin, CreditCard, Fingerprint, BrainCircuit,
    ScanFace, Eye, ShieldCheck, ShieldAlert, ArrowLeft
} from 'lucide-react';
import { toast } from 'react-toastify';
import { ScrollReveal } from '../../components/animation';

const BASE_URL = 'http://localhost:8000';

// Fullscreen Image Viewer with Zoom & Pan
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
            {/* Close button */}
            <button 
                onClick={onClose}
                className="absolute top-5 right-5 p-2.5 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors z-50 border border-white/10"
            >
                <X className="h-5 w-5" />
            </button>
            
            {/* Controls */}
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-3 bg-white/10 px-5 py-2.5 rounded-full backdrop-blur-md z-50 border border-white/10">
                <button onClick={() => setScale(s => Math.max(0.3, s - 0.2))} className="p-2 text-gray-300 hover:text-white transition-colors">
                    <ZoomOut className="h-5 w-5" />
                </button>
                <span className="text-white text-sm font-bold min-w-[3.5rem] text-center">{Math.round(scale * 100)}%</span>
                <button onClick={() => setScale(s => Math.min(6, s + 0.2))} className="p-2 text-gray-300 hover:text-white transition-colors">
                    <ZoomIn className="h-5 w-5" />
                </button>
                <div className="w-px h-5 bg-white/20 mx-1"></div>
                <button onClick={() => { setScale(1); setPosition({x:0, y:0}); }} className="text-xs font-bold text-gray-300 hover:text-white uppercase tracking-wider px-2">
                    Reset
                </button>
            </div>

            {/* Image */}
            <div 
                ref={containerRef}
                className="w-full h-full flex items-center justify-center overflow-hidden cursor-grab active:cursor-grabbing"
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
                    className="max-h-[90vh] max-w-[90vw] object-contain rounded-lg shadow-2xl select-none"
                />
            </div>
        </div>
    );
}

// Small image thumbnail card
function ImageThumb({ title, url, onClick }) {
    const fullUrl = url?.startsWith('http') ? url : `${BASE_URL}${url}`;
    return (
        <div 
            className="bg-[#0b0d14] border border-white/5 rounded-xl overflow-hidden group cursor-pointer hover:border-indigo-500/30 transition-all"
            onClick={() => onClick({ src: fullUrl, alt: title })}
        >
            <div className="px-3 py-2 border-b border-white/5 bg-white/[0.02] flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-300">{title}</span>
                <Eye className="h-3.5 w-3.5 text-gray-500 group-hover:text-indigo-400 transition-colors" />
            </div>
            <div className="relative aspect-[4/3] bg-black overflow-hidden flex items-center justify-center">
                {fullUrl ? (
                    <>
                        <img 
                            src={fullUrl} 
                            alt={title} 
                            className="w-full h-full object-cover opacity-70 group-hover:opacity-100 group-hover:scale-105 transition-all duration-500"
                            onError={(e) => { e.target.style.display = 'none'; }}
                        />
                        <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <Maximize2 className="h-7 w-7 text-white drop-shadow-lg" />
                        </div>
                    </>
                ) : (
                    <div className="text-gray-600 text-xs">No image</div>
                )}
            </div>
        </div>
    );
}

// Validation status badge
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
        <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider border ${c.color}`}>
            <Icon className="h-3 w-3" />
            {status}
        </span>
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
        queryFn: () => adminApi.getKYCReport(id).then(r => r.data),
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
            toast.error(err?.response?.data?.detail || 'Failed to submit review.');
        }
    });

    if (isLoading) {
        return <div className="flex justify-center items-center min-h-[50vh]"><LoadingSpinner size="lg" /></div>;
    }

    if (!report) {
        return (
            <div className="space-y-6">
                <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors">
                    <ChevronLeft className="h-4 w-4" /> Back to Queue
                </button>
                <EmptyState icon={AlertTriangle} title="Not Found" description="KYC Report not found or access denied." />
            </div>
        );
    }

    const mainImageUrl = activeImageTab === 'selfie' ? report.selfie_url : activeImageTab === 'front' ? report.id_front_url : report.id_back_url;
    const mainImageTitle = activeImageTab === 'selfie' ? 'Selfie / Verification Face' : activeImageTab === 'front' ? 'ID Front' : 'ID Back';

    return (
        <div className="space-y-6 pb-20">
            {viewerImage && (
                <ImageViewer 
                    src={viewerImage.src} 
                    alt={viewerImage.alt} 
                    onClose={() => setViewerImage(null)} 
                />
            )}

            {/* Header */}
            <ScrollReveal once={false} delay={0.05} distance={20}>
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-2">
                    <button 
                        onClick={() => navigate('/admin/documents')} 
                        className="flex items-center gap-2 text-indigo-400 hover:text-indigo-300 font-semibold transition-colors text-sm"
                    >
                        <ArrowLeft className="h-4 w-4" /> Back to Verification Queue
                    </button>
                    <div className="flex items-center gap-3">
                        <span className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-widest border ${
                            report?.overall_status === 'APPROVED' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                            report?.overall_status === 'REJECTED' ? 'bg-red-500/10 text-red-400 border-red-500/20' :
                            'bg-amber-500/10 text-amber-400 border-amber-500/20'
                        }`}>
                            {report?.overall_status?.replace(/_/g, ' ') || 'UNKNOWN'}
                        </span>
                        {report.risk_level && (
                            <span className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-widest border ${
                                report.risk_level === 'LOW' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                                report.risk_level === 'MEDIUM' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                                'bg-red-500/10 text-red-400 border-red-500/20'
                            }`}>
                                {report.risk_level} RISK
                            </span>
                        )}
                    </div>
                </div>
                <PageHeader
                    title={`Review: ${report.user_full_name}`}
                    subtitle="Manually inspect identity documents and AI analysis results."
                />
            </ScrollReveal>

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                {/* LEFT: Document Images */}
                <div className="xl:col-span-5 space-y-4">
                    <ScrollReveal once={false} delay={0.1} distance={20}>
                        <div className="bg-[#111214] border border-white/5 rounded-2xl p-5">
                            <h2 className="text-base font-bold text-white mb-4 flex items-center gap-2">
                                <ScanFace className="h-5 w-5 text-indigo-400" /> Identity Documents
                            </h2>
                            
                            {/* Main large image preview */}
                            <div 
                                className="relative aspect-[4/3] bg-black rounded-xl overflow-hidden cursor-pointer group mb-4 border border-white/5"
                                onClick={() => mainImageUrl && setViewerImage({ src: `${BASE_URL}${mainImageUrl}`, alt: mainImageTitle })}
                            >
                                {mainImageUrl ? (
                                    <>
                                        <img 
                                            src={`${BASE_URL}${mainImageUrl}`} 
                                            alt={mainImageTitle}
                                            className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity"
                                            onError={(e) => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'flex'; }}
                                        />
                                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                            <Maximize2 className="h-10 w-10 text-white drop-shadow-lg" />
                                        </div>
                                        <div className="absolute bottom-3 left-3 bg-black/60 backdrop-blur-sm px-3 py-1 rounded-lg text-xs font-semibold text-white border border-white/10">
                                            {mainImageTitle}
                                        </div>
                                    </>
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center text-gray-600 text-sm">
                                        No image available
                                    </div>
                                )}
                            </div>

                            {/* Thumbnail tabs */}
                            <div className="grid grid-cols-3 gap-3">
                                <button 
                                    onClick={() => setActiveImageTab('selfie')}
                                    className={`relative aspect-square rounded-lg overflow-hidden border-2 transition-all ${activeImageTab === 'selfie' ? 'border-indigo-500' : 'border-white/5 hover:border-white/20'}`}
                                >
                                    {report.selfie_url ? (
                                        <img src={`${BASE_URL}${report.selfie_url}`} alt="Selfie" className="w-full h-full object-cover" />
                                    ) : (
                                        <div className="w-full h-full bg-[#0b0d14] flex items-center justify-center text-gray-600 text-xs">Selfie</div>
                                    )}
                                    <div className="absolute bottom-0 inset-x-0 bg-black/60 text-[10px] text-center py-1 text-white font-medium">Selfie</div>
                                </button>
                                <button 
                                    onClick={() => setActiveImageTab('front')}
                                    className={`relative aspect-square rounded-lg overflow-hidden border-2 transition-all ${activeImageTab === 'front' ? 'border-indigo-500' : 'border-white/5 hover:border-white/20'}`}
                                >
                                    {report.id_front_url ? (
                                        <img src={`${BASE_URL}${report.id_front_url}`} alt="Front" className="w-full h-full object-cover" />
                                    ) : (
                                        <div className="w-full h-full bg-[#0b0d14] flex items-center justify-center text-gray-600 text-xs">Front</div>
                                    )}
                                    <div className="absolute bottom-0 inset-x-0 bg-black/60 text-[10px] text-center py-1 text-white font-medium">Front ID</div>
                                </button>
                                <button 
                                    onClick={() => setActiveImageTab('back')}
                                    className={`relative aspect-square rounded-lg overflow-hidden border-2 transition-all ${activeImageTab === 'back' ? 'border-indigo-500' : 'border-white/5 hover:border-white/20'}`}
                                >
                                    {report.id_back_url ? (
                                        <img src={`${BASE_URL}${report.id_back_url}`} alt="Back" className="w-full h-full object-cover" />
                                    ) : (
                                        <div className="w-full h-full bg-[#0b0d14] flex items-center justify-center text-gray-600 text-xs">Back</div>
                                    )}
                                    <div className="absolute bottom-0 inset-x-0 bg-black/60 text-[10px] text-center py-1 text-white font-medium">Back ID</div>
                                </button>
                            </div>

                            <p className="text-xs text-gray-500 mt-3 text-center">
                                Click any image to open full-screen preview with zoom controls
                            </p>
                        </div>
                    </ScrollReveal>
                </div>

                {/* RIGHT: Data & Actions */}
                <div className="xl:col-span-7 space-y-4">
                    {/* User Info Card */}
                    <ScrollReveal once={false} delay={0.12} distance={20}>
                        <div className="bg-[#111214] border border-white/5 rounded-2xl p-5">
                            <h3 className="text-xs font-black text-gray-500 uppercase tracking-widest mb-4 flex items-center gap-2">
                                <User className="h-4 w-4 text-indigo-400" /> Applicant Information
                            </h3>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="flex items-center gap-3 p-3 bg-white/[0.02] rounded-xl border border-white/5">
                                    <div className="w-10 h-10 rounded-full bg-indigo-500/10 flex items-center justify-center shrink-0 border border-indigo-500/20">
                                        <User className="h-5 w-5 text-indigo-400" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-bold text-white">{report.user_full_name || 'N/A'}</p>
                                        <p className="text-xs text-gray-500">Full Name</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3 p-3 bg-white/[0.02] rounded-xl border border-white/5">
                                    <div className="w-10 h-10 rounded-full bg-indigo-500/10 flex items-center justify-center shrink-0 border border-indigo-500/20">
                                        <Mail className="h-5 w-5 text-indigo-400" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-bold text-white">{report.user_email || 'N/A'}</p>
                                        <p className="text-xs text-gray-500">Email Address</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3 p-3 bg-white/[0.02] rounded-xl border border-white/5">
                                    <div className="w-10 h-10 rounded-full bg-indigo-500/10 flex items-center justify-center shrink-0 border border-indigo-500/20">
                                        <Calendar className="h-5 w-5 text-indigo-400" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-bold text-white">{new Date(report.submitted_at).toLocaleString()}</p>
                                        <p className="text-xs text-gray-500">Submission Date</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3 p-3 bg-white/[0.02] rounded-xl border border-white/5">
                                    <div className="w-10 h-10 rounded-full bg-indigo-500/10 flex items-center justify-center shrink-0 border border-indigo-500/20">
                                        <Fingerprint className="h-5 w-5 text-indigo-400" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-bold text-white font-mono text-xs">{report.report_id}</p>
                                        <p className="text-xs text-gray-500">Report ID</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </ScrollReveal>

                    {/* AI Risk Assessment */}
                    <ScrollReveal once={false} delay={0.14} distance={20}>
                        <div className={`border rounded-2xl p-5 ${
                            report.risk_level === 'LOW' ? 'bg-emerald-950/20 border-emerald-500/20' :
                            report.risk_level === 'MEDIUM' ? 'bg-amber-950/20 border-amber-500/20' :
                            'bg-red-950/20 border-red-500/20'
                        }`}>
                            <h3 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                                <BrainCircuit className="h-4 w-4 text-indigo-400" /> AI Risk Assessment
                            </h3>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                <div className="text-center p-3 bg-black/30 rounded-xl">
                                    <p className="text-[10px] text-gray-500 uppercase tracking-wider mb-1">Risk Level</p>
                                    <p className={`font-black text-lg ${
                                        report.risk_level === 'LOW' ? 'text-emerald-400' : 
                                        report.risk_level === 'MEDIUM' ? 'text-amber-400' : 'text-red-400'
                                    }`}>{report.risk_level || '—'}</p>
                                </div>
                                <div className="text-center p-3 bg-black/30 rounded-xl">
                                    <p className="text-[10px] text-gray-500 uppercase tracking-wider mb-1">Rating</p>
                                    <p className="font-black text-lg text-white">{report.verification_rating?.toFixed(1) || '?'}/10</p>
                                </div>
                                <div className="text-center p-3 bg-black/30 rounded-xl">
                                    <p className="text-[10px] text-gray-500 uppercase tracking-wider mb-1">Face Match</p>
                                    <p className={`font-black text-lg ${report.face_match_confidence >= 85 ? 'text-emerald-400' : 'text-red-400'}`}>
                                        {report.face_match_confidence?.toFixed(1) || '0.0'}%
                                    </p>
                                </div>
                                <div className="text-center p-3 bg-black/30 rounded-xl">
                                    <p className="text-[10px] text-gray-500 uppercase tracking-wider mb-1">AI Confidence</p>
                                    <p className="font-black text-lg text-white">{report.ai_confidence_score?.toFixed(1) || '0.0'}%</p>
                                </div>
                            </div>
                            
                            {/* Rating bar */}
                            <div className="mt-4">
                                <div className="flex items-center justify-between text-xs text-gray-400 mb-1.5">
                                    <span>Verification Score</span>
                                    <span>{report.verification_rating?.toFixed(1) || '0.0'}/10</span>
                                </div>
                                <div className="w-full h-2.5 bg-black/40 rounded-full overflow-hidden">
                                    <div 
                                        className={`h-full rounded-full transition-all duration-1000 ${
                                            (report.verification_rating || 0) >= 8 ? 'bg-emerald-400' :
                                            (report.verification_rating || 0) >= 5 ? 'bg-amber-400' : 'bg-red-400'
                                        }`}
                                        style={{ width: `${((report.verification_rating || 0) / 10) * 100}%` }}
                                    />
                                </div>
                            </div>

                            {/* AI Summary & Notes */}
                            <div className="mt-4 space-y-2">
                                <div className="flex items-center gap-2">
                                    <span className="text-xs text-gray-400">AI Verdict:</span>
                                    <span className={`text-xs font-bold px-2 py-0.5 rounded border ${
                                        report.ai_summary === 'GOOD' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                                        report.ai_summary === 'BAD' ? 'bg-red-500/10 text-red-400 border-red-500/20' :
                                        'bg-amber-500/10 text-amber-400 border-amber-500/20'
                                    }`}>
                                        {report.ai_summary || 'PENDING'}
                                    </span>
                                </div>
                                {report.ai_notes && (
                                    <p className="text-xs text-gray-300 bg-black/20 p-3 rounded-lg border border-white/5">
                                        {report.ai_notes}
                                    </p>
                                )}
                            </div>
                        </div>
                    </ScrollReveal>

                    {/* Validation Checks */}
                    <ScrollReveal once={false} delay={0.18} distance={20}>
                        <div className="bg-[#111214] border border-white/5 rounded-2xl p-5">
                            <h2 className="text-base font-bold text-white mb-4 flex items-center gap-2">
                                <Shield className="h-5 w-5 text-indigo-400" /> Validation Checks
                            </h2>
                            {report.validation_results?.length > 0 ? (
                                <div className="space-y-2">
                                    {report.validation_results.map((vr, i) => (
                                        <div key={i} className={`flex items-start gap-3 p-3 rounded-xl border ${
                                            vr.status === 'PASS' ? 'bg-emerald-950/20 border-emerald-500/10' :
                                            vr.status === 'WARN' ? 'bg-amber-950/20 border-amber-500/10' :
                                            'bg-red-950/20 border-red-500/10'
                                        }`}>
                                            <div className="shrink-0 mt-0.5">
                                                {vr.status === 'PASS' ? <CheckCircle className="h-4 w-4 text-emerald-400" /> :
                                                 vr.status === 'WARN' ? <AlertTriangle className="h-4 w-4 text-amber-400" /> :
                                                 <XCircle className="h-4 w-4 text-red-400" />}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <p className="text-sm font-bold text-white">{(vr.field || 'Unknown').replace(/_/g, ' ')}</p>
                                                    <ValidationBadge status={vr.status} />
                                                </div>
                                                {(vr.user_value || vr.ocr_value) && (
                                                    <div className="mt-1.5 grid grid-cols-2 gap-2 text-xs">
                                                        {vr.user_value && (
                                                            <div className="bg-white/[0.03] rounded-lg p-2 border border-white/5">
                                                                <span className="text-gray-500 block mb-0.5">User Value</span>
                                                                <span className="text-gray-300 font-medium">{String(vr.user_value)}</span>
                                                            </div>
                                                        )}
                                                        {vr.ocr_value && (
                                                            <div className="bg-white/[0.03] rounded-lg p-2 border border-white/5">
                                                                <span className="text-gray-500 block mb-0.5">Extracted Value</span>
                                                                <span className="text-gray-300 font-medium">{String(vr.ocr_value)}</span>
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                                {vr.note && (
                                                    <p className="text-xs text-gray-400 mt-1.5">{vr.note}</p>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-sm text-gray-500 italic">No validation checks recorded.</p>
                            )}
                        </div>
                    </ScrollReveal>

                    {/* Detailed Reasoning */}
                    {report.detailed_reasoning && (
                        <ScrollReveal once={false} delay={0.2} distance={20}>
                            <div className="bg-[#111214] border border-white/5 rounded-2xl p-5">
                                <h2 className="text-base font-bold text-white mb-4 flex items-center gap-2">
                                    <Bot className="h-5 w-5 text-indigo-400" /> Detailed AI Reasoning
                                </h2>
                                <div className="bg-black/30 rounded-xl p-4 border border-white/5 font-mono text-xs text-gray-300 whitespace-pre-wrap leading-relaxed max-h-96 overflow-y-auto custom-scrollbar">
                                    {report.detailed_reasoning}
                                </div>
                            </div>
                        </ScrollReveal>
                    )}

                    {/* OCR Extracted Data */}
                    {report.ocr_extracted_data && (
                        <ScrollReveal once={false} delay={0.22} distance={20}>
                            <div className="bg-[#111214] border border-white/5 rounded-2xl p-5">
                                <h2 className="text-base font-bold text-white mb-4 flex items-center gap-2">
                                    <FileText className="h-5 w-5 text-indigo-400" /> OCR Extracted Data
                                </h2>
                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                                    {Object.entries(report.ocr_extracted_data).map(([key, val]) => (
                                        val && (
                                            <div key={key} className="bg-white/[0.02] rounded-xl p-3 border border-white/5">
                                                <p className="text-[10px] uppercase font-black text-gray-500 tracking-wider mb-1">{key.replace(/_/g, ' ')}</p>
                                                <p className="text-sm font-semibold text-gray-200 truncate">{String(val)}</p>
                                            </div>
                                        )
                                    ))}
                                </div>
                            </div>
                        </ScrollReveal>
                    )}

                    {/* Manual Decision */}
                    {report.overall_status === 'PENDING_ADMIN_REVIEW' && (
                        <ScrollReveal once={false} delay={0.24} distance={20}>
                            <div className="bg-indigo-950/10 border border-indigo-500/20 rounded-2xl p-5">
                                <h2 className="text-base font-bold text-white mb-4 flex items-center gap-2">
                                    <ShieldCheck className="h-5 w-5 text-indigo-400" /> Manual Decision
                                </h2>
                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-bold text-gray-300 mb-2">
                                            Admin Feedback / Rejection Reason
                                        </label>
                                        <textarea
                                            value={adminFeedback}
                                            onChange={e => setAdminFeedback(e.target.value)}
                                            rows={3}
                                            placeholder="Provide reasoning for the decision. This may be shown to the user if rejected."
                                            className="w-full bg-[#0b0d14] border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 resize-none transition-colors placeholder:text-gray-600"
                                        />
                                    </div>
                                    <div className="flex gap-3 pt-2">
                                        <button
                                            onClick={() => reviewMutation.mutate({ approved: true, feedback: adminFeedback || 'Identity verified manually.' })}
                                            disabled={reviewMutation.isPending}
                                            className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition-all disabled:opacity-50"
                                        >
                                            {reviewMutation.isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Check className="h-5 w-5" />}
                                            Approve Identity
                                        </button>
                                        <button
                                            onClick={() => {
                                                if (!adminFeedback.trim()) {
                                                    toast.warning("Please provide a reason for rejection.");
                                                    return;
                                                }
                                                reviewMutation.mutate({ approved: false, feedback: adminFeedback });
                                            }}
                                            disabled={reviewMutation.isPending}
                                            className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold transition-all disabled:opacity-50"
                                        >
                                            {reviewMutation.isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : <X className="h-5 w-5" />}
                                            Reject Identity
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </ScrollReveal>
                    )}

                    {/* Already reviewed info */}
                    {report.overall_status !== 'PENDING_ADMIN_REVIEW' && report.overall_status !== 'PROCESSING' && (
                        <ScrollReveal once={false} delay={0.24} distance={20}>
                            <div className={`border rounded-2xl p-5 ${
                                report.overall_status === 'APPROVED' ? 'bg-emerald-950/10 border-emerald-500/20' :
                                'bg-red-950/10 border-red-500/20'
                            }`}>
                                <div className="flex items-center gap-3">
                                    {report.overall_status === 'APPROVED' ? (
                                        <ShieldCheck className="h-6 w-6 text-emerald-400" />
                                    ) : (
                                        <ShieldAlert className="h-6 w-6 text-red-400" />
                                    )}
                                    <div>
                                        <h2 className={`text-base font-bold ${report.overall_status === 'APPROVED' ? 'text-emerald-400' : 'text-red-400'}`}>
                                            {report.overall_status === 'APPROVED' ? 'Identity Approved' : 'Identity Rejected'}
                                        </h2>
                                        {report.admin_feedback && (
                                            <p className="text-sm text-gray-300 mt-1">{report.admin_feedback}</p>
                                        )}
                                        {report.reviewed_at && (
                                            <p className="text-xs text-gray-500 mt-1">
                                                Reviewed on {new Date(report.reviewed_at).toLocaleString()}
                                            </p>
                                        )}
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
