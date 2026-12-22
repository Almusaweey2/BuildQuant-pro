import React, { useState } from 'react';
import { Copy, Plus, RefreshCw, ScanLine, Trash2 } from 'lucide-react';
import type {
  BlockKind,
  BlockSize,
  EngineeringStandards,
  FoundationInputs,
  FoundationPadRow,
  FoundationPileCapRow,
  FoundationRaftRow,
  FoundationSlabRow,
  FoundationStripRow,
  FoundationWallRow,
  LineItemOverride,
  PhaseEstimate,
  SiteClearanceRow,
  SubstructureStepBreakdown,
  UnitSystem,
} from '../../types/estimation';
import {
  createFoundationSlabRow,
  createFoundationWallRow,
  createPadRow,
  createPileCapRow,
  createRaftRow,
  createSiteClearanceRow,
  createStripRow,
  uid,
} from '../../utils/defaults';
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

interface FoundationPhaseProps {
  stepNum?: string;
  foundation: FoundationInputs;
  standards: EngineeringStandards;
  steps: SubstructureStepBreakdown;
  unitSystem: UnitSystem;
  currencySymbol: string;
  estimate: PhaseEstimate;
  onChange: (updated: FoundationInputs) => void;
  onOverrideItem: (itemId: string, override: LineItemOverride | null) => void;
  onOpenPlanReader?: () => void;
}

type FootingTab = 'strip' | 'pad' | 'raft' | 'pile_cap';

