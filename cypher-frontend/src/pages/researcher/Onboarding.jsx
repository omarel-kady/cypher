import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { usersApi, authApi } from '../../api';
import { useAuthStore } from '../../store/authStore';
import { toast } from 'react-toastify';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2, ArrowRight, ShieldCheck, CheckCircle2, Clock, Hourglass, QrCode, Mail, MessageCircle, ScanFace, Check, RefreshCcw, Phone, X, ShieldOff } from 'lucide-react';
import KYCWizard from '../../components/kyc/KYCWizard';
import CountryDropdown from '../../components/CountryDropdown';

// Assets for steps
const EXPERIENCE_LEVELS = [
    { id: 'Novice', color: 'from-[#b08d7b] to-[#8d6d5c]', label: 'Novice', desc: 'I have experience with a few technologies but I have never hacked before. I am excited to learn more!' },
    { id: 'Starter', color: 'from-[#c26a6a] to-[#a04848]', label: 'Starter', desc: 'I am new to hacking but I\'ve participated in a few CTFs and am building up to starting to make money.' },
    { id: 'Advanced', color: 'from-[#8e9ab5] to-[#6d7994]', label: 'Advanced', desc: 'I\'ve found critical bugs on targets and I am looking to improve my skills to be successful on hardened scope too.' },
    { id: 'Expert', color: 'from-[#d4b95e] to-[#b3983d]', label: 'Expert', desc: 'I am an experienced hacker; making money hacking and experienced enough to hit the top.' },
    { id: 'Legend', color: 'from-[#8cafaa] to-[#6b8e89]', label: 'Legend', desc: 'My skills are legendary. People come to me for mentorship and I am invited to the best programs.' },
];

const FREQUENCIES = [
    { id: 'Full-time', icon: <Hourglass className="h-8 w-8 text-white" />, color: 'bg-pink-600', label: 'Full-time', desc: 'Like a day job' },
    { id: 'Part-time', icon: <Hourglass className="h-8 w-8 text-white" />, color: 'bg-pink-600', label: 'Part-time', desc: 'Weekly, but less than everyday' },
    { id: 'Occasionally', icon: <Clock className="h-8 w-8 text-white" />, color: 'bg-pink-600', label: 'Occasionally', desc: 'Not scheduled; when I have some free time' },
];

const COLLABORATIONS = [
    { id: true, icon: '👍', color: 'bg-teal-600', label: 'Sure!' },
    { id: false, icon: '👎', color: 'bg-rose-600', label: 'No, not now.' },
    { id: null, icon: '🤷‍♂️', color: 'bg-slate-600', label: 'I don\'t know.' },
];

const ASSET_TYPES = [
    'Domain', 'URL', 'IP Address', 'CIDR', 'iOS: App Store', 'iOS: Testflight', 'iOS: .ipa',
    'Android: Play Store', 'Android: .apk', 'Windows: Microsoft Store', 'Source code',
    'Executable', 'Hardware/IoT', 'Smart contract', 'Wildcard', 'AI Model', 'API',
    'AWS Account', 'Azure Account'
];

const VULNERABILITY_TYPES = [
    'XSS', 'SQL Injection', 'CSRF', 'SSRF', 'RCE', 'File Inclusion', 'IDOR',
    'Privilege Escalation', 'Broken Auth', 'Race Condition', 'Deserialization',
    'Buffer Overflow', 'Misconfigured S3', 'IAM Issues', 'Reentrancy', 'Integer Overflow'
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
    { id: 'FACE_ID', label: 'Face ID', icon: ScanFace, desc: 'Biometric scan' },
];

