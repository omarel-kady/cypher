/**
 * PersonalInfoStep — Step 1 of the KYC wizard (desktop-first).
 *
 * Collects: nationality, gender, full name on ID, date of birth,
 *           ID number, address, and optional Arabic name.
 *
 * All fields the user enters here will be cross-validated against
 * AI-extracted OCR data from the uploaded ID document.
 */
import { useState, useMemo } from 'react';
import {
  ChevronRight, Search, Globe, CreditCard, FileText, Car,
  Calendar, User, MapPin, Languages,
} from 'lucide-react';
import {
  NATIONALITY_LIST,
  getNationalityConfig,
  PASSPORT_CONFIG,
  DRIVERS_LICENSE_CONFIG,
} from '../nationalityConfig';

const EGYPTIAN_CITIES = [
  'Cairo', 'Alexandria', 'Port Said', 'Suez',
  'Damietta', 'Dakahlia', 'Sharqia', 'Qalyubia',
  'Kafr El Sheikh', 'Gharbia', 'Monufia', 'Beheira',
  'Ismailia', 'Giza', 'Beni Suef', 'Fayoum',
  'Minya', 'Assiut', 'Sohag', 'Qena',
  'Aswan', 'Luxor', 'Red Sea', 'New Valley',
  'Matrouh', 'North Sinai', 'South Sinai', 'Foreign (Born Abroad)'
];

