import React from 'react';
import { Trash2 } from 'lucide-react';
import type { CustomPhase, LineItemOverride, PhaseEstimate } from '../../types/estimation';
import { formatCurrency } from '../../utils/units';
import { MiscItemsSection } from '../MiscItemsSection';
import { PageHeader } from '../PageHeader';
import { PhaseSummaryCard } from '../PhaseSummaryCard';

interface CustomPhaseViewProps {
  stepNum?: string;
  phase: CustomPhase;
  currencySymbol: string;
  estimate: PhaseEstimate;
  onChange: (updated: CustomPhase) => void;
  onDeletePhase: () => void;
  onOverrideItem: (itemId: string, override: LineItemOverride | null) => void;
}

export const CustomPhaseView: React.FC<CustomPhaseViewProps> = ({
  stepNum = '09',
  phase,
  currencySymbol,
  estimate,
  onChange,
  onDeletePhase,
  onOverrideItem,
}) => {
  return (
    <div className="space-y-8">
      <PageHeader
        stepNum={stepNum}
        kicker="Custom Scope Stage"
        title={phase.title || 'Custom Scope Phase'}
        description={
          phase.description ||
          'Configure custom phase title, artisan labor %, and itemized external or specialist works.'
        }
        metricLabel="Stage Total"
        metricValue={formatCurrency(estimate.phaseTotal, currencySymbol)}
        actions={
          <button
            type="button"
            onClick={onDeletePhase}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl border border-red-200 dark:border-rose-900/70 bg-red-50 dark:bg-rose-950/50 hover:bg-red-100 dark:hover:bg-rose-950/80 text-sm font-semibold text-red-700 dark:text-rose-300 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>Delete Phase</span>
          </button>
        }
      />

      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-7 space-y-5">
        <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
            Stage Configuration
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Appears in the Master BOQ with toggleable phased quote inclusion.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2 space-y-2">
            <label className="text-sm font-semibold text-slate-800 dark:text-slate-200 block">
              Phase Title
            </label>
            <input
              type="text"
              value={phase.title}
              onChange={(e) => onChange({ ...phase, title: e.target.value })}
              placeholder="e.g. External Works & Perimeter Fence"
              className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 text-base text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-800 dark:text-slate-200 block">
              Artisan Labor %
            </label>
            <div className="relative">
              <input
                type="number"
                min="0"
                max="100"
                step="1"
                value={phase.laborPercent}
                onChange={(e) =>
                  onChange({
                    ...phase,
                    laborPercent: Math.max(0, Math.min(100, parseFloat(e.target.value) || 0)),
                  })
                }
                className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 pl-4 pr-10 font-mono tabular-nums text-base text-slate-900 dark:text-slate-100"
              />
              <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm font-mono text-slate-500 dark:text-slate-400">
                %
              </span>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-semibold text-slate-800 dark:text-slate-200 block">
            Scope Notes
          </label>
          <input
            type="text"
            value={phase.description}
            onChange={(e) => onChange({ ...phase, description: e.target.value })}
            placeholder="Optional scope description for client BOQ"
            className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 text-base text-slate-800 dark:text-slate-200"
          />
        </div>
      </section>

      <MiscItemsSection
        title="Custom Phase Line Items"
        items={phase.items}
        currencySymbol={currencySymbol}
        onChange={(items) => onChange({ ...phase, items })}
      />

      <PhaseSummaryCard
        estimate={estimate}
        currencySymbol={currencySymbol}
        onOverrideItem={onOverrideItem}
      />
    </div>
  );
};
