import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { programsApi } from '../../../api';
import { PageHeader, StatusBadge, LoadingSpinner, EmptyState } from '../../../components/common';
import { Plus, Shield, Users, Trash2, Pencil, Activity } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';

function DeleteConfirmModal({ program, onConfirm, onCancel, loading }) {
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
            <div className="bg-gray-900 border border-gray-700 rounded-xl p-6 max-w-sm w-full mx-4 shadow-xl">
                <h3 className="text-lg font-semibold text-white mb-2">Delete Program?</h3>
                <p className="text-sm text-gray-400 mb-5">
                    Are you sure you want to permanently delete <span className="text-white font-medium">"{program.title}"</span>? This cannot be undone.
                </p>
                <div className="flex gap-3 justify-end">
                    <button onClick={onCancel} className="btn-secondary text-sm" disabled={loading}>Cancel</button>
                    <button
                        onClick={onConfirm}
                        disabled={loading}
                        className="flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-medium transition-colors disabled:opacity-50"
                    >
                        {loading ? 'Deleting...' : 'Delete'}
                    </button>
                </div>
            </div>
        </div>
    );
}

export default function OrgProgramList() {
    const [page, setPage] = useState(1);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const queryClient = useQueryClient();

    const { data, isLoading } = useQuery({
        queryKey: ['orgPrograms', page],
        queryFn: async () => {
            const res = await programsApi.list({ page, page_size: 10 });
            return res.data;
        }
    });

    const handleDelete = async () => {
        setDeleting(true);
        try {
            const res = await programsApi.close(deleteTarget.program_id);
            const wasArchived = res.data?.archived;
            toast.success(wasArchived
                ? 'Program archived (had existing records — data preserved)'
                : 'Program permanently deleted'
            );
            setDeleteTarget(null);
            queryClient.invalidateQueries({ queryKey: ['orgPrograms'] });
        } catch (err) {
            const detail = err.response?.data?.detail || '';
            if (err.response?.status === 409) {
                toast.error(detail || 'Cannot delete — researchers are currently active on this program');
            } else {
                toast.error(detail || 'Failed to delete program');
            }
        } finally {
            setDeleting(false);
        }
    };

    if (isLoading) {
        return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;
    }

    const programs = data?.items || [];

    return (
        <div>
            {deleteTarget && (
                <DeleteConfirmModal
                    program={deleteTarget}
                    onConfirm={handleDelete}
                    onCancel={() => setDeleteTarget(null)}
                    loading={deleting}
                />
            )}

            <PageHeader
                title="Bug Bounty Programs"
                subtitle="Manage your public and private bug bounty programs"
                actions={
                    <Link to="/org/programs/create" className="btn-primary">
                        <Plus className="h-4 w-4" /> Create Program
                    </Link>
                }
            />

            <div className="card overflow-hidden">
                {programs.length === 0 ? (
                    <EmptyState
                        icon={Shield}
                        title="No programs yet"
                        description="Create your first bug bounty program to start receiving vulnerability reports."
                        action={<Link to="/org/programs/create" className="btn-primary mt-2">Create Program</Link>}
                    />
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm whitespace-nowrap">
                            <thead className="bg-gray-800/50 text-gray-400">
                                <tr>
                                    <th className="px-6 py-4 font-medium">Program Title</th>
                                    <th className="px-6 py-4 font-medium">Status</th>
                                    <th className="px-6 py-4 font-medium">Visibility</th>
                                    <th className="px-6 py-4 font-medium">Created</th>
                                    <th className="px-6 py-4 font-medium text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-800">
                                {programs.map((prog) => (
                                    <tr key={prog.program_id} className="hover:bg-gray-800/20 transition-colors">
                                        <td className="px-6 py-4 font-medium text-white">{prog.title}</td>
                                        <td className="px-6 py-4"><StatusBadge status={prog.status} /></td>
                                        <td className="px-6 py-4 text-gray-300 capitalize">{prog.visibility.toLowerCase()}</td>
                                        <td className="px-6 py-4 text-gray-400">{new Date(prog.created_at).toLocaleDateString()}</td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="inline-flex gap-3 items-center">
                                                <Link
                                                    to={`/org/applications?program=${prog.program_id}`}
                                                    className="inline-flex items-center gap-1.5 btn-primary py-1.5 px-3 text-xs"
                                                >
                                                    <Users className="h-3.5 w-3.5" />
                                                    Manage Applications
                                                </Link>
                                                <Link
                                                    to={`/org/programs/${prog.program_id}/edit`}
                                                    className="inline-flex items-center gap-1 text-gray-400 hover:text-white font-medium text-sm transition-colors"
                                                >
                                                    <Pencil className="h-3.5 w-3.5" /> Edit
                                                </Link>
                                                <Link
                                                    to={`/org/programs/${prog.program_id}`}
                                                    className="text-indigo-400 hover:text-indigo-300 font-medium text-sm"
                                                >
                                                    Details
                                                </Link>
                                                <Link
                                                    to={`/org/programs/${prog.program_id}/activity`}
                                                    className="inline-flex items-center gap-1 text-cyan-400 hover:text-cyan-300 font-medium text-sm transition-colors"
                                                    title="View researcher activity heatmap"
                                                >
                                                    <Activity className="h-3.5 w-3.5" /> Activity
                                                </Link>
                                                <button
                                                    onClick={() => setDeleteTarget(prog)}
                                                    className="text-red-500 hover:text-red-400 transition-colors"
                                                    title="Delete program"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </button>
                                            </div>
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