export const FoundationPhase: React.FC<FoundationPhaseProps> = ({
  stepNum = '04',
  foundation,
  standards,
  steps,
  unitSystem,
  currencySymbol,
  estimate,
  onChange,
  onOverrideItem,
  onOpenPlanReader,
}) => {
  const [activeFootingTab, setActiveFootingTab] = useState<FootingTab>(() => {
    if (foundation.stripTrenches.length > 0) return 'strip';
    if (foundation.padFootings.length > 0) return 'pad';
    if (foundation.raftSlabs.length > 0) return 'raft';
    if (foundation.pileCaps.length > 0) return 'pile_cap';
    return 'strip';
  });

  // --- Step 1: Site Clearances ---
  const updateClearance = (id: string, patch: Partial<SiteClearanceRow>) =>
    onChange({
      ...foundation,
      siteClearances: foundation.siteClearances.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    });
  const addClearance = () =>
    onChange({
      ...foundation,
      siteClearances: [
        ...foundation.siteClearances,
        createSiteClearanceRow(`Clearance Zone ${foundation.siteClearances.length + 1}`),
      ],
    });
  const duplicateClearance = (row: SiteClearanceRow) =>
    onChange({
      ...foundation,
      siteClearances: [
        ...foundation.siteClearances,
        { ...row, id: uid('clr'), label: `${row.label} (Copy)` },
      ],
    });
  const removeClearance = (id: string) =>
    onChange({
      ...foundation,
      siteClearances: foundation.siteClearances.filter((r) => r.id !== id),
    });

  // --- Strip Footings ---
  const updateStrip = (id: string, patch: Partial<FoundationStripRow>) =>
    onChange({
      ...foundation,
      stripTrenches: foundation.stripTrenches.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    });
  const addStrip = () =>
    onChange({
      ...foundation,
      stripTrenches: [
        ...foundation.stripTrenches,
        createStripRow(`Strip Footing ${foundation.stripTrenches.length + 1}`),
      ],
    });
  const duplicateStrip = (row: FoundationStripRow) =>
    onChange({
      ...foundation,
      stripTrenches: [
        ...foundation.stripTrenches,
        { ...row, id: uid('strip'), label: `${row.label} (Copy)` },
      ],
    });
  const removeStrip = (id: string) =>
    onChange({
      ...foundation,
      stripTrenches: foundation.stripTrenches.filter((r) => r.id !== id),
    });

  // --- Pad Footings ---
  const updatePad = (id: string, patch: Partial<FoundationPadRow>) =>
    onChange({
      ...foundation,
      padFootings: foundation.padFootings.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    });
  const addPad = () =>
    onChange({
      ...foundation,
      padFootings: [
        ...foundation.padFootings,
        createPadRow(`Column Footing P${foundation.padFootings.length + 1}`),
      ],
    });
  const duplicatePad = (row: FoundationPadRow) =>
    onChange({
      ...foundation,
      padFootings: [
        ...foundation.padFootings,
        { ...row, id: uid('pad'), label: `${row.label} (Copy)` },
      ],
    });
  const removePad = (id: string) =>
    onChange({
      ...foundation,
      padFootings: foundation.padFootings.filter((r) => r.id !== id),
    });

  // --- Raft Slabs ---
  const updateRaft = (id: string, patch: Partial<FoundationRaftRow>) =>
    onChange({
      ...foundation,
      raftSlabs: foundation.raftSlabs.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    });
  const addRaft = () =>
    onChange({
      ...foundation,
      raftSlabs: [
        ...foundation.raftSlabs,
        createRaftRow(`Raft Slab Section ${foundation.raftSlabs.length + 1}`),
      ],
    });
  const duplicateRaft = (row: FoundationRaftRow) =>
    onChange({
      ...foundation,
      raftSlabs: [
        ...foundation.raftSlabs,
        { ...row, id: uid('raft'), label: `${row.label} (Copy)` },
      ],
    });
  const removeRaft = (id: string) =>
    onChange({
      ...foundation,
      raftSlabs: foundation.raftSlabs.filter((r) => r.id !== id),
    });

  // --- Pile Caps ---
  const updatePileCap = (id: string, patch: Partial<FoundationPileCapRow>) =>
    onChange({
      ...foundation,
      pileCaps: foundation.pileCaps.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    });
  const addPileCap = () =>
    onChange({
      ...foundation,
      pileCaps: [
        ...foundation.pileCaps,
        createPileCapRow(`Pile Cap PC${foundation.pileCaps.length + 1}`),
      ],
    });
  const duplicatePileCap = (row: FoundationPileCapRow) =>
    onChange({
      ...foundation,
      pileCaps: [
        ...foundation.pileCaps,
        { ...row, id: uid('pcap'), label: `${row.label} (Copy)` },
      ],
    });
  const removePileCap = (id: string) =>
    onChange({
      ...foundation,
      pileCaps: foundation.pileCaps.filter((r) => r.id !== id),
    });

  // --- Step 5: Foundation Walls ---
  const updateWall = (id: string, patch: Partial<FoundationWallRow>) =>
    onChange({
      ...foundation,
      foundationWalls: foundation.foundationWalls.map((r) =>
        r.id === id ? { ...r, ...patch } : r
      ),
    });
  const addWall = () =>
    onChange({
      ...foundation,
      foundationWalls: [
        ...foundation.foundationWalls,
        createFoundationWallRow(`Substructure Wall ${foundation.foundationWalls.length + 1}`),
      ],
    });
  const duplicateWall = (row: FoundationWallRow) =>
    onChange({
      ...foundation,
      foundationWalls: [
        ...foundation.foundationWalls,
        { ...row, id: uid('fwall'), label: `${row.label} (Copy)` },
      ],
    });
  const removeWall = (id: string) =>
    onChange({
      ...foundation,
      foundationWalls: foundation.foundationWalls.filter((r) => r.id !== id),
    });

  const handleSyncStripLengthsToWalls = () => {
    const totalStripRunM = foundation.stripTrenches.reduce(
      (sum, s) => sum + Math.max(0, s.lengthM) * Math.max(0, s.count),
      0
    );
    if (totalStripRunM <= 0) return;
    if (foundation.foundationWalls.length === 0) {
      onChange({
        ...foundation,
        foundationWalls: [
          {
            ...createFoundationWallRow('Substructure Wall (Synced from Strip Trenches)'),
            lengthM: Math.round(totalStripRunM * 100) / 100,
          },
        ],
      });
      return;
    }
    const [first, ...rest] = foundation.foundationWalls;
    onChange({
      ...foundation,
      foundationWalls: [
        { ...first, lengthM: Math.round(totalStripRunM * 100) / 100 },
        ...rest,
      ],
    });
  };

  // --- Step 6: Oversite Slabs ---
  const updateSlab = (id: string, patch: Partial<FoundationSlabRow>) =>
    onChange({
      ...foundation,
      floorSlabs: foundation.floorSlabs.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    });
  const addSlab = () =>
    onChange({
      ...foundation,
      floorSlabs: [
        ...foundation.floorSlabs,
        createFoundationSlabRow(`Oversite Slab Zone ${foundation.floorSlabs.length + 1}`),
      ],
    });
  const duplicateSlab = (row: FoundationSlabRow) =>
    onChange({
      ...foundation,
      floorSlabs: [
        ...foundation.floorSlabs,
        { ...row, id: uid('fslab'), label: `${row.label} (Copy)` },
      ],
    });
  const removeSlab = (id: string) =>
    onChange({
      ...foundation,
      floorSlabs: foundation.floorSlabs.filter((r) => r.id !== id),
    });

  const courseHeightM =
    (Math.max(100, standards.blockHeightMm) + Math.max(0, standards.mortarJointMm)) / 1000;
  const totalStripRunM = foundation.stripTrenches.reduce(
    (sum, s) => sum + Math.max(0, s.lengthM) * Math.max(0, s.count),
    0
  );

  const isEmptyFoundation =
    foundation.siteClearances.length === 0 &&
    foundation.stripTrenches.length === 0 &&
    foundation.padFootings.length === 0 &&
    foundation.raftSlabs.length === 0 &&
    foundation.pileCaps.length === 0 &&
    foundation.foundationWalls.length === 0 &&
    foundation.floorSlabs.length === 0 &&
    foundation.miscItems.length === 0;

  return (
    <div className="space-y-8">
      <PageHeader
        stepNum={stepNum}
        kicker="Substructure & Earthworks"
        title="Foundation & Earthworks"
        description="Complete 6-step substructure takeoff mixing site clearance, excavation & blinding, strip/pad/raft/pile footings, foundation blockwork, and hardcore/DPM/oversite concrete."
        metricLabel="Foundation Stage Total"
        metricValue={formatCurrency(estimate.phaseTotal, currencySymbol)}
      />

      {isEmptyFoundation && (
        <section className="bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
              Foundation Quantities Are Currently {formatCurrency(0, currencySymbol)}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              No clearance zones, footings, dwarf walls, or oversite slabs have been entered yet. Add your substructure dimensions below or apply measurements from a scanned design set.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={addStrip}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-slate-900 dark:bg-amber-600 hover:bg-slate-800 dark:hover:bg-amber-500 text-white text-sm font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Strip Trench</span>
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

      {/* Live 6-Step Engineering Breakdown */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-7 space-y-5">
        <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
            6-Step Substructure Quantities
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Live roll-up across all clearance zones, footing sections, dwarf walls, and oversite slabs.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-4">
            <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              1. Site Clearance
            </div>
            <div className="text-lg font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100 mt-1">
              {m2ToDisplay(steps.clearedAreaM2, unitSystem, 1)} {areaUnitLabel(unitSystem)}
            </div>
            <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-1">
              {m3ToDisplay(steps.topsoilVolM3, unitSystem, 1)} {volumeUnitLabel(unitSystem)} topsoil
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-4">
            <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              2. Excavation &amp; Spoil
            </div>
            <div className="text-lg font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100 mt-1">
              {m3ToDisplay(steps.trenchPitExcVolM3, unitSystem, 1)} {volumeUnitLabel(unitSystem)}
            </div>
            <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-1">
              Backfill {m3ToDisplay(steps.backfillVolM3, unitSystem, 1)} · Spoil{' '}
              {m3ToDisplay(steps.cartAwayVolM3, unitSystem, 1)} {volumeUnitLabel(unitSystem)}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-4">
            <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              3. Blinding Concrete
            </div>
            <div className="text-lg font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100 mt-1">
              {m3ToDisplay(steps.blindingVolM3, unitSystem, 2)} {volumeUnitLabel(unitSystem)}
            </div>
            <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-1">
              Lean leveling bed
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-4">
            <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              4. Footings &amp; Rebar
            </div>
            <div className="text-lg font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100 mt-1">
              {m3ToDisplay(steps.footingConcreteVolM3, unitSystem, 2)} {volumeUnitLabel(unitSystem)}
            </div>
            <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-1">
              {Math.round(mToDisplay(steps.rebarTotalMeters, unitSystem, 0))}{' '}
              {lengthUnitLabel(unitSystem)} mat &amp; starter steel
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-4">
            <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              5. Substructure Blockwork
            </div>
            <div className="text-lg font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100 mt-1">
              {Math.ceil(steps.subBlocksTotal).toLocaleString('en-US')} pcs
            </div>
            <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-1">
              {m2ToDisplay(steps.subWallAreaM2, unitSystem, 1)} {areaUnitLabel(unitSystem)} net wall
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-4">
            <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              6. Hardcore &amp; Oversite
            </div>
            <div className="text-lg font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100 mt-1">
              {m3ToDisplay(steps.hardcoreVolM3, unitSystem, 1)} /{' '}
              {m3ToDisplay(steps.oversiteConcreteVolM3, unitSystem, 1)}{' '}
              {volumeUnitLabel(unitSystem)}
            </div>
            <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-1">
              {steps.antiTermiteLiters.toFixed(0)}L chem ·{' '}
              {m2ToDisplay(steps.brcMeshAreaM2, unitSystem, 0)}
              {areaUnitLabel(unitSystem)} BRC
            </div>
          </div>
        </div>
      </section>

      {/* Step 1: Site Clearance & Topsoil Stripping */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
              1. Site Clearance &amp; Topsoil Stripping
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              Clear vegetation and strip organic topsoil across the building footprint &amp; working apron.
            </p>
          </div>
          <button
            type="button"
            onClick={addClearance}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-slate-900 dark:bg-amber-600 hover:bg-slate-800 dark:hover:bg-amber-500 text-white text-sm font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Zone</span>
          </button>
        </div>

        {foundation.siteClearances.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-sm text-slate-500 dark:text-slate-400">
            No site clearance zones added.
          </div>
        ) : (
          <div className="space-y-4">
            {foundation.siteClearances.map((clr) => (
              <div
                key={clr.id}
                className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/40 p-4 sm:p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <input
                    type="text"
                    value={clr.label}
                    onChange={(e) => updateClearance(clr.id, { label: e.target.value })}
                    className="flex-1 min-w-[200px] min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100"
                  />
                  <div className="flex items-center gap-2">
                    {clr.fromPlanReader && (
                      <span className="font-mono text-xs font-semibold text-sky-700 dark:text-sky-300 whitespace-nowrap">
                        · From Plan
                      </span>
                    )}
                    <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5">
                      {m3ToDisplay(clr.areaM2 * clr.stripDepthM, unitSystem, 1)}{' '}
                      {volumeUnitLabel(unitSystem)} spoil
                    </span>
                    <button
                      type="button"
                      onClick={() => duplicateClearance(clr)}
                      className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
                      title="Duplicate clearance zone"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeClearance(clr.id)}
                      className="min-h-[44px] min-w-[44px] rounded-xl border border-red-200 dark:border-rose-900/70 bg-white dark:bg-slate-900 hover:bg-red-50 dark:hover:bg-rose-950/60 text-red-600 dark:text-rose-400 flex items-center justify-center cursor-pointer"
                      title="Delete clearance zone"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <DimensionInput
                    id={`clr-area-${clr.id}`}
                    label="Cleared Area"
                    value={clr.areaM2}
                    onChange={(v) => updateClearance(clr.id, { areaM2: v })}
                    dimensionType="area"
                    unitSystem={unitSystem}
                    step={5}
                  />
                  <DimensionInput
                    id={`clr-depth-${clr.id}`}
                    label="Topsoil Strip Depth"
                    value={clr.stripDepthM}
                    onChange={(v) => updateClearance(clr.id, { stripDepthM: v })}
                    dimensionType="length"
                    unitSystem={unitSystem}
                    step={0.05}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Steps 2–4: Multi-Section Footings Builder */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-7 space-y-5">
        <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
            2. Footings, Excavation, Blinding &amp; RC Bases
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Combine Strip Footings, Pad Bases, Raft Slabs, and Pile Caps in the same foundation system.
          </p>
        </div>

        {/* Footing Type Selector Tabs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            {
              id: 'strip' as FootingTab,
              label: 'Strip Footings',
              count: foundation.stripTrenches.length,
            },
            {
              id: 'pad' as FootingTab,
              label: 'Pad Bases',
              count: foundation.padFootings.length,
            },
            {
              id: 'raft' as FootingTab,
              label: 'Raft Slabs',
              count: foundation.raftSlabs.length,
            },
            {
              id: 'pile_cap' as FootingTab,
              label: 'Pile Caps',
              count: foundation.pileCaps.length,
            },
          ].map((tab) => {
            const active = activeFootingTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveFootingTab(tab.id)}
                className={`min-h-[48px] px-4 py-2.5 rounded-xl border text-sm font-semibold flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                  active
                    ? 'bg-slate-900 dark:bg-amber-600 border-slate-900 dark:border-amber-500 text-white'
                    : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`font-mono text-xs tabular-nums ${
                    active ? 'text-amber-300 dark:text-slate-950 font-bold' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Footing Tab: Strip */}
        {activeFootingTab === 'strip' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm text-slate-600 dark:text-slate-400">
                Continuous wall strip trenches with blinding &amp; optional footing reinforcement
              </span>
              <button
                type="button"
                onClick={addStrip}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Strip Trench</span>
              </button>
            </div>

            {foundation.stripTrenches.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-sm text-slate-500 dark:text-slate-400">
                No strip trenches added. Tap &ldquo;Add Strip Trench&rdquo; if your design includes strip footings.
              </div>
            ) : (
              foundation.stripTrenches.map((row) => {
                const excVol = row.count * row.lengthM * row.widthM * row.depthM;
                const concVol = row.count * row.lengthM * row.widthM * row.concreteThicknessM;
                return (
                  <div
                    key={row.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/40 p-4 sm:p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <input
                        type="text"
                        value={row.label}
                        onChange={(e) => updateStrip(row.id, { label: e.target.value })}
                        className="flex-1 min-w-[200px] min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100"
                      />
                      <div className="flex items-center gap-2">
                        {row.fromPlanReader && (
                          <span className="font-mono text-xs font-semibold text-sky-700 dark:text-sky-300 whitespace-nowrap">
                            · From Plan
                          </span>
                        )}
                        <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5">
                          Exc {m3ToDisplay(excVol, unitSystem, 1)} · Conc{' '}
                          {m3ToDisplay(concVol, unitSystem, 1)} {volumeUnitLabel(unitSystem)}
                        </span>
                        <button
                          type="button"
                          onClick={() => duplicateStrip(row)}
                          className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
                          title="Duplicate strip trench"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeStrip(row.id)}
                          className="min-h-[44px] min-w-[44px] rounded-xl border border-red-200 dark:border-rose-900/70 bg-white dark:bg-slate-900 hover:bg-red-50 dark:hover:bg-rose-950/60 text-red-600 dark:text-rose-400 flex items-center justify-center cursor-pointer"
                          title="Delete strip trench"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      <DimensionInput
                        id={`st-cnt-${row.id}`}
                        label="Repeat"
                        value={row.count}
                        onChange={(v) =>
                          updateStrip(row.id, { count: Math.max(1, Math.round(v)) })
                        }
                        dimensionType="count"
                        customUnit="×"
                        unitSystem={unitSystem}
                        min={1}
                        step={1}
                        decimals={0}
                      />
                      <DimensionInput
                        id={`st-len-${row.id}`}
                        label="Trench Length"
                        value={row.lengthM}
                        onChange={(v) => updateStrip(row.id, { lengthM: v })}
                        dimensionType="length"
                        unitSystem={unitSystem}
                        step={1}
                      />
                      <DimensionInput
                        id={`st-w-${row.id}`}
                        label="Trench Width"
                        value={row.widthM}
                        onChange={(v) => updateStrip(row.id, { widthM: v })}
                        dimensionType="length"
                        unitSystem={unitSystem}
                        step={0.05}
                      />
                      <DimensionInput
                        id={`st-d-${row.id}`}
                        label="Excavation Depth"
                        value={row.depthM}
                        onChange={(v) => updateStrip(row.id, { depthM: v })}
                        dimensionType="length"
                        unitSystem={unitSystem}
                        step={0.05}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      <DimensionInput
                        id={`st-bt-${row.id}`}
                        label="Blinding Thk"
                        value={row.blindingThicknessM}
                        onChange={(v) => updateStrip(row.id, { blindingThicknessM: v })}
                        dimensionType="length"
                        unitSystem={unitSystem}
                        step={0.025}
                      />
                      <div className="space-y-1.5">
                        <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
                          Blinding Mix
                        </label>
                        <select
                          value={row.blindingMixId}
                          onChange={(e) =>
                            updateStrip(row.id, { blindingMixId: e.target.value })
                          }
                          className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-mono text-slate-900 dark:text-slate-100"
                        >
                          {standards.mixRatios.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <DimensionInput
                        id={`st-ct-${row.id}`}
                        label="Footing Conc Thk"
                        value={row.concreteThicknessM}
                        onChange={(v) => updateStrip(row.id, { concreteThicknessM: v })}
                        dimensionType="length"
                        unitSystem={unitSystem}
                        step={0.05}
                      />
                      <div className="space-y-1.5">
                        <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
                          Footing Mix
                        </label>
                        <select
                          value={row.concreteMixId}
                          onChange={(e) =>
                            updateStrip(row.id, { concreteMixId: e.target.value })
                          }
                          className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-mono text-slate-900 dark:text-slate-100"
                        >
                          {standards.mixRatios.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-200/80 dark:border-slate-700/80 space-y-3">
                      <label className="inline-flex items-center gap-2.5 min-h-[36px] text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={row.hasFootingRebar}
                          onChange={(e) =>
                            updateStrip(row.id, { hasFootingRebar: e.target.checked })
                          }
                          className="w-4 h-4 rounded border-slate-300 text-amber-600"
                        />
                        <span>Reinforce strip footing (longitudinal + cross bars)</span>
                      </label>

                      {row.hasFootingRebar && (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                          <div className="space-y-1.5">
                            <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
                              Bar Size
                            </label>
                            <select
                              value={row.barSize}
                              onChange={(e) =>
                                updateStrip(row.id, {
                                  barSize: e.target.value as 'Y12' | 'Y16',
                                })
                              }
                              className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-mono text-slate-900 dark:text-slate-100"
                            >
                              <option value="Y12">Y12</option>
                              <option value="Y16">Y16</option>
                            </select>
                          </div>
                          <DimensionInput
                            id={`st-mb-${row.id}`}
                            label="Main Bars"
                            value={row.mainBarsCount}
                            onChange={(v) =>
                              updateStrip(row.id, { mainBarsCount: Math.max(2, Math.round(v)) })
                            }
                            dimensionType="count"
                            customUnit="bars"
                            unitSystem={unitSystem}
                            min={2}
                            step={1}
                            decimals={0}
                          />
                          <DimensionInput
                            id={`st-ds-${row.id}`}
                            label="Cross Spacing"
                            value={row.distSpacingMm}
                            onChange={(v) =>
                              updateStrip(row.id, { distSpacingMm: Math.max(100, v) })
                            }
                            dimensionType="count"
                            customUnit="mm"
                            unitSystem={unitSystem}
                            min={100}
                            step={25}
                            decimals={0}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Active Footing Tab: Pad Bases */}
        {activeFootingTab === 'pad' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm text-slate-600 dark:text-slate-400">
                Isolated RC column bases with blinding, bottom/top mesh &amp; column starter bars
              </span>
              <button
                type="button"
                onClick={addPad}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Pad Base</span>
              </button>
            </div>

            {foundation.padFootings.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-sm text-slate-500 dark:text-slate-400">
                No pad bases added. Tap &ldquo;Add Pad Base&rdquo; for RC column footings.
              </div>
            ) : (
              foundation.padFootings.map((pad) => {
                const concVol = pad.count * pad.lengthM * pad.widthM * pad.concreteThicknessM;
                return (
                  <div
                    key={pad.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/40 p-4 sm:p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <input
                        type="text"
                        value={pad.label}
                        onChange={(e) => updatePad(pad.id, { label: e.target.value })}
                        className="flex-1 min-w-[200px] min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100"
                      />
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5">
                          {m3ToDisplay(concVol, unitSystem, 1)} {volumeUnitLabel(unitSystem)} footing
                        </span>
                        <button
                          type="button"
                          onClick={() => duplicatePad(pad)}
                          className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
                          title="Duplicate pad base"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removePad(pad.id)}
                          className="min-h-[44px] min-w-[44px] rounded-xl border border-red-200 dark:border-rose-900/70 bg-white dark:bg-slate-900 hover:bg-red-50 dark:hover:bg-rose-950/60 text-red-600 dark:text-rose-400 flex items-center justify-center cursor-pointer"
                          title="Delete pad base"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      <DimensionInput
                        id={`pd-cnt-${pad.id}`}
                        label="Pad Count"
                        value={pad.count}
                        onChange={(v) => updatePad(pad.id, { count: Math.max(0, Math.round(v)) })}
                        dimensionType="count"
                        customUnit="pcs"
                        unitSystem={unitSystem}
                        step={1}
                        decimals={0}
                      />
                      <DimensionInput
                        id={`pd-len-${pad.id}`}
                        label="Length"
                        value={pad.lengthM}
                        onChange={(v) => updatePad(pad.id, { lengthM: v })}
                        dimensionType="length"
                        unitSystem={unitSystem}
                        step={0.1}
                      />
                      <DimensionInput
                        id={`pd-w-${pad.id}`}
                        label="Width"
                        value={pad.widthM}
                        onChange={(v) => updatePad(pad.id, { widthM: v })}
                        dimensionType="length"
                        unitSystem={unitSystem}
                        step={0.1}
                      />
                      <DimensionInput
                        id={`pd-d-${pad.id}`}
                        label="Pit Depth"
                        value={pad.depthM}
                        onChange={(v) => updatePad(pad.id, { depthM: v })}
                        dimensionType="length"
                        unitSystem={unitSystem}
                        step={0.1}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      <DimensionInput
                        id={`pd-bt-${pad.id}`}
                        label="Blinding Thk"
                        value={pad.blindingThicknessM}
                        onChange={(v) => updatePad(pad.id, { blindingThicknessM: v })}
                        dimensionType="length"
                        unitSystem={unitSystem}
                        step={0.025}
                      />
                      <div className="space-y-1.5">
                        <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
                          Blinding Mix
                        </label>
                        <select
                          value={pad.blindingMixId}
                          onChange={(e) => updatePad(pad.id, { blindingMixId: e.target.value })}
                          className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-mono text-slate-900 dark:text-slate-100"
                        >
                          {standards.mixRatios.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <DimensionInput
                        id={`pd-ct-${pad.id}`}
                        label="Pad Conc Thk"
                        value={pad.concreteThicknessM}
                        onChange={(v) => updatePad(pad.id, { concreteThicknessM: v })}
                        dimensionType="length"
                        unitSystem={unitSystem}
                        step={0.05}
                      />
                      <div className="space-y-1.5">
                        <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
                          Footing Mix
                        </label>
                        <select
                          value={pad.concreteMixId}
                          onChange={(e) => updatePad(pad.id, { concreteMixId: e.target.value })}
                          className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-mono text-slate-900 dark:text-slate-100"
                        >
                          {standards.mixRatios.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 pt-3 border-t border-slate-200/80 dark:border-slate-700/80">
                      <div className="space-y-1.5">
                        <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
                          Bottom Mesh
                        </label>
                        <select
                          value={pad.bottomBarSize}
                          onChange={(e) =>
                            updatePad(pad.id, {
                              bottomBarSize: e.target.value as 'Y12' | 'Y16',
                            })
                          }
                          className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-mono text-slate-900 dark:text-slate-100"
                        >
                          <option value="Y16">Y16</option>
                          <option value="Y12">Y12</option>
                        </select>
                      </div>
                      <DimensionInput
                        id={`pd-bsp-${pad.id}`}
                        label="Bottom Sp."
                        value={pad.bottomSpacingMm}
                        onChange={(v) => updatePad(pad.id, { bottomSpacingMm: Math.max(80, v) })}
                        dimensionType="count"
                        customUnit="mm"
                        unitSystem={unitSystem}
                        step={25}
                        decimals={0}
                      />
                      <DimensionInput
                        id={`pd-st-cnt-${pad.id}`}
                        label="Starters / Pad"
                        value={pad.starterBarsPerPad}
                        onChange={(v) =>
                          updatePad(pad.id, { starterBarsPerPad: Math.max(0, Math.round(v)) })
                        }
                        dimensionType="count"
                        customUnit="bars"
                        unitSystem={unitSystem}
                        step={2}
                        decimals={0}
                      />
                      <div className="space-y-1.5">
                        <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
                          Starter Bar
                        </label>
                        <select
                          value={pad.starterBarSize}
                          onChange={(e) =>
                            updatePad(pad.id, {
                              starterBarSize: e.target.value as 'Y12' | 'Y16' | 'Y20',
                            })
                          }
                          className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-mono text-slate-900 dark:text-slate-100"
                        >
                          <option value="Y12">Y12</option>
                          <option value="Y16">Y16</option>
                          <option value="Y20">Y20</option>
                        </select>
                      </div>
                      <DimensionInput
                        id={`pd-st-len-${pad.id}`}
                        label="Starter Len"
                        value={pad.starterBarLengthM}
                        onChange={(v) => updatePad(pad.id, { starterBarLengthM: v })}
                        dimensionType="length"
                        unitSystem={unitSystem}
                        step={0.1}
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-4">
                      <label className="inline-flex items-center gap-2.5 min-h-[36px] text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={pad.topMesh}
                          onChange={(e) => updatePad(pad.id, { topMesh: e.target.checked })}
                          className="w-4 h-4 rounded border-slate-300 text-amber-600"
                        />
                        <span>Include Top Reinforcement Mesh</span>
                      </label>
                      {pad.topMesh && (
                        <div className="flex items-center gap-2">
                          <select
                            value={pad.topBarSize}
                            onChange={(e) =>
                              updatePad(pad.id, { topBarSize: e.target.value as 'Y12' | 'Y16' })
                            }
                            className="min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-mono text-slate-900 dark:text-slate-100"
                          >
                            <option value="Y12">Y12</option>
                            <option value="Y16">Y16</option>
                          </select>
                          <input
                            type="number"
                            value={pad.topSpacingMm}
                            step={25}
                            min={100}
                            onChange={(e) =>
                              updatePad(pad.id, {
                                topSpacingMm: Math.max(100, parseFloat(e.target.value) || 200),
                              })
                            }
                            className="w-24 min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
                          />
                          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                            mm
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Active Footing Tab: Raft Slabs */}
        {activeFootingTab === 'raft' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm text-slate-600 dark:text-slate-400">
                Reinforced raft slabs with edge/internal stiffening ground beams and top &amp; bottom mats
              </span>
              <button
                type="button"
                onClick={addRaft}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Raft Slab</span>
              </button>
            </div>

            {foundation.raftSlabs.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-sm text-slate-500 dark:text-slate-400">
                No raft slabs added. Tap &ldquo;Add Raft Slab&rdquo; for mat/raft foundations on weak soils.
              </div>
            ) : (
              foundation.raftSlabs.map((raft) => {
                const concVol =
                  raft.areaM2 * raft.slabThicknessM +
                  raft.beamGridLengthM * raft.beamWidthM * raft.beamDepthM;
                return (
                  <div
                    key={raft.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/40 p-4 sm:p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <input
                        type="text"
                        value={raft.label}
                        onChange={(e) => updateRaft(raft.id, { label: e.target.value })}
                        className="flex-1 min-w-[200px] min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100"
                      />
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5">
                          {m3ToDisplay(concVol, unitSystem, 1)} {volumeUnitLabel(unitSystem)} raft RC
                        </span>
                        <button
                          type="button"
                          onClick={() => duplicateRaft(raft)}
                          className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
                          title="Duplicate raft slab"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeRaft(raft.id)}
                          className="min-h-[44px] min-w-[44px] rounded-xl border border-red-200 dark:border-rose-900/70 bg-white dark:bg-slate-900 hover:bg-red-50 dark:hover:bg-rose-950/60 text-red-600 dark:text-rose-400 flex items-center justify-center cursor-pointer"
                          title="Delete raft slab"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      <DimensionInput
                        id={`rf-area-${raft.id}`}
                        label="Raft Footprint"
                        value={raft.areaM2}
                        onChange={(v) => updateRaft(raft.id, { areaM2: v })}
                        dimensionType="area"
                        unitSystem={unitSystem}
                        step={5}
                      />
                      <DimensionInput
                        id={`rf-exc-${raft.id}`}
                        label="Excavation Depth"
                        value={raft.excavationDepthM}
                        onChange={(v) => updateRaft(raft.id, { excavationDepthM: v })}
                        dimensionType="length"
                        unitSystem={unitSystem}
                        step={0.05}
                      />
                      <DimensionInput
                        id={`rf-bt-${raft.id}`}
                        label="Blinding Thk"
                        value={raft.blindingThicknessM}
                        onChange={(v) => updateRaft(raft.id, { blindingThicknessM: v })}
                        dimensionType="length"
                        unitSystem={unitSystem}
                        step={0.025}
                      />
                      <DimensionInput
                        id={`rf-st-${raft.id}`}
                        label="Raft Slab Thk"
                        value={raft.slabThicknessM}
                        onChange={(v) => updateRaft(raft.id, { slabThicknessM: v })}
                        dimensionType="length"
                        unitSystem={unitSystem}
                        step={0.05}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                      <DimensionInput
                        id={`rf-bl-${raft.id}`}
                        label="Beam Grid Run"
                        value={raft.beamGridLengthM}
                        onChange={(v) => updateRaft(raft.id, { beamGridLengthM: v })}
                        dimensionType="length"
                        unitSystem={unitSystem}
                        step={2}
                      />
                      <DimensionInput
                        id={`rf-bw-${raft.id}`}
                        label="Beam Width"
                        value={raft.beamWidthM}
                        onChange={(v) => updateRaft(raft.id, { beamWidthM: v })}
                        dimensionType="length"
                        unitSystem={unitSystem}
                        step={0.05}
                      />
                      <DimensionInput
                        id={`rf-bd-${raft.id}`}
                        label="Beam Depth"
                        value={raft.beamDepthM}
                        onChange={(v) => updateRaft(raft.id, { beamDepthM: v })}
                        dimensionType="length"
                        unitSystem={unitSystem}
                        step={0.05}
                      />
                      <div className="space-y-1.5">
                        <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
                          Blinding Mix
                        </label>
                        <select
                          value={raft.blindingMixId}
                          onChange={(e) =>
                            updateRaft(raft.id, { blindingMixId: e.target.value })
                          }
                          className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-mono text-slate-900 dark:text-slate-100"
                        >
                          {standards.mixRatios.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
                          Raft RC Mix
                        </label>
                        <select
                          value={raft.concreteMixId}
                          onChange={(e) =>
                            updateRaft(raft.id, { concreteMixId: e.target.value })
                          }
                          className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-mono text-slate-900 dark:text-slate-100"
                        >
                          {standards.mixRatios.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-3 border-t border-slate-200/80 dark:border-slate-700/80">
                      <div className="space-y-1.5">
                        <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
                          Bottom Mesh
                        </label>
                        <select
                          value={raft.bottomBarSize}
                          onChange={(e) =>
                            updateRaft(raft.id, {
                              bottomBarSize: e.target.value as 'Y12' | 'Y16',
                            })
                          }
                          className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-mono text-slate-900 dark:text-slate-100"
                        >
                          <option value="Y12">Y12</option>
                          <option value="Y16">Y16</option>
                        </select>
                      </div>
                      <DimensionInput
                        id={`rf-bsp-${raft.id}`}
                        label="Bottom Sp."
                        value={raft.bottomSpacingMm}
                        onChange={(v) => updateRaft(raft.id, { bottomSpacingMm: Math.max(80, v) })}
                        dimensionType="count"
                        customUnit="mm"
                        unitSystem={unitSystem}
                        step={25}
                        decimals={0}
                      />
                      <div className="space-y-1.5">
                        <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
                          Top Mesh
                        </label>
                        <select
                          value={raft.topBarSize}
                          onChange={(e) =>
                            updateRaft(raft.id, { topBarSize: e.target.value as 'Y12' | 'Y16' })
                          }
                          className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-mono text-slate-900 dark:text-slate-100"
                        >
                          <option value="Y12">Y12</option>
                          <option value="Y16">Y16</option>
                        </select>
                      </div>
                      <DimensionInput
                        id={`rf-tsp-${raft.id}`}
                        label="Top Sp."
                        value={raft.topSpacingMm}
                        onChange={(v) => updateRaft(raft.id, { topSpacingMm: Math.max(80, v) })}
                        dimensionType="count"
                        customUnit="mm"
                        unitSystem={unitSystem}
                        step={25}
                        decimals={0}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Active Footing Tab: Pile Caps */}
        {activeFootingTab === 'pile_cap' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm text-slate-600 dark:text-slate-400">
                Deep foundation pile caps with blinding, heavy bottom/top mats &amp; column starters
              </span>
              <button
                type="button"
                onClick={addPileCap}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Pile Cap</span>
              </button>
            </div>

            {foundation.pileCaps.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-sm text-slate-500 dark:text-slate-400">
                No pile caps added. Tap &ldquo;Add Pile Cap&rdquo; for piled foundations.
              </div>
            ) : (
              foundation.pileCaps.map((cap) => {
                const concVol = cap.count * cap.lengthM * cap.widthM * cap.capThicknessM;
                return (
                  <div
                    key={cap.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/40 p-4 sm:p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <input
                        type="text"
                        value={cap.label}
                        onChange={(e) => updatePileCap(cap.id, { label: e.target.value })}
                        className="flex-1 min-w-[200px] min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100"
                      />
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5">
                          {m3ToDisplay(concVol, unitSystem, 1)} {volumeUnitLabel(unitSystem)} caps
                        </span>
                        <button
                          type="button"
                          onClick={() => duplicatePileCap(cap)}
                          className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
                          title="Duplicate pile cap"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removePileCap(cap.id)}
                          className="min-h-[44px] min-w-[44px] rounded-xl border border-red-200 dark:border-rose-900/70 bg-white dark:bg-slate-900 hover:bg-red-50 dark:hover:bg-rose-950/60 text-red-600 dark:text-rose-400 flex items-center justify-center cursor-pointer"
                          title="Delete pile cap"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      <DimensionInput
                        id={`pc-cnt-${cap.id}`}
                        label="Cap Count"
                        value={cap.count}
                        onChange={(v) =>
                          updatePileCap(cap.id, { count: Math.max(0, Math.round(v)) })
                        }
                        dimensionType="count"
                        customUnit="pcs"
                        unitSystem={unitSystem}
                        step={1}
                        decimals={0}
                      />
                      <DimensionInput
                        id={`pc-len-${cap.id}`}
                        label="Length"
                        value={cap.lengthM}
                        onChange={(v) => updatePileCap(cap.id, { lengthM: v })}
                        dimensionType="length"
                        unitSystem={unitSystem}
                        step={0.1}
                      />
                      <DimensionInput
                        id={`pc-w-${cap.id}`}
                        label="Width"
                        value={cap.widthM}
                        onChange={(v) => updatePileCap(cap.id, { widthM: v })}
                        dimensionType="length"
                        unitSystem={unitSystem}
                        step={0.1}
                      />
                      <DimensionInput
                        id={`pc-exc-${cap.id}`}
                        label="Pit Depth"
                        value={cap.excavationDepthM}
                        onChange={(v) => updatePileCap(cap.id, { excavationDepthM: v })}
                        dimensionType="length"
                        unitSystem={unitSystem}
                        step={0.1}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      <DimensionInput
                        id={`pc-bt-${cap.id}`}
                        label="Blinding Thk"
                        value={cap.blindingThicknessM}
                        onChange={(v) => updatePileCap(cap.id, { blindingThicknessM: v })}
                        dimensionType="length"
                        unitSystem={unitSystem}
                        step={0.025}
                      />
                      <div className="space-y-1.5">
                        <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
                          Blinding Mix
                        </label>
                        <select
                          value={cap.blindingMixId}
                          onChange={(e) =>
                            updatePileCap(cap.id, { blindingMixId: e.target.value })
                          }
                          className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-mono text-slate-900 dark:text-slate-100"
                        >
                          {standards.mixRatios.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <DimensionInput
                        id={`pc-ct-${cap.id}`}
                        label="Cap Thickness"
                        value={cap.capThicknessM}
                        onChange={(v) => updatePileCap(cap.id, { capThicknessM: v })}
                        dimensionType="length"
                        unitSystem={unitSystem}
                        step={0.05}
                      />
                      <div className="space-y-1.5">
                        <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
                          Cap RC Mix
                        </label>
                        <select
                          value={cap.concreteMixId}
                          onChange={(e) =>
                            updatePileCap(cap.id, { concreteMixId: e.target.value })
                          }
                          className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-mono text-slate-900 dark:text-slate-100"
                        >
                          {standards.mixRatios.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 pt-3 border-t border-slate-200/80 dark:border-slate-700/80">
                      <div className="space-y-1.5">
                        <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
                          Bottom Mat
                        </label>
                        <select
                          value={cap.bottomBarSize}
                          onChange={(e) =>
                            updatePileCap(cap.id, {
                              bottomBarSize: e.target.value as 'Y12' | 'Y16' | 'Y20',
                            })
                          }
                          className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-mono text-slate-900 dark:text-slate-100"
                        >
                          <option value="Y12">Y12</option>
                          <option value="Y16">Y16</option>
                          <option value="Y20">Y20</option>
                        </select>
                      </div>
                      <DimensionInput
                        id={`pc-bsp-${cap.id}`}
                        label="Bottom Sp."
                        value={cap.bottomSpacingMm}
                        onChange={(v) =>
                          updatePileCap(cap.id, { bottomSpacingMm: Math.max(80, v) })
                        }
                        dimensionType="count"
                        customUnit="mm"
                        unitSystem={unitSystem}
                        step={25}
                        decimals={0}
                      />
                      <DimensionInput
                        id={`pc-st-cnt-${cap.id}`}
                        label="Starters / Cap"
                        value={cap.starterBarsPerCap}
                        onChange={(v) =>
                          updatePileCap(cap.id, {
                            starterBarsPerCap: Math.max(0, Math.round(v)),
                          })
                        }
                        dimensionType="count"
                        customUnit="bars"
                        unitSystem={unitSystem}
                        step={2}
                        decimals={0}
                      />
                      <div className="space-y-1.5">
                        <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
                          Starter Bar
                        </label>
                        <select
                          value={cap.starterBarSize}
                          onChange={(e) =>
                            updatePileCap(cap.id, {
                              starterBarSize: e.target.value as 'Y12' | 'Y16' | 'Y20',
                            })
                          }
                          className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-mono text-slate-900 dark:text-slate-100"
                        >
                          <option value="Y12">Y12</option>
                          <option value="Y16">Y16</option>
                          <option value="Y20">Y20</option>
                        </select>
                      </div>
                      <DimensionInput
                        id={`pc-st-len-${cap.id}`}
                        label="Starter Len"
                        value={cap.starterBarLengthM}
                        onChange={(v) => updatePileCap(cap.id, { starterBarLengthM: v })}
                        dimensionType="length"
                        unitSystem={unitSystem}
                        step={0.1}
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-4">
                      <label className="inline-flex items-center gap-2.5 min-h-[36px] text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={cap.topMat}
                          onChange={(e) => updatePileCap(cap.id, { topMat: e.target.checked })}
                          className="w-4 h-4 rounded border-slate-300 text-amber-600"
                        />
                        <span>Include Top Reinforcement Mat</span>
                      </label>
                      {cap.topMat && (
                        <div className="flex items-center gap-2">
                          <select
                            value={cap.topBarSize}
                            onChange={(e) =>
                              updatePileCap(cap.id, {
                                topBarSize: e.target.value as 'Y12' | 'Y16',
                              })
                            }
                            className="min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-mono text-slate-900 dark:text-slate-100"
                          >
                            <option value="Y12">Y12</option>
                            <option value="Y16">Y16</option>
                          </select>
                          <input
                            type="number"
                            value={cap.topSpacingMm}
                            step={25}
                            min={100}
                            onChange={(e) =>
                              updatePileCap(cap.id, {
                                topSpacingMm: Math.max(100, parseFloat(e.target.value) || 200),
                              })
                            }
                            className="w-24 min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
                          />
                          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                            mm
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </section>

      {/* Step 5: Foundation Blockwork */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
              3. Foundation Blockwork (Dwarf Walls)
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              Substructure block courses rising from footing concrete to damp-proof / oversite level.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {totalStripRunM > 0 && (
              <button
                type="button"
                onClick={handleSyncStripLengthsToWalls}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-sm font-semibold cursor-pointer"
                title="Sync wall length to total strip trench run"
              >
                <RefreshCw className="w-4 h-4" />
                <span>
                  Sync Strip Run ({mToDisplay(totalStripRunM, unitSystem, 1)}
                  {lengthUnitLabel(unitSystem)})
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={addWall}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-slate-900 dark:bg-amber-600 hover:bg-slate-800 dark:hover:bg-amber-500 text-white text-sm font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Wall Run</span>
            </button>
          </div>
        </div>

        {foundation.foundationWalls.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-sm text-slate-500 dark:text-slate-400">
            No foundation blockwork added. Add a substructure wall run if raising dwarf walls above footings.
          </div>
        ) : (
          <div className="space-y-4">
            {foundation.foundationWalls.map((wall) => {
              const effHeightM = wall.courses * courseHeightM;
              return (
                <div
                  key={wall.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/40 p-4 sm:p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <input
                      type="text"
                      value={wall.label}
                      onChange={(e) => updateWall(wall.id, { label: e.target.value })}
                      className="flex-1 min-w-[200px] min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100"
                    />
                    <div className="flex items-center gap-2">
                      {wall.fromPlanReader && (
                        <span className="font-mono text-xs font-semibold text-sky-700 dark:text-sky-300 whitespace-nowrap">
                          · From Plan
                        </span>
                      )}
                      <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5">
                        H = {mToDisplay(effHeightM, unitSystem, 2)} {lengthUnitLabel(unitSystem)}
                      </span>
                      <button
                        type="button"
                        onClick={() => duplicateWall(wall)}
                        className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeWall(wall.id)}
                        className="min-h-[44px] min-w-[44px] rounded-xl border border-red-200 dark:border-rose-900/70 bg-white dark:bg-slate-900 hover:bg-red-50 dark:hover:bg-rose-950/60 text-red-600 dark:text-rose-400 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <DimensionInput
                      id={`fw-len-${wall.id}`}
                      label="Wall Length"
                      value={wall.lengthM}
                      onChange={(v) => updateWall(wall.id, { lengthM: v })}
                      dimensionType="length"
                      unitSystem={unitSystem}
                      step={1}
                    />
                    <DimensionInput
                      id={`fw-crs-${wall.id}`}
                      label="Block Courses"
                      value={wall.courses}
                      onChange={(v) =>
                        updateWall(wall.id, { courses: Math.max(1, Math.round(v)) })
                      }
                      dimensionType="count"
                      customUnit="crs"
                      unitSystem={unitSystem}
                      min={1}
                      step={1}
                      decimals={0}
                    />
                    <div className="space-y-1.5">
                      <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
                        Block Size
                      </label>
                      <select
                        value={wall.blockSize}
                        onChange={(e) =>
                          updateWall(wall.id, { blockSize: e.target.value as BlockSize })
                        }
                        className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100"
                      >
                        <option value="9inch">9&quot; (225mm)</option>
                        <option value="6inch">6&quot; (150mm)</option>
                        <option value="5inch">5&quot; (125mm)</option>
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
                        Block Type
                      </label>
                      <select
                        value={wall.blockKind}
                        onChange={(e) =>
                          updateWall(wall.id, { blockKind: e.target.value as BlockKind })
                        }
                        className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100"
                      >
                        <option value="solid">Solid (Filled)</option>
                        <option value="hollow">Hollow Sandcrete</option>
                      </select>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Step 6: Hardcore, Anti-Termite, DPM, BRC & Oversite Concrete */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
              4. Hardcore, DPM, BRC Mesh &amp; Oversite Slab
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              Add oversite slab zones (Main Slab, Veranda, Garage) with soil poisoning, DPM &amp; BRC wire mesh.
            </p>
          </div>
          <button
            type="button"
            onClick={addSlab}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-slate-900 dark:bg-amber-600 hover:bg-slate-800 dark:hover:bg-amber-500 text-white text-sm font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Floor Slab</span>
          </button>
        </div>

        {foundation.floorSlabs.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-sm text-slate-500 dark:text-slate-400">
            No oversite floor slabs added yet. Tap &ldquo;Add Floor Slab&rdquo; to enter German floor, hardcore, and DPM quantities.
          </div>
        ) : (
          <div className="space-y-4">
            {foundation.floorSlabs.map((slab) => (
            <div
              key={slab.id}
              className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/40 p-4 sm:p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <input
                  type="text"
                  value={slab.label}
                  onChange={(e) => updateSlab(slab.id, { label: e.target.value })}
                  className="flex-1 min-w-[200px] min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100"
                />
                <div className="flex items-center gap-2">
                  {slab.fromPlanReader && (
                    <span className="font-mono text-xs font-semibold text-sky-700 dark:text-sky-300 whitespace-nowrap">
                      · From Plan
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => duplicateSlab(slab)}
                    className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeSlab(slab.id)}
                    className="min-h-[44px] min-w-[44px] rounded-xl border border-red-200 dark:border-rose-900/70 bg-white dark:bg-slate-900 hover:bg-red-50 dark:hover:bg-rose-950/60 text-red-600 dark:text-rose-400 flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <DimensionInput
                  id={`fs-area-${slab.id}`}
                  label="Slab Area"
                  value={slab.areaM2}
                  onChange={(v) => updateSlab(slab.id, { areaM2: v })}
                  dimensionType="area"
                  unitSystem={unitSystem}
                  step={5}
                />
                <DimensionInput
                  id={`fs-hc-${slab.id}`}
                  label="Hardcore Thk"
                  value={slab.hardcoreThicknessM}
                  onChange={(v) => updateSlab(slab.id, { hardcoreThicknessM: v })}
                  dimensionType="length"
                  unitSystem={unitSystem}
                  step={0.05}
                />
                <DimensionInput
                  id={`fs-ov-${slab.id}`}
                  label="German Floor Thk"
                  value={slab.oversiteThicknessM}
                  onChange={(v) => updateSlab(slab.id, { oversiteThicknessM: v })}
                  dimensionType="length"
                  unitSystem={unitSystem}
                  step={0.025}
                />
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
                    Oversite Mix
                  </label>
                  <select
                    value={slab.concreteMixId}
                    onChange={(e) => updateSlab(slab.id, { concreteMixId: e.target.value })}
                    className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-mono text-slate-900 dark:text-slate-100"
                  >
                    {standards.mixRatios.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-3 border-t border-slate-200/80 dark:border-slate-700/80">
                <label className="inline-flex items-center gap-2.5 min-h-[36px] text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={slab.includeAntiTermite}
                    onChange={(e) =>
                      updateSlab(slab.id, { includeAntiTermite: e.target.checked })
                    }
                    className="w-4 h-4 rounded border-slate-300 text-amber-600"
                  />
                  <span>Anti-Termite Treatment</span>
                </label>
                {slab.includeAntiTermite && (
                  <div className="inline-flex items-center gap-2">
                    <input
                      type="number"
                      step="0.05"
                      min="0.05"
                      value={slab.antiTermiteLitersPerM2}
                      onChange={(e) =>
                        updateSlab(slab.id, {
                          antiTermiteLitersPerM2: Math.max(
                            0.05,
                            parseFloat(e.target.value) || 0.2
                          ),
                        })
                      }
                      className="w-20 min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
                    />
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                      L/m²
                    </span>
                  </div>
                )}

                <label className="inline-flex items-center gap-2.5 min-h-[36px] text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={slab.includeDPM}
                    onChange={(e) => updateSlab(slab.id, { includeDPM: e.target.checked })}
                    className="w-4 h-4 rounded border-slate-300 text-amber-600"
                  />
                  <span>DPM Membrane (+10% lap)</span>
                </label>

                <label className="inline-flex items-center gap-2.5 min-h-[36px] text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={slab.includeBRCMesh}
                    onChange={(e) => updateSlab(slab.id, { includeBRCMesh: e.target.checked })}
                    className="w-4 h-4 rounded border-slate-300 text-amber-600"
                  />
                  <span>BRC Wire Mesh</span>
                </label>
              </div>
            </div>
            ))}
          </div>
        )}
      </section>

      <MiscItemsSection
        title="Substructure Custom & Site Items"
        items={foundation.miscItems}
        currencySymbol={currencySymbol}
        onChange={(miscItems) => onChange({ ...foundation, miscItems })}
      />

      <PhaseSummaryCard
        estimate={estimate}
        currencySymbol={currencySymbol}
        wastagePercent={standards.wastageConcretePct}
        onOverrideItem={onOverrideItem}
      />
    </div>
  );
};
