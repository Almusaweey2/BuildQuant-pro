import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  fullWidth?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ fullWidth = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          fullWidth ? 'w-full min-h-[44px] px-4 py-2.5' : 'min-h-[38px] px-3 py-1.5'
        }`}
        title="Install BuildQuant Pro for offline site use"
      >
        <Download className="w-3.5 h-3.5" />
        <span className={fullWidth ? 'inline' : 'hidden sm:inline'}>
          {fullWidth ? 'Install App for Offline Site Use' : 'Install App'}
        </span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            fullWidth ? 'w-full min-h-[44px] px-4 py-2.5' : 'min-h-[38px] px-2.5 py-1.5'
          }`}
        >
          <Download className="w-3.5 h-3.5 text-amber-400" />
          <span className={fullWidth ? 'inline' : 'hidden sm:inline'}>
            {fullWidth ? 'Install App on iOS' : 'Install'}
          </span>
        </button>

        {showIOSGuide && (
          <div className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
            <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 p-5 shadow-xl border border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Install BuildQuant Pro on iOS
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                  aria-label="Close guide"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="mt-3 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
                <li className="flex items-start gap-2">
                  <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">1.</span>
                  <span>
                    Tap the <strong className="text-slate-900 dark:text-slate-100 inline-flex items-center gap-1">Share <Share className="w-3.5 h-3.5 inline" /></strong> button in the Safari toolbar.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">2.</span>
                  <span>
                    Scroll down and select <strong className="text-slate-900 dark:text-slate-100">Add to Home Screen</strong> for full offline site access.
                  </span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] rounded-xl bg-slate-900 dark:bg-amber-600 text-white text-sm font-medium hover:bg-slate-800 dark:hover:bg-amber-500 transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
