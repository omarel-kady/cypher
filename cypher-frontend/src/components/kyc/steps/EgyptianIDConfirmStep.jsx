/**
 * EgyptianIDConfirmStep — Step 2 of the KYC wizard (Egypt only).
 *
 * Parses the 14-digit Egyptian National ID client-side and shows:
 *   - Date of birth embedded in the ID
 *   - Gender
 *   - Governorate of registration
 *
 * Cross-checks DOB and Gender against what the user entered in step 1.
 * If they don't match the user is blocked until they go back and fix it.
 *
 * Props:
 *   idNumber      {string}  — 14-digit national ID from PersonalInfoStep
 *   enteredDob    {string}  — YYYY-MM-DD from PersonalInfoStep
 *   enteredGender {string}  — "MALE" or "FEMALE" from PersonalInfoStep
 *   onNext()                — proceed to document upload step
 *   onBack()                — return to PersonalInfoStep
 */
import { useMemo } from 'react';
import {
  Shield, MapPin, User, Calendar, Globe,
  CheckCircle, XCircle, AlertTriangle, ArrowLeft, ChevronRight,
} from 'lucide-react';

/* ── Egyptian National ID parser ──────────────────────────────────────── */
const GOVERNORATES = {
  '01': 'Cairo',          '02': 'Alexandria',     '03': 'Port Said',
  '04': 'Suez',           '11': 'Damietta',       '12': 'Dakahlia',
  '13': 'Sharqia',        '14': 'Qalyubia',       '15': 'Kafr El Sheikh',
  '16': 'Gharbia',        '17': 'Monufia',        '18': 'Beheira',
  '19': 'Ismailia',       '21': 'Giza',           '22': 'Beni Suef',
  '23': 'Fayoum',         '24': 'Minya',          '25': 'Assiut',
  '26': 'Sohag',          '27': 'Qena',           '28': 'Aswan',
  '29': 'Luxor',          '31': 'Red Sea',         '32': 'New Valley',
  '33': 'Matrouh',        '34': 'North Sinai',    '35': 'South Sinai',
  '88': 'Foreign (Born Abroad)',
};

