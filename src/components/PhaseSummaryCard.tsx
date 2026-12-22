import React, { useState } from 'react';
import { Pencil, RotateCcw } from 'lucide-react';
import type { LineItemOverride, MaterialLineItem, PhaseEstimate } from '../types/estimation';
import { formatCurrency, formatQuantity } from '../utils/units';

interface PhaseSummaryCardProps {
  estimate: PhaseEstimate;
  currencySymbol: string;
  wastagePercent?: number;
  onOverrideItem?: (itemId: string, override: LineItemOverride | null) => void;
  onPrevPhase?: () => void;
  onNextPhase?: () => void;
  prevLabel?: string;
  nextLabel?: string;
}

export const PhaseSummaryCard: React.FC<PhaseSummaryCardProps> = ({
  estimate,
  currencySymbol,
  wastagePercent,
  onOverrideItem,
}) => {
  const [editing, setEditing] = useState<{
    itemId: string;
    field: 'quantity' | 'unitRate';
    text: string;
  } | null>(null);

  const startEdit = (item: MaterialLineItem, field: 'quantity' | 'unitRate') => {
    if (!onOverrideItem) return;
    setEditing({
      itemId: item.id,
      field,
      text: String(field === 'quantity' ? item.totalQuantity : item.unitRate),
    });
  };

  const commitEdit = (item: MaterialLineItem) => {
    if (!editing || !onOverrideItem) {
      setEditing(null);
      return;
    }
    const parsed = parseFloat(editing.text);
    if (Number.isFinite(parsed) && parsed >= 0) {
      const nextOverride: LineItemOverride = {};
      if (editing.field === 'quantity') {
        if (Math.abs(parsed - item.formulaQuantity) > 0.001) {
          nextOverride.quantity = parsed;
        }
        if (item.isRateOverridden) {
          nextOverride.unitRate = item.unitRate;
        }
      } else {
        if (Math.abs(parsed - item.formulaUnitRate) > 0.01) {
          nextOverride.unitRate = parsed;
        }
        if (item.isQuantityOverridden) {
          nextOverride.quantity = item.totalQuantity;
        }
      }
      onOverrideItem(
        item.id,
        nextOverride.quantity !== undefined || nextOverride.unitRate !== undefined
          ? nextOverride
          : null
      );
    }
    setEditing(null);
  };

  const overriddenCount = estimate.items.filter(
    (it) => it.isQuantityOverridden || it.isRateOverridden
  ).length;

  return (
    <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
      <div className="px-5 sm:px-7 py-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <h3 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
            {estimate.title} — Material &amp; Labor Summary
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            {wastagePercent !== undefined
              ? `Category wastage rules active · ${estimate.items.length} line items`
              : `${estimate.items.length} line items`}
            {onOverrideItem ? ' · Tap any quantity or rate to override' : ''}
          </p>
        </div>
        <div className="sm:text-right shrink-0">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Stage Total</div>
          <div className="font-mono tabular-nums text-xl sm:text-2xl font-bold text-slate-900 dark:text-amber-400 mt-0.5">
            {formatCurrency(estimate.phaseTotal, currencySymbol)}
          </div>
        </div>
      </div>

      {/* Engineering Metrics Grid */}
      {estimate.engineeringMetrics && estimate.engineeringMetrics.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-slate-200 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-800">
          {estimate.engineeringMetrics.map((m) => (
            <div key={m.label} className="bg-white dark:bg-slate-900 px-5 py-3.5">
              <div className="text-xs text-slate-500 dark:text-slate-400">{m.label}</div>
              <div className="font-mono tabular-nums text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 mt-1">
                {m.value}
              </div>
            </div>
          ))}
        </div>
      )}

      {estimate.items.length === 0 ? (
        <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
          Add rows or custom items above to compute materials for this stage.
        </div>
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {estimate.items.map((item) => {
            const isOverridden = Boolean(item.isQuantityOverridden || item.isRateOverridden);
            const editingQty = editing?.itemId === item.id && editing.field === 'quantity';
            const editingRate = editing?.itemId === item.id && editing.field === 'unitRate';

            return (
              <div
                key={item.id}
                className={`px-5 sm:px-7 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 transition-colors ${
                  isOverridden
                    ? 'bg-amber-50/50 dark:bg-amber-950/30'
                    : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/40'
                }`}
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                      {item.name}
                    </span>
                    {isOverridden && (
                      <span className="font-mono text-xs font-semibold text-amber-700 dark:text-amber-300">
                        · Edited
                      </span>
                    )}
                    {isOverridden && onOverrideItem && (
                      <button
                        type="button"
                        onClick={() => onOverrideItem(item.id, null)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-amber-700 dark:hover:text-amber-400 cursor-pointer"
                        title="Reset to formula quantity & rate"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Reset</span>
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    {editingQty ? (
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        autoFocus
                        value={editing.text}
                        onChange={(e) => setEditing({ ...editing, text: e.target.value })}
                        onBlur={() => commitEdit(item)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitEdit(item);
                          if (e.key === 'Escape') setEditing(null);
                        }}
                        className="w-24 rounded-lg border border-amber-500 bg-white dark:bg-slate-950 px-2 py-1 text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none"
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => startEdit(item, 'quantity')}
                        disabled={!onOverrideItem}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1 -mx-1 transition-colors ${
                          onOverrideItem
                            ? 'hover:bg-amber-100/70 dark:hover:bg-amber-900/40 cursor-pointer'
                            : ''
                        } ${
                          item.isQuantityOverridden
                            ? 'text-amber-800 dark:text-amber-300 font-bold underline decoration-amber-400'
                            : ''
                        }`}
                        title={onOverrideItem ? 'Click to override quantity' : undefined}
                      >
                        <span>{formatQuantity(item.totalQuantity, item.unit)}</span>
                        {onOverrideItem && <Pencil className="w-3 h-3 opacity-50" />}
                      </button>
                    )}

                    <span>×</span>

                    {editingRate ? (
                      <input
                        type="number"
                        step="100"
                        min="0"
                        autoFocus
                        value={editing.text}
                        onChange={(e) => setEditing({ ...editing, text: e.target.value })}
                        onBlur={() => commitEdit(item)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitEdit(item);
                          if (e.key === 'Escape') setEditing(null);
                        }}
                        className="w-28 rounded-lg border border-amber-500 bg-white dark:bg-slate-950 px-2 py-1 text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none"
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => startEdit(item, 'unitRate')}
                        disabled={!onOverrideItem}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1 -mx-1 transition-colors ${
                          onOverrideItem
                            ? 'hover:bg-amber-100/70 dark:hover:bg-amber-900/40 cursor-pointer'
                            : ''
                        } ${
                          item.isRateOverridden
                            ? 'text-amber-800 dark:text-amber-300 font-bold underline decoration-amber-400'
                            : ''
                        }`}
                        title={onOverrideItem ? 'Click to override unit rate' : undefined}
                      >
                        <span>{formatCurrency(item.unitRate, currencySymbol)}</span>
                        {onOverrideItem && <Pencil className="w-3 h-3 opacity-50" />}
                      </button>
                    )}

                    {item.note && (
                      <span className="text-slate-400 dark:text-slate-500">· {item.note}</span>
                    )}
                  </div>
                </div>

                <div className="font-mono tabular-nums text-base font-bold text-slate-900 dark:text-slate-100 shrink-0 sm:text-right">
                  {formatCurrency(item.totalCost, currencySymbol)}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Totals Footer */}
      <div className="px-5 sm:px-7 py-5 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-800 space-y-2.5 text-sm">
        {overriddenCount > 0 && (
          <div className="text-xs text-amber-800 dark:text-amber-300 font-semibold pb-1">
            {overriddenCount} manual {overriddenCount === 1 ? 'override' : 'overrides'} active in
            this stage
          </div>
        )}
        <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
          <span>Materials Subtotal</span>
          <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
            {formatCurrency(estimate.materialSubtotal, currencySymbol)}
          </span>
        </div>
        <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
          <span>Artisan Labor ({estimate.laborPercent}%)</span>
          <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
            {formatCurrency(estimate.laborCost, currencySymbol)}
          </span>
        </div>
        <div className="pt-3 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
          <span>Stage Total</span>
          <span className="font-mono tabular-nums text-amber-700 dark:text-amber-400">
            {formatCurrency(estimate.phaseTotal, currencySymbol)}
          </span>
        </div>
      </div>
    </section>
  );
};
