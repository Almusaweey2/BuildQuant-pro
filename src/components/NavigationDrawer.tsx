import React from 'react';
import {
  Check,
  FolderKanban,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type { MasterBOQ, PhaseId } from '../types/estimation';
import type { PageDef } from '../utils/pageNavigation';
import { getPageCost } from '../utils/pageNavigation';
import { formatCurrency } from '../utils/units';
import { PWAInstallButton } from './PWAInstallButton';

interface NavigationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  pages: PageDef[];
  activePhase: PhaseId;
  onSelectPhase: (phase: PhaseId) => void;
  includedPhases: Record<string, boolean>;
  boq: MasterBOQ;
  currencySymbol: string;
  projectCount: number;
  onAddCustomPhase: () => void;
  onOpenProjects: () => void;
  onOpenStandards: () => void;
  onOpenReset: () => void;
}

export const NavigationDrawer: React.FC<NavigationDrawerProps> = ({
  isOpen,
  onClose,
  pages,
  activePhase,
  onSelectPhase,
  includedPhases,
  boq,
  currencySymbol,
  projectCount,
  onAddCustomPhase,
  onOpenProjects,
  onOpenStandards,
  onOpenReset,
}) => {
  if (!isOpen) return null;

  const isExcluded = (id: PhaseId) => {
    if (
      id === 'setup' ||
      id === 'plan_reader' ||
      id === 'takeoff_review' ||
      id === 'price_book' ||
      id === 'boq'
    ) {
      return false;
    }
    return includedPhases[id] === false;
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex bg-slate-950/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <aside
        aria-label="All Estimator Pages"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50 dark:bg-slate-950/60">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
              Estimator Pages
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Jump straight to any section ({pages.length} pages)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            aria-label="Close page menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-3 space-y-1.5">
          {pages.map((page) => {
            const active = activePhase === page.id;
            const cost = getPageCost(page.id, boq);
            const excluded = isExcluded(page.id);

            return (
              <button
                key={page.id}
                type="button"
                onClick={() => {
                  onSelectPhase(page.id);
                  onClose();
                }}
                className={`w-full min-h-[60px] px-3.5 py-3 rounded-xl text-left flex items-center justify-between gap-3 transition-colors cursor-pointer border ${
                  active
                    ? 'bg-slate-900 dark:bg-amber-600 border-slate-900 dark:border-amber-500 text-white'
                    : 'bg-white dark:bg-slate-900 border-transparent hover:bg-slate-100 dark:hover:bg-slate-800/80 text-slate-900 dark:text-slate-100'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span
                    className={`font-mono text-xs font-bold pt-0.5 shrink-0 ${
                      active ? 'text-amber-400 dark:text-white' : 'text-amber-700 dark:text-amber-400'
                    }`}
                  >
                    {page.stepNum}
                  </span>
                  <div className="min-w-0">
                    <div
                      className={`text-sm font-bold leading-snug ${
                        excluded && !active ? 'line-through opacity-60' : ''
                      }`}
                    >
                      {page.title}
                    </div>
                    <div
                      className={`text-xs mt-0.5 truncate ${
                        active ? 'text-slate-300 dark:text-amber-100' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {page.subtitle}
                    </div>
                  </div>
                </div>

                <div className="shrink-0 flex items-center gap-2">
                  {cost !== null && (
                    <span
                      className={`font-mono tabular-nums text-xs font-semibold ${
                        active ? 'text-amber-300 dark:text-white' : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {excluded ? 'Off' : formatCurrency(cost, currencySymbol, true)}
                    </span>
                  )}
                  {active && <Check className="w-4 h-4 text-amber-400 dark:text-white" />}
                </div>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => {
              onAddCustomPhase();
              onClose();
            }}
            className="w-full min-h-[48px] px-4 py-2.5 mt-2 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 hover:border-amber-500 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-amber-950/30 flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <Plus className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <span>Add Custom Phase</span>
          </button>
        </div>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenProjects();
              }}
              className="min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <FolderKanban className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span>Projects ({projectCount})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenStandards();
              }}
              className="min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span>Standards</span>
            </button>
          </div>
          <PWAInstallButton fullWidth />
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenReset();
            }}
            className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-rose-700 dark:hover:text-rose-300 inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset / New Project</span>
          </button>
        </div>
      </aside>
    </div>
  );
};
