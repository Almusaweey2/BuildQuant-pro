import { useEffect, useState } from 'react';
import type {
  AppState,
  CeilingZoneRow,
  FinishOpeningRow,
  FoundationPadRow,
  FoundationSlabRow,
  FoundationStripRow,
  FrameBeamRow,
  FrameColumnRow,
  FrameSlabRow,
  FrameStaircaseRow,
  MEPSystemRow,
  PaintingZoneRow,
  DesignSheet,
  PlanReaderState,
  PlasterZoneRow,
  RoofWing,
  TilingZoneRow,
  WallFloorConfig,
  WallSegmentRow,
} from '../types/estimation';
import {
  DEFAULT_APP_STATE,
  DEFAULT_PLAN_READER,
  DEFAULT_STANDARDS,
  EMPTY_SHEET_HEIGHTS,
  createDesignSheet,
  createBeamRow,
  createCeilingZone,
  createColumnRow,
  createDefaultRoofWing,
  createFinishOpening,
  createFoundationSlabRow,
  createFoundationWallRow,
  createFrameSlabRow,
  createMEPItem,
  createPadRow,
  createPaintingZone,
  createPileCapRow,
  createPlasterZone,
  createRaftRow,
  createSiteClearanceRow,
  createStaircaseRow,
  createStripRow,
  createTilingZone,
  createWallSegment,
} from '../utils/defaults';
import { loadSheetImagesBulk, saveSheetImagesBulk } from '../utils/sheetImageStore';

const STORAGE_KEY = 'buildquant_pro_state_v2';
const LEGACY_STORAGE_KEY = 'buildquant_pro_state_v1';

function normalizeFoundation(raw: Partial<AppState['foundation']>): AppState['foundation'] {
  const clearanceBase = createSiteClearanceRow();
  const stripBase = createStripRow();
  const padBase = createPadRow();
  const raftBase = createRaftRow();
  const pileCapBase = createPileCapRow();
  const wallBase = createFoundationWallRow();
  const slabBase = createFoundationSlabRow();

  const siteClearances = Array.isArray(raw.siteClearances)
    ? raw.siteClearances.map((r) => ({ ...clearanceBase, ...r }))
    : DEFAULT_APP_STATE.foundation.siteClearances;

  const stripTrenches: FoundationStripRow[] = Array.isArray(raw.stripTrenches)
    ? raw.stripTrenches.map((r) => ({ ...stripBase, ...r }))
    : DEFAULT_APP_STATE.foundation.stripTrenches;

  const padFootings: FoundationPadRow[] = Array.isArray(raw.padFootings)
    ? raw.padFootings.map((r) => ({ ...padBase, ...r }))
    : DEFAULT_APP_STATE.foundation.padFootings;

  const raftSlabs = Array.isArray(raw.raftSlabs)
    ? raw.raftSlabs.map((r) => ({ ...raftBase, ...r }))
    : [];

  const pileCaps = Array.isArray(raw.pileCaps)
    ? raw.pileCaps.map((r) => ({ ...pileCapBase, ...r }))
    : [];

  const foundationWalls = Array.isArray(raw.foundationWalls)
    ? raw.foundationWalls.map((r) => ({ ...wallBase, ...r }))
    : DEFAULT_APP_STATE.foundation.foundationWalls;

  const floorSlabs: FoundationSlabRow[] = Array.isArray(raw.floorSlabs)
    ? raw.floorSlabs.map((r) => ({ ...slabBase, ...r }))
    : DEFAULT_APP_STATE.foundation.floorSlabs;

  return {
    siteClearances,
    stripTrenches,
    padFootings,
    raftSlabs,
    pileCaps,
    foundationWalls,
    floorSlabs,
    miscItems: Array.isArray(raw.miscItems) ? raw.miscItems : [],
  };
}

