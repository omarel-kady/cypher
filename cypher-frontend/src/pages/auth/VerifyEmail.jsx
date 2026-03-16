import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { authApi } from '../../api';
import { Shield, CheckCircle, XCircle, Loader2 } from 'lucide-react';

export default function VerifyEmail() {
    const [searchParams] = useSearchParams();
    const token = searchParams.get('token');
    const [status, setStatus] = useState('loading'); // 'loading' | 'success' | 'error'
    const [errorMsg, setErrorMsg] = useState('');

    useEffect(() => {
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
    }, [token]);

    return (
        <div className="min-h-screen flex items-center justify-center py-12 px-4">
            <div className="max-w-md w-full card p-8 text-center space-y-6">
                <div className="mx-auto h-12 w-12 bg-indigo-600 rounded-xl items-center justify-center flex">
                    <Shield className="h-6 w-6 text-white" />
                </div>

                {status === 'loading' && (
                    <>
                        <Loader2 className="animate-spin h-10 w-10 text-indigo-400 mx-auto" />
                        <p className="text-gray-400">Verifying your email…</p>
                    </>
                )}

                {status === 'success' && (
                    <>
                        <CheckCircle className="h-12 w-12 text-green-400 mx-auto" />
                        <h2 className="text-2xl font-bold text-white">Email verified!</h2>
                        <p className="text-gray-400">Your account is now active. You can sign in.</p>
                        <Link to="/login" className="btn-primary inline-block px-6 py-2">
                            Go to sign in
                        </Link>
                    </>
                )}

                {status === 'error' && (
                    <>
                        <XCircle className="h-12 w-12 text-red-400 mx-auto" />
                        <h2 className="text-2xl font-bold text-white">Verification failed</h2>
                        <p className="text-gray-400">{errorMsg}</p>
                        <Link to="/forgot-password" className="text-indigo-400 hover:text-indigo-300 text-sm">
                            Request a new link
                        </Link>
                    </>
                )}
            </div>
        </div>
    );
}
