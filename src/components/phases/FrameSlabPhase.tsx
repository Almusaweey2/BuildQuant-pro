import React, { useState } from 'react';
import { Copy, Plus, ScanLine, Trash2 } from 'lucide-react';
import type {
  EngineeringStandards,
  FrameBeamRow,
  FrameColumnRow,
  FrameInputs,
  FrameScheduleSummary,
  FrameSlabRow,
  FrameStaircaseRow,
  LineItemOverride,
  PhaseEstimate,
  UnitSystem,
} from '../../types/estimation';
import { calculateStaircaseGeometry } from '../../utils/calculator';
import {
  createBeamRow,
  createColumnRow,
  createFrameSlabRow,
  createStaircaseRow,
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

interface FrameSlabPhaseProps {
  stepNum?: string;
  frame: FrameInputs;
  standards: EngineeringStandards;
  schedule: FrameScheduleSummary;
  totalConcreteVolM3: number;
  unitSystem: UnitSystem;
  currencySymbol: string;
  estimate: PhaseEstimate;
  onChange: (updated: FrameInputs) => void;
  onOverrideItem: (itemId: string, override: LineItemOverride | null) => void;
  onOpenPlanReader?: () => void;
}

type FrameSectionFilter = 'all' | 'columns' | 'beams' | 'slabs' | 'staircases';

export const FrameSlabPhase: React.FC<FrameSlabPhaseProps> = ({
  stepNum = '05',
  frame,
  standards,
  schedule,
  totalConcreteVolM3,
  unitSystem,
  currencySymbol,
  estimate,
  onChange,
  onOverrideItem,
  onOpenPlanReader,
}) => {
  const [sectionFilter, setSectionFilter] = useState<FrameSectionFilter>('all');

  // --- Columns ---
  const updateCol = (id: string, patch: Partial<FrameColumnRow>) =>
    onChange({
      ...frame,
      columnGroups: frame.columnGroups.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    });
  const addCol = () =>
    onChange({
      ...frame,
      columnGroups: [
        ...frame.columnGroups,
        createColumnRow(
          `C${frame.columnGroups.length + 1}`,
          `Column Group C${frame.columnGroups.length + 1}`
        ),
      ],
    });
  const duplicateCol = (row: FrameColumnRow) =>
    onChange({
      ...frame,
      columnGroups: [
        ...frame.columnGroups,
        {
          ...row,
          id: uid('col'),
          typeTag: `${row.typeTag}*`,
          label: `${row.label} (Copy)`,
        },
      ],
    });
  const removeCol = (id: string) =>
    onChange({ ...frame, columnGroups: frame.columnGroups.filter((r) => r.id !== id) });

  // --- Beams ---
  const updateBeam = (id: string, patch: Partial<FrameBeamRow>) =>
    onChange({
      ...frame,
      beamGroups: frame.beamGroups.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    });
  const addBeam = (level: FrameBeamRow['beamLevel'] = 'floor') => {
    const tagPrefix = level === 'ground' ? 'GB' : level === 'roof' ? 'RB' : 'B';
    const levelLabel =
      level === 'ground'
        ? 'Ground / Tie Beams'
        : level === 'roof'
        ? 'Roof Ring Beams'
        : 'Floor Suspended Beams';
    onChange({
      ...frame,
      beamGroups: [
        ...frame.beamGroups,
        createBeamRow(`${tagPrefix}${frame.beamGroups.length + 1}`, level, levelLabel),
      ],
    });
  };
  const duplicateBeam = (row: FrameBeamRow) =>
    onChange({
      ...frame,
      beamGroups: [
        ...frame.beamGroups,
        {
          ...row,
          id: uid('beam'),
          typeTag: `${row.typeTag}*`,
          label: `${row.label} (Copy)`,
        },
      ],
    });
  const removeBeam = (id: string) =>
    onChange({ ...frame, beamGroups: frame.beamGroups.filter((r) => r.id !== id) });

  // --- Slabs ---
  const updateSlab = (id: string, patch: Partial<FrameSlabRow>) =>
    onChange({
      ...frame,
      slabGroups: frame.slabGroups.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    });
  const addSlab = () =>
    onChange({
      ...frame,
      slabGroups: [
        ...frame.slabGroups,
        createFrameSlabRow(`Suspended Slab Level ${frame.slabGroups.length + 1}`),
      ],
    });
  const duplicateSlab = (row: FrameSlabRow) =>
    onChange({
      ...frame,
      slabGroups: [
        ...frame.slabGroups,
        { ...row, id: uid('slab'), label: `${row.label} (Copy)` },
      ],
    });
  const removeSlab = (id: string) =>
    onChange({ ...frame, slabGroups: frame.slabGroups.filter((r) => r.id !== id) });

  // --- Staircases ---
  const updateStair = (id: string, patch: Partial<FrameStaircaseRow>) =>
    onChange({
      ...frame,
      staircases: frame.staircases.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    });
  const addStair = () =>
    onChange({
      ...frame,
      staircases: [
        ...frame.staircases,
        createStaircaseRow(`Staircase ${frame.staircases.length + 1}`),
      ],
    });
  const duplicateStair = (row: FrameStaircaseRow) =>
    onChange({
      ...frame,
      staircases: [
        ...frame.staircases,
        { ...row, id: uid('stair'), label: `${row.label} (Copy)` },
      ],
    });
  const removeStair = (id: string) =>
    onChange({ ...frame, staircases: frame.staircases.filter((r) => r.id !== id) });

  const showSection = (sec: Exclude<FrameSectionFilter, 'all'>) =>
    sectionFilter === 'all' || sectionFilter === sec;

  const isEmptyFrame =
    frame.columnGroups.length === 0 &&
    frame.beamGroups.length === 0 &&
    frame.slabGroups.length === 0 &&
    frame.staircases.length === 0 &&
    frame.miscItems.length === 0;

  return (
    <div className="space-y-8">
      <PageHeader
        stepNum={stepNum}
        kicker="Superstructure RC & Steel"
        title="Structural Frame & Slab"
        description="Size RC columns or steel stanchions, ground/floor/roof beams, suspended decking slabs, and RC staircases with a live BS 4449 Bar Bending Schedule."
        metricLabel="Frame Stage Total"
        metricValue={formatCurrency(estimate.phaseTotal, currencySymbol)}
      />

      {isEmptyFrame && (
        <section className="bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
              Structural Frame Is Currently {formatCurrency(0, currencySymbol)}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              No columns, beams, suspended slabs, or staircases have been added yet. Add structural members below or extract them from your design set.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={addCol}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Column Type</span>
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

      {/* Bar Bending Schedule (BBS) & Formwork Summary */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
              Structural Concrete, Rebar &amp; Formwork Overview
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              BS 4449 reinforcement lengths, binding wire, marine boards, and decking props aggregated across all members.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'all' as FrameSectionFilter, label: 'All Members' },
              {
                id: 'columns' as FrameSectionFilter,
                label: `Columns (${frame.columnGroups.length})`,
              },
              {
                id: 'beams' as FrameSectionFilter,
                label: `Beams (${frame.beamGroups.length})`,
              },
              {
                id: 'slabs' as FrameSectionFilter,
                label: `Slabs (${frame.slabGroups.length})`,
              },
              {
                id: 'staircases' as FrameSectionFilter,
                label: `Stairs (${frame.staircases.length})`,
              },
            ].map((tab) => {
              const active = sectionFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSectionFilter(tab.id)}
                  className={`min-h-[40px] px-3.5 rounded-xl text-xs sm:text-sm font-semibold border cursor-pointer transition-colors ${
                    active
                      ? 'bg-slate-900 dark:bg-amber-600 border-slate-900 dark:border-amber-500 text-white'
                      : 'bg-white dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-4">
            <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              RC Concrete
            </div>
            <div className="text-lg font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100 mt-1">
              {m3ToDisplay(totalConcreteVolM3, unitSystem, 2)} {volumeUnitLabel(unitSystem)}
            </div>
            <div className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-1">
              All frame members
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-4">
            <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              Steel Tonnage
            </div>
            <div className="text-lg font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100 mt-1">
              {schedule.totalSteelTons.toFixed(2)} t
            </div>
            <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-1">
              {Math.round(schedule.totalSteelKg).toLocaleString('en-US')} kg ·{' '}
              {schedule.totalRebarLengths} bars
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-4">
            <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              Binding Wire
            </div>
            <div className="text-lg font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100 mt-1">
              {schedule.bindingWireKg} kg
            </div>
            <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-1">
              ≈ {schedule.bindingWireRolls25Kg} rolls (25kg)
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-4">
            <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              Shuttering &amp; Props
            </div>
            <div className="text-lg font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100 mt-1">
              {m2ToDisplay(schedule.totalFormworkM2, unitSystem, 0)} {areaUnitLabel(unitSystem)}
            </div>
            <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-1">
              {schedule.marineBoardSheets} boards · {schedule.propsCount} props
            </div>
          </div>
        </div>

        {schedule.bbsRows.length > 0 && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="bg-slate-900 dark:bg-slate-950 text-white px-4 py-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800">
              <span className="text-sm font-semibold">Bar Bending Schedule (BBS) Summary</span>
              <span className="text-xs font-mono text-amber-400">
                {standards.rebarStandardLengthM}m lengths · +{standards.rebarLapHookPercent}% lap
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="text-left font-semibold px-4 py-2.5">Bar</th>
                    <th className="text-right font-semibold px-3 py-2.5">Net (m)</th>
                    <th className="text-right font-semibold px-3 py-2.5">Incl. Lap</th>
                    <th className="text-right font-semibold px-3 py-2.5">
                      {standards.rebarStandardLengthM}m Bars
                    </th>
                    <th className="text-right font-semibold px-3 py-2.5">Wt (kg)</th>
                    <th className="text-right font-semibold px-4 py-2.5">Tons</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono tabular-nums">
                  {schedule.bbsRows.map((row) => (
                    <tr
                      key={row.diameter}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-4 py-2.5 font-bold text-slate-900 dark:text-slate-100">
                        {row.diameter}
                      </td>
                      <td className="px-3 py-2.5 text-right text-slate-600 dark:text-slate-400">
                        {Math.round(row.rawMeters).toLocaleString('en-US')}
                      </td>
                      <td className="px-3 py-2.5 text-right text-slate-700 dark:text-slate-300">
                        {Math.round(row.withLapMeters).toLocaleString('en-US')}
                      </td>
                      <td className="px-3 py-2.5 text-right font-semibold text-amber-700 dark:text-amber-400">
                        {row.lengthsCount.toLocaleString('en-US')}
                      </td>
                      <td className="px-3 py-2.5 text-right text-slate-700 dark:text-slate-300">
                        {Math.round(row.totalWeightKg).toLocaleString('en-US')}
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold text-slate-900 dark:text-slate-100">
                        {row.totalWeightTons.toFixed(3)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-slate-50 dark:bg-slate-800/60 border-t border-slate-200 dark:border-slate-800 font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100">
                  <tr>
                    <td className="px-4 py-2.5" colSpan={3}>
                      Total Frame Steel (incl. {standards.wastageRebarPct}% waste)
                    </td>
                    <td className="px-3 py-2.5 text-right text-amber-700 dark:text-amber-400">
                      {schedule.totalRebarLengths.toLocaleString('en-US')}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      {Math.round(schedule.totalSteelKg).toLocaleString('en-US')}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      {schedule.totalSteelTons.toFixed(3)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
            <div className="bg-slate-50/80 dark:bg-slate-800/40 border-t border-slate-200 dark:border-slate-800 px-4 py-2.5 flex flex-wrap gap-x-5 gap-y-1 text-xs font-mono text-slate-600 dark:text-slate-400">
              <span>
                Col FW: {m2ToDisplay(schedule.columnFormworkM2, unitSystem, 1)}{' '}
                {areaUnitLabel(unitSystem)}
              </span>
              <span>
                Beam FW: {m2ToDisplay(schedule.beamFormworkM2, unitSystem, 1)}{' '}
                {areaUnitLabel(unitSystem)}
              </span>
              <span>
                Slab FW: {m2ToDisplay(schedule.slabFormworkM2, unitSystem, 1)}{' '}
                {areaUnitLabel(unitSystem)}
              </span>
              <span>
                Stair FW: {m2ToDisplay(schedule.stairFormworkM2, unitSystem, 1)}{' '}
                {areaUnitLabel(unitSystem)}
              </span>
              <span>
                Timber: {schedule.timber2x4Lengths}×(2×4) · {schedule.timber2x3Lengths}×(2×3)
              </span>
            </div>
          </div>
        )}
      </section>

      {/* 1. Columns / Stanchions */}
      {showSection('columns') && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
                1. Columns &amp; Stanchions
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                Add RC column types (C1, C2) or structural steel H/I stanchions with stirrup specs.
              </p>
            </div>
            <button
              type="button"
              onClick={addCol}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Column Type</span>
            </button>
          </div>

          {frame.columnGroups.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-sm text-slate-500 dark:text-slate-400">
              No columns added yet.
            </div>
          ) : (
            <div className="space-y-4">
              {frame.columnGroups.map((col) => {
                const concVol =
                  col.materialType === 'rc'
                    ? col.count * col.widthM * col.depthM * col.heightM
                    : 0;
                const fwArea =
                  col.materialType === 'rc'
                    ? col.count * 2 * (col.widthM + col.depthM) * col.heightM
                    : 0;
                return (
                  <div
                    key={col.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/40 p-4 sm:p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-center gap-2.5">
                      <input
                        type="text"
                        value={col.typeTag}
                        onChange={(e) => updateCol(col.id, { typeTag: e.target.value })}
                        placeholder="C1"
                        className="w-18 min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-center text-sm font-mono font-bold text-amber-700 dark:text-amber-400"
                      />
                      <input
                        type="text"
                        value={col.label}
                        onChange={(e) => updateCol(col.id, { label: e.target.value })}
                        className="flex-1 min-w-[180px] min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100"
                      />
                      <select
                        value={col.materialType}
                        onChange={(e) =>
                          updateCol(col.id, {
                            materialType: e.target.value as 'rc' | 'steel',
                          })
                        }
                        className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-semibold text-slate-800 dark:text-slate-100"
                      >
                        <option value="rc">RC Column</option>
                        <option value="steel">Steel Stanchion</option>
                      </select>
                      <div className="flex items-center gap-2 ml-auto">
                        <button
                          type="button"
                          onClick={() => duplicateCol(col)}
                          className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
                          title="Duplicate column type"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeCol(col.id)}
                          className="min-h-[44px] min-w-[44px] rounded-xl border border-red-200 dark:border-rose-900/70 bg-white dark:bg-slate-900 hover:bg-red-50 dark:hover:bg-rose-950/60 text-red-600 dark:text-rose-400 flex items-center justify-center cursor-pointer"
                          title="Delete column type"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      <DimensionInput
                        id={`col-cnt-${col.id}`}
                        label="Count"
                        value={col.count}
                        onChange={(v) => updateCol(col.id, { count: Math.max(0, Math.round(v)) })}
                        dimensionType="count"
                        customUnit="nos"
                        unitSystem={unitSystem}
                        step={1}
                        decimals={0}
                      />
                      <DimensionInput
                        id={`col-w-${col.id}`}
                        label="Width"
                        value={col.widthM}
                        onChange={(v) => updateCol(col.id, { widthM: v })}
                        dimensionType="length"
                        unitSystem={unitSystem}
                        step={0.025}
                      />
                      <DimensionInput
                        id={`col-d-${col.id}`}
                        label="Depth"
                        value={col.depthM}
                        onChange={(v) => updateCol(col.id, { depthM: v })}
                        dimensionType="length"
                        unitSystem={unitSystem}
                        step={0.025}
                      />
                      <DimensionInput
                        id={`col-h-${col.id}`}
                        label="Clear Height"
                        value={col.heightM}
                        onChange={(v) => updateCol(col.id, { heightM: v })}
                        dimensionType="length"
                        unitSystem={unitSystem}
                        step={0.1}
                      />
                    </div>

                    {col.materialType === 'rc' ? (
                      <>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                          <div className="space-y-1.5">
                            <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
                              Concrete Mix
                            </label>
                            <select
                              value={col.concreteMixId}
                              onChange={(e) =>
                                updateCol(col.id, { concreteMixId: e.target.value })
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
                            id={`col-bars-${col.id}`}
                            label="Main Bars"
                            value={col.barsPerMember}
                            onChange={(v) =>
                              updateCol(col.id, { barsPerMember: Math.max(4, Math.round(v)) })
                            }
                            dimensionType="count"
                            customUnit="bars"
                            unitSystem={unitSystem}
                            min={4}
                            step={2}
                            decimals={0}
                          />
                          <div className="space-y-1.5">
                            <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
                              Main Bar Size
                            </label>
                            <select
                              value={col.mainBarSize}
                              onChange={(e) =>
                                updateCol(col.id, {
                                  mainBarSize: e.target.value as 'Y12' | 'Y16' | 'Y20',
                                })
                              }
                              className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-mono text-slate-900 dark:text-slate-100"
                            >
                              <option value="Y12">Y12</option>
                              <option value="Y16">Y16</option>
                              <option value="Y20">Y20</option>
                            </select>
                          </div>
                          <div className="space-y-1.5">
                            <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
                              Link Bar
                            </label>
                            <select
                              value={col.stirrupBarSize}
                              onChange={(e) =>
                                updateCol(col.id, {
                                  stirrupBarSize: e.target.value as 'Y8' | 'Y10',
                                })
                              }
                              className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-mono text-slate-900 dark:text-slate-100"
                            >
                              <option value="Y8">Y8</option>
                              <option value="Y10">Y10</option>
                            </select>
                          </div>
                          <DimensionInput
                            id={`col-link-${col.id}`}
                            label="Link Spacing"
                            value={col.stirrupSpacingMm}
                            onChange={(v) =>
                              updateCol(col.id, { stirrupSpacingMm: Math.max(80, v) })
                            }
                            dimensionType="count"
                            customUnit="mm"
                            unitSystem={unitSystem}
                            min={80}
                            step={25}
                            decimals={0}
                          />
                        </div>
                        <div className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400 flex flex-wrap gap-4">
                          <span>
                            Concrete: {m3ToDisplay(concVol, unitSystem, 2)}{' '}
                            {volumeUnitLabel(unitSystem)}
                          </span>
                          <span>
                            Formwork: {m2ToDisplay(fwArea, unitSystem, 1)}{' '}
                            {areaUnitLabel(unitSystem)}
                          </span>
                        </div>
                      </>
                    ) : (
                      <div className="text-xs sm:text-sm font-mono text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5">
                        Steel Stanchion Run: {mToDisplay(col.count * col.heightM, unitSystem, 1)}{' '}
                        {lengthUnitLabel(unitSystem)} total (
                        {Math.ceil((col.count * col.heightM) / 6)} × 6.0m H/I-section lengths)
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* 2. Ground Beams, Floor Beams & Roof Beams */}
      {showSection('beams') && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
                2. Ground, Floor &amp; Roof Beams
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                Specify top/bottom tension bars, shear links, and soffit shuttering per beam level.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => addBeam('ground')}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-sm font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Ground Beam</span>
              </button>
              <button
                type="button"
                onClick={() => addBeam('floor')}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl bg-slate-900 dark:bg-amber-600 hover:bg-slate-800 dark:hover:bg-amber-500 text-white text-sm font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Floor Beam</span>
              </button>
              <button
                type="button"
                onClick={() => addBeam('roof')}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-sm font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Roof Beam</span>
              </button>
            </div>
          </div>

          {frame.beamGroups.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-sm text-slate-500 dark:text-slate-400">
              No beam groups added yet.
            </div>
          ) : (
            <div className="space-y-4">
              {frame.beamGroups.map((beam) => {
                const totalRunM = beam.count * beam.lengthM;
                const concVol = totalRunM * beam.widthM * beam.depthM;
                const fwArea = beam.includeSoffitFormwork
                  ? totalRunM * (beam.widthM + 2 * beam.depthM)
                  : totalRunM * 2 * beam.depthM;

                return (
                  <div
                    key={beam.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/40 p-4 sm:p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-center gap-2.5">
                      <input
                        type="text"
                        value={beam.typeTag}
                        onChange={(e) => updateBeam(beam.id, { typeTag: e.target.value })}
                        placeholder="B1"
                        className="w-18 min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-center text-sm font-mono font-bold text-amber-700 dark:text-amber-400"
                      />
                      <select
                        value={beam.beamLevel}
                        onChange={(e) => {
                          const lvl = e.target.value as FrameBeamRow['beamLevel'];
                          updateBeam(beam.id, {
                            beamLevel: lvl,
                            includeSoffitFormwork: lvl !== 'ground',
                          });
                        }}
                        className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-semibold text-slate-800 dark:text-slate-100"
                      >
                        <option value="ground">Ground Beam</option>
                        <option value="floor">Floor Beam</option>
                        <option value="roof">Roof Beam</option>
                      </select>
                      <input
                        type="text"
                        value={beam.label}
                        onChange={(e) => updateBeam(beam.id, { label: e.target.value })}
                        className="flex-1 min-w-[180px] min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100"
                      />
                      <div className="flex items-center gap-2 ml-auto">
                        <button
                          type="button"
                          onClick={() => duplicateBeam(beam)}
                          className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
                          title="Duplicate beam group"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeBeam(beam.id)}
                          className="min-h-[44px] min-w-[44px] rounded-xl border border-red-200 dark:border-rose-900/70 bg-white dark:bg-slate-900 hover:bg-red-50 dark:hover:bg-rose-950/60 text-red-600 dark:text-rose-400 flex items-center justify-center cursor-pointer"
                          title="Delete beam group"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                      <DimensionInput
                        id={`bm-cnt-${beam.id}`}
                        label="Count"
                        value={beam.count}
                        onChange={(v) =>
                          updateBeam(beam.id, { count: Math.max(1, Math.round(v)) })
                        }
                        dimensionType="count"
                        customUnit="×"
                        unitSystem={unitSystem}
                        min={1}
                        step={1}
                        decimals={0}
                      />
                      <DimensionInput
                        id={`bm-len-${beam.id}`}
                        label="Span / Run"
                        value={beam.lengthM}
                        onChange={(v) => updateBeam(beam.id, { lengthM: v })}
                        dimensionType="length"
                        unitSystem={unitSystem}
                        step={1}
                      />
                      <DimensionInput
                        id={`bm-w-${beam.id}`}
                        label="Width"
                        value={beam.widthM}
                        onChange={(v) => updateBeam(beam.id, { widthM: v })}
                        dimensionType="length"
                        unitSystem={unitSystem}
                        step={0.025}
                      />
                      <DimensionInput
                        id={`bm-d-${beam.id}`}
                        label="Depth"
                        value={beam.depthM}
                        onChange={(v) => updateBeam(beam.id, { depthM: v })}
                        dimensionType="length"
                        unitSystem={unitSystem}
                        step={0.05}
                      />
                      <div className="space-y-1.5">
                        <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
                          Concrete Mix
                        </label>
                        <select
                          value={beam.concreteMixId}
                          onChange={(e) =>
                            updateBeam(beam.id, { concreteMixId: e.target.value })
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

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 pt-3 border-t border-slate-200/80 dark:border-slate-700/80">
                      <DimensionInput
                        id={`bm-tb-${beam.id}`}
                        label="Top Bars"
                        value={beam.topBarsCount}
                        onChange={(v) =>
                          updateBeam(beam.id, { topBarsCount: Math.max(0, Math.round(v)) })
                        }
                        dimensionType="count"
                        customUnit="nos"
                        unitSystem={unitSystem}
                        step={1}
                        decimals={0}
                      />
                      <div className="space-y-1.5">
                        <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
                          Top Size
                        </label>
                        <select
                          value={beam.topBarSize}
                          onChange={(e) =>
                            updateBeam(beam.id, {
                              topBarSize: e.target.value as 'Y12' | 'Y16' | 'Y20',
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
                        id={`bm-bb-${beam.id}`}
                        label="Bottom Bars"
                        value={beam.bottomBarsCount}
                        onChange={(v) =>
                          updateBeam(beam.id, { bottomBarsCount: Math.max(0, Math.round(v)) })
                        }
                        dimensionType="count"
                        customUnit="nos"
                        unitSystem={unitSystem}
                        step={1}
                        decimals={0}
                      />
                      <div className="space-y-1.5">
                        <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
                          Bottom Size
                        </label>
                        <select
                          value={beam.bottomBarSize}
                          onChange={(e) =>
                            updateBeam(beam.id, {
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
                      <div className="space-y-1.5">
                        <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
                          Stirrup
                        </label>
                        <select
                          value={beam.stirrupBarSize}
                          onChange={(e) =>
                            updateBeam(beam.id, {
                              stirrupBarSize: e.target.value as 'Y8' | 'Y10',
                            })
                          }
                          className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-mono text-slate-900 dark:text-slate-100"
                        >
                          <option value="Y8">Y8</option>
                          <option value="Y10">Y10</option>
                        </select>
                      </div>
                      <DimensionInput
                        id={`bm-sp-${beam.id}`}
                        label="Link Sp."
                        value={beam.stirrupSpacingMm}
                        onChange={(v) =>
                          updateBeam(beam.id, { stirrupSpacingMm: Math.max(80, v) })
                        }
                        dimensionType="count"
                        customUnit="mm"
                        unitSystem={unitSystem}
                        step={25}
                        decimals={0}
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
                      <label className="inline-flex items-center gap-2.5 min-h-[36px] text-slate-700 dark:text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={beam.includeSoffitFormwork}
                          onChange={(e) =>
                            updateBeam(beam.id, { includeSoffitFormwork: e.target.checked })
                          }
                          className="w-4 h-4 rounded border-slate-300 text-amber-600"
                        />
                        <span>Include soffit shuttering (suspended beam)</span>
                      </label>
                      <div className="font-mono tabular-nums text-xs text-slate-600 dark:text-slate-400 flex gap-4">
                        <span>
                          Concrete: {m3ToDisplay(concVol, unitSystem, 2)}{' '}
                          {volumeUnitLabel(unitSystem)}
                        </span>
                        <span>
                          Formwork: {m2ToDisplay(fwArea, unitSystem, 1)}{' '}
                          {areaUnitLabel(unitSystem)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* 3. Suspended Slabs / Decking */}
      {showSection('slabs') && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
                3. Suspended Slabs &amp; Decking
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                Bottom main/distribution bars, optional top cranked support bars, marine boards &amp; decking props.
              </p>
            </div>
            <button
              type="button"
              onClick={addSlab}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-slate-900 dark:bg-amber-600 hover:bg-slate-800 dark:hover:bg-amber-500 text-white text-sm font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Slab Panel</span>
            </button>
          </div>

          {frame.slabGroups.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-sm text-slate-500 dark:text-slate-400">
              No suspended slabs added.
            </div>
          ) : (
            <div className="space-y-4">
              {frame.slabGroups.map((slab) => {
                const fwArea = slab.autoFormwork ? slab.areaM2 : slab.customFormworkAreaM2;
                const propsNeeded =
                  fwArea > 0
                    ? Math.ceil(fwArea / Math.max(0.6, slab.propSpacingM2PerProp || 1.2))
                    : 0;
                return (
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
                        <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5">
                          {m3ToDisplay(slab.areaM2 * slab.thicknessM, unitSystem, 1)}
                          {volumeUnitLabel(unitSystem)} · {propsNeeded} props
                        </span>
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
                        id={`sl-area-${slab.id}`}
                        label="Slab Area"
                        value={slab.areaM2}
                        onChange={(v) => updateSlab(slab.id, { areaM2: v })}
                        dimensionType="area"
                        unitSystem={unitSystem}
                        step={5}
                      />
                      <DimensionInput
                        id={`sl-thk-${slab.id}`}
                        label="Thickness"
                        value={slab.thicknessM}
                        onChange={(v) => updateSlab(slab.id, { thicknessM: v })}
                        dimensionType="length"
                        unitSystem={unitSystem}
                        step={0.025}
                      />
                      <div className="space-y-1.5">
                        <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
                          Concrete Mix
                        </label>
                        <select
                          value={slab.concreteMixId}
                          onChange={(e) =>
                            updateSlab(slab.id, { concreteMixId: e.target.value })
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
                        id={`sl-prp-${slab.id}`}
                        label="Prop Coverage"
                        value={slab.propSpacingM2PerProp}
                        onChange={(v) =>
                          updateSlab(slab.id, { propSpacingM2PerProp: Math.max(0.6, v) })
                        }
                        dimensionType="count"
                        customUnit="m²/ea"
                        unitSystem={unitSystem}
                        min={0.6}
                        step={0.1}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-slate-200/80 dark:border-slate-700/80">
                      <div className="space-y-1.5">
                        <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
                          Bottom Bar Size
                        </label>
                        <select
                          value={slab.bottomBarSize}
                          onChange={(e) =>
                            updateSlab(slab.id, {
                              bottomBarSize: e.target.value as 'Y10' | 'Y12' | 'Y16',
                            })
                          }
                          className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-mono text-slate-900 dark:text-slate-100"
                        >
                          <option value="Y10">Y10</option>
                          <option value="Y12">Y12</option>
                          <option value="Y16">Y16</option>
                        </select>
                      </div>
                      <DimensionInput
                        id={`sl-bmsp-${slab.id}`}
                        label="Bottom Main Sp."
                        value={slab.bottomMainSpacingMm}
                        onChange={(v) =>
                          updateSlab(slab.id, { bottomMainSpacingMm: Math.max(80, v) })
                        }
                        dimensionType="count"
                        customUnit="mm"
                        unitSystem={unitSystem}
                        step={25}
                        decimals={0}
                      />
                      <DimensionInput
                        id={`sl-bdsp-${slab.id}`}
                        label="Bottom Dist. Sp."
                        value={slab.bottomDistSpacingMm}
                        onChange={(v) =>
                          updateSlab(slab.id, { bottomDistSpacingMm: Math.max(80, v) })
                        }
                        dimensionType="count"
                        customUnit="mm"
                        unitSystem={unitSystem}
                        step={25}
                        decimals={0}
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                      <div className="flex flex-wrap items-center gap-3">
                        <label className="inline-flex items-center gap-2.5 min-h-[36px] text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={slab.topCrankedBars}
                            onChange={(e) =>
                              updateSlab(slab.id, { topCrankedBars: e.target.checked })
                            }
                            className="w-4 h-4 rounded border-slate-300 text-amber-600"
                          />
                          <span>Top Cranked / Support Steel</span>
                        </label>
                        {slab.topCrankedBars && (
                          <div className="flex items-center gap-2">
                            <select
                              value={slab.topBarSize}
                              onChange={(e) =>
                                updateSlab(slab.id, {
                                  topBarSize: e.target.value as 'Y10' | 'Y12',
                                })
                              }
                              className="min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-mono text-slate-900 dark:text-slate-100"
                            >
                              <option value="Y10">Y10</option>
                              <option value="Y12">Y12</option>
                            </select>
                            <input
                              type="number"
                              value={slab.topSpacingMm}
                              step={25}
                              min={100}
                              onChange={(e) =>
                                updateSlab(slab.id, {
                                  topSpacingMm: Math.max(100, parseFloat(e.target.value) || 200),
                                })
                              }
                              className="w-24 min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
                            />
                            <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                              mm
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <label className="inline-flex items-center gap-2.5 min-h-[36px] text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={slab.autoFormwork}
                            onChange={(e) =>
                              updateSlab(slab.id, { autoFormwork: e.target.checked })
                            }
                            className="w-4 h-4 rounded border-slate-300 text-amber-600"
                          />
                          <span>Auto soffit formwork</span>
                        </label>
                        {!slab.autoFormwork && (
                          <div className="w-44">
                            <DimensionInput
                              id={`sl-fw-${slab.id}`}
                              label="Custom Formwork"
                              value={slab.customFormworkAreaM2}
                              onChange={(v) =>
                                updateSlab(slab.id, { customFormworkAreaM2: v })
                              }
                              dimensionType="area"
                              unitSystem={unitSystem}
                              step={5}
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* 4. RC Staircases */}
      {showSection('staircases') && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
                4. RC Staircases (Flights, Waist, Steps &amp; Landings)
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                Exact geometric calculation from riser height, tread depth, waist thickness &amp; landings.
              </p>
            </div>
            <button
              type="button"
              onClick={addStair}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-slate-900 dark:bg-amber-600 hover:bg-slate-800 dark:hover:bg-amber-500 text-white text-sm font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Staircase</span>
            </button>
          </div>

          {frame.staircases.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-sm text-slate-500 dark:text-slate-400">
              No staircases added.
            </div>
          ) : (
            <div className="space-y-4">
              {frame.staircases.map((st) => {
                const geom = calculateStaircaseGeometry(st);
                return (
                  <div
                    key={st.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/40 p-4 sm:p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <input
                        type="text"
                        value={st.label}
                        onChange={(e) => updateStair(st.id, { label: e.target.value })}
                        className="flex-1 min-w-[200px] min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100"
                      />
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5">
                          {m3ToDisplay(geom.totalConcreteVolM3, unitSystem, 2)}
                          {volumeUnitLabel(unitSystem)} ·{' '}
                          {m2ToDisplay(geom.formworkM2, unitSystem, 1)}
                          {areaUnitLabel(unitSystem)} FW
                        </span>
                        <button
                          type="button"
                          onClick={() => duplicateStair(st)}
                          className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeStair(st.id)}
                          className="min-h-[44px] min-w-[44px] rounded-xl border border-red-200 dark:border-rose-900/70 bg-white dark:bg-slate-900 hover:bg-red-50 dark:hover:bg-rose-950/60 text-red-600 dark:text-rose-400 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      <DimensionInput
                        id={`str-flt-${st.id}`}
                        label="Flights"
                        value={st.flightCount}
                        onChange={(v) =>
                          updateStair(st.id, { flightCount: Math.max(0, Math.round(v)) })
                        }
                        dimensionType="count"
                        customUnit="flts"
                        unitSystem={unitSystem}
                        step={1}
                        decimals={0}
                      />
                      <DimensionInput
                        id={`str-w-${st.id}`}
                        label="Flight Width"
                        value={st.widthM}
                        onChange={(v) => updateStair(st.id, { widthM: v })}
                        dimensionType="length"
                        unitSystem={unitSystem}
                        step={0.1}
                      />
                      <DimensionInput
                        id={`str-wst-${st.id}`}
                        label="Waist Thk"
                        value={st.waistThicknessM}
                        onChange={(v) => updateStair(st.id, { waistThicknessM: v })}
                        dimensionType="length"
                        unitSystem={unitSystem}
                        step={0.025}
                      />
                      <DimensionInput
                        id={`str-lnd-${st.id}`}
                        label="Landing Area"
                        value={st.landingAreaM2}
                        onChange={(v) => updateStair(st.id, { landingAreaM2: v })}
                        dimensionType="area"
                        unitSystem={unitSystem}
                        step={0.5}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      <DimensionInput
                        id={`str-stp-${st.id}`}
                        label="Steps / Flight"
                        value={st.stepsPerFlight}
                        onChange={(v) =>
                          updateStair(st.id, { stepsPerFlight: Math.max(1, Math.round(v)) })
                        }
                        dimensionType="count"
                        customUnit="steps"
                        unitSystem={unitSystem}
                        min={1}
                        step={1}
                        decimals={0}
                      />
                      <DimensionInput
                        id={`str-ris-${st.id}`}
                        label="Riser Height"
                        value={st.riserHeightM}
                        onChange={(v) => updateStair(st.id, { riserHeightM: v })}
                        dimensionType="length"
                        unitSystem={unitSystem}
                        step={0.01}
                      />
                      <DimensionInput
                        id={`str-trd-${st.id}`}
                        label="Tread Depth"
                        value={st.treadDepthM}
                        onChange={(v) => updateStair(st.id, { treadDepthM: v })}
                        dimensionType="length"
                        unitSystem={unitSystem}
                        step={0.02}
                      />
                      <div className="space-y-1.5">
                        <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
                          Concrete Mix
                        </label>
                        <select
                          value={st.concreteMixId}
                          onChange={(e) =>
                            updateStair(st.id, { concreteMixId: e.target.value })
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
                          Main Bar
                        </label>
                        <select
                          value={st.mainBarSize}
                          onChange={(e) =>
                            updateStair(st.id, {
                              mainBarSize: e.target.value as 'Y12' | 'Y16',
                            })
                          }
                          className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-mono text-slate-900 dark:text-slate-100"
                        >
                          <option value="Y12">Y12</option>
                          <option value="Y16">Y16</option>
                        </select>
                      </div>
                      <DimensionInput
                        id={`str-msp-${st.id}`}
                        label="Main Sp."
                        value={st.mainSpacingMm}
                        onChange={(v) =>
                          updateStair(st.id, { mainSpacingMm: Math.max(80, v) })
                        }
                        dimensionType="count"
                        customUnit="mm"
                        unitSystem={unitSystem}
                        step={25}
                        decimals={0}
                      />
                      <div className="space-y-1.5">
                        <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
                          Dist Bar
                        </label>
                        <select
                          value={st.distBarSize}
                          onChange={(e) =>
                            updateStair(st.id, {
                              distBarSize: e.target.value as 'Y10' | 'Y12',
                            })
                          }
                          className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-mono text-slate-900 dark:text-slate-100"
                        >
                          <option value="Y10">Y10</option>
                          <option value="Y12">Y12</option>
                        </select>
                      </div>
                      <DimensionInput
                        id={`str-dsp-${st.id}`}
                        label="Dist Sp."
                        value={st.distSpacingMm}
                        onChange={(v) =>
                          updateStair(st.id, { distSpacingMm: Math.max(80, v) })
                        }
                        dimensionType="count"
                        customUnit="mm"
                        unitSystem={unitSystem}
                        step={25}
                        decimals={0}
                      />
                    </div>

                    <div className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400">
                      Flight Slope: {mToDisplay(geom.slopeLengthM, unitSystem, 2)}{' '}
                      {lengthUnitLabel(unitSystem)} · Total Rise:{' '}
                      {mToDisplay(st.stepsPerFlight * st.riserHeightM, unitSystem, 2)}{' '}
                      {lengthUnitLabel(unitSystem)}/flight
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      <MiscItemsSection
        title="Frame & Slab Custom Items"
        items={frame.miscItems}
        currencySymbol={currencySymbol}
        onChange={(miscItems) => onChange({ ...frame, miscItems })}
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
