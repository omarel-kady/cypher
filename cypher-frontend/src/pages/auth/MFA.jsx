import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { authApi } from '../../api';
import { useAuthStore } from '../../store/authStore';
import { Shield, Loader2 } from 'lucide-react';
import { toast } from 'react-toastify';

export default function MFA() {
    const [otpCode, setOtpCode] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isSendingCode, setIsSendingCode] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();
    const setToken = useAuthStore((s) => s.setToken);

    const sessionToken = location.state?.sessionToken;
    const mfaMethod = location.state?.mfaMethod || 'TOTP';
    const isEmailOrSms = mfaMethod === 'EMAIL' || mfaMethod === 'SMS';

    useEffect(() => {
        if (!sessionToken) {
            navigate('/login');
            return;
        }
        // Auto-send code for EMAIL/SMS on mount
        if (isEmailOrSms) {
            sendCode();
        }
    }, [sessionToken]); // eslint-disable-line react-hooks/exhaustive-deps

    const sendCode = async () => {
        try {
            setIsSendingCode(true);
            await authApi.sendMfaCode({ session_token: sessionToken });
            toast.info(`Code sent to your ${mfaMethod === 'SMS' ? 'phone' : 'email'}`);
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

    const methodLabel = mfaMethod === 'EMAIL'
        ? 'your email'
        : mfaMethod === 'SMS'
        ? 'your phone'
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

                    {isEmailOrSms && (
                        <button
                            type="button"
                            onClick={sendCode}
                            disabled={isSendingCode}
                            className="w-full text-sm text-indigo-400 hover:text-indigo-300 disabled:opacity-50"
                        >
                            {isSendingCode ? 'Sending...' : 'Resend code'}
                        </button>
                    )}
                </form>
            </div>
        </div>
    );
}