export default function PersonalInfoStep({ onNext }) {
  const [search,        setSearch]        = useState('');
  const [dropOpen,      setDropOpen]      = useState(false);
  const [nationality,   setNationality]   = useState(null);   // { code, label }
  const [subType,       setSubType]       = useState('PASSPORT');
  const [idNumber,      setIdNumber]      = useState('');
  const [dob,           setDob]           = useState('');
  const [gender,        setGender]        = useState('');
  const [fullNameOnId,  setFullNameOnId]  = useState('');
  const [address,       setAddress]       = useState('');
  const [city,          setCity]          = useState('');
  const [arabicName,    setArabicName]    = useState('');
  const [cityDropOpen,  setCityDropOpen]  = useState(false);
  const [citySearch,    setCitySearch]    = useState('');
  const [error,         setError]         = useState(null);

  // Max date = 18 years ago
  const maxDob = useMemo(() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() - 18);
    return d.toISOString().split('T')[0];
  }, []);

  const idConfig = nationality ? getNationalityConfig(nationality.code) : null;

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

  // Show Arabic name field for MENA countries
  const showArabicName = nationality && ['EG', 'SA', 'AE', 'JO', 'KW', 'BH', 'QA', 'OM', 'IQ', 'LB', 'SY', 'PS', 'MA', 'TN', 'DZ', 'LY', 'YE', 'SD'].includes(nationality.code);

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
    setCity('');
    setCitySearch('');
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
    if (!gender) { setError('Please select your gender.'); return; }
    if (!fullNameOnId.trim()) { setError('Please enter your full name as it appears on your ID.'); return; }
    if (showArabicName && !arabicName.trim()) { setError('Please enter your Arabic name as it appears on your ID.'); return; }
    if (!dob) { setError('Please enter your date of birth.'); return; }
    if (!idNumber.trim()) { setError('Please enter your ID number.'); return; }
    const validationError = fieldConfig?.validate(idNumber);
    if (validationError) { setError(validationError); return; }
    if (!address.trim()) { setError('Please enter your address.'); return; }
    if (!city.trim()) { setError('Please select or enter your city.'); return; }

    onNext({
      nationality: nationality.code,
      id_number: idNumber,
      id_type: resolvedIdType,
      date_of_birth: dob,
      gender,
      full_name_on_id: fullNameOnId.trim(),
      address: address.trim(),
      city: city.trim(),
      full_name_arabic: showArabicName ? arabicName.trim() : undefined,
    });
  };

  return (
    <div className="kyc-personal-info">
      {/* Header */}
      <div className="kyc-section-banner">
        <div className="kyc-section-banner__icon">
          <Globe size={16} color="#fff" />
        </div>
        <div>
          <p className="kyc-section-banner__title">Personal Identity</p>
          <p className="kyc-section-banner__desc">
            Enter your details exactly as they appear on your ID document.
            This information will be cross-validated against the uploaded document.
          </p>
        </div>
      </div>

      {/* ── Row 1: Nationality + Gender ──────────────────────────── */}
      <div className="kyc-form-row">
        {/* Nationality */}
        <div className="kyc-field" style={{ flex: 2 }}>
          <label className="kyc-field__label">Nationality *</label>
          <button
            type="button"
            onClick={() => setDropOpen(v => !v)}
            className="kyc-field__trigger"
          >
            <span className={nationality ? 'text-white' : 'text-gray-500'}>
              {nationality ? nationality.label : 'Select nationality…'}
            </span>
            <Search size={15} className="text-gray-500 shrink-0" />
          </button>

          {dropOpen && (
            <div className="kyc-dropdown">
              <div className="kyc-dropdown__search">
                <Search size={13} className="kyc-dropdown__search-icon" />
                <input
                  autoFocus
                  type="text"
                  placeholder="Search country…"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="kyc-dropdown__input"
                />
              </div>
              <div className="kyc-dropdown__list">
                {filtered.length === 0 ? (
                  <p className="kyc-dropdown__empty">No results</p>
                ) : (
                  filtered.map(nat => (
                    <button
                      key={nat.code}
                      type="button"
                      onClick={() => handleSelectNationality(nat)}
                      className={`kyc-dropdown__option ${nationality?.code === nat.code ? 'kyc-dropdown__option--active' : ''}`}
                    >
                      {nat.label}
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Gender */}
        <div className="kyc-field" style={{ flex: 1 }}>
          <label className="kyc-field__label">Gender *</label>
          <div className="kyc-gender-toggle">
            <button
              type="button"
              onClick={() => { setGender('MALE'); setError(null); }}
              className={`kyc-gender-btn ${gender === 'MALE' ? 'kyc-gender-btn--active' : ''}`}
            >
              <User size={14} />
              Male
            </button>
            <button
              type="button"
              onClick={() => { setGender('FEMALE'); setError(null); }}
              className={`kyc-gender-btn ${gender === 'FEMALE' ? 'kyc-gender-btn--active' : ''}`}
            >
              <User size={14} />
              Female
            </button>
          </div>
        </div>
      </div>

      {/* ── Row 2: Full Name on ID ──────────────────────────────── */}
      <div className="kyc-field">
        <label className="kyc-field__label">Full Name (as on ID) *</label>
        <div className="kyc-field__input-wrap">
          <User size={15} className="kyc-field__icon" />
          <input
            type="text"
            className="kyc-field__input"
            placeholder="Enter your full name exactly as printed on your ID"
            value={fullNameOnId}
            onChange={e => { setFullNameOnId(e.target.value); setError(null); }}
            autoComplete="name"
          />
        </div>
        <p className="kyc-field__hint">Must match the name on your uploaded document</p>
      </div>

      {/* ── Row 3: Arabic Name (for MENA countries) ─────────────── */}
      {showArabicName && (
        <div className="kyc-field">
          <label className="kyc-field__label">
            <Languages size={13} className="inline mr-1" />
            Full Name (Arabic) *
          </label>
          <div className="kyc-field__input-wrap">
            <input
              type="text"
              className="kyc-field__input"
              placeholder="الاسم الكامل بالعربية"
              value={arabicName}
              onChange={e => { setArabicName(e.target.value); setError(null); }}
              dir="rtl"
              style={{ textAlign: 'right' }}
            />
          </div>
          <p className="kyc-field__hint">Required — must match the Arabic name on your ID</p>
        </div>
      )}

      {/* ── ID type toggle (MULTI only) ─────────────────────────── */}
      {idConfig?.type === 'MULTI' && (
        <div className="kyc-field">
          <label className="kyc-field__label">Document Type *</label>
          <div className="kyc-gender-toggle">
            <button
              type="button"
              onClick={() => { setSubType('PASSPORT'); setIdNumber(''); setError(null); }}
              className={`kyc-gender-btn ${subType === 'PASSPORT' ? 'kyc-gender-btn--active' : ''}`}
            >
              <FileText size={13} />
              Passport
            </button>
            <button
              type="button"
              onClick={() => { setSubType('DRIVER_LICENSE'); setIdNumber(''); setError(null); }}
              className={`kyc-gender-btn ${subType === 'DRIVER_LICENSE' ? 'kyc-gender-btn--active' : ''}`}
            >
              <Car size={13} />
              Driver's License
            </button>
          </div>
        </div>
      )}

      {/* ── Row 4: Date of Birth + ID Number ────────────────────── */}
      <div className="kyc-form-row">
        {/* Date of Birth */}
        <div className="kyc-field" style={{ flex: 1 }}>
          <label className="kyc-field__label">Date of Birth *</label>
          <div className="kyc-field__input-wrap">
            <Calendar size={15} className="kyc-field__icon" />
            <input
              type="date"
              className="kyc-field__input"
              value={dob}
              max={maxDob}
              onChange={e => { setDob(e.target.value); setError(null); }}
            />
          </div>
          <p className="kyc-field__hint">Must be 18 or older</p>
        </div>

        {/* ID Number */}
        {fieldConfig && (
          <div className="kyc-field" style={{ flex: 1 }}>
            <label className="kyc-field__label">{fieldConfig.label} *</label>
            
            {fieldConfig.maxLength === 14 ? (
              <div className="kyc-digit-group">
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  className="kyc-digit-input-hidden"
                  value={idNumber}
                  onChange={handleIdNumberChange}
                  onFocus={() => setError(null)}
                  maxLength={14}
                  autoComplete="off"
                />
                {Array.from({ length: 14 }).map((_, idx) => {
                  const digit = idNumber[idx] || '';
                  const isActive = idNumber.length === idx;
                  const isFilled = digit !== '';
                  return (
                    <div 
                      key={idx} 
                      className={`kyc-digit-box ${isActive ? 'kyc-digit-box--active' : ''} ${isFilled ? 'kyc-digit-box--filled' : ''}`}
                    >
                      {digit || <span className="kyc-digit-box__placeholder">•</span>}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="kyc-field__input-wrap">
                <CreditCard size={15} className="kyc-field__icon" />
                <input
                  type="text"
                  className="kyc-field__input"
                  placeholder={fieldConfig.hint}
                  value={idNumber}
                  onChange={handleIdNumberChange}
                  maxLength={fieldConfig.maxLength}
                  autoComplete="off"
                />
              </div>
            )}
            <p className="kyc-field__hint">{fieldConfig.hint}</p>
          </div>
        )}
      </div>

      {/* ── Row 5: Address & City ───────────────────────────────────── */}
      <div className="kyc-form-row">
        {/* Address */}
        <div className="kyc-field" style={{ flex: 2 }}>
          <label className="kyc-field__label">
            <MapPin size={13} className="inline mr-1" />
            Address *
          </label>
          <div className="kyc-field__input-wrap">
            <textarea
              className="kyc-field__textarea"
              placeholder="Enter your address as it appears on your ID"
              value={address}
              onChange={e => { setAddress(e.target.value); setError(null); }}
              rows={1}
              style={{ minHeight: '42px', paddingTop: '10px' }}
            />
          </div>
        </div>
 
        {/* City */}
        <div className="kyc-field" style={{ flex: 1, position: 'relative' }}>
          <label className="kyc-field__label">City *</label>
          {nationality?.code === 'EG' ? (
            <>
              <button
                type="button"
                onClick={() => setCityDropOpen(v => !v)}
                className="kyc-field__trigger"
                style={{ height: '42px', display: 'flex', alignItems: 'center', justifyContent: 'between', width: '100%', textAlign: 'left' }}
              >
                <span className={city ? 'text-white' : 'text-gray-500'} style={{ flex: 1 }}>
                  {city ? city : 'Select city…'}
                </span>
                <Search size={15} className="text-gray-500 shrink-0" />
              </button>

              {cityDropOpen && (
                <div className="kyc-dropdown" style={{ top: '100%', left: 0, width: '100%', zIndex: 10 }}>
                  <div className="kyc-dropdown__search">
                    <Search size={13} className="kyc-dropdown__search-icon" />
                    <input
                      autoFocus
                      type="text"
                      placeholder="Search city…"
                      value={citySearch}
                      onChange={e => setCitySearch(e.target.value)}
                      className="kyc-dropdown__input"
                    />
                  </div>
                  <div className="kyc-dropdown__list" style={{ maxHeight: '180px' }}>
                    {EGYPTIAN_CITIES.filter(c => c.toLowerCase().includes(citySearch.toLowerCase())).length === 0 ? (
                      <p className="kyc-dropdown__empty">No results</p>
                    ) : (
                      EGYPTIAN_CITIES.filter(c => c.toLowerCase().includes(citySearch.toLowerCase())).map(c => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => { setCity(c); setCityDropOpen(false); setCitySearch(''); setError(null); }}
                          className={`kyc-dropdown__option ${city === c ? 'kyc-dropdown__option--active' : ''}`}
                        >
                          {c}
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="kyc-field__input-wrap">
              <MapPin size={15} className="kyc-field__icon" />
              <input
                type="text"
                className="kyc-field__input"
                placeholder="e.g. London"
                value={city}
                onChange={e => { setCity(e.target.value); setError(null); }}
              />
            </div>
          )}
        </div>
      </div>
      <p className="kyc-field__hint mb-6" style={{ marginTop: '-12px' }}>Required — must match details printed on your ID document</p>

      {/* Error */}
      {error && (
        <div className="kyc-error-banner">
          {error}
        </div>
      )}

      {/* Continue */}
      <button
        type="button"
        onClick={handleContinue}
        disabled={!nationality}
        className="kyc-primary-btn"
      >
        Continue
        <ChevronRight size={15} />
      </button>
    </div>
  );
}
