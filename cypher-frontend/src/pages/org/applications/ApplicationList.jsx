import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { programsApi, applicationsApi } from '../../../api';
import { PageHeader, StatusBadge, LoadingSpinner, EmptyState } from '../../../components/common';
import { Users, CheckCircle, XCircle } from 'lucide-react';
import { toast } from 'react-toastify';

export default function OrgApplicationList() {
    const [searchParams] = useSearchParams();
    const programParam = searchParams.get('program');
    const [selectedProgram, setSelectedProgram] = useState(programParam || '');

    // Fetch org programs to populate dropdown
    const { data: programsData, isLoading: isProgramsLoading } = useQuery({
        queryKey: ['orgPrograms', 1],
        queryFn: async () => {
            const res = await programsApi.list({ page: 1, page_size: 100 });
            return res.data;
        }
    });

    const programs = programsData?.items || [];

    // Auto-select: prefer URL param, then first program
    useEffect(() => {
        if (programs.length > 0 && !selectedProgram) {
            const match = programParam && programs.find(p => p.program_id === programParam);
            setSelectedProgram(match ? programParam : programs[0].program_id);
        }
    }, [programs, selectedProgram, programParam]);

    // Fetch applications for selected program
    const { data: applications, isLoading: isAppsLoading, refetch } = useQuery({
        queryKey: ['orgApplications', selectedProgram],
        queryFn: async () => {
            if (!selectedProgram) return [];
            const res = await applicationsApi.listForProgram(selectedProgram);
            return res.data;
        },
        enabled: !!selectedProgram
    });

    const handleAction = async (appId, action) => {
        try {
            if (action === 'select') {
                await applicationsApi.select(appId);
                toast.success('Researcher selected. NDA has been sent.');
            } else if (action === 'reject') {
                await applicationsApi.reject(appId);
                toast.success('Application rejected.');
            }
            refetch();
        } catch (err) {
            toast.error(err.userMessage || `Failed to ${action} application`);
        }
    };

    if (isProgramsLoading) {
        return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;
    }

    return (
        <div>
            <PageHeader
                title="Researcher Applications"
                subtitle="Review anonymised applications and select researchers for your programs"
            />

            {programs.length === 0 ? (
                <div className="card">
                    <EmptyState
                        icon={Users}
                        title="No programs available"
                        description="You need to create a program before receiving applications."
                    />
                </div>
            ) : (
                <div className="space-y-6">
                    <div className="card p-6">
                        <label className="block text-sm font-medium text-gray-300 mb-2">Select Program</label>
                        <select
                            value={selectedProgram}
                            onChange={(e) => setSelectedProgram(e.target.value)}
                            className="input max-w-md"
                        >
                            {programs.map(p => (
                                <option key={p.program_id} value={p.program_id}>{p.title}</option>
                            ))}
                        </select>
                    </div>

                    <div className="card overflow-hidden">
                        {isAppsLoading ? (
                            <div className="flex justify-center py-12"><LoadingSpinner /></div>
                        ) : (!applications || applications.length === 0) ? (
                            <EmptyState
                                icon={Users}
                                title="No applications yet"
                                description="This program has not received any applications."
                            />
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm whitespace-nowrap">
                                    <thead className="bg-gray-800/50 text-gray-400">
                                        <tr>
                                            <th className="px-6 py-4 font-medium">Researcher Alias</th>
                                            <th className="px-6 py-4 font-medium">Reputation Score</th>
                                            <th className="px-6 py-4 font-medium">Applied On</th>
                                            <th className="px-6 py-4 font-medium">Status</th>
                                            <th className="px-6 py-4 font-medium text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-800">
                                        {applications.map((app) => (
                                            <tr key={app.application_id} className="hover:bg-gray-800/20 transition-colors">
                                                <td className="px-6 py-4 font-medium text-white flex items-center gap-2">
                                                    {/* Identity masking enforced by backend, org only sees Researcher ID snippet / alias if provided */}
                                                    <div className="h-6 w-6 bg-gray-700 rounded-full flex items-center justify-center text-xs text-gray-300">
                                                        🛡️
                                                    </div>
                                                    Res-{(app.researcher?.researcher_id || 'Unknown').substring(0, 6)}
                                                </td>
                                                <td className="px-6 py-4 text-emerald-400 font-medium">
                                                    {app.researcher?.reputation_score || 0} pts
                                                </td>
                                                <td className="px-6 py-4 text-gray-400">{new Date(app.created_at).toLocaleDateString()}</td>
                                                <td className="px-6 py-4"><StatusBadge status={app.status} /></td>
                                                <td className="px-6 py-4 text-right space-x-2">
                                                    {app.status === 'PENDING' && (
                                                        <>
                                                            <button
                                                                onClick={() => handleAction(app.application_id, 'select')}
                                                                className="btn-primary py-1 px-3 text-xs"
                                                            >
                                                                Select & Send NDA
                                                            </button>
                                                            <button
                                                                onClick={() => handleAction(app.application_id, 'reject')}
                                                                className="btn-secondary py-1 px-3 text-xs hover:bg-red-900/30 hover:text-red-400 border-red-900/50"
                                                            >
                                                                Reject
                                                            </button>
                                                        </>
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
            )}
        </div>
    );
}
