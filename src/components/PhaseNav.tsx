import React, { useEffect, useRef } from 'react';
import { ListTree, Plus } from 'lucide-react';
import type { MasterBOQ, PhaseId } from '../types/estimation';
import type { PageDef } from '../utils/pageNavigation';
import { getPageCost } from '../utils/pageNavigation';
import { formatCurrency } from '../utils/units';

interface PhaseNavProps {
  pages: PageDef[];
  activePhase: PhaseId;
  onSelectPhase: (phase: PhaseId) => void;
  onOpenMenu: () => void;
  onAddCustomPhase: () => void;
  includedPhases: Record<string, boolean>;
  boq: MasterBOQ;
  currencySymbol: string;
  uploadedPlanCount?: number;
}

export const PhaseNav: React.FC<PhaseNavProps> = ({
  pages,
  activePhase,
  onSelectPhase,
  onOpenMenu,
  onAddCustomPhase,
  includedPhases,
  boq,
  currencySymbol,
  uploadedPlanCount = 0,
}) => {
  const activeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    activeRef.current?.scrollIntoView({
      behavior: 'smooth',
      inline: 'center',
      block: 'nearest',
    });
  }, [activePhase]);

  const isExcluded = (id: PhaseId): boolean => {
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
    <nav
      aria-label="Estimator pages"
      className="no-print bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800"
    >
      <div className="max-w-6xl mx-auto px-3 sm:px-6">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-2">
          <button
            type="button"
            onClick={onOpenMenu}
            className="sm:hidden min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ListTree className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            <span>Menu</span>
          </button>

          {pages.map((page) => {
            const isActive = activePhase === page.id;
            const cost = getPageCost(page.id, boq);
            const excluded = isExcluded(page.id);

            return (
              <button
                key={page.id}
                ref={isActive ? activeRef : null}
                type="button"
                onClick={() => onSelectPhase(page.id)}
                className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 cursor-pointer border ${
                  isActive
                    ? 'bg-slate-900 dark:bg-amber-600 text-white border-slate-900 dark:border-amber-500'
                    : excluded
                    ? 'border-transparent text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                    : 'border-transparent text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/70'
                }`}
              >
                <span
                  className={`font-mono text-xs ${
                    isActive
                      ? 'text-amber-400 dark:text-white font-bold'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {page.stepNum}.
                </span>
                <span className={excluded && !isActive ? 'line-through' : ''}>
                  {page.shortTitle}
                </span>
                {page.id === 'plan_reader' && uploadedPlanCount > 0 && (
                  <span
                    className={`font-mono text-xs ${
                      isActive ? 'text-amber-200 dark:text-amber-100' : 'text-amber-700 dark:text-amber-400'
                    }`}
                  >
                    ({uploadedPlanCount})
                  </span>
                )}
                {cost !== null && (
                  <span
                    className={`hidden md:inline font-mono tabular-nums text-xs ${
                      isActive ? 'text-slate-300 dark:text-amber-100' : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    · {excluded ? 'Off' : formatCurrency(cost, currencySymbol, true)}
                  </span>
                )}
              </button>
            );
          })}

          <button
            type="button"
            onClick={onAddCustomPhase}
            className="min-h-[42px] px-3 py-2 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 hover:border-amber-500 dark:hover:border-amber-500 hover:bg-amber-50 dark:hover:bg-amber-950/40 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-amber-800 dark:hover:text-amber-300 whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer transition-colors ml-1"
            title="Add a custom project phase"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Phase</span>
          </button>
        </div>
      </div>
    </nav>
  );
};
