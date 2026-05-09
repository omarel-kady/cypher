import { useState } from 'react';
import { formatMoney } from '../../utils/money';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { orgsApi } from '../../api';
import { PageHeader, EncryptButton } from '../../components/common';
import { PremiumShimmer } from '../../components/PremiumUI';
import CountryDropdown from '../../components/CountryDropdown';
import { toast } from 'react-toastify';
import {
  Building2, Globe, FileText, MapPin, Briefcase, ShieldCheck, Loader2,
  Shield, DollarSign, TrendingUp, Pencil, X, Save, CheckCircle,
  Clock, AlertTriangle, Users, Activity, Hash, Scale, Mail
} from 'lucide-react';

/* ── tiny read-only field ── */
function InfoField({ icon: Icon, label, value, color = 'indigo' }) {
  const colors = {
    indigo: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20',
    emerald: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
    amber:   'text-amber-400 bg-amber-500/10 border-amber-500/20',
  };
  return (
    <div className="flex items-start gap-4 py-4 border-b border-white/5 last:border-b-0">
      <div className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${colors[color]}`}>
        <Icon size={14} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-[9px] font-black uppercase tracking-[0.2em] text-white/30 mb-1">{label}</div>
        <div className="text-sm font-semibold text-white/90 break-words leading-relaxed">
          {value || <span className="text-white/15 italic text-xs">Not set</span>}
        </div>
      </div>
    </div>
  );
}

/* ── stat pill for the Activity section ── */
function StatRow({ icon: Icon, label, value, color }) {
  const cls = {
    indigo:  'text-indigo-400 bg-indigo-500/10 border-indigo-500/20',
    emerald: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
    amber:   'text-amber-400 bg-amber-500/10 border-amber-500/20',
    blue:    'text-blue-400 bg-blue-500/10 border-blue-500/20',
  }[color] || 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20';
  return (
    <div className="flex items-center justify-between px-5 py-4 hover:bg-white/[0.02] transition-all">
      <div className="flex items-center gap-3">
        <div className={`w-8 h-8 rounded-xl border flex items-center justify-center ${cls}`}>
          <Icon size={13} />
        </div>
        <span className="text-xs font-bold uppercase tracking-[0.1em] text-white/70">{label}</span>
      </div>
      <span className="text-sm font-black text-white">{value}</span>
    </div>
  );
}

export default function OrgProfile() {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);

  /* ── form state ── */
  const [form, setForm] = useState({});
  const startEdit = (org) => {
    setForm({
      name: org?.name || '',
      description: org?.description || '',
      website: org?.website || '',
      industry: org?.industry || '',
      country: org?.country || '',
    });
    setEditing(true);
  };
  const cancelEdit = () => setEditing(false);
  const setField = (k, v) => setForm(prev => ({ ...prev, [k]: v }));

  /* ── queries ── */
  const { data: org, isLoading, isError, error } = useQuery({
    queryKey: ['my-org'],
    queryFn: () => orgsApi.getMy().then(r => r.data),
    retry: 1,
  });

  const { data: stats } = useQuery({
    queryKey: ['orgStats'],
    queryFn: () => orgsApi.getStats().then(r => r.data),
    enabled: !!org,
  });

  const mutation = useMutation({
    mutationFn: (data) => orgsApi.update(org.organization_id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-org'] });
      toast.success('Organization profile updated');
      setEditing(false);
    },
    onError: (err) => toast.error(err?.response?.data?.detail || 'Failed to update'),
  });

  const handleSave = () => {
    if (!form.name?.trim()) { toast.error('Organization name is required'); return; }
    if (form.description && form.description.length < 10) { toast.error('Description must be at least 10 characters'); return; }
    mutation.mutate(form);
  };

  /* ── loading ── */
  if (isLoading) return (
    <div className="space-y-8">
      <PremiumShimmer className="h-20 rounded-[24px]" />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          {Array(5).fill(0).map((_, i) => <PremiumShimmer key={i} className="h-16 rounded-[20px]" />)}
        </div>
        <div className="space-y-4">
          <PremiumShimmer className="h-48 rounded-[24px]" />
          <PremiumShimmer className="h-48 rounded-[24px]" />
        </div>
      </div>
    </div>
  );

  /* ── error: show a nicer error with retry ── */
  if (isError) return (
    <div className="pb-20 space-y-10">
      <PageHeader title="Organization Profile" subtitle="Manage your organization's identity." variant="premium" />
      <div className="bg-[#111214] border border-red-500/20 rounded-[32px] p-10 text-center max-w-lg mx-auto">
        <div className="w-16 h-16 mx-auto mb-6 rounded-[20px] bg-red-500/10 border border-red-500/20 flex items-center justify-center">
          <AlertTriangle size={28} className="text-red-400" />
        </div>
        <div className="text-sm font-black uppercase tracking-[0.2em] text-red-400 mb-2">Could Not Load Profile</div>
        <p className="text-xs text-white/40 font-medium uppercase tracking-widest mb-8 leading-relaxed">
          {error?.response?.data?.detail || 'Your organization data could not be fetched. You may need to create one first.'}
        </p>
        <button
          onClick={() => queryClient.invalidateQueries({ queryKey: ['my-org'] })}
          className="px-8 py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] transition-all shadow-xl shadow-indigo-600/20"
        >
          Retry
        </button>
      </div>
    </div>
  );

  /* ── verification badge ── */
  const verStatus = org?.verified_status || 'PENDING';
  const verConfig = {
    VERIFIED:  { icon: CheckCircle, color: 'emerald', label: 'Verified',  bg: 'bg-emerald-500/10 border-emerald-500/20', text: 'text-emerald-400' },
    SUBMITTED: { icon: Clock,       color: 'blue',    label: 'Under Review', bg: 'bg-blue-500/10 border-blue-500/20',    text: 'text-blue-400' },
    PENDING:   { icon: Clock,       color: 'amber',   label: 'Pending',  bg: 'bg-amber-500/10 border-amber-500/20',    text: 'text-amber-400' },
    REJECTED:  { icon: AlertTriangle, color: 'red',   label: 'Rejected', bg: 'bg-red-500/10 border-red-500/20',        text: 'text-red-400' },
  }[verStatus] || { icon: Clock, color: 'amber', label: verStatus, bg: 'bg-amber-500/10 border-amber-500/20', text: 'text-amber-400' };
  const VerIcon = verConfig.icon;

  return (
    <div className="pb-20 space-y-10 leading-none">
      {/* Header */}
      <div className="animate-fadeIn">
        <PageHeader
          title="Organization Profile"
          subtitle="Manage your organization's public identity and metadata."
          variant="premium"
          actions={
            editing ? (
              <div className="flex items-center gap-3">
                <button onClick={cancelEdit} className="px-6 py-3 bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white border border-white/10 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] transition-all flex items-center gap-2">
                  <X size={14} /> Cancel
                </button>
                <EncryptButton
                  onClick={handleSave}
                  disabled={mutation.isPending}
                  targetText={mutation.isPending ? "Saving..." : "Save Changes"}
                  icon={mutation.isPending ? Loader2 : Save}
                  className="px-8 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] shadow-xl shadow-indigo-600/30 transition-all"
                />
              </div>
            ) : (
              <EncryptButton
                onClick={() => startEdit(org)}
                targetText="Edit Profile"
                icon={Pencil}
                className="px-8 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] shadow-xl shadow-indigo-600/30 transition-all"
              />
            )
          }
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
        {/* ════════════════════════  LEFT COLUMN  ════════════════════════ */}
        <div className="lg:col-span-2 space-y-6">

          {/* ── Organization Identity ── */}
          <div className="bg-[#111214] border border-white/5 rounded-[32px] overflow-hidden">
            <div className="flex items-center gap-3 px-6 py-5 border-b border-white/5">
              <div className="w-9 h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
                <Building2 size={15} className="text-indigo-400" />
              </div>
              <span className="text-xs font-black uppercase tracking-[0.15em] text-white">Organization Identity</span>
            </div>

            {editing ? (
              /* ── EDIT MODE ── */
              <div className="p-6 sm:p-7 space-y-6 animate-fade-in-up">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="block text-[9px] font-black uppercase tracking-[0.2em] text-indigo-400/70 ml-1">Organization Name *</label>
                    <div className="relative">
                      <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 text-indigo-500/40" size={16} />
                      <input value={form.name} onChange={e => setField('name', e.target.value)}
                        className="w-full bg-black/40 border border-white/10 rounded-2xl px-5 py-4 pl-12 text-sm text-white font-semibold outline-none focus:border-indigo-500/50 transition-all placeholder-white/15"
                        placeholder="Organization name" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="block text-[9px] font-black uppercase tracking-[0.2em] text-indigo-400/70 ml-1">Website</label>
                    <div className="relative">
                      <Globe className="absolute left-4 top-1/2 -translate-y-1/2 text-indigo-500/40" size={16} />
                      <input value={form.website} onChange={e => setField('website', e.target.value)}
                        className="w-full bg-black/40 border border-white/10 rounded-2xl px-5 py-4 pl-12 text-sm text-white font-semibold outline-none focus:border-indigo-500/50 transition-all placeholder-white/15"
                        placeholder="https://example.com" />
                    </div>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="block text-[9px] font-black uppercase tracking-[0.2em] text-indigo-400/70 ml-1">Description</label>
                  <div className="relative">
                    <FileText className="absolute left-4 top-5 text-indigo-500/40" size={16} />
                    <textarea value={form.description} onChange={e => setField('description', e.target.value)} rows={4}
                      className="w-full bg-black/40 border border-white/10 rounded-[24px] p-5 pl-12 text-sm text-white font-medium outline-none focus:border-indigo-500/50 transition-all placeholder-white/15 resize-none"
                      placeholder="Describe your organization..." />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="block text-[9px] font-black uppercase tracking-[0.2em] text-indigo-400/70 ml-1">Industry</label>
                    <div className="relative">
                      <Briefcase className="absolute left-4 top-1/2 -translate-y-1/2 text-indigo-500/40" size={16} />
                      <input value={form.industry} onChange={e => setField('industry', e.target.value)}
                        className="w-full bg-black/40 border border-white/10 rounded-2xl px-5 py-4 pl-12 text-sm text-white font-semibold outline-none focus:border-indigo-500/50 transition-all placeholder-white/15"
                        placeholder="Fintech / Crypto" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="block text-[9px] font-black uppercase tracking-[0.2em] text-indigo-400/70 ml-1">Country</label>
                    <CountryDropdown value={form.country} onChange={v => setField('country', v)} />
                  </div>
                </div>
              </div>
            ) : (
              /* ── READ MODE ── */
              <div className="p-5 sm:p-6">
                <InfoField icon={Building2} label="Organization Name" value={org?.name} />
                <InfoField icon={Globe}     label="Website"           value={org?.website && <a href={org.website} target="_blank" rel="noreferrer" className="text-indigo-400 hover:text-indigo-300 transition-colors underline underline-offset-2">{org.website}</a>} />
                <InfoField icon={FileText}  label="Description"       value={org?.description} />
                <InfoField icon={Briefcase} label="Industry"          value={org?.industry} />
                <InfoField icon={MapPin}    label="Country"           value={org?.country} />
              </div>
            )}
          </div>

          {/* ── Legal & Compliance (read-only) ── */}
          <div className="bg-[#111214] border border-white/5 rounded-[32px] overflow-hidden">
            <div className="flex items-center gap-3 px-6 py-5 border-b border-white/5">
              <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
                <Scale size={15} className="text-amber-400" />
              </div>
              <span className="text-xs font-black uppercase tracking-[0.15em] text-white">Legal & Compliance</span>
            </div>
            <div className="p-5 sm:p-6">
              <InfoField icon={Building2} label="Legal Company Name"       value={org?.legal_company_name}        color="amber" />
              <InfoField icon={Hash}      label="Registration Number"      value={org?.registration_number}       color="amber" />
              <InfoField icon={MapPin}    label="Registered Address"       value={org?.registered_address}        color="amber" />
              <InfoField icon={Users}     label="Legal Representative"     value={org?.legal_representative_name} color="amber" />
              <InfoField icon={Mail}      label="Billing Contact Email"    value={org?.billing_contact_email}     color="amber" />
              <InfoField icon={Hash}      label="Tax ID"                   value={org?.tax_id}                    color="amber" />
            </div>
          </div>
        </div>

        {/* ════════════════════════  RIGHT COLUMN  ════════════════════════ */}
        <div className="space-y-6">

          {/* ── Verification Status ── */}
          <div className="bg-[#111214] border border-white/5 rounded-[32px] overflow-hidden">
            <div className="flex items-center gap-3 px-6 py-5 border-b border-white/5">
              <div className="w-9 h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
                <ShieldCheck size={15} className="text-indigo-400" />
              </div>
              <span className="text-xs font-black uppercase tracking-[0.15em] text-white">Verification</span>
            </div>
            <div className="p-5 space-y-5">
              <div className={`p-5 rounded-2xl border ${verConfig.bg}`}>
                <div className="flex items-center gap-3 mb-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${verConfig.bg} ${verConfig.text}`}>
                    <VerIcon size={18} />
                  </div>
                  <div>
                    <div className="text-[9px] font-black uppercase tracking-[0.15em] text-white/30 mb-0.5">Status</div>
                    <div className={`text-xs font-black uppercase tracking-widest ${verConfig.text}`}>{verConfig.label}</div>
                  </div>
                </div>
                <p className="text-[11px] font-medium text-white/50 leading-relaxed">
                  {verStatus === 'VERIFIED'
                    ? 'Your organization is fully verified and cleared for high-stakes programs.'
                    : verStatus === 'SUBMITTED'
                    ? 'Documents are under review. You will be notified once verification is complete.'
                    : verStatus === 'REJECTED'
                    ? 'Your verification was not approved. Please re-submit corrected documents.'
                    : 'Complete onboarding and submit documents to unlock verified status.'}
                </p>
              </div>

              {/* Reputation Score */}
              <div className="p-5 bg-indigo-500/5 border border-indigo-500/15 rounded-2xl">
                <div className="text-[9px] font-black uppercase tracking-[0.15em] text-indigo-400 mb-2">Reputation Score</div>
                <div className="text-3xl font-black text-white tracking-tighter mb-3">{Number(org?.reputation_score || 0).toFixed(2)}</div>
                <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-indigo-600 to-purple-500 transition-all duration-700 rounded-full"
                    style={{ width: `${Math.min(100, Number(org?.reputation_score || 0) * 20)}%` }} />
                </div>
              </div>
            </div>
          </div>

          {/* ── Activity Overview ── */}
          <div className="bg-[#111214] border border-white/5 rounded-[32px] overflow-hidden">
            <div className="flex items-center gap-3 px-6 py-5 border-b border-white/5">
              <div className="w-9 h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
                <TrendingUp size={15} className="text-indigo-400" />
              </div>
              <span className="text-xs font-black uppercase tracking-[0.15em] text-white">Activity</span>
            </div>
            <div className="divide-y divide-white/5">
              <StatRow icon={Shield}     label="Security Programs" value={stats?.active_programs ?? 0}                                        color="indigo"  />
              <StatRow icon={Users}      label="Active Researchers" value={stats?.active_researchers ?? 0}                                    color="blue"    />
              <StatRow icon={FileText}   label="Open Reports"      value={`${stats?.open_reports ?? 0}`}                                     color="emerald" />
              <StatRow icon={DollarSign} label="Total Bounties"     value={formatMoney(stats?.total_payouts ?? 0)}                           color="amber"   />
            </div>
          </div>

          {/* ── Meta ── */}
          <div className="bg-[#111214] border border-white/5 rounded-[32px] p-5">
            <div className="space-y-3">
              <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest">
                <span className="text-white/25">Organization ID</span>
                <span className="text-white/50 font-mono">{org?.organization_id?.substring(0, 8)}</span>
              </div>
              <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest">
                <span className="text-white/25">Onboarding</span>
                <span className={`${org?.onboarding_completed ? 'text-emerald-400' : 'text-amber-400'}`}>
                  {org?.onboarding_completed ? 'Complete' : 'Incomplete'}
                </span>
              </div>
              <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest">
                <span className="text-white/25">Created</span>
                <span className="text-white/50">{org?.created_at ? new Date(org.created_at).toLocaleDateString() : '—'}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