function normalizeFrame(raw: Partial<AppState['frame']>): AppState['frame'] {
  const colBase = createColumnRow();
  const beamBase = createBeamRow();
  const slabBase = createFrameSlabRow();
  const stairBase = createStaircaseRow();

  const columnGroups: FrameColumnRow[] = Array.isArray(raw.columnGroups)
    ? raw.columnGroups.map((r) => ({ ...colBase, ...r }))
    : DEFAULT_APP_STATE.frame.columnGroups;

  const beamGroups: FrameBeamRow[] = Array.isArray(raw.beamGroups)
    ? raw.beamGroups.map((r) => ({ ...beamBase, ...r }))
    : DEFAULT_APP_STATE.frame.beamGroups;

  const slabGroups: FrameSlabRow[] = Array.isArray(raw.slabGroups)
    ? raw.slabGroups.map((r) => ({ ...slabBase, ...r }))
    : DEFAULT_APP_STATE.frame.slabGroups;

  const staircases: FrameStaircaseRow[] = Array.isArray(raw.staircases)
    ? raw.staircases.map((r) => ({ ...stairBase, ...r }))
    : DEFAULT_APP_STATE.frame.staircases;

  return {
    columnGroups,
    beamGroups,
    slabGroups,
    staircases,
    miscItems: Array.isArray(raw.miscItems) ? raw.miscItems : [],
  };
}

function normalizeWalls(raw: Partial<AppState['walls']>): AppState['walls'] {
  const segBase = createWallSegment();
  const floors: WallFloorConfig[] = Array.isArray(raw.floors)
    ? raw.floors.map((fl, fIdx) => ({
        ...fl,
        label: fl.label || `Level ${fIdx + 1}`,
        segments: Array.isArray(fl.segments)
          ? fl.segments.map((seg) => {
              const legacy = seg as WallSegmentRow & { blockSize?: string };
              let blockType = legacy.blockType;
              if (!blockType) {
                if (legacy.blockSize === '9inch') blockType = '9inch_hollow';
                else if (legacy.blockSize === '5inch') blockType = '5inch';
                else blockType = '6inch_hollow';
              }
              return {
                ...segBase,
                ...seg,
                blockType,
                mortarMix: seg.mortarMix || '1:6',
              };
            })
          : [],
        openings: Array.isArray(fl.openings)
          ? fl.openings.map((op, i) => ({
              ...op,
              tag:
                op.tag ||
                `${op.kind === 'door' ? 'D' : op.kind === 'arch' ? 'A' : op.kind === 'curtain_wall' ? 'CW' : 'W'}${i + 1}`,
            }))
          : [],
      }))
    : DEFAULT_APP_STATE.walls.floors;

  return {
    floors,
    miscItems: Array.isArray(raw.miscItems) ? raw.miscItems : [],
  };
}

function normalizeRoof(raw: Partial<AppState['roof']>): AppState['roof'] {
  const baseWing = createDefaultRoofWing(0);
  const wings: RoofWing[] = Array.isArray(raw.wings)
    ? raw.wings.map((w) => ({
        ...baseWing,
        ...w,
        pitchMode: w.pitchMode || 'degrees',
        riseOver12:
          w.riseOver12 ??
          Number((Math.tan(((w.pitchDegrees || 25) * Math.PI) / 180) * 12).toFixed(1)),
      }))
    : DEFAULT_APP_STATE.roof.wings;

  return {
    wings,
    miscItems: Array.isArray(raw.miscItems) ? raw.miscItems : [],
  };
}

