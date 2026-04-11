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
        <div className="min-h-screen bg-slate-900 flex flex-col items-center text-white p-6 pt-12 font-sans">
            <div className="w-full max-w-4xl">
                {/* Progress Bar */}
                <div className="flex justify-center mb-10 gap-2">
                    {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
                        <div
                            key={i}
                            className={`h-1.5 rounded-full transition-all duration-300 ${
                                step === i + 1 ? 'w-12 bg-indigo-500' :
                                step > i + 1 ? 'w-8 bg-indigo-500/50' :
                                'w-8 bg-slate-700'
                            }`}
                        />
                    ))}
                </div>

                <AnimatePresence mode="wait">

                    {/* STEP 1: KYC Gate */}
                    {step === 1 && (
                        <motion.div key="step1" variants={stepVariants} initial="hidden" animate="visible" exit="exit" className="space-y-8 max-w-2xl mx-auto">
                            <div className="text-center space-y-3">
                                <div className="inline-flex h-20 w-20 items-center justify-center rounded-full bg-indigo-500/10 border border-indigo-500/30 mx-auto mb-4">
                                    <ScanFace className="h-10 w-10 text-indigo-400" />
                                </div>
                                <h1 className="text-3xl font-bold">First, verify your identity</h1>
                                <p className="text-gray-400 max-w-lg mx-auto">
                                    Before you set up your organization, we need to verify that you're a real person. This protects everyone on the platform.
                                </p>
                            </div>

                            {isKycVerified ? (
                                <div className="card p-6 flex items-center gap-4 border-green-500/30 bg-green-500/5">
                                    <CheckCircle2 className="h-8 w-8 text-green-400 shrink-0" />
                                    <div>
                                        <p className="font-semibold text-green-300">Identity Verified</p>
                                        <p className="text-sm text-gray-400 mt-0.5">Your personal KYC is complete. You can proceed.</p>
                                    </div>
                                </div>
                            ) : showKYCWizard ? (
                                <div className="card p-0 overflow-hidden">
                                    <KYCWizard
                                        onComplete={() => { setShowKYCWizard(false); queryClient.invalidateQueries(['kyc-status']); }}
                                        onCancel={() => setShowKYCWizard(false)}
                                    />
                                </div>
                            ) : (
                                <div className="card p-8 space-y-4 text-center">
                                    <p className="text-gray-400">Your identity hasn't been verified yet. Click below to start the quick 2-minute verification.</p>
                                    <button onClick={() => setShowKYCWizard(true)} className="btn-primary px-6 py-3 flex items-center gap-2 mx-auto">
                                        <ScanFace className="h-4 w-4" />
                                        Start Identity Verification
                                    </button>
                                </div>
                            )}

                            <div className="flex justify-between items-center fixed bottom-0 left-0 right-0 bg-slate-900 border-t border-slate-800 p-4 px-[10%]">
                                <button className="text-slate-400 hover:text-white px-4 py-2 text-sm" onClick={handleSkipToDashboard}>Skip for now</button>
                                <button
                                    onClick={() => setStep(2)}
                                    disabled={!isKycVerified}
                                    className="btn-primary px-8 py-2.5 rounded-lg font-medium flex items-center gap-2"
                                >
                                    Next <ArrowRight className="h-4 w-4" />
                                </button>
                            </div>
                        </motion.div>
                    )}

                    {/* STEP 2: Company Profile */}
                    {step === 2 && (
                        <motion.div key="step2" variants={stepVariants} initial="hidden" animate="visible" exit="exit" className="space-y-6 max-w-3xl mx-auto pb-24">
                            <div className="text-center space-y-2">
                                <Building2 className="h-12 w-12 text-indigo-400 mx-auto mb-3" />
                                <h1 className="text-3xl font-bold">Set up your company profile</h1>
                                <p className="text-gray-400">This information will appear on your public bug bounty programs.</p>
                            </div>

                            <div className="card p-8 space-y-5">
                                {/* Logo URL */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-1.5">Company Logo URL <span className="text-gray-500">(optional)</span></label>
                                    <input
                                        value={profile.logo_url}
                                        onChange={e => pf('logo_url', e.target.value)}
                                        className="input"
                                        placeholder="https://yourcompany.com/logo.png"
                                    />
                                </div>
                                {/* Website */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-1.5">Website <span className="text-red-400">*</span></label>
                                    <input
                                        value={profile.website}
                                        onChange={e => pf('website', e.target.value)}
                                        className="input"
                                        placeholder="https://yourcompany.com"
                                    />
                                </div>
                                {/* Industry */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-1.5">Industry <span className="text-red-400">*</span></label>
                                    <div className="flex flex-wrap gap-2">
                                        {INDUSTRIES.map(ind => (
                                            <button
                                                key={ind}
                                                type="button"
                                                onClick={() => pf('industry', ind)}
                                                className={`px-3 py-1.5 rounded-full border text-sm transition-colors ${
                                                    profile.industry === ind
                                                        ? 'border-indigo-500 bg-indigo-500/10 text-white'
                                                        : 'border-slate-600 text-slate-400 hover:border-slate-400'
                                                }`}
                                            >{ind}</button>
                                        ))}
                                    </div>
                                </div>
                                {/* Country */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-1.5">Headquarters Country</label>
                                    <input
                                        value={profile.country}
                                        onChange={e => pf('country', e.target.value)}
                                        className="input"
                                        placeholder="e.g. United States"
                                    />
                                </div>
                                {/* Description */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-1.5">Company Description <span className="text-red-400">*</span></label>
                                    <textarea
                                        value={profile.description}
                                        onChange={e => pf('description', e.target.value)}
                                        rows={3}
                                        className="input"
                                        placeholder="Briefly describe your company and what you do..."
                                    />
                                </div>
                            </div>

                            <div className="flex justify-between items-center fixed bottom-0 left-0 right-0 bg-slate-900 border-t border-slate-800 p-4 px-[10%]">
                                <button className="text-slate-400 hover:text-white px-4 py-2" onClick={() => setStep(1)}>Back</button>
                                <button
                                    onClick={() => setStep(3)}
                                    disabled={!profile.website || !profile.industry || !profile.description}
                                    className="btn-primary px-8 py-2.5 rounded-lg font-medium flex items-center gap-2"
                                >
                                    Next <ArrowRight className="h-4 w-4" />
                                </button>
                            </div>
                        </motion.div>
                    )}

                    {/* STEP 3: Legal & Financial */}
                    {step === 3 && (
                        <motion.div key="step3" variants={stepVariants} initial="hidden" animate="visible" exit="exit" className="space-y-6 max-w-3xl mx-auto pb-24">
                            <div className="text-center space-y-2">
                                <CreditCard className="h-12 w-12 text-teal-400 mx-auto mb-3" />
                                <h1 className="text-3xl font-bold">Legal & Billing Details</h1>
                                <p className="text-gray-400">Required for NDAs and Escrow payments. Kept strictly confidential.</p>
                            </div>

                            <div className="card p-8 space-y-5">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-300 mb-1.5">Legal Company Name <span className="text-red-400">*</span></label>
                                        <input value={legal.legal_company_name} onChange={e => lf('legal_company_name', e.target.value)} className="input" placeholder="Acme Corporation Inc." />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-300 mb-1.5">Company Registration Number</label>
                                        <input value={legal.registration_number} onChange={e => lf('registration_number', e.target.value)} className="input" placeholder="Corp Reg # or EIN" />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-1.5">Registered HQ Address <span className="text-red-400">*</span></label>
                                    <input value={legal.registered_address} onChange={e => lf('registered_address', e.target.value)} className="input" placeholder="123 Main St, City, State, ZIP, Country" />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-1.5">Legal Representative Name <span className="text-red-400">*</span></label>
                                    <input value={legal.legal_representative_name} onChange={e => lf('legal_representative_name', e.target.value)} className="input" placeholder="Name of person authorized to issue NDAs" />
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-300 mb-1.5">Billing Contact Email</label>
                                        <input value={legal.billing_contact_email} onChange={e => lf('billing_contact_email', e.target.value)} className="input" type="email" placeholder="billing@company.com" />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-300 mb-1.5">Tax ID / VAT Number</label>
                                        <input value={legal.tax_id} onChange={e => lf('tax_id', e.target.value)} className="input" placeholder="Tax ID or VAT Number" />
                                    </div>
                                </div>
                            </div>

                            <div className="flex justify-between items-center fixed bottom-0 left-0 right-0 bg-slate-900 border-t border-slate-800 p-4 px-[10%]">
                                <button className="text-slate-400 hover:text-white px-4 py-2" onClick={() => setStep(2)}>Back</button>
                                <button
                                    onClick={handleSaveProfile}
                                    disabled={!legal.legal_company_name || !legal.registered_address || !legal.legal_representative_name || onboardingMutation.isPending}
                                    className="btn-primary px-8 py-2.5 rounded-lg font-medium flex items-center gap-2"
                                >
                                    {onboardingMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
                                    Save & Continue
                                </button>
                            </div>
                        </motion.div>
                    )}

                    {/* STEP 4: Document Upload */}
                    {step === 4 && (
                        <motion.div key="step4" variants={stepVariants} initial="hidden" animate="visible" exit="exit" className="space-y-6 max-w-2xl mx-auto pb-24">
                            <div className="text-center space-y-2">
                                <FileText className="h-12 w-12 text-amber-400 mx-auto mb-3" />
                                <h1 className="text-3xl font-bold">Verify Your Company</h1>
                                <p className="text-gray-400">Upload an official document proving your company's legal existence. This unlocks Escrow and program publishing.</p>
                            </div>

                            <div className="card p-6 space-y-4">
                                <div className="rounded-lg border-2 border-dashed border-slate-600 p-8 text-center">
                                    {docFile ? (
                                        <div className="flex items-center justify-between p-3 bg-slate-800 rounded-lg">
                                            <div className="flex items-center gap-3">
                                                <FileText className="h-5 w-5 text-amber-400 shrink-0" />
                                                <span className="text-sm text-gray-300 truncate max-w-[200px]">{docFile.name}</span>
                                            </div>
                                            <button onClick={() => setDocFile(null)} className="text-gray-500 hover:text-red-400">
                                                <X className="h-4 w-4" />
                                            </button>
                                        </div>
                                    ) : (
                                        <>
                                            <Upload className="h-10 w-10 text-slate-500 mx-auto mb-3" />
                                            <p className="text-slate-400 text-sm mb-3">Certificate of Incorporation, Business License, or Authorization Letter</p>
                                            <button
                                                onClick={() => fileInputRef.current?.click()}
                                                className="btn-secondary px-5 py-2 text-sm"
                                            >
                                                Choose File
                                            </button>
                                            <p className="text-xs text-slate-600 mt-2">PDF or image, max 10 MB</p>
                                        </>
                                    )}
                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        accept="application/pdf,image/jpeg,image/png,image/webp"
                                        className="hidden"
                                        onChange={e => setDocFile(e.target.files[0] || null)}
                                    />
                                </div>

                                <div className="flex items-start gap-3 p-4 rounded-lg bg-amber-500/5 border border-amber-500/20">
                                    <AlertCircle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
                                    <p className="text-sm text-amber-300/80">
                                        Our admin team will review your documents within 1–2 business days. You can still explore the dashboard while waiting.
                                    </p>
                                </div>
                            </div>

                            <div className="flex justify-between items-center fixed bottom-0 left-0 right-0 bg-slate-900 border-t border-slate-800 p-4 px-[10%]">
                                <button className="text-slate-400 hover:text-white px-4 py-2" onClick={() => setStep(3)}>Back</button>
                                <div className="flex items-center gap-4">
                                    <button className="text-slate-400 hover:text-white text-sm" onClick={() => navigate('/org/dashboard')}>
                                        Do it later
                                    </button>
                                    <button
                                        onClick={handleDocUpload}
                                        disabled={!docFile || docMutation.isPending}
                                        className="btn-primary px-8 py-2.5 rounded-lg font-medium flex items-center gap-2"
                                    >
                                        {docMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                                        Submit Documents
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
