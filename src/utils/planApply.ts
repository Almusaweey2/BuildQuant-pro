import type {
  AppState,
  CeilingZoneRow,
  FinishOpeningRow,
  FoundationPadRow,
  FoundationRaftRow,
  FoundationSlabRow,
  FoundationStripRow,
  FoundationWallRow,
  FrameBeamRow,
  FrameColumnRow,
  FrameSlabRow,
  RoofWing,
  SiteClearanceRow,
  TilingZoneRow,
  UnifiedTakeoffRow,
  WallBlockType,
  WallFloorConfig,
  WallOpening,
  WallOpeningKind,
  WallSegmentRow,
} from '../types/estimation';
import { reconcileDesignSet } from './designSetReconciler';
import {
  createBeamRow,
  createCeilingZone,
  createColumnRow,
  createDefaultRoofWing,
  createFinishOpening,
  createFoundationSlabRow,
  createFoundationWallRow,
  createFrameSlabRow,
  createPadRow,
  createRaftRow,
  createSiteClearanceRow,
  createStripRow,
  createTilingZone,
  uid,
} from './defaults';

function toWallBlockType(row: UnifiedTakeoffRow): WallBlockType {
  if (row.meta?.blockType) return row.meta.blockType;
  const spec = row.specLabel.toLowerCase();
  if (spec.includes('9') && spec.includes('solid')) return '9inch_solid';
  if (spec.includes('9')) return '9inch_hollow';
  if (spec.includes('5')) return '5inch';
  if (spec.includes('brick')) return 'brick';
  if (spec.includes('6')) return '6inch_hollow';
  return row.roleOrKind === 'external' ? '9inch_hollow' : '6inch_hollow';
}

function toOpeningKind(row: UnifiedTakeoffRow): WallOpeningKind {
  if (row.meta?.openingKind) return row.meta.openingKind;
  if (
    row.roleOrKind === 'door' ||
    row.roleOrKind === 'window' ||
    row.roleOrKind === 'arch' ||
    row.roleOrKind === 'curtain_wall'
  ) {
    return row.roleOrKind;
  }
  return 'door';
}

