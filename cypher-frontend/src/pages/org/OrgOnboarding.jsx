import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { orgsApi, authApi, usersApi } from '../../api';
import { useAuthStore } from '../../store/authStore';
import { toast } from 'react-toastify';

import {
    Building2, Globe, FileText, CreditCard, ShieldCheck,
    Upload, Loader2, ArrowRight, CheckCircle2, ScanFace, AlertCircle,
    QrCode, Mail, MessageCircle, Phone, X, Trash2
} from 'lucide-react';
import CountryDropdown from '../../components/CountryDropdown';
import { PremiumCard } from '../../components/PremiumUI';

const INDUSTRIES = [
    'FinTech', 'Healthcare', 'E-Commerce', 'SaaS / Software',
    'Government', 'Defense', 'Telecommunications', 'Education',
    'Media & Entertainment', 'Banking', 'Insurance', 'Logistics',
    'Cybersecurity', 'Crypto / Web3', 'Other',
];

const COUNTRIES = [
    { name: 'United States', dial: '+1', digits: 10 },
    { name: 'United Kingdom', dial: '+44', digits: 10 },
    { name: 'Egypt', dial: '+20', digits: 10 },
    { name: 'Canada', dial: '+1', digits: 10 },
    { name: 'Germany', dial: '+49', digits: 11 },
    { name: 'France', dial: '+33', digits: 9 },
    { name: 'India', dial: '+91', digits: 10 },
    { name: 'China', dial: '+86', digits: 11 },
    { name: 'Japan', dial: '+81', digits: 10 },
    { name: 'Brazil', dial: '+55', digits: 11 },
    { name: 'Saudi Arabia', dial: '+966', digits: 9 },
    { name: 'UAE', dial: '+971', digits: 9 },
];

const MFA_METHODS = [
    { id: 'TOTP', label: 'Authenticator', icon: QrCode, desc: 'Google/Authy app' },
    { id: 'EMAIL', label: 'Email OTP', icon: Mail, desc: 'Code to your email' },
    { id: 'SMS', label: 'SMS / Text', icon: MessageCircle, desc: 'Code to your phone' },
];

const DOC_TYPES = [
    'Certificate of Incorporation',
    'Business License',
    'Tax Document',
    'Other',
];

const TOTAL_STEPS = 4; // 2FA, profile, legal/finance, documents

