import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { programsApi } from '../../../api';
import { PageHeader, LoadingSpinner, EmptyState } from '../../../components/common';
import { Shield, ChevronRight, Search } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function ResearcherProgramList() {
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState('');

    const { data, isLoading } = useQuery({
        queryKey: ['publicPrograms', page],
        queryFn: async () => {
            // The backend enforces that researchers only see PUBLISHED and PUBLIC programs
            const res = await programsApi.list({ page, page_size: 10 });
            return res.data;
        }
    });

    if (isLoading) {
        return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;
    }

    const programs = data?.items || [];

    // Filter by search term on client side for simplicity
    const filteredPrograms = programs.filter(p =>
        p.title.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div>
            <PageHeader
                title="Discover Programs"
                subtitle="Find bug bounty programs and start hunting"
            />

            <div className="mb-6 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-500" />
                <input
                    type="text"
                    placeholder="Search programs..."
                    className="input pl-10"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
            </div>

            {filteredPrograms.length === 0 ? (
                <div className="card">
                    <EmptyState
                        icon={Shield}
                        title="No programs found"
                        description="There are currently no active public programs available matching your search."
                    />
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredPrograms.map((prog) => (
                        <Link key={prog.program_id} to={`/programs/${prog.program_id}`} className="card p-6 block hover:bg-gray-800 transition-all border border-gray-800 hover:border-gray-700 group">
                            <div className="flex justify-between items-start mb-4">
                                <div className="h-10 w-10 bg-indigo-900/50 rounded-lg flex items-center justify-center text-indigo-400 font-bold border border-indigo-800/50">
                                    {prog.title.charAt(0).toUpperCase()}
                                </div>
                                <div className="bg-emerald-500/10 text-emerald-400 text-xs px-2 py-1 rounded font-medium border border-emerald-500/20">
                                    Active
                                </div>
                            </div>

                            <h3 className="text-lg font-bold text-white mb-2 group-hover:text-indigo-400 transition-colors">{prog.title}</h3>
                            <p className="text-sm text-gray-400 line-clamp-2 mb-4">
                                {prog.description || "No description provided."}
                            </p>

                            <div className="flex items-center justify-between text-sm mt-auto pt-4 border-t border-gray-800">
                                <span className="text-gray-500 font-medium">Bounties Up To</span>
                                <span className="text-indigo-400 font-bold">
                                    {/* Ideally backend provides max bounty, we assume a high limit for demo */}
                                    $5,000+
                                </span>
                            </div>
                        </Link>
                    ))}
                </div>
            )}
        </div>
    );
}
