import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { testingApi } from '../../../api';
import { PageHeader, LoadingSpinner } from '../../../components/common';
import { Activity, Clock, TrendingUp, BarChart3, ArrowLeft, Shield } from 'lucide-react';
import { toast } from 'react-toastify';

export default function ProgramActivity() {
    const { id: programId } = useParams();
    const navigate = useNavigate();

    const { data, isLoading, error } = useQuery({
        queryKey: ['programActivity', programId],
        queryFn: async () => {
            const res = await testingApi.getProgramActivity(programId);
            return res.data;
        },
        enabled: !!programId,
    });

    const qc = useQueryClient();

    const provisionMutation = useMutation({
        mutationFn: () => testingApi.setupTesting(programId),
        onSuccess: (res) => {
            const count = res.data?.provisioned ?? 0;
            toast.success(`VPN provisioned for ${count} researcher(s).`);
            qc.invalidateQueries(['programActivity', programId]);
        },
        onError: (err) =>
            toast.error(err?.response?.data?.detail || 'VPN provisioning failed.'),
    });

    if (isLoading) {
        return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;
    }

    if (error) {
        return (
            <div className="max-w-4xl mx-auto py-12 text-center">
                <p className="text-red-400">Failed to load activity data.</p>
            </div>
        );
    }

    const days = data?.days || [];
    const totalHours = data?.total_hours_last_14_days ?? 0;
    const maxHours = Math.max(...days.map((d) => d.total_active_hours), 0.1);

    return (
        <div className="max-w-4xl mx-auto pb-12">
            <div className="flex items-center gap-3 mb-6">
                <button
                    onClick={() => navigate(-1)}
                    className="btn btn-secondary btn-sm"
                >
                    <ArrowLeft className="h-4 w-4" /> Back
                </button>
            </div>

            <div className="flex items-start justify-between gap-4 mb-2">
                <PageHeader
                    title="Researcher Activity Monitor"
                    subtitle="Anonymized daily activity for this program. Researcher identities and methods are never disclosed."
                />
                <button
                    onClick={() => provisionMutation.mutate()}
                    disabled={provisionMutation.isPending}
                    className="btn-primary shrink-0 flex items-center gap-2 mt-1"
                    title="Provision or refresh VPN credentials for all active researchers in this program"
                >
                    <Shield className="h-4 w-4" />
                    {provisionMutation.isPending ? 'Provisioning…' : 'Provision VPN'}
                </button>
            </div>

            {/* Summary cards */}
            <div className="grid grid-cols-3 gap-4 mt-6 mb-8">
                <div className="card p-5 flex items-center gap-4">
                    <div className="h-10 w-10 rounded-lg bg-cyan-500/10 flex items-center justify-center border border-cyan-500/20">
                        <Clock className="h-5 w-5 text-cyan-400" />
                    </div>
                    <div>
                        <div className="text-2xl font-bold text-white">{totalHours}h</div>
                        <div className="text-xs text-gray-400">Total hours (14 days)</div>
                    </div>
                </div>

                <div className="card p-5 flex items-center gap-4">
                    <div className="h-10 w-10 rounded-lg bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20">
                        <Activity className="h-5 w-5 text-indigo-400" />
                    </div>
                    <div>
                        <div className="text-2xl font-bold text-white">
                            {days.reduce((sum, d) => sum + d.session_count, 0)}
                        </div>
                        <div className="text-xs text-gray-400">Total sessions</div>
                    </div>
                </div>

                <div className="card p-5 flex items-center gap-4">
                    <div className="h-10 w-10 rounded-lg bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20">
                        <TrendingUp className="h-5 w-5 text-emerald-400" />
                    </div>
                    <div>
                        <div className="text-2xl font-bold text-white">
                            {days.length > 0 ? (totalHours / days.length).toFixed(1) : 0}h
                        </div>
                        <div className="text-xs text-gray-400">Avg per active day</div>
                    </div>
                </div>
            </div>

            {/* Bar chart */}
            <div className="card p-6">
                <h3 className="font-bold text-white flex items-center gap-2 mb-6 border-b border-gray-800 pb-3">
                    <BarChart3 className="h-4 w-4 text-cyan-400" />
                    Daily Active Hours — Last 14 Days
                </h3>

                {days.length === 0 ? (
                    <div className="text-center py-12 text-gray-500">
                        No researcher activity recorded in the last 14 days.
                    </div>
                ) : (
                    <div className="space-y-3">
                        {days.map((day) => {
                            const barPct = (day.total_active_hours / maxHours) * 100;
                            const date = new Date(day.date + 'T00:00:00Z');
                            const label = date.toLocaleDateString('en-US', {
                                weekday: 'short',
                                month: 'short',
                                day: 'numeric',
                                timeZone: 'UTC',
                            });
                            return (
                                <div key={day.date} className="flex items-center gap-3">
                                    <div className="w-24 text-xs text-gray-400 text-right shrink-0">{label}</div>
                                    <div className="flex-1 bg-gray-800 rounded-full h-5 relative overflow-hidden">
                                        <div
                                            className="h-full rounded-full bg-gradient-to-r from-cyan-600 to-cyan-400 transition-all duration-500"
                                            style={{ width: `${barPct}%` }}
                                        />
                                    </div>
                                    <div className="w-16 text-xs font-mono text-right shrink-0">
                                        <span className="text-white font-semibold">{day.total_active_hours}h</span>
                                        <span className="text-gray-500 ml-1">({day.session_count})</span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                <p className="mt-6 text-xs text-gray-600 border-t border-gray-800 pt-3">
                    Activity is measured by VPN session duration. Researcher identities,
                    source IPs, and testing methods are never shown to protect research integrity.
                    Session counts are shown in parentheses.
                </p>
            </div>
        </div>
    );
}
