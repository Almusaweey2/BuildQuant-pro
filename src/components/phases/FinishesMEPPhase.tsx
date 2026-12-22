import React from 'react';
import {
  BookOpen,
  Copy,
  DoorClosed,
  Droplets,
  Grid,
  Layers,
  PaintBucket,
  Plus,
  ScanLine,
  Sparkles,
  Trash2,
  Zap,
} from 'lucide-react';
import type {
  CeilingFrameType,
  CeilingType,
  CeilingZoneRow,
  EngineeringStandards,
  FinishOpeningPresetKey,
  FinishOpeningRow,
  FinishesMEPInputs,
  LineItemOverride,
  MEPCategory,
  MEPPresetKey,
  MEPSystemRow,
  PaintAutoPullSource,
  PaintCategoryType,
  PaintingZoneRow,
  PhaseEstimate,
  PlasterSurfaceKind,
  PlasterZoneRow,
  PriceBook,
  TilingZoneKind,
  TilingZoneRow,
  UnitSystem,
} from '../../types/estimation';
import {
  calculatePaintZoneContainers,
  resolveMEPPresetRate,
  resolveOpeningPresetRate,
} from '../../utils/calculator';
import {
  createCeilingZone,
  createFinishOpening,
  createMEPItem,
  createPaintingZone,
  createPlasterZone,
  createTilingZone,
  uid,
} from '../../utils/defaults';
import { areaUnitLabel, formatCurrency, m2ToDisplay } from '../../utils/units';
import { DimensionInput } from '../DimensionInput';
import { MiscItemsSection } from '../MiscItemsSection';
import { PageHeader } from '../PageHeader';
import { PhaseSummaryCard } from '../PhaseSummaryCard';

interface FinishesMEPPhaseProps {
  stepNum?: string;
  finishes: FinishesMEPInputs;
  standards: EngineeringStandards;
  priceBook: PriceBook;
  plasterInfo: {
    internalWallM2: number;
    externalWallM2: number;
    wallPlasterM2: number;
    soffitM2: number;
    totalPlasterM2: number;
  };
  paintAreas: {
    internalWallsM2: number;
    externalWallsM2: number;
    ceilingM2: number;
    allWallsCeilingM2: number;
  };
  structuralCostForMEP: number;
  unitSystem: UnitSystem;
  currencySymbol: string;
  estimate: PhaseEstimate;
  onChange: (updated: FinishesMEPInputs) => void;
  onOverrideItem: (itemId: string, override: LineItemOverride | null) => void;
  onOpenPriceBook: () => void;
  onOpenPlanReader?: () => void;
}

const MEP_CATEGORY_LABELS: Record<MEPCategory, string> = {
  conduit: 'Conduit',
  cables: 'Cables',
  db_power: 'DB & Power',
  fittings: 'Fittings',
  water_supply: 'Water Supply',
  drainage: 'Drainage',
  sanitary: 'Sanitary Wares',
  septic: 'Septic / Soakaway',
  allowance: '% Allowance',
};

const ELECTRICAL_CATEGORIES = new Set<MEPCategory>([
  'conduit',
  'cables',
  'db_power',
  'fittings',
]);

function isElectricalItem(item: MEPSystemRow): boolean {
  const cat = item.mepCategory || 'fittings';
  if (ELECTRICAL_CATEGORIES.has(cat)) return true;
  if (cat === 'allowance') return /elect|power|lighting|wiring/i.test(item.label);
  return false;
}

