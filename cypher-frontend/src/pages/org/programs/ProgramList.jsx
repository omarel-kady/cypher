import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { programsApi } from '../../../api';
import { PageHeader, StatusBadge, LoadingSpinner, EmptyState } from '../../../components/common';
import { Plus, Shield, Users } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function OrgProgramList() {
    const [page, setPage] = useState(1);

    const { data, isLoading } = useQuery({
        queryKey: ['orgPrograms', page],
        queryFn: async () => {
            const res = await programsApi.list({ page, page_size: 10 });
            return res.data;
        }
    });

    if (isLoading) {
        return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;
    }

    const programs = data?.items || [];

    return (
        <div>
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
                                                    to={`/org/programs/${prog.program_id}`}
                                                    className="text-indigo-400 hover:text-indigo-300 font-medium text-sm"
                                                >
                                                    Details
                                                </Link>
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
