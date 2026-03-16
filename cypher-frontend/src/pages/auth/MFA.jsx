import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { authApi } from '../../api';
import { useAuthStore } from '../../store/authStore';
import { Shield, Loader2, MessageCircle } from 'lucide-react';
import { toast } from 'react-toastify';

// Methods that use phone delivery (can choose SMS or WhatsApp)
const PHONE_METHODS = ['SMS', 'WHATSAPP'];

export default function MFA() {
    const [otpCode, setOtpCode] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isSendingCode, setIsSendingCode] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();
    const setToken = useAuthStore((s) => s.setToken);

    const sessionToken = location.state?.sessionToken;
    const mfaMethod = location.state?.mfaMethod || 'TOTP';

    const isEmailOrPhone = mfaMethod === 'EMAIL' || PHONE_METHODS.includes(mfaMethod);

    // For phone methods the user can switch delivery channel
    const [phoneChannel, setPhoneChannel] = useState(
        mfaMethod === 'WHATSAPP' ? 'whatsapp' : 'sms'
    );
    const codeSentRef = useRef(false);

    useEffect(() => {
        if (!sessionToken) {
            navigate('/login');
            return;
        }
        if (isEmailOrPhone && !codeSentRef.current) {
            codeSentRef.current = true;
            sendCode();
        }
    }, [sessionToken]); // eslint-disable-line react-hooks/exhaustive-deps

    const sendCode = async () => {
        try {
            setIsSendingCode(true);
            await authApi.sendMfaCode({ session_token: sessionToken });
            const label = mfaMethod === 'EMAIL' ? 'email' : phoneChannel;
            toast.info(`Code sent to your ${label}`);
        } catch (err) {
            toast.error(err.userMessage || 'Failed to send code');
        } finally {
            setIsSendingCode(false);
        }
    };

    const onSubmit = async (e) => {
        e.preventDefault();
        if (otpCode.length !== 6) {
            toast.error('OTP code must be 6 digits');
            return;
        }
        try {
            setIsLoading(true);
            const res = await authApi.login2fa({ session_token: sessionToken, otp_code: otpCode });
            setToken(res.data.access_token);
            navigate('/');
        } catch (err) {
            toast.error(err.userMessage || 'Invalid MFA code');
        } finally {
            setIsLoading(false);
        }
    };

    const methodLabel =
        mfaMethod === 'EMAIL' ? 'your email'
        : PHONE_METHODS.includes(mfaMethod) ? `your phone (${phoneChannel})`
        : 'your authenticator app';

    return (
        <div className="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
            <div className="max-w-md w-full space-y-8 card p-8 text-center">
                <div className="mx-auto h-12 w-12 bg-indigo-600 rounded-xl items-center justify-center flex mb-4">
                    <Shield className="h-6 w-6 text-white" />
                </div>
                <h2 className="text-3xl font-extrabold text-white">Two-Factor Authentication</h2>
                <p className="mt-2 text-sm text-gray-400">
                    Enter the 6-digit code from {methodLabel}.
                </p>

                {/* Phone delivery channel switcher */}
                {PHONE_METHODS.includes(mfaMethod) && (
                    <div className="flex justify-center gap-3">
                        {['sms', 'whatsapp'].map((ch) => (
                            <button
                                key={ch}
                                type="button"
                                onClick={() => setPhoneChannel(ch)}
                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${
                                    phoneChannel === ch
                                        ? 'border-indigo-500 bg-indigo-500/20 text-indigo-300'
                                        : 'border-gray-700 text-gray-500 hover:border-gray-600'
                                }`}
                            >
                                <MessageCircle className="h-3.5 w-3.5" />
                                {ch === 'whatsapp' ? 'WhatsApp' : 'SMS'}
                            </button>
                        ))}
                    </div>
                )}

                <form className="mt-8 space-y-6" onSubmit={onSubmit}>
                    <div>
                        <input
                            type="text"
                            maxLength={6}
                            value={otpCode}
                            onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                            className="input text-center text-3xl tracking-widest py-3"
                            placeholder="000000"
                            autoFocus
                        />
                    </div>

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
