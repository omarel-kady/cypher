import { useEffect, useState } from 'react';
import { useSearchParams, useLocation, Link } from 'react-router-dom';
import { authApi } from '../../api';
import { Shield, CheckCircle, XCircle, Loader2, Mail } from 'lucide-react';
import BorderGlow from '../../components/BorderGlow';
import { toast } from 'react-toastify';
import PublicLayout from '../../layouts/PublicLayout';
import { useTranslation } from 'react-i18next';

export default function VerifyEmail() {
    const [searchParams] = useSearchParams();
    const location = useLocation();
    const token = searchParams.get('token');
    const pendingEmail = location.state?.email || '';
    const isPending = location.state?.pending && !token;

    const [status, setStatus] = useState(isPending ? 'pending' : 'loading');
    const [errorMsg, setErrorMsg] = useState('');
    const [resendEmail, setResendEmail] = useState(pendingEmail);
    const [isSending, setIsSending] = useState(false);
    const [resent, setResent] = useState(false);
    const { t } = useTranslation();

    useEffect(() => {
        if (isPending) return; // Don't auto-verify in pending state
        if (!token) {
            setStatus('error');
            setErrorMsg('No verification token found in the link.');
            return;
        }
        authApi.verifyEmail(token)
            .then(() => setStatus('success'))
            .catch((err) => {
                setStatus('error');
                setErrorMsg(err.userMessage || 'The verification link is invalid or has expired.');
            });
    }, [token, isPending]);

    const handleResend = async () => {
        const email = resendEmail.trim();
        if (!email) {
            toast.error('Please enter your email address');
            return;
        }
        try {
            setIsSending(true);
            await authApi.resendVerification(email);
            setResent(true);
            toast.success('Verification email sent — check your inbox');
        } catch (err) {
            toast.error(err.userMessage || 'Failed to resend verification email');
        } finally {
            setIsSending(false);
        }
    };

    return (
        <PublicLayout>
        <div className="min-h-screen flex items-center justify-center py-12 px-4">
            <BorderGlow
                animated
                borderRadius={16}
                glowRadius={50}
                glowIntensity={1.1}
                edgeSensitivity={25}
                coneSpread={22}
                className="max-w-md w-full"
            >
            <div className="p-8 text-center space-y-6">
                <div className="mx-auto h-12 w-12 bg-indigo-600 rounded-xl items-center justify-center flex">
                    <Shield className="h-6 w-6 text-white" />
                </div>

                {/* Pending — just registered, waiting for email click */}
                {status === 'pending' && (
                    <>
                        <Mail className="h-12 w-12 text-indigo-400 mx-auto" />
                        <h2 className="text-2xl font-bold text-white">{t('auth.verifyEmail.checkEmail')}</h2>
                        <p className="text-gray-400">
                            {t('auth.verifyEmail.sentLink')} <span className="text-white font-medium">{resendEmail || 'your email'}</span>.
                            {t('auth.verifyEmail.clickToActivate')}
                        </p>
                        <p className="text-sm text-gray-500">{t('auth.verifyEmail.checkSpam')}</p>

                        {!resent ? (
                            <div className="space-y-3">
                                {!pendingEmail && (
                                    <input
                                        type="email"
                                        value={resendEmail}
                                        onChange={(e) => setResendEmail(e.target.value)}
                                        placeholder="your@email.com"
                                        className="input w-full"
                                    />
                                )}
                                <button
                                    onClick={handleResend}
                                    disabled={isSending}
                                    className="btn-primary px-6 py-2 flex items-center gap-2 mx-auto"
                                >
                                    {isSending && <Loader2 className="animate-spin h-4 w-4" />}
                                    {t('auth.verifyEmail.resendBtn')}
                                </button>
                            </div>
                        ) : (
                            <p className="text-green-400 text-sm">{t('auth.verifyEmail.resendSuccess')}</p>
                        )}

                        <Link to="/login" className="block text-sm text-indigo-400 hover:text-indigo-300">
                            {t('auth.verifyEmail.backToSignIn')}
                        </Link>
                    </>
                )}

                {/* Verifying token from link */}
                {status === 'loading' && (
                    <>
                        <Loader2 className="animate-spin h-10 w-10 text-indigo-400 mx-auto" />
                        <p className="text-gray-400">{t('auth.verifyEmail.verifying')}</p>
                    </>
                )}

                {status === 'success' && (
                    <>
                        <CheckCircle className="h-12 w-12 text-green-400 mx-auto" />
                        <h2 className="text-2xl font-bold text-white">{t('auth.verifyEmail.verified')}</h2>
                        <p className="text-gray-400">{t('auth.verifyEmail.verifiedSub')}</p>
                        <Link to="/login" className="btn-primary inline-block px-6 py-2">
                            {t('auth.verifyEmail.goToSignIn')}
                        </Link>
                    </>
                )}

                {status === 'error' && (
                    <>
                        <XCircle className="h-12 w-12 text-red-400 mx-auto" />
                        <h2 className="text-2xl font-bold text-white">{t('auth.verifyEmail.failed')}</h2>
                        <p className="text-gray-400">{errorMsg}</p>
                        <div className="space-y-3">
                            <input
                                type="email"
                                value={resendEmail}
                                onChange={(e) => setResendEmail(e.target.value)}
                                placeholder="Enter your email to resend"
                                className="input w-full"
                            />
                            <button
                                onClick={handleResend}
                                disabled={isSending}
                                className="btn-primary px-6 py-2 flex items-center gap-2 mx-auto"
                            >
                                {isSending && <Loader2 className="animate-spin h-4 w-4" />}
                                {t('auth.verifyEmail.sendNewLink')}
                            </button>
                        </div>
                        <Link to="/login" className="block text-sm text-indigo-400 hover:text-indigo-300">
                            {t('auth.verifyEmail.backToSignIn')}
                        </Link>
                    </>
                )}
            </div>
            </BorderGlow>
        </div>
        </PublicLayout>
    );
}
