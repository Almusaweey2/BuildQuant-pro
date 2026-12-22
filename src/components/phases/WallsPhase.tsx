import React, { useState } from 'react';
import { Copy, DoorOpen, Plus, ScanLine, Trash2 } from 'lucide-react';
import type {
  EngineeringStandards,
  LineItemOverride,
  LintelType,
  PhaseEstimate,
  UnitSystem,
  WallBlockType,
  WallFloorConfig,
  WallMortarMix,
  WallOpening,
  WallOpeningKind,
  WallSegmentRow,
  WallsInputs,
} from '../../types/estimation';
import type { WallsTotalsSummary } from '../../utils/calculator';
import { resolveSegmentBlockType } from '../../utils/calculator';
import { createWallSegment, uid } from '../../utils/defaults';
import {
  areaUnitLabel,
  formatCurrency,
  lengthUnitLabel,
  m2ToDisplay,
  m3ToDisplay,
  mToDisplay,
  volumeUnitLabel,
} from '../../utils/units';
import { DimensionInput } from '../DimensionInput';
import { MiscItemsSection } from '../MiscItemsSection';
import { PageHeader } from '../PageHeader';
import { PhaseSummaryCard } from '../PhaseSummaryCard';

interface WallsPhaseProps {
  stepNum?: string;
  walls: WallsInputs;
  standards: EngineeringStandards;
  wallsSummary: WallsTotalsSummary;
  unitSystem: UnitSystem;
  currencySymbol: string;
  estimate: PhaseEstimate;
  onChange: (updated: WallsInputs) => void;
  onDuplicateFloor: (sourceIndex: number) => void;
  onAddZone: (presetName?: string) => void;
  onRemoveFloor: (floorIndex: number) => void;
  onOverrideItem: (itemId: string, override: LineItemOverride | null) => void;
  onOpenPlanReader?: () => void;
}

const OPENING_DEFAULTS: Record<
  WallOpeningKind,
  { prefix: string; label: string; w: number; h: number }
> = {
  door: { prefix: 'D', label: 'Flush / Panel Door', w: 0.9, h: 2.1 },
  window: { prefix: 'W', label: 'Casement / Sliding Window', w: 1.2, h: 1.2 },
  arch: { prefix: 'A', label: 'Open Masonry Archway', w: 1.8, h: 2.2 },
  curtain_wall: { prefix: 'CW', label: 'Glazed Curtain Wall', w: 3.0, h: 2.7 },
};

