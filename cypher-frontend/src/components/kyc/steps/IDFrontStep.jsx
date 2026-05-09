import { useState } from 'react';
import { ChevronRight, RotateCcw, CheckCircle } from 'lucide-react';
import CameraCapture from '../CameraCapture';

/**
 * IDFrontStep — Step 1 of KYC wizard.
 * Captures the front of the user's ID document.
 */
export default function IDFrontStep({ onNext }) {
  const [captured, setCaptured] = useState(null);

  const handleCapture = (base64) => {
    setCaptured(base64);
  };

  const handleConfirm = () => {
    onNext(captured);
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Instruction banner */}
      <div className="bg-indigo-900/30 border border-indigo-500/30 rounded-xl p-3 flex items-start gap-3">
        <div className="w-7 h-7 rounded-full bg-indigo-600 flex items-center justify-center shrink-0 mt-0.5">
          <span className="text-white text-xs font-bold">F</span>
        </div>
        <div>
          <p className="text-white font-semibold text-sm">ID Front</p>
          <p className="text-gray-400 text-sm mt-0.5">
            Place the <strong className="text-indigo-300">front side</strong> of your National ID, Passport,
            or Driver's License inside the frame. Ensure it's well-lit and fully visible.
          </p>
        </div>
      </div>

      {!captured ? (
        /* Camera view */
        <CameraCapture
          facingMode="environment"
          overlayType="rect"
          onCapture={handleCapture}
        >
          {/* Instruction overlay */}
          <div className="absolute top-3 left-0 right-0 flex justify-center">
            <span className="bg-black/70 text-white text-xs px-3 py-1.5 rounded-full backdrop-blur-sm">
              📄 Align ID front inside the frame
            </span>
          </div>
        </CameraCapture>
      ) : (
        /* Preview of captured image */
        <div className="relative rounded-2xl overflow-hidden bg-black" style={{ aspectRatio: '4/3' }}>
          <img
            src={`data:image/jpeg;base64,${captured}`}
            alt="ID front captured"
            className="w-full h-full object-contain"
          />
          <div className="absolute top-3 right-3 bg-emerald-600 rounded-full p-1.5">
            <CheckCircle className="h-5 w-5 text-white" />
          </div>
        </div>
      )}

      {/* Action buttons */}
      <div className="flex gap-3">
        {captured && (
          <button
            onClick={() => setCaptured(null)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-600 text-gray-300 hover:border-gray-400 hover:text-white transition-colors text-sm"
          >
            <RotateCcw className="h-4 w-4" />
            Retake
          </button>
        )}
        <button
          onClick={handleConfirm}
          disabled={!captured}
          className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold transition-colors disabled:opacity-40 disabled:cursor-not-allowed text-sm"
        >
          Continue
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
