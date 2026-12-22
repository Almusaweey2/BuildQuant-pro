import React from 'react';
import {
  ArrowRight,
  Building2,
  Check,
  Layers,
  ScanLine,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import type {
  BuildingType,
  MasterBOQ,
  ProjectSetup,
  StructuralSystem,
  UnitSystem,
} from '../../types/estimation';
import { isFramePhaseVisible } from '../../utils/calculator';
import { areaUnitLabel, formatCurrency, m2ToDisplay } from '../../utils/units';
import { PageHeader } from '../PageHeader';

interface SetupPhaseProps {
  stepNum?: string;
  setup: ProjectSetup;
  footprintAreaM2: number;
  unitSystem: UnitSystem;
  boq: MasterBOQ;
  onChangeSetup: (updated: ProjectSetup) => void;
  onSyncWastageToAll: (pct: number) => void;
  onProceed: () => void;
  onOpenPlanReader?: () => void;
  onOpenPriceBook: () => void;
  onOpenStandards: () => void;
}

const CURRENCY_PRESETS = ['₦', '$', '£', '€', '₵', 'KSh', 'R'];

export const SetupPhase: React.FC<SetupPhaseProps> = ({
  stepNum = '01',
  setup,
  footprintAreaM2,
  unitSystem,
  boq,
  onChangeSetup,
  onSyncWastageToAll,
  onProceed,
  onOpenPlanReader,
  onOpenPriceBook,
  onOpenStandards,
}) => {
  const frameActive = isFramePhaseVisible(setup);
  const grossFloorArea = footprintAreaM2 * Math.max(1, setup.floors);

  const selectBuildingType = (type: BuildingType) => {
    let nextFloors = setup.floors;
    let nextStruct = setup.structuralSystem;
    if (type === 'bungalow') {
      nextFloors = 1;
    } else if (type === 'multi_story') {
      nextFloors = Math.max(2, setup.floors);
      nextStruct = 'rc_frame';
    }
    onChangeSetup({
      ...setup,
      buildingType: type,
      floors: nextFloors,
      structuralSystem: nextStruct,
    });
  };

  const selectStructuralSystem = (sys: StructuralSystem) => {
    onChangeSetup({
      ...setup,
      structuralSystem: sys,
    });
  };

  return (
    <div className="space-y-8">
      <PageHeader
        stepNum={stepNum}
        kicker="Project Configuration"
        title="Setup & Project Info"
        description="Define the building typology, floor count, structural system, currency symbol, and global material wastage allowance before running your takeoff."
        metricLabel="Current Grand Total"
        metricValue={formatCurrency(boq.grandTotal, setup.currencySymbol)}
        actions={
          onOpenPlanReader && (
            <button
              type="button"
              onClick={onOpenPlanReader}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-100 dark:hover:bg-amber-900/60 border border-amber-200 dark:border-amber-800 text-sm font-semibold text-amber-900 dark:text-amber-300 cursor-pointer transition-colors"
            >
              <ScanLine className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span>Open Design Set Reader</span>
            </button>
          )
        }
      />

      {/* Section 1: Project Identity */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-7 space-y-5">
        <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
            1. Project Identity
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Displayed on the Master BOQ, client quotation headers, and offline project backups.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="space-y-2">
            <label
              htmlFor="project-name"
              className="text-sm font-semibold text-slate-800 dark:text-slate-200 block"
            >
              Project Title
            </label>
            <input
              id="project-name"
              type="text"
              value={setup.projectName}
              onChange={(e) => onChangeSetup({ ...setup, projectName: e.target.value })}
              placeholder="e.g. 4-Bedroom Duplex — Lekki"
              className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-2 text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
            />
          </div>

          <div className="space-y-2">
            <label
              htmlFor="client-name"
              className="text-sm font-semibold text-slate-800 dark:text-slate-200 block"
            >
              Client Name (For Quotation)
            </label>
            <input
              id="client-name"
              type="text"
              value={setup.clientName}
              onChange={(e) => onChangeSetup({ ...setup, clientName: e.target.value })}
              placeholder="e.g. Mr. & Mrs. Adebayo"
              className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-2 text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
            />
          </div>
        </div>
      </section>

      {/* Section 2: Building Typology & Floors */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-7 space-y-6">
        <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
            2. Building Typology &amp; Levels
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Sets floor count across wall calculations and determines whether suspended slabs are active.
          </p>
        </div>

        <div className="space-y-3">
          <span className="text-sm font-semibold text-slate-800 dark:text-slate-200 block">
            Building Type
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            {[
              {
                id: 'bungalow' as BuildingType,
                title: 'Bungalow',
                desc: 'Single-level residential building',
              },
              {
                id: 'multi_story' as BuildingType,
                title: 'Multi-Story / Duplex',
                desc: '2+ floors with suspended slab',
              },
              {
                id: 'commercial' as BuildingType,
                title: 'Commercial / Hall',
                desc: 'Wide-span hall, warehouse, or office',
              },
            ].map((opt) => {
              const active = setup.buildingType === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => selectBuildingType(opt.id)}
                  className={`min-h-[76px] p-4 rounded-xl border text-left transition-colors cursor-pointer flex flex-col justify-between ${
                    active
                      ? 'border-slate-900 dark:border-amber-500 bg-slate-900 dark:bg-slate-800 text-white'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/60 hover:border-slate-300 dark:hover:border-slate-600 text-slate-900 dark:text-slate-100'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-base font-bold leading-tight">{opt.title}</span>
                    {active && <Check className="w-5 h-5 text-amber-400 shrink-0" />}
                  </div>
                  <span
                    className={`text-xs mt-1.5 ${
                      active ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {opt.desc}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
          <div className="space-y-2">
            <label
              htmlFor="floors-count"
              className="text-sm font-semibold text-slate-800 dark:text-slate-200 block"
            >
              Number of Floors
            </label>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() =>
                  onChangeSetup({ ...setup, floors: Math.max(1, setup.floors - 1) })
                }
                disabled={setup.buildingType === 'bungalow' || setup.floors <= 1}
                className="min-h-[48px] min-w-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 font-mono text-lg font-bold text-slate-800 dark:text-slate-200 cursor-pointer"
                aria-label="Decrease floors"
              >
                −
              </button>
              <input
                id="floors-count"
                type="number"
                min={1}
                max={12}
                disabled={setup.buildingType === 'bungalow'}
                value={setup.floors}
                onChange={(e) => {
                  const v = parseInt(e.target.value, 10);
                  onChangeSetup({
                    ...setup,
                    floors: Number.isFinite(v) ? Math.max(1, Math.min(12, v)) : 1,
                  });
                }}
                className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 text-center font-mono tabular-nums text-base font-bold text-slate-900 dark:text-slate-100 disabled:bg-slate-50 dark:disabled:bg-slate-900 disabled:text-slate-500"
              />
              <button
                type="button"
                onClick={() =>
                  onChangeSetup({
                    ...setup,
                    buildingType:
                      setup.buildingType === 'bungalow' ? 'multi_story' : setup.buildingType,
                    floors: Math.min(12, setup.floors + 1),
                  })
                }
                className="min-h-[48px] min-w-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-slate-50 dark:hover:bg-slate-800 font-mono text-lg font-bold text-slate-800 dark:text-slate-200 cursor-pointer"
                aria-label="Increase floors"
              >
                +
              </button>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {setup.buildingType === 'bungalow'
                ? 'Single floor (switch to Multi-Story or tap + for 2+ floors)'
                : `${setup.floors} ${setup.floors === 1 ? 'floor' : 'floors'} total`}
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="wastage-pct"
                className="text-sm font-semibold text-slate-800 dark:text-slate-200"
              >
                Global Wastage Sync %
              </label>
              <button
                type="button"
                onClick={() => onSyncWastageToAll(setup.wastagePercent)}
                className="text-xs font-semibold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
              >
                Apply to all categories
              </button>
            </div>
            <input
              id="wastage-pct"
              type="number"
              inputMode="decimal"
              min={0}
              max={25}
              step={0.5}
              value={setup.wastagePercent}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                const clamped = Number.isFinite(v) ? Math.max(0, Math.min(25, v)) : 0;
                onSyncWastageToAll(clamped);
              }}
              className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 font-mono tabular-nums text-base text-slate-900 dark:text-slate-100 focus:border-amber-600 focus:outline-none"
            />
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Fine-tune per-material wastage &amp; mix ratios in{' '}
              <button
                type="button"
                onClick={onOpenStandards}
                className="font-semibold text-slate-800 dark:text-slate-200 underline cursor-pointer"
              >
                Engineering Standards
              </button>
              .
            </p>
          </div>
        </div>
      </section>

      {/* Section 3: Structural System */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-7 space-y-5">
        <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
            3. Structural Load System
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Controls whether Reinforced Concrete columns, beams, and suspended slabs appear in your page sequence.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => selectStructuralSystem('load_bearing')}
            className={`min-h-[82px] p-4 rounded-xl border text-left transition-colors cursor-pointer ${
              setup.structuralSystem === 'load_bearing'
                ? 'border-slate-900 dark:border-amber-500 bg-slate-900 dark:bg-slate-800 text-white'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/60 hover:border-slate-300 dark:hover:border-slate-600 text-slate-900 dark:text-slate-100'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-base font-bold">Load-Bearing Blockwork</span>
              {setup.structuralSystem === 'load_bearing' && (
                <Check className="w-5 h-5 text-amber-400 shrink-0" />
              )}
            </div>
            <p
              className={`text-xs sm:text-sm mt-1.5 ${
                setup.structuralSystem === 'load_bearing'
                  ? 'text-slate-300'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              Walls carry roof loads directly; minimal concrete columns.
            </p>
          </button>

          <button
            type="button"
            onClick={() => selectStructuralSystem('rc_frame')}
            className={`min-h-[82px] p-4 rounded-xl border text-left transition-colors cursor-pointer ${
              setup.structuralSystem === 'rc_frame'
                ? 'border-slate-900 dark:border-amber-500 bg-slate-900 dark:bg-slate-800 text-white'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/60 hover:border-slate-300 dark:hover:border-slate-600 text-slate-900 dark:text-slate-100'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-base font-bold">Reinforced Concrete Frame</span>
              {setup.structuralSystem === 'rc_frame' && (
                <Check className="w-5 h-5 text-amber-400 shrink-0" />
              )}
            </div>
            <p
              className={`text-xs sm:text-sm mt-1.5 ${
                setup.structuralSystem === 'rc_frame'
                  ? 'text-slate-300'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              RC columns, beams &amp; suspended slabs carry structural loads.
            </p>
          </button>
        </div>

        <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 px-4 py-3 text-xs sm:text-sm text-slate-600 dark:text-slate-300 flex items-center gap-2.5">
          <Layers className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
          <span>
            {frameActive ? (
              <>
                <strong className="text-slate-900 dark:text-slate-100">Structural Frame &amp; Slab</strong>{' '}
                page is <strong className="text-emerald-700 dark:text-emerald-400">active</strong> in your project sequence.
              </>
            ) : (
              <>
                <strong className="text-slate-900 dark:text-slate-100">Structural Frame &amp; Slab</strong>{' '}
                is hidden for single-floor load-bearing bungalows.
              </>
            )}
          </span>
        </div>
      </section>

      {/* Section 4: Currency */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-7 space-y-4">
        <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
            4. Currency Display
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Select a preset currency symbol or enter your local currency code.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {CURRENCY_PRESETS.map((sym) => (
            <button
              key={sym}
              type="button"
              onClick={() => onChangeSetup({ ...setup, currencySymbol: sym })}
              className={`min-h-[46px] min-w-[52px] px-4 rounded-xl border font-mono text-base font-bold transition-colors cursor-pointer ${
                setup.currencySymbol === sym
                  ? 'border-slate-900 dark:border-amber-500 bg-slate-900 dark:bg-amber-600 text-white'
                  : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200'
              }`}
            >
              {sym}
            </button>
          ))}
          <input
            id="currency-symbol"
            type="text"
            maxLength={5}
            value={setup.currencySymbol}
            onChange={(e) =>
              onChangeSetup({ ...setup, currencySymbol: e.target.value || '₦' })
            }
            aria-label="Custom currency symbol"
            className="w-24 min-h-[46px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-center font-mono text-base text-slate-900 dark:text-slate-100 focus:border-amber-600 focus:outline-none"
          />
        </div>
      </section>

      {/* Section 5: Live Project Snapshot */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-7 space-y-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400">
              Live Project Snapshot
            </div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100 mt-0.5">
              {setup.projectName || 'Untitled Building Estimate'}
            </h2>
          </div>
          <Building2 className="w-6 h-6 text-amber-600 dark:text-amber-400 shrink-0" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
            <div className="text-xs text-slate-500 dark:text-slate-400">Grand Total Estimate</div>
            <div className="font-mono tabular-nums text-xl font-bold text-slate-900 dark:text-amber-400 mt-1">
              {formatCurrency(boq.grandTotal, setup.currencySymbol)}
            </div>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
            <div className="text-xs text-slate-500 dark:text-slate-400">Gross Floor Area</div>
            <div className="font-mono tabular-nums text-xl font-bold text-slate-900 dark:text-slate-100 mt-1">
              {m2ToDisplay(grossFloorArea, unitSystem, 0)} {areaUnitLabel(unitSystem)}
            </div>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
            <div className="text-xs text-slate-500 dark:text-slate-400">Materials Subtotal</div>
            <div className="font-mono tabular-nums text-lg font-bold text-slate-900 dark:text-slate-100 mt-1">
              {formatCurrency(boq.totalMaterialCost, setup.currencySymbol)}
            </div>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
            <div className="text-xs text-slate-500 dark:text-slate-400">Artisan Labor Total</div>
            <div className="font-mono tabular-nums text-lg font-bold text-slate-900 dark:text-slate-100 mt-1">
              {formatCurrency(boq.totalLaborCost, setup.currencySymbol)}
            </div>
          </div>
        </div>

        {boq.grandTotal === 0 && (
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/30 px-4 py-3.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            No dimensions or items entered yet — your estimate starts at{' '}
            <strong className="font-mono text-slate-900 dark:text-slate-100">
              {formatCurrency(0, setup.currencySymbol)}
            </strong>
            . Scan architectural drawings in the Design Set Reader or enter measurements starting from Foundation.
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs sm:text-sm">
          <div className="inline-flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-medium">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Auto-saved locally · {boq.phases.length} active stages in BOQ</span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onOpenPriceBook}
              className="min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-sm font-semibold text-slate-800 dark:text-slate-200 transition-colors cursor-pointer"
            >
              Open Price Book
            </button>
            <button
              type="button"
              onClick={onOpenStandards}
              className="min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-sm font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span>Standards &amp; Mixes</span>
            </button>
            <button
              type="button"
              onClick={onProceed}
              className="min-h-[44px] px-5 rounded-xl bg-slate-900 dark:bg-amber-600 hover:bg-slate-800 dark:hover:bg-amber-500 text-sm font-semibold text-white inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <span>Start Foundation</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
