import React from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface ResetModalProps {
  isOpen: boolean;
  onClose: () => void;
  onResetInputsOnly: () => void;
  onFullReset: () => void;
}

export const ResetModal: React.FC<ResetModalProps> = ({
  isOpen,
  onClose,
  onResetInputsOnly,
  onFullReset,
}) => {
  if (!isOpen) return null;

  return (
    <div className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-xs p-0 sm:p-4">
      <div className="w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                Reset / New Project
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Choose how you want to start a fresh estimate.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-5 space-y-2.5">
          <button
            type="button"
            onClick={() => {
              onResetInputsOnly();
              onClose();
            }}
            className="w-full min-h-[48px] px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800/60 hover:bg-slate-50 dark:hover:bg-slate-800 text-left transition-colors cursor-pointer"
          >
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              New Project (Keep Market Price Book)
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Resets building setup and dimensions while keeping your custom material rates.
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              onFullReset();
              onClose();
            }}
            className="w-full min-h-[48px] px-4 py-2.5 rounded-xl border border-red-200 dark:border-rose-900/70 bg-red-50/70 dark:bg-rose-950/40 hover:bg-red-100/70 dark:hover:bg-rose-950/70 text-left transition-colors cursor-pointer"
          >
            <div className="text-sm font-semibold text-red-900 dark:text-rose-200">
              Full Factory Reset
            </div>
            <div className="text-xs text-red-700 dark:text-rose-300">
              Clears all project dimensions and restores default market unit rates.
            </div>
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full min-h-[44px] rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
        >
          Cancel
        </button>
      </div>
    </div>
  );
};
