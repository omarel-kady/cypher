import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { testingApi, applicationsApi } from '../../../api';
import { PageHeader, LoadingSpinner, EmptyState } from '../../../components/common';
import { Shield, Key, Download, AlertCircle, Copy, CheckCircle } from 'lucide-react';
import { toast } from 'react-toastify';

export default function ResearcherVPN() {
    const [selectedProgram, setSelectedProgram] = useState('');
    const [copied, setCopied] = useState(false);
    const queryClient = useQueryClient();

    // Fetch approved applications to know which programs have VPN access
    const { data: applications, isLoading: isAppsLoading } = useQuery({
        queryKey: ['myApplications'],
        queryFn: async () => {
            const res = await applicationsApi.myApplications();
            return res.data.filter(app => app.status === 'ACTIVE');
        }
    });

    const { data: vpnData, isLoading: isVpnLoading } = useQuery({
        queryKey: ['vpnCreds', selectedProgram],
        queryFn: async () => {
            if (!selectedProgram) return null;
            try {
                const res = await testingApi.getCredentials(selectedProgram);
                return res.data;
            } catch (e) {
                return null;
            }
        },
        enabled: !!selectedProgram,
        retry: false
    });

    const handleGenerate = async () => {
        try {
            await testingApi.setupTesting(selectedProgram);
            toast.success('VPN credentials generated successfully.');
            queryClient.invalidateQueries({ queryKey: ['vpnCreds', selectedProgram] });
        } catch (err) {
            toast.error('Failed to generate VPN credentials.');
        }
    };

    const copyToClipboard = (text) => {
        navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
        toast.success('Copied to clipboard');
    };

    if (isAppsLoading) {
        return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;
    }

    const activePrograms = applications || [];

    return (
        <div className="max-w-4xl mx-auto pb-12">
            <PageHeader
                title="Secure Testing Environment"
                subtitle="Access isolated VPN networks for your authorized bug bounty programs."
            />

            {activePrograms.length === 0 ? (
                <div className="card p-8 text-center mt-8">
                    <Shield className="h-12 w-12 text-gray-600 mx-auto mb-4" />
                    <h2 className="text-xl font-bold text-white mb-2">No Active Authorizations</h2>
                    <p className="text-gray-400">You need an active program authorization (NDA signed) to access VPN environments.</p>
                </div>
            ) : (
                <div className="space-y-6">
                    <div className="card p-6">
                        <label className="block text-sm font-medium text-gray-300 mb-2">Select Target Program</label>
                        <select
                            value={selectedProgram}
                            onChange={(e) => setSelectedProgram(e.target.value)}
                            className="input max-w-md"
                        >
                            <option value="">Select an authorized program...</option>
                            {activePrograms.map(app => (
                                <option key={app.program_id} value={app.program_id}>
                                    Program {app.program_id.substring(0, 8)}
                                </option>
                            ))}
                        </select>
                    </div>

                    {selectedProgram && (
                        <div className="card border border-indigo-900/40 relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-600/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none"></div>

                            <div className="p-8">
                                <div className="flex items-center gap-4 mb-6">
                                    <div className="h-12 w-12 bg-indigo-900/40 rounded-xl flex items-center justify-center border border-indigo-500/30 shadow-[0_0_15px_rgba(99,102,241,0.2)]">
                                        <Shield className="h-6 w-6 text-indigo-400" />
                                    </div>
                                    <div>
                                        <h2 className="text-xl font-bold text-white">VPN Access Configuration</h2>
                                        <p className="text-sm text-gray-400">Zero-Trust Network Access for Program {selectedProgram.substring(0, 8)}</p>
                                    </div>
                                </div>

                                {isVpnLoading ? (
                                    <div className="py-8 flex justify-center"><LoadingSpinner /></div>
                                ) : !vpnData ? (
                                    <div className="bg-gray-800/50 rounded-lg p-6 text-center border border-gray-700/50">
                                        <AlertCircle className="h-8 w-8 text-yellow-500 mx-auto mb-3" />
                                        <h3 className="text-lg font-medium text-white mb-2">Credentials Not Generated</h3>
                                        <p className="text-sm text-gray-400 mb-4 max-w-md mx-auto">
                                            You haven't initialized your VPN environment for this program yet. Click below to provision your dedicated access node.
                                        </p>
                                        <button onClick={handleGenerate} className="btn-primary">
                                            <Key className="h-4 w-4 mr-2" /> Generate Credentials
                                        </button>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative z-10">
                                        <div className="space-y-4">
                                            <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wider mb-2 border-b border-gray-800 pb-2">Connection Details</h3>

                                            <div className="bg-black/40 rounded-lg p-4 font-mono text-sm border border-gray-800 space-y-3">
                                                <div>
                                                    <span className="text-gray-500">VPN Host:</span>
                                                    <div className="flex justify-between items-center mt-1">
                                                        <span className="text-emerald-400">{vpnData.vpn_host || 'vpn.cypher.io'}</span>
                                                    </div>
                                                </div>
                                                <div>
                                                    <span className="text-gray-500">Username:</span>
                                                    <div className="flex justify-between items-center mt-1">
                                                        <span className="text-white">{vpnData.vpn_username}</span>
                                                    </div>
                                                </div>
                                                <div>
                                                    <span className="text-gray-500">Password:</span>
                                                    <div className="flex justify-between items-center mt-1">
                                                        <span className="text-white">••••••••••••••••</span>
                                                        <button
                                                            onClick={() => copyToClipboard(vpnData.vpn_password)}
                                                            className="text-indigo-400 hover:text-indigo-300 ml-2 bg-indigo-900/30 p-1.5 rounded"
                                                            title="Copy Password"
                                                        >
                                                            {copied ? <CheckCircle className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>

                                            <a
                                                href={`data:text/plain;charset=utf-8,${encodeURIComponent(vpnData.vpn_config)}`}
                                                download={`cypher_${selectedProgram.substring(0, 8)}.ovpn`}
                                                className="w-full btn-secondary justify-center py-2.5 mt-2"
                                            >
                                                <Download className="h-4 w-4 mr-2" /> Download .ovpn Profile
                                            </a>
                                        </div>

                                        <div className="space-y-4">
                                            <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wider mb-2 border-b border-gray-800 pb-2">Mult-Factor Testing Auth</h3>

                                            <div className="p-4 bg-gray-800/30 border border-gray-700/50 rounded-lg">
                                                <p className="text-xs text-gray-400 mb-4 leading-relaxed">
                                                    Some testing targets require TOTP verification to emulate employee access levels. Add this testing credential to your authenticator app.
                                                </p>

                                                <div className="bg-white p-2 rounded-lg inline-block mb-4 shadow-[0_0_15px_rgba(255,255,255,0.1)]">
                                                    {/* Mock QR Code using a generic placeholder since we only get the URI from backend */}
                                                    <img
                                                        src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(vpnData.totp_uri)}`}
                                                        alt="Testing TOTP QR Code"
                                                        className="w-32 h-32"
                                                    />
                                                </div>

                                                <div>
                                                    <span className="text-xs text-gray-500">Manual Entry Key:</span>
                                                    <div className="flex items-center gap-2 mt-1">
                                                        <code className="bg-black/50 px-2 py-1 rounded text-sm text-indigo-300 font-mono tracking-wider flex-1 text-center">
                                                            {vpnData.testing_totp_secret}
                                                        </code>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