export const WallsPhase: React.FC<WallsPhaseProps> = ({
  stepNum = '06',
  walls,
  standards,
  wallsSummary,
  unitSystem,
  currencySymbol,
  estimate,
  onChange,
  onDuplicateFloor,
  onAddZone,
  onRemoveFloor,
  onOverrideItem,
  onOpenPlanReader,
}) => {
  const [selectedFloorIdx, setSelectedFloorIdx] = useState(0);
  const safeIdx = Math.min(selectedFloorIdx, Math.max(0, walls.floors.length - 1));
  const activeFloor: WallFloorConfig | undefined = walls.floors[safeIdx];

  const updateActiveFloor = (patch: Partial<WallFloorConfig>) => {
    if (!activeFloor) return;
    const nextFloors = walls.floors.map((fl, i) => (i === safeIdx ? { ...fl, ...patch } : fl));
    onChange({ ...walls, floors: nextFloors });
  };

  const addSegment = () => {
    if (!activeFloor) return;
    updateActiveFloor({
      segments: [
        ...activeFloor.segments,
        createWallSegment(`Wall Segment ${activeFloor.segments.length + 1}`, '6inch_hollow'),
      ],
    });
  };

  const updateSegment = (segId: string, patch: Partial<WallSegmentRow>) => {
    if (!activeFloor) return;
    updateActiveFloor({
      segments: activeFloor.segments.map((s) => (s.id === segId ? { ...s, ...patch } : s)),
    });
  };

  const duplicateSegment = (seg: WallSegmentRow) => {
    if (!activeFloor) return;
    updateActiveFloor({
      segments: [
        ...activeFloor.segments,
        { ...seg, id: uid('wseg'), label: `${seg.label} (Copy)` },
      ],
    });
  };

  const removeSegment = (segId: string) => {
    if (!activeFloor) return;
    updateActiveFloor({
      segments: activeFloor.segments.filter((s) => s.id !== segId),
    });
  };

  const addOpening = (kind: WallOpeningKind) => {
    if (!activeFloor) return;
    const def = OPENING_DEFAULTS[kind];
    const sameKindCount = activeFloor.openings.filter((o) => o.kind === kind).length + 1;
    const newOp: WallOpening = {
      id: uid('op'),
      tag: `${def.prefix}${sameKindCount}`,
      kind,
      label: def.label,
      widthM: def.w,
      heightM: def.h,
      count: 1,
    };
    updateActiveFloor({ openings: [...activeFloor.openings, newOp] });
  };

  const updateOpening = (id: string, patch: Partial<WallOpening>) => {
    if (!activeFloor) return;
    updateActiveFloor({
      openings: activeFloor.openings.map((op) => (op.id === id ? { ...op, ...patch } : op)),
    });
  };

  const duplicateOpening = (op: WallOpening) => {
    if (!activeFloor) return;
    updateActiveFloor({
      openings: [
        ...activeFloor.openings,
        {
          ...op,
          id: uid('op'),
          tag: `${op.tag || 'OP'}*`,
          label: `${op.label} (Copy)`,
        },
      ],
    });
  };

  const removeOpening = (id: string) => {
    if (!activeFloor) return;
    updateActiveFloor({
      openings: activeFloor.openings.filter((op) => op.id !== id),
    });
  };

  const floorGrossM2 = (activeFloor?.segments ?? []).reduce(
    (s, seg) => s + Math.max(0, seg.lengthM * seg.heightM),
    0
  );
  const floorOpeningsM2 = (activeFloor?.openings ?? []).reduce(
    (s, op) => s + Math.max(0, op.widthM * op.heightM * op.count),
    0
  );
  const floorNetM2 = Math.max(0, floorGrossM2 - floorOpeningsM2);

  return (
    <div className="space-y-8">
      <PageHeader
        stepNum={stepNum}
        kicker="Masonry & Lintels"
        title="Walls & Lintels"
        description="Organize walls by floor level or external zone, choose masonry unit types and mortar mixes, and schedule openings with automatic area deductions and lintel concrete, rebar, and formwork."
        metricLabel="Walls Stage Total"
        metricValue={formatCurrency(estimate.phaseTotal, currencySymbol)}
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                onAddZone();
                setSelectedFloorIdx(walls.floors.length);
              }}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-sm font-semibold transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Zone</span>
            </button>
            {activeFloor && (
              <button
                type="button"
                onClick={() => {
                  onDuplicateFloor(safeIdx);
                  setSelectedFloorIdx(walls.floors.length);
                }}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                <Copy className="w-4 h-4" />
                <span>Duplicate Floor</span>
              </button>
            )}
          </div>
        }
      />

      {!activeFloor ? (
        <section className="bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-6 sm:p-8 text-center space-y-4">
          <div className="space-y-1.5 max-w-xl mx-auto">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
              No Floors or Wall Runs Entered ({formatCurrency(0, currencySymbol)})
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              Add a floor level or perimeter zone to enter wall lengths and openings, or extract walls directly from your floor plans in the Design Set Reader.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {['Ground Floor', 'First Floor', 'Fence & Gatehouse'].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  onAddZone(preset);
                  setSelectedFloorIdx(walls.floors.length);
                }}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-slate-900 dark:bg-amber-600 hover:bg-slate-800 dark:hover:bg-amber-500 text-white text-sm font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add {preset}</span>
              </button>
            ))}
            {onOpenPlanReader && (
              <button
                type="button"
                onClick={onOpenPlanReader}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-sm font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
              >
                <ScanLine className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>Scan Floor Plans</span>
              </button>
            )}
          </div>
        </section>
      ) : (
        <>
          {/* Section 1: Floor & Zone Selector + Active Wall Area Readout */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-7 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
                  1. Floors &amp; Masonry Zones
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                  Switch between levels or add dedicated zones like a penthouse, annex, or perimeter fence.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-slate-500 dark:text-slate-400 font-medium">Quick Add:</span>
                {['First Floor', 'Penthouse', 'Fence & Gatehouse'].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      onAddZone(preset);
                      setSelectedFloorIdx(walls.floors.length);
                    }}
                    className="min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold cursor-pointer"
                  >
                    + {preset}
                  </button>
                ))}
              </div>
            </div>

            {/* Floor / Zone Tabs */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {walls.floors.map((fl, idx) => (
                <button
                  key={fl.id}
                  type="button"
                  onClick={() => setSelectedFloorIdx(idx)}
                  className={`min-h-[44px] px-4 rounded-xl border text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    idx === safeIdx
                      ? 'border-slate-900 dark:border-amber-500 bg-slate-900 dark:bg-amber-600 text-white'
                      : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800/70 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {fl.label}
                </button>
              ))}
            </div>

            {/* Active Floor Label & Remove */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-2">
              <div className="flex-1 max-w-md space-y-2">
                <div className="flex items-center gap-2.5">
                  <label
                    htmlFor="floor-label"
                    className="text-sm font-semibold text-slate-800 dark:text-slate-200 block"
                  >
                    Active Floor / Zone Name
                  </label>
                  {activeFloor.sourcePlanLevelId && (
                    <span className="font-mono text-xs font-semibold text-sky-700 dark:text-sky-300">
                      · Synced from Plan Reader
                    </span>
                  )}
                </div>
                <input
                  id="floor-label"
                  type="text"
                  value={activeFloor.label}
                  onChange={(e) => updateActiveFloor({ label: e.target.value })}
                  className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-base font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600"
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  onRemoveFloor(safeIdx);
                  setSelectedFloorIdx(Math.max(0, safeIdx - 1));
                }}
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-4 rounded-xl border border-red-200 dark:border-rose-900/70 bg-red-50 dark:bg-rose-950/50 hover:bg-red-100 dark:hover:bg-rose-950/80 text-sm font-semibold text-red-700 dark:text-rose-300 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Remove Zone</span>
              </button>
            </div>

        {/* Engineering Readout Band */}
        <div className="rounded-xl bg-slate-900 dark:bg-slate-950 text-white border border-slate-800 p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            <div>
              <span className="text-slate-400 text-xs block">{activeFloor.label} Gross Wall</span>
              <strong className="font-mono tabular-nums text-lg text-white mt-0.5 block">
                {m2ToDisplay(floorGrossM2, unitSystem, 1)} {areaUnitLabel(unitSystem)}
              </strong>
            </div>
            <div>
              <span className="text-slate-400 text-xs block">Openings Deducted</span>
              <strong className="font-mono tabular-nums text-lg text-amber-300 mt-0.5 block">
                −{m2ToDisplay(floorOpeningsM2, unitSystem, 1)} {areaUnitLabel(unitSystem)}
              </strong>
            </div>
            <div>
              <span className="text-slate-400 text-xs block">{activeFloor.label} Net Masonry</span>
              <strong className="font-mono tabular-nums text-lg text-emerald-400 mt-0.5 block">
                {m2ToDisplay(floorNetM2, unitSystem, 1)} {areaUnitLabel(unitSystem)}
              </strong>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800 grid grid-cols-2 lg:grid-cols-4 gap-4 text-xs text-slate-300">
            <div>
              <span className="text-slate-400 block">Project Lintel Run</span>
              <strong className="font-mono tabular-nums text-sm text-white mt-0.5 block">
                {mToDisplay(wallsSummary.lintelLengthM, unitSystem, 1)} {lengthUnitLabel(unitSystem)}
              </strong>
            </div>
            <div>
              <span className="text-slate-400 block">Lintel Concrete</span>
              <strong className="font-mono tabular-nums text-sm text-white mt-0.5 block">
                {m3ToDisplay(wallsSummary.lintelConcreteVolM3, unitSystem, 2)} {volumeUnitLabel(unitSystem)}
              </strong>
            </div>
            <div>
              <span className="text-slate-400 block">Lintel Formwork</span>
              <strong className="font-mono tabular-nums text-sm text-white mt-0.5 block">
                {m2ToDisplay(wallsSummary.lintelFormworkM2, unitSystem, 1)} {areaUnitLabel(unitSystem)}
              </strong>
            </div>
            <div>
              <span className="text-slate-400 block">Paintable Faces (Int / Ext)</span>
              <strong className="font-mono tabular-nums text-sm text-white mt-0.5 block">
                {Math.round(m2ToDisplay(wallsSummary.interiorWallFacesM2, unitSystem, 0))} /{' '}
                {Math.round(m2ToDisplay(wallsSummary.exteriorWallFacesM2, unitSystem, 0))}{' '}
                {areaUnitLabel(unitSystem)}
              </strong>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Wall Segments */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
              2. Wall Segments — {activeFloor.label}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              Specify segment runs, wall heights, masonry block thickness, mortar mix ratio, and lintel beam style.
            </p>
          </div>
          <button
            type="button"
            onClick={addSegment}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-slate-900 dark:bg-amber-600 hover:bg-slate-800 dark:hover:bg-amber-500 text-white text-sm font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Wall Segment</span>
          </button>
        </div>

        {activeFloor.segments.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-sm text-slate-500 dark:text-slate-400">
            No wall segments entered for {activeFloor.label} yet. Tap &ldquo;Add Wall Segment&rdquo; to enter wall lengths and block sizes.
          </div>
        ) : (
          <div className="space-y-4">
            {activeFloor.segments.map((seg) => {
            const effBlockType = resolveSegmentBlockType(seg);
            const segGrossM2 = Math.max(0, seg.lengthM * seg.heightM);
            return (
              <div
                key={seg.id}
                className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/40 p-4 sm:p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <input
                    type="text"
                    value={seg.label}
                    onChange={(e) =>
                      updateSegment(seg.id, { label: e.target.value, fromPlanReader: false })
                    }
                    placeholder="e.g. External Perimeter Walls"
                    className="flex-1 min-w-[200px] min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100"
                  />
                  <div className="flex items-center gap-2">
                    {seg.fromPlanReader && (
                      <span className="font-mono text-xs font-semibold text-sky-700 dark:text-sky-300 whitespace-nowrap">
                        · From Plan
                      </span>
                    )}
                    <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5">
                      {m2ToDisplay(segGrossM2, unitSystem, 1)} {areaUnitLabel(unitSystem)} gross
                    </span>
                    <button
                      type="button"
                      onClick={() => duplicateSegment(seg)}
                      className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
                      title="Duplicate wall segment"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeSegment(seg.id)}
                      className="min-h-[44px] min-w-[44px] rounded-xl border border-red-200 dark:border-rose-900/70 bg-white dark:bg-slate-900 hover:bg-red-50 dark:hover:bg-rose-950/60 text-red-600 dark:text-rose-400 flex items-center justify-center cursor-pointer"
                      title="Delete wall segment"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                  <DimensionInput
                    id={`ws-len-${seg.id}`}
                    label="Length"
                    value={seg.lengthM}
                    onChange={(v) => updateSegment(seg.id, { lengthM: v })}
                    dimensionType="length"
                    unitSystem={unitSystem}
                    step={1}
                  />
                  <DimensionInput
                    id={`ws-ht-${seg.id}`}
                    label="Height"
                    value={seg.heightM}
                    onChange={(v) => updateSegment(seg.id, { heightM: v })}
                    dimensionType="length"
                    unitSystem={unitSystem}
                    step={0.1}
                  />
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
                      Masonry Unit
                    </label>
                    <select
                      value={effBlockType}
                      onChange={(e) =>
                        updateSegment(seg.id, { blockType: e.target.value as WallBlockType })
                      }
                      className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100"
                    >
                      <option value="9inch_hollow">9&quot; Hollow</option>
                      <option value="9inch_solid">9&quot; Solid</option>
                      <option value="6inch_hollow">6&quot; Hollow</option>
                      <option value="5inch">5&quot; Block</option>
                      <option value="brick">Clay Brick</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
                      Mortar Mix
                    </label>
                    <select
                      value={seg.mortarMix || '1:6'}
                      onChange={(e) =>
                        updateSegment(seg.id, { mortarMix: e.target.value as WallMortarMix })
                      }
                      className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100"
                    >
                      <option value="1:6">1:6 Standard</option>
                      <option value="1:4">1:4 Rich / Wet</option>
                    </select>
                  </div>
                  <div className="space-y-1.5 sm:col-span-2 lg:col-span-1">
                    <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
                      Lintel Beam
                    </label>
                    <select
                      value={seg.lintelType}
                      onChange={(e) =>
                        updateSegment(seg.id, { lintelType: e.target.value as LintelType })
                      }
                      className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100"
                    >
                      <option value="openings_only">Openings (+300mm)</option>
                      <option value="continuous_chain">Continuous Chain</option>
                      <option value="none">No Lintel</option>
                    </select>
                  </div>
                </div>
              </div>
            );
          })}
          </div>
        )}
      </section>

      {/* Section 3: Openings Schedule */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-start gap-2.5">
            <DoorOpen className="w-5 h-5 text-amber-600 dark:text-amber-400 mt-1 shrink-0" />
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
                3. Openings Schedule — {activeFloor.label}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                Schedule doors, windows, arches, and curtain walls to auto-deduct wall area and size concrete lintels.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { kind: 'door', label: 'Door' },
                { kind: 'window', label: 'Window' },
                { kind: 'arch', label: 'Arch' },
                { kind: 'curtain_wall', label: 'Curtain Wall' },
              ] as const
            ).map((b) => (
              <button
                key={b.kind}
                type="button"
                onClick={() => addOpening(b.kind)}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{b.label}</span>
              </button>
            ))}
          </div>
        </div>

        {activeFloor.openings.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-sm text-slate-500 dark:text-slate-400">
            No doors or windows scheduled for {activeFloor.label} yet. Use the buttons above to add openings for area deductions and lintels.
          </div>
        ) : (
          <div className="space-y-4">
            {activeFloor.openings.map((op) => (
            <div
              key={op.id}
              className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/40 p-4 sm:p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 flex-1 min-w-[230px]">
                  <input
                    type="text"
                    value={op.tag || ''}
                    onChange={(e) => updateOpening(op.id, { tag: e.target.value })}
                    placeholder="D1"
                    className="w-16 min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-sm font-mono font-bold text-center text-slate-900 dark:text-slate-100"
                    title="Schedule Tag (e.g. D1, W1, A1, CW1)"
                  />
                  <select
                    value={op.kind}
                    onChange={(e) =>
                      updateOpening(op.id, { kind: e.target.value as WallOpeningKind })
                    }
                    className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-semibold text-slate-700 dark:text-slate-200"
                  >
                    <option value="door">Door</option>
                    <option value="window">Window</option>
                    <option value="arch">Arch</option>
                    <option value="curtain_wall">Curtain Wall</option>
                  </select>
                  <input
                    type="text"
                    value={op.label}
                    onChange={(e) =>
                      updateOpening(op.id, { label: e.target.value, fromPlanReader: false })
                    }
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm font-semibold text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div className="flex items-center gap-2">
                  {op.fromPlanReader && (
                    <span className="font-mono text-xs font-semibold text-sky-700 dark:text-sky-300 whitespace-nowrap">
                      · From Plan
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => duplicateOpening(op)}
                    className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
                    title="Duplicate opening"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeOpening(op.id)}
                    className="min-h-[44px] min-w-[44px] rounded-xl border border-red-200 dark:border-rose-900/70 bg-white dark:bg-slate-900 hover:bg-red-50 dark:hover:bg-rose-950/60 text-red-600 dark:text-rose-400 flex items-center justify-center cursor-pointer"
                    aria-label={`Remove ${op.label}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <DimensionInput
                  id={`op-w-${op.id}`}
                  label="Width"
                  value={op.widthM}
                  onChange={(v) => updateOpening(op.id, { widthM: v })}
                  dimensionType="length"
                  unitSystem={unitSystem}
                  step={0.1}
                />
                <DimensionInput
                  id={`op-h-${op.id}`}
                  label="Height"
                  value={op.heightM}
                  onChange={(v) => updateOpening(op.id, { heightM: v })}
                  dimensionType="length"
                  unitSystem={unitSystem}
                  step={0.1}
                />
                <DimensionInput
                  id={`op-c-${op.id}`}
                  label="Count"
                  value={op.count}
                  onChange={(v) => updateOpening(op.id, { count: Math.max(0, Math.round(v)) })}
                  dimensionType="count"
                  customUnit="nos"
                  unitSystem={unitSystem}
                  step={1}
                  decimals={0}
                />
              </div>
              </div>
            ))}
          </div>
        )}
      </section>
      </>
      )}

      <MiscItemsSection
        title="Walls & Perimeter Custom Items"
        items={walls.miscItems}
        currencySymbol={currencySymbol}
        onChange={(miscItems) => onChange({ ...walls, miscItems })}
      />

      <PhaseSummaryCard
        estimate={estimate}
        currencySymbol={currencySymbol}
        wastagePercent={standards.wastageBlocksPct}
        onOverrideItem={onOverrideItem}
      />
    </div>
  );
};