function normalizeFinishes(raw: Partial<AppState['finishes']>): AppState['finishes'] {
  const plzBase = createPlasterZone();
  const tilBase = createTilingZone();
  const ceilBase = createCeilingZone();
  const fopBase = createFinishOpening();
  const pntBase = createPaintingZone();
  const mepBase = createMEPItem();

  const plasterZones: PlasterZoneRow[] = Array.isArray(raw.plasterZones)
    ? raw.plasterZones.map((z) => ({
        ...plzBase,
        ...z,
        surfaceKind:
          z.surfaceKind ||
          (z.autoPullFromWalls ? (z.includeSoffits ? 'soffit' : 'internal_wall') : 'custom'),
      }))
    : DEFAULT_APP_STATE.finishes.plasterZones;

  const tilingZones: TilingZoneRow[] = Array.isArray(raw.tilingZones)
    ? raw.tilingZones.map((z) => ({
        ...tilBase,
        ...z,
      }))
    : DEFAULT_APP_STATE.finishes.tilingZones;

  const ceilingZones: CeilingZoneRow[] = Array.isArray(raw.ceilingZones)
    ? raw.ceilingZones.map((z) => ({
        ...ceilBase,
        ...z,
        ceilingType: z.ceilingType === 'pvc_acoustic' ? 'pvc_strips' : z.ceilingType || 'pop',
      }))
    : DEFAULT_APP_STATE.finishes.ceilingZones;

  const openingItems: FinishOpeningRow[] = Array.isArray(raw.openingItems)
    ? raw.openingItems.map((o) => ({
        ...fopBase,
        ...o,
        unit: o.unit || 'units',
      }))
    : DEFAULT_APP_STATE.finishes.openingItems;

  const paintingZones: PaintingZoneRow[] = Array.isArray(raw.paintingZones)
    ? raw.paintingZones.map((p) => ({
        ...pntBase,
        ...p,
        paintType: p.paintType || 'interior_emulsion',
        autoPullSource:
          p.autoPullSource || (p.autoPullWallsCeiling ? 'all_walls_ceiling' : 'none'),
        coverageM2PerLiter: p.coverageM2PerLiter || 11,
      }))
    : DEFAULT_APP_STATE.finishes.paintingZones;

  const mepItems: MEPSystemRow[] = Array.isArray(raw.mepItems)
    ? raw.mepItems.map((m) => ({
        ...mepBase,
        ...m,
        mepCategory: m.mepCategory || (m.mode === 'percentage' ? 'allowance' : 'fittings'),
      }))
    : DEFAULT_APP_STATE.finishes.mepItems;

  return {
    plasterZones,
    tilingZones,
    ceilingZones,
    openingItems,
    paintingZones,
    mepItems,
    miscItems: Array.isArray(raw.miscItems) ? raw.miscItems : [],
  };
}