export function applyPlanTakeoffToState(
  prev: AppState,
  targetScopeFilter?: string
): AppState {
  const nowIso = new Date().toISOString();
  const { sheets, applyTargetMode, syncOptions } = prev.planReader;

  // Ensure unifiedTakeoff is up to date if user hasn't reconciled yet
  let unified = prev.planReader.unifiedTakeoff;
  let issues = prev.planReader.reconciliationIssues;
  let lastReconciledAt = prev.planReader.lastReconciledAt;

  if (!unified || unified.length === 0) {
    const rec = reconcileDesignSet(sheets, [], true);
    unified = rec.unifiedTakeoff;
    issues = rec.issues;
    lastReconciledAt = rec.lastReconciledAt;
  }

  const activeRows = unified.filter(
    (r) => r.included && (!targetScopeFilter || r.scopeTag === targetScopeFilter)
  );
  if (activeRows.length === 0) {
    return prev;
  }

  let nextSetup = { ...prev.setup };
  let nextWalls = { ...prev.walls, floors: [...prev.walls.floors] };
  let nextFoundation = { ...prev.foundation };
  let nextFrame = { ...prev.frame };
  let nextRoof = { ...prev.roof, wings: [...prev.roof.wings] };
  let nextFinishes = { ...prev.finishes };

  // 1. Walls & Openings (Grouped by floor scopeTag)
  const wallRows = activeRows.filter((r) => r.phase === 'walls');
  const openingRows = activeRows.filter((r) => r.phase === 'openings');

  if (syncOptions.updateWalls && (wallRows.length > 0 || openingRows.length > 0)) {
    const scopeOrder: string[] = [];
    for (const r of [...wallRows, ...openingRows]) {
      if (!scopeOrder.includes(r.scopeTag)) scopeOrder.push(r.scopeTag);
    }

    let updatedFloors = [...nextWalls.floors];
    const hasAnySyncedFloor = updatedFloors.some((fl) => Boolean(fl.sourcePlanLevelId));
    if (applyTargetMode === 'replace_synced' && !hasAnySyncedFloor) {
      updatedFloors = updatedFloors.filter((fl) => fl.label.toLowerCase().includes('fence'));
    }

    for (const scopeTag of scopeOrder) {
      const scopeWalls = wallRows.filter((r) => r.scopeTag === scopeTag);
      const scopeOpenings = openingRows.filter((r) => r.scopeTag === scopeTag);

      const mappedSegments: WallSegmentRow[] = scopeWalls.map((w) => ({
        id: uid('wseg'),
        label: `${w.label}${w.status === 'needs_review' ? ' (Est.)' : ''}`,
        lengthM: Math.max(0.1, Number(w.lengthM) || 0),
        heightM: Math.max(0.5, Number(w.heightOrDepthM) || 3.0),
        blockType: toWallBlockType(w),
        mortarMix: '1:6',
        lintelType: w.roleOrKind === 'external' ? 'continuous_chain' : 'openings_only',
        fromPlanReader: true,
      }));

      const mappedOpenings: WallOpening[] = scopeOpenings.map((op) => {
        const kind = toOpeningKind(op);
        return {
          id: uid('op'),
          tag: op.tag || (kind === 'door' ? 'D1' : 'W1'),
          kind,
          label: op.label || 'Opening',
          widthM: Math.max(0.3, Number(op.widthM) || 0.9),
          heightM: Math.max(0.3, Number(op.heightOrDepthM) || 2.1),
          count: Math.max(1, Math.round(Number(op.count) || 1)),
          fromPlanReader: true,
        };
      });

      const syncKey = `designset-${scopeTag.toLowerCase().replace(/\s+/g, '-')}`;
      const existingIdx = updatedFloors.findIndex(
        (fl) =>
          fl.sourcePlanLevelId === syncKey ||
          fl.label.toLowerCase() === scopeTag.toLowerCase()
      );

      if (existingIdx >= 0 && applyTargetMode === 'replace_synced') {
        const existing = updatedFloors[existingIdx];
        const manualSegments = existing.segments.filter((s) => !s.fromPlanReader);
        const manualOpenings = existing.openings.filter((o) => !o.fromPlanReader);
        updatedFloors[existingIdx] = {
          ...existing,
          label: scopeTag,
          sourcePlanLevelId: syncKey,
          appliedFromPlanAt: nowIso,
          segments: [...mappedSegments, ...manualSegments],
          openings: [...mappedOpenings, ...manualOpenings],
        };
      } else if (existingIdx >= 0 && applyTargetMode === 'append') {
        const existing = updatedFloors[existingIdx];
        updatedFloors[existingIdx] = {
          ...existing,
          appliedFromPlanAt: nowIso,
          segments: [...existing.segments, ...mappedSegments],
          openings: [...existing.openings, ...mappedOpenings],
        };
      } else {
        const newFloor: WallFloorConfig = {
          id: uid('floor-ds'),
          label: scopeTag,
          segments: mappedSegments,
          openings: mappedOpenings,
          sourcePlanLevelId: syncKey,
          appliedFromPlanAt: nowIso,
        };
        updatedFloors.push(newFloor);
      }
    }

    if (updatedFloors.length > 0) {
      nextWalls = { ...nextWalls, floors: updatedFloors };
      const buildingFloorsCount = Math.max(
        1,
        updatedFloors.filter((f) => !f.label.toLowerCase().includes('fence')).length
      );
      nextSetup = {
        ...nextSetup,
        floors: buildingFloorsCount,
        buildingType:
          buildingFloorsCount > 1 && nextSetup.buildingType === 'bungalow'
            ? 'multi_story'
            : nextSetup.buildingType,
        structuralSystem:
          buildingFloorsCount > 1 ? 'rc_frame' : nextSetup.structuralSystem,
      };
    }
  }

  // 2. Foundation & Substructure
  const fdnRows = activeRows.filter((r) => r.phase === 'foundation');
  if (syncOptions.updateFoundation && fdnRows.length > 0) {
    const hasSyncedFoundation =
      nextFoundation.stripTrenches.some((r) => r.fromPlanReader) ||
      nextFoundation.padFootings.some((r) => r.fromPlanReader) ||
      nextFoundation.foundationWalls.some((r) => r.fromPlanReader) ||
      nextFoundation.floorSlabs.some((r) => r.fromPlanReader);

    const stripSeed = nextFoundation.stripTrenches[0] || createStripRow();
    const padSeed = nextFoundation.padFootings[0] || createPadRow();
    const raftSeed = nextFoundation.raftSlabs[0] || createRaftRow();
    const wallSeed = nextFoundation.foundationWalls[0] || createFoundationWallRow();
    const clrSeed = nextFoundation.siteClearances[0] || createSiteClearanceRow();
    const slabSeed = nextFoundation.floorSlabs[0] || createFoundationSlabRow();

    const newStrips: FoundationStripRow[] = [];
    const newPads: FoundationPadRow[] = [];
    const newRafts: FoundationRaftRow[] = [];
    const newWalls: FoundationWallRow[] = [];
    const newClearances: SiteClearanceRow[] = [];
    const newSlabs: FoundationSlabRow[] = [];

    for (const r of fdnRows) {
      if (r.subType === 'strip_footing') {
        newStrips.push({
          ...stripSeed,
          id: uid('strip'),
          label: r.label,
          count: Math.max(1, r.count),
          lengthM: Math.max(0.5, r.lengthM),
          widthM: Math.max(0.3, r.widthM || 0.68),
          depthM: Math.max(0.3, r.heightOrDepthM || 0.9),
          fromPlanReader: true,
          sourcePlanLevelId: r.id,
        });
      } else if (r.subType === 'pad_footing') {
        newPads.push({
          ...padSeed,
          id: uid('pad'),
          label: `${r.tag ? `${r.tag} · ` : ''}${r.label}`,
          count: Math.max(1, r.count),
          lengthM: Math.max(0.4, r.lengthM || 1.2),
          widthM: Math.max(0.4, r.widthM || 1.2),
          depthM: Math.max(0.4, r.heightOrDepthM || 1.4),
          bottomBarSize: r.meta?.mainBarSize === 'Y12' ? 'Y12' : 'Y16',
          bottomSpacingMm: r.meta?.stirrupSpacingMm || 150,
          fromPlanReader: true,
          sourcePlanLevelId: r.id,
        });
      } else if (r.subType === 'raft_slab') {
        const area = r.areaM2 > 0 ? r.areaM2 : Math.max(10, r.lengthM * r.widthM);
        newRafts.push({
          ...raftSeed,
          id: uid('raft'),
          label: r.label,
          areaM2: area,
          slabThicknessM: Math.max(0.15, r.heightOrDepthM || 0.25),
          fromPlanReader: true,
          sourcePlanLevelId: r.id,
        });
      } else if (r.subType === 'substructure_wall') {
        const courses = Math.max(2, Math.round((r.heightOrDepthM || 0.9) / 0.225));
        newWalls.push({
          ...wallSeed,
          id: uid('fwall'),
          label: r.label,
          lengthM: Math.max(1, r.lengthM),
          courses,
          fromPlanReader: true,
          sourcePlanLevelId: r.id,
        });
      } else if (r.subType === 'floor_footprint') {
        const area = r.areaM2 > 0 ? r.areaM2 : Math.max(10, r.lengthM * r.widthM);
        newClearances.push({
          ...clrSeed,
          id: uid('clr'),
          label: `Site Clearance & Margin (${r.scopeTag})`,
          areaM2: Math.round(area * 1.12 * 10) / 10,
          fromPlanReader: true,
          sourcePlanLevelId: r.id,
        });
        newSlabs.push({
          ...slabSeed,
          id: uid('fslab'),
          label: r.label,
          areaM2: area,
          oversiteThicknessM: Math.max(0.08, Math.min(0.35, r.heightOrDepthM || 0.15)),
          fromPlanReader: true,
          sourcePlanLevelId: r.id,
        });
      }
    }

    if (newPads.length > 0 && nextSetup.structuralSystem !== 'rc_frame') {
      nextSetup = { ...nextSetup, structuralSystem: 'rc_frame' };
    }

    const filterPreserved = <T extends { fromPlanReader?: boolean }>(arr: T[]) =>
      applyTargetMode === 'replace_synced'
        ? hasSyncedFoundation
          ? arr.filter((x) => !x.fromPlanReader)
          : []
        : arr;

    nextFoundation = {
      ...nextFoundation,
      stripTrenches:
        newStrips.length > 0
          ? [...newStrips, ...filterPreserved(nextFoundation.stripTrenches)]
          : nextFoundation.stripTrenches,
      padFootings:
        newPads.length > 0
          ? [...newPads, ...filterPreserved(nextFoundation.padFootings)]
          : nextFoundation.padFootings,
      raftSlabs:
        newRafts.length > 0
          ? [...newRafts, ...filterPreserved(nextFoundation.raftSlabs)]
          : nextFoundation.raftSlabs,
      foundationWalls:
        newWalls.length > 0
          ? [...newWalls, ...filterPreserved(nextFoundation.foundationWalls)]
          : nextFoundation.foundationWalls,
      siteClearances:
        newClearances.length > 0
          ? [...newClearances, ...filterPreserved(nextFoundation.siteClearances)]
          : nextFoundation.siteClearances,
      floorSlabs:
        newSlabs.length > 0
          ? [...newSlabs, ...filterPreserved(nextFoundation.floorSlabs)]
          : nextFoundation.floorSlabs,
    };
  }

  // 3. Structural Frame (Columns, Beams, Suspended Slabs)
  const frameRows = activeRows.filter((r) => r.phase === 'frame');
  if (syncOptions.updateFrameSlabs && frameRows.length > 0) {
    const colSeed = nextFrame.columnGroups[0] || createColumnRow();
    const beamSeed = nextFrame.beamGroups[0] || createBeamRow();
    const slabSeed = nextFrame.slabGroups[0] || createFrameSlabRow();

    const newCols: FrameColumnRow[] = [];
    const newBeams: FrameBeamRow[] = [];
    const newSlabs: FrameSlabRow[] = [];

    for (const r of frameRows) {
      if (r.subType === 'column') {
        newCols.push({
          ...colSeed,
          id: uid('col'),
          typeTag: r.tag || 'C1',
          label: r.label,
          count: Math.max(1, r.count),
          widthM: Math.max(0.15, Math.min(1.5, r.widthM || 0.23)),
          depthM: Math.max(0.15, Math.min(1.5, r.lengthM || 0.23)),
          heightM: Math.max(1.5, r.heightOrDepthM || 3.0),
          barsPerMember: Math.max(4, r.meta?.barsCount || 4),
          mainBarSize: r.meta?.mainBarSize || 'Y16',
          stirrupBarSize: r.meta?.stirrupBarSize || 'Y8',
          stirrupSpacingMm: r.meta?.stirrupSpacingMm || 200,
          fromPlanReader: true,
          sourcePlanLevelId: r.id,
        });
      } else if (r.subType === 'beam') {
        const isRoof = r.scopeTag.toLowerCase().includes('roof');
        const isGround = r.scopeTag.toLowerCase().includes('sub');
        newBeams.push({
          ...beamSeed,
          id: uid('beam'),
          typeTag: r.tag || 'B1',
          beamLevel: isRoof ? 'roof' : isGround ? 'ground' : 'floor',
          label: r.label,
          count: Math.max(1, r.count),
          lengthM: Math.max(1, r.lengthM || 20),
          widthM: Math.max(0.15, Math.min(0.9, r.widthM || 0.23)),
          depthM: Math.max(0.2, Math.min(1.2, r.heightOrDepthM || 0.45)),
          topBarsCount: Math.max(2, Math.floor((r.meta?.barsCount || 4) / 2)),
          bottomBarsCount: Math.max(2, Math.ceil((r.meta?.barsCount || 4) / 2)),
          topBarSize: r.meta?.mainBarSize || 'Y16',
          bottomBarSize: r.meta?.mainBarSize || 'Y16',
          stirrupBarSize: r.meta?.stirrupBarSize || 'Y8',
          stirrupSpacingMm: r.meta?.stirrupSpacingMm || 200,
          fromPlanReader: true,
          sourcePlanLevelId: r.id,
        });
      } else if (r.subType === 'suspended_slab') {
        const area = r.areaM2 > 0 ? r.areaM2 : Math.max(10, r.lengthM * r.widthM);
        newSlabs.push({
          ...slabSeed,
          id: uid('fslab'),
          label: r.label,
          areaM2: area,
          thicknessM: Math.max(0.1, Math.min(0.4, r.heightOrDepthM || 0.15)),
          bottomBarSize: r.meta?.mainBarSize === 'Y16' ? 'Y16' : 'Y12',
          bottomMainSpacingMm: r.meta?.stirrupSpacingMm || 150,
          customFormworkAreaM2: area,
          fromPlanReader: true,
          sourcePlanLevelId: r.id,
        });
      }
    }

    if (newCols.length > 0 || newBeams.length > 0 || newSlabs.length > 0) {
      nextSetup = { ...nextSetup, structuralSystem: 'rc_frame' };
    }

    const hasSyncedCols = nextFrame.columnGroups.some((c) => c.fromPlanReader);
    const hasSyncedBeams = nextFrame.beamGroups.some((b) => b.fromPlanReader);
    const hasSyncedSlabs = nextFrame.slabGroups.some((s) => s.fromPlanReader);

    nextFrame = {
      ...nextFrame,
      columnGroups:
        newCols.length > 0
          ? [
              ...newCols,
              ...(applyTargetMode === 'replace_synced'
                ? hasSyncedCols
                  ? nextFrame.columnGroups.filter((c) => !c.fromPlanReader)
                  : []
                : nextFrame.columnGroups),
            ]
          : nextFrame.columnGroups,
      beamGroups:
        newBeams.length > 0
          ? [
              ...newBeams,
              ...(applyTargetMode === 'replace_synced'
                ? hasSyncedBeams
                  ? nextFrame.beamGroups.filter((b) => !b.fromPlanReader)
                  : []
                : nextFrame.beamGroups),
            ]
          : nextFrame.beamGroups,
      slabGroups:
        newSlabs.length > 0
          ? [
              ...newSlabs,
              ...(applyTargetMode === 'replace_synced'
                ? hasSyncedSlabs
                  ? nextFrame.slabGroups.filter((s) => !s.fromPlanReader)
                  : []
                : nextFrame.slabGroups),
            ]
          : nextFrame.slabGroups,
    };
  }

  // 4. Roof Wings
  const roofRows = activeRows.filter((r) => r.phase === 'roof');
  if (syncOptions.updateRoof && roofRows.length > 0) {
    const wingSeed = nextRoof.wings[0] || createDefaultRoofWing(0);
    const syncedWings: RoofWing[] = roofRows.map((r, idx) => {
      const pitchDeg = Math.max(5, Math.min(60, r.meta?.roofPitchDeg || r.heightOrDepthM || 25));
      return {
        ...wingSeed,
        id: uid(`wing-${idx}`),
        label: r.label,
        roofShape: r.meta?.roofShape || 'hip',
        spanM: Math.max(1, Math.min(r.widthM || 8, r.lengthM || 10)),
        lengthM: Math.max(1, Math.max(r.widthM || 8, r.lengthM || 10)),
        overhangM: Math.max(0, r.meta?.roofOverhangM ?? 0.6),
        pitchMode: 'degrees',
        pitchDegrees: pitchDeg,
        riseOver12: Number((Math.tan((pitchDeg * Math.PI) / 180) * 12).toFixed(1)),
        sheetType: r.meta?.roofSheetType || wingSeed.sheetType,
        fromPlanReader: true,
        sourcePlanLevelId: r.id,
      };
    });

    const hasSyncedWing = nextRoof.wings.some((w) => w.fromPlanReader);
    const otherWings =
      applyTargetMode === 'replace_synced'
        ? hasSyncedWing
          ? nextRoof.wings.filter((w) => !w.fromPlanReader)
          : []
        : nextRoof.wings;

    nextRoof = {
      ...nextRoof,
      wings: [...syncedWings, ...otherWings],
    };
  }

  // 5. Finishes & Openings
  const finishRows = activeRows.filter((r) => r.phase === 'finishes');
  if (syncOptions.updateFinishes && (finishRows.length > 0 || openingRows.length > 0)) {
    const tileRows = finishRows.filter(
      (r) => r.meta?.finishTarget === 'floor_tile' || r.meta?.finishTarget === 'wall_tile' || r.roleOrKind === 'floor_tile' || r.roleOrKind === 'wall_tile'
    );
    if (tileRows.length > 0) {
      const hasSyncedTiles = nextFinishes.tilingZones.some((t) => t.fromPlanReader);
      const syncedTiles: TilingZoneRow[] = tileRows.map((r) => {
        const isWall = r.meta?.finishTarget === 'wall_tile' || r.roleOrKind === 'wall_tile';
        const base = createTilingZone(r.label, isWall ? 'wall' : 'floor');
        return {
          ...base,
          label: r.label,
          areaM2: Math.max(1, r.areaM2),
          fromPlanReader: true,
        };
      });
      const preservedTiles =
        applyTargetMode === 'replace_synced'
          ? hasSyncedTiles
            ? nextFinishes.tilingZones.filter((t) => !t.fromPlanReader)
            : nextFinishes.tilingZones.filter((t) => t.kind === 'skirting')
          : nextFinishes.tilingZones;

      nextFinishes = {
        ...nextFinishes,
        tilingZones: [...syncedTiles, ...preservedTiles],
      };
    }

    const ceilingRows = finishRows.filter(
      (r) => r.meta?.finishTarget === 'ceiling' || r.roleOrKind === 'ceiling'
    );
    if (ceilingRows.length > 0) {
      const hasSyncedCeilings = nextFinishes.ceilingZones.some((c) => c.fromPlanReader);
      const syncedCeilings: CeilingZoneRow[] = ceilingRows.map((r) => {
        const isPvc = /pvc/i.test(r.specLabel + ' ' + r.label);
        const isGypsum = /gypsum|acoustic/i.test(r.specLabel + ' ' + r.label);
        const base = createCeilingZone(
          r.label,
          isPvc ? 'pvc_strips' : isGypsum ? 'gypsum_acoustic' : 'pop'
        );
        return {
          ...base,
          label: r.label,
          areaM2: Math.max(1, r.areaM2),
          fromPlanReader: true,
        };
      });
      const preservedCeilings =
        applyTargetMode === 'replace_synced'
          ? hasSyncedCeilings
            ? nextFinishes.ceilingZones.filter((c) => !c.fromPlanReader)
            : []
          : nextFinishes.ceilingZones;

      nextFinishes = {
        ...nextFinishes,
        ceilingZones: [...syncedCeilings, ...preservedCeilings],
      };
    }

    // Openings -> Finish Joinery & Ironmongery
    let secDoorCount = 0;
    let flushDoorCount = 0;
    let windowCount = 0;

    for (const op of openingRows) {
      const cnt = Math.max(0, Math.round(op.count || 0));
      const kind = toOpeningKind(op);
      if (kind === 'door') {
        if (/sec|entr|main|exit|front|rear|ext|steel/i.test(`${op.label} ${op.specLabel}`)) {
          secDoorCount += cnt;
        } else {
          flushDoorCount += cnt;
        }
      } else if (kind === 'window' || kind === 'curtain_wall') {
        windowCount += cnt;
      }
    }

    if (secDoorCount + flushDoorCount + windowCount > 0) {
      const hasSyncedOpenings = nextFinishes.openingItems.some((o) => o.fromPlanReader);
      const syncedOpenings: FinishOpeningRow[] = [];
      if (secDoorCount > 0) {
        syncedOpenings.push({
          ...createFinishOpening('External / Security Doors (Reconciled)', 'security_door'),
          count: secDoorCount,
          fromPlanReader: true,
        });
      }
      if (flushDoorCount > 0) {
        syncedOpenings.push({
          ...createFinishOpening('Internal Flush / Panel Doors (Reconciled)', 'flush_door'),
          count: flushDoorCount,
          fromPlanReader: true,
        });
      }
      if (secDoorCount + flushDoorCount > 0) {
        syncedOpenings.push({
          ...createFinishOpening('Door Locks & Ironmongery Sets (Reconciled)', 'lock_ironmongery'),
          count: secDoorCount + flushDoorCount,
          fromPlanReader: true,
        });
      }
      if (windowCount > 0) {
        syncedOpenings.push({
          ...createFinishOpening('Glazed Windows (Reconciled)', 'window'),
          count: windowCount,
          fromPlanReader: true,
        });
        syncedOpenings.push({
          ...createFinishOpening('Burglary Proof Grilles (Reconciled)', 'burglary_proof'),
          count: windowCount,
          fromPlanReader: true,
        });
      }

      const preservedOpenings = hasSyncedOpenings
        ? nextFinishes.openingItems.filter((o) => !o.fromPlanReader)
        : nextFinishes.openingItems.filter(
            (o) =>
              o.presetKey !== 'security_door' &&
              o.presetKey !== 'flush_door' &&
              o.presetKey !== 'lock_ironmongery' &&
              o.presetKey !== 'window' &&
              o.presetKey !== 'burglary_proof'
          );

      nextFinishes = {
        ...nextFinishes,
        openingItems:
          applyTargetMode === 'replace_synced'
            ? [...syncedOpenings, ...preservedOpenings]
            : [...nextFinishes.openingItems, ...syncedOpenings],
      };
    }
  }

  return {
    ...prev,
    setup: nextSetup,
    walls: nextWalls,
    foundation: nextFoundation,
    frame: nextFrame,
    roof: nextRoof,
    finishes: nextFinishes,
    planReader: {
      ...prev.planReader,
      unifiedTakeoff: unified,
      reconciliationIssues: issues,
      lastReconciledAt,
      lastAppliedAt: nowIso,
    },
  };
}
