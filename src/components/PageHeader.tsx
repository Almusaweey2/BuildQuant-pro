import React from 'react';

interface PageHeaderProps {
  stepNum: string;
  kicker?: string;
  title: string;
  description: string;
  metricLabel?: string;
  metricValue?: string;
  actions?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  stepNum,
  kicker,
  title,
  description,
  metricLabel,
  metricValue,
  actions,
}) => {
  return (
    <header className="pb-6 sm:pb-8 border-b border-slate-200 dark:border-slate-800 space-y-5">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
        <div className="space-y-2 max-w-3xl">
          <div className="text-xs sm:text-sm font-mono font-semibold text-amber-700 dark:text-amber-400 tracking-wide">
            Page {stepNum}
            {kicker ? ` · ${kicker}` : ''}
          </div>
          <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-100 leading-tight [text-wrap:balance]">
            {title}
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
            {description}
          </p>
        </div>

        {(metricValue || actions) && (
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 shrink-0">
            {metricValue && (
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-5 py-3.5 min-w-[200px]">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {metricLabel || 'Stage Estimate'}
                </div>
                <div className="font-mono tabular-nums text-xl sm:text-2xl font-bold text-slate-900 dark:text-amber-400 mt-0.5">
                  {metricValue}
                </div>
              </div>
            )}
            {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
          </div>
        )}
      </div>
    </header>
  );
};
