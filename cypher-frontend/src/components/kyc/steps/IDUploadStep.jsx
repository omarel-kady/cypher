/**
 * IDUploadStep — Desktop-first document upload for KYC.
 *
 * Supports drag-and-drop or click-to-browse for PDF, JPG, PNG files.
 * Shows previews with zoom capability.
 * Falls back to camera capture for mobile users.
 *
 * Props:
 *   side          "front" | "back"
 *   label         Display label (e.g. "ID Front", "ID Back")
 *   value         Current base64 value (for edit/re-render)
 *   onCapture(b64) — called with base64 of the chosen file
 */
import { useState, useRef, useCallback } from 'react';
import {
  Upload, FileImage, X, RotateCcw, CheckCircle, Camera,
  ZoomIn, AlertTriangle, FileText,
} from 'lucide-react';

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
const MAX_SIZE_MB = 5;
const MAX_SIZE_BYTES = MAX_SIZE_MB * 1024 * 1024;

export default function IDUploadStep({ side = 'front', label, value, onCapture }) {
  const [dragActive, setDragActive] = useState(false);
  const [preview, setPreview] = useState(value || null);
  const [fileName, setFileName] = useState('');
  const [fileType, setFileType] = useState('');
  const [error, setError] = useState(null);
  const [zoomed, setZoomed] = useState(false);
  const inputRef = useRef(null);

  const processFile = useCallback((file) => {
    setError(null);

    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError(`Unsupported file type. Please upload JPG, PNG, or PDF.`);
      return;
    }

    if (file.size > MAX_SIZE_BYTES) {
      setError(`File too large (${(file.size / 1024 / 1024).toFixed(1)} MB). Maximum is ${MAX_SIZE_MB} MB.`);
      return;
    }

    setFileName(file.name);
    setFileType(file.type);

    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target.result;
      // Extract base64 portion (strip data:...;base64, prefix)
      const b64 = dataUrl.split(',')[1];
      setPreview(dataUrl);
      onCapture?.(b64);
    };
    reader.onerror = () => setError('Failed to read file. Please try again.');
    reader.readAsDataURL(file);
  }, [onCapture]);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const files = e.dataTransfer?.files;
    if (files?.length > 0) {
      processFile(files[0]);
    }
  }, [processFile]);

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
  };

  const handleBrowse = () => inputRef.current?.click();

  const handleFileInput = (e) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
    // Reset so same file can be re-selected
    e.target.value = '';
  };

  const handleClear = () => {
    setPreview(null);
    setFileName('');
    setFileType('');
    setError(null);
    setZoomed(false);
    onCapture?.(null);
  };

  const isPdf = fileType === 'application/pdf';
  const sideLabel = label || (side === 'front' ? 'ID Front' : 'ID Back');
  const sideEmoji = side === 'front' ? '🪪' : '🔄';

  // ── Preview Mode ──
  if (preview) {
    return (
      <div className="kyc-upload-preview">
        <div className="kyc-upload-preview__header">
          <div className="kyc-upload-preview__badge">
            <CheckCircle size={14} />
            <span>{sideLabel} uploaded</span>
          </div>
          {fileName && (
            <span className="kyc-upload-preview__filename">
              {isPdf ? <FileText size={12} /> : <FileImage size={12} />}
              {fileName}
            </span>
          )}
        </div>

        <div
          className={`kyc-upload-preview__image-wrap ${zoomed ? 'kyc-upload-preview__image-wrap--zoomed' : ''}`}
          onClick={() => setZoomed(z => !z)}
          title={zoomed ? 'Click to shrink' : 'Click to zoom'}
        >
          {isPdf ? (
            <div className="kyc-upload-preview__pdf">
              <FileText size={48} />
              <p>PDF Document</p>
              <p className="text-xs text-gray-500">{fileName}</p>
            </div>
          ) : (
            <img
              src={preview}
              alt={`${sideLabel} preview`}
              className="kyc-upload-preview__img"
            />
          )}
          {!isPdf && (
            <button className="kyc-upload-preview__zoom-btn" onClick={(e) => { e.stopPropagation(); setZoomed(z => !z); }}>
              <ZoomIn size={14} />
            </button>
          )}
        </div>

        <div className="kyc-upload-preview__actions">
          <button onClick={handleClear} className="kyc-upload-btn--outline">
            <RotateCcw size={14} />
            Replace
          </button>
        </div>
      </div>
    );
  }

  // ── Upload Dropzone ──
  return (
    <div className="kyc-upload-zone-wrapper">
      <input
        ref={inputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.pdf"
        onChange={handleFileInput}
        className="hidden"
        style={{ display: 'none' }}
      />

      <div
        className={`kyc-upload-dropzone ${dragActive ? 'kyc-upload-dropzone--active' : ''}`}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragEnter={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={handleBrowse}
        role="button"
        tabIndex={0}
      >
        <div className="kyc-upload-dropzone__icon">
          {dragActive ? (
            <FileImage size={32} className="text-indigo-400 animate-pulse" />
          ) : (
            <Upload size={28} />
          )}
        </div>

        <div className="kyc-upload-dropzone__text">
          <p className="kyc-upload-dropzone__title">
            {dragActive ? 'Drop your file here' : `Upload ${sideLabel}`}
          </p>
          <p className="kyc-upload-dropzone__hint">
            {sideEmoji} Drag \u0026 drop or click to browse
          </p>
          <p className="kyc-upload-dropzone__formats">
            JPG, PNG, or PDF • Max {MAX_SIZE_MB} MB
          </p>
        </div>
      </div>

      {error && (
        <div className="kyc-upload-error">
          <AlertTriangle size={14} />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
