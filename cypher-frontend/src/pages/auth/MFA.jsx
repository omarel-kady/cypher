import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { authApi } from '../../api';
import { useAuthStore } from '../../store/authStore';
import { Shield, Loader2 } from 'lucide-react';
import { toast } from 'react-toastify';

export default function MFA() {
    const [otpCode, setOtpCode] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();
    const setToken = useAuthStore((s) => s.setToken);

    const sessionToken = location.state?.sessionToken;

    useEffect(() => {
        if (!sessionToken) {
            navigate('/login');
        }
    }, [sessionToken, navigate]);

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

    return (
        <div className="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
            <div className="max-w-md w-full space-y-8 card p-8 text-center">
                <div className="mx-auto h-12 w-12 bg-indigo-600 rounded-xl items-center justify-center flex mb-4">
                    <Shield className="h-6 w-6 text-white" />
                </div>
                <h2 className="text-3xl font-extrabold text-white">Two-Factor Authentication</h2>
                <p className="mt-2 text-sm text-gray-400">
                    Enter the 6-digit code from your authenticator app.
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
                </form>
            </div>
        </div>
    );
}
