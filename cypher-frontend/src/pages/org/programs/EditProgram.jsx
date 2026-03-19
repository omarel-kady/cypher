import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { programsApi } from '../../../api';
import { PageHeader, LoadingSpinner, StatusBadge } from '../../../components/common';
import { Pencil, Check, X, Plus, Loader2, Info } from 'lucide-react';
import { toast } from 'react-toastify';

// ── Inline editable field wrapper ─────────────────────────────────────────────
function Section({ title, onSave, saving, children, viewContent }) {
    const [editing, setEditing] = useState(false);

    const handleSave = async () => {
        const ok = await onSave();
        if (ok !== false) setEditing(false);
    };

    return (
        <div className="card p-6">
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-semibold text-white">{title}</h3>
                {!editing ? (
                    <button
                        onClick={() => setEditing(true)}
                        className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-indigo-400 transition-colors border border-gray-700 hover:border-indigo-700 rounded-lg px-3 py-1.5"
                    >
                        <Pencil className="h-3.5 w-3.5" /> Edit
                    </button>
                ) : (
                    <div className="flex gap-2">
                        <button
                            onClick={handleSave}
                            disabled={saving}
                            className="flex items-center gap-1.5 text-xs bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg px-3 py-1.5 transition-colors disabled:opacity-50"
                        >
                            {saving ? <Loader2 className="animate-spin h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />}
                            Save
                        </button>
                        <button
                            onClick={() => setEditing(false)}
                            className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-white border border-gray-700 rounded-lg px-3 py-1.5 transition-colors"
                        >
                            <X className="h-3.5 w-3.5" /> Cancel
                        </button>
                    </div>
                )}
            </div>
            {editing ? children : viewContent}
        </div>
    );
}

function ViewRow({ label, value }) {
    if (!value && value !== false && value !== 0) return null;
    return (
        <div className="flex justify-between py-1.5 border-b border-gray-800/50 last:border-0">
            <span className="text-sm text-gray-400">{label}</span>
            <span className="text-sm text-white font-medium max-w-xs text-right">{String(value)}</span>
        </div>
    );
}

export default function EditProgram() {
    const { id: programId } = useParams();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState('');
    const [programStatus, setProgramStatus] = useState('DRAFT');
    const [transitioning, setTransitioning] = useState(false);
    const [scopes, setScopes] = useState([]);
    const [showScopeForm, setShowScopeForm] = useState(false);
    const [newScope, setNewScope] = useState({ asset_identifier: '', instruction_notes: '', is_in_scope: true });
    const [addingScope, setAddingScope] = useState(false);

    // Section states
    const [basics, setBasics] = useState({ title: '', description: '', visibility: 'PUBLIC' });
    const [bounty, setBounty] = useState({ low_min: '', low_max: '', medium_min: '', medium_max: '', high_min: '', high_max: '', critical_min: '', critical_max: '' });
    const [settings, setSettings] = useState({ start_date: '', end_date: '', disclosure_policy: '', testing_limitation: '', allow_duplicates: false, allow_public_disclosure: false });

    const merge = (setter) => (patch) => setter(p => ({ ...p, ...patch }));

    useEffect(() => {
        const load = async () => {
            try {
                const [progRes, scopeRes] = await Promise.all([
                    programsApi.get(programId),
                    programsApi.getScope(programId).catch(() => ({ data: [] })),
                ]);
                const p = progRes.data;
                setProgramStatus(p.status);
                setBasics({ title: p.title || '', description: p.description || '', visibility: p.visibility || 'PUBLIC' });
                if (p.reward_config) {
                    const rc = p.reward_config;
                    setBounty({
                        low_min: rc.low?.[0] ?? '', low_max: rc.low?.[1] ?? '',
                        medium_min: rc.medium?.[0] ?? '', medium_max: rc.medium?.[1] ?? '',
                        high_min: rc.high?.[0] ?? '', high_max: rc.high?.[1] ?? '',
                        critical_min: rc.critical?.[0] ?? '', critical_max: rc.critical?.[1] ?? '',
                    });
                }
                setSettings({
                    start_date: p.start_date || '',
                    end_date: p.end_date || '',
                    disclosure_policy: p.setting?.disclosure_policy || '',
                    testing_limitation: p.setting?.testing_limitation || '',
                    allow_duplicates: p.setting?.allow_duplicates || false,
                    allow_public_disclosure: p.setting?.allow_public_disclosure || false,
                });
                setScopes(scopeRes.data || []);
            } catch {
                toast.error('Failed to load program');
                navigate('/org/programs');
            } finally {
                setLoading(false);
            }
        };
        load();
    }, [programId]);

    // ── Save handlers ──────────────────────────────────────────────────────────
    const saveBasics = async () => {
        setSaving('basics');
        try {
            await programsApi.update(programId, { title: basics.title, description: basics.description, visibility: basics.visibility });
            toast.success('Details saved');
        } catch (e) {
            toast.error(e.response?.data?.detail || 'Failed to save');
            return false;
        } finally { setSaving(''); }
    };

    const saveBounty = async () => {
        setSaving('bounty');
        try {
            await programsApi.update(programId, {
                reward_config: {
                    low_bounty_min: Number(bounty.low_min), low_bounty_max: Number(bounty.low_max),
                    medium_bounty_min: Number(bounty.medium_min), medium_bounty_max: Number(bounty.medium_max),
                    high_bounty_min: Number(bounty.high_min), high_bounty_max: Number(bounty.high_max),
                    critical_bounty_min: Number(bounty.critical_min), critical_bounty_max: Number(bounty.critical_max),
                }
            });
            toast.success('Bounty saved');
        } catch (e) {
            toast.error(e.response?.data?.detail || 'Failed to save bounty');
            return false;
        } finally { setSaving(''); }
    };

    const saveSettings = async () => {
        setSaving('settings');
        try {
            await programsApi.update(programId, {
                start_date: settings.start_date || undefined,
                end_date: settings.end_date || undefined,
                setting: {
                    disclosure_policy: settings.disclosure_policy,
                    testing_limitation: settings.testing_limitation,
                    allow_duplicates: settings.allow_duplicates,
                    allow_public_disclosure: settings.allow_public_disclosure,
                }
            });
            toast.success('Settings saved');
        } catch (e) {
            toast.error(e.response?.data?.detail || 'Failed to save settings');
            return false;
        } finally { setSaving(''); }
    };

    const addScope = async () => {
        if (!newScope.asset_identifier.trim()) return;
        setAddingScope(true);
        try {
            const res = await programsApi.addScope(programId, newScope);
            setScopes(s => [...s, { ...newScope, scope_id: res.data.scope_id }]);
            setNewScope({ asset_identifier: '', instruction_notes: '', is_in_scope: true });
            setShowScopeForm(false);
            toast.success('Target added');
        } catch {
            toast.error('Failed to add target');
        } finally { setAddingScope(false); }
    };

    // ── Status transition ──────────────────────────────────────────────────────
    const transitions = {
        DRAFT: { next: 'PUBLISHED', label: 'Publish Program', color: 'bg-emerald-600 hover:bg-emerald-700' },
        PUBLISHED: { next: 'CLOSED', label: 'Close Program', color: 'bg-amber-600 hover:bg-amber-700' },
        CLOSED: { next: 'ARCHIVED', label: 'Archive Program', color: 'bg-gray-600 hover:bg-gray-700' },
    };
    const transition = transitions[programStatus];

    const handleTransition = async () => {
        setTransitioning(true);
        try {
            await programsApi.transitionStatus(programId, transition.next);
            toast.success(`Program ${transition.next.toLowerCase()}`);
            setProgramStatus(transition.next);
        } catch (e) {
            toast.error(e.response?.data?.detail || 'Failed');
        } finally { setTransitioning(false); }
    };

    if (loading) return <div className="flex justify-center items-center py-32"><LoadingSpinner size="lg" /></div>;

    const isDraft = programStatus === 'DRAFT';

    return (
        <div className="max-w-3xl mx-auto space-y-5">
            <PageHeader
                title={basics.title || 'Edit Program'}
                subtitle="Click Edit on any section to make changes"
            />

            {/* ── Program Status ─────────────────────────────────────────── */}
            <div className="card p-6 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <span className="text-sm text-gray-400">Status</span>
                    <StatusBadge status={programStatus} />
                </div>
                {transition ? (
                    <button
                        onClick={handleTransition}
                        disabled={transitioning}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-white text-sm font-medium transition-colors disabled:opacity-50 ${transition.color}`}
                    >
                        {transitioning ? <Loader2 className="animate-spin h-4 w-4" /> : transition.label}
                    </button>
                ) : (
                    <span className="text-xs text-gray-500 italic">No further transitions</span>
                )}
            </div>

            {/* ── Basics ────────────────────────────────────────────────── */}
            <Section
                title="Program Details"
                saving={saving === 'basics'}
                onSave={saveBasics}
                viewContent={
                    <div className="space-y-1">
                        <ViewRow label="Title" value={basics.title} />
                        <ViewRow label="Visibility" value={basics.visibility} />
                        {basics.description && (
                            <div className="pt-2">
                                <p className="text-xs text-gray-500 mb-1">Description</p>
                                <p className="text-sm text-gray-300 whitespace-pre-wrap line-clamp-4">{basics.description}</p>
                            </div>
                        )}
                    </div>
                }
            >
                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-1">Title</label>
                        <input className="input" value={basics.title} onChange={e => merge(setBasics)({ title: e.target.value })} />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-1">Description & Rules</label>
                        <textarea rows={5} className="input font-mono text-sm" value={basics.description} onChange={e => merge(setBasics)({ description: e.target.value })} />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-1">Visibility</label>
                        <div className="grid grid-cols-2 gap-3">
                            {['PUBLIC', 'PRIVATE'].map(v => (
                                <button key={v} type="button" onClick={() => merge(setBasics)({ visibility: v })}
                                    className={`rounded-lg border-2 p-3 text-sm font-medium transition-colors ${basics.visibility === v ? 'border-indigo-500 bg-indigo-900/30 text-indigo-300' : 'border-gray-700 text-gray-400 hover:border-gray-600'}`}>
                                    {v === 'PUBLIC' ? '🌐 Public' : '🔒 Private'}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </Section>

            {/* ── Scope ─────────────────────────────────────────────────── */}
            <div className="card p-6">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-base font-semibold text-white">Scope Targets</h3>
                    <button onClick={() => setShowScopeForm(s => !s)}
                        className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-indigo-400 transition-colors border border-gray-700 hover:border-indigo-700 rounded-lg px-3 py-1.5">
                        <Plus className="h-3.5 w-3.5" /> Add Target
                    </button>
                </div>

                {scopes.length === 0 && !showScopeForm && (
                    <p className="text-sm text-gray-500 italic">No targets defined yet.</p>
                )}

                <div className="space-y-2">
                    {scopes.map((s, i) => (
                        <div key={i} className="flex items-start justify-between rounded-lg bg-gray-800/50 px-4 py-2.5 border border-gray-700/50">
                            <div>
                                <span className={`text-xs font-semibold px-2 py-0.5 rounded mr-2 ${s.is_in_scope ? 'bg-emerald-900/50 text-emerald-400' : 'bg-red-900/50 text-red-400'}`}>
                                    {s.is_in_scope ? 'In Scope' : 'Out of Scope'}
                                </span>
                                <span className="text-sm text-white font-mono">{s.asset_identifier}</span>
                                {s.instruction_notes && <p className="text-xs text-gray-400 mt-0.5">{s.instruction_notes}</p>}
                            </div>
                        </div>
                    ))}
                </div>

                {showScopeForm && (
                    <div className="mt-4 rounded-lg border border-indigo-800/50 bg-indigo-900/10 p-4 space-y-3">
                        <input className="input" placeholder="Asset identifier (e.g. https://app.example.com)"
                            value={newScope.asset_identifier} onChange={e => setNewScope(s => ({ ...s, asset_identifier: e.target.value }))} />
                        <input className="input" placeholder="Notes (optional)"
                            value={newScope.instruction_notes} onChange={e => setNewScope(s => ({ ...s, instruction_notes: e.target.value }))} />
                        <label className="flex items-center gap-2 cursor-pointer">
                            <input type="checkbox" className="rounded" checked={newScope.is_in_scope}
                                onChange={e => setNewScope(s => ({ ...s, is_in_scope: e.target.checked }))} />
                            <span className="text-sm text-gray-300">In scope</span>
                        </label>
                        <div className="flex gap-2">
                            <button onClick={addScope} disabled={addingScope} className="btn-primary text-sm py-1.5">
                                {addingScope ? <Loader2 className="animate-spin h-4 w-4" /> : 'Add'}
                            </button>
                            <button onClick={() => setShowScopeForm(false)} className="btn-secondary text-sm py-1.5">Cancel</button>
                        </div>
                    </div>
                )}
            </div>

            {/* ── Bounty ────────────────────────────────────────────────── */}
            <Section
                title="Bounty Configuration (USD)"
                saving={saving === 'bounty'}
                onSave={isDraft ? saveBounty : () => {}}
                viewContent={
                    <div className="space-y-1">
                        {[
                            { key: 'low', label: 'Low', color: 'text-blue-400' },
                            { key: 'medium', label: 'Medium', color: 'text-yellow-400' },
                            { key: 'high', label: 'High', color: 'text-orange-400' },
                            { key: 'critical', label: 'Critical', color: 'text-red-400' },
                        ].map(({ key, label, color }) => (
                            <div key={key} className="flex justify-between py-1.5 border-b border-gray-800/50 last:border-0">
                                <span className={`text-sm font-semibold ${color}`}>{label}</span>
                                <span className="text-sm text-white">
                                    {bounty[`${key}_min`] && bounty[`${key}_max`]
                                        ? `$${bounty[`${key}_min`]} – $${bounty[`${key}_max`]}`
                                        : <span className="text-gray-500">Not set</span>}
                                </span>
                            </div>
                        ))}
                    </div>
                }
            >
                {!isDraft && (
                    <div className="flex items-start gap-3 rounded-lg bg-amber-900/20 border border-amber-700/30 px-4 py-3 mb-4">
                        <Info className="h-4 w-4 text-amber-400 mt-0.5 shrink-0" />
                        <p className="text-sm text-amber-300">Bounty amounts can only be changed while the program is in <strong>Draft</strong> status.</p>
                    </div>
                )}
                <div className="space-y-3">
                    {[
                        { key: 'low', label: 'Low', color: 'text-blue-400' },
                        { key: 'medium', label: 'Medium', color: 'text-yellow-400' },
                        { key: 'high', label: 'High', color: 'text-orange-400' },
                        { key: 'critical', label: 'Critical', color: 'text-red-400' },
                    ].map(({ key, label, color }) => (
                        <div key={key} className="flex items-center gap-4">
                            <span className={`w-20 text-sm font-semibold ${color}`}>{label}</span>
                            <div className="flex-1 flex items-center gap-3">
                                <div className="relative flex-1">
                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
                                    <input type="number" className={`input pl-7 ${!isDraft ? 'opacity-40 cursor-not-allowed' : ''}`}
                                        placeholder="Min" disabled={!isDraft}
                                        value={bounty[`${key}_min`]} onChange={e => merge(setBounty)({ [`${key}_min`]: e.target.value })} />
                                </div>
                                <span className="text-gray-500">—</span>
                                <div className="relative flex-1">
                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
                                    <input type="number" className={`input pl-7 ${!isDraft ? 'opacity-40 cursor-not-allowed' : ''}`}
                                        placeholder="Max" disabled={!isDraft}
                                        value={bounty[`${key}_max`]} onChange={e => merge(setBounty)({ [`${key}_max`]: e.target.value })} />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </Section>

            {/* ── Settings ──────────────────────────────────────────────── */}
            <Section
                title="Settings & Dates"
                saving={saving === 'settings'}
                onSave={saveSettings}
                viewContent={
                    <div className="space-y-1">
                        <ViewRow label="Start Date" value={settings.start_date} />
                        <ViewRow label="End Date" value={settings.end_date} />
                        <ViewRow label="Allow Duplicates" value={settings.allow_duplicates ? 'Yes' : 'No'} />
                        <ViewRow label="Allow Public Disclosure" value={settings.allow_public_disclosure ? 'Yes' : 'No'} />
                        {settings.disclosure_policy && (
                            <div className="pt-2">
                                <p className="text-xs text-gray-500 mb-1">Policy</p>
                                <p className="text-sm text-gray-300 whitespace-pre-wrap line-clamp-3">{settings.disclosure_policy}</p>
                            </div>
                        )}
                        {settings.testing_limitation && (
                            <div className="pt-2">
                                <p className="text-xs text-gray-500 mb-1">Testing Limitations</p>
                                <p className="text-sm text-gray-300 whitespace-pre-wrap line-clamp-3">{settings.testing_limitation}</p>
                            </div>
                        )}
                    </div>
                }
            >
                <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">Start Date</label>
                            <input type="date" className="input" value={settings.start_date} onChange={e => merge(setSettings)({ start_date: e.target.value })} />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">End Date</label>
                            <input type="date" className="input" value={settings.end_date} onChange={e => merge(setSettings)({ end_date: e.target.value })} />
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-1">Policy / Rules of Engagement</label>
                        <textarea rows={4} className="input text-sm" value={settings.disclosure_policy}
                            onChange={e => merge(setSettings)({ disclosure_policy: e.target.value })} />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-1">Testing Limitations</label>
                        <textarea rows={3} className="input text-sm" value={settings.testing_limitation}
                            onChange={e => merge(setSettings)({ testing_limitation: e.target.value })} />
                    </div>
                    <div className="space-y-3">
                        {[
                            { key: 'allow_duplicates', label: 'Allow duplicate bug reports' },
                            { key: 'allow_public_disclosure', label: 'Allow public disclosure after fix' },
                        ].map(({ key, label }) => (
                            <label key={key} className="flex items-center gap-3 cursor-pointer">
                                <input type="checkbox" className="rounded" checked={settings[key]}
                                    onChange={e => merge(setSettings)({ [key]: e.target.checked })} />
                                <span className="text-sm text-gray-300">{label}</span>
                            </label>
                        ))}
                    </div>
                </div>
            </Section>

            <div className="flex justify-end pb-8">
                <button onClick={() => navigate('/org/programs')} className="btn-secondary">
                    ← Back to Programs
                </button>
            </div>
        </div>
    );
}
