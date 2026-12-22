import React, { useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  GitMerge,
  Layers,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import type {
  PlanReaderState,
  ReconciliationIssue,
  UnifiedTakeoffPhase,
  UnifiedTakeoffRow,
  UnitSystem,
} from '../../types/estimation';
import { createUnifiedTakeoffRow } from '../../utils/defaults';
import {
  areaUnitLabel,
  displayToM,
  displayToM2,
  lengthUnitLabel,
  m2ToDisplay,
  mToDisplay,
} from '../../utils/units';

interface UnifiedTakeoffPanelProps {
  planReader: PlanReaderState;
  unitSystem: UnitSystem;
  onReconcile: (preserveUserEdits: boolean) => void;
  onUpdateRows: (rows: UnifiedTakeoffRow[]) => void;
  onUpdateSyncOptions: (patch: Partial<PlanReaderState['syncOptions']>) => void;
  onUpdateApplyMode: (mode: PlanReaderState['applyTargetMode']) => void;
  onApplyToBOQ: (scopeFilter?: string) => void;
}

const PHASE_TABS: Array<{ id: UnifiedTakeoffPhase | 'all'; label: string }> = [
  { id: 'all', label: 'All Phases' },
  { id: 'foundation', label: 'Foundation' },
  { id: 'frame', label: 'Frame & Slab' },
  { id: 'walls', label: 'Walls' },
  { id: 'openings', label: 'Openings' },
  { id: 'roof', label: 'Roof' },
  { id: 'finishes', label: 'Finishes' },
];

const PHASE_LABELS: Record<UnifiedTakeoffPhase, string> = {
  foundation: '2. Foundation & Substructure',
  frame: '3. Structural Frame & Slabs',
  walls: '4. Superstructure Walls',
  openings: '4/6. Doors & Windows',
  roof: '5. Roof Geometry',
  finishes: '6. Finishes & Specs',
};

export const UnifiedTakeoffPanel: React.FC<UnifiedTakeoffPanelProps> = ({
  planReader,
  unitSystem,
  onReconcile,
  onUpdateRows,
  onUpdateSyncOptions,
  onUpdateApplyMode,
  onApplyToBOQ,
}) => {
  const [phaseFilter, setPhaseFilter] = useState<UnifiedTakeoffPhase | 'all'>('all');
  const [scopeFilter, setScopeFilter] = useState<string>('all');
  const [showSyncSettings, setShowSyncSettings] = useState(false);

  const lenUnit = lengthUnitLabel(unitSystem);
  const areaUnit = areaUnitLabel(unitSystem);

  const allRows = planReader.unifiedTakeoff || [];
  const issues = planReader.reconciliationIssues || [];

  const uniqueScopes = Array.from(new Set(allRows.map((r) => r.scopeTag))).filter(Boolean);

  const filteredRows = allRows.filter((r) => {
    if (phaseFilter !== 'all' && r.phase !== phaseFilter) return false;
    if (scopeFilter !== 'all' && r.scopeTag !== scopeFilter) return false;
    return true;
  });

  const conflictCount = issues.filter((i) => i.severity === 'conflict').length;
  const missingCount = issues.filter((i) => i.severity === 'missing').length;
  const resolvedCount = issues.filter((i) => i.severity === 'resolved').length;
  const includedCount = allRows.filter((r) => r.included).length;

  const updateRow = (id: string, patch: Partial<UnifiedTakeoffRow>) => {
    onUpdateRows(
      allRows.map((r) => {
        if (r.id !== id) return r;
        const next = { ...r, ...patch, isUserEdited: true };
        if (patch.lengthM !== undefined || patch.heightOrDepthM !== undefined) {
          if (r.phase === 'walls') {
            next.areaM2 = Math.round(next.lengthM * next.heightOrDepthM * 100) / 100;
          }
        }
        if (patch.widthM !== undefined || patch.heightOrDepthM !== undefined || patch.count !== undefined) {
          if (r.phase === 'openings') {
            next.areaM2 =
              Math.round(next.widthM * next.heightOrDepthM * Math.max(1, next.count) * 100) / 100;
          }
        }
        return next;
      })
    );
  };

  const addCustomRow = () => {
    const targetPhase: UnifiedTakeoffPhase = phaseFilter === 'all' ? 'walls' : phaseFilter;
    const targetScope = scopeFilter === 'all' ? 'Ground Floor' : scopeFilter;
    onUpdateRows([...allRows, createUnifiedTakeoffRow(targetPhase, targetScope)]);
  };

  const groupedByPhase: Array<{ phase: UnifiedTakeoffPhase; rows: UnifiedTakeoffRow[] }> = (
    ['foundation', 'frame', 'walls', 'openings', 'roof', 'finishes'] as UnifiedTakeoffPhase[]
  )
    .map((p) => ({
      phase: p,
      rows: filteredRows.filter((r) => r.phase === p),
    }))
    .filter((g) => g.rows.length > 0);

  return (
    <div className="space-y-8">
      {/* Cross-Sheet Reconciliation Summary & Issue Feed */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-7 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-slate-900 dark:bg-slate-800 text-amber-400 flex items-center justify-center shrink-0 border border-transparent dark:border-slate-700">
              <GitMerge className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
                Cross-Sheet Reconciliation &amp; Conflict Review
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                Pairs Floor Plan runs &amp; opening tags with Section heights, Structural details, Roof wings, and Schedule specs.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onReconcile(true)}
              className="min-h-[44px] px-4 rounded-xl bg-slate-900 dark:bg-amber-600 hover:bg-slate-800 dark:hover:bg-amber-500 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Re-Reconcile Set (Keep Edits)
            </button>
            <button
              type="button"
              onClick={() => onReconcile(false)}
              className="min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              Rebuild From Sheets
            </button>
          </div>
        </div>

        {/* Metrics Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-1">
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
            <div className="text-xs text-slate-500 dark:text-slate-400">Unified Line Items</div>
            <div className="font-mono tabular-nums text-xl font-bold text-slate-900 dark:text-slate-100 mt-1">
              {includedCount} / {allRows.length}
            </div>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
            <div className="text-xs text-slate-500 dark:text-slate-400">Cross-Sheet Pairings</div>
            <div className="font-mono tabular-nums text-xl font-bold text-emerald-700 dark:text-emerald-400 mt-1">
              {resolvedCount} synced
            </div>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
            <div className="text-xs text-slate-500 dark:text-slate-400">Conflicts Flagged</div>
            <div
              className={`font-mono tabular-nums text-xl font-bold mt-1 ${
                conflictCount > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-slate-100'
              }`}
            >
              {conflictCount} issue{conflictCount === 1 ? '' : 's'}
            </div>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
            <div className="text-xs text-slate-500 dark:text-slate-400">Missing Values</div>
            <div
              className={`font-mono tabular-nums text-xl font-bold mt-1 ${
                missingCount > 0 ? 'text-amber-700 dark:text-amber-400' : 'text-slate-900 dark:text-slate-100'
              }`}
            >
              {missingCount} gap{missingCount === 1 ? '' : 's'}
            </div>
          </div>
        </div>

        {/* Issue Feed */}
        {issues.length > 0 && (
          <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            {issues.map((issue: ReconciliationIssue) => (
              <div
                key={issue.id}
                className={`p-4 sm:px-5 flex items-start gap-3 text-sm ${
                  issue.severity === 'conflict'
                    ? 'bg-rose-50/70 dark:bg-rose-950/30'
                    : issue.severity === 'missing'
                    ? 'bg-amber-50/60 dark:bg-amber-950/30'
                    : 'bg-emerald-50/40 dark:bg-emerald-950/20'
                }`}
              >
                {issue.severity === 'conflict' ? (
                  <AlertOctagon className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                ) : issue.severity === 'missing' ? (
                  <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                ) : (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                )}
                <div className="flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 font-semibold text-slate-900 dark:text-slate-100">
                    <span>
                      {issue.severity === 'conflict'
                        ? 'Conflict'
                        : issue.severity === 'missing'
                        ? 'Missing Value'
                        : 'Reconciled'}
                    </span>
                    <span aria-hidden="true" className="text-slate-400">·</span>
                    <span>{issue.scopeTag}</span>
                    <span aria-hidden="true" className="text-slate-400">·</span>
                    <span>{issue.title}</span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {issue.description}
                  </p>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Sources: {issue.sourceSheets.join(' · ')}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Unified Editable Takeoff Table */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="px-5 sm:px-7 py-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
              Unified Editable Takeoff Ledger ({filteredRows.length})
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Verify or adjust any dimension below. Source sheets and reconciliation notes stay visible on every row.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={scopeFilter}
              onChange={(e) => setScopeFilter(e.target.value)}
              className="min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-medium text-slate-800 dark:text-slate-100"
              aria-label="Filter by floor or scope"
            >
              <option value="all">All Floors / Scopes</option>
              {uniqueScopes.map((sc) => (
                <option key={sc} value={sc}>
                  {sc}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={addCustomRow}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add Row
            </button>
          </div>
        </div>

        {/* Phase Filter Segmented Tabs */}
        <div className="px-5 sm:px-7 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2 overflow-x-auto no-scrollbar">
          {PHASE_TABS.map((tab) => {
            const count =
              tab.id === 'all'
                ? allRows.length
                : allRows.filter((r) => r.phase === tab.id).length;
            const active = phaseFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPhaseFilter(tab.id)}
                className={`min-h-[40px] px-3.5 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-slate-900 dark:bg-amber-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {tab.label} ({count})
              </button>
            );
          })}
        </div>

        {groupedByPhase.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400 space-y-2">
            <p className="font-semibold text-slate-700 dark:text-slate-200">
              No unified takeoff items yet.
            </p>
            <p>
              Upload and extract sheets on the Design Set page, click &ldquo;Re-Reconcile Set&rdquo;, or add a custom takeoff row above.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {groupedByPhase.map((group) => (
              <div key={group.phase}>
                <div className="px-5 sm:px-7 py-3 bg-slate-50 dark:bg-slate-800/40 text-sm font-bold text-slate-800 dark:text-slate-200 flex items-center justify-between">
                  <span>{PHASE_LABELS[group.phase]}</span>
                  <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                    {group.rows.length} item{group.rows.length === 1 ? '' : 's'}
                  </span>
                </div>

                {/* Mobile Spacious Card View */}
                <div className="md:hidden divide-y divide-slate-200 dark:divide-slate-800">
                  {group.rows.map((row) => (
                    <div
                      key={row.id}
                      className={`p-4 space-y-3.5 ${!row.included ? 'opacity-50' : ''}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <label className="inline-flex items-center gap-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={row.included}
                            onChange={(e) =>
                              updateRow(row.id, { included: e.target.checked })
                            }
                            className="w-4 h-4 accent-amber-600 cursor-pointer"
                            aria-label={`Include ${row.label}`}
                          />
                          <span>Include</span>
                        </label>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => updateRow(row.id, { status: 'verified' })}
                            className={`inline-flex items-center gap-1 min-h-[36px] px-2.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                              row.status === 'conflict'
                                ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
                                : row.status === 'needs_review'
                                ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300'
                                : row.status === 'reconciled'
                                ? 'bg-sky-50 dark:bg-sky-950/60 border-sky-200 dark:border-sky-800 text-sky-700 dark:text-sky-300'
                                : 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                            }`}
                          >
                            {row.status === 'conflict' ? (
                              <>
                                <AlertOctagon className="w-3 h-3" /> Conflict
                              </>
                            ) : row.status === 'needs_review' ? (
                              <>
                                <AlertTriangle className="w-3 h-3" /> Est.
                              </>
                            ) : row.status === 'reconciled' ? (
                              <>
                                <GitMerge className="w-3 h-3" /> Synced
                              </>
                            ) : (
                              <>
                                <Check className="w-3 h-3" /> High
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateRows(allRows.filter((x) => x.id !== row.id))
                            }
                            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                            aria-label="Delete takeoff row"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <div className="col-span-2 space-y-1">
                          <label className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                            Floor / Scope
                          </label>
                          <input
                            type="text"
                            value={row.scopeTag}
                            onChange={(e) =>
                              updateRow(row.id, { scopeTag: e.target.value })
                            }
                            className="w-full min-h-[42px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-medium text-slate-800 dark:text-slate-200"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                            Tag
                          </label>
                          <input
                            type="text"
                            value={row.tag}
                            onChange={(e) => updateRow(row.id, { tag: e.target.value })}
                            className="w-full min-h-[42px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono text-xs font-bold text-slate-700 dark:text-slate-300"
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <input
                          type="text"
                          value={row.label}
                          onChange={(e) => updateRow(row.id, { label: e.target.value })}
                          aria-label="Item name"
                          className="w-full min-h-[44px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-semibold text-slate-900 dark:text-slate-100"
                        />
                        <input
                          type="text"
                          value={row.specLabel}
                          onChange={(e) => updateRow(row.id, { specLabel: e.target.value })}
                          aria-label="Item specification"
                          className="w-full min-h-[40px] px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-xs text-slate-600 dark:text-slate-300"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="space-y-1">
                          <label className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                            Len ({lenUnit})
                          </label>
                          <input
                            type="number"
                            step="any"
                            min={0}
                            value={row.lengthM ? mToDisplay(row.lengthM, unitSystem, 2) : 0}
                            onChange={(e) => {
                              const v = parseFloat(e.target.value);
                              if (!Number.isNaN(v) && v >= 0) {
                                updateRow(row.id, { lengthM: displayToM(v, unitSystem) });
                              }
                            }}
                            className="w-full min-h-[42px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-sm text-right text-slate-900 dark:text-slate-100 tabular-nums"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                            Wid ({lenUnit})
                          </label>
                          <input
                            type="number"
                            step="any"
                            min={0}
                            value={row.widthM ? mToDisplay(row.widthM, unitSystem, 2) : 0}
                            onChange={(e) => {
                              const v = parseFloat(e.target.value);
                              if (!Number.isNaN(v) && v >= 0) {
                                updateRow(row.id, { widthM: displayToM(v, unitSystem) });
                              }
                            }}
                            className="w-full min-h-[42px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-sm text-right text-slate-900 dark:text-slate-100 tabular-nums"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                            {row.phase === 'roof' ? 'Pitch (°)' : `H / D (${lenUnit})`}
                          </label>
                          <input
                            type="number"
                            step="any"
                            min={0}
                            value={
                              row.phase === 'roof'
                                ? row.heightOrDepthM
                                : row.heightOrDepthM
                                ? mToDisplay(row.heightOrDepthM, unitSystem, 2)
                                : 0
                            }
                            onChange={(e) => {
                              const v = parseFloat(e.target.value);
                              if (!Number.isNaN(v) && v >= 0) {
                                updateRow(row.id, {
                                  heightOrDepthM:
                                    row.phase === 'roof' ? v : displayToM(v, unitSystem),
                                });
                              }
                            }}
                            className="w-full min-h-[42px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-sm text-right text-slate-900 dark:text-slate-100 tabular-nums"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                            Area ({areaUnit}) &amp; Qty
                          </label>
                          <div className="grid grid-cols-2 gap-1.5">
                            <input
                              type="number"
                              step="any"
                              min={0}
                              value={row.areaM2 ? m2ToDisplay(row.areaM2, unitSystem, 1) : 0}
                              onChange={(e) => {
                                const v = parseFloat(e.target.value);
                                if (!Number.isNaN(v) && v >= 0) {
                                  updateRow(row.id, { areaM2: displayToM2(v, unitSystem) });
                                }
                              }}
                              aria-label="Area"
                              className="w-full min-h-[42px] px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-sm text-right text-slate-900 dark:text-slate-100 tabular-nums"
                            />
                            <input
                              type="number"
                              min={1}
                              step={1}
                              value={row.count}
                              onChange={(e) =>
                                updateRow(row.id, {
                                  count: Math.max(1, parseInt(e.target.value, 10) || 1),
                                })
                              }
                              aria-label="Quantity"
                              className="w-full min-h-[42px] px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-sm font-bold text-right text-slate-900 dark:text-slate-100 tabular-nums"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/40 rounded-lg px-3 py-2">
                        <div className="font-semibold text-slate-700 dark:text-slate-300">
                          {row.sourceSheets.join(' · ')}
                        </div>
                        {row.provenanceNote && <div className="mt-0.5">{row.provenanceNote}</div>}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop Table View */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                        <th className="py-3 pl-5 pr-2 w-10">Use</th>
                        <th className="py-3 px-2.5 min-w-[130px]">Scope / Tag</th>
                        <th className="py-3 px-2.5 min-w-[200px]">Item &amp; Spec</th>
                        <th className="py-3 px-2.5 w-28 text-right">Len ({lenUnit})</th>
                        <th className="py-3 px-2.5 w-28 text-right">Wid ({lenUnit})</th>
                        <th className="py-3 px-2.5 w-28 text-right">
                          {group.phase === 'roof' ? 'Pitch (°)' : `H / D (${lenUnit})`}
                        </th>
                        <th className="py-3 px-2.5 w-28 text-right">Area ({areaUnit})</th>
                        <th className="py-3 px-2.5 w-20 text-right">Qty</th>
                        <th className="py-3 px-2.5 min-w-[220px]">Source Sheet(s)</th>
                        <th className="py-3 pl-2.5 pr-5 w-32 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                      {group.rows.map((row) => (
                        <tr
                          key={row.id}
                          className={`hover:bg-slate-50/70 dark:hover:bg-slate-800/30 ${
                            !row.included ? 'opacity-50' : ''
                          }`}
                        >
                          <td className="py-3 pl-5 pr-2 align-top">
                            <input
                              type="checkbox"
                              checked={row.included}
                              onChange={(e) =>
                                updateRow(row.id, { included: e.target.checked })
                              }
                              className="mt-2.5 w-4 h-4 accent-amber-600 cursor-pointer"
                              aria-label={`Include ${row.label}`}
                            />
                          </td>
                          <td className="py-3 px-2.5 align-top space-y-1.5">
                            <input
                              type="text"
                              value={row.scopeTag}
                              onChange={(e) =>
                                updateRow(row.id, { scopeTag: e.target.value })
                              }
                              className="w-full min-h-[42px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200"
                            />
                            <input
                              type="text"
                              value={row.tag}
                              onChange={(e) => updateRow(row.id, { tag: e.target.value })}
                              className="w-full min-h-[36px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 font-mono text-xs font-bold text-slate-700 dark:text-slate-300"
                            />
                          </td>
                          <td className="py-3 px-2.5 align-top space-y-1.5">
                            <input
                              type="text"
                              value={row.label}
                              onChange={(e) => updateRow(row.id, { label: e.target.value })}
                              className="w-full min-h-[42px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100"
                            />
                            <input
                              type="text"
                              value={row.specLabel}
                              onChange={(e) =>
                                updateRow(row.id, { specLabel: e.target.value })
                              }
                              className="w-full min-h-[36px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-xs text-slate-600 dark:text-slate-300"
                            />
                          </td>
                          <td className="py-3 px-2.5 align-top">
                            <input
                              type="number"
                              step="any"
                              min={0}
                              value={row.lengthM ? mToDisplay(row.lengthM, unitSystem, 2) : 0}
                              onChange={(e) => {
                                const v = parseFloat(e.target.value);
                                if (!Number.isNaN(v) && v >= 0) {
                                  updateRow(row.id, { lengthM: displayToM(v, unitSystem) });
                                }
                              }}
                              className="w-full min-h-[42px] px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-sm text-right text-slate-900 dark:text-slate-100 tabular-nums"
                            />
                          </td>
                          <td className="py-3 px-2.5 align-top">
                            <input
                              type="number"
                              step="any"
                              min={0}
                              value={row.widthM ? mToDisplay(row.widthM, unitSystem, 2) : 0}
                              onChange={(e) => {
                                const v = parseFloat(e.target.value);
                                if (!Number.isNaN(v) && v >= 0) {
                                  updateRow(row.id, { widthM: displayToM(v, unitSystem) });
                                }
                              }}
                              className="w-full min-h-[42px] px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-sm text-right text-slate-900 dark:text-slate-100 tabular-nums"
                            />
                          </td>
                          <td className="py-3 px-2.5 align-top">
                            <input
                              type="number"
                              step="any"
                              min={0}
                              value={
                                row.phase === 'roof'
                                  ? row.heightOrDepthM
                                  : row.heightOrDepthM
                                  ? mToDisplay(row.heightOrDepthM, unitSystem, 2)
                                  : 0
                              }
                              onChange={(e) => {
                                const v = parseFloat(e.target.value);
                                if (!Number.isNaN(v) && v >= 0) {
                                  updateRow(row.id, {
                                    heightOrDepthM:
                                      row.phase === 'roof' ? v : displayToM(v, unitSystem),
                                  });
                                }
                              }}
                              title={row.phase === 'roof' ? 'Pitch (degrees)' : undefined}
                              className="w-full min-h-[42px] px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-sm text-right text-slate-900 dark:text-slate-100 tabular-nums"
                            />
                          </td>
                          <td className="py-3 px-2.5 align-top">
                            <input
                              type="number"
                              step="any"
                              min={0}
                              value={row.areaM2 ? m2ToDisplay(row.areaM2, unitSystem, 1) : 0}
                              onChange={(e) => {
                                const v = parseFloat(e.target.value);
                                if (!Number.isNaN(v) && v >= 0) {
                                  updateRow(row.id, { areaM2: displayToM2(v, unitSystem) });
                                }
                              }}
                              className="w-full min-h-[42px] px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-sm text-right text-slate-900 dark:text-slate-100 tabular-nums"
                            />
                          </td>
                          <td className="py-3 px-2.5 align-top">
                            <input
                              type="number"
                              min={1}
                              step={1}
                              value={row.count}
                              onChange={(e) =>
                                updateRow(row.id, {
                                  count: Math.max(1, parseInt(e.target.value, 10) || 1),
                                })
                              }
                              className="w-full min-h-[42px] px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-sm font-bold text-right text-slate-900 dark:text-slate-100 tabular-nums"
                            />
                          </td>
                          <td className="py-3 px-2.5 align-top">
                            <div className="text-xs font-medium text-slate-800 dark:text-slate-200">
                              {row.sourceSheets.join(' · ')}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
                              {row.provenanceNote}
                            </div>
                          </td>
                          <td className="py-3 pl-2.5 pr-5 align-top text-right">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  updateRow(row.id, { status: 'verified' })
                                }
                                className={`inline-flex items-center gap-1 min-h-[36px] px-2.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                                  row.status === 'conflict'
                                    ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
                                    : row.status === 'needs_review'
                                    ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300'
                                    : row.status === 'reconciled'
                                    ? 'bg-sky-50 dark:bg-sky-950/60 border-sky-200 dark:border-sky-800 text-sky-700 dark:text-sky-300'
                                    : 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                                }`}
                                title="Click to mark as Verified"
                              >
                                {row.status === 'conflict' ? (
                                  <>
                                    <AlertOctagon className="w-3 h-3" /> Conflict
                                  </>
                                ) : row.status === 'needs_review' ? (
                                  <>
                                    <AlertTriangle className="w-3 h-3" /> Est.
                                  </>
                                ) : row.status === 'reconciled' ? (
                                  <>
                                    <GitMerge className="w-3 h-3" /> Synced
                                  </>
                                ) : (
                                  <>
                                    <Check className="w-3 h-3" /> High
                                  </>
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateRows(allRows.filter((x) => x.id !== row.id))
                                }
                                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                                aria-label="Delete takeoff row"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Push Reconciled Quantities to Estimate */}
      <section className="bg-slate-900 dark:bg-slate-900 text-white border border-slate-800 rounded-2xl p-5 sm:p-7 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-lg font-bold text-amber-400">
              Populate Estimate &amp; Master BOQ
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Populates Foundation, Frame &amp; Slab, Walls, Roof, Finishes, and Master BOQ while preserving manual edits.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowSyncSettings((v) => !v)}
              className="min-h-[48px] px-4 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-sm font-semibold text-slate-200 inline-flex items-center gap-2 cursor-pointer"
            >
              <Layers className="w-4 h-4 text-amber-400" />
              Target Phases
            </button>
            <button
              type="button"
              disabled={includedCount === 0}
              onClick={() => onApplyToBOQ()}
              className="min-h-[48px] px-5 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:bg-slate-700 disabled:text-slate-400 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <span>Apply to Estimate ({includedCount})</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {showSyncSettings && (
          <div className="pt-4 border-t border-slate-800 space-y-3 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-slate-400">Sync Behavior:</span>
              <select
                value={planReader.applyTargetMode}
                onChange={(e) =>
                  onUpdateApplyMode(e.target.value as PlanReaderState['applyTargetMode'])
                }
                className="min-h-[40px] px-3 rounded-lg border border-slate-700 bg-slate-950 text-sm text-slate-200"
              >
                <option value="replace_synced">Replace plan-synced items (preserve manual rows)</option>
                <option value="append">Append as additional rows</option>
              </select>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {[
                { key: 'updateFoundation' as const, label: 'Foundation & Substructure' },
                { key: 'updateFrameSlabs' as const, label: 'Frame Columns, Beams & Slabs' },
                { key: 'updateWalls' as const, label: 'Walls & Openings' },
                { key: 'updateRoof' as const, label: 'Roof Wings & Pitch' },
                { key: 'updateFinishes' as const, label: 'Finishes & Doors/Windows' },
              ].map((opt) => (
                <label
                  key={opt.key}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={planReader.syncOptions[opt.key]}
                    onChange={(e) =>
                      onUpdateSyncOptions({ [opt.key]: e.target.checked })
                    }
                    className="w-4 h-4 accent-amber-500"
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
