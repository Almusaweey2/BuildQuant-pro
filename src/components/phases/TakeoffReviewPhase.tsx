import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, FileUp, GitMerge } from 'lucide-react';
import type { PhaseId, PlanReaderState, UnitSystem } from '../../types/estimation';
import { reconcileDesignSet } from '../../utils/designSetReconciler';
import { PageHeader } from '../PageHeader';
import { UnifiedTakeoffPanel } from '../plan-reader/UnifiedTakeoffPanel';

interface TakeoffReviewPhaseProps {
  stepNum?: string;
  planReader: PlanReaderState;
  unitSystem: UnitSystem;
  showFramePhase?: boolean;
  onChange: (updated: PlanReaderState) => void;
  onApplyTakeoff: (scopeFilter?: string) => void;
  onNavigatePhase: (phase: PhaseId) => void;
}

export const TakeoffReviewPhase: React.FC<TakeoffReviewPhaseProps> = ({
  stepNum = '03',
  planReader,
  unitSystem,
  showFramePhase = true,
  onChange,
  onApplyTakeoff,
  onNavigatePhase,
}) => {
  const [applyBanner, setApplyBanner] = useState<string | null>(null);

  const extractedSheets = planReader.sheets.filter((s) => s.extractionStatus === 'extracted').length;
  const totalRows = planReader.unifiedTakeoff.length;

  const handleReconcile = (preserveUserEdits: boolean) => {
    const rec = reconcileDesignSet(
      planReader.sheets,
      planReader.unifiedTakeoff,
      preserveUserEdits
    );
    onChange({
      ...planReader,
      unifiedTakeoff: rec.unifiedTakeoff,
      reconciliationIssues: rec.issues,
      lastReconciledAt: rec.lastReconciledAt,
    });
  };

  const handleApplyToBOQ = (scopeFilter?: string) => {
    onApplyTakeoff(scopeFilter);
    const count = planReader.unifiedTakeoff.filter(
      (r) => r.included && (!scopeFilter || r.scopeTag === scopeFilter)
    ).length;
    setApplyBanner(
      `Applied ${count} reconciled takeoff line item${count === 1 ? '' : 's'} into your estimation pages.`
    );
  };

  return (
    <div className="space-y-8">
      <PageHeader
        stepNum={stepNum}
        kicker="Cross-Sheet Verification"
        title="Extracted Takeoff Review"
        description="Inspect extracted walls, openings, heights, structural members, and roof geometry across all sheets—resolve conflicts and apply directly to your estimate."
        metricLabel="Reconciled Line Items"
        metricValue={`${totalRows} row${totalRows === 1 ? '' : 's'}`}
        actions={
          <>
            <button
              type="button"
              onClick={() => onNavigatePhase('plan_reader')}
              className="min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center gap-2 cursor-pointer"
            >
              <FileUp className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span>Design Set Sheets ({extractedSheets}/{planReader.sheets.length})</span>
            </button>
            <button
              type="button"
              onClick={() => handleReconcile(true)}
              className="min-h-[44px] px-4 rounded-xl bg-slate-900 dark:bg-amber-600 hover:bg-slate-800 dark:hover:bg-amber-500 text-sm font-semibold text-white inline-flex items-center gap-2 cursor-pointer"
            >
              <GitMerge className="w-4 h-4" />
              <span>Sync Sheets</span>
            </button>
          </>
        }
      />

      {applyBanner && (
        <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="text-sm sm:text-base font-bold text-emerald-950 dark:text-emerald-100">
                {applyBanner}
              </div>
              <p className="text-xs sm:text-sm text-emerald-800 dark:text-emerald-300">
                Open any stage page below to fine-tune mixes, or inspect the complete Master BOQ.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                ['foundation', 'Foundation'],
                ...(showFramePhase ? ([['frame', 'Frame & Slab']] as Array<[PhaseId, string]>) : []),
                ['walls', 'Walls'],
                ['roof', 'Roofing'],
                ['finishes', 'Finishes'],
                ['boq', 'Master BOQ'],
              ] as Array<[PhaseId, string]>
            ).map(([phaseId, label]) => (
              <button
                key={phaseId}
                type="button"
                onClick={() => onNavigatePhase(phaseId)}
                className={`min-h-[40px] px-3.5 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                  phaseId === 'boq'
                    ? 'bg-slate-900 dark:bg-amber-600 text-white'
                    : 'bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200 hover:bg-emerald-100/60 dark:hover:bg-emerald-900/50'
                }`}
              >
                <span>{label}</span>
                {phaseId === 'boq' && <ArrowRight className="w-3.5 h-3.5" />}
              </button>
            ))}
          </div>
        </div>
      )}

      <UnifiedTakeoffPanel
        planReader={planReader}
        unitSystem={unitSystem}
        onReconcile={handleReconcile}
        onUpdateRows={(rows) =>
          onChange({
            ...planReader,
            unifiedTakeoff: rows,
          })
        }
        onUpdateSyncOptions={(patch) =>
          onChange({
            ...planReader,
            syncOptions: { ...planReader.syncOptions, ...patch },
          })
        }
        onUpdateApplyMode={(mode) =>
          onChange({
            ...planReader,
            applyTargetMode: mode,
          })
        }
        onApplyToBOQ={handleApplyToBOQ}
      />
    </div>
  );
};
