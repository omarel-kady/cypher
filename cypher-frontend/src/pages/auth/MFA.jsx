import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { authApi, usersApi } from '../../api';
import { useAuthStore } from '../../store/authStore';
import { Shield, Loader2, ScanFace, Camera, RotateCcw, AlertTriangle, CheckCircle } from 'lucide-react';
import BorderGlow from '../../components/BorderGlow';
import { toast } from 'react-toastify';
import { sendPhoneOTP, confirmPhoneOTP, destroyRecaptcha } from '../../utils/phoneAuth';
import { compressImageToBase64 } from '../../utils/imageCompression';

const PHONE_METHODS = ['SMS'];

/* ── Face ID capture component ───────────────────────────────────────── */
function FaceIdCapture({ sessionToken, onSuccess }) {
    const videoRef   = useRef(null);
    const streamRef  = useRef(null);
    const [ready,    setReady]    = useState(false);
    const [phase,    setPhase]    = useState('init'); // init | scanning | capturing | verifying | error
    const [errMsg,   setErrMsg]   = useState('');

    /* start camera */
    useEffect(() => {
        let mounted = true;
        navigator.mediaDevices
            .getUserMedia({ video: { facingMode: 'user', width: 1280, height: 720 }, audio: false })
            .then((stream) => {
                if (!mounted) { stream.getTracks().forEach(t => t.stop()); return; }
                streamRef.current = stream;
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                    videoRef.current.play();
                }
                setReady(true);
                setPhase('scanning');
            })
            .catch(() => {
                if (mounted) setPhase('error'), setErrMsg('Camera access denied. Allow camera and reload.');
            });

        return () => {
            mounted = false;
            streamRef.current?.getTracks().forEach(t => t.stop());
        };
    }, []);

    const capture = useCallback(async () => {
        if (!videoRef.current || !ready) return;
        setPhase('capturing');

        try {
            const video = videoRef.current;
            // compressImageToBase64 draws the video frame and returns raw base64
            const clean = await compressImageToBase64(video, 800, 600, 0.85);

            setPhase('verifying');
            const res = await authApi.login2fa({ session_token: sessionToken, face_image: clean });
            streamRef.current?.getTracks().forEach(t => t.stop());
            onSuccess(res.data.access_token);
        } catch (err) {
            const msg =
                err?.response?.data?.detail ||
                err?.userMessage ||
                err?.message ||
                'Face not recognized. Please try again.';
            setErrMsg(msg);
            setPhase('scanning');
            toast.error(msg);
        }
    }, [ready, sessionToken, onSuccess]);

    /* pulse ring animation while scanning */
    const rings = [0, 1, 2];

    return (
        <div className="flex flex-col items-center gap-6">

            {/* Status badge */}
            <div className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold ${
                phase === 'verifying' ? 'bg-indigo-500/15 text-indigo-300 border border-indigo-500/30'
                : phase === 'error'   ? 'bg-red-500/15 text-red-400 border border-red-500/30'
                : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/25'
            }`}>
                {phase === 'verifying' ? <Loader2 size={13} className="animate-spin" /> : <ScanFace size={13} />}
                {phase === 'init'      ? 'Starting camera…'
                : phase === 'scanning' ? 'Position your face in the frame'
                : phase === 'capturing' ? 'Capturing…'
                : phase === 'verifying' ? 'Verifying biometric…'
                : 'Verification failed'}
            </div>

            {/* Camera viewport */}
            <div
                className="relative overflow-hidden rounded-3xl"
                style={{ width: '100%', maxWidth: 340, aspectRatio: '3/4', background: '#0a0b0d', border: '1px solid rgba(255,255,255,0.08)' }}
            >
                {/* Video */}
                <video
                    ref={videoRef}
                    autoPlay playsInline muted
                    className="w-full h-full object-cover"
                    style={{ transform: 'scaleX(-1)', opacity: ready ? 1 : 0, transition: 'opacity 0.4s' }}
                />

                {!ready && phase !== 'error' && (
                    <div className="absolute inset-0 flex items-center justify-center">
                        <Loader2 size={32} color="#6366f1" className="animate-spin" />
                    </div>
                )}

                {/* Oval face guide */}
                <svg
                    className="absolute inset-0 w-full h-full pointer-events-none"
                    viewBox="0 0 100 133" preserveAspectRatio="none"
                >
                    <defs>
                        <mask id="facemask">
                            <rect width="100" height="133" fill="white" />
                            <ellipse cx="50" cy="50" rx="30" ry="36" fill="black" />
                        </mask>
                    </defs>
                    <rect width="100" height="133" fill="rgba(5,5,6,0.55)" mask="url(#facemask)" />
                    <ellipse cx="50" cy="50" rx="30" ry="36"
                        fill="none"
                        stroke={phase === 'verifying' ? '#6366f1' : '#10b981'}
                        strokeWidth="0.6"
                        strokeDasharray={phase === 'verifying' ? '4 2' : 'none'}
                    />
                </svg>

                {/* Scanning pulse rings */}
                {phase === 'scanning' && ready && rings.map((i) => (
                    <div
                        key={i}
                        className="absolute rounded-full pointer-events-none"
                        style={{
                            top: '15%', left: '20%',
                            width: '60%', height: '54%',
                            border: '1px solid rgba(16,185,129,0.35)',
                            borderRadius: '50%',
                            animation: `ping 2s ease-out ${i * 0.65}s infinite`,
                            opacity: 0,
                        }}
                    />
                ))}

                {/* Verifying spinner overlay */}
                {phase === 'verifying' && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3" style={{ background: 'rgba(5,5,6,0.6)', backdropFilter: 'blur(4px)' }}>
                        <Loader2 size={36} color="#818cf8" className="animate-spin" />
                        <p className="text-xs text-indigo-300 font-semibold">Matching biometric…</p>
                    </div>
                )}
            </div>

            {/* Error message */}
            {errMsg && phase !== 'verifying' && (
                <div className="flex items-center gap-2.5 rounded-xl px-4 py-3 text-sm w-full"
                    style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)', color: '#fca5a5' }}>
                    <AlertTriangle size={15} className="shrink-0" />
                    {errMsg}
                </div>
            )}

            {/* Capture button */}
            <button
                onClick={capture}
                disabled={!ready || phase === 'verifying' || phase === 'capturing'}
                className="flex items-center justify-center gap-2 py-3 px-8 rounded-2xl font-semibold text-sm text-white disabled:opacity-40 transition-all"
                style={{
                    background: (!ready || phase === 'verifying') ? 'rgba(99,102,241,0.4)' : 'linear-gradient(135deg,#6366f1,#4f46e5)',
                    boxShadow: (!ready || phase === 'verifying') ? 'none' : '0 4px 20px rgba(99,102,241,0.35)',
                    minWidth: 200,
                }}
            >
                {phase === 'verifying' || phase === 'capturing'
                    ? <><Loader2 size={16} className="animate-spin" /> Verifying…</>
                    : <><Camera size={16} /> Scan My Face</>
                }
            </button>

            <p className="text-xs text-center" style={{ color: 'rgba(255,255,255,0.28)' }}>
                Look straight at the camera in good lighting
            </p>
        </div>
    );
}

/* ── Main MFA component ──────────────────────────────────────────────── */
export default function MFA() {
    const [otpCode,      setOtpCode]      = useState('');
    const [isLoading,    setIsLoading]    = useState(false);
    const [isSendingCode, setIsSendingCode] = useState(false);
    const isSendingRef = useRef(false);
    const navigate   = useNavigate();
    const location   = useLocation();
    const setToken   = useAuthStore((s) => s.setToken);
    const setUser    = useAuthStore((s) => s.setUser);

    const sessionToken = location.state?.sessionToken;
    const mfaMethod    = location.state?.mfaMethod || 'TOTP';
    const phoneNumber  = location.state?.phoneNumber || null;

    const isFaceId      = mfaMethod === 'FACE_ID';
    const isEmailMethod = mfaMethod === 'EMAIL';
    const isPhoneMethod = PHONE_METHODS.includes(mfaMethod);
    const isEmailOrPhone = isEmailMethod || isPhoneMethod;

    const codeSentRef = useRef(false);

    useEffect(() => {
        if (!sessionToken) { navigate('/login'); return; }
        let isMounted = true;
        let timer = null;

        if (isEmailOrPhone && !codeSentRef.current) {
            timer = setTimeout(() => {
                if (isMounted) {
                    codeSentRef.current = true;
                    sendCode();
                }
            }, 250);
        }

        return () => {
            isMounted = false;
            if (timer) clearTimeout(timer);
            if (isPhoneMethod) {
                destroyRecaptcha();
            }
        };
    }, [sessionToken, isPhoneMethod]); // eslint-disable-line react-hooks/exhaustive-deps

    const sendCode = async () => {
        if (isSendingRef.current) return;
        try {
            setIsSendingCode(true);
            isSendingRef.current = true;
            if (isPhoneMethod) {
                if (!phoneNumber) throw new Error('Phone number not available');
                await sendPhoneOTP(phoneNumber);
                toast.info('Code sent via SMS');
            } else {
                await authApi.sendMfaCode({ session_token: sessionToken });
                toast.info('Code sent to your email');
            }
        } catch (err) {
            toast.error(err.message || err.userMessage || 'Failed to send code');
        } finally {
            setIsSendingCode(false);
            isSendingRef.current = false;
        }
    };

    const dashboardMap = {
        RESEARCHER: '/researcher/dashboard',
        ORG_MEMBER: '/org/dashboard',
        STAFF:      '/triage/dashboard',
        ADMIN:      '/admin/dashboard',
    };

    const handleAuthSuccess = async (accessToken) => {
        setToken(accessToken);
        try {
            const userRes = await usersApi.getMe();
            setUser(userRes.data);
            navigate(dashboardMap[userRes.data.user_type] || '/');
        } catch {
            navigate('/');
        }
    };

    const onSubmit = async (e) => {
        e.preventDefault();
        if (otpCode.length !== 6) { toast.error('OTP code must be 6 digits'); return; }
        try {
            setIsLoading(true);
            let payload = { session_token: sessionToken };
            if (isPhoneMethod) {
                const firebaseToken = await confirmPhoneOTP(otpCode);
                payload.firebase_token = firebaseToken;
            } else {
                payload.otp_code = otpCode;
            }
            const res = await authApi.login2fa(payload);
            await handleAuthSuccess(res.data.access_token);
        } catch (err) {
            toast.error(err.message || err.userMessage || 'Invalid MFA code');
        } finally {
            setIsLoading(false);
        }
    };

    const methodLabel =
        mfaMethod === 'EMAIL'  ? 'your email'
        : isPhoneMethod        ? 'your phone (SMS)'
        : 'your authenticator app';

    /* ── Face ID layout ── */
    if (isFaceId) {
        return (
            <div className="min-h-screen flex items-center justify-center py-12 px-4" style={{ background: '#050506' }}>
                <div
                    style={{
                        width: '100%', maxWidth: 420,
                        borderRadius: 28,
                        background: 'rgba(10,11,13,0.85)',
                        backdropFilter: 'blur(24px)',
                        border: '1px solid rgba(255,255,255,0.08)',
                        boxShadow: '0 0 60px rgba(0,0,0,0.6), 0 0 80px rgba(99,102,241,0.08)',
                        padding: '36px 32px 32px',
                    }}
                >
                    {/* Header */}
                    <div className="flex flex-col items-center gap-3 mb-6">
                        <div style={{
                            width: 52, height: 52, borderRadius: 16,
                            background: 'linear-gradient(135deg,rgba(99,102,241,0.2),rgba(79,70,229,0.3))',
                            border: '1px solid rgba(99,102,241,0.35)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            boxShadow: '0 0 24px rgba(99,102,241,0.2)',
                        }}>
                            <ScanFace size={26} color="#818cf8" />
                        </div>
                        <div className="text-center">
                            <h2 className="text-xl font-bold text-white">Face ID Verification</h2>
                            <p className="text-sm mt-1" style={{ color: 'rgba(255,255,255,0.38)' }}>
                                Look at the camera to authenticate
                            </p>
                        </div>
                    </div>

                    <FaceIdCapture
                        sessionToken={sessionToken}
                        onSuccess={handleAuthSuccess}
                    />

                    <p className="text-center mt-5 text-xs" style={{ color: 'rgba(255,255,255,0.2)' }}>
                        Can't use Face ID?{' '}
                        <button
                            onClick={() => navigate('/login')}
                            className="underline"
                            style={{ color: 'rgba(255,255,255,0.4)' }}
                        >
                            Sign in differently
                        </button>
                    </p>
                </div>

                {/* CSS for ping animation */}
                <style>{`@keyframes ping { 0%{transform:scale(1);opacity:.5} 75%,100%{transform:scale(1.4);opacity:0} }`}</style>
            </div>
        );
    }

    /* ── OTP layout (TOTP / EMAIL / SMS) ── */
    return (
        <div className="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
            <BorderGlow animated borderRadius={16} glowRadius={50} glowIntensity={1.1} edgeSensitivity={25} coneSpread={22} className="max-w-md w-full">
                <div className="space-y-8 p-8 text-center">
                    <div className="mx-auto h-12 w-12 bg-indigo-600 rounded-xl items-center justify-center flex mb-4">
                        <Shield className="h-6 w-6 text-white" />
                    </div>
                    <h2 className="text-3xl font-extrabold text-white">Two-Factor Authentication</h2>
                    <p className="mt-2 text-sm text-gray-400">
                        Enter the 6-digit code from {methodLabel}.
                    </p>

                    <form className="mt-8 space-y-6" onSubmit={onSubmit}>
                        <input
                            type="text"
                            maxLength={6}
                            value={otpCode}
                            onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                            className="input text-center text-3xl tracking-widest py-3"
                            placeholder="000000"
                            autoFocus
                        />
                        <button
                            type="submit"
                            disabled={isLoading || otpCode.length !== 6}
                            className="w-full flex justify-center btn-primary py-2.5"
                        >
                            {isLoading ? <Loader2 className="animate-spin h-5 w-5" /> : 'Verify'}
                        </button>
                        {isEmailOrPhone && (
                            <button
                                type="button"
                                onClick={sendCode}
                                disabled={isSendingCode}
                                className="w-full text-sm text-indigo-400 hover:text-indigo-300 disabled:opacity-50"
                            >
                                {isSendingCode ? 'Sending…' : 'Resend code'}
                            </button>
                        )}
                    </form>
                </div>
            </BorderGlow>
        </div>
    );
}
