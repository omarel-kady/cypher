import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { usersApi } from '../../api';
import { useAuthStore } from '../../store/authStore';
import { toast } from 'react-toastify';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2, ArrowRight, ShieldCheck, CheckCircle2, Clock, Hourglass } from 'lucide-react';
import KYCWizard from '../../components/kyc/KYCWizard';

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
        onSuccess: (data) => {
            setUser(data.user);
            toast.success("Welcome to Cypher!");
            navigate('/researcher/dashboard');
        },
        onError: (err) => {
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

    const handleSkipToDashboard = () => finishMutation.mutate();

    // The animation variants for step transitions
    const stepVariants = {
        hidden: { opacity: 0, x: 20 },
        visible: { opacity: 1, x: 0, transition: { duration: 0.4 } },
        exit: { opacity: 0, x: -20, transition: { duration: 0.3 } },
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
                            <div className="flex justify-between items-center mt-12 bg-slate-900 border-t border-slate-800 p-4 fixed bottom-0 left-0 right-0 z-10 w-full px-[10%] shrink-0">
                                <button className="text-slate-400 hover:text-white px-4 py-2" onClick={handleSkipToDashboard}>Skip</button>
                                <button onClick={nextStep} disabled={!experience} className="btn-primary px-8 py-2.5 rounded-lg font-medium flex items-center gap-2">
                                    Next
                                </button>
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
                                {/* Use a styled illustration */}
                                <div className="flex justify-center mb-6">
                                    <div className="h-24 w-24 bg-indigo-500/10 rounded-full flex items-center justify-center border border-indigo-500/20">
                                        <ShieldCheck className="h-12 w-12 text-indigo-400" />
                                    </div>
                                </div>
                                <h3 className="text-xl font-medium text-center text-white mb-6">Two-Factor Authentication</h3>
                                
                                <p className="text-center text-slate-400 mb-8 max-w-md mx-auto">
                                    You can set up 2FA now from your Settings page (opening in a new tab) or you can skip it and do it later.
                                </p>
                                
                                <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                                    <button onClick={() => window.open('/researcher/settings', '_blank')} className="btn-primary w-full sm:w-auto px-6 py-2.5 flex items-center justify-center gap-2">
                                        Open Settings to Setup 2FA
                                    </button>
                                </div>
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
                                <KYCWizard onComplete={handleSkipToDashboard} onCancel={handleSkipToDashboard} />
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
