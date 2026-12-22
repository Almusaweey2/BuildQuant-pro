import React, { useState } from 'react';
import { Copy, Plus, ScanLine, Trash2 } from 'lucide-react';
import type {
  EngineeringStandards,
  LineItemOverride,
  PhaseEstimate,
  RoofInputs,
  RoofMemberSize,
  RoofPitchMode,
  RoofShape,
  RoofSheetType,
  RoofWing,
  TrussMaterial,
  UnitSystem,
} from '../../types/estimation';
import { calculateRoofWingGeometry } from '../../utils/calculator';
import { createDefaultRoofWing, uid } from '../../utils/defaults';
import {
  areaUnitLabel,
  formatCurrency,
  lengthUnitLabel,
  m2ToDisplay,
  mToDisplay,
} from '../../utils/units';
import { DimensionInput } from '../DimensionInput';
import { MiscItemsSection } from '../MiscItemsSection';
import { PageHeader } from '../PageHeader';
import { PhaseSummaryCard } from '../PhaseSummaryCard';

interface RoofPhaseProps {
  stepNum?: string;
  roof: RoofInputs;
  standards: EngineeringStandards;
  unitSystem: UnitSystem;
  currencySymbol: string;
  estimate: PhaseEstimate;
  onChange: (updated: RoofInputs) => void;
  onOverrideItem: (itemId: string, override: LineItemOverride | null) => void;
  onOpenPlanReader?: () => void;
}

const MEMBER_SIZE_OPTIONS: { value: RoofMemberSize; label: string }[] = [
  { value: '2x6', label: '2×6 Timber' },
  { value: '2x4', label: '2×4 Timber' },
  { value: '2x3', label: '2×3 Timber' },
  { value: '2x2', label: '2×2 Timber' },
  { value: 'steel_truss', label: 'Steel Truss' },
  { value: 'steel_purlin', label: 'Steel Z-Purlin' },
];

