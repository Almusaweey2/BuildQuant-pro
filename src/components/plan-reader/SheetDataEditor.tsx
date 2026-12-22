import React from 'react';
import {
  AlertTriangle,
  Check,
  Compass,
  DoorOpen,
  HardHat,
  Home,
  Layers,
  PaintBucket,
  Plus,
  Ruler,
  Trash2,
} from 'lucide-react';
import type {
  DesignSheet,
  FinishScheduleTarget,
  PlanBlockGuess,
  PlanOpeningItem,
  PlanWallItem,
  PlanWallRole,
  RoofShape,
  RoofSheetType,
  SheetFinishSpecItem,
  SheetHeightMetrics,
  SheetRoofWingItem,
  SheetStructuralMemberItem,
  StructuralMemberKind,
  UnitSystem,
  WallOpeningKind,
} from '../../types/estimation';
import {
  createPlanOpeningItem,
  createPlanWallItem,
  createSheetFinishSpec,
  createSheetRoofWing,
  createSheetStructuralMember,
} from '../../utils/defaults';
import {
  areaUnitLabel,
  displayToM,
  displayToM2,
  lengthUnitLabel,
  m2ToDisplay,
  mToDisplay,
} from '../../utils/units';
import { DimensionInput } from '../DimensionInput';

interface SheetDataEditorProps {
  sheet: DesignSheet;
  unitSystem: UnitSystem;
  onUpdateSheet: (patch: Partial<DesignSheet>) => void;
}