function normalizePlanReader(raw: Partial<PlanReaderState>): PlanReaderState {
  let sheets: DesignSheet[] = [];

  if (Array.isArray(raw.sheets) && raw.sheets.length > 0) {
    sheets = raw.sheets.map((s, idx) => {
      const base = createDesignSheet(
        s.title || `Sheet ${idx + 1}`,
        s.category || 'floor_plan',
        s.scopeTag || 'Ground Floor',
        s.sheetCode || `A-${101 + idx}`,
        typeof s.wallHeightM === 'number' && s.wallHeightM > 0 ? s.wallHeightM : 3.0
      );
      return {
        ...base,
        ...s,
        id: s.id || base.id,
        heights: { ...EMPTY_SHEET_HEIGHTS, ...(s.heights || {}) },
        warnings: Array.isArray(s.warnings) ? s.warnings : [],
        extractionStatus: s.extractionStatus === 'extracting' ? 'idle' : s.extractionStatus || 'idle',
        walls: Array.isArray(s.walls) ? s.walls : [],
        openings: Array.isArray(s.openings) ? s.openings : [],
        roofWings: Array.isArray(s.roofWings) ? s.roofWings : [],
        structuralMembers: Array.isArray(s.structuralMembers) ? s.structuralMembers : [],
        finishesSpecs: Array.isArray(s.finishesSpecs) ? s.finishesSpecs : [],
        detectedUnit: s.detectedUnit || 'unknown',
        unitConfidence: s.unitConfidence || 'medium',
        unitOverride: s.unitOverride || 'auto',
        selectedForScan: s.selectedForScan !== false,
      };
    });
  } else if (Array.isArray(raw.levels) && raw.levels.length > 0) {
    // Seamless migration from v1 single-level planReader.levels
    sheets = raw.levels.map((lvl, idx) => {
      const cat = lvl.levelKind === 'roof_layout' ? 'roof_plan' : 'floor_plan';
      const scope = lvl.levelKind === 'roof_layout' ? 'Roof' : lvl.levelTag || `Floor ${idx + 1}`;
      const base = createDesignSheet(
        lvl.levelTag || `Sheet ${idx + 1}`,
        cat,
        scope,
        cat === 'roof_plan' ? `A-20${idx + 1}` : `A-10${idx + 1}`,
        typeof lvl.wallHeightM === 'number' && lvl.wallHeightM > 0 ? lvl.wallHeightM : 3.0
      );
      const detUnit =
        lvl.detectedUnit === 'mm' ||
        lvl.detectedUnit === 'cm' ||
        lvl.detectedUnit === 'm' ||
        lvl.detectedUnit === 'ft_in'
          ? lvl.detectedUnit
          : 'unknown';
      return {
        ...base,
        id: lvl.id || base.id,
        fileName: lvl.fileName,
        imageDataUrl: lvl.imageDataUrl,
        pageInfo: lvl.pageInfo,
        detectedUnit: detUnit,
        unitConfidence: detUnit === 'unknown' ? 'low' : 'medium',
        overallLengthM: lvl.overallLengthM ?? null,
        overallWidthM: lvl.overallWidthM ?? null,
        footprintAreaM2: lvl.footprintAreaM2 ?? null,
        footprintNote: lvl.footprintNote,
        warnings: Array.isArray(lvl.warnings) ? lvl.warnings : [],
        extractionStatus:
          lvl.extractionStatus === 'extracting' ? 'idle' : lvl.extractionStatus || 'idle',
        extractionError: lvl.extractionError,
        lastExtractedAt: lvl.lastExtractedAt,
        walls: Array.isArray(lvl.walls) ? lvl.walls : [],
        openings: Array.isArray(lvl.openings) ? lvl.openings : [],
      };
    });
  } else {
    sheets = DEFAULT_PLAN_READER.sheets;
  }

  return {
    sheets,
    unifiedTakeoff: Array.isArray(raw.unifiedTakeoff) ? raw.unifiedTakeoff : [],
    reconciliationIssues: Array.isArray(raw.reconciliationIssues) ? raw.reconciliationIssues : [],
    lastReconciledAt: raw.lastReconciledAt,
    lastAppliedAt: raw.lastAppliedAt,
    applyTargetMode: raw.applyTargetMode === 'append' ? 'append' : 'replace_synced',
    syncOptions: {
      ...DEFAULT_PLAN_READER.syncOptions,
      ...(raw.syncOptions || {}),
    },
  };
}

export function mergeWithDefaults(parsed: Partial<AppState>): AppState {
  const rawFoundation = (parsed.foundation || {}) as Partial<AppState['foundation']>;
  const rawFrame = (parsed.frame || {}) as Partial<AppState['frame']>;
  const rawWalls = (parsed.walls || {}) as Partial<AppState['walls']>;
  const rawRoof = (parsed.roof || {}) as Partial<AppState['roof']>;
  const rawFinishes = (parsed.finishes || {}) as Partial<AppState['finishes']>;
  const rawPlanReader = (parsed.planReader || {}) as Partial<PlanReaderState>;

  const standards = {
    ...DEFAULT_STANDARDS,
    ...(parsed.standards || {}),
    mixRatios:
      Array.isArray(parsed.standards?.mixRatios) && parsed.standards.mixRatios.length > 0
        ? parsed.standards.mixRatios
        : DEFAULT_STANDARDS.mixRatios,
  };

  return {
    unitSystem: parsed.unitSystem === 'ft' ? 'ft' : 'm',
    activePhase: parsed.activePhase || 'setup',
    includedPhases: {
      ...DEFAULT_APP_STATE.includedPhases,
      ...(parsed.includedPhases || {}),
    },
    setup: { ...DEFAULT_APP_STATE.setup, ...(parsed.setup || {}) },
    standards,
    planReader: normalizePlanReader(rawPlanReader),
    foundation: normalizeFoundation(rawFoundation),
    frame: normalizeFrame(rawFrame),
    walls: normalizeWalls(rawWalls),
    roof: normalizeRoof(rawRoof),
    finishes: normalizeFinishes(rawFinishes),
    customPhases: Array.isArray(parsed.customPhases) ? parsed.customPhases : [],
    overrides: parsed.overrides && typeof parsed.overrides === 'object' ? parsed.overrides : {},
    supplierNotes:
      parsed.supplierNotes && typeof parsed.supplierNotes === 'object' ? parsed.supplierNotes : {},
    priceBook: { ...DEFAULT_APP_STATE.priceBook, ...(parsed.priceBook || {}) },
  };
}

