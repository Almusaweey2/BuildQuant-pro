import React from 'react';
import { Copy, Plus, Trash2 } from 'lucide-react';
import type { CustomMiscItem } from '../types/estimation';
import { createMiscItem, uid } from '../utils/defaults';
import { formatCurrency } from '../utils/units';

interface MiscItemsSectionProps {
  title?: string;
  items: CustomMiscItem[];
  currencySymbol: string;
  onChange: (updated: CustomMiscItem[]) => void;
}

const QUICK_PRESETS: Array<{
  label: string;
  unit: string;
  unitRate: number;
  category: CustomMiscItem['category'];
}> = [
  {
    label: 'Site Clearing & Setting Out',
    unit: 'lump sum',
    unitRate: 180000,
    category: 'Site & External Works',
  },
  {
    label: 'Soakaway & Septic Tank',
    unit: 'unit',
    unitRate: 850000,
    category: 'Site & External Works',
  },
  {
    label: 'Borehole & Overhead Tank',
    unit: 'unit',
    unitRate: 1450000,
    category: 'Site & External Works',
  },
  {
    label: 'Interlocking Paving Stones',
    unit: 'm²',
    unitRate: 16500,
    category: 'Site & External Works',
  },
  {
    label: 'Perimeter Gate & Security House',
    unit: 'unit',
    unitRate: 950000,
    category: 'Site & External Works',
  },
];

const CATEGORIES: CustomMiscItem['category'][] = [
  'Site & External Works',
  'Earthworks & DPM',
  'Binders & Aggregates',
  'Masonry',
  'Reinforcement',
  'Timber & Formwork',
  'Roofing',
  'Finishes & MEP',
];

export const MiscItemsSection: React.FC<MiscItemsSectionProps> = ({
  title = 'Custom & Miscellaneous Scope Items',
  items,
  currencySymbol,
  onChange,
}) => {
  const addItem = (preset?: (typeof QUICK_PRESETS)[number]) => {
    const next = preset
      ? createMiscItem(preset.label, 1, preset.unit, preset.unitRate, preset.category)
      : createMiscItem('Custom Line Item', 1, 'units', 50000, 'Site & External Works');
    onChange([...items, next]);
  };

  const updateItem = (id: string, patch: Partial<CustomMiscItem>) => {
    onChange(items.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  };

  const duplicateItem = (item: CustomMiscItem) => {
    onChange([
      ...items,
      {
        ...item,
        id: uid('misc'),
        label: `${item.label} (Copy)`,
      },
    ]);
  };

  const removeItem = (id: string) => {
    onChange(items.filter((it) => it.id !== id));
  };

  return (
    <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-7 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
            {title}
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Add soakaways, boreholes, site clearing, paving, or bespoke items into this stage.
          </p>
        </div>
        <button
          type="button"
          onClick={() => addItem()}
          className="inline-flex items-center justify-center gap-2 min-h-[46px] px-4 rounded-xl bg-slate-900 dark:bg-amber-600 hover:bg-slate-800 dark:hover:bg-amber-500 text-white text-sm font-semibold cursor-pointer transition-colors shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Custom Item</span>
        </button>
      </div>

      {/* Quick Presets */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 mr-1">
          Quick add:
        </span>
        {QUICK_PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => addItem(p)}
            className="min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-amber-50 dark:hover:bg-amber-950/50 hover:border-amber-300 dark:hover:border-amber-600 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer transition-colors"
          >
            + {p.label}
          </button>
        ))}
      </div>

      {items.length > 0 && (
        <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
          {items.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/40 p-4 sm:p-5 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <input
                  type="text"
                  value={item.label}
                  onChange={(e) => updateItem(item.id, { label: e.target.value })}
                  placeholder="Item description"
                  className="flex-1 min-h-[46px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-base font-semibold text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                />
                <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                  <span className="font-mono tabular-nums text-base font-bold text-slate-900 dark:text-amber-400 px-2">
                    {formatCurrency(item.quantity * item.unitRate, currencySymbol)}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => duplicateItem(item)}
                      className="min-h-[42px] min-w-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
                      title="Duplicate item"
                      aria-label="Duplicate item"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      className="min-h-[42px] min-w-[42px] rounded-xl border border-red-200 dark:border-rose-900/70 bg-white dark:bg-slate-900 hover:bg-red-50 dark:hover:bg-rose-950/60 text-red-600 dark:text-rose-400 flex items-center justify-center cursor-pointer"
                      title="Delete item"
                      aria-label="Delete item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1.5">
                    Category
                  </label>
                  <select
                    value={item.category}
                    onChange={(e) =>
                      updateItem(item.id, {
                        category: e.target.value as CustomMiscItem['category'],
                      })
                    }
                    className="w-full min-h-[46px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-800 dark:text-slate-100"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1.5">
                    Quantity
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={item.quantity}
                    onChange={(e) =>
                      updateItem(item.id, { quantity: Math.max(0, parseFloat(e.target.value) || 0) })
                    }
                    className="w-full min-h-[46px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 font-mono tabular-nums text-base text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1.5">
                    Unit
                  </label>
                  <input
                    type="text"
                    value={item.unit}
                    onChange={(e) => updateItem(item.id, { unit: e.target.value })}
                    placeholder="units, m², trip"
                    className="w-full min-h-[46px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1.5">
                    Unit Rate ({currencySymbol})
                  </label>
                  <input
                    type="number"
                    step="500"
                    min="0"
                    value={item.unitRate}
                    onChange={(e) =>
                      updateItem(item.id, { unitRate: Math.max(0, parseFloat(e.target.value) || 0) })
                    }
                    className="w-full min-h-[46px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 font-mono tabular-nums text-base text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
