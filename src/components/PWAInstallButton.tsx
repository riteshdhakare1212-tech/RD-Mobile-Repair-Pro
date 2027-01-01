import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return (
      <div className="rounded-xl bg-emerald-950/40 border border-emerald-800/50 px-4 py-3 text-xs text-emerald-300 flex items-center gap-2.5">
        <Smartphone className="h-4 w-4 shrink-0" />
        Installed on this device
      </div>
    );
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="min-h-[44px] w-full rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
      >
        <Download className="h-4 w-4 shrink-0" />
        Install Android App
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className="min-h-[44px] w-full rounded-xl bg-[#131E36] hover:bg-[#1A2947] border border-slate-700/70 text-xs font-semibold text-slate-100 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
      >
        <Smartphone className="h-4 w-4 text-blue-400 shrink-0" />
        {isIOS ? 'Install on iPhone / iPad' : 'Install on Android Phone'}
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-[#0D1526] border border-slate-700/80 p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-base font-bold text-white">
                {isIOS ? 'Install on iPhone / iPad' : 'Install RD Mobile Repair Pro'}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-white"
                aria-label="Close guide"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {isIOS ? (
              <p className="text-sm text-slate-300 leading-relaxed">
                1. Tap the <strong className="text-white">Share</strong> button in Safari.
                <br />
                2. Tap <strong className="text-white">Add to Home Screen</strong>.
                <br />
                3. Tap <strong className="text-white">Add</strong> to launch full screen.
              </p>
            ) : (
              <p className="text-sm text-slate-300 leading-relaxed">
                1. Open this app in <strong className="text-white">Chrome on Android</strong>.
                <br />
                2. Tap the menu icon (<strong className="text-white">⋮</strong>) in the top-right.
                <br />
                3. Tap <strong className="text-white">Install app</strong> or{' '}
                <strong className="text-white">Add to Home screen</strong>.
              </p>
            )}
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full min-h-[44px] rounded-xl bg-blue-600 hover:bg-blue-500 text-sm font-semibold text-white cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};