export function stripSheetImagesForLocalStorage(
  appState: AppState,
  stripThumbnails = false
): AppState {
  if (!appState.planReader?.sheets?.length) return appState;
  return {
    ...appState,
    planReader: {
      ...appState.planReader,
      sheets: appState.planReader.sheets.map((s) => ({
        ...s,
        imageDataUrl: undefined,
        ...(stripThumbnails ? { thumbnailDataUrl: undefined } : {}),
      })),
    },
  };
}

export function usePersistentState() {
  const [state, setState] = useState<AppState>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        return mergeWithDefaults(JSON.parse(raw) as Partial<AppState>);
      }
      const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
      if (legacy) {
        const parsedLegacy = JSON.parse(legacy) as Partial<AppState>;
        return mergeWithDefaults({
          unitSystem: parsedLegacy.unitSystem,
          setup: parsedLegacy.setup,
          priceBook: parsedLegacy.priceBook,
        });
      }
      return DEFAULT_APP_STATE;
    } catch {
      return DEFAULT_APP_STATE;
    }
  });

  // Hydrate any sheet previews stored in IndexedDB (after reload or project switch)
  useEffect(() => {
    const missingIds = state.planReader.sheets
      .filter((s) => Boolean(s.id) && !s.imageDataUrl)
      .map((s) => s.id);
    if (missingIds.length === 0) return;

    let cancelled = false;
    void loadSheetImagesBulk(missingIds).then((map) => {
      if (cancelled || map.size === 0) return;
      setState((prev) => {
        let changed = false;
        const nextSheets = prev.planReader.sheets.map((s) => {
          if (s.imageDataUrl) return s;
          const stored = map.get(s.id);
          if (!stored) return s;
          changed = true;
          return {
            ...s,
            imageDataUrl: stored.imageDataUrl,
            thumbnailDataUrl: s.thumbnailDataUrl || stored.thumbnailDataUrl,
          };
        });
        if (!changed) return prev;
        return {
          ...prev,
          planReader: {
            ...prev.planReader,
            sheets: nextSheets,
          },
        };
      });
    });

    return () => {
      cancelled = true;
    };
  }, [state.planReader.sheets]);

  // Persist full-res sheet images to IndexedDB and lightweight metadata/thumbnails to localStorage
  useEffect(() => {
    const mediaEntries = state.planReader.sheets
      .filter((s) => Boolean(s.imageDataUrl))
      .map((s) => ({
        id: s.id,
        imageDataUrl: s.imageDataUrl!,
        thumbnailDataUrl: s.thumbnailDataUrl,
      }));
    if (mediaEntries.length > 0) {
      void saveSheetImagesBulk(mediaEntries);
    }

    try {
      // Keep only small thumbnails in localStorage; full-res images live in IndexedDB
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(stripSheetImagesForLocalStorage(state, false))
      );
    } catch {
      // Fallback: strip thumbnails too if many projects/sheets fill localStorage
      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify(stripSheetImagesForLocalStorage(state, true))
        );
      } catch {
        // Ignore storage quota errors gracefully
      }
    }
  }, [state]);

  return [state, setState] as const;
}