function parseEgyptianID(id) {
  if (!/^\d{14}$/.test(id)) return null;

  const c = id[0];
  let century;
  if (c === '2') century = 1900;
  else if (c === '3') century = 2000;
  else return null;

  const yy  = parseInt(id.slice(1, 3), 10);
  const mm  = parseInt(id.slice(3, 5), 10);
  const dd  = parseInt(id.slice(5, 7), 10);
  const gov = id.slice(7, 9);
  const year = century + yy;

  // Validate date
  const d = new Date(year, mm - 1, dd);
  if (d.getFullYear() !== year || d.getMonth() !== mm - 1 || d.getDate() !== dd) return null;

  const governorate = GOVERNORATES[gov];
  if (!governorate) return null;

  const dob    = `${year}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
  const gender = parseInt(id[12], 10) % 2 !== 0 ? 'Male' : 'Female';

  return { dob, gender, governorate, govCode: gov };
}

/* ── Sub-components ────────────────────────────────────────────────────── */
function InfoRow({ icon: Icon, label, value, status }) {
  const statusColor = status === 'pass'
    ? 'text-emerald-400'
    : status === 'fail'
    ? 'text-red-400'
    : 'text-white';

  return (
    <div className="flex items-center justify-between py-2.5 border-b border-white/5 last:border-0">
      <div className="flex items-center gap-2 text-xs text-gray-400">
        <Icon size={13} className="text-indigo-400 shrink-0" />
        {label}
      </div>
      <div className="flex items-center gap-2">
        <span className={`text-xs font-semibold ${statusColor}`}>{value}</span>
        {status === 'pass' && <CheckCircle size={12} className="text-emerald-400" />}
        {status === 'fail' && <XCircle size={12} className="text-red-400" />}
      </div>
    </div>
  );
}

function ValidationBanner({ match, matchLabel, mismatchLabel, idValue, userValue }) {
  if (match) {
    return (
      <div
        className="flex items-center gap-3 rounded-xl px-4 py-3"
        style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.25)' }}
      >
        <CheckCircle size={15} color="#34d399" className="shrink-0" />
        <div>
          <p className="text-xs font-semibold text-emerald-400">{matchLabel}</p>
        </div>
      </div>
    );
  }
  return (
    <div
      className="flex items-start gap-3 rounded-xl px-4 py-3"
      style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.28)' }}
    >
      <AlertTriangle size={15} color="#fbbf24" className="shrink-0 mt-0.5" />
      <div>
        <p className="text-xs font-semibold text-yellow-400">{mismatchLabel}</p>
        <p className="text-xs text-gray-400 mt-1 leading-relaxed">
          Your ID shows <span className="text-white font-semibold">{idValue}</span>, but
          you entered <span className="text-white font-semibold">{userValue || '—'}</span>.
          Go back and correct it before proceeding.
        </p>
      </div>
    </div>
  );
}

/* ── Main component ────────────────────────────────────────────────────── */
export default function EgyptianIDConfirmStep({
  idNumber,
  enteredDob,
  enteredGender,
  nationality,
  onNext,
  onBack,
}) {
  const parsed = useMemo(() => parseEgyptianID(idNumber), [idNumber]);

  /* ── Parse failed ── */
  if (!parsed) {
    return (
      <div className="flex flex-col gap-4">
        <div
          className="flex items-start gap-3 rounded-xl px-4 py-3"
          style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)' }}
        >
          <XCircle size={16} color="#f87171" className="shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-red-400">Could not parse this ID</p>
            <p className="text-xs text-gray-400 mt-0.5">
              The number <span className="font-mono text-white">{idNumber}</span> does not
              match the Egyptian National ID format. Please go back and check.
            </p>
          </div>
        </div>
        <button
          onClick={onBack}
          className="flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold text-white"
          style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)' }}
        >
          <ArrowLeft size={14} />
          Go Back & Fix
        </button>
      </div>
    );
  }

  const dobMatch = parsed.dob === enteredDob;

  // Normalize gender comparison: ID returns "Male"/"Female", user enters "MALE"/"FEMALE"
  const idGenderUpper = parsed.gender.toUpperCase();
  const userGenderUpper = (enteredGender || '').toUpperCase();
  const genderMatch = idGenderUpper === userGenderUpper;

  const allMatch = dobMatch && genderMatch;

  return (
    <div className="flex flex-col gap-4">

      {/* Header banner */}
      <div
        className="flex items-center gap-3 rounded-xl px-4 py-3"
        style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.28)' }}
      >
        <div style={{
          width: 32, height: 32, borderRadius: 10, flexShrink: 0,
          background: 'rgba(99,102,241,0.2)', border: '1px solid rgba(99,102,241,0.35)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <Shield size={16} color="#818cf8" />
        </div>
        <div>
          <p className="text-white font-semibold text-sm">Egyptian ID Decoded</p>
          <p className="text-gray-400 text-xs mt-0.5">
            Confirm the details below match your identity
          </p>
        </div>
      </div>

      {/* Parsed data card */}
      <div
        className="rounded-[24px] px-4 py-3"
        style={{ background: '#0b0d14', border: '1px solid rgba(255,255,255,0.1)' }}
      >
        <p className="text-xs font-medium uppercase tracking-wider text-gray-500 mb-2">
          Extracted from ID number
        </p>
        
        {/* 14-Digit ID Box Display */}
        <div className="flex gap-1 mb-6 justify-center">
          {idNumber.split('').map((digit, idx) => (
            <div 
              key={idx} 
              className="w-5 h-8 flex items-center justify-center border border-white/10 bg-white/[0.03] rounded-sm text-xs font-mono font-bold text-indigo-400 shadow-inner"
            >
              {digit}
            </div>
          ))}
        </div>

        <InfoRow icon={Calendar} label="Date of Birth" value={parsed.dob} status={dobMatch ? 'pass' : 'fail'} />
        <InfoRow icon={User}     label="Gender"        value={parsed.gender} status={genderMatch ? 'pass' : 'fail'} />
        <InfoRow icon={Globe}    label="Nationality"   value={nationality?.toUpperCase()} />
        <InfoRow icon={MapPin}   label="Governorate"   value={parsed.governorate} />
      </div>

      {/* DOB validation */}
      <ValidationBanner
        match={dobMatch}
        matchLabel="Date of birth matches"
        mismatchLabel="Date of birth mismatch"
        idValue={parsed.dob}
        userValue={enteredDob}
      />

      {/* Gender validation */}
      <ValidationBanner
        match={genderMatch}
        matchLabel="Gender matches"
        mismatchLabel="Gender mismatch"
        idValue={parsed.gender}
        userValue={enteredGender}
      />

      {/* Action buttons */}
      <div className="flex flex-col gap-2">
        {allMatch && (
          <button
            onClick={onNext}
            className="flex items-center justify-center gap-2 py-3 rounded-xl font-semibold text-sm text-white"
            style={{
              background: 'linear-gradient(135deg, #6366f1, #4f46e5)',
              boxShadow: '0 4px 16px rgba(99,102,241,0.35)',
            }}
          >
            <CheckCircle size={15} />
            Confirm — This is me
            <ChevronRight size={14} />
          </button>
        )}
        <button
          onClick={onBack}
          className="flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-medium transition-colors"
          style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.5)' }}
        >
          <ArrowLeft size={13} />
          {allMatch ? 'Go Back' : 'Go Back & Fix'}
        </button>
      </div>

    </div>
  );
}
