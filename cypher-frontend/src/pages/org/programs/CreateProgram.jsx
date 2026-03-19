import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { programsApi } from '../../../api';
import { PageHeader } from '../../../components/common';
import { Check, ChevronRight, Loader2, Plus, Trash2 } from 'lucide-react';
import { toast } from 'react-toastify';

const STEPS = ['Basics', 'Scope', 'Bounty', 'Settings', 'Review'];

function StepIndicator({ current }) {
    return (
        <div className="flex items-center justify-center mb-8">
            {STEPS.map((label, i) => (
                <div key={i} className="flex items-center">
                    <div className="flex flex-col items-center">
                        <div className={`h-8 w-8 rounded-full flex items-center justify-center text-sm font-bold border-2 transition-colors ${
                            i < current ? 'bg-indigo-600 border-indigo-600 text-white'
                            : i === current ? 'border-indigo-500 text-indigo-400'
                            : 'border-gray-700 text-gray-600'
                        }`}>
                            {i < current ? <Check className="h-4 w-4" /> : i + 1}
                        </div>
                        <span className={`text-xs mt-1 font-medium ${i === current ? 'text-indigo-400' : i < current ? 'text-gray-400' : 'text-gray-600'}`}>
                            {label}
                        </span>
                    </div>
                    {i < STEPS.length - 1 && (
                        <div className={`h-0.5 w-12 md:w-20 mb-4 mx-1 transition-colors ${i < current ? 'bg-indigo-600' : 'bg-gray-700'}`} />
                    )}
                </div>
            ))}
        </div>
    );
}

