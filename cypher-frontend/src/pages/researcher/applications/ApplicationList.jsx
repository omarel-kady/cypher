import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { applicationsApi } from '../../../api';
import { PageHeader, StatusBadge, LoadingSpinner, EmptyState } from '../../../components/common';
import { Send, FileText, CheckCircle, XCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';

export default function ResearcherApplicationList() {
    const { data: applications, isLoading, refetch } = useQuery({
        queryKey: ['myApplications'],
        queryFn: async () => {
            const res = await applicationsApi.myApplications();
            return res.data;
        }
    });

    const handleSignNDA = async (appId) => {
        try {
            await applicationsApi.accept(appId);
            toast.success('NDA Signed! VPN credentials have been generated.');
            refetch();
        } catch (err) {
            toast.error('Failed to sign NDA');
        }
    };

    const handleDecline = async (appId) => {
        try {
            await applicationsApi.reject(appId);
            toast.info('Selection declined.');
            refetch();
        } catch (err) {
            toast.error('Failed to decline selection');
        }
    };

    if (isLoading) {
        return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;
    }

    return (
        <div>
            <PageHeader
                title="My Applications"
                subtitle="Track the status of your program applications and sign NDAs"
            />

            <div className="card overflow-hidden">
                {(!applications || applications.length === 0) ? (
                    <EmptyState
                        icon={Send}
                        title="No applications found"
                        description="You haven't applied to any bug bounty programs yet."
                        action={<Link to="/programs" className="btn-primary mt-2">Discover Programs</Link>}
                    />
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm whitespace-nowrap">
                            <thead className="bg-gray-800/50 text-gray-400">
                                <tr>
                                    <th className="px-6 py-4 font-medium">Program Title</th>
                                    <th className="px-6 py-4 font-medium">Status</th>
                                    <th className="px-6 py-4 font-medium">Applied On</th>
                                    <th className="px-6 py-4 font-medium text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-800">
                                {applications.map((app) => (
                                    <tr key={app.application_id} className="hover:bg-gray-800/20 transition-colors">
                                        {/* In a real app we'd join with Programs to get the Title, for now we show ID or placeholder if backend doesn't return title in /myApplications */}
                                        <td className="px-6 py-4 font-medium text-white">
                                            {app.program_title || `Program ${app.program_id.substring(0, 8)}`}
                                        </td>
                                        <td className="px-6 py-4"><StatusBadge status={app.status} /></td>
                                        <td className="px-6 py-4 text-gray-400">{new Date(app.created_at).toLocaleDateString()}</td>
                                        <td className="px-6 py-4 text-right">
                                            {app.status === 'SELECTED' ? (
                                                <div className="inline-flex gap-2 justify-end">
                                                    <button
                                                        onClick={() => handleSignNDA(app.application_id)}
                                                        className="btn-primary py-1.5 px-3 flex items-center"
                                                    >
                                                        <FileText className="h-4 w-4 mr-2" /> Sign NDA
                                                    </button>
                                                    <button
                                                        onClick={() => handleDecline(app.application_id)}
                                                        className="py-1.5 px-3 rounded-lg border border-red-500/50 text-red-400 hover:bg-red-500/10 transition-colors text-sm flex items-center"
                                                    >
                                                        <XCircle className="h-4 w-4 mr-1" /> Decline
                                                    </button>
                                                </div>
                                            ) : app.status === 'ACTIVE' || app.status === 'ACCEPTED' ? (
                                                <span className="inline-flex items-center text-emerald-400 font-medium text-xs">
                                                    <CheckCircle className="h-4 w-4 mr-1" /> NDA Signed
                                                </span>
                                            ) : (
                                                <span className="text-gray-500 font-medium text-xs">Awaiting Review</span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