export default function OrgOnboarding() {
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const { user, setUser } = useAuthStore();
    const [step, setStep] = useState(1);
    const [documents, setDocuments] = useState([]); // { file, type }[]
    const [isUploadingDocs, setIsUploadingDocs] = useState(false);
    const fileInputRef = useRef(null);

    const [isUploadingLogo, setIsUploadingLogo] = useState(false);
    const logoInputRef = useRef(null);

    const [profile, setProfile] = useState({
        logo_url: '',
        website: '',
        industry: '',
        description: '',
        country: '',
    });

    const handleLogoUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        try {
            setIsUploadingLogo(true);
            const res = await usersApi.uploadProfilePicture(file);
            pf('logo_url', res.data.profile_pic_url);
            toast.success('Logo uploaded!');
        } catch (err) {
            toast.error(err.userMessage || 'Failed to upload logo');
        } finally {
            setIsUploadingLogo(false);
            if (logoInputRef.current) logoInputRef.current.value = '';
        }
    };

    const [legal, setLegal] = useState({
        legal_company_name: '',
        registration_number: '',
        registered_address: '',
        legal_representative_name: '',
        billing_contact_email: '',
        tax_id: '',
    });

    // MFA States
    const [mfaMethod, setMfaMethod] = useState(null);
    const [totpData, setTotpData] = useState(null);
    const [mfaConfirmCode, setMfaConfirmCode] = useState('');
    const [isActivatingMfa, setIsActivatingMfa] = useState(false);

    // SMS Flow States
    const [phoneDigits, setPhoneDigits] = useState(['', '', '', '', '', '', '', '', '', '']);
    const [country, setCountry] = useState(COUNTRIES[0]);
    const [isSavingPhone, setIsSavingPhone] = useState(false);
    const [isVerifyingPhone, setIsVerifyingPhone] = useState(false);
    const [otpCode, setOtpCode] = useState(['', '', '', '', '', '']);
    const [verifyingPhoneNumber, setVerifyingPhoneNumber] = useState('');

    // Fetch org details
    const { data: org } = useQuery({
        queryKey: ['my-org'],
        queryFn: () => orgsApi.getMy().then(r => r.data),
        staleTime: 0,
    });

    // Save onboarding profile mutation
    const onboardingMutation = useMutation({
        mutationFn: (data) => orgsApi.completeOnboarding(org.organization_id, data),
        onSuccess: () => {
            queryClient.invalidateQueries(['my-org']);
            toast.success('Organization profile saved!');
            setStep(4); // move to doc upload step
        },
        onError: (err) => toast.error(err.userMessage || 'Failed to save profile'),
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

    const handleDocUpload = async () => {
        if (documents.length === 0) return;
        const typeMap = {
            'Certificate of Incorporation': 'BUSINESS_REG',
            'Business License': 'BUSINESS_REG',
            'Tax Document': 'NATIONAL_ID',
            'Other': 'OTHER',
        };
        try {
            setIsUploadingDocs(true);
            for (const doc of documents) {
                const backendType = typeMap[doc.type] || 'OTHER';
                await usersApi.uploadDocument(backendType, doc.file);
            }
            await orgsApi.submitForVerification(org.organization_id);
            toast.success('Documents submitted for review! Our team will verify your organization shortly.');
            navigate('/org/dashboard');
        } catch (err) {
            toast.error(err.userMessage || err.message || 'Failed to upload documents');
        } finally {
            setIsUploadingDocs(false);
        }
    };

    const pf = (field, value) => setProfile(p => ({ ...p, [field]: value }));
    const lf = (field, value) => setLegal(l => ({ ...l, [field]: value }));

    // ── MFA Handlers ───────────────────────────────────────────────────────────

    const handleEnableTOTP = async () => {
        try {
            setIsActivatingMfa(true);
            setMfaConfirmCode('');
            const res = await authApi.enableMfa();
            setTotpData(res.data);
            setMfaMethod('TOTP');
        } catch (err) {
            toast.error(err.userMessage || 'Failed to initialize Authenticator setup.');
        } finally {
            setIsActivatingMfa(false);
        }
    };

    const handleConfirmTOTP = async () => {
        if (mfaConfirmCode.length !== 6) return;
        try {
            setIsActivatingMfa(true);
            await authApi.confirmMfa(mfaConfirmCode);
            toast.success('Authenticator MFA activated!');
            setStep(2);
        } catch (err) {
            toast.error(err.userMessage || 'Invalid OTP code.');
        } finally {
            setIsActivatingMfa(false);
        }
    };

    const handleEnableEmailMfa = async () => {
        try {
            setIsActivatingMfa(true);
            await authApi.enableMfaEmail();
            toast.success('Email MFA activated!');
            setStep(2);
        } catch (err) {
            toast.error(err.userMessage || 'Failed to activate Email MFA.');
        } finally {
            setIsActivatingMfa(false);
        }
    };

    const handleEnableSmsMfa = async () => {
        if (user?.phone_number && user?.phone_verified) {
            try {
                setIsActivatingMfa(true);
                await authApi.enableMfaSms();
                toast.success('SMS MFA activated!');
                setStep(2);
            } catch (err) {
                toast.error(err.userMessage || 'Failed to activate SMS MFA.');
            } finally {
                setIsActivatingMfa(false);
            }
            return;
        }
        setMfaMethod('SMS');
        setOtpCode(['', '', '', '', '', '']);
        if (user?.phone_number && !user?.phone_verified) {
            setVerifyingPhoneNumber(user.phone_number);
            setIsVerifyingPhone(true);
            sendVerificationCode(user.phone_number);
        } else {
            setPhoneDigits(['', '', '', '', '', '', '', '', '', '']);
            setIsVerifyingPhone(false);
        }
    };

    const sendVerificationCode = async (phone) => {
        try {
            setIsSavingPhone(true);
            const { sendPhoneOTP } = await import('../../utils/phoneAuth');
            await sendPhoneOTP(phone);
            toast.success('Verification code sent.');
        } catch (err) {
            toast.error(err.message || 'Failed to send verification code.');
        } finally {
            setIsSavingPhone(false);
        }
    };

    const handleSavePhone = async () => {
        const digitsStr = phoneDigits.join('').replace(/\D/g, '');
        if (digitsStr.length < country.digits) {
            toast.error('Please enter a valid phone number.');
            return;
        }
        const fullNumber = country.dial + digitsStr;
        try {
            setIsSavingPhone(true);
            await usersApi.updateMe({ phone_number: fullNumber });
            const res = await usersApi.getMe();
            setUser(res.data);
            const { sendPhoneOTP } = await import('../../utils/phoneAuth');
            await sendPhoneOTP(fullNumber);
            toast.success('Phone number saved. Verification code sent.');
            setVerifyingPhoneNumber(fullNumber);
            setOtpCode(['', '', '', '', '', '']);
            setIsVerifyingPhone(true);
        } catch (err) {
            toast.error(err.userMessage || err.message || 'Failed to save phone number.');
        } finally {
            setIsSavingPhone(false);
        }
    };

    const handleVerifyPhone = async () => {
        const code = otpCode.join('');
        if (code.length !== 6) return;
        try {
            setIsActivatingMfa(true);
            const { confirmPhoneOTP } = await import('../../utils/phoneAuth');
            const firebaseToken = await confirmPhoneOTP(code);
            await authApi.phoneVerifyCheck(firebaseToken);
            toast.success('Phone verified!');
            const res = await usersApi.getMe();
            setUser(res.data);
            await authApi.enableMfaSms();
            toast.success('SMS MFA activated!');
            setStep(2);
        } catch (err) {
            toast.error(err.userMessage || err.message || 'Invalid verification code.');
        } finally {
            setIsActivatingMfa(false);
        }
    };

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
                        <span className="text-xs font-semibold text-indigo-400 uppercase tracking-[0.3em] italic">Organization Setup</span>
                    </div>
                    <h1 className="text-4xl md:text-5xl font-semibold text-white tracking-tighter uppercase italic leading-none">
                        Set Up Your <span className="text-indigo-500">Organization</span>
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
                                {step > i + 1 ? <CheckCircle2 size={16} className="text-emerald-400" /> : <span className={`text-xs font-semibold ${step === i + 1 ? 'text-white' : 'text-gray-600'}`}>{i + 1}</span>}
                            </div>
                            <span className={`text-xs font-semibold uppercase tracking-widest absolute -bottom-8 whitespace-nowrap ${step === i + 1 ? 'text-indigo-400' : 'text-gray-700'}`}>
                                {['Security', 'Profile', 'Legal', 'Documents'][i]}
                            </span>
                        </div>
                    ))}
                </div>

                {step === 'SUCCESS' && (
                    <div className="reveal-up text-center py-24">
                        <CheckCircle2 size={64} className="mx-auto text-emerald-500 mb-6" />
                        <h2 className="text-2xl font-bold mb-4">Setup Complete</h2>
                    </div>
                )}

                <div className="relative">
                    {/* STEP 1: 2FA / MFA Setup */}
                    {step === 1 && (
                        <div className="reveal-up max-w-2xl mx-auto">
                            <PremiumCard title="Secure Your Account" icon={ShieldCheck}>
                                <div className="space-y-8 py-6">
                                    {!mfaMethod ? (
                                        <div className="space-y-8">
                                            <div className="text-center space-y-4">
                                                <div className="inline-flex h-24 w-24 items-center justify-center rounded-[32px] bg-indigo-500/10 border border-indigo-500/20 mx-auto group">
                                                    <ShieldCheck className="h-10 w-10 text-indigo-400 group-hover:scale-110 transition-transform" />
                                                </div>
                                                <p className="text-sm text-gray-400 max-w-md mx-auto font-medium italic leading-relaxed">
                                                    Protect your organization account with an additional layer of security. This is optional but highly recommended.
                                                </p>
                                            </div>
                                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                                {MFA_METHODS.map((method) => (
                                                    <button
                                                        key={method.id}
                                                        onClick={() => {
                                                            if (method.id === 'TOTP') handleEnableTOTP();
                                                            else if (method.id === 'EMAIL') handleEnableEmailMfa();
                                                            else if (method.id === 'SMS') handleEnableSmsMfa();
                                                        }}
                                                        disabled={isActivatingMfa}
                                                        className="flex flex-col items-center gap-4 p-6 bg-white/5 border border-white/5 rounded-[32px] hover:border-indigo-500/30 hover:bg-indigo-500/5 transition-all text-center group disabled:opacity-50"
                                                    >
                                                        <div className="w-14 h-14 bg-white/5 rounded-2xl flex items-center justify-center text-indigo-400 group-hover:scale-110 transition-transform">
                                                            <method.icon size={24} />
                                                        </div>
                                                        <div>
                                                            <div className="text-xs font-bold text-white uppercase tracking-widest">{method.label}</div>
                                                            <div className="text-[10px] text-gray-500 mt-1 font-medium">{method.desc}</div>
                                                        </div>
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    ) : mfaMethod === 'TOTP' && totpData ? (
                                        <div className="space-y-8 text-center">
                                            <div className="space-y-2">
                                                <h3 className="text-xl font-bold text-white uppercase tracking-widest italic">Setup Authenticator</h3>
                                                <p className="text-xs text-gray-500 font-medium">Scan this QR code with Google Authenticator or Authy</p>
                                            </div>
                                            <div className="flex justify-center">
                                                <div className="p-4 bg-white rounded-3xl shadow-2xl shadow-indigo-500/10">
                                                    <img src={totpData.qr_code} alt="QR Code" className="w-48 h-48" />
                                                </div>
                                            </div>
                                            <div className="max-w-xs mx-auto space-y-4">
                                                <input
                                                    type="text"
                                                    maxLength={6}
                                                    value={mfaConfirmCode}
                                                    onChange={(e) => setMfaConfirmCode(e.target.value.replace(/\D/g, ''))}
                                                    placeholder="Enter 6-digit code"
                                                    className="w-full bg-black/60 border border-white/5 rounded-2xl px-6 py-4 text-center text-2xl font-mono tracking-[0.5em] text-indigo-400 focus:border-indigo-500 outline-none"
                                                />
                                                <div className="flex gap-3">
                                                    <button onClick={() => {
                                                        setMfaMethod(null);
                                                        toast.info('You can always set up Two-Factor Authentication later from your Account Settings.');
                                                    }} className="flex-1 py-4 text-xs font-bold uppercase tracking-widest text-gray-500 hover:text-white transition-colors">Cancel</button>
                                                    <button
                                                        onClick={handleConfirmTOTP}
                                                        disabled={mfaConfirmCode.length !== 6 || isActivatingMfa}
                                                        className="flex-[2] py-4 bg-indigo-600 hover:bg-indigo-500 rounded-2xl text-xs font-bold uppercase tracking-widest text-white shadow-lg shadow-indigo-600/20 disabled:opacity-50 transition-all"
                                                    >
                                                        {isActivatingMfa ? <Loader2 className="h-4 w-4 animate-spin mx-auto" /> : 'Confirm & Activate'}
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    ) : mfaMethod === 'SMS' ? (
                                        <div className="space-y-8">
                                            <div className="text-center space-y-2">
                                                <h3 className="text-xl font-bold text-white uppercase tracking-widest italic">Setup SMS MFA</h3>
                                                <p className="text-xs text-gray-500 font-medium">
                                                    {!isVerifyingPhone ? 'Phone number required for SMS MFA' : `Verification code sent to ${verifyingPhoneNumber}`}
                                                </p>
                                            </div>

                                            {!isVerifyingPhone ? (
                                                <div className="max-w-md mx-auto space-y-6">
                                                    <div className="space-y-4">
                                                        <div className="flex gap-3">
                                                            <div className="w-1/3">
                                                                <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-2 ml-1">Code</label>
                                                                <select
                                                                    value={country.name}
                                                                    onChange={(e) => setCountry(COUNTRIES.find(c => c.name === e.target.value))}
                                                                    className="w-full bg-black/60 border border-white/5 rounded-2xl px-4 py-4 text-sm font-bold text-white outline-none focus:border-indigo-500 transition-all appearance-none"
                                                                >
                                                                    {COUNTRIES.map(c => <option key={c.name} value={c.name}>{c.dial} {c.name}</option>)}
                                                                </select>
                                                            </div>
                                                            <div className="flex-1">
                                                                <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-2 ml-1">Number</label>
                                                                <div className="flex gap-1.5">
                                                                    {phoneDigits.map((digit, idx) => (
                                                                        <input
                                                                            key={idx}
                                                                            type="text"
                                                                            maxLength={1}
                                                                            value={digit}
                                                                            onChange={(e) => {
                                                                                const val = e.target.value.replace(/\D/g, '');
                                                                                const newDigits = [...phoneDigits];
                                                                                newDigits[idx] = val;
                                                                                setPhoneDigits(newDigits);
                                                                                if (val && e.target.nextSibling) e.target.nextSibling.focus();
                                                                            }}
                                                                            onKeyDown={(e) => {
                                                                                if (e.key === 'Backspace' && !phoneDigits[idx] && e.target.previousSibling) {
                                                                                    e.target.previousSibling.focus();
                                                                                }
                                                                            }}
                                                                            className="w-full bg-black/60 border border-white/5 rounded-xl py-3 text-center text-lg font-bold text-white focus:border-indigo-500 outline-none transition-all"
                                                                        />
                                                                    ))}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div className="flex gap-3 pt-4">
                                                        <button onClick={() => { 
                                                            setMfaMethod(null); 
                                                            setIsVerifyingPhone(false); 
                                                            setIsSavingPhone(false); 
                                                            toast.info('You can always set up Two-Factor Authentication later from your Account Settings.');
                                                        }} className="flex-1 py-4 text-xs font-bold uppercase tracking-widest text-gray-500 hover:text-white transition-colors">Cancel</button>
                                                        <button
                                                            onClick={handleSavePhone}
                                                            disabled={isSavingPhone}
                                                            className="flex-[2] py-4 bg-indigo-600 hover:bg-indigo-500 rounded-2xl text-xs font-bold uppercase tracking-widest text-white shadow-lg shadow-indigo-600/20 transition-all"
                                                        >
                                                            {isSavingPhone ? <Loader2 className="h-4 w-4 animate-spin mx-auto" /> : 'Send Code'}
                                                        </button>
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="max-w-md mx-auto space-y-8">
                                                    <div className="flex gap-2 justify-center">
                                                        {otpCode.map((digit, idx) => (
                                                            <input
                                                                key={idx}
                                                                type="text"
                                                                maxLength={1}
                                                                value={digit}
                                                                onChange={(e) => {
                                                                    const val = e.target.value.replace(/\D/g, '');
                                                                    const newOtp = [...otpCode];
                                                                    newOtp[idx] = val;
                                                                    setOtpCode(newOtp);
                                                                    if (val && e.target.nextSibling) e.target.nextSibling.focus();
                                                                }}
                                                                onKeyDown={(e) => {
                                                                    if (e.key === 'Backspace' && !otpCode[idx] && e.target.previousSibling) {
                                                                        e.target.previousSibling.focus();
                                                                    }
                                                                }}
                                                                className="w-12 h-16 bg-black/60 border border-white/5 rounded-2xl text-center text-2xl font-bold text-indigo-400 focus:border-indigo-500 outline-none transition-all"
                                                            />
                                                        ))}
                                                    </div>
                                                    <div className="flex flex-col gap-4">
                                                        <button
                                                            onClick={handleVerifyPhone}
                                                            disabled={otpCode.join('').length !== 6 || isActivatingMfa}
                                                            className="w-full py-5 bg-indigo-600 hover:bg-indigo-500 rounded-[28px] text-xs font-bold uppercase tracking-[0.2em] text-white shadow-xl shadow-indigo-600/20 disabled:opacity-50 transition-all"
                                                        >
                                                            {isActivatingMfa ? <Loader2 className="h-4 w-4 animate-spin mx-auto" /> : 'Verify & Activate SMS MFA'}
                                                        </button>
                                                        <button onClick={() => { setIsVerifyingPhone(false); setIsSavingPhone(false); }} className="text-[10px] font-bold text-gray-500 uppercase tracking-widest hover:text-white transition-colors">Wrong number? Go back</button>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    ) : null}
                                </div>
                            </PremiumCard>

                            <div className="mt-12 flex justify-end items-center px-6">
                                <div className="flex items-center gap-4">
                                    <button className="text-xs font-semibold text-gray-600 hover:text-white uppercase tracking-widest transition-colors italic px-6 py-3 rounded-2xl border border-white/10 hover:bg-white/5" onClick={handleSkipToDashboard}>Skip Setup</button>
                                    <button
                                        onClick={() => setStep(2)}
                                        className="px-10 py-5 bg-white text-black hover:bg-indigo-500 hover:text-white rounded-3xl text-xs font-semibold uppercase tracking-widest transition-all flex items-center gap-4 shadow-lg shadow-white/10 hover:shadow-indigo-500/20"
                                    >
                                        Proceed <ArrowRight size={18} />
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* STEP 2: Company Profile */}
                    {step === 2 && (
                        <div className="reveal-up max-w-3xl mx-auto pb-24">
                            <PremiumCard title="Basic Information" icon={Building2}>
                                <div className="space-y-8 py-6">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                        <div className="space-y-3">
                                            <label className="block text-xs font-semibold text-indigo-400 uppercase tracking-widest ml-4 italic">Organization Logo</label>
                                            <div className="flex flex-col gap-3">
                                                {profile.logo_url && (
                                                    <img src={profile.logo_url} alt="Logo" className="h-16 w-16 rounded-2xl object-cover border border-white/10" />
                                                )}
                                                <input ref={logoInputRef} type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
                                                <button
                                                    onClick={() => logoInputRef.current?.click()}
                                                    disabled={isUploadingLogo}
                                                    className="w-full bg-black/60 border border-white/5 rounded-3xl p-5 text-sm text-left text-gray-400 font-semibold hover:border-indigo-500/50 transition-all flex items-center justify-between"
                                                >
                                                    {isUploadingLogo ? 'Uploading...' : 'Upload Logo Image'}
                                                    <Upload size={18} className="text-indigo-400" />
                                                </button>
                                            </div>
                                        </div>
                                        <div className="space-y-3">
                                            <label className="block text-xs font-semibold text-indigo-400 uppercase tracking-widest ml-4 italic">Website *</label>
                                            <input
                                                value={profile.website}
                                                onChange={e => pf('website', e.target.value)}
                                                className="w-full bg-black/60 border border-white/5 rounded-3xl p-5 text-sm text-white font-semibold outline-none focus:border-indigo-500/50 transition-all placeholder-gray-800"
                                                placeholder="https://node.io"
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-4">
                                        <label className="block text-xs font-semibold text-indigo-400 uppercase tracking-widest ml-4 italic">Industry *</label>
                                        <div className="flex flex-wrap gap-2 px-2">
                                            {INDUSTRIES.map(ind => (
                                                <button
                                                    key={ind}
                                                    type="button"
                                                    onClick={() => pf('industry', ind)}
                                                    className={`px-5 py-2.5 rounded-full border text-xs font-semibold uppercase tracking-wider transition-all ${
                                                        profile.industry === ind
                                                            ? 'border-indigo-500 bg-indigo-500/20 text-white shadow-[0_0_15px_rgba(79,70,229,0.2)]'
                                                            : 'border-white/5 bg-white/5 text-gray-500 hover:border-white/20 hover:text-white'
                                                    }`}
                                                >{ind}</button>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="space-y-3">
                                        <label className="block text-xs font-semibold text-indigo-400 uppercase tracking-widest ml-4 italic">Country</label>
                                        <CountryDropdown
                                            value={profile.country}
                                            onChange={v => pf('country', v)}
                                        />
                                    </div>

                                    <div className="space-y-3">
                                        <label className="block text-xs font-semibold text-indigo-400 uppercase tracking-widest ml-4 italic">Description *</label>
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
                                <button className="text-xs font-semibold text-gray-600 hover:text-white uppercase tracking-widest transition-colors italic px-6 py-3 rounded-2xl border border-white/10 hover:bg-white/5" onClick={() => setStep(1)}>Back</button>
                                <button
                                    onClick={() => setStep(3)}
                                    className="px-10 py-5 bg-white text-black hover:bg-indigo-500 hover:text-white rounded-3xl text-xs font-semibold uppercase tracking-widest transition-all flex items-center gap-4 shadow-lg shadow-white/10 hover:shadow-indigo-500/20"
                                >
                                    {(!profile.website || !profile.industry || !profile.description) ? 'Skip' : 'Proceed'} <ArrowRight size={18} />
                                </button>
                            </div>
                        </div>
                    )}

                    {/* STEP 3: Legal & Financial */}
                    {step === 3 && (
                        <div className="reveal-up max-w-3xl mx-auto pb-24">
                            <PremiumCard title="Legal Information" icon={CreditCard}>
                                <div className="space-y-8 py-6">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                        <div className="space-y-3">
                                            <label className="block text-xs font-semibold text-indigo-400 uppercase tracking-widest ml-4 italic">Legal Entity Name *</label>
                                            <input value={legal.legal_company_name} onChange={e => lf('legal_company_name', e.target.value)} className="w-full bg-black/60 border border-white/5 rounded-3xl p-5 text-sm text-white font-semibold outline-none focus:border-indigo-500/50 transition-all placeholder-gray-800" placeholder="ACME CORPORATION INC." />
                                        </div>
                                        <div className="space-y-3">
                                            <label className="block text-xs font-semibold text-indigo-400 uppercase tracking-widest ml-4 italic">Registration Number</label>
                                            <input value={legal.registration_number} onChange={e => lf('registration_number', e.target.value)} className="w-full bg-black/60 border border-white/5 rounded-3xl p-5 text-sm text-white font-semibold outline-none focus:border-indigo-500/50 transition-all placeholder-gray-800" placeholder="CRN_48291..." />
                                        </div>
                                    </div>

                                    <div className="space-y-3">
                                        <label className="block text-xs font-semibold text-indigo-400 uppercase tracking-widest ml-4 italic">Headquarters Address *</label>
                                        <input value={legal.registered_address} onChange={e => lf('registered_address', e.target.value)} className="w-full bg-black/60 border border-white/5 rounded-3xl p-5 text-sm text-white font-semibold outline-none focus:border-indigo-500/50 transition-all placeholder-gray-800" placeholder="123 SECTOR-7, TECH HUB..." />
                                    </div>

                                    <div className="space-y-3">
                                        <label className="block text-xs font-semibold text-indigo-400 uppercase tracking-widest ml-4 italic">Legal Representative *</label>
                                        <input value={legal.legal_representative_name} onChange={e => lf('legal_representative_name', e.target.value)} className="w-full bg-black/60 border border-white/5 rounded-3xl p-5 text-sm text-white font-semibold outline-none focus:border-indigo-500/50 transition-all placeholder-gray-800" placeholder="FULL LEGAL NAME" />
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                        <div className="space-y-3">
                                            <label className="block text-xs font-semibold text-indigo-400 uppercase tracking-widest ml-4 italic">Billing Email</label>
                                            <input value={legal.billing_contact_email} onChange={e => lf('billing_contact_email', e.target.value)} className="w-full bg-black/60 border border-white/5 rounded-3xl p-5 text-sm text-white font-semibold outline-none focus:border-indigo-500/50 transition-all placeholder-gray-800" type="email" placeholder="BILLING@NODE.IO" />
                                        </div>
                                        <div className="space-y-3">
                                            <label className="block text-xs font-semibold text-indigo-400 uppercase tracking-widest ml-4 italic">Tax ID</label>
                                            <input value={legal.tax_id} onChange={e => lf('tax_id', e.target.value)} className="w-full bg-black/60 border border-white/5 rounded-3xl p-5 text-sm text-white font-semibold outline-none focus:border-indigo-500/50 transition-all placeholder-gray-800" placeholder="VAT / TAX_ID" />
                                        </div>
                                    </div>
                                </div>
                            </PremiumCard>

                            <div className="mt-12 flex justify-between items-center px-6">
                                <button className="text-xs font-semibold text-gray-600 hover:text-white uppercase tracking-widest transition-colors italic px-6 py-3 rounded-2xl border border-white/10 hover:bg-white/5" onClick={() => setStep(2)}>Back</button>
                                <button
                                    onClick={() => {
                                        if (!legal.legal_company_name || !legal.registered_address || !legal.legal_representative_name) {
                                            setStep(4);
                                        } else {
                                            handleSaveProfile();
                                        }
                                    }}
                                    disabled={onboardingMutation.isPending}
                                    className="px-12 py-5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-3xl text-xs font-semibold uppercase tracking-widest shadow-xl shadow-indigo-600/30 transition-all flex items-center gap-4 disabled:opacity-50"
                                >
                                    {onboardingMutation.isPending ? <Loader2 className="animate-spin" size={18} /> : (
                                        (!legal.legal_company_name || !legal.registered_address || !legal.legal_representative_name)
                                        ? <><ArrowRight size={18} /> Skip</>
                                        : <><ArrowRight size={18} /> Save Legal Info</>
                                    )}
                                </button>
                            </div>
                        </div>
                    )}

                    {/* STEP 4: Document Upload */}
                    {step === 4 && (
                        <div className="reveal-up max-w-2xl mx-auto pb-24">
                            <PremiumCard title="Verification Documents" icon={FileText}>
                                <div className="space-y-8 py-6">
                                    <p className="text-sm text-gray-400 font-medium italic text-center">
                                        Upload official documentation to verify your organization. You can add multiple files.
                                    </p>

                                    {/* Upload Trigger */}
                                    <div
                                        className="relative group cursor-pointer"
                                        onClick={() => fileInputRef.current?.click()}
                                    >
                                        <div className="rounded-[40px] border-2 border-dashed border-white/5 bg-white/5 hover:border-indigo-500/20 hover:bg-indigo-500/5 transition-all p-12 flex flex-col items-center gap-6">
                                            <div className="w-16 h-16 rounded-[24px] bg-white/5 flex items-center justify-center group-hover:scale-110 transition-transform">
                                                <Upload className="h-8 w-8 text-indigo-400" />
                                            </div>
                                            <div className="space-y-2 text-center">
                                                <div className="text-xs font-semibold text-white uppercase tracking-widest">Add Document</div>
                                                <p className="text-xs text-gray-600 font-semibold uppercase tracking-widest">PDF / IMAGE (MAX 10MB)</p>
                                            </div>
                                        </div>
                                        <input
                                            ref={fileInputRef}
                                            type="file"
                                            accept="application/pdf,image/jpeg,image/png,image/webp"
                                            className="hidden"
                                            onChange={e => {
                                                const file = e.target.files[0];
                                                if (file) {
                                                    setDocuments(prev => [...prev, { file, type: DOC_TYPES[0] }]);
                                                }
                                                if (fileInputRef.current) fileInputRef.current.value = '';
                                            }}
                                        />
                                    </div>

                                    {/* Document List */}
                                    {documents.length > 0 && (
                                        <div className="space-y-3">
                                            {documents.map((doc, idx) => (
                                                <div key={idx} className="flex items-center gap-4 p-4 rounded-[24px] bg-white/5 border border-white/5">
                                                    <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center shrink-0">
                                                        <FileText className="h-5 w-5 text-emerald-400" />
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <div className="text-xs font-semibold text-white truncate">{doc.file.name}</div>
                                                        <div className="text-[10px] text-gray-500">{(doc.file.size / 1024 / 1024).toFixed(2)} MB</div>
                                                    </div>
                                                    <select
                                                        value={doc.type}
                                                        onChange={(e) => {
                                                            const newDocs = [...documents];
                                                            newDocs[idx].type = e.target.value;
                                                            setDocuments(newDocs);
                                                        }}
                                                        className="bg-black/40 border border-white/5 rounded-xl px-3 py-2 text-xs font-semibold text-white outline-none focus:border-indigo-500 transition-all"
                                                    >
                                                        {DOC_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                                                    </select>
                                                    <button
                                                        onClick={() => setDocuments(prev => prev.filter((_, i) => i !== idx))}
                                                        className="p-2 rounded-xl bg-white/5 hover:bg-red-500/10 text-gray-500 hover:text-red-400 transition-all"
                                                    >
                                                        <Trash2 size={14} />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    <div className="p-6 rounded-[32px] bg-amber-500/5 border border-amber-500/20 flex items-start gap-4 text-left">
                                        <AlertCircle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                                        <p className="text-xs text-amber-400 font-medium italic leading-relaxed">
                                            Verification usually completes within <span className="text-white font-extrabold underline decoration-white/20 underline-offset-4">24-48 hours</span>. You will have full dashboard access in restricted mode during review.
                                        </p>
                                    </div>
                                </div>
                            </PremiumCard>

                            <div className="mt-12 flex justify-between items-center px-6">
                                <button className="text-xs font-semibold text-gray-600 hover:text-white uppercase tracking-widest transition-colors italic px-6 py-3 rounded-2xl border border-white/10 hover:bg-white/5" onClick={() => setStep(3)}>Back</button>
                                <div className="flex items-center gap-6">
                                    <button className="text-xs font-semibold text-gray-500 hover:text-white uppercase tracking-widest transition-all italic" onClick={() => navigate('/org/dashboard')}>Skip</button>
                                    <button
                                        onClick={handleDocUpload}
                                        disabled={documents.length === 0 || isUploadingDocs}
                                        className="px-10 py-5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-3xl text-xs font-semibold uppercase tracking-widest shadow-xl shadow-indigo-600/30 transition-all flex items-center gap-4 disabled:opacity-50"
                                    >
                                        {isUploadingDocs ? <Loader2 className="animate-spin" size={18} /> : <><ShieldCheck size={18} /> Submit & Complete</>}
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