export const RoofPhase: React.FC<RoofPhaseProps> = ({
  stepNum = '07',
  roof,
  standards,
  unitSystem,
  currencySymbol,
  estimate,
  onChange,
  onOverrideItem,
  onOpenPlanReader,
}) => {
  const [selectedWingIdx, setSelectedWingIdx] = useState(0);
  const safeIdx = Math.min(selectedWingIdx, Math.max(0, roof.wings.length - 1));
  const activeWing: RoofWing | undefined = roof.wings[safeIdx];
  const activeGeom = activeWing ? calculateRoofWingGeometry(activeWing) : null;

  const updateWing = (patch: Partial<RoofWing>) => {
    if (!activeWing) return;
    const nextWings = roof.wings.map((w, i) => (i === safeIdx ? { ...w, ...patch } : w));
    onChange({ ...roof, wings: nextWings });
  };

  const addNewWing = (presetName?: string) => {
    const created = createDefaultRoofWing(roof.wings.length);
    if (presetName) created.label = presetName;
    onChange({ ...roof, wings: [...roof.wings, created] });
    setSelectedWingIdx(roof.wings.length);
  };

  const duplicateWing = () => {
    if (!activeWing) return;
    const clone: RoofWing = {
      ...activeWing,
      id: uid('wing'),
      label: `${activeWing.label} (Copy)`,
    };
    onChange({ ...roof, wings: [...roof.wings, clone] });
    setSelectedWingIdx(roof.wings.length);
  };

  const removeWing = () => {
    if (!activeWing) return;
    const nextWings = roof.wings.filter((_, i) => i !== safeIdx);
    onChange({ ...roof, wings: nextWings });
    setSelectedWingIdx(Math.max(0, safeIdx - 1));
  };

  const switchTrussMaterial = (mat: TrussMaterial) => {
    if (mat === 'steel') {
      updateWing({
        trussMaterial: 'steel',
        marketLengthM: 6.0,
        tieBeamSize: 'steel_truss',
        rafterSize: 'steel_truss',
        kingPostSize: 'steel_truss',
        strutSize: 'steel_truss',
        wallPlateSize: 'steel_truss',
        purlinSize: 'steel_purlin',
      });
    } else {
      updateWing({
        trussMaterial: 'timber',
        marketLengthM: 3.6,
        tieBeamSize: '2x6',
        rafterSize: '2x4',
        kingPostSize: '2x4',
        strutSize: '2x3',
        wallPlateSize: '2x4',
        purlinSize: '2x3',
      });
    }
  };

  const memberList = activeGeom
    ? [
        activeGeom.members.tieBeam,
        activeGeom.members.rafter,
        activeGeom.members.kingPost,
        activeGeom.members.strut,
        activeGeom.members.wallPlate,
        activeGeom.members.purlin,
      ]
    : [];

  return (
    <div className="space-y-8">
      <PageHeader
        stepNum={stepNum}
        kicker="Trusses & Roofing Sheets"
        title="Roofing Geometry & Framing"
        description="Configure connected roof wings, pitch geometry, timber or steel truss members, market lengths, and roofing sheet overlap calculations."
        metricLabel="Roofing Stage Total"
        metricValue={formatCurrency(estimate.phaseTotal, currencySymbol)}
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            {activeWing && (
              <button
                type="button"
                onClick={duplicateWing}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                title="Duplicate current roof wing"
              >
                <Copy className="w-4 h-4" />
                <span>Duplicate Wing</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => addNewWing()}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Wing</span>
            </button>
          </div>
        }
      />

      {!activeWing || !activeGeom ? (
        <section className="bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-6 sm:p-8 text-center space-y-4">
          <div className="space-y-1.5 max-w-xl mx-auto">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
              No Roof Wings Configured ({formatCurrency(0, currencySymbol)})
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              Add a roof wing to calculate timber or steel trusses, purlins, and roofing sheets, or extract roof geometry directly from your Roof Plan in the Design Set Reader.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {['Main Roof Wing', 'Front Porch', 'Rear Veranda'].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => addNewWing(preset)}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{preset}</span>
              </button>
            ))}
            {onOpenPlanReader && (
              <button
                type="button"
                onClick={onOpenPlanReader}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-sm font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
              >
                <ScanLine className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>Scan Roof Plan</span>
              </button>
            )}
          </div>
        </section>
      ) : (
        <>

      {/* Section 1: Wing Selector & Active Wing Geometry */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-7 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
              1. Roof Wings &amp; Envelope Geometry
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              Select a wing to edit its footprint, roof shape, overhang, and pitch slope.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-500 dark:text-slate-400 font-medium">Quick Add:</span>
            {['Front Porch', 'Rear Veranda', 'Carport Wing', 'Roof Dormer'].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => addNewWing(preset)}
                className="min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold cursor-pointer"
              >
                + {preset}
              </button>
            ))}
          </div>
        </div>

        {/* Roof Wing Selector Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {roof.wings.map((w, idx) => (
            <button
              key={w.id}
              type="button"
              onClick={() => setSelectedWingIdx(idx)}
              className={`min-h-[44px] px-4 rounded-xl border text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                idx === safeIdx
                  ? 'border-slate-900 dark:border-amber-500 bg-slate-900 dark:bg-amber-600 text-white'
                  : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800/70 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200'
              }`}
            >
              {w.label}
            </button>
          ))}
        </div>

        {/* Active Wing Name & Delete */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="flex-1 max-w-md space-y-2">
            <div className="flex items-center gap-2.5">
              <label
                htmlFor="wing-label"
                className="text-sm font-semibold text-slate-800 dark:text-slate-200 block"
              >
                Active Wing Name
              </label>
              {activeWing.fromPlanReader && (
                <span className="font-mono text-xs font-semibold text-sky-700 dark:text-sky-300">
                  · From Plan Reader
                </span>
              )}
            </div>
            <input
              id="wing-label"
              type="text"
              value={activeWing.label}
              onChange={(e) => updateWing({ label: e.target.value, fromPlanReader: false })}
              className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-base font-medium text-slate-900 dark:text-slate-100"
            />
          </div>

          <button
            type="button"
            onClick={removeWing}
            className="inline-flex items-center justify-center gap-2 min-h-[48px] px-4 rounded-xl border border-red-200 dark:border-rose-900/70 bg-red-50 dark:bg-rose-950/50 hover:bg-red-100 dark:hover:bg-rose-950/80 text-sm font-semibold text-red-700 dark:text-rose-300 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>Remove Wing</span>
          </button>
        </div>

        {/* Roof Shape (5 Options) */}
        <div className="space-y-2.5">
          <span className="text-sm font-semibold text-slate-800 dark:text-slate-200 block">
            Roof Shape
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {(
              [
                { id: 'gable', label: 'Gable' },
                { id: 'hip', label: 'Hip' },
                { id: 'dutch_gable', label: 'Dutch Gable' },
                { id: 'mono', label: 'Mono-Pitch' },
                { id: 'flat_parapet', label: 'Flat Parapet' },
              ] as { id: RoofShape; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => updateWing({ roofShape: opt.id })}
                className={`min-h-[48px] px-3 rounded-xl border text-sm font-semibold cursor-pointer transition-colors ${
                  activeWing.roofShape === opt.id
                    ? 'border-slate-900 dark:border-amber-500 bg-slate-900 dark:bg-amber-600 text-white'
                    : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800/70 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Primary Geometry + Pitch */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <DimensionInput
            id={`rf-span-${safeIdx}`}
            label="Span (Width)"
            value={activeWing.spanM}
            onChange={(v) => updateWing({ spanM: v })}
            dimensionType="length"
            unitSystem={unitSystem}
            step={0.5}
          />
          <DimensionInput
            id={`rf-len-${safeIdx}`}
            label="Length"
            value={activeWing.lengthM}
            onChange={(v) => updateWing({ lengthM: v })}
            dimensionType="length"
            unitSystem={unitSystem}
            step={0.5}
          />
          <DimensionInput
            id={`rf-over-${safeIdx}`}
            label="Eaves Overhang"
            value={activeWing.overhangM}
            onChange={(v) => updateWing({ overhangM: v })}
            dimensionType="length"
            unitSystem={unitSystem}
            step={0.05}
          />

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Pitch</span>
              <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => updateWing({ pitchMode: 'degrees' as RoofPitchMode })}
                  className={`px-2 py-0.5 rounded font-semibold cursor-pointer ${
                    activeWing.pitchMode === 'degrees'
                      ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Deg°
                </button>
                <button
                  type="button"
                  onClick={() => updateWing({ pitchMode: 'rise_run' as RoofPitchMode })}
                  className={`px-2 py-0.5 rounded font-semibold cursor-pointer ${
                    activeWing.pitchMode === 'rise_run'
                      ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  X:12
                </button>
              </div>
            </div>
            {activeWing.pitchMode === 'rise_run' ? (
              <div className="relative">
                <input
                  type="number"
                  step="0.5"
                  min={0.5}
                  max={18}
                  value={activeWing.riseOver12}
                  onChange={(e) =>
                    updateWing({
                      riseOver12: Math.max(0.5, Math.min(18, parseFloat(e.target.value) || 5.6)),
                    })
                  }
                  className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 pl-3.5 pr-12 text-base font-mono tabular-nums text-slate-900 dark:text-slate-100"
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-500 dark:text-slate-400">
                  :12
                </span>
              </div>
            ) : (
              <div className="relative">
                <input
                  type="number"
                  step="1"
                  min={2}
                  max={60}
                  value={activeWing.pitchDegrees}
                  onChange={(e) =>
                    updateWing({
                      pitchDegrees: Math.max(2, Math.min(60, parseFloat(e.target.value) || 25)),
                    })
                  }
                  className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 pl-3.5 pr-12 text-base font-mono tabular-nums text-slate-900 dark:text-slate-100"
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-500 dark:text-slate-400">
                  deg
                </span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Section 2: Truss Framing & Member Sizes */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
              2. Truss Framing &amp; Member Sizes — {activeWing.label}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              Set structural truss material, spacing centers, standard market lengths, and timber/steel sections.
            </p>
          </div>
          <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 border border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={() => switchTrussMaterial('timber')}
              className={`min-h-[40px] px-4 rounded-lg text-sm font-semibold cursor-pointer ${
                activeWing.trussMaterial === 'timber'
                  ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Timber Trusses
            </button>
            <button
              type="button"
              onClick={() => switchTrussMaterial('steel')}
              className={`min-h-[40px] px-4 rounded-lg text-sm font-semibold cursor-pointer ${
                activeWing.trussMaterial === 'steel'
                  ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Steel Trusses
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <DimensionInput
            id={`rf-tsp-${safeIdx}`}
            label="Truss / Rafter Spacing"
            value={activeWing.trussSpacingM}
            onChange={(v) => updateWing({ trussSpacingM: Math.max(0.4, v) })}
            dimensionType="length"
            unitSystem={unitSystem}
            step={0.1}
          />
          <DimensionInput
            id={`rf-psp-${safeIdx}`}
            label="Purlin Spacing"
            value={activeWing.purlinSpacingM}
            onChange={(v) => updateWing({ purlinSpacingM: Math.max(0.3, v) })}
            dimensionType="length"
            unitSystem={unitSystem}
            step={0.1}
          />
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
              Market Standard Length
            </label>
            <select
              value={activeWing.marketLengthM}
              onChange={(e) => updateWing({ marketLengthM: parseFloat(e.target.value) || 3.6 })}
              className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-medium text-slate-900 dark:text-slate-100"
            >
              <option value={3.6}>3.6m (12ft Standard Timber)</option>
              <option value={4.8}>4.8m (16ft Long Timber)</option>
              <option value={6.0}>6.0m (Standard Steel Section)</option>
            </select>
          </div>
        </div>

        {/* Per-Member Size Selectors */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
          {(
            [
              { field: 'tieBeamSize', label: 'Tie Beam / Joist' },
              { field: 'rafterSize', label: 'Rafters & Hips' },
              { field: 'kingPostSize', label: 'King Post' },
              { field: 'strutSize', label: 'Struts & Webs' },
              { field: 'wallPlateSize', label: 'Wall Plate' },
              { field: 'purlinSize', label: 'Purlins / Battens' },
            ] as const
          ).map((m) => (
            <div key={m.field} className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
                {m.label}
              </label>
              <select
                value={activeWing[m.field]}
                onChange={(e) =>
                  updateWing({ [m.field]: e.target.value as RoofMemberSize })
                }
                className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100"
              >
                {MEMBER_SIZE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      </section>

      {/* Section 3: Roofing Sheet Specifications & Geometry Breakdown */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-7 space-y-6">
        <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
            3. Roofing Sheets, Flashings &amp; Breakdown — {activeWing.label}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Select cladding profile, effective sheet coverage, overlaps, valley lengths, and review live timber/steel quantities.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            { id: 'longspan_alu' as RoofSheetType, label: 'Longspan Aluminum' },
            { id: 'stone_coated' as RoofSheetType, label: 'Stone-Coated Tiles' },
            { id: 'corrugated' as RoofSheetType, label: 'Corrugated Zinc' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => updateWing({ sheetType: opt.id })}
              className={`min-h-[48px] px-4 rounded-xl border text-sm font-semibold cursor-pointer transition-colors ${
                activeWing.sheetType === opt.id
                  ? 'border-amber-600 dark:border-amber-500 bg-amber-50 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300'
                  : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800/70 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <DimensionInput
            id={`rf-sw-${safeIdx}`}
            label="Sheet Cover W"
            value={activeWing.sheetEffectiveWidthM}
            onChange={(v) => updateWing({ sheetEffectiveWidthM: Math.max(0.3, v) })}
            dimensionType="length"
            unitSystem={unitSystem}
            step={0.05}
          />
          <DimensionInput
            id={`rf-sl-${safeIdx}`}
            label="Sheet Length"
            value={activeWing.sheetStandardLengthM}
            onChange={(v) => updateWing({ sheetStandardLengthM: Math.max(1.0, v) })}
            dimensionType="length"
            unitSystem={unitSystem}
            step={0.2}
          />
          <DimensionInput
            id={`rf-so-${safeIdx}`}
            label="End Overlap"
            value={activeWing.sheetEndOverlapM}
            onChange={(v) => updateWing({ sheetEndOverlapM: Math.max(0, v) })}
            dimensionType="length"
            unitSystem={unitSystem}
            step={0.05}
          />
          <DimensionInput
            id={`rf-val-${safeIdx}`}
            label="Valley Run"
            value={activeWing.valleyLengthM}
            onChange={(v) => updateWing({ valleyLengthM: Math.max(0, v) })}
            dimensionType="length"
            unitSystem={unitSystem}
            step={0.5}
          />
          <DimensionInput
            id={`rf-fls-${safeIdx}`}
            label="Flashing Run"
            value={activeWing.flashingLengthM}
            onChange={(v) => updateWing({ flashingLengthM: Math.max(0, v) })}
            dimensionType="length"
            unitSystem={unitSystem}
            step={0.5}
          />
        </div>

        {/* Wing Geometry Summary & Member Lengths Table */}
        <div className="rounded-xl bg-slate-900 dark:bg-slate-950 text-white border border-slate-800 p-5 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
            <div>
              <div className="text-slate-400 text-xs">
                Sloped Area (Pitch {activeGeom.effectivePitchDegrees.toFixed(1)}°)
              </div>
              <div className="font-mono tabular-nums font-bold text-lg text-white mt-0.5">
                {m2ToDisplay(activeGeom.slopedAreaM2, unitSystem, 1)} {areaUnitLabel(unitSystem)}
              </div>
            </div>
            <div>
              <div className="text-slate-400 text-xs">Est. Sheets Needed</div>
              <div className="font-mono tabular-nums font-bold text-lg text-emerald-400 mt-0.5">
                {activeGeom.sheetCount} sheets ({activeGeom.trussCount} trusses)
              </div>
            </div>
            <div>
              <div className="text-slate-400 text-xs">Ridge / Hip Run</div>
              <div className="font-mono tabular-nums font-bold text-lg text-white mt-0.5">
                {mToDisplay(activeGeom.ridgeCapMeters, unitSystem, 1)} {lengthUnitLabel(unitSystem)}
              </div>
            </div>
            <div>
              <div className="text-slate-400 text-xs">Fascia Perimeter</div>
              <div className="font-mono tabular-nums font-bold text-lg text-amber-300 mt-0.5">
                {mToDisplay(activeGeom.fasciaMeters, unitSystem, 1)} {lengthUnitLabel(unitSystem)}
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800">
            <div className="text-xs sm:text-sm font-semibold text-slate-300 mb-3">
              {activeWing.label} — Truss &amp; Purlin Breakdown (@{' '}
              {mToDisplay(activeWing.marketLengthM, unitSystem, 1)}
              {lengthUnitLabel(unitSystem)} market lengths)
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm text-left">
                <thead>
                  <tr className="text-slate-400 border-b border-slate-800">
                    <th className="py-2 pr-3 font-medium">Structural Member</th>
                    <th className="py-2 px-3 font-medium">Section</th>
                    <th className="py-2 px-3 font-medium text-right">
                      Linear ({lengthUnitLabel(unitSystem)})
                    </th>
                    <th className="py-2 pl-3 font-medium text-right">Market Pcs</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {memberList.map((m) => (
                    <tr key={m.memberName}>
                      <td className="py-2.5 pr-3 text-slate-200">{m.memberName}</td>
                      <td className="py-2.5 px-3 font-mono text-amber-300">
                        {m.size.replace('_', ' ')}
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-right text-white">
                        {mToDisplay(m.linearMeters, unitSystem, 1)} {lengthUnitLabel(unitSystem)}
                      </td>
                      <td className="py-2.5 pl-3 font-mono tabular-nums text-right font-bold text-emerald-400">
                        {m.marketPieces} pcs
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>
        </>
      )}

      <MiscItemsSection
        title="Roofing Custom Items (Rainwater Goods, Gutter Brackets, etc.)"
        items={roof.miscItems}
        currencySymbol={currencySymbol}
        onChange={(miscItems) => onChange({ ...roof, miscItems })}
      />

      <PhaseSummaryCard
        estimate={estimate}
        currencySymbol={currencySymbol}
        wastagePercent={standards.wastageRoofingPct}
        onOverrideItem={onOverrideItem}
      />
    </div>
  );
};
