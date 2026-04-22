import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { orgsApi } from '../../api';
import { useAuthStore } from '../../store/authStore';
import { toast } from 'react-toastify';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Building2, Globe, FileText, CreditCard, ShieldCheck,
    Upload, Loader2, ArrowRight, CheckCircle2, X, ScanFace, AlertCircle
} from 'lucide-react';
import KYCWizard from '../../components/kyc/KYCWizard';
import { kycApi } from '../../api';

const INDUSTRIES = [
    'FinTech', 'Healthcare', 'E-Commerce', 'SaaS / Software',
    'Government', 'Defense', 'Telecommunications', 'Education',
    'Media & Entertainment', 'Banking', 'Insurance', 'Logistics',
    'Cybersecurity', 'Crypto / Web3', 'Other',
];

const TOTAL_STEPS = 4; // KYC check, profile, legal/finance, documents

const stepVariants = {
    hidden: { opacity: 0, x: 30 },
    visible: { opacity: 1, x: 0, transition: { duration: 0.35 } },
    exit: { opacity: 0, x: -30, transition: { duration: 0.25 } },
};

export default function OrgOnboarding() {
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const { user } = useAuthStore();
    const [step, setStep] = useState(1);
    const [showKYCWizard, setShowKYCWizard] = useState(false);
    const [docFile, setDocFile] = useState(null);
    const fileInputRef = useRef(null);

    const [profile, setProfile] = useState({
        logo_url: '',
        website: '',
        industry: '',
        description: '',
        country: '',
    });

    const [legal, setLegal] = useState({
        legal_company_name: '',
        registration_number: '',
        registered_address: '',
        legal_representative_name: '',
        billing_contact_email: '',
        tax_id: '',
    });

    // Fetch KYC status for the human owner
    const { data: kycStatus } = useQuery({
        queryKey: ['kyc-status'],
        queryFn: () => kycApi.getMyStatus().then(r => r.data),
        staleTime: 30_000,
    });

    // Fetch org details
    const { data: org } = useQuery({
        queryKey: ['my-org'],
        queryFn: () => orgsApi.getMy().then(r => r.data),
        staleTime: 0,
    });

    const isKycVerified = kycStatus?.kyc_status === 'APPROVED';

    // Save onboarding profile mutation
    const onboardingMutation = useMutation({
        mutationFn: (data) => orgsApi.completeOnboarding(org.organization_id, data),
        onSuccess: (res) => {
            queryClient.invalidateQueries(['my-org']);
            toast.success('Organization profile saved!');
            setStep(4); // move to doc upload step
        },
        onError: (err) => toast.error(err.userMessage || 'Failed to save profile'),
    });

    // Document upload mutation
    const docMutation = useMutation({
        mutationFn: (file) => orgsApi.submitDocuments(org.organization_id, file),
        onSuccess: () => {
            queryClient.invalidateQueries(['my-org']);
            toast.success('Documents submitted for review! Our team will verify your organization shortly.');
            navigate('/org/dashboard');
        },
        onError: (err) => toast.error(err.userMessage || 'Failed to upload document'),
    });

    const handleSkipToDashboard = () => {
        if (org) {
            orgsApi.completeOnboarding(org.organization_id, { ...profile, ...legal }).then(() => {
                queryClient.invalidateQueries(['my-org']);
            }).catch(() => {});
        }
        navigate('/org/dashboard');
    };

    const handleSaveProfile = () => {
        onboardingMutation.mutate({ ...profile, ...legal });
    };

    const handleDocUpload = () => {
        if (!docFile) return;
        docMutation.mutate(docFile);
    };

    const pf = (field, value) => setProfile(p => ({ ...p, [field]: value }));
    const lf = (field, value) => setLegal(l => ({ ...l, [field]: value }));

    return (
        <div className="min-h-screen bg-[#050505] flex flex-col items-center text-white p-6 pt-12 overflow-x-hidden relative">
            {/* Visual Background Assets */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[600px] bg-indigo-600/10 blur-[150px] -mt-80 -z-10" />
            <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-purple-600/5 blur-[120px] -z-10" />

            <div className="w-full max-w-4xl relative z-10">
                {/* Header Section */}
                <div className="text-center mb-16 space-y-4">
                    <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-white/5 border border-white/10 rounded-full">
                        <ShieldCheck size={14} className="text-indigo-400" />
                        <span className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.3em] italic">Structural Onboarding</span>
                    </div>
                    <h1 className="text-4xl md:text-5xl font-black text-white tracking-tighter uppercase italic leading-none">
                        Initialize <span className="text-indigo-500">Node Presence</span>
                    </h1>
                </div>

                {/* Cinematic Progress Bar */}
                <div className="flex items-center justify-between mb-20 max-w-2xl mx-auto relative">
                    <div className="absolute top-1/2 left-0 right-0 h-[1px] bg-white/5 -z-1" />
                    {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
                        <div key={i} className="relative flex flex-col items-center gap-3">
                            <div
                                className={`w-10 h-10 rounded-[14px] flex items-center justify-center border transition-all duration-500 relative z-10 ${
                                    step === i + 1 ? 'bg-indigo-600 border-indigo-500 shadow-[0_0_20px_rgba(79,70,229,0.4)]' :
                                    step > i + 1 ? 'bg-emerald-500/20 border-emerald-500/30' :
                                    'bg-black border-white/10'
                                }`}
                            >
                                {step > i + 1 ? <CheckCircle2 size={16} className="text-emerald-400" /> : <span className={`text-[10px] font-black ${step === i + 1 ? 'text-white' : 'text-gray-600'}`}>{i + 1}</span>}
                            </div>
                            <span className={`text-[9px] font-black uppercase tracking-widest absolute -bottom-8 whitespace-nowrap ${step === i + 1 ? 'text-indigo-400' : 'text-gray-700'}`}>
                                {['Clearance', 'Profile', 'Legal', 'Verify'][i]}
                            </span>
                        </div>
                    ))}
                </div>

                <AnimatePresence mode="wait">
                    {/* STEP 1: KYC Gate */}
                    {step === 1 && (
                        <motion.div key="step1" variants={stepVariants} initial="hidden" animate="visible" exit="exit" className="max-w-2xl mx-auto">
                            <PremiumCard title="Identity Calibration" icon={ScanFace}>
                                <div className="space-y-8 py-6">
                                    <div className="text-center space-y-4">
                                        <div className="inline-flex h-24 w-24 items-center justify-center rounded-[32px] bg-indigo-500/10 border border-indigo-500/20 mx-auto group">
                                            <ScanFace className="h-10 w-10 text-indigo-400 group-hover:scale-110 transition-transform" />
                                        </div>
                                        <p className="text-sm text-gray-400 max-w-md mx-auto font-medium italic leading-relaxed">
                                            Before structural deployment, we must authenticate the biological node responsible for this organization. This is a one-time protocol.
                                        </p>
                                    </div>

                                    {isKycVerified ? (
                                        <div className="p-8 rounded-[32px] border border-emerald-500/20 bg-emerald-500/5 flex items-center gap-6">
                                            <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 flex items-center justify-center">
                                                <ShieldCheck className="h-6 w-6 text-emerald-400 transition-all" />
                                            </div>
                                            <div>
                                                <div className="text-[10px] font-black text-emerald-400 uppercase tracking-widest mb-1 italic">Status: Authenticated</div>
                                                <p className="text-xs text-gray-400 font-medium">Identity verified. You are cleared to proceed with structural setup.</p>
                                            </div>
                                        </div>
                                    ) : showKYCWizard ? (
                                        <div className="rounded-[40px] overflow-hidden border border-white/5 bg-black/40 backdrop-blur-xl">
                                            <KYCWizard
                                                onComplete={() => { setShowKYCWizard(false); queryClient.invalidateQueries(['kyc-status']); }}
                                                onCancel={() => setShowKYCWizard(false)}
                                            />
                                        </div>
                                    ) : (
                                        <div className="text-center p-12 bg-indigo-500/5 border border-indigo-500/10 rounded-[40px] space-y-6">
                                            <p className="text-xs text-gray-400 font-medium italic">Pending hardware handshake...</p>
                                            <button 
                                                onClick={() => setShowKYCWizard(true)} 
                                                className="px-10 py-5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-3xl text-[10px] font-black uppercase tracking-[0.2em] shadow-xl shadow-indigo-600/30 transition-all flex items-center gap-4 mx-auto"
                                            >
                                                <ScanFace size={18} />
                                                Initialize Verification
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </PremiumCard>

                            <div className="mt-12 flex justify-between items-center px-6">
                                <button className="text-[10px] font-black text-gray-600 hover:text-white uppercase tracking-widest transition-colors italic" onClick={handleSkipToDashboard}>Bypass for now</button>
                                <button
                                    onClick={() => setStep(2)}
                                    disabled={!isKycVerified}
                                    className="px-10 py-5 bg-white text-black hover:bg-indigo-500 hover:text-white rounded-3xl text-[10px] font-black uppercase tracking-[0.2em] disabled:opacity-30 disabled:cursor-not-allowed transition-all flex items-center gap-4"
                                >
                                    Proceed <ArrowRight size={18} />
                                </button>
                            </div>
                        </motion.div>
                    )}

                    {/* STEP 2: Company Profile */}
                    {step === 2 && (
                        <motion.div key="step2" variants={stepVariants} initial="hidden" animate="visible" exit="exit" className="max-w-3xl mx-auto pb-24">
                            <PremiumCard title="Public Identity Parameters" icon={Building2}>
                                <div className="space-y-8 py-6">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                        <div className="space-y-3">
                                            <label className="block text-[10px] font-black text-indigo-400 uppercase tracking-widest ml-4 italic">Logo Vector (URL)</label>
                                            <input
                                                value={profile.logo_url}
                                                onChange={e => pf('logo_url', e.target.value)}
                                                className="w-full bg-black/60 border border-white/5 rounded-3xl p-5 text-sm text-white font-black outline-none focus:border-indigo-500/50 transition-all placeholder-gray-800"
                                                placeholder="https://assets.node.io/logo.png"
                                            />
                                        </div>
                                        <div className="space-y-3">
                                            <label className="block text-[10px] font-black text-indigo-400 uppercase tracking-widest ml-4 italic">Digital Hub (URL) *</label>
                                            <input
                                                value={profile.website}
                                                onChange={e => pf('website', e.target.value)}
                                                className="w-full bg-black/60 border border-white/5 rounded-3xl p-5 text-sm text-white font-black outline-none focus:border-indigo-500/50 transition-all placeholder-gray-800"
                                                placeholder="https://node.io"
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-4">
                                        <label className="block text-[10px] font-black text-indigo-400 uppercase tracking-widest ml-4 italic">Operational Sector (Industry) *</label>
                                        <div className="flex flex-wrap gap-2 px-2">
                                            {INDUSTRIES.map(ind => (
                                                <button
                                                    key={ind}
                                                    type="button"
                                                    onClick={() => pf('industry', ind)}
                                                    className={`px-5 py-2.5 rounded-full border text-[9px] font-black uppercase tracking-wider transition-all ${
                                                        profile.industry === ind
                                                            ? 'border-indigo-500 bg-indigo-500/20 text-white shadow-[0_0_15px_rgba(79,70,229,0.2)]'
                                                            : 'border-white/5 bg-white/5 text-gray-500 hover:border-white/20 hover:text-white'
                                                    }`}
                                                >{ind}</button>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="space-y-3">
                                        <label className="block text-[10px] font-black text-indigo-400 uppercase tracking-widest ml-4 italic">Primary Jurisdiction (Country)</label>
                                        <input
                                            value={profile.country}
                                            onChange={e => pf('country', e.target.value)}
                                            className="w-full bg-black/60 border border-white/5 rounded-3xl p-5 text-sm text-white font-black outline-none focus:border-indigo-500/50 transition-all placeholder-gray-800"
                                            placeholder="UNITED STATES"
                                        />
                                    </div>

                                    <div className="space-y-3">
                                        <label className="block text-[10px] font-black text-indigo-400 uppercase tracking-widest ml-4 italic">Structural Abstract (Description) *</label>
                                        <textarea
                                            value={profile.description}
                                            onChange={e => pf('description', e.target.value)}
                                            rows={4}
                                            className="w-full bg-black/60 border border-white/5 rounded-[32px] p-6 text-sm text-white font-medium outline-none focus:border-indigo-500/50 transition-all placeholder-gray-800"
                                            placeholder="Briefly describe your organization's mission..."
                                        />
                                    </div>
                                </div>
                            </PremiumCard>

                            <div className="mt-12 flex justify-between items-center px-6">
                                <button className="text-[10px] font-black text-gray-600 hover:text-white uppercase tracking-widest transition-colors italic" onClick={() => setStep(1)}>Abort Step</button>
                                <button
                                    onClick={() => setStep(3)}
                                    disabled={!profile.website || !profile.industry || !profile.description}
                                    className="px-10 py-5 bg-white text-black hover:bg-indigo-500 hover:text-white rounded-3xl text-[10px] font-black uppercase tracking-[0.2em] disabled:opacity-30 disabled:cursor-not-allowed transition-all flex items-center gap-4"
                                >
                                    Proceed <ArrowRight size={18} />
                                </button>
                            </div>
                        </motion.div>
                    )}

                    {/* STEP 3: Legal & Financial */}
                    {step === 3 && (
                        <motion.div key="step3" variants={stepVariants} initial="hidden" animate="visible" exit="exit" className="max-w-3xl mx-auto pb-24">
                            <PremiumCard title="Legal Ledger Entries" icon={CreditCard}>
                                <div className="space-y-8 py-6">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                        <div className="space-y-3">
                                            <label className="block text-[10px] font-black text-indigo-400 uppercase tracking-widest ml-4 italic">Legal Entity Name *</label>
                                            <input value={legal.legal_company_name} onChange={e => lf('legal_company_name', e.target.value)} className="w-full bg-black/60 border border-white/5 rounded-3xl p-5 text-sm text-white font-black outline-none focus:border-indigo-500/50 transition-all placeholder-gray-800" placeholder="ACME CORPORATION INC." />
                                        </div>
                                        <div className="space-y-3">
                                            <label className="block text-[10px] font-black text-indigo-400 uppercase tracking-widest ml-4 italic">Registration Identifier</label>
                                            <input value={legal.registration_number} onChange={e => lf('registration_number', e.target.value)} className="w-full bg-black/60 border border-white/5 rounded-3xl p-5 text-sm text-white font-black outline-none focus:border-indigo-500/50 transition-all placeholder-gray-800" placeholder="CRN_48291..." />
                                        </div>
                                    </div>

                                    <div className="space-y-3">
                                        <label className="block text-[10px] font-black text-indigo-400 uppercase tracking-widest ml-4 italic">Registered HQ Address *</label>
                                        <input value={legal.registered_address} onChange={e => lf('registered_address', e.target.value)} className="w-full bg-black/60 border border-white/5 rounded-3xl p-5 text-sm text-white font-black outline-none focus:border-indigo-500/50 transition-all placeholder-gray-800" placeholder="123 SECTOR-7, TECH HUB..." />
                                    </div>

                                    <div className="space-y-3">
                                        <label className="block text-[10px] font-black text-indigo-400 uppercase tracking-widest ml-4 italic">Authorized Representative *</label>
                                        <input value={legal.legal_representative_name} onChange={e => lf('legal_representative_name', e.target.value)} className="w-full bg-black/60 border border-white/5 rounded-3xl p-5 text-sm text-white font-black outline-none focus:border-indigo-500/50 transition-all placeholder-gray-800" placeholder="FULL LEGAL NAME" />
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                        <div className="space-y-3">
                                            <label className="block text-[10px] font-black text-indigo-400 uppercase tracking-widest ml-4 italic">Billing Vector (Email)</label>
                                            <input value={legal.billing_contact_email} onChange={e => lf('billing_contact_email', e.target.value)} className="w-full bg-black/60 border border-white/5 rounded-3xl p-5 text-sm text-white font-black outline-none focus:border-indigo-500/50 transition-all placeholder-gray-800" type="email" placeholder="BILLING@NODE.IO" />
                                        </div>
                                        <div className="space-y-3">
                                            <label className="block text-[10px] font-black text-indigo-400 uppercase tracking-widest ml-4 italic">Fiscal Identification (Tax ID)</label>
                                            <input value={legal.tax_id} onChange={e => lf('tax_id', e.target.value)} className="w-full bg-black/60 border border-white/5 rounded-3xl p-5 text-sm text-white font-black outline-none focus:border-indigo-500/50 transition-all placeholder-gray-800" placeholder="VAT / TAX_ID" />
                                        </div>
                                    </div>
                                </div>
                            </PremiumCard>

                            <div className="mt-12 flex justify-between items-center px-6">
                                <button className="text-[10px] font-black text-gray-600 hover:text-white uppercase tracking-widest transition-colors italic" onClick={() => setStep(2)}>Abort Step</button>
                                <button
                                    onClick={handleSaveProfile}
                                    disabled={!legal.legal_company_name || !legal.registered_address || !legal.legal_representative_name || onboardingMutation.isPending}
                                    className="px-12 py-5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-3xl text-[10px] font-black uppercase tracking-[0.2em] shadow-xl shadow-indigo-600/30 transition-all flex items-center gap-4 disabled:opacity-50"
                                >
                                    {onboardingMutation.isPending ? <Loader2 className="animate-spin" size={18} /> : <><ArrowRight size={18} /> Sync Legal Ledger</>}
                                </button>
                            </div>
                        </motion.div>
                    )}

                    {/* STEP 4: Document Upload */}
                    {step === 4 && (
                        <motion.div key="step4" variants={stepVariants} initial="hidden" animate="visible" exit="exit" className="max-w-2xl mx-auto pb-24">
                            <PremiumCard title="Structural Verification Proof" icon={FileText}>
                                <div className="space-y-8 py-6 text-center">
                                    <p className="text-sm text-gray-400 font-medium italic mb-8">
                                        Upload official documentation (Certificate of Incorporation, Business License) to complete verification.
                                    </p>

                                    <div 
                                        className="relative group cursor-pointer"
                                        onClick={() => !docFile && fileInputRef.current?.click()}
                                    >
                                        <div className={`rounded-[40px] border-2 border-dashed transition-all p-12 flex flex-col items-center gap-6 ${docFile ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-white/5 bg-white/5 hover:border-indigo-500/20 hover:bg-indigo-500/5'}`}>
                                            {docFile ? (
                                                <div className="flex flex-col items-center gap-4">
                                                    <div className="w-16 h-16 rounded-[24px] bg-emerald-500/20 flex items-center justify-center">
                                                        <FileText className="h-8 w-8 text-emerald-400" />
                                                    </div>
                                                    <div className="text-[10px] font-black text-emerald-400 uppercase tracking-[0.2em]">{docFile.name}</div>
                                                    <button onClick={(e) => { e.stopPropagation(); setDocFile(null); }} className="px-4 py-2 bg-white/5 hover:bg-red-500/20 text-gray-500 hover:text-red-400 rounded-xl text-[8px] font-black uppercase tracking-widest transition-all mt-4 border border-white/10">Discard File</button>
                                                </div>
                                            ) : (
                                                <>
                                                    <div className="w-16 h-16 rounded-[24px] bg-white/5 flex items-center justify-center group-hover:scale-110 transition-transform">
                                                        <Upload className="h-8 w-8 text-indigo-400" />
                                                    </div>
                                                    <div className="space-y-2">
                                                        <div className="text-[10px] font-black text-white uppercase tracking-[0.2em]">Transmit Documentation</div>
                                                        <p className="text-[10px] text-gray-600 font-black uppercase tracking-[0.2em]">PDF / IMAGE (MAX 10MB)</p>
                                                    </div>
                                                </>
                                            )}
                                        </div>
                                        <input
                                            ref={fileInputRef}
                                            type="file"
                                            accept="application/pdf,image/jpeg,image/png,image/webp"
                                            className="hidden"
                                            onChange={e => setDocFile(e.target.files[0] || null)}
                                        />
                                    </div>

                                    <div className="p-6 rounded-[32px] bg-amber-500/5 border border-amber-500/20 flex items-start gap-4 text-left">
                                        <AlertCircle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                                        <p className="text-[11px] text-amber-400 font-medium italic leading-relaxed">
                                            Structural verification usually completes within <span className="text-white font-extrabold underline decoration-white/20 underline-offset-4">24-48 hours</span>. You will have full dashboard access in restricted mode during review.
                                        </p>
                                    </div>
                                </div>
                            </PremiumCard>

                            <div className="mt-12 flex justify-between items-center px-6">
                                <button className="text-[10px] font-black text-gray-600 hover:text-white uppercase tracking-widest transition-colors italic" onClick={() => setStep(3)}>Abort Step</button>
                                <div className="flex items-center gap-6">
                                    <button className="text-[10px] font-black text-gray-500 hover:text-white uppercase tracking-[0.2em] transition-all italic" onClick={() => navigate('/org/dashboard')}>Bypass for now</button>
                                    <button
                                        onClick={handleDocUpload}
                                        disabled={!docFile || docMutation.isPending}
                                        className="px-10 py-5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-3xl text-[10px] font-black uppercase tracking-[0.2em] shadow-xl shadow-indigo-600/30 transition-all flex items-center gap-4 disabled:opacity-50"
                                    >
                                        {docMutation.isPending ? <Loader2 className="animate-spin" size={18} /> : <><ShieldCheck size={18} /> Transmit & Finalize</>}
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
}
