import { CheckCircle, XCircle, AlertTriangle, Minus } from 'lucide-react';

const STATUS_CONFIG = {
  PASS: {
    icon: <CheckCircle className="h-4 w-4 text-emerald-400" />,
    label: 'PASS',
    rowClass: '',
    labelClass: 'text-emerald-400',
  },
  FAIL: {
    icon: <XCircle className="h-4 w-4 text-red-400" />,
    label: 'FAIL',
    rowClass: 'bg-red-900/10',
    labelClass: 'text-red-400',
  },
  WARN: {
    icon: <AlertTriangle className="h-4 w-4 text-amber-400" />,
    label: 'WARN',
    rowClass: 'bg-amber-900/10',
    labelClass: 'text-amber-400',
  },
  SKIPPED: {
    icon: <Minus className="h-4 w-4 text-gray-500" />,
    label: 'SKIPPED',
    rowClass: '',
    labelClass: 'text-gray-500',
  },
};

/**
 * ValidationTable — displays KYC validation results in a color-coded table.
 *
 * Props:
 *   results: ValidationResult[]  — from the KYC report detail API
 */
export default function ValidationTable({ results }) {
  if (!results || results.length === 0) {
    return (
      <p className="text-gray-500 text-sm py-4 text-center">
        No validation results available yet. AI processing may still be running.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-gray-700">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-gray-800/60 text-left text-gray-400 border-b border-gray-700">
            <th className="px-5 py-3 font-medium">FIELD</th>
            <th className="px-5 py-3 font-medium">USER CLAIMED</th>
            <th className="px-5 py-3 font-medium">OCR EXTRACTED</th>
            <th className="px-5 py-3 font-medium text-right">MATCH</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-800">
          {results.map((row, idx) => {
            const cfg = STATUS_CONFIG[row.status] ?? STATUS_CONFIG.SKIPPED;
            return (
              <tr key={idx} className={`transition-colors ${cfg.rowClass}`}>
                <td className="px-5 py-3 font-medium text-gray-200">{row.field.toUpperCase()}</td>
                <td className="px-5 py-3 text-gray-400 font-mono text-xs">
                  {row.user_value ?? <span className="text-gray-600 italic">—</span>}
                </td>
                <td className="px-5 py-3 text-gray-300 font-mono text-xs">
                  {row.ocr_value ?? <span className="text-gray-600 italic">—</span>}
                </td>
                <td className="px-5 py-3">
                  <div className="flex items-center justify-end gap-1.5">
                    {cfg.icon}
                    <span className={`font-semibold text-xs ${cfg.labelClass}`}>{cfg.label}</span>
                  </div>
                  {row.note && (
                    <p className="text-xs text-right text-gray-500 mt-0.5">{row.note}</p>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