export const FinishesMEPPhase: React.FC<FinishesMEPPhaseProps> = ({
  stepNum = '08',
  finishes,
  standards,
  priceBook,
  plasterInfo,
  paintAreas,
  structuralCostForMEP,
  unitSystem,
  currencySymbol,
  estimate,
  onChange,
  onOverrideItem,
  onOpenPriceBook,
  onOpenPlanReader,
}) => {
  const updateTilingTileDims = (
    tz: TilingZoneRow,
    patch: Partial<Pick<TilingZoneRow, 'tileWidthMm' | 'tileLengthMm' | 'piecesPerCarton'>>
  ) => {
    const w = patch.tileWidthMm ?? tz.tileWidthMm ?? 600;
    const l = patch.tileLengthMm ?? tz.tileLengthMm ?? 600;
    const pcs = patch.piecesPerCarton ?? tz.piecesPerCarton ?? 4;
    const cov = Number(
      ((Math.max(50, w) / 1000) * (Math.max(50, l) / 1000) * Math.max(1, pcs)).toFixed(2)
    );
    onChange({
      ...finishes,
      tilingZones: finishes.tilingZones.map((z) =>
        z.id === tz.id ? { ...z, ...patch, cartonCoverageM2: cov } : z
      ),
    });
  };

  const electricalItems = finishes.mepItems.filter(isElectricalItem);
  const plumbingItems = finishes.mepItems.filter((item) => !isElectricalItem(item));
  const isEmptyFinishes =
    finishes.plasterZones.length === 0 &&
    finishes.tilingZones.length === 0 &&
    finishes.ceilingZones.length === 0 &&
    finishes.openingItems.length === 0 &&
    finishes.paintingZones.length === 0 &&
    finishes.mepItems.length === 0 &&
    finishes.miscItems.length === 0;

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const renderMEPRowCard = (mep: MEPSystemRow) => {
    const effRate = resolveMEPPresetRate(mep.presetKey, mep.customUnitRate, priceBook);
    const rowTotal =
      mep.mode === 'percentage'
        ? structuralCostForMEP * (mep.percentOfStructural / 100)
        : mep.quantity * effRate;

    return (
      <div
        key={mep.id}
        className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/40 p-4 sm:p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <input
            type="text"
            value={mep.label}
            onChange={(e) =>
              onChange({
                ...finishes,
                mepItems: finishes.mepItems.map((r) =>
                  r.id === mep.id ? { ...r, label: e.target.value } : r
                ),
              })
            }
            className="flex-1 min-w-[200px] min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100"
          />
          <div className="flex items-center gap-2">
            <span className="font-mono text-sm font-bold text-slate-900 dark:text-amber-400 tabular-nums px-2">
              {formatCurrency(rowTotal, currencySymbol)}
            </span>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...finishes,
                  mepItems: [
                    ...finishes.mepItems,
                    { ...mep, id: uid('mep'), label: `${mep.label} (Copy)` },
                  ],
                })
              }
              className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
              title="Duplicate item"
            >
              <Copy className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...finishes,
                  mepItems: finishes.mepItems.filter((r) => r.id !== mep.id),
                })
              }
              className="min-h-[44px] min-w-[44px] rounded-xl border border-red-200 dark:border-rose-900/70 bg-white dark:bg-slate-900 hover:bg-red-50 dark:hover:bg-rose-950/60 text-red-600 dark:text-rose-400 flex items-center justify-center cursor-pointer"
              title="Delete item"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
              Category
            </label>
            <select
              value={mep.mepCategory || 'fittings'}
              onChange={(e) =>
                onChange({
                  ...finishes,
                  mepItems: finishes.mepItems.map((r) =>
                    r.id === mep.id
                      ? { ...r, mepCategory: e.target.value as MEPCategory }
                      : r
                  ),
                })
              }
              className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100"
            >
              {(Object.keys(MEP_CATEGORY_LABELS) as MEPCategory[]).map((c) => (
                <option key={c} value={c}>
                  {MEP_CATEGORY_LABELS[c]}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
              Calc Mode
            </label>
            <select
              value={mep.mode}
              onChange={(e) =>
                onChange({
                  ...finishes,
                  mepItems: finishes.mepItems.map((r) =>
                    r.id === mep.id
                      ? { ...r, mode: e.target.value as 'percentage' | 'itemized' }
                      : r
                  ),
                })
              }
              className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="itemized">Itemized Qty × Rate</option>
              <option value="percentage">% of Structure</option>
            </select>
          </div>

          {mep.mode === 'percentage' ? (
            <div className="sm:col-span-2 lg:col-span-3 space-y-1.5">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
                % of Structural Cost ({formatCurrency(structuralCostForMEP, currencySymbol)})
              </label>
              <input
                type="number"
                min="0"
                step="0.5"
                value={mep.percentOfStructural}
                onChange={(e) =>
                  onChange({
                    ...finishes,
                    mepItems: finishes.mepItems.map((r) =>
                      r.id === mep.id
                        ? {
                            ...r,
                            percentOfStructural: Math.max(
                              0,
                              parseFloat(e.target.value) || 0
                            ),
                          }
                        : r
                    ),
                  })
                }
                className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 font-mono tabular-nums text-base text-slate-900 dark:text-slate-100"
              />
            </div>
          ) : (
            <>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
                  Rate Source
                </label>
                <select
                  value={mep.presetKey}
                  onChange={(e) =>
                    onChange({
                      ...finishes,
                      mepItems: finishes.mepItems.map((r) =>
                        r.id === mep.id
                          ? { ...r, presetKey: e.target.value as MEPPresetKey }
                          : r
                      ),
                    })
                  }
                  className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100"
                >
                  <option value="conduit_pack">Conduit Pack</option>
                  <option value="cable_1_5mm">1.5mm² Cable</option>
                  <option value="cable_2_5mm">2.5mm² Cable</option>
                  <option value="cable_4mm">4.0mm² Cable</option>
                  <option value="cable_16mm">16mm² Cable</option>
                  <option value="db_board">DB Board</option>
                  <option value="light_point">Light Point</option>
                  <option value="socket_point">Socket Point</option>
                  <option value="pipe_run">Water Pipe (/m)</option>
                  <option value="drainage_pipe">Drainage Pipe</option>
                  <option value="wc">WC Unit</option>
                  <option value="washbasin">Washbasin</option>
                  <option value="shower_mixer">Shower Set</option>
                  <option value="water_heater">Water Heater</option>
                  <option value="septic_soakaway">Septic / Soakaway</option>
                  <option value="custom">Custom Rate</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
                  Qty ({mep.unit})
                </label>
                <input
                  type="number"
                  min="0"
                  value={mep.quantity}
                  onChange={(e) =>
                    onChange({
                      ...finishes,
                      mepItems: finishes.mepItems.map((r) =>
                        r.id === mep.id
                          ? { ...r, quantity: Math.max(0, parseFloat(e.target.value) || 0) }
                          : r
                      ),
                    })
                  }
                  className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 font-mono tabular-nums text-base text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
                  Rate ({currencySymbol})
                </label>
                <input
                  type="number"
                  step="500"
                  disabled={mep.presetKey !== 'custom'}
                  value={effRate}
                  onChange={(e) =>
                    onChange({
                      ...finishes,
                      mepItems: finishes.mepItems.map((r) =>
                        r.id === mep.id
                          ? {
                              ...r,
                              customUnitRate: Math.max(0, parseFloat(e.target.value) || 0),
                            }
                          : r
                      ),
                    })
                  }
                  className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 font-mono tabular-nums text-base text-slate-900 dark:text-slate-100 disabled:bg-slate-100 dark:disabled:bg-slate-800/80 disabled:text-slate-500 dark:disabled:text-slate-400"
                />
              </div>
            </>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-8">
      <PageHeader
        stepNum={stepNum}
        kicker="Architectural Finishes & Services"
        title="Finishes, Joinery & MEP"
        description="Dedicated open workspace for plastering, floor/wall tiling & screeding, ceiling systems, doors & metalwork, multi-coat painting, electrical wiring, and plumbing systems."
        metricLabel="Finishes & MEP Total"
        metricValue={formatCurrency(estimate.phaseTotal, currencySymbol)}
        actions={
          <button
            type="button"
            onClick={onOpenPriceBook}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-sm font-semibold text-slate-800 dark:text-slate-100 cursor-pointer transition-colors"
          >
            <BookOpen className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <span>Open Price Book</span>
          </button>
        }
      />

      {isEmptyFinishes && (
        <section className="bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
              Finishes &amp; MEP Stage Is Currently {formatCurrency(0, currencySymbol)}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              No plastering, tiling, ceiling, joinery, painting, or MEP schedules have been added yet. Add zones in any section below or import rooms and schedules from your design set.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...finishes,
                  plasterZones: [
                    ...finishes.plasterZones,
                    createPlasterZone('Internal Walls', 'internal_wall'),
                  ],
                })
              }
              className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Plaster Zone</span>
            </button>
            {onOpenPlanReader && (
              <button
                type="button"
                onClick={onOpenPlanReader}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-sm font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
              >
                <ScanLine className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>Scan Design Set</span>
              </button>
            )}
          </div>
        </section>
      )}

      {/* Quick Section Jump Bar */}
      <nav
        aria-label="Finishes & MEP sections"
        className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
      >
        {[
          { id: 'sec-plaster', label: `1. Plastering (${finishes.plasterZones.length})` },
          { id: 'sec-tiling', label: `2. Tiling (${finishes.tilingZones.length})` },
          { id: 'sec-ceiling', label: `3. Ceiling (${finishes.ceilingZones.length})` },
          { id: 'sec-openings', label: `4. Doors & Windows (${finishes.openingItems.length})` },
          { id: 'sec-painting', label: `5. Painting (${finishes.paintingZones.length})` },
          { id: 'sec-electrical', label: `6. Electrical (${electricalItems.length})` },
          { id: 'sec-plumbing', label: `7. Plumbing (${plumbingItems.length})` },
        ].map((link) => (
          <button
            key={link.id}
            type="button"
            onClick={() => scrollToSection(link.id)}
            className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            {link.label}
          </button>
        ))}
      </nav>

      {/* Section 1: Plastering & Rendering */}
      <section
        id="sec-plaster"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-7 space-y-5 scroll-mt-24"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-start gap-3">
            <Layers className="w-5 h-5 text-amber-600 dark:text-amber-400 mt-1 shrink-0" />
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
                1. Plastering &amp; External Rendering
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                {finishes.plasterZones.length} active zone(s) ·{' '}
                {m2ToDisplay(plasterInfo.totalPlasterM2, unitSystem, 0)}{' '}
                {areaUnitLabel(unitSystem)} total area
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {(
              [
                { kind: 'internal_wall', label: 'Internal Walls' },
                { kind: 'external_wall', label: 'External Render' },
                { kind: 'soffit', label: 'Slab Soffits' },
                { kind: 'custom', label: 'Custom Area' },
              ] as { kind: PlasterSurfaceKind; label: string }[]
            ).map((b) => (
              <button
                key={b.kind}
                type="button"
                onClick={() =>
                  onChange({
                    ...finishes,
                    plasterZones: [
                      ...finishes.plasterZones,
                      createPlasterZone(b.label, b.kind),
                    ],
                  })
                }
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs sm:text-sm text-slate-700 dark:text-slate-200 font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{b.label}</span>
              </button>
            ))}
          </div>
        </div>

        {finishes.plasterZones.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-sm text-slate-500 dark:text-slate-400">
            No plastering or rendering zones added yet. Choose Internal Walls, External Render, Slab Soffits, or Custom Area above.
          </div>
        ) : (
        <div className="space-y-4">
          {finishes.plasterZones.map((zone: PlasterZoneRow) => {
            const pulledArea =
              zone.surfaceKind === 'internal_wall'
                ? plasterInfo.internalWallM2
                : zone.surfaceKind === 'external_wall'
                ? plasterInfo.externalWallM2
                : zone.surfaceKind === 'soffit'
                ? plasterInfo.soffitM2
                : plasterInfo.wallPlasterM2 + (zone.includeSoffits ? plasterInfo.soffitM2 : 0);

            return (
              <div
                key={zone.id}
                className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/40 p-4 sm:p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 flex-1 min-w-[220px]">
                    <select
                      value={zone.surfaceKind || 'custom'}
                      onChange={(e) =>
                        onChange({
                          ...finishes,
                          plasterZones: finishes.plasterZones.map((z) =>
                            z.id === zone.id
                              ? {
                                  ...z,
                                  surfaceKind: e.target.value as PlasterSurfaceKind,
                                  autoPullFromWalls: e.target.value !== 'custom',
                                }
                              : z
                          ),
                        })
                      }
                      className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-semibold text-slate-800 dark:text-slate-100"
                    >
                      <option value="internal_wall">Internal Walls</option>
                      <option value="external_wall">External Render</option>
                      <option value="soffit">Soffits / Ceilings</option>
                      <option value="custom">Custom / Combined</option>
                    </select>
                    <input
                      type="text"
                      value={zone.label}
                      onChange={(e) =>
                        onChange({
                          ...finishes,
                          plasterZones: finishes.plasterZones.map((z) =>
                            z.id === zone.id ? { ...z, label: e.target.value } : z
                          ),
                        })
                      }
                      className="flex-1 min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...finishes,
                          plasterZones: [
                            ...finishes.plasterZones,
                            { ...zone, id: uid('plz'), label: `${zone.label} (Copy)` },
                          ],
                        })
                      }
                      className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...finishes,
                          plasterZones: finishes.plasterZones.filter((z) => z.id !== zone.id),
                        })
                      }
                      className="min-h-[44px] min-w-[44px] rounded-xl border border-red-200 dark:border-rose-900/70 bg-white dark:bg-slate-900 hover:bg-red-50 dark:hover:bg-rose-950/60 text-red-600 dark:text-rose-400 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <label className="inline-flex items-center gap-2.5 min-h-[36px] text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={zone.autoPullFromWalls}
                    onChange={(e) =>
                      onChange({
                        ...finishes,
                        plasterZones: finishes.plasterZones.map((z) =>
                          z.id === zone.id ? { ...z, autoPullFromWalls: e.target.checked } : z
                        ),
                      })
                    }
                    className="w-4 h-4 rounded border-slate-300 text-amber-600"
                  />
                  <span>
                    Auto-pull area from Walls/Slabs ({m2ToDisplay(pulledArea, unitSystem, 0)}{' '}
                    {areaUnitLabel(unitSystem)})
                  </span>
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <DimensionInput
                    id={`plz-area-${zone.id}`}
                    label={zone.autoPullFromWalls ? 'Extra Area (+)' : 'Plaster Area'}
                    value={zone.customAreaM2}
                    onChange={(v) =>
                      onChange({
                        ...finishes,
                        plasterZones: finishes.plasterZones.map((z) =>
                          z.id === zone.id ? { ...z, customAreaM2: v } : z
                        ),
                      })
                    }
                    dimensionType="area"
                    unitSystem={unitSystem}
                    step={5}
                  />
                  <DimensionInput
                    id={`plz-thk-${zone.id}`}
                    label="Thickness (12–20mm)"
                    value={zone.thicknessMm}
                    onChange={(v) =>
                      onChange({
                        ...finishes,
                        plasterZones: finishes.plasterZones.map((z) =>
                          z.id === zone.id ? { ...z, thicknessMm: Math.max(5, v) } : z
                        ),
                      })
                    }
                    dimensionType="count"
                    customUnit="mm"
                    unitSystem={unitSystem}
                    step={1}
                    decimals={0}
                  />
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
                      Mortar Mix
                    </label>
                    <select
                      value={zone.sandRatio}
                      onChange={(e) =>
                        onChange({
                          ...finishes,
                          plasterZones: finishes.plasterZones.map((z) =>
                            z.id === zone.id
                              ? { ...z, sandRatio: parseInt(e.target.value, 10) || 5 }
                              : z
                          ),
                        })
                      }
                      className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100"
                    >
                      <option value={4}>1:4 (Rich External / Wet)</option>
                      <option value={5}>1:5 (Standard Plaster)</option>
                      <option value={6}>1:6 (Lean Render)</option>
                    </select>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        )}
      </section>

      {/* Section 2: Floor & Wall Tiling & Screeding */}
      <section
        id="sec-tiling"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-7 space-y-5 scroll-mt-24"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-start gap-3">
            <Grid className="w-5 h-5 text-amber-600 dark:text-amber-400 mt-1 shrink-0" />
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
                2. Floor &amp; Wall Tiling &amp; Screeding
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                {finishes.tilingZones.length} tiling zone(s) ·{' '}
                {m2ToDisplay(
                  finishes.tilingZones.reduce((s, t) => s + t.areaM2, 0),
                  unitSystem,
                  0
                )}{' '}
                {areaUnitLabel(unitSystem)} total area
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {(
              [
                { kind: 'floor', label: 'Floor Tiles' },
                { kind: 'wall', label: 'Wall Tiles' },
                { kind: 'skirting', label: 'Skirting' },
                { kind: 'granite_step', label: 'Granite Steps' },
              ] as { kind: TilingZoneKind; label: string }[]
            ).map((b) => (
              <button
                key={b.kind}
                type="button"
                onClick={() =>
                  onChange({
                    ...finishes,
                    tilingZones: [
                      ...finishes.tilingZones,
                      createTilingZone(b.label, b.kind),
                    ],
                  })
                }
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs sm:text-sm text-slate-700 dark:text-slate-200 font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{b.label}</span>
              </button>
            ))}
          </div>
        </div>

        {finishes.tilingZones.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-sm text-slate-500 dark:text-slate-400">
            No tiling or screeding zones scheduled yet. Add Floor Tiles, Wall Tiles, Skirting, or Granite Steps above.
          </div>
        ) : (
        <div className="space-y-4">
          {finishes.tilingZones.map((tz: TilingZoneRow) => (
            <div
              key={tz.id}
              className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/40 p-4 sm:p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 flex-1 min-w-[220px]">
                  <select
                    value={tz.kind}
                    onChange={(e) =>
                      onChange({
                        ...finishes,
                        tilingZones: finishes.tilingZones.map((z) =>
                          z.id === tz.id
                            ? { ...z, kind: e.target.value as TilingZoneKind }
                            : z
                        ),
                      })
                    }
                    className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-semibold text-slate-900 dark:text-slate-100"
                  >
                    <option value="floor">Floor Tile</option>
                    <option value="wall">Wall Tile</option>
                    <option value="skirting">Skirting</option>
                    <option value="granite_step">Granite Step</option>
                  </select>
                  <input
                    type="text"
                    value={tz.label}
                    onChange={(e) =>
                      onChange({
                        ...finishes,
                        tilingZones: finishes.tilingZones.map((z) =>
                          z.id === tz.id ? { ...z, label: e.target.value } : z
                        ),
                      })
                    }
                    className="flex-1 min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div className="flex items-center gap-2">
                  {tz.fromPlanReader && (
                    <span className="font-mono text-xs font-semibold text-sky-700 dark:text-sky-300 whitespace-nowrap">
                      · From Plan
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...finishes,
                        tilingZones: [
                          ...finishes.tilingZones,
                          { ...tz, id: uid('til'), label: `${tz.label} (Copy)` },
                        ],
                      })
                    }
                    className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...finishes,
                        tilingZones: finishes.tilingZones.filter((z) => z.id !== tz.id),
                      })
                    }
                    className="min-h-[44px] min-w-[44px] rounded-xl border border-red-200 dark:border-rose-900/70 bg-white dark:bg-slate-900 hover:bg-red-50 dark:hover:bg-rose-950/60 text-red-600 dark:text-rose-400 flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <DimensionInput
                  id={`til-area-${tz.id}`}
                  label="Tile Area"
                  value={tz.areaM2}
                  onChange={(v) =>
                    onChange({
                      ...finishes,
                      tilingZones: finishes.tilingZones.map((z) =>
                        z.id === tz.id ? { ...z, areaM2: v } : z
                      ),
                    })
                  }
                  dimensionType="area"
                  unitSystem={unitSystem}
                  step={5}
                />
                <DimensionInput
                  id={`til-tw-${tz.id}`}
                  label="Tile W (mm)"
                  value={tz.tileWidthMm}
                  onChange={(v) => updateTilingTileDims(tz, { tileWidthMm: Math.max(50, v) })}
                  dimensionType="count"
                  customUnit="mm"
                  unitSystem={unitSystem}
                  step={50}
                  decimals={0}
                />
                <DimensionInput
                  id={`til-tl-${tz.id}`}
                  label="Tile L (mm)"
                  value={tz.tileLengthMm}
                  onChange={(v) => updateTilingTileDims(tz, { tileLengthMm: Math.max(50, v) })}
                  dimensionType="count"
                  customUnit="mm"
                  unitSystem={unitSystem}
                  step={50}
                  decimals={0}
                />
                <DimensionInput
                  id={`til-pcs-${tz.id}`}
                  label={`Pcs/Ctn (${tz.cartonCoverageM2.toFixed(2)}m²)`}
                  value={tz.piecesPerCarton}
                  onChange={(v) =>
                    updateTilingTileDims(tz, { piecesPerCarton: Math.max(1, Math.round(v)) })
                  }
                  dimensionType="count"
                  customUnit="pcs"
                  unitSystem={unitSystem}
                  step={1}
                  decimals={0}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                {tz.kind === 'floor' && (
                  <div className="w-48">
                    <DimensionInput
                      id={`til-scr-${tz.id}`}
                      label="Screed Thickness"
                      value={tz.screedThicknessMm}
                      onChange={(v) =>
                        onChange({
                          ...finishes,
                          tilingZones: finishes.tilingZones.map((z) =>
                            z.id === tz.id
                              ? { ...z, screedThicknessMm: Math.max(0, v) }
                              : z
                          ),
                        })
                      }
                      dimensionType="count"
                      customUnit="mm"
                      unitSystem={unitSystem}
                      step={5}
                      decimals={0}
                    />
                  </div>
                )}
                <label className="inline-flex items-center gap-2.5 min-h-[36px] text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer ml-auto">
                  <input
                    type="checkbox"
                    checked={tz.includeGrout !== false}
                    onChange={(e) =>
                      onChange({
                        ...finishes,
                        tilingZones: finishes.tilingZones.map((z) =>
                          z.id === tz.id ? { ...z, includeGrout: e.target.checked } : z
                        ),
                      })
                    }
                    className="w-4 h-4 rounded border-slate-300 text-amber-600"
                  />
                  <span>Include White Cement / Tile Grout</span>
                </label>
              </div>
            </div>
          ))}
        </div>
        )}
      </section>

      {/* Section 3: Ceiling System */}
      <section
        id="sec-ceiling"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-7 space-y-5 scroll-mt-24"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-start gap-3">
            <Sparkles className="w-5 h-5 text-amber-600 dark:text-amber-400 mt-1 shrink-0" />
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
                3. Ceiling System (POP, PVC Strips &amp; Gypsum)
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                {finishes.ceilingZones.length} ceiling zone(s) ·{' '}
                {m2ToDisplay(
                  finishes.ceilingZones.reduce((s, c) => s + c.areaM2, 0),
                  unitSystem,
                  0
                )}{' '}
                {areaUnitLabel(unitSystem)} total
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {(
              [
                { type: 'pop', label: 'Cast POP' },
                { type: 'pvc_strips', label: 'PVC Strips' },
                { type: 'gypsum_acoustic', label: 'Gypsum / Acoustic' },
              ] as { type: CeilingType; label: string }[]
            ).map((b) => (
              <button
                key={b.type}
                type="button"
                onClick={() =>
                  onChange({
                    ...finishes,
                    ceilingZones: [
                      ...finishes.ceilingZones,
                      createCeilingZone(`${b.label} Zone`, b.type),
                    ],
                  })
                }
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs sm:text-sm text-slate-700 dark:text-slate-200 font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{b.label}</span>
              </button>
            ))}
          </div>
        </div>

        {finishes.ceilingZones.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-sm text-slate-500 dark:text-slate-400">
            No ceiling zones added yet. Select Cast POP, PVC Strips, or Gypsum / Acoustic above.
          </div>
        ) : (
        <div className="space-y-4">
          {finishes.ceilingZones.map((cz: CeilingZoneRow) => (
            <div
              key={cz.id}
              className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/40 p-4 sm:p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <input
                  type="text"
                  value={cz.label}
                  onChange={(e) =>
                    onChange({
                      ...finishes,
                      ceilingZones: finishes.ceilingZones.map((z) =>
                        z.id === cz.id ? { ...z, label: e.target.value } : z
                      ),
                    })
                  }
                  className="flex-1 min-w-[200px] min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100"
                />
                <div className="flex items-center gap-2">
                  {cz.fromPlanReader && (
                    <span className="font-mono text-xs font-semibold text-sky-700 dark:text-sky-300 whitespace-nowrap">
                      · From Plan
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...finishes,
                        ceilingZones: [
                          ...finishes.ceilingZones,
                          { ...cz, id: uid('ceil'), label: `${cz.label} (Copy)` },
                        ],
                      })
                    }
                    className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...finishes,
                        ceilingZones: finishes.ceilingZones.filter((z) => z.id !== cz.id),
                      })
                    }
                    className="min-h-[44px] min-w-[44px] rounded-xl border border-red-200 dark:border-rose-900/70 bg-white dark:bg-slate-900 hover:bg-red-50 dark:hover:bg-rose-950/60 text-red-600 dark:text-rose-400 flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
                    Ceiling System
                  </label>
                  <select
                    value={cz.ceilingType}
                    onChange={(e) =>
                      onChange({
                        ...finishes,
                        ceilingZones: finishes.ceilingZones.map((z) =>
                          z.id === cz.id
                            ? { ...z, ceilingType: e.target.value as CeilingType }
                            : z
                        ),
                      })
                    }
                    className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100"
                  >
                    <option value="pop">Cast POP (Plaster + Fibre + Wire)</option>
                    <option value="pvc_strips">PVC Strips (+ Cornice &amp; Angle)</option>
                    <option value="gypsum_acoustic">Gypsum / Acoustic Boards</option>
                  </select>
                </div>
                {cz.ceilingType !== 'pop' && (
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
                      Ceiling Sub-Frame
                    </label>
                    <select
                      value={cz.frameType || 'timber_2x2'}
                      onChange={(e) =>
                        onChange({
                          ...finishes,
                          ceilingZones: finishes.ceilingZones.map((z) =>
                            z.id === cz.id
                              ? { ...z, frameType: e.target.value as CeilingFrameType }
                              : z
                          ),
                        })
                      }
                      className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100"
                    >
                      <option value="timber_2x2">2×2 Timber Noggins</option>
                      <option value="steel_channel">Steel Furring Channels</option>
                    </select>
                  </div>
                )}
                <DimensionInput
                  id={`ceil-area-${cz.id}`}
                  label="Ceiling Area"
                  value={cz.areaM2}
                  onChange={(v) =>
                    onChange({
                      ...finishes,
                      ceilingZones: finishes.ceilingZones.map((z) =>
                        z.id === cz.id ? { ...z, areaM2: v } : z
                      ),
                    })
                  }
                  dimensionType="area"
                  unitSystem={unitSystem}
                  step={5}
                />
              </div>
            </div>
          ))}
        </div>
        )}
      </section>

      {/* Section 4: Doors, Windows & Metalwork */}
      <section
        id="sec-openings"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-7 space-y-5 scroll-mt-24"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-start gap-3">
            <DoorClosed className="w-5 h-5 text-amber-600 dark:text-amber-400 mt-1 shrink-0" />
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
                4. Doors, Windows, Locks &amp; Metalwork
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                {finishes.openingItems.length} scheduled joinery and glazing item(s). Rates pull automatically from your Price Book.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {(
              [
                { key: 'security_door', label: 'Security Door' },
                { key: 'flush_door', label: 'Flush Door' },
                { key: 'lock_ironmongery', label: 'Locks/Hinges' },
                { key: 'window', label: 'Window' },
                { key: 'burglary_proof', label: 'Burglary' },
                { key: 'stair_handrail', label: 'Handrail (m)' },
                { key: 'balcony_balustrade', label: 'Balustrade (m)' },
              ] as { key: FinishOpeningPresetKey; label: string }[]
            ).map((b) => (
              <button
                key={b.key}
                type="button"
                onClick={() =>
                  onChange({
                    ...finishes,
                    openingItems: [
                      ...finishes.openingItems,
                      createFinishOpening(b.label, b.key),
                    ],
                  })
                }
                className="inline-flex items-center gap-1 min-h-[40px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs sm:text-sm text-slate-700 dark:text-slate-200 font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{b.label}</span>
              </button>
            ))}
          </div>
        </div>

        {finishes.openingItems.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-sm text-slate-500 dark:text-slate-400">
            No doors, windows, or metalwork items scheduled yet. Use the presets above or apply an opening schedule from your Design Set.
          </div>
        ) : (
        <div className="space-y-4">
          {finishes.openingItems.map((op: FinishOpeningRow) => {
            const effRate = resolveOpeningPresetRate(op.presetKey, op.customUnitRate, priceBook);
            return (
              <div
                key={op.id}
                className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/40 p-4 sm:p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <input
                    type="text"
                    value={op.label}
                    onChange={(e) =>
                      onChange({
                        ...finishes,
                        openingItems: finishes.openingItems.map((r) =>
                          r.id === op.id ? { ...r, label: e.target.value } : r
                        ),
                      })
                    }
                    className="flex-1 min-w-[200px] min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100"
                  />
                  <div className="flex items-center gap-2">
                    {op.fromPlanReader && (
                      <span className="font-mono text-xs font-semibold text-sky-700 dark:text-sky-300 whitespace-nowrap">
                        · From Plan
                      </span>
                    )}
                    <span className="font-mono text-sm font-bold text-slate-900 dark:text-amber-400 tabular-nums px-2">
                      {formatCurrency(op.count * effRate, currencySymbol)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...finishes,
                          openingItems: [
                            ...finishes.openingItems,
                            { ...op, id: uid('fop'), label: `${op.label} (Copy)` },
                          ],
                        })
                      }
                      className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...finishes,
                          openingItems: finishes.openingItems.filter((r) => r.id !== op.id),
                        })
                      }
                      className="min-h-[44px] min-w-[44px] rounded-xl border border-red-200 dark:border-rose-900/70 bg-white dark:bg-slate-900 hover:bg-red-50 dark:hover:bg-rose-950/60 text-red-600 dark:text-rose-400 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
                      Rate Source
                    </label>
                    <select
                      value={op.presetKey}
                      onChange={(e) =>
                        onChange({
                          ...finishes,
                          openingItems: finishes.openingItems.map((r) =>
                            r.id === op.id
                              ? { ...r, presetKey: e.target.value as FinishOpeningPresetKey }
                              : r
                          ),
                        })
                      }
                      className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100"
                    >
                      <option value="security_door">Security Door</option>
                      <option value="flush_door">Flush / Panel Door</option>
                      <option value="frame_shutter">Frame + Shutter</option>
                      <option value="lock_ironmongery">Lock &amp; Ironmongery</option>
                      <option value="window">Glazed Window</option>
                      <option value="burglary_proof">Burglary Grille</option>
                      <option value="stair_handrail">Stair Handrail (/m)</option>
                      <option value="balcony_balustrade">Balcony Balustrade (/m)</option>
                      <option value="custom">Custom Rate</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
                      Quantity
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={op.count}
                      onChange={(e) =>
                        onChange({
                          ...finishes,
                          openingItems: finishes.openingItems.map((r) =>
                            r.id === op.id
                              ? { ...r, count: Math.max(0, parseFloat(e.target.value) || 0) }
                              : r
                          ),
                        })
                      }
                      className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 font-mono tabular-nums text-base text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
                      Unit
                    </label>
                    <input
                      type="text"
                      value={op.unit || 'units'}
                      onChange={(e) =>
                        onChange({
                          ...finishes,
                          openingItems: finishes.openingItems.map((r) =>
                            r.id === op.id ? { ...r, unit: e.target.value } : r
                          ),
                        })
                      }
                      className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
                      Unit Rate ({currencySymbol})
                    </label>
                    <input
                      type="number"
                      step="1000"
                      disabled={op.presetKey !== 'custom'}
                      value={effRate}
                      onChange={(e) =>
                        onChange({
                          ...finishes,
                          openingItems: finishes.openingItems.map((r) =>
                            r.id === op.id
                              ? {
                                  ...r,
                                  customUnitRate: Math.max(0, parseFloat(e.target.value) || 0),
                                }
                              : r
                          ),
                        })
                      }
                      className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 font-mono tabular-nums text-base text-slate-900 dark:text-slate-100 disabled:bg-slate-100 dark:disabled:bg-slate-800/80 disabled:text-slate-500 dark:disabled:text-slate-400"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        )}
      </section>

      {/* Section 5: Painting (Interior, Exterior, Ceiling, Gloss Oil) */}
      <section
        id="sec-painting"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-7 space-y-5 scroll-mt-24"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-start gap-3">
            <PaintBucket className="w-5 h-5 text-amber-600 dark:text-amber-400 mt-1 shrink-0" />
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
                5. Painting &amp; Coatings (20L Drums + 4L Gallons)
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 font-mono tabular-nums">
                Auto Int {m2ToDisplay(paintAreas.internalWallsM2, unitSystem, 0)}{' '}
                {areaUnitLabel(unitSystem)} · Ext{' '}
                {m2ToDisplay(paintAreas.externalWallsM2, unitSystem, 0)}{' '}
                {areaUnitLabel(unitSystem)} · Ceil {m2ToDisplay(paintAreas.ceilingM2, unitSystem, 0)}{' '}
                {areaUnitLabel(unitSystem)}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {(
              [
                { type: 'interior_emulsion', label: 'Interior Emulsion' },
                { type: 'exterior_weathershield', label: 'Exterior Weather-Shield' },
                { type: 'ceiling_paint', label: 'Ceiling Paint' },
                { type: 'gloss_oil', label: 'Gloss Oil (Wood/Metal)' },
              ] as { type: PaintCategoryType; label: string }[]
            ).map((b) => (
              <button
                key={b.type}
                type="button"
                onClick={() =>
                  onChange({
                    ...finishes,
                    paintingZones: [
                      ...finishes.paintingZones,
                      createPaintingZone(b.label, b.type),
                    ],
                  })
                }
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs sm:text-sm text-slate-700 dark:text-slate-200 font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{b.label}</span>
              </button>
            ))}
          </div>
        </div>

        {finishes.paintingZones.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-sm text-slate-500 dark:text-slate-400">
            No painting zones added yet. Add Interior Emulsion, Exterior Weather-Shield, Ceiling Paint, or Gloss Oil above.
          </div>
        ) : (
        <div className="space-y-4">
          {finishes.paintingZones.map((pz: PaintingZoneRow) => {
            const src = pz.autoPullSource || 'none';
            const autoArea =
              src === 'internal_walls'
                ? paintAreas.internalWallsM2
                : src === 'external_walls'
                ? paintAreas.externalWallsM2
                : src === 'ceiling_only'
                ? paintAreas.ceilingM2
                : src === 'all_walls_ceiling'
                ? paintAreas.allWallsCeilingM2
                : 0;
            const effArea = autoArea + Math.max(0, pz.customAreaM2);
            const containers = calculatePaintZoneContainers(
              effArea,
              pz.primerCoats,
              pz.finishCoats,
              pz.coverageM2PerLiter || 11,
              pz.paintType === 'gloss_oil'
            );

            return (
              <div
                key={pz.id}
                className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/40 p-4 sm:p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <input
                    type="text"
                    value={pz.label}
                    onChange={(e) =>
                      onChange({
                        ...finishes,
                        paintingZones: finishes.paintingZones.map((z) =>
                          z.id === pz.id ? { ...z, label: e.target.value } : z
                        ),
                      })
                    }
                    className="flex-1 min-w-[200px] min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...finishes,
                          paintingZones: [
                            ...finishes.paintingZones,
                            { ...pz, id: uid('pnt'), label: `${pz.label} (Copy)` },
                          ],
                        })
                      }
                      className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...finishes,
                          paintingZones: finishes.paintingZones.filter((z) => z.id !== pz.id),
                        })
                      }
                      className="min-h-[44px] min-w-[44px] rounded-xl border border-red-200 dark:border-rose-900/70 bg-white dark:bg-slate-900 hover:bg-red-50 dark:hover:bg-rose-950/60 text-red-600 dark:text-rose-400 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
                      Paint Finish Type
                    </label>
                    <select
                      value={pz.paintType || 'interior_emulsion'}
                      onChange={(e) =>
                        onChange({
                          ...finishes,
                          paintingZones: finishes.paintingZones.map((z) =>
                            z.id === pz.id
                              ? { ...z, paintType: e.target.value as PaintCategoryType }
                              : z
                          ),
                        })
                      }
                      className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100"
                    >
                      <option value="interior_emulsion">
                        Interior Emulsion / Silk (20L/4L)
                      </option>
                      <option value="exterior_weathershield">
                        Exterior Weather-Shield (20L/4L)
                      </option>
                      <option value="ceiling_paint">Ceiling Acrylic White (20L/4L)</option>
                      <option value="gloss_oil">Gloss / Enamel Oil (4L Tins)</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
                      Auto-Pull Surface Area
                    </label>
                    <select
                      value={src}
                      onChange={(e) =>
                        onChange({
                          ...finishes,
                          paintingZones: finishes.paintingZones.map((z) =>
                            z.id === pz.id
                              ? { ...z, autoPullSource: e.target.value as PaintAutoPullSource }
                              : z
                          ),
                        })
                      }
                      className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100"
                    >
                      <option value="internal_walls">
                        Internal Wall Faces ({m2ToDisplay(paintAreas.internalWallsM2, unitSystem, 0)}{' '}
                        {areaUnitLabel(unitSystem)})
                      </option>
                      <option value="external_walls">
                        External Wall Faces ({m2ToDisplay(paintAreas.externalWallsM2, unitSystem, 0)}{' '}
                        {areaUnitLabel(unitSystem)})
                      </option>
                      <option value="ceiling_only">
                        Ceilings Only ({m2ToDisplay(paintAreas.ceilingM2, unitSystem, 0)}{' '}
                        {areaUnitLabel(unitSystem)})
                      </option>
                      <option value="all_walls_ceiling">
                        All Walls + Ceilings ({m2ToDisplay(paintAreas.allWallsCeilingM2, unitSystem, 0)}{' '}
                        {areaUnitLabel(unitSystem)})
                      </option>
                      <option value="none">Manual Custom Area Only</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <DimensionInput
                    id={`pnt-area-${pz.id}`}
                    label={src !== 'none' ? 'Extra Area (+)' : 'Paint Area'}
                    value={pz.customAreaM2}
                    onChange={(v) =>
                      onChange({
                        ...finishes,
                        paintingZones: finishes.paintingZones.map((z) =>
                          z.id === pz.id ? { ...z, customAreaM2: v } : z
                        ),
                      })
                    }
                    dimensionType="area"
                    unitSystem={unitSystem}
                    step={10}
                  />
                  <DimensionInput
                    id={`pnt-pc-${pz.id}`}
                    label="Primer Coats"
                    value={pz.primerCoats}
                    onChange={(v) =>
                      onChange({
                        ...finishes,
                        paintingZones: finishes.paintingZones.map((z) =>
                          z.id === pz.id
                            ? { ...z, primerCoats: Math.max(0, Math.round(v)) }
                            : z
                        ),
                      })
                    }
                    dimensionType="count"
                    customUnit="coats"
                    unitSystem={unitSystem}
                    step={1}
                    decimals={0}
                  />
                  <DimensionInput
                    id={`pnt-fc-${pz.id}`}
                    label="Finish Coats"
                    value={pz.finishCoats}
                    onChange={(v) =>
                      onChange({
                        ...finishes,
                        paintingZones: finishes.paintingZones.map((z) =>
                          z.id === pz.id
                            ? { ...z, finishCoats: Math.max(0, Math.round(v)) }
                            : z
                        ),
                      })
                    }
                    dimensionType="count"
                    customUnit="coats"
                    unitSystem={unitSystem}
                    step={1}
                    decimals={0}
                  />
                  <DimensionInput
                    id={`pnt-cov-${pz.id}`}
                    label="Coverage / Liter"
                    value={pz.coverageM2PerLiter || 11}
                    onChange={(v) =>
                      onChange({
                        ...finishes,
                        paintingZones: finishes.paintingZones.map((z) =>
                          z.id === pz.id ? { ...z, coverageM2PerLiter: Math.max(3, v) } : z
                        ),
                      })
                    }
                    dimensionType="count"
                    customUnit="m²/L"
                    unitSystem={unitSystem}
                    step={0.5}
                    decimals={1}
                  />
                </div>

                <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                  <span className="text-slate-600 dark:text-slate-400">
                    Effective Area:{' '}
                    <strong className="font-mono text-slate-900 dark:text-slate-100">
                      {m2ToDisplay(effArea, unitSystem, 0)} {areaUnitLabel(unitSystem)}
                    </strong>
                  </span>
                  <span className="font-mono font-semibold text-amber-800 dark:text-amber-400">
                    {pz.paintType === 'gloss_oil'
                      ? `${containers.glossTins4L} × 4L Gloss Tins`
                      : `${containers.finishDrums20L} × 20L Drums${
                          containers.finishGallons4L > 0
                            ? ` + ${containers.finishGallons4L} × 4L Gallons`
                            : ''
                        }`}
                    {containers.primerDrums20L > 0
                      ? ` · Primer ${containers.primerDrums20L.toFixed(1)}×20L`
                      : ''}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
        )}
      </section>

      {/* Section 6: Electrical Installation */}
      <section
        id="sec-electrical"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-7 space-y-5 scroll-mt-24"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-start gap-3">
            <Zap className="w-5 h-5 text-amber-600 dark:text-amber-400 mt-1 shrink-0" />
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
                6. Electrical Installation (Conduit, Cables, DB &amp; Fittings)
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                {electricalItems.length} electrical item(s) across PVC conduit piping, cable coils, distribution boards, lighting &amp; socket points.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                const pctRow = createMEPItem(
                  'Electrical Allowance (% of Structure)',
                  'allowance',
                  'custom',
                  'lump sum'
                );
                pctRow.mode = 'percentage';
                pctRow.percentOfStructural = 7.5;
                onChange({ ...finishes, mepItems: [...finishes.mepItems, pctRow] });
              }}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl border border-amber-300 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-amber-900 dark:text-amber-200 text-xs sm:text-sm font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Electrical % Allowance</span>
            </button>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...finishes,
                  mepItems: [
                    ...finishes.mepItems,
                    createMEPItem('Light / Socket Fittings', 'fittings', 'light_point', 'points'),
                  ],
                })
              }
              className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl bg-slate-900 dark:bg-amber-600 hover:bg-slate-800 dark:hover:bg-amber-500 text-white text-sm font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Electrical Item</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { label: 'PVC Conduit Bundle', cat: 'conduit' as MEPCategory, key: 'conduit_pack' as MEPPresetKey, unit: 'bundles' },
            { label: '2.5mm² Cable Coil', cat: 'cables' as MEPCategory, key: 'cable_2_5mm' as MEPPresetKey, unit: 'coils' },
            { label: 'Distribution Board', cat: 'db_power' as MEPCategory, key: 'db_board' as MEPPresetKey, unit: 'units' },
            { label: 'Socket Outlet Point', cat: 'fittings' as MEPCategory, key: 'socket_point' as MEPPresetKey, unit: 'points' },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() =>
                onChange({
                  ...finishes,
                  mepItems: [
                    ...finishes.mepItems,
                    createMEPItem(preset.label, preset.cat, preset.key, preset.unit),
                  ],
                })
              }
              className="min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              + {preset.label}
            </button>
          ))}
        </div>

        {electricalItems.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-sm text-slate-500 dark:text-slate-400">
            No electrical items scheduled yet. Use the presets above or add an item.
          </div>
        ) : (
          <div className="space-y-4">{electricalItems.map(renderMEPRowCard)}</div>
        )}
      </section>

      {/* Section 7: Plumbing, Drainage & Sanitary */}
      <section
        id="sec-plumbing"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-7 space-y-5 scroll-mt-24"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-start gap-3">
            <Droplets className="w-5 h-5 text-amber-600 dark:text-amber-400 mt-1 shrink-0" />
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
                7. Plumbing, Drainage &amp; Sanitary Wares
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                {plumbingItems.length} plumbing item(s) covering PPR water supply piping, UPVC drainage, sanitary wares, and septic/soakaway chambers.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                const pctRow = createMEPItem(
                  'Plumbing Allowance (% of Structure)',
                  'allowance',
                  'custom',
                  'lump sum'
                );
                pctRow.mode = 'percentage';
                pctRow.percentOfStructural = 7.5;
                onChange({ ...finishes, mepItems: [...finishes.mepItems, pctRow] });
              }}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl border border-amber-300 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-amber-900 dark:text-amber-200 text-xs sm:text-sm font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Plumbing % Allowance</span>
            </button>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...finishes,
                  mepItems: [
                    ...finishes.mepItems,
                    createMEPItem('Water Closet (WC) Suite', 'sanitary', 'wc', 'sets'),
                  ],
                })
              }
              className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl bg-slate-900 dark:bg-amber-600 hover:bg-slate-800 dark:hover:bg-amber-500 text-white text-sm font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Plumbing Item</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { label: 'PPR Water Supply Piping', cat: 'water_supply' as MEPCategory, key: 'pipe_run' as MEPPresetKey, unit: 'm' },
            { label: 'UPVC Soil & Waste Drainage', cat: 'drainage' as MEPCategory, key: 'drainage_pipe' as MEPPresetKey, unit: 'lengths' },
            { label: 'Wash Hand Basin Set', cat: 'sanitary' as MEPCategory, key: 'washbasin' as MEPPresetKey, unit: 'sets' },
            { label: 'Septic & Soakaway Pit', cat: 'septic' as MEPCategory, key: 'septic_soakaway' as MEPPresetKey, unit: 'nos' },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() =>
                onChange({
                  ...finishes,
                  mepItems: [
                    ...finishes.mepItems,
                    createMEPItem(preset.label, preset.cat, preset.key, preset.unit),
                  ],
                })
              }
              className="min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              + {preset.label}
            </button>
          ))}
        </div>

        {plumbingItems.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-sm text-slate-500 dark:text-slate-400">
            No plumbing items scheduled yet. Use the presets above or add an item.
          </div>
        ) : (
          <div className="space-y-4">{plumbingItems.map(renderMEPRowCard)}</div>
        )}
      </section>

      <MiscItemsSection
        title="Finishes & External Custom Items"
        items={finishes.miscItems}
        currencySymbol={currencySymbol}
        onChange={(miscItems) => onChange({ ...finishes, miscItems })}
      />

      <PhaseSummaryCard
        estimate={estimate}
        currencySymbol={currencySymbol}
        wastagePercent={standards.wastageTilingPct}
        onOverrideItem={onOverrideItem}
      />
    </div>
  );
};
