import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { authApi } from '../../api';
import { useAuthStore } from '../../store/authStore';
import { Shield, Loader2 } from 'lucide-react';
import { toast } from 'react-toastify';
import { sendPhoneOTP, confirmPhoneOTP } from '../../utils/phoneAuth';

const PHONE_METHODS = ['SMS', 'WHATSAPP'];

export default function MFA() {
    const [otpCode, setOtpCode] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isSendingCode, setIsSendingCode] = useState(false);
    const isSendingRef = useRef(false);
    const [recaptchaKey, setRecaptchaKey] = useState(0);
    const navigate = useNavigate();
    const location = useLocation();
    const setToken = useAuthStore((s) => s.setToken);

    const sessionToken = location.state?.sessionToken;
    const mfaMethod = location.state?.mfaMethod || 'TOTP';
    const phoneNumber = location.state?.phoneNumber || null;

    const isEmailMethod = mfaMethod === 'EMAIL';
    const isPhoneMethod = PHONE_METHODS.includes(mfaMethod);
    const isEmailOrPhone = isEmailMethod || isPhoneMethod;

    const codeSentRef = useRef(false);

    useEffect(() => {
        if (!sessionToken) { navigate('/login'); return; }
        if (isEmailOrPhone && !codeSentRef.current) {
            codeSentRef.current = true;
            sendCode();
        }

        // Cleanup reCAPTCHA on unmount
        return () => {
            if (isPhoneMethod) {
                import('../../utils/phoneAuth').then(m => m.destroyRecaptcha()).catch(() => {});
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
                
                // Force remount of reCAPTCHA container
                setRecaptchaKey(prev => prev + 1);
                // Wait a tick for React to replace the element
                await new Promise(r => setTimeout(r, 0));

                const container = document.getElementById('recaptcha-container');
                await sendPhoneOTP(phoneNumber, container);
                toast.info(`Verification code sent via ${mfaMethod === 'WHATSAPP' ? 'WhatsApp' : 'SMS'}`);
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
            setToken(res.data.access_token);
            navigate('/');
        } catch (err) {
            toast.error(err.message || err.userMessage || 'Invalid MFA code');
        } finally {
            setIsLoading(false);
        }
    };

    const methodLabel =
        mfaMethod === 'EMAIL' ? 'your email'
        : isPhoneMethod ? 'your phone (SMS)'
        : 'your authenticator app';

    return (
        <div className="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
            {/* Invisible reCAPTCHA container for Firebase */}
            <div key={recaptchaKey} id="recaptcha-container" />

            <div className="max-w-md w-full space-y-8 card p-8 text-center">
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
        </div>
    );
}
