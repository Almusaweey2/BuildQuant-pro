import React from 'react';
import { Plus, RotateCcw, SlidersHorizontal, Trash2, X } from 'lucide-react';
import type { ConcreteMixRatio, EngineeringStandards } from '../types/estimation';
import { getBlocksPerM2 } from '../utils/calculator';
import { DEFAULT_STANDARDS, uid } from '../utils/defaults';

interface StandardsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  standards: EngineeringStandards;
  onUpdateStandards: (updated: EngineeringStandards) => void;
}

export const StandardsDrawer: React.FC<StandardsDrawerProps> = ({
  isOpen,
  onClose,
  standards,
  onUpdateStandards,
}) => {
  if (!isOpen) return null;

  const updateNum = (field: keyof EngineeringStandards, val: number, min = 0) => {
    onUpdateStandards({
      ...standards,
      [field]: Number.isFinite(val) ? Math.max(min, val) : min,
    });
  };

  const updateMix = (id: string, patch: Partial<ConcreteMixRatio>) => {
    onUpdateStandards({
      ...standards,
      mixRatios: standards.mixRatios.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    });
  };

  const addMixRatio = () => {
    const created: ConcreteMixRatio = {
      id: uid('mix'),
      label: '1:2.5:5',
      cementPart: 1,
      sandPart: 2.5,
      granitePart: 5,
      description: 'Custom mix',
    };
    onUpdateStandards({
      ...standards,
      mixRatios: [...standards.mixRatios, created],
    });
  };

  const removeMixRatio = (id: string) => {
    if (standards.mixRatios.length <= 1) return;
    onUpdateStandards({
      ...standards,
      mixRatios: standards.mixRatios.filter((m) => m.id !== id),
    });
  };

  const bagsPerM3 =
    standards.cementBagWeightKg > 0
      ? standards.cementDensityKgPerM3 / standards.cementBagWeightKg
      : 28.8;
  const effectiveBlocksPerM2 = getBlocksPerM2(standards);

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-[2px] flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="standards-drawer-title"
    >
      <div className="bg-white dark:bg-slate-900 w-full max-w-2xl h-full flex flex-col border-l border-slate-200 dark:border-slate-800 overflow-hidden">
        {/* Drawer Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-900 dark:bg-slate-950 text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <SlidersHorizontal className="w-5 h-5 text-amber-400 shrink-0" />
            <div className="min-w-0">
              <h2 id="standards-drawer-title" className="font-display text-base sm:text-lg font-bold truncate">
                Engineering Standards &amp; Formulas
              </h2>
              <p className="text-xs text-slate-300 truncate">
                Customize bulking factors, mix ratios, block coverage, rebar lengths &amp; wastage
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-lg hover:bg-slate-800 flex items-center justify-center text-slate-300 hover:text-white cursor-pointer"
            aria-label="Close standards drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 bg-slate-50 dark:bg-slate-950">
          {/* 1. Concrete & Mortar Constants */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                Concrete &amp; Mortar Bulking Constants
              </h3>
              <span className="font-mono text-xs text-amber-700 dark:text-amber-400 font-semibold">
                {bagsPerM3.toFixed(1)} bags / m³
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-slate-600 dark:text-slate-300 block">
                  Concrete Dry Factor
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  max="2"
                  value={standards.concreteDryBulkingFactor}
                  onChange={(e) => updateNum('concreteDryBulkingFactor', parseFloat(e.target.value), 1)}
                  className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 font-mono tabular-nums text-sm text-slate-900 dark:text-slate-100"
                />
                <span className="text-[10px] text-slate-400 dark:text-slate-500 block">Default 1.54</span>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-slate-600 dark:text-slate-300 block">
                  Mortar Dry Factor
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  max="2"
                  value={standards.mortarDryBulkingFactor}
                  onChange={(e) => updateNum('mortarDryBulkingFactor', parseFloat(e.target.value), 1)}
                  className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 font-mono tabular-nums text-sm text-slate-900 dark:text-slate-100"
                />
                <span className="text-[10px] text-slate-400 dark:text-slate-500 block">Default 1.33</span>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-slate-600 dark:text-slate-300 block">
                  Cement Density (kg/m³)
                </label>
                <input
                  type="number"
                  step="10"
                  min="800"
                  max="2000"
                  value={standards.cementDensityKgPerM3}
                  onChange={(e) => updateNum('cementDensityKgPerM3', parseFloat(e.target.value), 800)}
                  className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 font-mono tabular-nums text-sm text-slate-900 dark:text-slate-100"
                />
                <span className="text-[10px] text-slate-400 dark:text-slate-500 block">Standard 1440 kg/m³</span>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-slate-600 dark:text-slate-300 block">
                  Bag Weight (kg)
                </label>
                <input
                  type="number"
                  step="5"
                  min="10"
                  max="100"
                  value={standards.cementBagWeightKg}
                  onChange={(e) => updateNum('cementBagWeightKg', parseFloat(e.target.value), 10)}
                  className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 font-mono tabular-nums text-sm text-slate-900 dark:text-slate-100"
                />
                <span className="text-[10px] text-slate-400 dark:text-slate-500 block">Standard 50kg</span>
              </div>
            </div>

            {/* Editable Mix Ratios */}
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Concrete Mix Ratios (Cement : Sand : Granite)
                </span>
                <button
                  type="button"
                  onClick={addMixRatio}
                  className="inline-flex items-center gap-1 min-h-[34px] px-2.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Mix</span>
                </button>
              </div>

              <div className="space-y-2">
                {standards.mixRatios.map((mix) => (
                  <div
                    key={mix.id}
                    className="grid grid-cols-12 gap-2 items-center bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg p-2"
                  >
                    <input
                      type="text"
                      value={mix.label}
                      onChange={(e) => updateMix(mix.id, { label: e.target.value })}
                      aria-label="Mix ratio label"
                      className="col-span-3 min-h-[36px] rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 font-mono text-xs font-semibold text-slate-900 dark:text-slate-100"
                    />
                    <div className="col-span-2">
                      <input
                        type="number"
                        step="0.5"
                        min="0.5"
                        value={mix.cementPart}
                        onChange={(e) =>
                          updateMix(mix.id, { cementPart: Math.max(0.5, parseFloat(e.target.value) || 1) })
                        }
                        aria-label="Cement parts"
                        className="w-full min-h-[36px] rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 font-mono tabular-nums text-xs text-center text-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <div className="col-span-2">
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        value={mix.sandPart}
                        onChange={(e) =>
                          updateMix(mix.id, { sandPart: Math.max(0, parseFloat(e.target.value) || 0) })
                        }
                        aria-label="Sand parts"
                        className="w-full min-h-[36px] rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 font-mono tabular-nums text-xs text-center text-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <div className="col-span-2">
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        value={mix.granitePart}
                        onChange={(e) =>
                          updateMix(mix.id, { granitePart: Math.max(0, parseFloat(e.target.value) || 0) })
                        }
                        aria-label="Granite parts"
                        className="w-full min-h-[36px] rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 font-mono tabular-nums text-xs text-center text-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <div className="col-span-3 flex items-center justify-end gap-1">
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate hidden sm:inline">
                        C:S:G
                      </span>
                      <button
                        type="button"
                        disabled={standards.mixRatios.length <= 1}
                        onClick={() => removeMixRatio(mix.id)}
                        className="min-h-[34px] min-w-[34px] rounded border border-red-200 dark:border-rose-900/70 bg-white dark:bg-slate-900 hover:bg-red-50 dark:hover:bg-rose-950/60 disabled:opacity-40 text-red-600 dark:text-rose-400 flex items-center justify-center cursor-pointer"
                        aria-label="Delete mix ratio"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* 2. Masonry & Blockwork */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                Block Sizes, Coverage &amp; Mortar Ratios
              </h3>
              <span className="font-mono text-xs text-amber-700 dark:text-amber-400 font-semibold">
                {effectiveBlocksPerM2.toFixed(2)} blocks / m²
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-slate-600 dark:text-slate-300 block">
                  Block Length (mm)
                </label>
                <input
                  type="number"
                  step="5"
                  min="150"
                  value={standards.blockLengthMm}
                  onChange={(e) => updateNum('blockLengthMm', parseFloat(e.target.value), 150)}
                  className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 font-mono tabular-nums text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-slate-600 dark:text-slate-300 block">
                  Block Height (mm)
                </label>
                <input
                  type="number"
                  step="5"
                  min="75"
                  value={standards.blockHeightMm}
                  onChange={(e) => updateNum('blockHeightMm', parseFloat(e.target.value), 75)}
                  className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 font-mono tabular-nums text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-slate-600 dark:text-slate-300 block">
                  Mortar Joint (mm)
                </label>
                <input
                  type="number"
                  step="1"
                  min="5"
                  max="30"
                  value={standards.mortarJointMm}
                  onChange={(e) => updateNum('mortarJointMm', parseFloat(e.target.value), 5)}
                  className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 font-mono tabular-nums text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-slate-600 dark:text-slate-300 block">
                  Manual Blocks / m²
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="1"
                  disabled={standards.autoCalcBlocksPerM2}
                  value={standards.customBlocksPerM2}
                  onChange={(e) => updateNum('customBlocksPerM2', parseFloat(e.target.value), 1)}
                  className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 font-mono tabular-nums text-sm text-slate-900 dark:text-slate-100 disabled:bg-slate-100 dark:disabled:bg-slate-800/60 disabled:text-slate-400 dark:disabled:text-slate-500"
                />
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={standards.autoCalcBlocksPerM2}
                onChange={(e) =>
                  onUpdateStandards({ ...standards, autoCalcBlocksPerM2: e.target.checked })
                }
                className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 accent-amber-600 text-amber-600"
              />
              <span>
                Auto-compute blocks/m² from block dimensions + {standards.mortarJointMm}mm mortar joint
              </span>
            </label>

            <div className="grid grid-cols-3 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-slate-600 dark:text-slate-300 block">
                  9&quot; Blocks / Bag
                </label>
                <input
                  type="number"
                  min="15"
                  max="120"
                  value={standards.blocksPerBag9Inch}
                  onChange={(e) => updateNum('blocksPerBag9Inch', parseFloat(e.target.value), 15)}
                  className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 font-mono tabular-nums text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-slate-600 dark:text-slate-300 block">
                  6&quot; Blocks / Bag
                </label>
                <input
                  type="number"
                  min="15"
                  max="140"
                  value={standards.blocksPerBag6Inch}
                  onChange={(e) => updateNum('blocksPerBag6Inch', parseFloat(e.target.value), 15)}
                  className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 font-mono tabular-nums text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-slate-600 dark:text-slate-300 block">
                  5&quot; Blocks / Bag
                </label>
                <input
                  type="number"
                  min="15"
                  max="160"
                  value={standards.blocksPerBag5Inch}
                  onChange={(e) => updateNum('blocksPerBag5Inch', parseFloat(e.target.value), 15)}
                  className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 font-mono tabular-nums text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
          </section>

          {/* 3. Reinforcement Standards */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
              Reinforcement Bar Lengths &amp; Laps
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-slate-600 dark:text-slate-300 block">
                  Standard Bar Length (m)
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    step="0.5"
                    min="3"
                    max="24"
                    value={standards.rebarStandardLengthM}
                    onChange={(e) => updateNum('rebarStandardLengthM', parseFloat(e.target.value), 3)}
                    className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 font-mono tabular-nums text-sm text-slate-900 dark:text-slate-100"
                  />
                  {[9, 12].map((len) => (
                    <button
                      key={len}
                      type="button"
                      onClick={() => updateNum('rebarStandardLengthM', len, 3)}
                      className={`min-h-[40px] px-2.5 rounded-lg border font-mono text-xs font-semibold cursor-pointer ${
                        standards.rebarStandardLengthM === len
                          ? 'border-slate-900 dark:border-amber-500 bg-slate-900 dark:bg-amber-600 text-white'
                          : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {len}m
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-slate-600 dark:text-slate-300 block">
                  Lap &amp; Hook Allowance (%)
                </label>
                <input
                  type="number"
                  step="1"
                  min="0"
                  max="25"
                  value={standards.rebarLapHookPercent}
                  onChange={(e) => updateNum('rebarLapHookPercent', parseFloat(e.target.value), 0)}
                  className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 font-mono tabular-nums text-sm text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-slate-600 dark:text-slate-300 block">
                  Binding Wire (kg / bar)
                </label>
                <input
                  type="number"
                  step="0.05"
                  min="0.1"
                  max="2"
                  value={standards.bindingWireKgPerBar}
                  onChange={(e) => updateNum('bindingWireKgPerBar', parseFloat(e.target.value), 0.1)}
                  className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 font-mono tabular-nums text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
          </section>

          {/* 4. Per-Category Wastage % */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
              Category Wastage Allowances (%)
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { key: 'wastageConcretePct' as const, label: 'Concrete / Sand' },
                { key: 'wastageBlocksPct' as const, label: 'Blocks & Mortar' },
                { key: 'wastageRebarPct' as const, label: 'Rebar & Wire' },
                { key: 'wastageTimberFormworkPct' as const, label: 'Timber & Formwork' },
                { key: 'wastageRoofingPct' as const, label: 'Roofing Sheets' },
                { key: 'wastageTilingPct' as const, label: 'Tiles & Screed' },
                { key: 'wastagePaintCeilingPct' as const, label: 'Paint & Ceiling' },
              ].map((item) => (
                <div key={item.key} className="space-y-1">
                  <label className="text-[11px] font-medium text-slate-600 dark:text-slate-300 block">
                    {item.label}
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      max="30"
                      value={standards[item.key]}
                      onChange={(e) => updateNum(item.key, parseFloat(e.target.value), 0)}
                      className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 pl-2.5 pr-7 font-mono tabular-nums text-sm text-slate-900 dark:text-slate-100"
                    />
                    <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-400 dark:text-slate-500">
                      %
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onUpdateStandards({ ...DEFAULT_STANDARDS })}
            className="inline-flex items-center gap-1.5 min-h-[42px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Standards</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-5 rounded-lg bg-slate-900 dark:bg-amber-600 hover:bg-slate-800 dark:hover:bg-amber-500 text-xs sm:text-sm font-semibold text-white cursor-pointer"
          >
            Save &amp; Apply
          </button>
        </div>
      </div>
    </div>
  );
};
