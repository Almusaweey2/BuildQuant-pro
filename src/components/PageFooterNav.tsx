import React from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { PageDef } from '../utils/pageNavigation';

interface PageFooterNavProps {
  currentIndex: number;
  totalPages: number;
  prevPage: PageDef | null;
  nextPage: PageDef | null;
  onSelectPage: (page: PageDef) => void;
}

export const PageFooterNav: React.FC<PageFooterNavProps> = ({
  currentIndex,
  totalPages,
  prevPage,
  nextPage,
  onSelectPage,
}) => {
  return (
    <nav
      aria-label="Page step navigation"
      className="no-print mt-10 pt-8 border-t-2 border-slate-200 dark:border-slate-800 space-y-4"
    >
      <div className="flex items-center justify-between text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium">
        <span>
          Page {currentIndex + 1} of {totalPages}
        </span>
        <span>All project edits are saved offline automatically</span>
      </div>

      <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3.5">
        {prevPage ? (
          <button
            type="button"
            onClick={() => onSelectPage(prevPage)}
            className="min-h-[56px] sm:min-w-[240px] px-5 py-3.5 rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-left flex items-center gap-3.5 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5 text-slate-500 dark:text-slate-400 shrink-0" />
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Previous Page
              </div>
              <div className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                {prevPage.stepNum}. {prevPage.title}
              </div>
            </div>
          </button>
        ) : (
          <div className="hidden sm:block" />
        )}

        {nextPage && (
          <button
            type="button"
            onClick={() => onSelectPage(nextPage)}
            className="min-h-[56px] sm:min-w-[260px] px-6 py-3.5 rounded-2xl bg-slate-900 dark:bg-amber-600 hover:bg-slate-800 dark:hover:bg-amber-500 text-white text-left sm:text-right flex items-center justify-between sm:justify-end gap-3.5 transition-colors cursor-pointer"
          >
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-slate-300 dark:text-amber-100">
                Next Page
              </div>
              <div className="text-sm sm:text-base font-bold text-white truncate">
                {nextPage.stepNum}. {nextPage.title}
              </div>
            </div>
            <ArrowRight className="w-5 h-5 text-amber-400 dark:text-white shrink-0" />
          </button>
        )}
      </div>
    </nav>
  );
};