export default function Onboarding() {
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const { user, setUser } = useAuthStore();
    const [step, setStep] = useState(1);

    // Form state
    const [experience, setExperience] = useState(null);
    const [frequency, setFrequency] = useState(null);
    const [collaboration, setCollaboration] = useState(undefined);
    const [assets, setAssets] = useState([]);
    const [noPreferences, setNoPreferences] = useState(false);
    const [vulnerabilities, setVulnerabilities] = useState([]);
    const [noVulnPreferences, setNoVulnPreferences] = useState(false);

    // MFA States
    const [mfaMethod, setMfaMethod] = useState(null); // 'TOTP' | 'EMAIL' | 'SMS' | 'FACE_ID' | null
    const [totpData, setTotpData] = useState(null); // { qr_code, secret }
    const [mfaConfirmCode, setMfaConfirmCode] = useState('');
    const [isActivatingMfa, setIsActivatingMfa] = useState(false);
    const [pendingFaceMfa, setPendingFaceMfa] = useState(false);

    // SMS Flow States
    const [phoneDigits, setPhoneDigits] = useState(['', '', '', '', '', '', '', '', '', '']);
    const [country, setCountry] = useState(COUNTRIES[0]);
    const [isSavingPhone, setIsSavingPhone] = useState(false);
    const [isVerifyingPhone, setIsVerifyingPhone] = useState(false);
    const [otpCode, setOtpCode] = useState(['', '', '', '', '', '']);
    const [phoneVerified, setPhoneVerified] = useState(user?.phone_verified || false);
    const [verifyingPhoneNumber, setVerifyingPhoneNumber] = useState('');

    const markOnboardingComplete = (currentUser) => {
        if (!currentUser) return currentUser;

        return {
            ...currentUser,
            researcher: {
                ...(currentUser.researcher || {}),
                onboarding_completed: true,
            },
        };
    };

    // Completes the whole onboarding process by updating backend flags and navigating away.
    const finishMutation = useMutation({
        mutationFn: async () => {
            // First update skills and interests
            await usersApi.updateMySkillsInterests({
                general: {
                    experienceLevel: experience || '',
                    hackingActivityFrequency: frequency || '',
                    openToCollaboration: collaboration,
                },
                experience: {
                    assetTypes: noPreferences ? [] : assets,
                    vulnerabilityTypes: noVulnPreferences ? [] : vulnerabilities,
                }
            });
            // Then update the profile flag to mark onboarding as complete
            const res = await usersApi.updateMe({ onboarding_completed: true });
            return res.data;
        },
        onMutate: () => {
            const previousUser = useAuthStore.getState().user;
            setUser(markOnboardingComplete(previousUser));
            return { previousUser };
        },
        onSuccess: (data) => {
            const updatedUser = data?.user || useAuthStore.getState().user;
            setUser(markOnboardingComplete(updatedUser));
            queryClient.invalidateQueries({ queryKey: ['me'] });
            toast.success("Welcome to Cypher!");
            navigate('/researcher/dashboard', { replace: true });
        },
        onError: (err, _variables, context) => {
            if (context?.previousUser) setUser(context.previousUser);
            toast.error(err.userMessage || "Failed to complete onboarding.");
        }
    });

    const nextStep = () => setStep(s => s + 1);
    const prevStep = () => setStep(s => s - 1);

    const toggleAsset = (asset) => {
        if (noPreferences) setNoPreferences(false);
        setAssets(prev => prev.includes(asset) ? prev.filter(a => a !== asset) : [...prev, asset]);
    };

    const toggleVulnerability = (vuln) => {
        if (noVulnPreferences) setNoVulnPreferences(false);
        setVulnerabilities(prev => prev.includes(vuln) ? prev.filter(a => a !== vuln) : [...prev, vuln]);
    };

    const handleSkipToDashboard = () => {
        if (finishMutation.isPending) return;
        finishMutation.mutate();
    };

    // The animation variants for step transitions
    const stepVariants = {
        hidden: { opacity: 0, x: 20 },
        visible: { opacity: 1, x: 0, transition: { duration: 0.4 } },
        exit: { opacity: 0, x: -20, transition: { duration: 0.3 } },
    };

    // MFA Handlers
    const handleEnableTOTP = async () => {
        try {
            setIsActivatingMfa(true);
            setMfaConfirmCode('');
            const res = await authApi.enableMfa();
            setTotpData(res.data);
            setMfaMethod('TOTP');
        } catch (err) {
            toast.error(err.userMessage || "Failed to initialize Authenticator setup.");
        } finally {
            setIsActivatingMfa(false);
        }
    };

    const handleConfirmTOTP = async () => {
        if (mfaConfirmCode.length !== 6) return;
        try {
            setIsActivatingMfa(true);
            await authApi.confirmMfa(mfaConfirmCode);
            toast.success("Authenticator MFA activated!");
            nextStep();
        } catch (err) {
            toast.error(err.userMessage || "Invalid OTP code.");
        } finally {
            setIsActivatingMfa(false);
        }
    };

    const handleEnableEmailMfa = async () => {
        try {
            setIsActivatingMfa(true);
            await authApi.enableMfaEmail();
            toast.success("Email MFA activated!");
            nextStep();
        } catch (err) {
            toast.error(err.userMessage || "Failed to activate Email MFA.");
        } finally {
            setIsActivatingMfa(false);
        }
    };

    const handleEnableSmsMfa = async () => {
        if (user?.phone_number && user?.phone_verified) {
            try {
                setIsActivatingMfa(true);
                await authApi.enableMfaSms();
                toast.success("SMS MFA activated!");
                nextStep();
            } catch (err) {
                toast.error(err.userMessage || "Failed to activate SMS MFA.");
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
            toast.success("Verification code sent.");
        } catch (err) {
            toast.error(err.message || "Failed to send verification code.");
        } finally {
            setIsSavingPhone(false);
        }
    };

    const handleSavePhone = async () => {
        const digitsStr = phoneDigits.join('').replace(/\D/g, '');
        if (digitsStr.length < country.digits) {
            toast.error("Please enter a valid phone number.");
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
            toast.success("Phone number saved. Verification code sent.");
            setVerifyingPhoneNumber(fullNumber);
            setOtpCode(['', '', '', '', '', '']);
            setIsVerifyingPhone(true);
        } catch (err) {
            toast.error(err.userMessage || err.message || "Failed to save phone number.");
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
            setPhoneVerified(true);
            toast.success("Phone verified!");
            const res = await usersApi.getMe();
            setUser(res.data);
            await authApi.enableMfaSms();
            toast.success("SMS MFA activated!");
            nextStep();
        } catch (err) {
            toast.error(err.userMessage || err.message || "Invalid verification code.");
        } finally {
            setIsActivatingMfa(false);
        }
    };

    const handleFaceIdSelection = () => {
        if (user?.kyc_status === 'VERIFIED') {
            handleEnableFaceMfa();
        } else {
            setPendingFaceMfa(true);
            setMfaMethod('FACE_ID');
            toast.info("Face ID will be enabled after KYC verification.");
        }
    };

    const handleEnableFaceMfa = async () => {
        try {
            setIsActivatingMfa(true);
            await authApi.enableMfaFace();
            toast.success("Face ID MFA activated!");
            if (step === 6) nextStep();
        } catch (err) {
            toast.error(err.userMessage || "Failed to activate Face ID MFA.");
        } finally {
            setIsActivatingMfa(false);
        }
    };

    const handleKycComplete = async () => {
        if (pendingFaceMfa) {
            await handleEnableFaceMfa();
        }
        handleSkipToDashboard();
    };

    return (
        <div className="min-h-screen bg-slate-900 flex flex-col pt-12 items-center text-white p-6 font-sans">
            <div className="w-full max-w-5xl">
                
                {/* Header Progress indicator */}
                <div className="flex justify-center mb-10 gap-2">
                    {[1,2,3,4,5,6,7].map(st => (
                        <div key={st} className={`h-1.5 rounded-full transition-all duration-300 ${step === st ? 'w-12 bg-indigo-500' : step > st ? 'w-8 bg-indigo-500/50' : 'w-8 bg-slate-700'}`} />
                    ))}
                </div>

                <AnimatePresence mode="wait">
                    {/* STEP 1: Experience */}
                    {step === 1 && (
                        <motion.div key="step1" variants={stepVariants} initial="hidden" animate="visible" exit="exit" className="space-y-8">
                            <div className="text-center space-y-3">
                                <h1 className="text-3xl font-bold">What best describes your hacker experience level?</h1>
                                <p className="text-gray-400">Please select the experience that best describes your expertise level.</p>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                                {EXPERIENCE_LEVELS.map(lvl => (
                                    <div 
                                        key={lvl.id}
                                        onClick={() => setExperience(lvl.id)}
                                        className={`card p-6 flex flex-col items-center text-center cursor-pointer border-2 transition-all duration-200 ${experience === lvl.id ? 'border-indigo-500 bg-indigo-500/10' : 'border-transparent hover:border-slate-600'}`}
                                    >
                                        <div className={`w-24 h-24 rounded-full bg-gradient-to-br ${lvl.color} shadow-lg mb-6 shadow-black/40`} />
                                        <h3 className={`font-semibold text-lg mb-3 ${experience === lvl.id ? 'text-white' : 'text-slate-300'}`}>{lvl.label}</h3>
                                        <p className="text-xs text-slate-400 leading-relaxed">{lvl.desc}</p>
                                    </div>
                                ))}
                            </div>
                            <div className="flex justify-end items-center mt-12 bg-slate-900 border-t border-slate-800 p-4 fixed bottom-0 left-0 right-0 z-10 w-full px-[10%] shrink-0">
                                <div className="flex items-center gap-4">
                                    <button className="text-slate-400 hover:text-white px-4 py-2" onClick={handleSkipToDashboard}>Skip</button>
                                    <button onClick={nextStep} disabled={!experience} className="btn-primary px-8 py-2.5 rounded-lg font-medium flex items-center gap-2">
                                        Next
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    )}

                    {/* STEP 2: Frequency */}
                    {step === 2 && (
                        <motion.div key="step2" variants={stepVariants} initial="hidden" animate="visible" exit="exit" className="space-y-8 max-w-3xl mx-auto">
                            <div className="text-center space-y-3">
                                <h1 className="text-3xl font-bold">How often would you expect to hack for Cypher?</h1>
                                <p className="text-gray-400">Select the time that suits you the best</p>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                {FREQUENCIES.map(freq => (
                                    <div 
                                        key={freq.id}
                                        onClick={() => setFrequency(freq.id)}
                                        className={`card p-8 flex flex-col items-center text-center cursor-pointer border-2 transition-all duration-200 ${frequency === freq.id ? 'border-pink-500 bg-pink-500/5' : 'border-slate-700 hover:border-slate-500'}`}
                                    >
                                        <div className="w-20 h-20 rounded-full border-[6px] border-pink-900 flex items-center justify-center mb-6 overflow-hidden relative">
                                            <div className={`absolute inset-0 m-2 rounded-full ${freq.color} flex items-center justify-center`}>
                                                {freq.icon}
                                            </div>
                                        </div>
                                        <h3 className="font-semibold text-xl mb-2">{freq.label}</h3>
                                        <p className="text-sm text-slate-400">{freq.desc}</p>
                                    </div>
                                ))}
                            </div>
                            <div className="flex justify-between items-center mt-12 bg-slate-900 border-t border-slate-800 p-4 fixed bottom-0 left-0 right-0 z-10 w-full px-[10%] shrink-0">
                                <button className="text-slate-400 hover:text-white px-4 py-2" onClick={prevStep}>Back</button>
                                <button onClick={nextStep} disabled={!frequency} className="btn-primary px-8 py-2.5 rounded-lg font-medium flex items-center gap-2 bg-pink-600 hover:bg-pink-700 outline-pink-500">
                                    Next
                                </button>
                            </div>
                        </motion.div>
                    )}

                    {/* STEP 3: Collaboration */}
                    {step === 3 && (
                        <motion.div key="step3" variants={stepVariants} initial="hidden" animate="visible" exit="exit" className="space-y-8 max-w-3xl mx-auto">
                            <div className="text-center space-y-3">
                                <h1 className="text-3xl font-bold">Would you like to collaborate with other hackers?</h1>
                                <p className="text-gray-400">Let us know if you want to collaborate with other researchers</p>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                {COLLABORATIONS.map(col => (
                                    <div 
                                        key={String(col.id)}
                                        onClick={() => setCollaboration(col.id)}
                                        className={`card p-8 flex flex-col items-center text-center cursor-pointer border-2 transition-all duration-200 ${collaboration === col.id ? 'border-teal-500 bg-teal-500/5' : 'border-slate-700 hover:border-slate-500'}`}
                                    >
                                        <div className="w-20 h-20 rounded-full border-[6px] bg-slate-800 border-slate-700 flex items-center justify-center mb-6 overflow-hidden relative shadow-lg">
                                            <div className={`absolute inset-0 m-1 rounded-full ${col.color} flex items-center justify-center text-3xl`}>
                                                {col.icon}
                                            </div>
                                        </div>
                                        <h3 className="font-semibold text-xl">{col.label}</h3>
                                    </div>
                                ))}
                            </div>
                            <div className="flex justify-between items-center mt-12 bg-slate-900 border-t border-slate-800 p-4 fixed bottom-0 left-0 right-0 z-10 w-full px-[10%] shrink-0">
                                <button className="text-slate-400 hover:text-white px-4 py-2" onClick={prevStep}>Back</button>
                                <button onClick={nextStep} disabled={collaboration === undefined} className="btn-primary px-8 py-2.5 rounded-lg font-medium flex items-center gap-2 bg-teal-600 hover:bg-teal-700 outline-teal-500">
                                    Next
                                </button>
                            </div>
                        </motion.div>
                    )}

                    {/* STEP 4: Asset Types */}
                    {step === 4 && (
                        <motion.div key="step4" variants={stepVariants} initial="hidden" animate="visible" exit="exit" className="space-y-8 max-w-4xl mx-auto">
                            <div className="text-center space-y-3">
                                <h1 className="text-3xl font-bold">Choose the asset types</h1>
                                <p className="text-gray-400">Which assets are you keen to hack on? Select below to get better programs.</p>
                            </div>
                            
                            <div className="flex flex-wrap gap-3 justify-center items-center py-6">
                                {ASSET_TYPES.map(asset => {
                                    const selected = assets.includes(asset) && !noPreferences;
                                    return (
                                        <button
                                            key={asset}
                                            onClick={() => toggleAsset(asset)}
                                            className={`px-5 py-2.5 rounded-full border text-sm transition-all shadow-sm ${
                                                selected 
                                                ? 'bg-teal-400 border-teal-400 text-slate-900 font-semibold shadow-teal-500/20 shadow-lg' 
                                                : 'bg-transparent border-slate-500 text-slate-300 hover:border-slate-300'
                                            }`}
                                        >
                                            {asset}
                                        </button>
                                    );
                                })}
                            </div>

                            <div className="flex items-center gap-2 mt-4 ml-2">
                                <input 
                                    type="checkbox" 
                                    id="no-prefs" 
                                    className="h-4 w-4 bg-slate-800 border-slate-700 rounded text-indigo-500 focus:ring-indigo-500"
                                    checked={noPreferences}
                                    onChange={(e) => {
                                        setNoPreferences(e.target.checked);
                                        if (e.target.checked) setAssets([]);
                                    }}
                                />
                                <label htmlFor="no-prefs" className="text-slate-400 cursor-pointer text-sm">I don't have any preferences</label>
                            </div>
                            
                            <div className="flex justify-between items-center mt-12 bg-slate-900 border-t border-slate-800 p-4 fixed bottom-0 left-0 right-0 z-10 w-full px-[10%] shrink-0">
                                <button className="text-slate-400 hover:text-white px-4 py-2" onClick={prevStep}>Back</button>
                                <div className="flex items-center gap-4">
                                    <button className="text-slate-400 hover:text-white text-sm" onClick={nextStep}>Skip</button>
                                    <button onClick={nextStep} disabled={assets.length === 0 && !noPreferences} className="btn-primary px-8 py-2.5 rounded-lg font-medium flex items-center gap-2">
                                        Next
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    )}

                    {/* STEP 5: Vulnerability Types */}
                    {step === 5 && (
                        <motion.div key="step5" variants={stepVariants} initial="hidden" animate="visible" exit="exit" className="space-y-8 max-w-4xl mx-auto">
                            <div className="text-center space-y-3">
                                <h1 className="text-3xl font-bold">Choose the vulnerability types</h1>
                                <p className="text-gray-400">Which vulnerability types are you most interested in hunting?</p>
                            </div>
                            
                            <div className="flex flex-wrap gap-3 justify-center items-center py-6">
                                {VULNERABILITY_TYPES.map(vuln => {
                                    const selected = vulnerabilities.includes(vuln) && !noVulnPreferences;
                                    return (
                                        <button
                                            key={vuln}
                                            onClick={() => toggleVulnerability(vuln)}
                                            className={`px-5 py-2.5 rounded-full border text-sm transition-all shadow-sm ${
                                                selected 
                                                ? 'bg-indigo-400 border-indigo-400 text-white font-semibold shadow-indigo-500/20 shadow-lg' 
                                                : 'bg-transparent border-slate-500 text-slate-300 hover:border-slate-300'
                                            }`}
                                        >
                                            {vuln}
                                        </button>
                                    );
                                })}
                            </div>

                            <div className="flex items-center gap-2 mt-4 ml-2">
                                <input 
                                    type="checkbox" 
                                    id="no-vuln-prefs" 
                                    className="h-4 w-4 bg-slate-800 border-slate-700 rounded text-indigo-500 focus:ring-indigo-500"
                                    checked={noVulnPreferences}
                                    onChange={(e) => {
                                        setNoVulnPreferences(e.target.checked);
                                        if (e.target.checked) setVulnerabilities([]);
                                    }}
                                />
                                <label htmlFor="no-vuln-prefs" className="text-slate-400 cursor-pointer text-sm">I don't have any preferences</label>
                            </div>
                            
                            <div className="flex justify-between items-center mt-12 bg-slate-900 border-t border-slate-800 p-4 fixed bottom-0 left-0 right-0 z-10 w-full px-[10%] shrink-0">
                                <button className="text-slate-400 hover:text-white px-4 py-2" onClick={prevStep}>Back</button>
                                <div className="flex items-center gap-4">
                                    <button className="text-slate-400 hover:text-white text-sm" onClick={nextStep}>Skip</button>
                                    <button onClick={nextStep} disabled={vulnerabilities.length === 0 && !noVulnPreferences} className="btn-primary px-8 py-2.5 rounded-lg font-medium flex items-center gap-2">
                                        Next
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    )}

                    {/* STEP 6: MFA Verification */}
                    {step === 6 && (
                        <motion.div key="step6" variants={stepVariants} initial="hidden" animate="visible" exit="exit" className="space-y-8 max-w-3xl mx-auto">
                            <div className="text-center space-y-3 mb-8">
                                <h1 className="text-3xl font-bold">Secure your account</h1>
                                <p className="text-gray-400">Set up Extra Security. It is highly recommended to protect your earnings.</p>
                            </div>
                            
                            <div className="card p-8">
                                <AnimatePresence mode="wait">
                                    {!mfaMethod ? (
                                        <motion.div
                                            key="mfa-selection"
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: -10 }}
                                            className="space-y-8"
                                        >
                                            <div className="flex justify-center mb-6">
                                                <div className="h-20 w-20 bg-indigo-500/10 rounded-3xl flex items-center justify-center border border-indigo-500/20 rotate-12">
                                                    <ShieldCheck className="h-10 w-10 text-indigo-400 -rotate-12" />
                                                </div>
                                            </div>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                {MFA_METHODS.map((method) => (
                                                    <button
                                                        key={method.id}
                                                        onClick={() => {
                                                            if (method.id === 'TOTP') handleEnableTOTP();
                                                            else if (method.id === 'EMAIL') handleEnableEmailMfa();
                                                            else if (method.id === 'SMS') handleEnableSmsMfa();
                                                            else if (method.id === 'FACE_ID') handleFaceIdSelection();
                                                        }}
                                                        disabled={isActivatingMfa}
                                                        className="flex items-center gap-4 p-5 bg-slate-800/50 border border-slate-700 rounded-2xl hover:border-indigo-500/50 hover:bg-indigo-500/5 transition-all text-left group"
                                                    >
                                                        <div className="w-12 h-12 bg-slate-700/50 rounded-xl flex items-center justify-center text-indigo-400 group-hover:scale-110 transition-transform">
                                                            <method.icon size={22} />
                                                        </div>
                                                        <div>
                                                            <div className="text-sm font-bold text-white uppercase tracking-wider">{method.label}</div>
                                                            <div className="text-[11px] text-slate-400 mt-1">{method.desc}</div>
                                                        </div>
                                                    </button>
                                                ))}
                                            </div>
                                        </motion.div>
                                    ) : mfaMethod === 'TOTP' && totpData ? (
                                        <motion.div
                                            key="mfa-totp"
                                            initial={{ opacity: 0, scale: 0.95 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            className="space-y-8 text-center"
                                        >
                                            <div className="space-y-2">
                                                <h3 className="text-xl font-bold text-white uppercase tracking-widest">Setup Authenticator</h3>
                                                <p className="text-xs text-slate-400">Scan this QR code with Google Authenticator or Authy</p>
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
                                                    className="w-full bg-slate-800/80 border border-slate-700 rounded-2xl px-6 py-4 text-center text-2xl font-mono tracking-[0.5em] text-indigo-400 focus:border-indigo-500 outline-none"
                                                />
                                                <div className="flex gap-3">
                                                    <button onClick={() => {
                                                        setMfaMethod(null);
                                                        toast.info('You can always set up Two-Factor Authentication later from your Account Settings.');
                                                    }} className="flex-1 py-4 text-xs font-bold uppercase tracking-widest text-slate-400 hover:text-white">Cancel</button>
                                                    <button
                                                        onClick={handleConfirmTOTP}
                                                        disabled={mfaConfirmCode.length !== 6 || isActivatingMfa}
                                                        className="flex-[2] py-4 bg-indigo-600 rounded-2xl text-xs font-bold uppercase tracking-widest text-white shadow-lg shadow-indigo-600/20 disabled:opacity-50"
                                                    >
                                                        {isActivatingMfa ? <Loader2 className="h-4 w-4 animate-spin mx-auto" /> : 'Confirm & Activate'}
                                                    </button>
                                                </div>
                                            </div>
                                        </motion.div>
                                    ) : mfaMethod === 'SMS' ? (
                                        <motion.div
                                            key="mfa-sms"
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            className="space-y-8"
                                        >
                                            <div className="text-center space-y-2">
                                                <h3 className="text-xl font-bold text-white uppercase tracking-widest">Setup SMS MFA</h3>
                                                <p className="text-xs text-slate-400">
                                                    {!isVerifyingPhone ? "Phone number required for SMS MFA" : `Verification code sent to ${verifyingPhoneNumber}`}
                                                </p>
                                            </div>

                                            {!isVerifyingPhone ? (
                                                <div className="max-w-md mx-auto space-y-6">
                                                    <div className="space-y-4">
                                                        <div className="flex gap-3">
                                                            <div className="w-1/3">
                                                                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2 ml-1">Code</label>
                                                                <select
                                                                    value={country.name}
                                                                    onChange={(e) => setCountry(COUNTRIES.find(c => c.name === e.target.value))}
                                                                    className="w-full bg-slate-800 border border-slate-700 rounded-2xl px-4 py-4 text-sm font-bold text-white outline-none focus:border-indigo-500 transition-all appearance-none"
                                                                >
                                                                    {COUNTRIES.map(c => <option key={c.name} value={c.name}>{c.dial} {c.name}</option>)}
                                                                </select>
                                                            </div>
                                                            <div className="flex-1">
                                                                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2 ml-1">Number</label>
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
                                                                            className="w-full bg-slate-800 border border-slate-700 rounded-xl py-3 text-center text-lg font-bold text-white focus:border-indigo-500 outline-none transition-all"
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
                                                        }} className="flex-1 py-4 text-xs font-bold uppercase tracking-widest text-slate-400 hover:text-white">Cancel</button>
                                                        <button
                                                            onClick={handleSavePhone}
                                                            disabled={isSavingPhone}
                                                            className="flex-[2] py-4 bg-indigo-600 rounded-2xl text-xs font-bold uppercase tracking-widest text-white shadow-lg shadow-indigo-600/20"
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
                                                                className="w-12 h-16 bg-slate-800 border border-slate-700 rounded-2xl text-center text-2xl font-bold text-indigo-400 focus:border-indigo-500 outline-none transition-all"
                                                            />
                                                        ))}
                                                    </div>
                                                    <div className="flex flex-col gap-4">
                                                        <button
                                                            onClick={handleVerifyPhone}
                                                            disabled={otpCode.join('').length !== 6 || isActivatingMfa}
                                                            className="w-full py-5 bg-indigo-600 rounded-[28px] text-xs font-bold uppercase tracking-[0.2em] text-white shadow-xl shadow-indigo-600/20 disabled:opacity-50"
                                                        >
                                                            {isActivatingMfa ? <Loader2 className="h-4 w-4 animate-spin mx-auto" /> : 'Verify & Activate SMS MFA'}
                                                        </button>
                                                        <button onClick={() => { setIsVerifyingPhone(false); setIsSavingPhone(false); }} className="text-[10px] font-bold text-slate-500 uppercase tracking-widest hover:text-white transition-colors">Wrong number? Go back</button>
                                                    </div>
                                                </div>
                                            )}
                                        </motion.div>
                                    ) : mfaMethod === 'FACE_ID' && pendingFaceMfa && (
                                        <motion.div
                                            key="mfa-face"
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            className="space-y-8 text-center"
                                        >
                                            <div className="flex justify-center">
                                                <div className="h-20 w-20 bg-indigo-500/10 rounded-full flex items-center justify-center border border-indigo-500/20">
                                                    <ScanFace className="h-10 w-10 text-indigo-400" />
                                                </div>
                                            </div>
                                            <div className="space-y-4">
                                                <h3 className="text-xl font-bold text-white uppercase tracking-widest">Face ID Selected</h3>
                                                <p className="text-sm text-slate-400 max-w-sm mx-auto leading-relaxed">
                                                    Since Face ID requires identity verification, it will be activated <span className="text-indigo-400 font-bold">automatically</span> once you complete the KYC process in the next step.
                                                </p>
                                            </div>
                                            <div className="pt-4 flex gap-3 max-w-xs mx-auto">
                                                <button onClick={() => { setMfaMethod(null); setPendingFaceMfa(false); }} className="flex-1 py-4 text-xs font-bold uppercase tracking-widest text-slate-400 hover:text-white">Change</button>
                                                <button onClick={nextStep} className="flex-[2] py-4 bg-indigo-600 rounded-2xl text-xs font-bold uppercase tracking-widest text-white">Continue to KYC</button>
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>

                            <div className="flex justify-between items-center mt-12 bg-slate-900 border-t border-slate-800 p-4 fixed bottom-0 left-0 right-0 z-10 w-full px-[10%] shrink-0">
                                <button className="text-slate-400 hover:text-white px-4 py-2" onClick={prevStep}>Back</button>
                                <button onClick={nextStep} className="btn-primary px-8 py-2.5 rounded-lg font-medium flex items-center gap-2 !bg-slate-700 hover:!bg-slate-600 outline-slate-500 border-none">
                                    Skip & Continue <ArrowRight className="h-4 w-4" />
                                </button>
                            </div>
                        </motion.div>
                    )}

                    {/* STEP 7: KYC Verification */}
                    {step === 7 && (
                        <motion.div key="step7" variants={stepVariants} initial="hidden" animate="visible" exit="exit" className="space-y-8 max-w-4xl mx-auto pb-24">
                            <div className="text-center space-y-3 mb-8">
                                <h1 className="text-3xl font-bold">Identity Verification (Optional)</h1>
                                <p className="text-gray-400">Verify your identity to unlock paid bug bounty programs immediately, or do it later.</p>
                            </div>
                            
                            <div className="card p-0 overflow-hidden">
                                <KYCWizard onComplete={handleKycComplete} onCancel={handleSkipToDashboard} />
                            </div>

                            <div className="flex justify-between items-center mt-12 bg-slate-800/80 backdrop-blur-md border-t border-slate-700 p-4 fixed bottom-0 left-0 right-0 z-10 w-full px-[10%] shrink-0">
                                <button className="text-slate-400 hover:text-white px-4 py-2" onClick={prevStep}>Back</button>
                                <div className="flex gap-4">
                                    <button 
                                        onClick={handleSkipToDashboard} 
                                        disabled={finishMutation.isPending}
                                        className="text-slate-300 hover:text-white px-6 py-2 font-medium"
                                    >
                                        Do it later
                                    </button>
                                    <button 
                                        onClick={handleSkipToDashboard} 
                                        disabled={finishMutation.isPending}
                                        className="btn-primary bg-indigo-600 px-8 py-2.5 rounded-lg font-medium flex items-center gap-2"
                                    >
                                        {finishMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                                        Finish Onboarding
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
