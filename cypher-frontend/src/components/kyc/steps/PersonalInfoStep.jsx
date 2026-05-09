/**
 * PersonalInfoStep — Step 1 of the KYC wizard.
 * User selects their nationality; the ID number field label/hint/format updates automatically.
 * For countries without a national ID, a Passport / Driver's License toggle appears.
 */
import { useState, useMemo } from 'react';
import { ChevronRight, Search, Globe, CreditCard, FileText, Car, Calendar } from 'lucide-react';
import {
  NATIONALITY_LIST,
  getNationalityConfig,
  PASSPORT_CONFIG,
  DRIVERS_LICENSE_CONFIG,
} from '../nationalityConfig';

export default function PersonalInfoStep({ onNext }) {
  const [search,      setSearch]      = useState('');
  const [dropOpen,    setDropOpen]    = useState(false);
  const [nationality, setNationality] = useState(null);   // { code, label }
  const [subType,     setSubType]     = useState('PASSPORT'); // only when MULTI
  const [idNumber,    setIdNumber]    = useState('');
  const [dob,         setDob]         = useState('');     // YYYY-MM-DD
  const [error,       setError]       = useState(null);

  // Max date = 18 years ago (minimum age)
  const maxDob = useMemo(() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() - 18);
    return d.toISOString().split('T')[0];
  }, []);

  const idConfig = nationality ? getNationalityConfig(nationality.code) : null;

  // Derived field config: for MULTI, use the sub-type config
  const fieldConfig = useMemo(() => {
    if (!idConfig) return null;
    if (idConfig.type === 'MULTI') {
      return subType === 'PASSPORT' ? PASSPORT_CONFIG : DRIVERS_LICENSE_CONFIG;
    }
    return idConfig;
  }, [idConfig, subType]);

  const resolvedIdType = useMemo(() => {
    if (!idConfig) return null;
    return idConfig.type === 'MULTI' ? subType : idConfig.type;
  }, [idConfig, subType]);

  // Filter nationality list
  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return q ? NATIONALITY_LIST.filter(n => n.label.toLowerCase().includes(q)) : NATIONALITY_LIST;
  }, [search]);

  const handleSelectNationality = (nat) => {
    setNationality(nat);
    setDropOpen(false);
    setSearch('');
    setIdNumber('');
    setError(null);
  };

  const handleIdNumberChange = (e) => {
    let val = e.target.value;
    if (fieldConfig?.autoFormat) {
      val = fieldConfig.autoFormat(val);
    }
    setIdNumber(val);
    setError(null);
  };

  const handleContinue = () => {
    if (!nationality) { setError('Please select your nationality.'); return; }
    if (!dob) { setError('Please enter your date of birth.'); return; }
    if (!idNumber.trim()) { setError('Please enter your ID number.'); return; }
    const validationError = fieldConfig?.validate(idNumber);
    if (validationError) { setError(validationError); return; }
    onNext({ nationality: nationality.code, id_number: idNumber, id_type: resolvedIdType, date_of_birth: dob });
  };

  return (
    <div className="flex flex-col gap-4">

      {/* Instruction banner */}
      <div className="bg-indigo-900/30 border border-indigo-500/30 rounded-xl p-3 flex items-start gap-3">
        <div className="w-7 h-7 rounded-full bg-indigo-600 flex items-center justify-center shrink-0 mt-0.5">
          <Globe size={14} color="#fff" />
        </div>
        <div>
          <p className="text-white font-semibold text-sm">Personal Identity</p>
          <p className="text-gray-400 text-xs mt-0.5">
            Select your nationality — the ID number field will adjust automatically.
          </p>
        </div>
      </div>

      {/* ── Nationality dropdown ─────────────────────────────────────────── */}
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
          Nationality
        </label>

        {/* Trigger button */}
        <button
          type="button"
          onClick={() => setDropOpen(v => !v)}
          className="input flex items-center justify-between text-left"
          style={{ minHeight: 42 }}
        >
          <span className={nationality ? 'text-white text-sm' : 'text-gray-500 text-sm'}>
            {nationality ? nationality.label : 'Select your nationality…'}
          </span>
          <Search size={15} className="text-gray-500 shrink-0" />
        </button>

        {/* Dropdown panel */}
        {dropOpen && (
          <div
            className="rounded-xl border border-white/10 overflow-hidden"
            style={{ background: 'rgba(15,16,17,0.98)', boxShadow: '0 8px 32px rgba(0,0,0,0.6)' }}
          >
            {/* Search inside dropdown */}
            <div className="p-2 border-b border-white/5">
              <div className="relative">
                <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                <input
                  autoFocus
                  type="text"
                  placeholder="Search country…"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="w-full bg-white/5 border border-white/5 rounded-lg pl-8 pr-3 py-2 text-sm text-white placeholder-gray-500 outline-none focus:border-indigo-500/50"
                />
              </div>
            </div>

            {/* Options list */}
            <div className="overflow-y-auto" style={{ maxHeight: 180 }}>
              {filtered.length === 0 ? (
                <p className="text-center text-gray-500 text-xs py-4">No results</p>
              ) : (
                filtered.map(nat => (
                  <button
                    key={nat.code}
                    type="button"
                    onClick={() => handleSelectNationality(nat)}
                    className={`w-full text-left px-4 py-2.5 text-sm transition-colors
                      ${nationality?.code === nat.code
                        ? 'bg-indigo-600/20 text-indigo-300'
                        : 'text-gray-300 hover:bg-white/5'}`}
                  >
                    {nat.label}
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* ── ID type toggle (MULTI only) ──────────────────────────────────── */}
      {idConfig?.type === 'MULTI' && (
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
            Document Type
          </label>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => { setSubType('PASSPORT'); setIdNumber(''); setError(null); }}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border text-xs font-semibold transition-all
                ${subType === 'PASSPORT'
                  ? 'bg-indigo-600 border-indigo-600 text-white'
                  : 'bg-white/5 border-white/10 text-gray-400 hover:text-white'}`}
            >
              <FileText size={13} />
              Passport
            </button>
            <button
              type="button"
              onClick={() => { setSubType('DRIVER_LICENSE'); setIdNumber(''); setError(null); }}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border text-xs font-semibold transition-all
                ${subType === 'DRIVER_LICENSE'
                  ? 'bg-indigo-600 border-indigo-600 text-white'
                  : 'bg-white/5 border-white/10 text-gray-400 hover:text-white'}`}
            >
              <Car size={13} />
              Driver's License
            </button>
          </div>
        </div>
      )}

      {/* ── Date of birth ───────────────────────────────────────────────── */}
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
          Date of Birth
        </label>
        <div className="relative">
          <Calendar size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
          <input
            type="date"
            className="input pl-9"
            value={dob}
            max={maxDob}
            onChange={e => { setDob(e.target.value); setError(null); }}
          />
        </div>
        <p className="text-xs text-gray-500">Must be 18 or older</p>
      </div>

      {/* ── ID number input ──────────────────────────────────────────────── */}
      {fieldConfig && (
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
            {fieldConfig.label}
          </label>
          <div className="relative">
            <CreditCard size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
            <input
              type="text"
              className="input pl-9"
              placeholder={fieldConfig.hint}
              value={idNumber}
              onChange={handleIdNumberChange}
              maxLength={fieldConfig.maxLength}
              autoComplete="off"
            />
          </div>
          <p className="text-xs text-gray-500">{fieldConfig.hint}</p>
        </div>
      )}

      {/* Error */}
      {error && (
        <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
          {error}
        </p>
      )}

      {/* Continue */}
      <button
        type="button"
        onClick={handleContinue}
        disabled={!nationality}
        className="flex items-center justify-center gap-2 py-3 rounded-xl font-semibold text-sm text-white disabled:opacity-40 disabled:cursor-not-allowed transition-all"
        style={{
          background: 'linear-gradient(135deg, #6366f1, #4f46e5)',
          boxShadow: '0 4px 20px rgba(99,102,241,0.3)',
        }}
      >
        Continue
        <ChevronRight size={15} />
      </button>
    </div>
  );
}