// ── Step 1: Basics ────────────────────────────────────────────────────────────
function StepBasics({ data, onChange, onNext }) {
    const [loading, setLoading] = useState(false);
    const [err, setErr] = useState('');

    const handleNext = async () => {
        if (!data.title.trim()) { setErr('Title is required'); return; }
        setErr('');
        setLoading(true);
        try {
            const res = await programsApi.create({
                title: data.title,
                description: data.description,
                visibility: data.visibility,
            });
            onNext(res.data.program_id);
        } catch (e) {
            toast.error(e.response?.data?.detail || 'Failed to create program');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="card p-6 space-y-5">
            <h3 className="text-lg font-semibold text-white">Program Basics</h3>

            <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Title *</label>
                <input
                    className="input"
                    placeholder="e.g. Acme Corp Main Web App"
                    value={data.title}
                    onChange={e => onChange({ title: e.target.value })}
                />
                {err && <p className="mt-1 text-sm text-red-500">{err}</p>}
            </div>

            <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Description & Rules</label>
                <textarea
                    rows={5}
                    className="input font-mono text-sm"
                    placeholder="Provide program rules, acceptable testing methods, etc. (Markdown supported)"
                    value={data.description}
                    onChange={e => onChange({ description: e.target.value })}
                />
            </div>

            <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Visibility</label>
                <div className="grid grid-cols-2 gap-3">
                    {['PUBLIC', 'PRIVATE'].map(v => (
                        <button
                            key={v}
                            type="button"
                            onClick={() => onChange({ visibility: v })}
                            className={`rounded-lg border-2 p-3 text-sm font-medium transition-colors ${
                                data.visibility === v
                                    ? 'border-indigo-500 bg-indigo-900/30 text-indigo-300'
                                    : 'border-gray-700 text-gray-400 hover:border-gray-600'
                            }`}
                        >
                            {v === 'PUBLIC' ? '🌐 Public — All researchers' : '🔒 Private — Invite only'}
                        </button>
                    ))}
                </div>
            </div>

            <div className="flex justify-end">
                <button onClick={handleNext} disabled={loading} className="btn-primary flex items-center gap-2">
                    {loading ? <Loader2 className="animate-spin h-4 w-4" /> : <>Next <ChevronRight className="h-4 w-4" /></>}
                </button>
            </div>
        </div>
    );
}

// ── Step 2: Scope ─────────────────────────────────────────────────────────────
function StepScope({ programId, scopes, onScopesChange, onNext, onBack }) {
    const [form, setForm] = useState({ asset_identifier: '', instruction_notes: '', is_in_scope: true });
    const [adding, setAdding] = useState(false);
    const [showForm, setShowForm] = useState(false);

    const handleAdd = async () => {
        if (!form.asset_identifier.trim()) return;
        setAdding(true);
        try {
            const res = await programsApi.addScope(programId, form);
            onScopesChange([...scopes, { ...form, scope_id: res.data.scope_id }]);
            setForm({ asset_identifier: '', instruction_notes: '', is_in_scope: true });
            setShowForm(false);
        } catch (e) {
            toast.error('Failed to add scope target');
        } finally {
            setAdding(false);
        }
    };

    return (
        <div className="card p-6 space-y-5">
            <h3 className="text-lg font-semibold text-white">Scope Targets</h3>
            <p className="text-sm text-gray-400">Define the assets researchers are allowed to test.</p>

            {scopes.length > 0 && (
                <div className="space-y-2">
                    {scopes.map((s, i) => (
                        <div key={i} className="flex items-center justify-between rounded-lg bg-gray-800/50 px-4 py-3 border border-gray-700">
                            <div>
                                <span className={`text-xs font-semibold px-2 py-0.5 rounded mr-2 ${s.is_in_scope ? 'bg-emerald-900/50 text-emerald-400' : 'bg-red-900/50 text-red-400'}`}>
                                    {s.is_in_scope ? 'In Scope' : 'Out of Scope'}
                                </span>
                                <span className="text-sm text-white font-mono">{s.asset_identifier}</span>
                                {s.instruction_notes && <p className="text-xs text-gray-400 mt-0.5 ml-1">{s.instruction_notes}</p>}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {showForm ? (
                <div className="rounded-lg border border-indigo-800/50 bg-indigo-900/10 p-4 space-y-3">
                    <input
                        className="input"
                        placeholder="Asset identifier (e.g. https://app.example.com, 192.168.1.0/24)"
                        value={form.asset_identifier}
                        onChange={e => setForm(f => ({ ...f, asset_identifier: e.target.value }))}
                    />
                    <input
                        className="input"
                        placeholder="Notes (optional)"
                        value={form.instruction_notes}
                        onChange={e => setForm(f => ({ ...f, instruction_notes: e.target.value }))}
                    />
                    <div className="flex items-center gap-2">
                        <input
                            type="checkbox"
                            id="is_in_scope"
                            checked={form.is_in_scope}
                            onChange={e => setForm(f => ({ ...f, is_in_scope: e.target.checked }))}
                            className="rounded"
                        />
                        <label htmlFor="is_in_scope" className="text-sm text-gray-300">In scope (uncheck for out-of-scope)</label>
                    </div>
                    <div className="flex gap-2">
                        <button onClick={handleAdd} disabled={adding} className="btn-primary text-sm py-1.5">
                            {adding ? <Loader2 className="animate-spin h-4 w-4" /> : 'Add Target'}
                        </button>
                        <button onClick={() => setShowForm(false)} className="btn-secondary text-sm py-1.5">Cancel</button>
                    </div>
                </div>
            ) : (
                <button onClick={() => setShowForm(true)} className="flex items-center gap-2 text-sm text-indigo-400 hover:text-indigo-300 transition-colors">
                    <Plus className="h-4 w-4" /> Add Target
                </button>
            )}

            <div className="flex justify-between pt-2">
                <button onClick={onBack} className="btn-secondary">Back</button>
                <button onClick={onNext} className="btn-primary flex items-center gap-2">
                    Next <ChevronRight className="h-4 w-4" />
                </button>
            </div>
        </div>
    );
}

// ── Step 3: Bounty ────────────────────────────────────────────────────────────
function StepBounty({ programId, data, onChange, onNext, onBack }) {
    const [loading, setLoading] = useState(false);

    const tiers = [
        { key: 'low', label: 'Low', color: 'text-blue-400' },
        { key: 'medium', label: 'Medium', color: 'text-yellow-400' },
        { key: 'high', label: 'High', color: 'text-orange-400' },
        { key: 'critical', label: 'Critical', color: 'text-red-400' },
    ];

    const handleNext = async () => {
        setLoading(true);
        try {
            await programsApi.update(programId, {
                reward_config: {
                    low_bounty_min: Number(data.low_min), low_bounty_max: Number(data.low_max),
                    medium_bounty_min: Number(data.medium_min), medium_bounty_max: Number(data.medium_max),
                    high_bounty_min: Number(data.high_min), high_bounty_max: Number(data.high_max),
                    critical_bounty_min: Number(data.critical_min), critical_bounty_max: Number(data.critical_max),
                }
            });
            onNext();
        } catch (e) {
            toast.error(e.response?.data?.detail || 'Failed to save bounty config');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="card p-6 space-y-5">
            <h3 className="text-lg font-semibold text-white">Bounty Configuration (USD)</h3>
            <p className="text-sm text-gray-400">Set minimum and maximum payouts for each severity level.</p>

            <div className="space-y-4">
                {tiers.map(({ key, label, color }) => (
                    <div key={key} className="flex items-center gap-4">
                        <span className={`w-20 text-sm font-semibold ${color}`}>{label}</span>
                        <div className="flex-1 flex items-center gap-3">
                            <div className="relative flex-1">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
                                <input
                                    type="number"
                                    className="input pl-7"
                                    placeholder="Min"
                                    value={data[`${key}_min`]}
                                    onChange={e => onChange({ [`${key}_min`]: e.target.value })}
                                />
                            </div>
                            <span className="text-gray-500">—</span>
                            <div className="relative flex-1">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
                                <input
                                    type="number"
                                    className="input pl-7"
                                    placeholder="Max"
                                    value={data[`${key}_max`]}
                                    onChange={e => onChange({ [`${key}_max`]: e.target.value })}
                                />
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            <div className="flex justify-between pt-2">
                <button onClick={onBack} className="btn-secondary">Back</button>
                <button onClick={handleNext} disabled={loading} className="btn-primary flex items-center gap-2">
                    {loading ? <Loader2 className="animate-spin h-4 w-4" /> : <>Next <ChevronRight className="h-4 w-4" /></>}
                </button>
            </div>
        </div>
    );
}

// ── Step 4: Settings ──────────────────────────────────────────────────────────
function StepSettings({ programId, data, onChange, onNext, onBack }) {
    const [loading, setLoading] = useState(false);

    const handleNext = async () => {
        setLoading(true);
        try {
            await programsApi.update(programId, {
                start_date: data.start_date || undefined,
                end_date: data.end_date || undefined,
                setting: {
                    disclosure_policy: data.disclosure_policy,
                    testing_limitation: data.testing_limitation,
                    allow_duplicates: data.allow_duplicates,
                    allow_public_disclosure: data.allow_public_disclosure,
                }
            });
            onNext();
        } catch (e) {
            toast.error(e.response?.data?.detail || 'Failed to save settings');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="card p-6 space-y-5">
            <h3 className="text-lg font-semibold text-white">Settings & Dates</h3>

            <div className="grid grid-cols-2 gap-4">
                <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">Start Date</label>
                    <input type="date" className="input" value={data.start_date} onChange={e => onChange({ start_date: e.target.value })} />
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">End Date</label>
                    <input type="date" className="input" value={data.end_date} onChange={e => onChange({ end_date: e.target.value })} />
                </div>
            </div>

            <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Rules of Engagement / Policy</label>
                <textarea
                    rows={4}
                    className="input text-sm"
                    placeholder="Describe the rules of engagement, disclosure policy, etc."
                    value={data.disclosure_policy}
                    onChange={e => onChange({ disclosure_policy: e.target.value })}
                />
            </div>

            <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Testing Limitations</label>
                <textarea
                    rows={3}
                    className="input text-sm"
                    placeholder="e.g. No automated scanning, no DDoS attacks..."
                    value={data.testing_limitation}
                    onChange={e => onChange({ testing_limitation: e.target.value })}
                />
            </div>

            <div className="space-y-3 pt-1">
                {[
                    { key: 'allow_duplicates', label: 'Allow duplicate bug reports' },
                    { key: 'allow_public_disclosure', label: 'Allow public disclosure after fix' },
                ].map(({ key, label }) => (
                    <label key={key} className="flex items-center gap-3 cursor-pointer">
                        <input
                            type="checkbox"
                            className="rounded"
                            checked={data[key]}
                            onChange={e => onChange({ [key]: e.target.checked })}
                        />
                        <span className="text-sm text-gray-300">{label}</span>
                    </label>
                ))}
            </div>

            <div className="flex justify-between pt-2">
                <button onClick={onBack} className="btn-secondary">Back</button>
                <button onClick={handleNext} disabled={loading} className="btn-primary flex items-center gap-2">
                    {loading ? <Loader2 className="animate-spin h-4 w-4" /> : <>Next <ChevronRight className="h-4 w-4" /></>}
                </button>
            </div>
        </div>
    );
}

// ── Step 5: Review & Publish ──────────────────────────────────────────────────
function StepReview({ programId, basics, bounty, settings, scopes, onBack, navigate }) {
    const [publishing, setPublishing] = useState(false);

    const handlePublish = async () => {
        setPublishing(true);
        try {
            await programsApi.transitionStatus(programId, 'PUBLISHED');
            toast.success('Program published!');
            navigate('/org/programs');
        } catch (e) {
            toast.error(e.response?.data?.detail || 'Failed to publish');
            setPublishing(false);
        }
    };

    const handleSaveDraft = () => {
        toast.success('Program saved as draft');
        navigate('/org/programs');
    };

    const Row = ({ label, value }) => value ? (
        <div className="flex justify-between py-2 border-b border-gray-800 last:border-0">
            <span className="text-sm text-gray-400">{label}</span>
            <span className="text-sm text-white font-medium max-w-xs text-right">{value}</span>
        </div>
    ) : null;

    return (
        <div className="space-y-5">
            <div className="card p-6 space-y-1">
                <h3 className="text-lg font-semibold text-white mb-3">Review Your Program</h3>
                <Row label="Title" value={basics.title} />
                <Row label="Visibility" value={basics.visibility} />
                <Row label="Start Date" value={settings.start_date} />
                <Row label="End Date" value={settings.end_date} />
                <Row label="Scope Targets" value={scopes.length > 0 ? `${scopes.length} target(s)` : 'None added'} />
                <Row label="Critical Bounty" value={bounty.critical_min && bounty.critical_max ? `$${bounty.critical_min} – $${bounty.critical_max}` : null} />
                <Row label="High Bounty" value={bounty.high_min && bounty.high_max ? `$${bounty.high_min} – $${bounty.high_max}` : null} />
                <Row label="Medium Bounty" value={bounty.medium_min && bounty.medium_max ? `$${bounty.medium_min} – $${bounty.medium_max}` : null} />
                <Row label="Low Bounty" value={bounty.low_min && bounty.low_max ? `$${bounty.low_min} – $${bounty.low_max}` : null} />
                {settings.disclosure_policy && (
                    <div className="py-2">
                        <p className="text-sm text-gray-400 mb-1">Policy</p>
                        <p className="text-sm text-gray-300 whitespace-pre-wrap line-clamp-4">{settings.disclosure_policy}</p>
                    </div>
                )}
            </div>

            <div className="flex justify-between">
                <button onClick={onBack} className="btn-secondary">Back</button>
                <div className="flex gap-3">
                    <button onClick={handleSaveDraft} className="btn-secondary">Save as Draft</button>
                    <button onClick={handlePublish} disabled={publishing} className="btn-primary flex items-center gap-2">
                        {publishing ? <Loader2 className="animate-spin h-4 w-4" /> : 'Publish Program'}
                    </button>
                </div>
            </div>
        </div>
    );
}

// ── Main wizard ───────────────────────────────────────────────────────────────
export default function CreateProgram() {
    const navigate = useNavigate();
    const [step, setStep] = useState(0);
    const [programId, setProgramId] = useState(null);
    const [scopes, setScopes] = useState([]);

    const [basics, setBasics] = useState({ title: '', description: '', visibility: 'PUBLIC' });
    const [bounty, setBounty] = useState({
        low_min: 50, low_max: 200,
        medium_min: 200, medium_max: 500,
        high_min: 500, high_max: 1000,
        critical_min: 1000, critical_max: 5000,
    });
    const [settings, setSettings] = useState({
        start_date: '', end_date: '',
        disclosure_policy: '', testing_limitation: '',
        allow_duplicates: false, allow_public_disclosure: false,
    });

    const merge = (setter) => (patch) => setter(prev => ({ ...prev, ...patch }));

    return (
        <div className="max-w-2xl mx-auto">
            <PageHeader
                title="Create New Program"
                subtitle="Step-by-step program setup — your progress is saved automatically"
            />

            <StepIndicator current={step} />

            {step === 0 && (
                <StepBasics
                    data={basics}
                    onChange={merge(setBasics)}
                    onNext={(id) => { setProgramId(id); setStep(1); }}
                />
            )}
            {step === 1 && (
                <StepScope
                    programId={programId}
                    scopes={scopes}
                    onScopesChange={setScopes}
                    onNext={() => setStep(2)}
                    onBack={() => setStep(0)}
                />
            )}
            {step === 2 && (
                <StepBounty
                    programId={programId}
                    data={bounty}
                    onChange={merge(setBounty)}
                    onNext={() => setStep(3)}
                    onBack={() => setStep(1)}
                />
            )}
            {step === 3 && (
                <StepSettings
                    programId={programId}
                    data={settings}
                    onChange={merge(setSettings)}
                    onNext={() => setStep(4)}
                    onBack={() => setStep(2)}
                />
            )}
            {step === 4 && (
                <StepReview
                    programId={programId}
                    basics={basics}
                    bounty={bounty}
                    settings={settings}
                    scopes={scopes}
                    onBack={() => setStep(3)}
                    navigate={navigate}
                />
            )}
        </div>
    );
}