export const SheetDataEditor: React.FC<SheetDataEditorProps> = ({
  sheet,
  unitSystem,
  onUpdateSheet,
}) => {
  const lenUnit = lengthUnitLabel(unitSystem);
  const areaUnit = areaUnitLabel(unitSystem);

  const updateWall = (wallId: string, patch: Partial<PlanWallItem>) => {
    onUpdateSheet({
      walls: sheet.walls.map((w) => (w.id === wallId ? { ...w, ...patch } : w)),
    });
  };

  const addWall = (role: PlanWallRole) => {
    onUpdateSheet({
      walls: [
        ...sheet.walls,
        createPlanWallItem(
          role === 'external'
            ? `External Wall ${sheet.walls.length + 1}`
            : `Internal Wall ${sheet.walls.length + 1}`,
          role,
          sheet.wallHeightM || 3.0
        ),
      ],
    });
  };

  const updateOpening = (opId: string, patch: Partial<PlanOpeningItem>) => {
    onUpdateSheet({
      openings: sheet.openings.map((o) => (o.id === opId ? { ...o, ...patch } : o)),
    });
  };

  const addOpening = (kind: WallOpeningKind) => {
    const countSame = sheet.openings.filter((o) => o.kind === kind).length + 1;
    const prefix = kind === 'door' ? 'D' : kind === 'window' ? 'W' : kind === 'arch' ? 'A' : 'CW';
    onUpdateSheet({
      openings: [...sheet.openings, createPlanOpeningItem(kind, `${prefix}${countSame}`)],
    });
  };

  const updateHeights = (patch: Partial<SheetHeightMetrics>) => {
    onUpdateSheet({
      heights: { ...sheet.heights, ...patch },
    });
  };

  const updateRoofWing = (wingId: string, patch: Partial<SheetRoofWingItem>) => {
    onUpdateSheet({
      roofWings: sheet.roofWings.map((rw) => (rw.id === wingId ? { ...rw, ...patch } : rw)),
    });
  };

  const updateStructMember = (memId: string, patch: Partial<SheetStructuralMemberItem>) => {
    onUpdateSheet({
      structuralMembers: sheet.structuralMembers.map((m) =>
        m.id === memId ? { ...m, ...patch } : m
      ),
    });
  };

  const updateFinishSpec = (finId: string, patch: Partial<SheetFinishSpecItem>) => {
    onUpdateSheet({
      finishesSpecs: sheet.finishesSpecs.map((f) =>
        f.id === finId ? { ...f, ...patch } : f
      ),
    });
  };

  const showFootprintCard =
    sheet.category === 'floor_plan' || sheet.category === 'roof_plan';
  const showWalls = sheet.category === 'floor_plan';
  const showOpenings = sheet.category === 'floor_plan' || sheet.category === 'schedule';
  const showHeights =
    sheet.category === 'section' ||
    sheet.category === 'elevation' ||
    sheet.category === 'structural_detail';
  const showRoofWings = sheet.category === 'roof_plan';
  const showStructuralMembers =
    sheet.category === 'structural_detail' ||
    sheet.category === 'section' ||
    (sheet.category === 'schedule' && sheet.structuralMembers.length > 0);
  const showFinishSpecs =
    sheet.category === 'schedule' ||
    sheet.category === 'elevation' ||
    sheet.finishesSpecs.length > 0;

  return (
    <div className="space-y-6">
      {/* Overall Footprint Card (Floor Plans & Roof Plans) */}
      {showFootprintCard && (
        <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Compass className="w-5 h-5 text-amber-600 dark:text-amber-400" />
              <h3 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                Overall Footprint &amp; Envelope
              </h3>
            </div>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
              {sheet.detectedUnit !== 'unknown'
                ? `Source unit: ${sheet.detectedUnit}`
                : 'Unit pending'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <DimensionInput
              id={`sheet-len-${sheet.id}`}
              label="Overall Length"
              value={sheet.overallLengthM ?? 0}
              unitSystem={unitSystem}
              min={0}
              onChange={(v: number) =>
                onUpdateSheet({
                  overallLengthM: v > 0 ? v : null,
                  footprintAreaM2:
                    v > 0 && (sheet.overallWidthM ?? 0) > 0
                      ? Math.round(v * (sheet.overallWidthM ?? 0) * 10) / 10
                      : sheet.footprintAreaM2,
                })
              }
            />
            <DimensionInput
              id={`sheet-wid-${sheet.id}`}
              label="Overall Width"
              value={sheet.overallWidthM ?? 0}
              unitSystem={unitSystem}
              min={0}
              onChange={(v: number) =>
                onUpdateSheet({
                  overallWidthM: v > 0 ? v : null,
                  footprintAreaM2:
                    v > 0 && (sheet.overallLengthM ?? 0) > 0
                      ? Math.round(v * (sheet.overallLengthM ?? 0) * 10) / 10
                      : sheet.footprintAreaM2,
                })
              }
            />
            <div className="space-y-1.5">
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
                Area ({areaUnit})
              </label>
              <input
                type="number"
                step="any"
                min={0}
                value={
                  sheet.footprintAreaM2
                    ? m2ToDisplay(sheet.footprintAreaM2, unitSystem, 1)
                    : ''
                }
                placeholder="Auto"
                onChange={(e) => {
                  const raw = parseFloat(e.target.value);
                  onUpdateSheet({
                    footprintAreaM2:
                      !Number.isNaN(raw) && raw > 0 ? displayToM2(raw, unitSystem) : null,
                  });
                }}
                className="w-full min-h-[48px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono tabular-nums text-base text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-600"
              />
            </div>
          </div>

          <input
            type="text"
            value={sheet.footprintNote || ''}
            onChange={(e) => onUpdateSheet({ footprintNote: e.target.value })}
            placeholder="Scale / layout summary note..."
            className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:bg-white dark:focus:bg-slate-950 text-sm text-slate-800 dark:text-slate-200 focus:outline-none focus:border-amber-600"
          />
        </section>
      )}

      {/* Section / Elevation Vertical Heights Card */}
      {showHeights && (
        <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-800/60">
            <div className="flex items-center gap-2.5">
              <Ruler className="w-5 h-5 text-amber-600 dark:text-amber-400" />
              <div>
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                  Vertical Heights, Levels &amp; Pitch ({sheet.scopeTag})
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                  Reconciles automatically with floor plan walls, foundation depth, and roof pitch.
                </p>
              </div>
            </div>
          </div>

          <div className="p-5 sm:p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Floor-to-Floor ({lenUnit})
                </label>
                <input
                  type="number"
                  step="any"
                  min={0}
                  value={
                    sheet.heights.floorToFloorHeightM
                      ? mToDisplay(sheet.heights.floorToFloorHeightM, unitSystem, 2)
                      : ''
                  }
                  placeholder="—"
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    updateHeights({
                      floorToFloorHeightM: !Number.isNaN(v) && v > 0 ? displayToM(v, unitSystem) : null,
                    });
                  }}
                  className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono tabular-nums text-xs text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Clear Wall Height ({lenUnit})
                </label>
                <input
                  type="number"
                  step="any"
                  min={0}
                  value={
                    sheet.heights.clearWallHeightM
                      ? mToDisplay(sheet.heights.clearWallHeightM, unitSystem, 2)
                      : ''
                  }
                  placeholder="—"
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    updateHeights({
                      clearWallHeightM: !Number.isNaN(v) && v > 0 ? displayToM(v, unitSystem) : null,
                    });
                  }}
                  className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono tabular-nums text-xs text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Slab Thickness ({lenUnit})
                </label>
                <input
                  type="number"
                  step="any"
                  min={0}
                  value={
                    sheet.heights.slabThicknessM
                      ? mToDisplay(sheet.heights.slabThicknessM, unitSystem, 3)
                      : ''
                  }
                  placeholder="—"
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    updateHeights({
                      slabThicknessM: !Number.isNaN(v) && v > 0 ? displayToM(v, unitSystem) : null,
                    });
                  }}
                  className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono tabular-nums text-xs text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Foundation Depth ({lenUnit})
                </label>
                <input
                  type="number"
                  step="any"
                  min={0}
                  value={
                    sheet.heights.foundationDepthM
                      ? mToDisplay(sheet.heights.foundationDepthM, unitSystem, 2)
                      : ''
                  }
                  placeholder="—"
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    updateHeights({
                      foundationDepthM: !Number.isNaN(v) && v > 0 ? displayToM(v, unitSystem) : null,
                    });
                  }}
                  className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono tabular-nums text-xs text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Substructure Plinth ({lenUnit})
                </label>
                <input
                  type="number"
                  step="any"
                  min={0}
                  value={
                    sheet.heights.substructureWallHeightM
                      ? mToDisplay(sheet.heights.substructureWallHeightM, unitSystem, 2)
                      : ''
                  }
                  placeholder="—"
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    updateHeights({
                      substructureWallHeightM:
                        !Number.isNaN(v) && v > 0 ? displayToM(v, unitSystem) : null,
                    });
                  }}
                  className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono tabular-nums text-xs text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Roof Pitch (deg °)
                </label>
                <input
                  type="number"
                  step="any"
                  min={0}
                  max={70}
                  value={sheet.heights.roofPitchDeg ?? ''}
                  placeholder="—"
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    updateHeights({
                      roofPitchDeg: !Number.isNaN(v) && v > 0 ? v : null,
                    });
                  }}
                  className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono tabular-nums text-xs text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Roof Ridge Rise ({lenUnit})
                </label>
                <input
                  type="number"
                  step="any"
                  min={0}
                  value={
                    sheet.heights.roofRiseM
                      ? mToDisplay(sheet.heights.roofRiseM, unitSystem, 2)
                      : ''
                  }
                  placeholder="—"
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    updateHeights({
                      roofRiseM: !Number.isNaN(v) && v > 0 ? displayToM(v, unitSystem) : null,
                    });
                  }}
                  className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono tabular-nums text-xs text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Parapet / Gable ({lenUnit})
                </label>
                <input
                  type="number"
                  step="any"
                  min={0}
                  value={
                    sheet.heights.parapetOrGableHeightM
                      ? mToDisplay(sheet.heights.parapetOrGableHeightM, unitSystem, 2)
                      : ''
                  }
                  placeholder="—"
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    updateHeights({
                      parapetOrGableHeightM:
                        !Number.isNaN(v) && v > 0 ? displayToM(v, unitSystem) : null,
                    });
                  }}
                  className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono tabular-nums text-xs text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <input
              type="text"
              value={sheet.heights.notes || ''}
              onChange={(e) => updateHeights({ notes: e.target.value })}
              placeholder="Vertical datum callouts (NG, DPC +450mm, FFL, Soffit Level)..."
              className="w-full min-h-[36px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-800 dark:text-slate-200"
            />
          </div>
        </section>
      )}

      {/* Floor Plan Wall Segments */}
      {showWalls && (
        <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-800/60">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <div>
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                  Wall Runs ({sheet.walls.length})
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Source: <strong className="text-slate-700 dark:text-slate-200">{sheet.sheetCode} {sheet.title}</strong> · Heights sync automatically with Section/Elevation sheets.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => addWall('external')}
                className="inline-flex items-center gap-1 min-h-[32px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> External
              </button>
              <button
                type="button"
                onClick={() => addWall('internal')}
                className="inline-flex items-center gap-1 min-h-[32px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Internal
              </button>
            </div>
          </div>

          {sheet.walls.length === 0 ? (
            <div className="p-5 text-center text-xs text-slate-500 dark:text-slate-400">
              No wall runs extracted on <strong>{sheet.title}</strong> yet. Run sheet extraction or add wall runs manually.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {sheet.walls.map((wall) => (
                <div
                  key={wall.id}
                  className={`p-3 sm:px-4 space-y-2.5 ${
                    wall.isUnclearOrEstimated ? 'bg-amber-50/40 dark:bg-amber-950/30' : ''
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <input
                      type="text"
                      value={wall.label}
                      onChange={(e) => updateWall(wall.id, { label: e.target.value })}
                      className="flex-1 min-w-[180px] min-h-[42px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-slate-100"
                    />
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 p-0.5">
                        {(['external', 'internal', 'partition'] as PlanWallRole[]).map((role) => (
                          <button
                            key={role}
                            type="button"
                            onClick={() =>
                              updateWall(wall.id, {
                                wallRole: role,
                                blockGuess:
                                  wall.blockGuess === 'unknown'
                                    ? role === 'external'
                                      ? '9inch_hollow'
                                      : '6inch_hollow'
                                    : wall.blockGuess,
                              })
                            }
                            className={`px-2 py-1 rounded-md text-[11px] font-semibold capitalize cursor-pointer ${
                              wall.wallRole === role
                                ? 'bg-slate-900 dark:bg-amber-600 text-white'
                                : 'text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {role}
                          </button>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          updateWall(wall.id, {
                            isUnclearOrEstimated: !wall.isUnclearOrEstimated,
                          })
                        }
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                          wall.isUnclearOrEstimated
                            ? 'bg-amber-100 dark:bg-amber-950/70 border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-300'
                            : 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                        }`}
                      >
                        {wall.isUnclearOrEstimated ? (
                          <>
                            <AlertTriangle className="w-3 h-3" /> Est.
                          </>
                        ) : (
                          <>
                            <Check className="w-3 h-3" /> OK
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onUpdateSheet({
                            walls: sheet.walls.filter((w) => w.id !== wall.id),
                          })
                        }
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                        aria-label="Delete wall"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 items-end">
                    <div>
                      <label className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-0.5">
                        Length ({lenUnit})
                      </label>
                      <input
                        type="number"
                        step="any"
                        min={0}
                        value={mToDisplay(wall.lengthM, unitSystem, 2)}
                        onChange={(e) => {
                          const v = parseFloat(e.target.value);
                          if (!Number.isNaN(v) && v >= 0) {
                            updateWall(wall.id, { lengthM: displayToM(v, unitSystem) });
                          }
                        }}
                        className="w-full min-h-[42px] px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-0.5">
                        Height ({lenUnit})
                      </label>
                      <input
                        type="number"
                        step="any"
                        min={0}
                        value={mToDisplay(wall.heightM, unitSystem, 2)}
                        onChange={(e) => {
                          const v = parseFloat(e.target.value);
                          if (!Number.isNaN(v) && v >= 0) {
                            updateWall(wall.id, { heightM: displayToM(v, unitSystem) });
                          }
                        }}
                        className="w-full min-h-[42px] px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-0.5">
                        Block Type
                      </label>
                      <select
                        value={wall.blockGuess}
                        onChange={(e) =>
                          updateWall(wall.id, { blockGuess: e.target.value as PlanBlockGuess })
                        }
                        className="w-full min-h-[42px] px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-800 dark:text-slate-100"
                      >
                        <option value="9inch_hollow">9&quot; Hollow</option>
                        <option value="9inch_solid">9&quot; Solid</option>
                        <option value="6inch_hollow">6&quot; Hollow</option>
                        <option value="5inch">5&quot; Block</option>
                        <option value="unknown">Auto by Role</option>
                      </select>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate pb-1.5">
                      Raw: {wall.rawReadText}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Openings (Floor Plan Counts OR Door/Window Schedule Specs) */}
      {showOpenings && (
        <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-800/60">
            <div className="flex items-center gap-2">
              <DoorOpen className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <div>
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                  {sheet.category === 'schedule'
                    ? `Door & Window Schedule (${sheet.openings.length})`
                    : `Plan Openings & Tags (${sheet.openings.length})`}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Source: <strong className="text-slate-700 dark:text-slate-200">{sheet.sheetCode} {sheet.title}</strong> ·{' '}
                  {sheet.category === 'schedule'
                    ? 'Exact dimensions by tag (D1, W1) pair automatically with floor plan counts.'
                    : 'Tags (D1, W1) cross-match with uploaded Schedule dimensions when reconciled.'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => addOpening('door')}
                className="inline-flex items-center gap-1 min-h-[32px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Door
              </button>
              <button
                type="button"
                onClick={() => addOpening('window')}
                className="inline-flex items-center gap-1 min-h-[32px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Window
              </button>
            </div>
          </div>

          {sheet.openings.length === 0 ? (
            <div className="p-5 text-center text-xs text-slate-500 dark:text-slate-400">
              No doors or windows extracted from this sheet yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {sheet.openings.map((op) => (
                <div
                  key={op.id}
                  className={`p-3 sm:px-4 space-y-2 ${
                    op.isUnclearOrEstimated ? 'bg-amber-50/40 dark:bg-amber-950/30' : ''
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                      <input
                        type="text"
                        value={op.tag}
                        onChange={(e) => updateOpening(op.id, { tag: e.target.value })}
                        className="w-14 min-h-[42px] px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono text-xs font-bold text-center text-slate-900 dark:text-slate-100"
                        aria-label="Opening tag"
                      />
                      <input
                        type="text"
                        value={op.label}
                        onChange={(e) => updateOpening(op.id, { label: e.target.value })}
                        className="flex-1 min-h-[42px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <select
                        value={op.kind}
                        onChange={(e) =>
                          updateOpening(op.id, { kind: e.target.value as WallOpeningKind })
                        }
                        className="min-h-[32px] px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-800 dark:text-slate-100"
                      >
                        <option value="door">Door</option>
                        <option value="window">Window</option>
                        <option value="arch">Arch</option>
                        <option value="curtain_wall">Curtain Wall</option>
                      </select>
                      <button
                        type="button"
                        onClick={() =>
                          updateOpening(op.id, {
                            isUnclearOrEstimated: !op.isUnclearOrEstimated,
                          })
                        }
                        className={`px-2 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                          op.isUnclearOrEstimated
                            ? 'bg-amber-100 dark:bg-amber-950/70 border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-300'
                            : 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                        }`}
                      >
                        {op.isUnclearOrEstimated ? 'Est.' : 'OK'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateSheet({
                            openings: sheet.openings.filter((o) => o.id !== op.id),
                          })
                        }
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                        aria-label="Delete opening"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 items-end">
                    <div>
                      <label className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-0.5">
                        Width ({lenUnit})
                      </label>
                      <input
                        type="number"
                        step="any"
                        min={0}
                        value={mToDisplay(op.widthM, unitSystem, 2)}
                        onChange={(e) => {
                          const v = parseFloat(e.target.value);
                          if (!Number.isNaN(v) && v >= 0) {
                            updateOpening(op.id, { widthM: displayToM(v, unitSystem) });
                          }
                        }}
                        className="w-full min-h-[42px] px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs text-slate-900 dark:text-slate-100 tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-0.5">
                        Height ({lenUnit})
                      </label>
                      <input
                        type="number"
                        step="any"
                        min={0}
                        value={mToDisplay(op.heightM, unitSystem, 2)}
                        onChange={(e) => {
                          const v = parseFloat(e.target.value);
                          if (!Number.isNaN(v) && v >= 0) {
                            updateOpening(op.id, { heightM: displayToM(v, unitSystem) });
                          }
                        }}
                        className="w-full min-h-[42px] px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs text-slate-900 dark:text-slate-100 tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-0.5">
                        Count
                      </label>
                      <input
                        type="number"
                        min={1}
                        step={1}
                        value={op.count}
                        onChange={(e) => {
                          const v = parseInt(e.target.value, 10);
                          if (!Number.isNaN(v) && v >= 1) updateOpening(op.id, { count: v });
                        }}
                        className="w-full min-h-[42px] px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs font-bold text-slate-900 dark:text-slate-100 tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-0.5">
                        Material / Raw
                      </label>
                      <input
                        type="text"
                        value={op.frameMaterial || op.rawReadText}
                        onChange={(e) => updateOpening(op.id, { frameMaterial: e.target.value })}
                        className="w-full min-h-[42px] px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-[11px] text-slate-700 dark:text-slate-300"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Roof Plan Wings */}
      {showRoofWings && (
        <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-800/60">
            <div className="flex items-center gap-2">
              <Home className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <div>
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                  Roof Wings &amp; Footprint Geometry ({sheet.roofWings.length})
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Pitch will auto-sync from Section/Elevation if left blank.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                onUpdateSheet({
                  roofWings: [
                    ...sheet.roofWings,
                    createSheetRoofWing(`Roof Wing ${sheet.roofWings.length + 1}`),
                  ],
                })
              }
              className="inline-flex items-center gap-1 min-h-[32px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Wing
            </button>
          </div>

          {sheet.roofWings.length === 0 ? (
            <div className="p-5 text-center text-xs text-slate-500 dark:text-slate-400">
              No roof wings extracted yet. Read the Roof Plan sheet or add wings manually.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {sheet.roofWings.map((rw) => (
                <div key={rw.id} className="p-3 sm:px-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <input
                      type="text"
                      value={rw.label}
                      onChange={(e) => updateRoofWing(rw.id, { label: e.target.value })}
                      className="flex-1 min-w-[180px] min-h-[42px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-slate-100"
                    />
                    <div className="flex items-center gap-1.5">
                      <select
                        value={rw.roofShape}
                        onChange={(e) =>
                          updateRoofWing(rw.id, { roofShape: e.target.value as RoofShape })
                        }
                        className="min-h-[32px] px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-800 dark:text-slate-100"
                      >
                        <option value="gable">Gable</option>
                        <option value="hip">Hip</option>
                        <option value="dutch_gable">Dutch Gable</option>
                        <option value="mono">Mono-Pitch</option>
                        <option value="flat_parapet">Flat Parapet</option>
                      </select>
                      <button
                        type="button"
                        onClick={() =>
                          updateRoofWing(rw.id, {
                            isUnclearOrEstimated: !rw.isUnclearOrEstimated,
                          })
                        }
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                          rw.isUnclearOrEstimated
                            ? 'bg-amber-100 dark:bg-amber-950/70 border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-300'
                            : 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                        }`}
                      >
                        {rw.isUnclearOrEstimated ? (
                          <>
                            <AlertTriangle className="w-3 h-3" /> Est.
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
                          onUpdateSheet({
                            roofWings: sheet.roofWings.filter((x) => x.id !== rw.id),
                          })
                        }
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    <div>
                      <label className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-0.5">
                        Span ({lenUnit})
                      </label>
                      <input
                        type="number"
                        step="any"
                        value={mToDisplay(rw.spanM, unitSystem, 2)}
                        onChange={(e) => {
                          const v = parseFloat(e.target.value);
                          if (!Number.isNaN(v) && v >= 0) {
                            updateRoofWing(rw.id, { spanM: displayToM(v, unitSystem) });
                          }
                        }}
                        className="w-full min-h-[42px] px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs text-slate-900 dark:text-slate-100 tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-0.5">
                        Length ({lenUnit})
                      </label>
                      <input
                        type="number"
                        step="any"
                        value={mToDisplay(rw.lengthM, unitSystem, 2)}
                        onChange={(e) => {
                          const v = parseFloat(e.target.value);
                          if (!Number.isNaN(v) && v >= 0) {
                            updateRoofWing(rw.id, { lengthM: displayToM(v, unitSystem) });
                          }
                        }}
                        className="w-full min-h-[42px] px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs text-slate-900 dark:text-slate-100 tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-0.5">
                        Overhang ({lenUnit})
                      </label>
                      <input
                        type="number"
                        step="any"
                        value={mToDisplay(rw.overhangM, unitSystem, 2)}
                        onChange={(e) => {
                          const v = parseFloat(e.target.value);
                          if (!Number.isNaN(v) && v >= 0) {
                            updateRoofWing(rw.id, { overhangM: displayToM(v, unitSystem) });
                          }
                        }}
                        className="w-full min-h-[42px] px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs text-slate-900 dark:text-slate-100 tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-0.5">
                        Pitch (°)
                      </label>
                      <input
                        type="number"
                        step="any"
                        value={rw.pitchDegrees ?? ''}
                        placeholder="From Section"
                        onChange={(e) => {
                          const v = parseFloat(e.target.value);
                          updateRoofWing(rw.id, {
                            pitchDegrees: !Number.isNaN(v) && v > 0 ? v : null,
                          });
                        }}
                        className="w-full min-h-[42px] px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs text-slate-900 dark:text-slate-100 tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-0.5">
                        Sheet Type
                      </label>
                      <select
                        value={rw.sheetTypeGuess || 'longspan_alu'}
                        onChange={(e) =>
                          updateRoofWing(rw.id, {
                            sheetTypeGuess: e.target.value as RoofSheetType,
                          })
                        }
                        className="w-full min-h-[42px] px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-800 dark:text-slate-100"
                      >
                        <option value="longspan_alu">Longspan Alu</option>
                        <option value="stone_coated">Stone Coated</option>
                        <option value="corrugated">Corrugated</option>
                      </select>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Structural Members & Rebar Details */}
      {showStructuralMembers && (
        <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-800/60">
            <div className="flex items-center gap-2">
              <HardHat className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <div>
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                  Structural Members &amp; Rebar ({sheet.structuralMembers.length})
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Footings, columns, beams, and slabs with rebar callouts.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  onUpdateSheet({
                    structuralMembers: [
                      ...sheet.structuralMembers,
                      createSheetStructuralMember('pad_footing', `P${sheet.structuralMembers.length + 1}`),
                    ],
                  })
                }
                className="inline-flex items-center gap-1 min-h-[32px] px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Footing
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateSheet({
                    structuralMembers: [
                      ...sheet.structuralMembers,
                      createSheetStructuralMember('column', `C${sheet.structuralMembers.length + 1}`),
                    ],
                  })
                }
                className="inline-flex items-center gap-1 min-h-[32px] px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Col/Beam
              </button>
            </div>
          </div>

          {sheet.structuralMembers.length === 0 ? (
            <div className="p-5 text-center text-xs text-slate-500 dark:text-slate-400">
              No structural footings, columns, beams, or slabs extracted from this sheet yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {sheet.structuralMembers.map((m) => (
                <div key={m.id} className="p-3 sm:px-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-1 min-w-[210px]">
                      <input
                        type="text"
                        value={m.tag}
                        onChange={(e) => updateStructMember(m.id, { tag: e.target.value })}
                        className="w-16 min-h-[42px] px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono text-xs font-bold text-center text-slate-900 dark:text-slate-100"
                      />
                      <input
                        type="text"
                        value={m.label}
                        onChange={(e) => updateStructMember(m.id, { label: e.target.value })}
                        className="flex-1 min-h-[42px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <select
                        value={m.memberType}
                        onChange={(e) =>
                          updateStructMember(m.id, {
                            memberType: e.target.value as StructuralMemberKind,
                          })
                        }
                        className="min-h-[32px] px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-800 dark:text-slate-100"
                      >
                        <option value="strip_footing">Strip Footing</option>
                        <option value="pad_footing">Pad Footing</option>
                        <option value="raft">Raft Slab</option>
                        <option value="column">RC Column</option>
                        <option value="beam">RC Beam</option>
                        <option value="slab">Suspended Slab</option>
                        <option value="lintel">Lintel</option>
                      </select>
                      <button
                        type="button"
                        onClick={() =>
                          updateStructMember(m.id, {
                            isUnclearOrEstimated: !m.isUnclearOrEstimated,
                          })
                        }
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                          m.isUnclearOrEstimated
                            ? 'bg-amber-100 dark:bg-amber-950/70 border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-300'
                            : 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                        }`}
                      >
                        {m.isUnclearOrEstimated ? (
                          <>
                            <AlertTriangle className="w-3 h-3" /> Est.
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
                          onUpdateSheet({
                            structuralMembers: sheet.structuralMembers.filter((x) => x.id !== m.id),
                          })
                        }
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                    <div>
                      <label className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-0.5">
                        Count
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={m.count}
                        onChange={(e) =>
                          updateStructMember(m.id, {
                            count: Math.max(1, parseInt(e.target.value, 10) || 1),
                          })
                        }
                        className="w-full min-h-[42px] px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs font-bold text-slate-900 dark:text-slate-100 tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-0.5">
                        Len/X ({lenUnit})
                      </label>
                      <input
                        type="number"
                        step="any"
                        value={mToDisplay(m.lengthM, unitSystem, 2)}
                        onChange={(e) => {
                          const v = parseFloat(e.target.value);
                          if (!Number.isNaN(v) && v >= 0) {
                            updateStructMember(m.id, { lengthM: displayToM(v, unitSystem) });
                          }
                        }}
                        className="w-full min-h-[42px] px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs text-slate-900 dark:text-slate-100 tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-0.5">
                        Width ({lenUnit})
                      </label>
                      <input
                        type="number"
                        step="any"
                        value={mToDisplay(m.widthM, unitSystem, 2)}
                        onChange={(e) => {
                          const v = parseFloat(e.target.value);
                          if (!Number.isNaN(v) && v >= 0) {
                            updateStructMember(m.id, { widthM: displayToM(v, unitSystem) });
                          }
                        }}
                        className="w-full min-h-[42px] px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs text-slate-900 dark:text-slate-100 tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-0.5">
                        Depth/Thk ({lenUnit})
                      </label>
                      <input
                        type="number"
                        step="any"
                        value={mToDisplay(m.depthOrThicknessM, unitSystem, 3)}
                        onChange={(e) => {
                          const v = parseFloat(e.target.value);
                          if (!Number.isNaN(v) && v >= 0) {
                            updateStructMember(m.id, {
                              depthOrThicknessM: displayToM(v, unitSystem),
                            });
                          }
                        }}
                        className="w-full min-h-[42px] px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs text-slate-900 dark:text-slate-100 tabular-nums"
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-0.5">
                        Rebar Note &amp; Mix
                      </label>
                      <input
                        type="text"
                        value={m.rebarSummary}
                        onChange={(e) => updateStructMember(m.id, { rebarSummary: e.target.value })}
                        className="w-full min-h-[42px] px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono text-xs text-slate-800 dark:text-slate-200"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Finishes Specifications Schedule */}
      {showFinishSpecs && (
        <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-800/60">
            <div className="flex items-center gap-2">
              <PaintBucket className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <div>
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                  Finishes Specifications ({sheet.finishesSpecs.length})
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Tile, ceiling, plaster, and paint specs paired with floor plan areas.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                onUpdateSheet({
                  finishesSpecs: [
                    ...sheet.finishesSpecs,
                    createSheetFinishSpec('floor_tile', sheet.scopeTag),
                  ],
                })
              }
              className="inline-flex items-center gap-1 min-h-[32px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Spec
            </button>
          </div>

          {sheet.finishesSpecs.length === 0 ? (
            <div className="p-5 text-center text-xs text-slate-500 dark:text-slate-400">
              No room finish specs extracted on this sheet yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {sheet.finishesSpecs.map((fs) => (
                <div key={fs.id} className="p-3 sm:px-4 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                  <div className="sm:col-span-3">
                    <select
                      value={fs.finishTarget}
                      onChange={(e) =>
                        updateFinishSpec(fs.id, {
                          finishTarget: e.target.value as FinishScheduleTarget,
                        })
                      }
                      className="w-full min-h-[42px] px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-800 dark:text-slate-100"
                    >
                      <option value="floor_tile">Floor Tile</option>
                      <option value="wall_tile">Wall Tile</option>
                      <option value="ceiling">Ceiling</option>
                      <option value="plaster">Plaster / Render</option>
                      <option value="paint">Paint / Cladding</option>
                    </select>
                  </div>
                  <div className="sm:col-span-4">
                    <input
                      type="text"
                      value={fs.label}
                      onChange={(e) => updateFinishSpec(fs.id, { label: e.target.value })}
                      className="w-full min-h-[42px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <input
                      type="text"
                      value={fs.specSummary}
                      onChange={(e) => updateFinishSpec(fs.id, { specSummary: e.target.value })}
                      placeholder="Spec summary"
                      className="w-full min-h-[42px] px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-700 dark:text-slate-300"
                    />
                  </div>
                  <div className="sm:col-span-2 flex items-center gap-1.5">
                    <input
                      type="number"
                      step="any"
                      value={fs.areaM2 ? m2ToDisplay(fs.areaM2, unitSystem, 1) : ''}
                      placeholder={areaUnit}
                      onChange={(e) => {
                        const v = parseFloat(e.target.value);
                        updateFinishSpec(fs.id, {
                          areaM2: !Number.isNaN(v) && v > 0 ? displayToM2(v, unitSystem) : null,
                        });
                      }}
                      className="w-full min-h-[42px] px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs text-slate-900 dark:text-slate-100 tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSheet({
                          finishesSpecs: sheet.finishesSpecs.filter((x) => x.id !== fs.id),
                        })
                      }
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
