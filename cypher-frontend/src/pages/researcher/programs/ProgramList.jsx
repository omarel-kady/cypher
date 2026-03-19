import { useState, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { programsApi } from '../../../api';
import { PageHeader, LoadingSpinner, EmptyState } from '../../../components/common';
import { Shield, Search, X } from 'lucide-react';
import { Link } from 'react-router-dom';

function useDebounce(value, delay = 400) {
    const [debounced, setDebounced] = useState(value);
    const timerRef = { current: null };
    const update = useCallback((v) => {
        clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => setDebounced(v), delay);
    }, [delay]);
    // Simple inline debounce without useEffect to keep dependency minimal
    return [debounced, update];
}

export default function ResearcherProgramList() {
    const [page, setPage] = useState(1);
    const [searchInput, setSearchInput] = useState('');
    const [search, setSearch] = useState('');
    const [minBounty, setMinBounty] = useState('');
    const [maxBounty, setMaxBounty] = useState('');

    // Debounce search
    const searchTimer = { current: null };
    const handleSearchChange = (val) => {
        setSearchInput(val);
        clearTimeout(searchTimer.current);
        searchTimer.current = setTimeout(() => { setSearch(val); setPage(1); }, 400);
    };

    const hasFilters = searchInput || minBounty || maxBounty;

    const clearFilters = () => {
        setSearchInput(''); setSearch('');
        setMinBounty(''); setMaxBounty('');
        setPage(1);
    };

    const { data, isLoading } = useQuery({
        queryKey: ['publicPrograms', page, search, minBounty, maxBounty],
        queryFn: async () => {
            const params = { page, page_size: 12 };
            if (search) params.search = search;
            if (minBounty) params.min_bounty = Number(minBounty);
            if (maxBounty) params.max_bounty = Number(maxBounty);
            const res = await programsApi.list(params);
            return res.data;
        },
        keepPreviousData: true,
    });

    const programs = data?.items || [];
    const totalPages = data?.pages || 1;

    return (
        <div>
            <PageHeader
                title="Discover Programs"
                subtitle="Find bug bounty programs and start hunting"
            />

            {/* Filter Bar */}
            <div className="mb-6 flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
                    <input
                        type="text"
                        placeholder="Search programs..."
                        className="input pl-10"
                        value={searchInput}
                        onChange={e => handleSearchChange(e.target.value)}
                    />
                </div>
                <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
                    <input
                        type="number"
                        placeholder="Min bounty"
                        className="input pl-7 w-36"
                        value={minBounty}
                        onChange={e => { setMinBounty(e.target.value); setPage(1); }}
                    />
                </div>
                <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
                    <input
                        type="number"
                        placeholder="Max bounty"
                        className="input pl-7 w-36"
                        value={maxBounty}
                        onChange={e => { setMaxBounty(e.target.value); setPage(1); }}
                    />
                </div>
                {hasFilters && (
                    <button onClick={clearFilters} className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-white transition-colors px-3">
                        <X className="h-4 w-4" /> Clear
                    </button>
                )}
            </div>

            {isLoading ? (
                <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>
            ) : programs.length === 0 ? (
                <div className="card">
                    <EmptyState
                        icon={Shield}
                        title="No programs found"
                        description={hasFilters ? "No programs match your filters. Try adjusting them." : "There are currently no active public programs available."}
                    />
                </div>
            ) : (
                <>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {programs.map((prog) => {
                            const maxB = prog.max_bounty;
                            const bountyLabel = maxB ? `Up to $${Number(maxB).toLocaleString()}` : 'Bounty TBD';
                            return (
                                <Link
                                    key={prog.program_id}
                                    to={`/programs/${prog.program_id}`}
                                    className="card p-6 block hover:bg-gray-800 transition-all border border-gray-800 hover:border-gray-700 group"
                                >
                                    <div className="flex justify-between items-start mb-4">
                                        <div className="h-10 w-10 bg-indigo-900/50 rounded-lg flex items-center justify-center text-indigo-400 font-bold border border-indigo-800/50">
                                            {prog.title.charAt(0).toUpperCase()}
                                        </div>
                                        <div className="bg-emerald-500/10 text-emerald-400 text-xs px-2 py-1 rounded font-medium border border-emerald-500/20">
                                            Active
                                        </div>
                                    </div>

                                    <h3 className="text-lg font-bold text-white mb-2 group-hover:text-indigo-400 transition-colors">
                                        {prog.title}
                                    </h3>
                                    <p className="text-sm text-gray-400 line-clamp-2 mb-4">
                                        {prog.description || 'No description provided.'}
                                    </p>

                                    <div className="flex items-center justify-between text-sm mt-auto pt-4 border-t border-gray-800">
                                        <span className="text-gray-500 font-medium">Bounties</span>
                                        <span className="text-indigo-400 font-bold">{bountyLabel}</span>
                                    </div>
                                </Link>
                            );
                        })}
                    </div>

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div className="flex justify-center items-center gap-4 mt-8">
                            <button
                                onClick={() => setPage(p => Math.max(1, p - 1))}
                                disabled={page === 1}
                                className="btn-secondary text-sm py-1.5 px-4 disabled:opacity-40"
                            >
                                Previous
                            </button>
                            <span className="text-sm text-gray-400">Page {page} of {totalPages}</span>
                            <button
                                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                                disabled={page === totalPages}
                                className="btn-secondary text-sm py-1.5 px-4 disabled:opacity-40"
                            >
                                Next
                            </button>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
